"""Zet de notities uit de back-up om naar een PARA-mappenstructuur met markdown-bestanden.

Gebruik: python3 scripts/notes_to_md.py
Leest backup/notes.json, backup/notebody.json en backup/projects.json.
Schrijft notities/ volledig opnieuw. De database is de bron; deze map is een kopie
die agents kunnen doorzoeken en die je in Obsidian kunt openen (alleen lezen).
"""
import json
import os
import re
import shutil
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "notities")


def load(name):
    p = os.path.join(ROOT, "backup", name + ".json")
    if not os.path.exists(p):
        return []
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def slug(s, n=60):
    s = (s or "").lower()
    s = re.sub(r"[àáâä]", "a", s)
    s = re.sub(r"[èéêë]", "e", s)
    s = re.sub(r"[ìíîï]", "i", s)
    s = re.sub(r"[òóôö]", "o", s)
    s = re.sub(r"[ùúûü]", "u", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return (s[:n].rstrip("-")) or "zonder-titel"


def day(ms):
    if not ms:
        return ""
    return datetime.fromtimestamp(ms / 1000, tz=timezone.utc).strftime("%Y-%m-%d")


def yaml_str(v):
    return json.dumps(v if v is not None else "", ensure_ascii=False)


READMES = {
    "": "# Notities\n\nKopie van de notities uit het Command Center, elke nacht opnieuw geschreven. "
        "De database van het Command Center is de bron: wijzigingen hier gaan niet terug.\n\n"
        "Indeling volgens PARA:\n\n"
        "- `0-inbox/`: nog niet ingedeeld\n- `1-projecten/`: per project met uitkomst en deadline\n"
        "- `2-areas/`: per doorlopend verantwoordelijkheidsgebied\n- `3-resources/`: naslag, per tag\n"
        "- `4-archief/`: niet meer actief\n\nElke notitie heeft bovenaan id, plek, project, tags, datums en bijlagen. "
        "`INDEX.md` geeft alles op één pagina.\n",
    "0-inbox": "# Inbox\n\nNotities die nog geen plek hebben. Je deelt ze in het Command Center in.\n",
    "1-projecten": "# Projecten\n\nEen map per project (iets met een uitkomst en een deadline). Lees eerst de LEESMIJ van het project.\n",
    "2-areas": "# Areas\n\nEen map per area: doorlopende verantwoordelijkheid zonder einddatum. Sub-areas staan als submap.\n",
    "3-resources": "# Resources\n\nNaslag en kennis, gegroepeerd op de eerste tag. `algemeen/` heeft geen tag.\n",
    "4-archief": "# Archief\n\nNiet meer actieve notities. Blijft doorzoekbaar.\n",
}


def main():
    notes = [n for n in load("notes") if n.get("status") != "weg"]
    bodies = {b["id"]: b.get("body", "") for b in load("notebody")}
    projects = {p["id"]: p for p in load("projects")}

    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    for k, text in READMES.items():
        d = os.path.join(OUT, k)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "LEESMIJ.md" if k else "README.md"), "w", encoding="utf-8") as f:
            f.write(text)

    def proj_dir(pid):
        p = projects.get(pid)
        if not p:
            return None
        if p.get("para") == "project":
            base = os.path.join("1-projecten", slug(p["name"]))
        else:
            par = projects.get(p.get("parent"))
            base = os.path.join("2-areas", slug(par["name"]), slug(p["name"])) if par else os.path.join("2-areas", slug(p["name"]))
        d = os.path.join(OUT, base)
        if not os.path.exists(os.path.join(d, "LEESMIJ.md")):
            os.makedirs(d, exist_ok=True)
            lines = [f"# {p['name']}", "", f"Soort: {'project' if p.get('para') == 'project' else 'area'} ({p.get('type', '')})"]
            if p.get("outcome"):
                lines.append(f"Uitkomst: {p['outcome']}")
            if p.get("deadline"):
                lines.append(f"Deadline: {p['deadline']}")
            if p.get("url"):
                lines.append(f"Claude Project: {p['url']}")
            if p.get("note"):
                lines += ["", p["note"]]
            with open(os.path.join(d, "LEESMIJ.md"), "w", encoding="utf-8") as f:
                f.write("\n".join(lines) + "\n")
        return base

    index = []
    used = set()
    for n in sorted(notes, key=lambda x: x.get("createdAt") or 0):
        para = n.get("para") or "inbox"
        base = None
        if para != "archief" and n.get("project"):
            base = proj_dir(n["project"])
        if not base:
            if para == "archief":
                base = "4-archief"
            elif para == "weekly":
                base = os.path.join("3-resources", "weekly-reviews")
            elif para == "resource":
                tags = n.get("tags") or []
                base = os.path.join("3-resources", slug(tags[0]) if tags else "algemeen")
            else:
                base = "0-inbox"
        d = os.path.join(OUT, base)
        os.makedirs(d, exist_ok=True)
        name = slug(n.get("title"))
        fn = f"{name}.md"
        if os.path.join(base, fn) in used:
            fn = f"{name}-{n['id'][-6:]}.md"
        used.add(os.path.join(base, fn))
        p = projects.get(n.get("project")) or {}
        assets = n.get("assets") or []
        fm = [
            "---",
            f"id: {yaml_str(n['id'])}",
            f"titel: {yaml_str(n.get('title'))}",
            f"plek: {yaml_str(para)}",
            f"project: {yaml_str(p.get('name'))}",
            f"tags: {json.dumps(n.get('tags') or [], ensure_ascii=False)}",
            f"aangemaakt: {yaml_str(day(n.get('createdAt')))}",
            f"bijgewerkt: {yaml_str(day(n.get('updatedAt')))}",
            f"bron: {yaml_str(n.get('source'))}",
        ]
        if assets:
            fm.append("bijlagen:")
            for a in assets:
                fm.append(f"  - {{id: {yaml_str(a.get('id'))}, naam: {yaml_str(a.get('name'))}, type: {yaml_str(a.get('type'))}}}")
        if n.get("summary"):
            fm.append(f"samenvatting: {yaml_str(n['summary'])}")
        fm.append("---")
        body = bodies.get(n["id"], "")
        with open(os.path.join(d, fn), "w", encoding="utf-8") as f:
            f.write("\n".join(fm) + "\n\n# " + (n.get("title") or "Zonder titel") + "\n\n" + body.rstrip() + "\n")
        index.append((base, fn, n))

    lines = ["# Index", "", f"{len(index)} notities. Bijlagen staan in het Command Center onder /_blob/<id>.", ""]
    for base, fn, n in sorted(index, key=lambda x: (x[0], (x[2].get("title") or "").lower())):
        lines.append(f"- [{n.get('title') or 'Zonder titel'}]({base.replace(os.sep, '/')}/{fn}) · {base.split(os.sep)[0]} · {day(n.get('updatedAt'))}")
    with open(os.path.join(OUT, "INDEX.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"notities/: {len(index)} notities geschreven")


if __name__ == "__main__":
    main()

"""Voegt de nachtelijke back-up samen en controleert of hij compleet is.

Gebruik: python3 scripts/backup_merge.py <documenten volgens db_usage> <starttijd in ms>

Verwacht in backup/raw/:
- items.jsonl, projects.jsonl, goals.jsonl, meta.jsonl: volledig gelezen (db_list).
- delta-notes.jsonl en delta-notebody.jsonl: alleen de notities en teksten met
  updatedAt >= `since` uit backup/status.json (db_query). Mogen leeg zijn.

Doet:
1. Voegt de delta's samen met de bestaande notes.jsonl en notebody.jsonl (de delta wint).
2. Haalt notities eruit die in meta/verwijderd staan (met de prullenbak verwijderd).
3. Telt alles op en vergelijkt dat met het totaal van de database.
4. Schrijft backup/status.json met de uitkomst en het nieuwe `since`.

Exitcode 0: alles klopt. Exitcode 2: de taken kloppen, de notities niet (commit wel,
meld het). Exitcode 1: de taken zelf zijn niet compleet (niet committen).
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "backup", "raw")
STATUS = os.path.join(ROOT, "backup", "status.json")
FULL = ["items", "projects", "goals", "meta"]
MARGE = 2 * 24 * 3600 * 1000  # twee dagen overlap, tegen klokverschil en late writes


def read(name):
    p = os.path.join(RAW, name + ".jsonl")
    out = {}
    if not os.path.exists(p):
        return out
    with open(p, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            row = json.loads(line)
            data = row.get("data", row)
            i = row.get("id") or data.get("id")
            data.setdefault("id", i)
            out[i] = data
    return out


def write(name, docs):
    with open(os.path.join(RAW, name + ".jsonl"), "w", encoding="utf-8") as f:
        for i in sorted(docs):
            f.write(json.dumps({"id": i, "data": docs[i]}, ensure_ascii=False) + "\n")


def main():
    total = int(sys.argv[1])
    started = int(sys.argv[2])
    prev = {}
    if os.path.exists(STATUS):
        with open(STATUS, encoding="utf-8") as f:
            prev = json.load(f)

    counts = {c: len(read(c)) for c in FULL}
    if not counts["items"] or not counts["projects"]:
        print("FOUT: items of projects zijn leeg. Niet committen.")
        sys.exit(1)

    meta = read("meta")
    gone = set((meta.get("verwijderd") or {}).get("notes") or [])

    result = {}
    for c in ("notes", "notebody"):
        docs = read(c)
        delta = read("delta-" + c)
        docs.update(delta)
        for i in gone:
            docs.pop(i, None)
        write(c, docs)
        dp = os.path.join(RAW, "delta-" + c + ".jsonl")
        if os.path.exists(dp):
            os.remove(dp)
        counts[c] = len(docs)
        result[c] = len(delta)

    som = sum(counts.values())
    verschil = som - total
    if verschil == 0:
        check = "ok"
    elif verschil > 0:
        check = f"{verschil} document(en) meer in de back-up dan in de database: waarschijnlijk verwijderd zonder registratie in meta/verwijderd. Niets kwijt."
    else:
        check = f"{-verschil} document(en) ontbreken in de back-up: notities gewijzigd zonder nieuwe updatedAt. Lees notes en notebody één keer volledig."

    status = {
        "lastRun": started,
        "since": started - MARGE,
        "total": total,
        "counts": counts,
        "delta": result,
        "verwijderd": len(gone),
        "check": check,
        "previousRun": prev.get("lastRun"),
    }
    with open(STATUS, "w", encoding="utf-8") as f:
        json.dump(status, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(json.dumps(status, ensure_ascii=False, indent=2))
    if verschil < 0:
        sys.exit(2)
    if verschil > 0:
        sys.exit(2)


if __name__ == "__main__":
    main()

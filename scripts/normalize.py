"""Zet een db_list-export (JSONL, een document per regel) om naar een gesorteerd JSON-bestand.

Gebruik: python3 scripts/normalize.py backup/raw/items.jsonl backup/items.json
Elke regel is een object met "id" en "data", zoals db_list het teruggeeft.
"""
import json
import sys

src, dst = sys.argv[1], sys.argv[2]
docs = []
with open(src, encoding="utf-8") as f:
    for line in f:
        line = line.strip()
        if not line:
            continue
        row = json.loads(line)
        data = row.get("data", row)
        data.setdefault("id", row.get("id"))
        docs.append(data)
docs.sort(key=lambda d: str(d.get("id")))
with open(dst, "w", encoding="utf-8") as f:
    json.dump(docs, f, ensure_ascii=False, indent=2, sort_keys=True)
    f.write("\n")
print(f"{dst}: {len(docs)} documenten")

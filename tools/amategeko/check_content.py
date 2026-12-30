"""Checks the learning content:  python tools/amategeko/check_content.py [folder] [--list]

Folder: the data files to check (default amategeko/data, the free sample; give the server's content-theory folder for the full bank).
Errors must be fixed before publishing and make the command fail. Notes are work for a reviewer: they are counted, and listed with --list.
The checker never changes a file."""
import json, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "amategeko")
args = [a for a in sys.argv[1:] if not a.startswith("--")]
D = args[0] if args else os.path.join(ROOT, "data")
L3 = ("rw", "en", "fr")
errors, notes = [], {}


def err(where, what): errors.append("%s: %s" % (where, what))
def note(kind, where): notes.setdefault(kind, []).append(where)
def load(n): return json.load(open(os.path.join(D, n + ".json"), encoding="utf-8"))
def filled(x): return [l for l in L3 if (x or {}).get(l) and x[l].strip()]
def plain(s): return re.sub(r"[^a-z0-9]", "", s.lower())
def picture(a): return os.path.exists(os.path.join(ROOT, "assets", "qimg" if re.match(r"PDF[QO]_", a) else "signs/images", a + ".png"))


def text(where, x, all3=True):
    have = filled(x)
    if all3 and len(have) < 3: err(where, "missing language: " + ", ".join(l for l in L3 if l not in have))
    for l in have:
        if re.search(r"\ufffd|<[a-z/]|undefined|\bnull\b", x[l]): err(where, "stray characters in " + l)
        if re.search(r"\s{2,}|\s[,.;:](\s|$)", x[l]) and l == "rw": note("spacing to tidy", where)
    if "en" in have and "rw" in have and len(x["rw"]) > 25 and x["en"].strip() == x["rw"].strip(): note("English is a copy of the Kinyarwanda", where)


questions, signs, glossary, lessons = (load(n) for n in ("questions", "signs", "glossary", "lessons"))
codes = {s["code"] for s in signs}

seen = {}
for q in questions:
    i = q["id"]
    if i in seen: err(i, "the id is used twice")
    seen[i] = q
    hold = (q.get("review") or {}).get("status") == "hold"
    if q.get("review") and not (q["review"].get("note") or q["review"].get("reason")): err(i, "on hold or reviewed without a note")
    text(i, q["stem"])
    right = [o for o in q["options"] if o.get("correct")]
    if len(q["options"]) != 4: err(i, "%d answers instead of 4" % len(q["options"]))
    if len(right) != 1: err(i, "%d right answers instead of 1" % len(right))
    if len({o["id"] for o in q["options"]}) != len(q["options"]): err(i, "two answers share an id")
    for o in q["options"]:
        w = i + " answer " + o["id"]
        if o.get("image"):
            if not picture(o["image"]): err(w, "picture not found: " + o["image"])
        elif filled(o): text(w, o)
        elif not hold: err(w, "empty answer in a question that is in use")
    same = [plain(o["rw"]) for o in q["options"] if o.get("rw") and o["rw"].strip() and not o.get("image")]
    if len(set(same)) < len(same) and not hold: note("two answers read the same", i)
    a = (q.get("media") or {}).get("assetId")
    if a and not picture(a): err(i, "picture not found: " + a)
    if q.get("sign") and q["sign"] not in codes: note("its sign is not in this set", i + " " + q["sign"])
    r = q.get("ref")
    if r:
        f = os.path.join(ROOT, "assets", "gazette", r["doc"] + ".idx.json")
        if not os.path.exists(f): err(i, "unknown document " + r["doc"])
        else:
            pages = json.load(open(f, encoding="utf-8"))
            if not 1 <= int(r["page"]) <= len(pages): err(i, "page %s does not exist" % r["page"])
            elif not r.get("quote"): err(i, "article without a quote")
    if hold: note("on hold, waiting for a reviewer", i)
    else:
        if not r and not q.get("sign"): note("no article or sign matched yet", i)
        if not filled(q.get("explanation") or {}): note("no written explanation", i)

groups = {}
for q in questions:
    groups.setdefault(plain(q["stem"]["rw"]) + "|" + str((q.get("media") or {}).get("assetId")), []).append(q)
for g in groups.values():
    if len(g) < 2: continue
    note("same question text more than once", " = ".join(q["id"] for q in g))
    full = {tuple(sorted(plain(o["rw"] or "") + str(o.get("image")) for o in q["options"])) for q in g}
    keys = {plain(o["rw"] or "") + str(o.get("image")) for q in g for o in q["options"] if o.get("correct")}
    if len(full) == 1 and len(keys) > 1: err(" = ".join(q["id"] for q in g), "the same question has two different right answers")

names = [s["code"] for s in signs]
for c in {c for c in names if names.count(c) > 1}: err("sign " + c, "the code is used twice")
for s in signs:
    text("sign " + s["code"], s["meaning"])
    if not picture(s.get("assetId") or "?"): err("sign " + s["code"], "picture not found")
    if not (s.get("source") or {}).get("document"): note("sign without a source", s["code"])
if len({g["id"] for g in glossary}) != len(glossary): err("glossary", "an id is used twice")
for g in glossary: text(g["id"], g["term"]); text(g["id"], g["definition"])
ids = [l.get("id", l["category"]) for l in lessons]
for i in {i for i in ids if ids.count(i) > 1}: err("lesson " + i, "the id is used twice")
law_pages = json.load(open(os.path.join(ROOT, "assets/gazette/po_85_01_2002.idx.json"), encoding="utf-8"))
squeeze = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
known_sims = {x["id"] for x in json.load(open(os.path.join(ROOT, "data/sims.json"), encoding="utf-8"))["sims"]}
known_dgs = set(re.findall(r"\{ id: '(\w+)', art:", open(os.path.join(ROOT, "diagrams.js"), encoding="utf-8").read()))
for l in lessons:
    who = "lesson " + l.get("id", l["category"])
    for r in l.get("law", []):
        if squeeze(r["quote"]) not in squeeze(law_pages[r["page"] - 1]): err(who, "the quote is not on page %d" % r["page"])
    if l.get("sim") and l["sim"] not in known_sims: err(who, "unknown simulation " + l["sim"])
    if l.get("dg") and l["dg"] not in known_dgs: err(who, "unknown diagram " + l["dg"])
    if not l.get("law") and not l.get("advice"): err(who, "no article and not marked as advice")
    for k in ("title", "intro"):
        for x in ("Rw", "En", "Fr"):
            if not l.get(k + x): err("lesson " + l["category"], k + x + " is empty")
    if not len(l["pointsRw"]) == len(l["pointsEn"]) == len(l.get("pointsFr") or []): err("lesson " + l["category"], "the languages have different numbers of points")

print("%d questions, %d signs, %d terms, %d lessons" % (len(questions), len(signs), len(glossary), len(lessons)))
for k, v in sorted(notes.items(), key=lambda x: -len(x[1])):
    print("note   %4d  %s%s" % (len(v), k, "\n             " + "\n             ".join(v) if "--list" in sys.argv else ""))
for e in errors: print("ERROR  " + e)
print("%d errors" % len(errors))
sys.exit(1 if errors else 0)

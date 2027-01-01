"""Recorded voices for Amategeko y'Umuhanda.

  python3 tools/amategeko/voices.py script rw                     the lines to record, with the name of each file (saved as CSV)
  python3 tools/amategeko/voices.py add rw <folder> --id aline --name "Aline" --gender f --made person
                                                                   takes <line>.wav/.mp3/.m4a from the folder: cuts the silence, evens the loudness,
                                                                   makes small MP3 files and lists them in data/voice.json
  python3 tools/amategeko/voices.py checked aline                  after the listening test: the app may now choose this voice by itself

made: "person" for a recording of a person, "computer" for speech made by a program. Say which: the app shows it.
Needs ffmpeg. Afterwards run python3 tools/amategeko/stamp.py. Keep the speaker's written consent."""
import argparse, csv, json, os, re, subprocess, sys

W = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "amategeko")
LIST, OUT = os.path.join(W, "data", "voice.json"), os.path.join(W, "assets", "voice")
LANGS = ["rw", "en", "fr"]
CUT = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.18,areverse,loudnorm=I=-18:TP=-2:LRA=9"


def lines():
    with open(os.path.join(W, "data", "academy.json"), encoding="utf-8") as h:
        return json.load(h)["voice"]


def load():
    with open(LIST, encoding="utf-8") as h:
        return json.load(h)


def save(d):
    with open(LIST, "w", encoding="utf-8", newline="\n") as h:
        json.dump(d, h, ensure_ascii=False, separators=(",", ":"))
        h.write("\n")


def script(a):
    out = csv.writer(sys.stdout)
    out.writerow(["file", "text", "in English"])
    for k, v in lines().items():
        out.writerow([k + ".wav", v["t"][LANGS.index(a.lang)], v["t"][1]])


def add(a):
    if not re.fullmatch(r"[a-z0-9-]{2,30}", a.id):
        sys.exit("--id: small letters, digits and -")
    known, d, files = lines(), load(), {}
    voices = d.setdefault("voices", [])
    if any(v["id"] == a.id and v["lang"] != a.lang for v in voices):
        sys.exit("this id is already a voice of another language")
    os.makedirs(os.path.join(OUT, a.id), exist_ok=True)
    for f in sorted(os.listdir(a.folder)):
        k, ext = os.path.splitext(f)
        if ext.lower() not in (".wav", ".mp3", ".m4a", ".ogg", ".flac", ".aac"):
            continue
        if k not in known:
            print("left out, no such line:", f)
            continue
        to = a.id + "/" + k + ".mp3"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", os.path.join(a.folder, f), "-af", CUT, "-ac", "1", "-ar", "24000", "-b:a", "56k", "-map_metadata", "-1", os.path.join(OUT, a.id, k + ".mp3")], check=True)
        if os.path.getsize(os.path.join(OUT, a.id, k + ".mp3")) < 1500:
            sys.exit("no sound in " + f)
        files[k] = to
    old = next((v for v in voices if v["id"] == a.id), None)
    v = {"id": a.id, "name": a.name, "lang": a.lang, "gender": a.gender, "made": a.made, "checked": False, "files": {**(old or {}).get("files", {}), **files}}
    if old:
        voices.remove(old)
    voices.append(v)
    save(d)
    print(len(files), "lines added. Still missing:", ", ".join(k for k in known if k not in v["files"]) or "none")
    print("Not chosen by the app itself until: voices.py checked", a.id)


def checked(a):
    d = load()
    v = next((v for v in d.get("voices", []) if v["id"] == a.id), None)
    if not v:
        sys.exit("no such voice")
    v["checked"] = True
    save(d)
    print("checked:", v["name"], v["lang"])


p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
s = p.add_subparsers(required=True)
x = s.add_parser("script"); x.add_argument("lang", choices=LANGS); x.set_defaults(f=script)
x = s.add_parser("add"); x.add_argument("lang", choices=LANGS); x.add_argument("folder"); x.add_argument("--id", required=True); x.add_argument("--name", required=True); x.add_argument("--gender", choices=["f", "m", ""], default=""); x.add_argument("--made", choices=["person", "computer"], required=True); x.set_defaults(f=add)
x = s.add_parser("checked"); x.add_argument("id"); x.set_defaults(f=checked)
a = p.parse_args()
a.f(a)

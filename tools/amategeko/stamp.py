"""Run after any change inside amategeko/:   python tools/amategeko/stamp.py        (--check only reports, for tests)

Writes a build id made from the files into index.html (?v=...) and sw.js, so browsers pick up changes at once, and lists the
pictures and documents in assets.json for "save everything for offline use"."""
import hashlib, json, os, re, sys

W = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "amategeko")
# The sources, in the order in which they run. The page asks for two files made from them, all.css and all.js, and for app.js: on a phone
# far from the server every file costs a round trip, and seventy of them made the first visit wait for half a minute.
CSS = ["styles.css", "web.css", "theme.css", "academy.css", "mission.css", "career.css", "enforce.css", "people.css", "controls.css", "play3d.css", "voice.css", "dash.css"]
JS = ["icons.js", "web-shim.js", "cloud.js", "engine.js", "reader.js", "officer.js", "lights.js", "diagrams.js", "drive.js", "sim.js", "simview.js", "play.js", "plays.js", "plays2.js", "plays3d.js", "vehicle.js", "cabin.js", "dashboards.js", "yard.js", "busanza.js", "busanza-view.js", "road.js", "fleet.js", "impact.js", "traffic.js", "events.js", "lots.js", "landmarks.js", "walkers.js", "cameras.js", "shops.js", "yards.js", "roadside.js", "order.js", "atlas.js", "world.js", "route.js", "regions.js", "figures3d.js", "signals3d.js", "light.js", "ground3d.js", "props3d.js", "busanza3d.js", "houses.js", "flora.js", "world3d.js", "hands3d.js", "cockpit.js", "scene3d.js", "scene3d-views.js", "scene3d-show.js", "voice.js", "voice-view.js", "examiner.js", "controls.js", "controls-view.js", "air.js", "radio.js", "assess.js", "career.js", "mission.js", "patrol.js", "enforce.js", "enforce-view.js", "mission-view.js", "roam-view.js", "career-view.js", "fuel.js", "fuel-view.js", "headunit.js", "dashlearn.js", "dashview.js", "academy.js", "guide.js", "qrcode.js", "people.js", "menu.js", "boot.js"]
CODE = CSS + JS + ["app.js", "manifest.webmanifest"]
LOAD = ["all.css", "all.js", "app.js", "manifest.webmanifest"]
DATA = ["data/" + n + ".json" for n in ("questions", "signs", "glossary", "lessons", "gazette", "meta", "register", "sims", "practical-exam", "academy", "voice", "voice-words", "countries", "places", "terms", "radio", "missions", "enforce", "curriculum", "career", "vehicles")]
ICONS = ["assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"]


def read(p):
    return open(os.path.join(W, p), "rb").read()


def digest(files, extra=b""):
    h = hashlib.sha256(extra)
    for f in files:
        h.update(f.encode() + b"\0" + read(f).replace(b"\r\n", b"\n"))      # the same id on Windows and Linux
    return h.hexdigest()[:10]


def join(files, sep):
    return "".join("/* %s */\n%s%s" % (f, read(f).decode("utf-8").lstrip("\ufeff").replace("\r\n", "\n"), sep) for f in files)


def main():
    assets = []
    for top in ("assets", "vendor"):
        for d, dirs, fs in os.walk(os.path.join(W, top)):
            dirs.sort()
            assets += [os.path.relpath(os.path.join(d, f), W).replace(os.sep, "/") for f in sorted(fs)]
    acache = "amg-assets-" + digest(assets)
    html = read("index.html").decode("utf-8")
    sw = read("sw.js").decode("utf-8")
    plain = re.sub(r"\?v=\w*", "?v=", html)
    sw_plain = re.sub(r"var FILES = \[.*?\];", "", re.sub(r"var VERSION = .*?;", "", sw))
    build = digest(CODE + DATA + ICONS, (plain + sw_plain).replace("\r\n", "\n").encode())
    out = {
        "all.css": join(CSS, "\n"),
        "all.js": join(JS, "\n;\n"),
        "index.html": re.sub(r"\?v=\w*", "?v=" + build, html),
        "sw.js": re.sub(r"var FILES = \[.*?\];", lambda m: "var FILES = " + json.dumps(["./", "index.html"] + [f + "?v=" + build if f.endswith((".js", ".css")) else f for f in LOAD] + [f + "?v=" + build for f in DATA] + ICONS) + ";",
                        re.sub(r"var VERSION = .*?;", "var VERSION = '%s', ASSETS = '%s';" % (build, acache), sw)),
        "assets.json": json.dumps({"cache": acache, "files": [a for a in assets if "/." not in a and not a.endswith((".idx.json.bak", "LICENSE", "README.txt")) and not a.startswith("assets/voice/")]}, separators=(",", ":")),
    }
    old = [f for f, t in out.items() if not os.path.exists(os.path.join(W, f)) or read(f).decode("utf-8") != t]
    if "--check" in sys.argv:
        if old:
            sys.exit("Run python tools/amategeko/stamp.py: out of date " + ", ".join(old))
        print("up to date", build)
        return
    for f in old:
        with open(os.path.join(W, f), "w", encoding="utf-8", newline="") as h:
            h.write(out[f])
    print("build", build, "changed:", ", ".join(old) or "nothing")


main()

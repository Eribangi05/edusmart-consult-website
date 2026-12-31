"""Makes the Kinyarwanda sound files with the free voices of C4IR Rwanda and KiNLP (CC BY 4.0: credit them, see assets/voice/LICENSE.txt).

  node tools/amategeko/voice-texts.js > texts.json
  python3 tools/amategeko/voice-make.py texts.json <code folder> <model file> [voice ...]

code folder: DeepKIN-AgAI from https://github.com/c4ir-rw/ac-ai-models ; model: https://huggingface.co/C4IR-RW/kinya-flex-tts
Needs: torch torchaudio numpy scipy librosa typed-argument-parser lameenc. No graphics card: about 14 seconds of speech a second.
Only makes what is missing, removes what the app no longer says, and lists the files in data/voice.json. Then run stamp.py."""
import json, os, re, sys
sys.path.insert(0, sys.argv[2])
import numpy as np, torch, lameenc
torch.jit.script = lambda f=None, *a, **k: f          # gone from new versions of torch; it only made the model faster
from deepkin.data.kinya_norm import text_to_sequence
from deepkin.models.flex_tts import FlexKinyaTTS
from deepkin.modules.tts_commons import intersperse

W = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "amategeko")
VOICES = [("c4ir-1", "C4IR Rwanda 1", "f", 0), ("c4ir-2", "C4IR Rwanda 2", "f", 1), ("c4ir-3", "C4IR Rwanda 3", "m", 2)]
NAMES = dict(B="be", C="se", D="de", F="efu", G="je", H="hashi", J="ji", K="ka", L="eli", M="emu", N="eni", P="pe", R="eri", S="esi", T="te", V="ve", W="we", X="igisi", Y="ye", Z="zedi")
RATE = 24000


def words(t):
    """What the model reads. A letter alone (vehicle B, answer C) is said by its name."""
    t = re.sub(r"\b([B-DF-HJ-NP-TV-Z])\b(?![’'])", lambda m: NAMES.get(m[1], m[1]), t)
    t = re.sub(r"(\d)[.,](\d)", r"\1 n’ibice \2", re.sub(r"(\d)\.(\d{3})\b", r"\1\2", t))
    t = re.sub(r"[\s;:,.]*$", "", t) + "." if not re.search(r"[.!?]$", t) else t      # without an end the model only whispers
    return re.sub(r"^\s*(\d+|[a-z])\s*[.)°-]+\s+|^-\s*", lambda m: NAMES.get(m[1].upper(), m[1]) + ", " if m[1] else "", t)


def speak(m, t, sid):
    """Now and then the model gives nothing or noise without end: then again with another start."""
    ids, best = intersperse(text_to_sequence(words(t), norm=True), 0), None
    for seed in range(7, 15):
        torch.manual_seed(seed)
        with torch.no_grad(): a = m(ids, sid).squeeze().numpy()
        if not np.isfinite(a).all() or np.abs(a).max() > 1.5 or len(a) / RATE > 1.5 + len(t) * 0.14: continue
        if best is None or np.abs(a).max() > np.abs(best).max(): best = a
        if len(t) > 2 and np.abs(best).max() > 0.08: break                  # a letter alone comes out softly: the clearest of eight
    if best is None or np.abs(best).max() < 0.02: sys.exit("no usable sound for: " + t)
    return best


def tidy(a):
    """Cuts the silence at both ends and gives every file the same loudness."""
    n = RATE // 100; e = np.array([np.abs(a[i:i + n]).max() for i in range(0, len(a), n)]); on = np.where(e > max(0.012, e.max() * 0.03))[0]
    a = a[max(0, on[0] - 4) * n:(on[-1] + 12) * n].copy(); k = min(len(a) // 2, RATE // 125); a[:k] *= np.linspace(0, 1, k); a[-k:] *= np.linspace(1, 0, k)
    loud = np.sqrt(np.mean(a[np.abs(a) > np.abs(a).max() * 0.05] ** 2)); a *= 0.14 / loud; top = np.abs(a).max()
    return a * (0.89 / top) if top > 0.89 else a


def mp3(a):
    c = lameenc.Encoder(); c.set_bit_rate(32); c.set_in_sample_rate(RATE); c.set_channels(1); c.set_quality(2); c.silence()
    return bytes(c.encode((a * 32767).astype("<i2").tobytes()) + c.flush())


def main():
    texts = json.load(open(sys.argv[1], encoding="utf-8")); torch.set_num_threads(int(os.environ.get("THREADS", 4))); only = sys.argv[4:]
    m = FlexKinyaTTS.from_pretrained(torch.device("cpu"), sys.argv[3]).eval(); keys = {x["k"] for x in texts}
    for d, name, g, sid in VOICES:
        if only and d not in only: continue
        out = os.path.join(W, "assets", "voice", d); os.makedirs(out, exist_ok=True); made = 0
        for f in os.listdir(out):
            if f.endswith(".mp3") and f[:-4] not in keys: os.remove(os.path.join(out, f))
        for x in texts:
            p = os.path.join(out, x["k"] + ".mp3")
            if os.path.exists(p): continue
            sound = mp3(tidy(speak(m, x["t"], sid)))
            with open(p, "wb") as h: h.write(sound)
            made += 1
        print(d, made, "made", flush=True)
    p = os.path.join(W, "data", "voice.json"); d = json.load(open(p, encoding="utf-8")); ours = {v[0] for v in VOICES}; old = {v["id"]: v for v in d.get("voices", [])}
    d["voices"] = [v for v in d.get("voices", []) if v["id"] not in ours] + [dict(id=i, name=n, lang="rw", gender=g, made="computer", checked=old.get(i, {}).get("checked", False), set="c4ir") for i, n, g, _ in VOICES]
    d["sets"] = {"c4ir": " ".join(sorted(keys))}
    with open(p, "w", encoding="utf-8", newline="\n") as h: json.dump(d, h, ensure_ascii=False, separators=(",", ":")); h.write("\n")


main()

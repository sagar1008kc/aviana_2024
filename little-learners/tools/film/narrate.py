"""Brave Heart Theater films, step 2: records the narration with Kokoro (open-source, Apache-2.0), offline.

    python narrate.py script.json OUT_DIR --model kokoro-v1.0.onnx --voices voices-v1.0.bin

Writes OUT_DIR/<story>/intro.wav, beat-<i>.wav, why-<k>.wav and OUT_DIR/timing.json (seconds per clip).
Model files: https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
"""
import argparse, json, os
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

GAP = 0.22  # pause between a narrator part and a speaking part


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("out")
    ap.add_argument("--model", default="kokoro-v1.0.onnx")
    ap.add_argument("--voices", default="voices-v1.0.bin")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    k = Kokoro(a.model, a.voices)
    script = json.load(open(a.script))
    timing = {}
    path = os.path.join(a.out, "timing.json")
    if os.path.exists(path):
        timing = json.load(open(path))

    def clip(segs, file):
        parts, sr = [], 24000
        for s in segs:
            narr = s["who"] == "narrator"
            audio, sr = k.create(s["text"], voice=s["voice"], speed=0.9 if narr else 0.98, lang="en-us")
            parts += [audio, np.zeros(int(sr * GAP), dtype=np.float32)]
        out = np.concatenate(parts[:-1]) if parts else np.zeros(sr // 2, dtype=np.float32)
        sf.write(file, out, sr)
        return round(len(out) / sr, 3)

    for ep in script:
        if a.only and ep["id"] not in a.only.split(","):
            continue
        d = os.path.join(a.out, ep["id"])
        os.makedirs(d, exist_ok=True)
        t = {"intro": clip(ep["intro"], f"{d}/intro.wav"), "beats": [], "why": []}
        for b in ep["beats"]:
            t["beats"].append(clip(b["segs"], f"{d}/beat-{b['i']}.wav"))
        for i, o in enumerate(ep["options"]):
            t["why"].append(clip(o["segs"], f"{d}/why-{i}.wav"))
        timing[ep["id"]] = t
        print(ep["id"], round(t["intro"] + sum(t["beats"]), 1), "s")
        json.dump(timing, open(path, "w"), indent=1)


if __name__ == "__main__":
    main()

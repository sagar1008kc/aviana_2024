"""Avianaa life-skill cartoons, step 2: records every line with Kokoro (open-source, Apache-2.0), offline.

    node content-tools/cartoons/export-script.mjs > WORK/script.json
    python content-tools/cartoons/narrate.py WORK/script.json WORK/audio --model kokoro-v1.0.onnx --voices voices-v1.0.bin

Writes WORK/audio/<cartoon>/<beat>-<line>.wav and WORK/audio/timing.json. For each line timing.json
holds its length and a loudness value per video frame (30 a second), which moves the speaker's mouth.
Children's voices are raised a little in pitch (same speed) so they sound like children.
Model files: https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
"""
import argparse, json, os, subprocess, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

FPS = 30
SR = 24000


def pitch_up(path, factor):
    """Raise pitch by `factor` and keep the length the same (ffmpeg asetrate + atempo)."""
    tmp = path + ".tmp.wav"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-af",
                    f"asetrate={SR}*{factor},aresample={SR},atempo={1 / factor:.5f}", tmp], check=True)
    os.replace(tmp, path)


def level(audio, target_db=-20.0, peak=0.89):
    """Every line at the same loudness (speech RMS), without clipping."""
    voiced = audio[np.abs(audio) > 0.01]
    rms = np.sqrt(np.mean(voiced ** 2)) if len(voiced) else 1e-3
    gain = 10 ** (target_db / 20) / max(rms, 1e-4)
    gain = min(gain, peak / max(np.max(np.abs(audio)), 1e-4))
    return (audio * gain).astype(np.float32)


def envelope(audio):
    """Loudness per video frame, 0..1, smoothed a touch so the mouth does not flicker."""
    hop = SR // FPS
    n = int(np.ceil(len(audio) / hop))
    rms = np.array([np.sqrt(np.mean(audio[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    top = np.percentile(rms, 92) or 1.0
    env = np.clip(rms / top, 0, 1)
    env = np.convolve(env, [0.25, 0.5, 0.25], mode="same")
    env[env < 0.12] = 0
    return [round(float(v), 2) for v in env]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("out")
    ap.add_argument("--model", default="kokoro-v1.0.onnx")
    ap.add_argument("--voices", default="voices-v1.0.bin")
    ap.add_argument("--only", default="")
    ap.add_argument("--level-only", action="store_true", help="only even out the loudness of lines already recorded")
    a = ap.parse_args()
    if a.level_only:
        for root, _, files in os.walk(a.out):
            for name in files:
                if name.endswith(".wav"):
                    f = os.path.join(root, name)
                    audio, sr = sf.read(f, dtype="float32")
                    sf.write(f, level(audio), sr)
        return
    k = Kokoro(a.model, a.voices)
    data = json.load(open(a.script))
    voices, cartoons = data["voices"], data["cartoons"]
    path = os.path.join(a.out, "timing.json")
    timing = json.load(open(path)) if os.path.exists(path) else {}
    only = [x for x in a.only.split(",") if x]
    for c in cartoons:
        if only and c["id"] not in only:
            continue
        d = os.path.join(a.out, c["id"])
        os.makedirs(d, exist_ok=True)
        beats = []
        for bi, beat in enumerate(c["beats"]):
            lines = []
            for li, line in enumerate(beat.get("lines", [])):
                v = voices[line["who"]]
                audio, sr = k.create(line["text"], voice=v["voice"], speed=v.get("speed", 1.0), lang="en-us")
                f = os.path.join(d, f"{bi}-{li}.wav")
                sf.write(f, audio, sr)
                if v.get("pitch"):
                    pitch_up(f, v["pitch"])
                    audio, sr = sf.read(f, dtype="float32")
                audio = level(audio)
                sf.write(f, audio, sr)
                lines.append({"file": f"{bi}-{li}.wav", "dur": round(len(audio) / sr, 3), "env": envelope(audio)})
            beats.append(lines)
        timing[c["id"]] = beats
        json.dump(timing, open(path, "w"))
        print(c["id"], sum(l["dur"] for b in beats for l in b), "s of speech")


if __name__ == "__main__":
    main()

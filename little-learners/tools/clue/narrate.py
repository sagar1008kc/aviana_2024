"""Clue Club voices, step 2: records every line with Kokoro (open-source, Apache-2.0), on this computer.

    python little-learners/tools/clue/narrate.py WORK/clue.json little-learners/public/clue \
        --model kokoro-v1.0.onnx --voices voices-v1.0.bin [--only cookies,rain]

Writes public/clue/<level>/<name>.mp3 (mono, 64 kbit/s) and src/clue/voice-lengths.json with each clip's length,
which the game uses to time captions when a browser can't play the sound. Nothing is sent anywhere.
Children's voices are raised a little in pitch (same speed) so they sound like children.
"""
import argparse, json, os, subprocess
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SR = 24000
HERE = os.path.dirname(os.path.abspath(__file__))
LENGTHS = os.path.join(HERE, "..", "..", "src", "clue", "voice-lengths.json")


def level(audio, target_db=-19.0, peak=0.89):
    voiced = audio[np.abs(audio) > 0.01]
    rms = np.sqrt(np.mean(voiced ** 2)) if len(voiced) else 1e-3
    gain = min(10 ** (target_db / 20) / max(rms, 1e-4), peak / max(np.max(np.abs(audio)), 1e-4))
    return (audio * gain).astype(np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("out")
    ap.add_argument("--model", default="kokoro-v1.0.onnx")
    ap.add_argument("--voices", default="voices-v1.0.bin")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    k = Kokoro(a.model, a.voices)
    only = [x for x in a.only.split(",") if x]
    lengths = json.load(open(LENGTHS)) if os.path.exists(LENGTHS) else {}
    for c in json.load(open(a.script))["clips"]:
        if only and c["file"].split("/")[0] not in only:
            continue
        audio, sr = k.create(c["text"], voice=c["voice"], speed=c.get("speed", 1.0), lang="en-us")
        audio = level(audio)
        # A short breath of silence before and after, so lines never sound clipped.
        pad = np.zeros(int(sr * 0.12), dtype=np.float32)
        audio = np.concatenate([pad, audio, pad])
        out = os.path.join(a.out, c["file"])
        os.makedirs(os.path.dirname(out), exist_ok=True)
        wav = out[:-4] + ".wav"
        sf.write(wav, audio, sr)
        af = f"asetrate={sr}*{c['pitch']},aresample={sr},atempo={1 / c['pitch']:.5f}" if c.get("pitch") else "anull"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-af", af, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "64k", out], check=True)
        os.remove(wav)
        lengths[c["file"]] = round(len(audio) / sr, 2)
        print(c["file"], lengths[c["file"]])
    json.dump(dict(sorted(lengths.items())), open(LENGTHS, "w"), indent=0)


if __name__ == "__main__":
    main()

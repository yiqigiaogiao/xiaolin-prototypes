"""Render changed presenter lines with the authorized local voice, outside the web build."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parent
voice = root / "voice"


def digest(data):
    return hashlib.sha256(data).hexdigest()[:20]


def changed():
    lines = json.loads((root / "presenter.json").read_text(encoding="utf-8"))
    index = json.loads((voice / "index.json").read_text(encoding="utf-8"))
    for key, text in lines.items():
        if not re.fullmatch(r"[A-Za-z0-9-]+", key) or not text.strip():
            raise ValueError(f"请检查讲稿 {key}")
        path = voice / (key + ".mp3")
        previous = index.get(key, {})
        if path.exists() and path.stat().st_size:
            if previous.get("text") == digest(text.encode()):
                continue
            # Preserve new, manually recorded takes awaiting review.
            if previous.get("audio") != digest(path.read_bytes()):
                print(key, "已有新录音，保留待核对")
                continue
        yield key, text


def render(home, items):
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    import mlx.core as mx
    from mlx_audio.tts.utils import load_model
    import numpy as np
    from scipy.io import wavfile

    rate, samples = wavfile.read(home / "ref.wav")
    if rate != 24000 or samples.ndim != 1 or samples.dtype != np.int16:
        raise ValueError("参考录音需要 24 kHz 单声道 16 位 PCM")
    transcript = (home / "transcript.txt").read_text(encoding="utf-8").strip()
    model = load_model(str((home / "tts").resolve(strict=True)))
    ref = mx.array(samples.astype("float32") / 32768)
    mx.random.seed(5531)
    with tempfile.TemporaryDirectory(dir=voice) as temp:
        for i in range(0, len(items), 8):
            batch = items[i:i + 8]
            results = model.batch_generate(
                [text for _, text in batch], lang_code="chinese", ref_audio=ref,
                ref_text=transcript, temperature=.62, max_tokens=235, top_k=25, top_p=.93)
            for result in results:
                key = batch[result.sequence_idx][0]
                if result.token_count >= 235:
                    raise ValueError(f"{key} 可能被截断，请缩短讲稿后重试")
                audio = np.array(result.audio.astype(mx.float32)).reshape(-1)
                wav = Path(temp) / "clip.wav"
                wavfile.write(wav, result.sample_rate, np.int16(np.clip(audio, -1, 1) * 32760))
                subprocess.run(["ffmpeg", "-v", "error", "-i", str(wav), "-map_metadata", "-1",
                                "-af", "highpass=f=65,loudnorm=I=-17:TP=-2:LRA=8", "-ar", "24000",
                                "-ac", "1", "-b:a", "64k", str(Path(temp) / (key + ".mp3"))], check=True)
        for key, _ in items:
            name = key + ".mp3"
            (Path(temp) / name).replace(voice / name)
            print(key, "配音已生成，待核对")


if __name__ == "__main__":
    pending = list(changed())
    if pending:
        if len(sys.argv) != 2:
            sys.exit("请指定本地音色目录。待生成 " + "、".join(k for k, _ in pending))
        render(Path(sys.argv[1]), pending)
    else:
        print("没有待合成的讲稿")

"""Build article MP3s locally with Kokoro. Models stay outside the public build."""
import json
import re
import subprocess
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro
from num2words import num2words

cache = Path.home() / ".cache/portfolio-kokoro"
output = Path("assets/audio")
output.mkdir(parents=True, exist_ok=True)


def spoken(text):
    def number(match):
        value = match[0].replace(",", "")
        if "." in value:
            return num2words(float(value))
        return num2words(int(value))
    text = re.sub(r"\d+(?:,\d{3})*(?:\.\d+)?", number, text)
    return text.replace("%", " percent").replace("CRM", "C R M").replace("GTM", "G T M")


def render(model, blocks, path):
    frames, starts, count = [], [], 0
    for block in blocks:
        for sentence in block:
            starts.append(round(count/24000, 3))
            samples, rate = model.create(spoken(sentence.strip()), voice="af_heart", speed=1.01)
            assert rate == 24000 and samples.size > 0
            pause = np.zeros(9200 if sentence == block[-1] else 4200, dtype=np.float32)
            frames.extend([samples, pause])
            count += samples.size + pause.size
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", "24000",
                    "-ac", "1", "-i", "-", "-af", "loudnorm=I=-18:TP=-2:LRA=8",
                    "-ar", "24000", "-b:a", "80k", str(path.with_suffix(".mp3"))],
                   input=np.concatenate(frames).astype("<f4").tobytes(), check=True)
    path.with_suffix(".json").write_text(json.dumps(dict(blocks=blocks, starts=starts)))
    print(path, round(count/24000), flush=True)


def main():
    model = None
    for post in json.loads(Path("posts.json").read_text()):
        path = output / post["slug"]
        text = [post["title"], post["summary"]] + [s for pair in post["sections"] for s in pair]
        if path.with_suffix(".json").exists() and path.with_suffix(".mp3").exists():
            old = json.loads(path.with_suffix(".json").read_text())
            if ["".join(block) for block in old["blocks"]] == text:
                continue
        split = """const seg=new Intl.Segmenter('en',{granularity:'sentence'});
        console.log(JSON.stringify(JSON.parse(process.argv[1]).map(t=>Array.from(seg.segment(t),s=>s.segment))))"""
        blocks = json.loads(subprocess.check_output(["node","-e",split,json.dumps(text)]))
        if model is None:
            model = Kokoro(str(cache/"kokoro-v1.0.onnx"), str(cache/"voices-v1.0.bin"))
        render(model, blocks, path)


if __name__ == "__main__":
    main()

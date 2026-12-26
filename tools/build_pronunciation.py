"""Prepares the pronunciation (phonemes) of every card and introduction, so that the phone only computes the sound.

python3 tools/build_pronunciation.py sk_SK-lili-medium.onnx

Run it after a change of the text, of the introductions or of the cutting of cards, then run tools/encrypt.py.
Needs private/data.js (tools/decrypt.py), node and `pip install piper-tts`. The model with its .json file is at
https://huggingface.co/rhasspy/piper-voices/tree/main/sk/sk_SK/lili/medium
"""

import json
import re
import subprocess
import sys

import vault
from piper import PiperVoice


def clean(text: str) -> str:
    """Drops what is not read aloud; a dash becomes a pause."""
    text = re.sub(r'[„“”"‚‘’()\[\]]', "", text).replace("\n", " ")
    text = re.sub(r"\s[-–]\s", ", ", text)
    text = re.sub(r"^[-–]\s*", "", text)
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


def main(model: str):
    voice = PiperVoice.load(model)
    with open(model + ".json") as file:
        known = json.load(file)["phoneme_id_map"]

    def pronounce(text: str) -> str:
        """One sentence per line."""
        sentences = (
            "".join(p for p in sentence if p in known).strip() for sentence in voice.phonemize(clean(text))
        )
        return "\n".join(sentence for sentence in sentences if re.search(r"\w", sentence))

    dump = subprocess.run(
        ["node", str(vault.ROOT / "tools/dump_cards.mjs")], check=True, capture_output=True, text=True
    )
    texts = json.loads(dump.stdout)
    result = {kind: [pronounce(text) for text in items] for kind, items in texts.items()}
    vault.PLAIN_PRONUNCIATION.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
    print(len(result["c"]), "strán,", len(result["i"]), "úvodov")


if __name__ == "__main__":
    main(sys.argv[1])

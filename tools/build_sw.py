"""Writes the list of files and the version into sw.js. Run it after every change of a file of the app.

python3 tools/build_sw.py            updates sw.js
python3 tools/build_sw.py --check    only reports whether it is up to date
"""

import hashlib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SERVICE_WORKER = ROOT / "sw.js"
PATTERNS = [
    "index.html",
    "start.js",
    "manifest.webmanifest",
    "data.enc",
    "hlas/pack.json",
    "icons/*.png",
    "styles/*.css",
    "src/**/*.js",
]


def app_files() -> list[str]:
    return sorted(str(p.relative_to(ROOT)) for pattern in PATTERNS for p in ROOT.glob(pattern))


def version_of(files: list[str]) -> str:
    digest = hashlib.sha256()
    for name in files:
        digest.update(name.encode() + b"\0" + (ROOT / name).read_bytes())
    return digest.hexdigest()[:12]


def generate() -> str:
    files = app_files()
    source = SERVICE_WORKER.read_text()
    source = re.sub(r"const VERSION = .*;", f"const VERSION = '{version_of(files)}';", source, count=1)
    listing = "[\n" + "".join(f"  {json.dumps(name)},\n" for name in files) + "]"
    return re.sub(r"const FILES = \[.*?\];", f"const FILES = {listing};", source, count=1, flags=re.S)


if __name__ == "__main__":
    updated = generate()
    if updated == SERVICE_WORKER.read_text():
        print("sw.js je aktuálny.")
    elif "--check" in sys.argv:
        raise SystemExit("sw.js nie je aktuálny. Spusti: python3 tools/build_sw.py")
    else:
        SERVICE_WORKER.write_text(updated)
        print("sw.js: nová verzia", re.search(r"VERSION = '(\w+)'", updated)[1])

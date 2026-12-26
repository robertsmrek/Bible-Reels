"""Draws icons/icon-*.png from icons/logo.svg.   python3 tools/build_icons.py"""

import pathlib

import cairosvg

ICONS = pathlib.Path(__file__).resolve().parent.parent / "icons"

for size in (180, 192, 512):
    cairosvg.svg2png(
        (ICONS / "logo.svg").read_bytes(),
        write_to=str(ICONS / f"icon-{size}.png"),
        output_width=size,
        output_height=size,
    )

"""Joins the cleaned Bible and Enoch, adds names and motifs, and writes private/data.js (format: docs/data.md).

python3 tools/text_import/assemble.py
"""

import json
import pathlib
import re

from pick_motifs import pick_motifs
from restore_numbers import restore_numbers

PRIVATE = pathlib.Path(__file__).resolve().parents[2] / "private"
IMPORT = PRIVATE / "import"
OUTSIDE_BIBLE = 2

BOOK_NAMES = """
Genezis
Exodus
Levitikus
Numeri
Deuteronómium
Jozue
Sudcovia
Rút
1. Samuelova
2. Samuelova
1. Kráľov
2. Kráľov
1. Kroník
2. Kroník
Ezdráš
Nehemiáš
Tobiáš
Judita
Ester
Jób
Žalmy
Príslovia
Kazateľ
Pieseň piesní
Múdrosť
Sirachovec
Izaiáš
Jeremiáš
Náreky
Baruch
Ezechiel
Daniel
Ozeáš
Joel
Amos
Abdiáš
Jonáš
Micheáš
Nahum
Habakuk
Sofoniáš
Aggeus
Zachariáš
Malachiáš
1. Machabejcov
2. Machabejcov
Matúš
Marek
Lukáš
Ján
Skutky apoštolov
Rimanom
1. Korinťanom
2. Korinťanom
Galaťanom
Efezanom
Filipanom
Kolosanom
1. Solúnčanom
2. Solúnčanom
1. Timotejovi
2. Timotejovi
Títovi
Filemonovi
Hebrejom
Jakubov list
1. Petrov
2. Petrov
1. Jánov
2. Jánov
3. Jánov
Júdov list
Zjavenie Jána
""".strip().split("\n")

# References such as "(1, 1 – 2, 4a)" that the PDF prints next to the headings.
VERSE_RANGE = (
    r"\(?(?:hl\.?\s*)?\d+(?:\s*,\s*\d+[a-z]?)?\s*[-–]\s*\d+(?:\s*,\s*\d+)?[a-z]?(?:\s*\\[^)]*\)?)?\)?"
)


def clean_heading(heading: str) -> str:
    """Several headings may be joined; the last one belongs to the verse. Numbering and references are dropped."""
    parts = []
    for part in re.split(VERSE_RANGE, heading or ""):
        part = re.sub(r"\s*\(?hl\.?\s*\d*\)?$", "", part.strip(" .-–:()")).strip(" .-–")
        part = re.sub(r"^(?:[IVXL]+|[A-Z]|\d+)\.\s+", "", part)
        part = re.sub(r"\s+\d+(,[\d-]+)?$", "", part)
        is_short_code = len(part) <= 5 and re.search(r"\d", part)
        is_numbering = re.fullmatch(r"[\W\dIVXL. ]+", part)
        if len(part) >= 3 and not is_short_code and not is_numbering:
            parts.append(part)
    return parts[-1] if parts else ""


def with_heading(number: str, text: str, heading: str) -> list[str]:
    return [number, text, heading] if heading else [number, text]


def main():
    bible = json.loads((IMPORT / "bible_clean.json").read_text())
    enoch = json.loads((IMPORT / "enoch.json").read_text())

    chapters = [
        [[with_heading(n, text, clean_heading(h)) for n, text, h in chapter["v"]] for chapter in book["ch"]]
        for book in bible["books"]
    ]
    abbreviations = [book["abbr"] for book in bible["books"]]
    motifs = pick_motifs(list(zip(abbreviations, chapters)), min_score=0.55)

    # Indexes (in version 2 of the text) of the verses after which a new one was added.
    added = []
    first_verse = 0
    for abbreviation, book_chapters in zip(abbreviations, chapters):
        starts = []
        for chapter in book_chapters:
            starts.append(first_verse)
            first_verse += len(chapter)
        added += [
            starts[chapter] + position for chapter, position in restore_numbers(abbreviation, book_chapters)
        ]

    books = [
        [name, abbreviation, book["t"], book_chapters, book_motifs]
        for name, abbreviation, book, book_chapters, book_motifs in zip(
            BOOK_NAMES, abbreviations, bible["books"], chapters, motifs, strict=True
        )
    ]
    # Enoch is much shorter, so its scores are lower. New books go to the end: verse indexes must not move.
    [enoch_motifs] = pick_motifs([("En", enoch)], min_score=0.3)
    books.append(["Enoch", "En", OUTSIDE_BIBLE, enoch, enoch_motifs])

    data = json.dumps(books, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    script = (
        f"window.BIBLE={data};window.GONE={json.dumps(bible['removed'])};window.ADDED={json.dumps(added)};"
    )
    (PRIVATE / "data.js").write_text(script)
    print(len(books), "kníh,", sum(len(c) for b in books for c in b[3]), "veršov")


if __name__ == "__main__":
    main()

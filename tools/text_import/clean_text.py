"""Fixes misread letters, quotation marks, spaces and numbers of verses.

python3 tools/text_import/clean_text.py private/import/bible_raw.json private/import/bible_clean.json

The output also has "removed": indexes of bogus verses that existed in version 1 of the app. Progress saved by that
version is shifted by them (state/serialize.js).
"""

import json
import re
import sys

# Capital I read instead of small l.
MISREAD_WORDS = {
    "Iebo": "lebo",
    "Iživých": "živých",
    "Ione": "lone",
    "Iáskou": "láskou",
    "Iuhať": "luhať",
    "Iodi": "lodi",
    "Iisty": "listy",
}
LOWER = "a-zá-ž"
REPLACEMENTS = [
    (rf"\b({'|'.join(MISREAD_WORDS)})\b", lambda match: MISREAD_WORDS[match[1]]),
    (rf"(?<=[{LOWER}])I(?=[{LOWER}])", "l"),
    # an apostrophe instead of the caron
    (r"([ťď])[’'´]", r"\1"),
    (r"t[’'´](?!\w)", "ť"),
    (r"d[’'´](?!\w)", "ď"),
    # marks of notes
    (r"\s*[=>]\s*$", ""),
    (r"/Vg/", "(Vg)"),
    (r"\(\(Vg\)\)", "(Vg)"),
    # quotation marks
    (r",,", "„"),
    (r'(^|[\s(])"', r"\1„"),
    (r'"', "“"),
    # spaces around punctuation
    (r" +([,.;:!?])(?=[\s“)]|$)", r"\1"),
    (r" ([,;])(?=\w)", r"\1 "),
    (rf"(?<=[{LOWER}])([,;])(?=[{LOWER}])", r"\1 "),
    # single mistakes
    (r"boli,\.", "boli,"),
    (r"mieste mieste", "mieste"),
    (r"ich ich", "ich"),
    # spaces at the ends of lines of poems
    (r"[ \t]+\n", "\n"),
    (r"\n[ \t]+", "\n"),
]
NOT_A_VERSE = re.compile(r"[IVXLC]+\.|\.|\(|Alef")


def fix_text(text: str) -> str:
    for pattern, replacement in REPLACEMENTS:
        text = re.sub(pattern, replacement, text)
    return text.strip()


def to_number(text: str) -> int | None:
    return int(text) if text.isdigit() else None


def fix_numbers(verses: list) -> None:
    """A number can lose its tens (1|2 split into two pieces), or the letter O can be read as 0."""
    for i in range(1, len(verses)):
        verse, previous = verses[i], verses[i - 1]
        before, number = to_number(previous[0]), to_number(verse[0])
        after = to_number(verses[i + 1][0]) if i + 1 < len(verses) else None
        if number is None or before is None or number == before + 1:
            continue
        lost_digit = number < before and (before + 1) % 10 == number
        if verse[0] == "0" and verse[1].startswith("n "):
            verse[1] = "O" + verse[1]
            lost_digit = True
        if verse[1].startswith("s ") and number < before:
            verse[1] = verse[1][2:]
            lost_digit = True
        if after == before + 2 or lost_digit:
            if lost_digit:
                previous[1] = re.sub(r"\s+[lI]$", "", previous[1])
            verse[0] = str(before + 1)


def drop_bogus_verses(verses: list, first_index: int) -> tuple[list, list[int]]:
    """Numbers of sections and stray punctuation were taken for verses. Returns good verses and removed indexes."""
    kept, removed = [], []
    carried_text = carried_heading = ""
    for index, (number, raw_text, heading) in enumerate(verses, first_index):
        text = raw_text.strip()
        if NOT_A_VERSE.fullmatch(text):
            removed.append(index)
            carried_text = {"Alef": "Alef\n", "(": "("}.get(text, "")
            carried_heading = heading
        elif kept and text in (",", ")", "ako"):
            removed.append(index)
            kept[-1][1] += " ako" if text == "ako" else text
        else:
            follows_removed_start = not kept and index - 1 in removed
            if carried_text or follows_removed_start:
                heading = f"{carried_heading} {heading}".strip()
            text = fix_text(re.sub(r"^\(\)\s*", "", carried_text + raw_text))
            kept.append([number, text, heading])
            carried_text = ""
    return kept, removed


def main(source: str, target: str):
    with open(source) as file:
        books = json.load(file)
    removed = []
    index = 0
    for book in books:
        for chapter in book["ch"]:
            count = len(chapter["v"])
            fix_numbers(chapter["v"])
            chapter["v"], bogus = drop_bogus_verses(chapter["v"], index)
            removed += bogus
            index += count
    with open(target, "w") as file:
        json.dump({"books": books, "removed": removed}, file, ensure_ascii=False)
    print(sum(len(chapter["v"]) for book in books for chapter in book["ch"]), "veršov, odstránené:", removed)


if __name__ == "__main__":
    main(*sys.argv[1:3])

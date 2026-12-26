"""Extracts the Book of Enoch from the Slovak PDF (R. H. Charles) and fixes a few slips of its translation.

python3 tools/text_import/parse_enoch.py enoch.pdf private/import/enoch.json

Needs pdftotext (poppler). The result is a list of chapters, each a list of [number, text] or [number, text, heading].
"""

import json
import re
import subprocess
import sys

PAGE_FURNITURE = re.compile(r"\d{1,2}|(\d+ )?Kniha( Enocha)?|Enocha( \d+)?")
CHAPTER = re.compile(r"KAPITOLA (\d+)")
SECTION = re.compile(r"(\d+)\s?[-–]\s?\d+\. (.*)")  # "10-27. Od Noemovej smrti po exodus."
VERSE = re.compile(r"(\d+)([ab]?)(\.?) (.*)")
SENTENCE_END = re.compile(r"[.!?:;,“”…]$")

# Plain slips of the machine translation, compared with the English original.
CORRECTIONS = {
    "bedrá mi povolili a latríny sa mi rozpadli": "bedrá mi ochabli a sily ma opustili",
    "ktorý mal zložené pivo": "ktorý bol zložený",
    "voda začala vzplanúť a vystupovať": "voda začala stúpať a vystupovať",
    "ale pre hriešnikov inkvizícia": "ale pre hriešnikov vyšetrovanie",
    "A potom Enoch aj dal a začal rozprávať": "A potom Enoch začal rozprávať",
}


def run(*command: str) -> str:
    return subprocess.run(command, capture_output=True, text=True, check=True).stdout


def read_lines(pdf: str) -> list[str]:
    """Lines in reading order: the pages have two columns."""
    info = run("pdfinfo", pdf)
    pages = int(re.search(r"Pages:\s+(\d+)", info)[1])
    width, height = map(float, re.search(r"Page size:\s+([\d.]+) x ([\d.]+)", info).groups())
    column = str(int(width / 2))
    lines = []
    for page in map(str, range(1, pages + 1)):
        for left in ("0", column):
            area = ["-x", left, "-y", "0", "-W", column, "-H", str(int(height))]
            text = run("pdftotext", "-f", page, "-l", page, *area, "-layout", pdf, "-")
            lines += [re.sub(r"\s+", " ", line).strip() for line in re.split(r"[\n\f]", text)]
    return [line for line in lines if line and not PAGE_FURNITURE.fullmatch(line)]


def starts_verse(match: re.Match, expected: int, verses: list) -> bool:
    """Numbers also occur inside sentences, so only the next expected one starts a verse."""
    number = int(match[1])
    has_letter = bool(match[2])  # 6a, 6b, 7a …
    if number == expected or (has_letter and abs(number - expected) <= 1):
        return True
    # one number can be missing, but then the dot and the end of the previous sentence must be there
    ends_sentence = bool(verses) and SENTENCE_END.search(verses[-1][1])
    return number == expected + 1 and bool(match[3]) and bool(ends_sentence)


def parse(lines: list[str]) -> list:
    chapters = []
    expected = 1
    heading = ""
    i = 0
    while i < len(lines):
        line = lines[i]
        i += 1
        if match := CHAPTER.fullmatch(line):
            assert int(match[1]) == len(chapters) + 1, f"chýba kapitola pred: {line}"
            chapters.append([])
            expected = 1
            continue
        if not chapters:
            continue
        verses = chapters[-1]

        match = SECTION.match(line)
        if match and int(match[1]) == expected:
            heading = match[2]
            while not re.match(r"\d+\.? ", lines[i]):  # the heading runs on to the next line
                heading += " " + lines[i]
                i += 1
            heading = re.sub(r"\s*\(kde .*", "", heading).strip(" .").replace("- ", "-")
            continue

        match = VERSE.match(line)
        if match and starts_verse(match, expected, verses):
            verses.append([match[1] + match[2], match[4]] + ([heading] if heading else []))
            heading = ""
            expected = int(match[1]) + 1
        elif verses:
            verses[-1][1] += " " + line
        else:  # short chapters have no numbers
            verses.append(["1", line])
            expected = 2
    return chapters


def split_inner_verses(verses: list) -> None:
    """Finds a missing verse whose number is in the middle of a line."""
    for i in range(len(verses) - 1, -1, -1):
        number = verses[i][0]
        if not number.isdigit():
            continue
        following = str(int(number) + 1)
        if any(verse[0] == following for verse in verses):
            continue
        match = re.search(rf"(?<=[.!?“”]) {following}\. (?=[A-ZÁ-Ž„])", verses[i][1])
        if match:
            text = verses[i][1]
            verses.insert(i + 1, [following, text[match.end() :]])
            verses[i][1] = text[: match.start()]


def correct(text: str) -> str:
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)
    for wrong, right in CORRECTIONS.items():
        text = text.replace(wrong, right)
    return text.strip()


def main(pdf: str, target: str):
    chapters = parse(read_lines(pdf))
    for verses in chapters:
        split_inner_verses(verses)
        for verse in verses:
            verse[1] = correct(verse[1])
    with open(target, "w") as file:
        json.dump(chapters, file, ensure_ascii=False)
    print(len(chapters), "kapitol,", sum(map(len, chapters)), "veršov")


if __name__ == "__main__":
    main(*sys.argv[1:3])

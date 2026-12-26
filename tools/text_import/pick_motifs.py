"""Chooses the motif of the picture for every chapter by the words it contains.

A word counts more the rarer it is in the whole text, so that common words ("Boh", "syn") do not win everywhere.
"""

import re
import unicodedata

# The names and the order match MOTIFS in src/art/motifs.js. The patterns are for text without diacritics.
MOTIF_WORDS = {
    "more": (
        r"mor(e|a|i|om|sk\w*)|vod(a|y|u|ou|e|ach|ami)|vln\w*|riek\w*|jordan\w*|lod\w*|"
        r"ryb(y|a|ar\w*)?|sieť"
    ),
    "hviezdy": (r"hviezd\w*|obloh\w*|noc(i|ou|ami)?|mesiac\w*|hviezd\w*|nebesk\w*|tm(a|y|e|u|ou)"),
    "hory": (r"vrch\w*|hor(a|u|y|e|ou|ach)|sion\w*|sinaj\w*|skal\w*|pahork\w*"),
    "pust": (r"pust\w*|piesok|piesk\w*|egypt\w*|prach\w*|stan(y|u|och|e|om)?|tabor\w*"),
    "ohen": (r"ohe?n\w*|plame\w*|horel\w*|spal\w*|zapal\w*|uhli\w*|celostn\w*"),
    "svetlo": (r"svetl\w*|slav(a|u|y|e|ou)|slnk\w*|ziar\w*|anjel\w*|vzkries\w*|zjav\w*"),
    "dazd": (r"dazd\w*|potop\w*|oblak\w*|mrac\w*|burk\w*|hrom\w*|slz\w*|plac\w*|krupobiti\w*"),
    "strom": (
        r"strom\w*|vini[cč]\w*|koren\w*|ovoci\w*|oliv\w*|figov\w*|cedr\w*|ratoles\w*|halu\w*|"
        r"raj(a|i|u)?"
    ),
    "obilie": (
        r"obil\w*|pole|pol(i|a|ia|iach)|chlieb|chleb\w*|zatv\w*|zrn\w*|siat\w*|rozsieva\w*|klas\w*|"
        r"muk(a|y|u)|hlad(u|om)?|psenic\w*"
    ),
    "chram": (
        r"chram\w*|dom(u|e|om)?|bran\w*|svatyn\w*|svatostan\w*|oltar\w*|stlp\w*|nadvor\w*|mur\w*|"
        r"knaz\w*"
    ),
    "kopije": (r"mec\w*|vojsk\w*|boj\w*|kopij\w*|nepriatel\w*|vojn\w*|vojak\w*|pobi\w*|porazil\w*|jazdc\w*"),
    "struny": (
        r"spieva\w*|spev\w*|piesen\w*|piesn\w*|harf\w*|citar\w*|chval\w*|zalm\w*|aleluja|jasaj\w*|"
        r"oslavuj\w*|trub\w*"
    ),
    "vietor": (r"duch\w*|viet?or\w*|vetr\w*|dych\w*|holub\w*|vta\w*|kridl\w*|orl\w*"),
    "kriz": (r"kriz(a|i|om|u|uj|ov\w*)?|ukrizov\w*|umuc\w*"),
    "kruhy": (r"syn(a|ovia|ov|om|ovi)?|splodil\w*|pokoleni\w*|rod(u|y|ov|ina\w*)?|mudros\w*|srdc\w*"),
}
FALLBACK = "kruhy"
# Famous chapters whose picture was chosen by hand: (book, chapter) -> motif
CHOSEN = {
    ("Gn", 1): "svetlo",
    ("Gn", 7): "dazd",
    ("Gn", 8): "more",
    ("Ex", 14): "more",
    ("Ž", 23): "obilie",
    ("Lk", 2): "hviezdy",
}
CROSS_BONUS = 1.6  # the cross is important wherever it is mentioned more than twice

NAMES = list(MOTIF_WORDS)
PATTERNS = [re.compile(rf"\b(?:{words})\b") for words in MOTIF_WORDS.values()]


def normalize(text: str) -> str:
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower()


def count_words(verses: list) -> tuple[int, list[int]]:
    text = normalize(" ".join(verse[1] for verse in verses))
    return len(text.split()), [len(pattern.findall(text)) for pattern in PATTERNS]


def pick_motifs(books: list[tuple[str, list]], min_score: float) -> list[str]:
    """Takes (abbreviation, chapters). Returns one hexadecimal digit per chapter, joined for every book."""
    counted = [[count_words(chapter) for chapter in chapters] for _, chapters in books]
    flat = [chapter for book in counted for chapter in book]
    all_words = sum(words for words, _ in flat)
    totals = [sum(hits[i] for _, hits in flat) for i in range(len(NAMES))]

    def score(words: int, hits: list[int], i: int) -> float:
        if not totals[i]:
            return 0
        expected = words * totals[i] / all_words
        bonus = CROSS_BONUS if NAMES[i] == "kriz" and hits[i] > 2 else 1
        return hits[i] / (expected + 2) * bonus

    result = []
    for (abbreviation, _), chapters in zip(books, counted):
        digits = ""
        for number, (words, hits) in enumerate(chapters, 1):
            scores = [score(words, hits, i) for i in range(len(NAMES))]
            best = scores.index(max(scores))
            name = NAMES[best] if scores[best] >= min_score else FALLBACK
            digits += f"{NAMES.index(CHOSEN.get((abbreviation, number), name)):x}"
        result.append(digits)
    return result

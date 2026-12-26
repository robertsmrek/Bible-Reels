"""Made-up text with the same books, chapters and numbers of verses as the real one.

The real translation is protected by copyright and encrypted. With this one the app can be developed and tested without
the password: tools/serve.py --sample.
"""

import json
import random

import vault

SAMPLE_PASSWORD = "test"
STRUCTURE = vault.ROOT / "tests/structure.json"
WORDS = (
    "slovo svetlo cesta more hora púšť oheň dážď strom pole chrám meno srdce ruka mesto dom kráľ prorok ľud "
    "otec matka syn dcéra pastier ovca chlieb víno voda zem nebo noc deň ráno večer pokoj radosť viera nádej "
    "láska pravda život povedal prišiel videl počul odišiel vstal hľadal našiel dal vzal poslal volal veľký "
    "malý nový starý dobrý celý prvý a i v z s k o do na pod nad pred po pri od"
).split()


def make_sentence(rng: random.Random) -> str:
    words = [rng.choice(WORDS) for _ in range(rng.randint(5, 14))]
    if len(words) > 9:
        words[4] += ","
    return " ".join(words).capitalize() + "."


def make_verse(rng: random.Random) -> str:
    kind = rng.random()
    if kind < 0.02:  # long verses are cut into more cards
        return " ".join(make_sentence(rng) for _ in range(12))
    if kind < 0.15:  # poems have lines
        return "\n".join(make_sentence(rng)[:60] for _ in range(3))
    return " ".join(make_sentence(rng) for _ in range(rng.randint(1, 3)))


def make_text() -> str:
    """The same script that is in data.enc; always the same."""
    rng = random.Random(1)
    books = []
    for book in json.loads(STRUCTURE.read_text()):
        chapters = []
        for numbers in book["chapters"]:
            numbers = numbers.split() if isinstance(numbers, str) else [str(i + 1) for i in range(numbers)]
            verses = [[number, make_verse(rng)] for number in numbers]
            verses[0].append("Ukážkový nadpis")
            chapters.append(verses)
        books.append([book["name"], book["abbr"], book["part"], chapters, book["motifs"]])
    return f"window.BIBLE={json.dumps(books, ensure_ascii=False)};window.GONE=[];"


def encrypt_sample() -> bytes:
    """A replacement of data.enc with the password `test`."""
    salt = bytes(vault.SALT_SIZE)
    return salt + vault.seal(make_text().encode(), vault.derive_key(SAMPLE_PASSWORD, salt))

"""Gives back the numbers of verses that are missing in the PDF.

The numbers of 372 verses are not in the PDF, so their text was joined to the previous verse. The places were found by
reading: most of them start a sentence, and often a trace of the number is left, read as letters ("zo Erastus" = 20).
The division follows the Catholic numbering (Nova Vulgata) that the rest of the text uses.
"""

import re

# (book, chapter, wrong number, which verse with that number, right number)
RENUMBERED = [
    ("Gn", 2, "16", 1, "17"),
    ("Gn", 44, "12", 1, "11"),
    ("Nm", 7, "55", 2, "58"),
    ("1Sam", 28, "28", 1, "25"),
    ("Neh", 7, "9", 1, "8"),
    ("Prís", 12, "11", 1, "12"),
    ("Prís", 12, "10", 1, "11"),
    ("Prís", 12, "9", 1, "10"),
    ("Prís", 12, "8", 2, "9"),
    ("Mk", 9, "46", 1, "44"),
]

# Leftovers around verses that some manuscripts do not have.
CORRECTIONS = {
    ("Mk", 9, "43"): (" (,", ""),
    ("Mk", 9, "44"): ("Kde ich", "(Kde ich"),
    ("Mk", 9, "45"): (" ( ako)", ""),
}

# book -> chapter -> number of the missing verse -> how it begins, or (how it begins in the PDF, how it should)
SPLITS = {
    "Gn": {
        1: {21: "A Boh stvoril veľké", 25: "Boh urobil divú"},
        2: {16: "A Pán, Boh, prikázal"},
        5: {13: "Po Malaleelovom"},
        6: {19: "A z každého druhu"},
        7: {7: "I vošiel Noe", 8: "Aj z čistých", 14: "Oni a všetky zvieratá", 15: "vošli k Noemovi"},
        8: {
            10: "Potom čakal ďalších",
            11: "A holubica priletela",
            20: "Tu Noe postavil",
            21: "I zavoňal Pán",
        },
        9: {16: "V oblakoch bude"},
        10: {18: "Aradovia, Samarovia", 29: "Ofir, Hevila"},
        11: {29: "Abram a Nachor sa oženili"},
        15: {2: "Abram odpovedal", 15: "Ty však v pokoji"},
        16: {8: ("sa povedal jej", "a povedal jej")},
        18: {3: "a povedal: „Pane, ak"},
        19: {18: "Lot im povedal", 24: "A Pán dal padať"},
        24: {17: "Sluha jej bežal", 38: "Ale pôjdeš do domu", 39: "Keď som však svojmu"},
        25: {2: "a porodila mu"},
        27: {33: "Izák sa náramne"},
        29: {2: "I zadíval sa", 8: ("A Oni však", "Oni však")},
        30: {10: "A Liina slúžka"},
        31: {32: "U koho však nájdeš"},
        35: {10: "A Boh mu povedal"},
        36: {2: "Ezau si vzal ženy"},
        37: {20: "Poďte, zabijeme ho"},
        39: {8: "On však odoprel", 11: "V istý deň sa"},
        41: {12: "A bol tam s nami", 23: "Lenže div, po nich"},
        43: {2: "Keď už strovili"},
        44: {12: "A on začal hľadať", 31: "on by zomrel"},
        45: {17: "A faraón vravel"},
        46: {29: "Jozef dal zapriahnuť"},
        49: {31: "Veď tam pochovali"},
    },
    "Ex": {
        1: {18: "Tu si dal egyptský"},
        6: {5: "Ja som počul"},
        9: {14: "Lebo tentoraz", 18: "zajtra o tejto"},
        12: {2: "„Tento mesiac", 48: "Ak je pri tebe"},
        14: {11: "A Mojžišovi vraveli", 18: "aby Egypťania poznali", 20: "Takto sa dostal medzi"},
        16: {20: "Oni však nepočúvali", 35: "A Izraeliti jedli"},
        21: {13: "Ak to však neurobil"},
        23: {8: "Dar neprijmeš"},
        25: {32: "Z jeho bokov"},
        28: {5: ("S Použijú na to", "Použijú na to")},
        30: {
            15: "Bohatý nedá viac",
            17: "Potom Pán hovoril",
            24: "päťsto šeklov kasie",
            25: "Z toho pripravíš",
            27: "stôl so všetkým",
        },
        31: {14: "Zachovávajte moju sobotu, nech vám"},
        34: {9: "a povedal: „Ak som, Pane"},
        36: {15: "Každý koberec bol"},
        38: {11: "Na severnú stranu", 24: "Všetkého zlata"},
        39: {10: "Vyložili ho štyrmi"},
        40: {8: "Potom ohraď", 19: "ponad stánok"},
    },
    "Lv": {
        2: {6: "Polámeš ju"},
        7: {26: "V nijakom svojom"},
        8: {
            5: ("s a Mojžiš povedal", "a Mojžiš povedal"),
            8: ("s pripevnil naň", "pripevnil naň"),
            24: "Potom kázal pristúpiť",
        },
        9: {3: "A Izraelitom povedz"},
        10: {10: "aby ste tak vedeli"},
        11: {42: "Nič, čo sa plazí", 44: "Lebo ja, Pán, som váš"},
        19: {15: "Na súde sa nedopúšťaj"},
        20: {25: "Preto rozlišujte"},
        22: {16: "a nech neuvaľujú"},
        24: {21: "Kto zabije nejaké"},
        27: {3: "tak muža vo veku", 8: "Ak by však niekto", 11: "Ak by šlo o nečisté", 25: "Každý odhad"},
    },
    "Nm": {
        2: {2: "Izraeliti budú táboriť", 12: "Pri ňom sa utáborí", 24: "Všetkých prehliadnutých"},
        3: {4: "Ale Nadab", 10: "Árona a jeho synov poveríš", 37: "ďalej stĺpy nádvoria"},
        4: {11: "Aj zlatý oltár"},
        7: {28: "jeden cap", 39: "jeden býček", 57: "jeden býček"},
        14: {8: "Ak je nám Pán"},
        17: {7: "Mojžiš položil palice"},
        19: {10: "Ten, čo zbieral"},
        20: {2: "A keď ľud nemal"},
        21: {9: "Mojžiš teda urobil"},
        25: {15: "Meno zabitej"},
        26: {24: ("za z Jasuba", "z Jasuba")},
        29: {38: "a tiež jedného capa"},
        32: {35: "Etrot-Sofan", 38: "Nabo, Balmeon"},
        33: {4: "a kým Egypťania"},
        35: {3: "Mestá budú pre nich"},
    },
    "Dt": {
        5: {10: "ale zmilúvam sa"},
        6: {7: "poúčaj o nich", 18: "a rob, čo je", 23: "Nás však vyviedol"},
        9: {20: "Aj na Árona"},
        20: {4: ("a veď Pán, váš", "veď Pán, váš")},
        24: {11: "ale budeš stáť vonku"},
        31: {12: "Zhromaždíš všetok ľud"},
        34: {4: "A Pán mu povedal"},
    },
    "Joz": {
        2: {9: "a vravela mužom"},
        4: {22: "oznámite svojim deťom"},
        8: {25: "Všetkých padlých"},
        9: {2: "zhromaždili sa, aby"},
        10: {16: "Tých päť kráľov", 17: "Tu Jozuemu hlásili"},
        13: {5: "taktiež územie Giblitov", 10: "ďalej všetky mestá", 30: "od Manaima"},
        19: {4: "Eltolad", 28: "Abran, Rohob"},
        21: {5: "Ostatní Kaátovci", 14: "Jeter s jeho"},
    },
    "Sdc": {
        1: {30: "Zabulon nevypudil"},
        3: {28: "Keď im zavelil"},
        11: {25: "A teraz: si ty"},
        19: {3: ("o keď sa jej", "keď sa jej"), 17: "Keď zdvihol oči", 21: "Potom ho uviedol"},
    },
    "1Sam": {
        14: {32: "Preto sa ľud vrhol", 35: "Šaul však postavil"},
        17: {14: "Dávid bol najmladší", 22: "Dávid zložil"},
        19: {22: "Išiel aj sám"},
        20: {15: "neodopri nikdy", 18: "Jonatán mu povedal"},
        23: {2: "Dávid sa dopytoval"},
        28: {17: "Pán ti urobil"},
        30: {23: "Ale Dávid povedal"},
    },
    "2Sam": {
        12: {23: "Teraz je však", 28: "Preto teraz zhromaždi"},
        13: {2: "Amnon sa trápil", 4: "I spýtal sa ho", 20: "Vtom ju oslovil", 24: "Absolón išiel ku"},
        14: {2: "Preto Joab poslal"},
        17: {20: "Absolónovi sluhovia"},
        18: {4: "Kráľ im povedal", 9: "Absolón sa náhodou", 25: "Pozorovateľ zavolal"},
        20: {4: "Potom kráľ povedal"},
        21: {8: "Kráľ Dávid vzal", 21: "Keď sa rúhal"},
        24: {2: "Preto kráľ povedal"},
    },
    "1Kr": {
        1: {13: "Vyber sa a choď"},
        7: {45: "Potom hrnce"},
        9: {18: "Bálat, Tamar"},
        11: {4: "Keď bol Šalamún"},
        19: {7: "Tu prišiel Pánov"},
        22: {20: "A Pán povedal: „Kto"},
    },
    "2Kr": {
        1: {8: "Odpovedali mu"},
        4: {24: "Osedlala osla"},
        6: {29: "Uvarili sme teda"},
        10: {20: "Potom Jehu rozkázal"},
        11: {10: "a kňaz dal veliteľom"},
        12: {13: "A z peňazí", 14: "ale dávali ich"},
        13: {11: "Robil, čo sa Pánovi"},
        20: {3: "„Ach, Pane, spomeňže", 5: "„Vráť sa a povedz"},
        23: {23: "Až v osemnástom"},
    },
    "1Krn": {
        1: {16: "Arad, Samar"},
        5: {14: "To sú synovia Abihaila"},
        6: {42: "Áronovým synom", 44: "Asan a jeho"},
        7: {38: "Jeterovi synovia"},
        8: {18: "Jesamari"},
        12: {14: "Títo z Gadových"},
        14: {9: "Filištínci prišli a", 10: "Vtedy sa Dávid"},
        26: {15: "Pre Obededoma", 16: "Pre Sefima"},
        27: {14: "Jedenásty v jedenástom"},
    },
    "2Krn": {
        6: {35: "ty vyslyš z neba"},
        18: {8: "Nato izraelský kráľ"},
        27: {3: "On opevnil"},
    },
    "Ezd": {
        2: {4: "Šofatiášových"},
        3: {5: "a potom ustavičný"},
        6: {18: "Potom zadelili"},
    },
    "Neh": {
        1: {2: ("z prišiel Chanani", "prišiel Chanani"), 3: "„Pozostalci,“"},
        7: {9: "Šefatiášových", 47: "Kerosových"},
        11: {32: "v Anatote"},
        13: {20: "Kramári a predavači"},
    },
    "Tob": {
        1: {14: "Chodieval som do", 16: "Za dní Salmanasara", 18: "Takisto som tajne"},
    },
    "Jdt": {
        1: {4: "Brány urobil"},
        10: {13: "A idem za Holofernesom"},
        14: {18: "„Tí otroci sa"},
        16: {23: "V dome svojho manžela"},
    },
    "Est": {
        6: {5: "Sluhovia odpovedali"},
        9: {15: "Na štrnásty den"},
        13: {9: "„Pane, Pán a"},
    },
    "Job": {
        26: {8: "vody uzatvára"},
        32: {3: "Aj proti jeho trom"},
    },
    "Ž": {
        13: {3: "Dokedy mi bude"},
        18: {46: "cudzinci blednú"},
        77: {16: "Svojím ramenom"},
    },
    "Prís": {
        22: {25: "aby si tiež"},
    },
    "Pies": {
        8: {7: "Ani veľké vody"},
    },
    "Múd": {
        15: {5: "Keď blázon"},
    },
    "Sir": {
        12: {7: "lebo za všetko tvoje"},
    },
    "Iz": {
        6: {7: "dotkol sa mi úst"},
        7: {13: "Riekol teda"},
        13: {2: "Na holom vrchu"},
        37: {13: "Kde je kráľ Ematu", 35: "„Budem kryť"},
        48: {2: "Veď sa volajú"},
        49: {15: "Či zabudne žena"},
    },
    "Jer": {
        19: {2: ("z choď do", "choď do")},
        22: {4: "Lebo ak budete"},
        32: {6: "Jeremiáš povedal", 17: "Ach, Pane, Jahve"},
        35: {7: "Ani domy nestavajte"},
        42: {2: ("z a povedali", "a povedali")},
        46: {16: "zakolísal sa veľmi"},
    },
    "Bar": {
        1: {4: "a tiež v prítomnosti"},
        2: {23: "odstránim z miest"},
        3: {35: "ak ich zavolá"},
        6: {14: "Má aj dýku"},
    },
    "Ez": {
        2: {8: ("s Ty teda", "Ty teda")},
        14: {20: "budú v nej Noe"},
        21: {15: "Naostrený je"},
        24: {10: "Naklaď dreva"},
        29: {15: "Podlejším než"},
        34: {3: "Mlieko ste pojedli"},
        40: {22: "Jej okná", 43: "Zvnútra dookola"},
        41: {12: "Budova, ktorá bola"},
        48: {15: "Zvyšujúcich päťtisíc"},
    },
    "Dan": {
        2: {42: "A prsty nôh"},
        3: {20: "A mocným chlapom"},
        5: {10: "Na reči kráľ"},
        6: {25: "Na kráľov rozkaz"},
        7: {27: "Kráľovstvo však"},
        9: {21: "ešte som hovoril v"},
        11: {33: "Rozumní z ľudu"},
        13: {25: "A jeden bežal", 31: "Zuzana však bola"},
        14: {30: "A oni ho hodili", 31: "V jame bolo"},
    },
    "Joel": {
        4: {5: "Veď ste zobrali"},
    },
    "Am": {
        7: {13: "V Beteli už"},
    },
    "Jon": {
        4: {3: "Teraz však, Pane"},
    },
    "Ag": {
        1: {2: "„Toto hovorí Pán", 13: "Aggeus, Pánov"},
    },
    "Zach": {
        4: {10: "Lebo tí, čo"},
        8: {8: ("sa privediem ich", "a privediem ich")},
        13: {5: "Každý povie"},
    },
    "1Mach": {
        3: {16: "Keď sa priblížili", 29: "Tu spozoroval"},
        4: {8: "ale Júda hovoril", 35: "Keď Lyziáš videl"},
        6: {27: "Ak ich rýchle"},
        11: {
            29: "Kráľ privolil",
            33: "Židovskému národu",
            34: "Preto im prideľujeme",
            43: "Ale teraz dobre",
            64: "vybral sa proti nim",
        },
        12: {25: "vybral sa im", 30: "Vtedy sa ich"},
        13: {8: "a odpovedali hlasitým"},
        16: {10: "Niektorí utiekli", 15: "Abubov syn"},
    },
    "2Mach": {
        2: {26: "zaumienili sme si"},
        3: {17: "Strach totiž", 19: "Tiež ženy", 24: "Už bol so svojou"},
        4: {34: "Preto sa dal"},
        6: {15: "aby sa nemusel"},
        8: {20: "alebo bitku proti"},
        12: {17: "Odtiaľ tiahli", 19: "Tu vytiahli"},
        13: {13: "Sám sa však"},
        15: {34: "Potom všetci, obrátení", 35: "Potom dal zavesiť"},
    },
    "Mt": {
        1: {23: "„Hľa, panna"},
        4: {15: ("- Krajina Zabulon", "Krajina Zabulon")},
        6: {28: "A čo sa tak"},
        8: {4: "Potom mu Ježiš"},
        12: {4: "Ako vošiel do"},
        24: {17: "kto bude na"},
        25: {44: "Vtedy mu aj"},
    },
    "Mk": {
        1: {44: "a povedal mu: „Daj"},
        2: {8: "Ježiš hneď", 11: "„Hovorím ti"},
        4: {9: "A povedal: „Kto má"},
        7: {6: "On im povedal", 21: "Lebo znútra"},
        9: {36: "Potom vzal dieťa"},
        12: {40: "Vyjedajú domy"},
        14: {41: "Keď prišiel tretí"},
    },
    "Lk": {
        4: {18: "„Duch Pána"},
        5: {10: "Takisto aj Zebedejových"},
        9: {8: "a iní: „Zjavil"},
        13: {24: "„Usilujte sa vojsť"},
        18: {4: "Ale on dlho"},
        21: {6: "„Prídu dni", 17: "Všetci vás budú"},
        22: {44: "A on sa v"},
        24: {11: "Ale im sa zdali"},
    },
    "Jn": {
        13: {15: "Dal som vám"},
        19: {18: "Tam ho ukrižovali", 22: "Pilát odpovedal"},
    },
    "Sk": {
        2: {8: "A ako to, že", 44: "Všetci, čo uverili"},
        5: {20: "„Choďte, staňte"},
        9: {34: "Peter mu povedal"},
        10: {8: ("s všetko im", "všetko im")},
        11: {8: "No ja som"},
        13: {3: "Oni sa postili"},
        17: {15: "Tí, čo odprevádzali"},
        19: {2: ("z a povedal im", "a povedal im")},
        20: {12: "Chlapca priviedli"},
        21: {10: "A keď sme tam"},
        22: {9: "Tí, čo boli so"},
        23: {34: "Prečítal si list"},
        26: {5: ("S Poznajú ma od", "Poznajú ma od")},
    },
    "Rim": {
        2: {8: "s hnevom a"},
        9: {4: "Oni sú Izraeliti", 8: ("s To znamená", "To znamená")},
        10: {9: "Lebo ak svojimi"},
        11: {8: ("s ako je napísané", "ako je napísané"), 18: "nevyvyšuj sa"},
        12: {7: "alebo dar slúžiť"},
    },
    "1Kor": {
        1: {2: ("z Božej cirkvi v", "Božej cirkvi v"), 14: "Ďakujem Bohu"},
        15: {8: ("s a poslednému", "a poslednému")},
    },
    "2Kor": {
        9: {3: "Poslal som však"},
    },
    "Ef": {
        3: {3: "lebo zo zjavenia"},
        6: {20: ("zo ktorého vyslancom", "ktorého vyslancom")},
    },
    "Kol": {
        2: {3: "v ktorom sú skryté"},
        4: {8: ("s ktorého som", "ktorého som")},
    },
    "1Tim": {
        4: {5: ("s lebo sa to", "lebo sa to")},
    },
    "2Tim": {
        2: {2: ("z A čo si", "A čo si")},
        3: {3: "bezcitní"},
        4: {20: ("zo Erastus", "Erastus")},
    },
    "Tit": {
        2: {10: "neokrádajú, ale"},
    },
    "Flm": {
        1: {2: "sestre Apii"},
    },
    "Hebr": {
        5: {2: ("z a mohol mať", "a mohol mať")},
        7: {19: "- veď zákon"},
        8: {12: "pretože sa zľutujem"},
        12: {2: ("z s očami", "s očami"), 20: ("zo nemohli", "nemohli")},
    },
    "Jak": {
        3: {8: ("s no jazyk", "no jazyk")},
        5: {2: ("z Vaše bohatstvo", "Vaše bohatstvo")},
    },
    "1Jn": {
        2: {8: ("s A predsa", "A predsa")},
    },
    "Zjv": {
        18: {5: ("s lebo jeho", "lebo jeho"), 23: "svetlo lampy"},
    },
}

# Labels that also carry the other numbering.
LABELS = {("Dan", 6, 25): "25(24)"}


def leading_number(verse: list) -> int:
    return int(re.match(r"\d+", verse[0])[0])


def renumber(abbreviation: str, chapter: int, verses: list) -> None:
    for book, book_chapter, wrong, occurrence, right in RENUMBERED:
        if (book, book_chapter) == (abbreviation, chapter):
            same = [verse for verse in verses if verse[0] == wrong]
            same[occurrence - 1][0] = right


def split_verse(verses: list, number: int, beginning: str | tuple[str, str], label: str) -> int:
    """Splits the verse before the missing one. Returns its position."""
    in_pdf, correct = beginning if isinstance(beginning, tuple) else (beginning, beginning)
    previous = max(leading_number(verse) for verse in verses if leading_number(verse) < number)
    position = next(i for i, verse in enumerate(verses) if leading_number(verse) == previous)
    text = verses[position][1]
    matches = [match.start() for match in re.finditer(re.escape(in_pdf), text.replace("\n", " "))]
    matches = [start for start in matches if start > 0]
    assert len(matches) == 1, (label, beginning, matches)
    start = matches[0]
    verses[position][1] = text[:start].rstrip()
    verses.insert(position + 1, [label, correct + text[start + len(in_pdf) :]])
    return position


def restore_numbers(abbreviation: str, chapters: list) -> list[tuple[int, int]]:
    """Changes the chapters. Returns (chapter from 0, original position in it) of the verse before every new one."""
    added = []
    for index, verses in enumerate(chapters):
        chapter = index + 1
        renumber(abbreviation, chapter, verses)
        originals = {id(verse): i for i, verse in enumerate(verses)}
        for number, beginning in SPLITS.get(abbreviation, {}).get(chapter, {}).items():
            label = LABELS.get((abbreviation, chapter, number), str(number))
            position = split_verse(verses, number, beginning, label)
            while id(verses[position]) not in originals:  # two missing verses in a row
                position -= 1
            added.append((index, originals[id(verses[position])]))
        for verse in verses:
            wrong, right = CORRECTIONS.get((abbreviation, chapter, verse[0]), ("", ""))
            verse[1] = verse[1].replace(wrong, right, 1)
    return sorted(added)

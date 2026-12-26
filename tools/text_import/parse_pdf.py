"""Extracts books, chapters, verses and headings from the two PDFs of the Bible by position and font.

python3 tools/text_import/parse_pdf.py old_testament.pdf new_testament.pdf private/import/bible_raw.json

The rules fit only these two files. At the end it prints chapters with missing or repeated numbers.
"""

import json
import re
import sys

import pymupdf


def index(d):
    out = []
    pend = None
    for p in (d[0], d[1]):
        for ln in p.get_text().split("\n"):
            s = ln.strip().replace("© P.R.", "").strip()
            m = re.match(r"^(.*?)\s*-\s*((?:\d)?[A-ZŽÚ][^\W\d_]{0,4}1?)$", s)
            if m and m.group(1).isupper():
                out.append((m.group(1).strip(" -"), re.sub(r"(?<=[^\W\d])1$", "", m.group(2))))
                pend = None
                continue
            if re.match(r"^[A-ZÁ-Ž ]+(-[A-ZÁ-Ž ]+)?-\s*$", s):
                pend = s.strip(" -")
                continue
            if pend and re.match(r"^(\d)?[^\W\d_]{1,5}1?$", s):
                out.append((pend, re.sub(r"(?<=[^\W\d])1$", "", s)))
                pend = None
    return out


def parse(fn):
    d = pymupdf.open(fn)
    books = index(d)
    by = {a: {"name": n, "abbr": a, "ch": []} for n, a in books}
    rx = re.compile(
        r"^(" + "|".join(sorted(map(re.escape, by), key=len, reverse=True)) + r")\s?(\d{1,3})?(?:\s*\(.*\))?$"
    )
    ch = None
    skip = False
    head = ""
    vn = None
    prevx1 = 999
    started = False

    def add(t):
        nonlocal head, vn
        if not t.strip() or ch is None:
            return
        v = ch["v"]
        if not v or vn is not None:
            v.append([vn if vn is not None else "1", "", head])
            head = ""
            vn = None
        v[-1][1] += t

    for p in d:
        for b in p.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                sp = l["spans"]
                full = "".join(s["text"] for s in sp).strip()
                if not full:
                    continue
                x0, _, x1, _ = l["bbox"]
                m = rx.match(full)
                if m and x0 > 200:
                    bk = by[m.group(1)]
                    n = int(m.group(2) or 1)
                    ch = {"n": n, "v": []}
                    bk["ch"].append(ch)
                    skip = False
                    vn = None
                    started = True
                    prevx1 = 999
                    continue
                if not started:
                    continue
                big = [s for s in sp if s["size"] >= 8 and s["text"].strip()]
                if big and all(s["size"] > 15 for s in big):
                    skip = True
                    head = ""
                    continue
                allbold = (
                    big
                    and all("Bold" in s["font"] for s in big)
                    and not any(s["size"] < 8 and s["text"].strip() for s in sp)
                )
                if allbold:
                    if re.fullmatch(r"[IVXL]+\.?", full):
                        continue
                    if re.match(r"(Úvod|Prológ|Predslov)\b", full):
                        skip = True
                    if x0 > 90:
                        head = (head + " " + full).strip()
                    continue
                if big and all(10.5 < s["size"] < 11.6 for s in big):
                    continue
                first = True
                for s in sp:
                    t = s["text"]
                    if s["size"] < 8:
                        k = t.strip()
                        if re.match(r"^\d", k):
                            vn = k
                            skip = False
                        continue
                    if "Bold" in s["font"]:
                        k = t.strip(" -–")
                        if k and not re.fullmatch(r"[IVXL]+\.?", k):
                            head = (head + " " + k).strip()
                        continue
                    if skip or not t.strip():
                        if not skip and ch and ch["v"] and vn is None:
                            ch["v"][-1][1] += " "
                        continue
                    if first and vn is None and ch and ch["v"]:
                        ch["v"][-1][1] = ch["v"][-1][1].rstrip() + ("\n" if prevx1 < 440 else " ")
                    add(t)
                    first = False
                prevx1 = x1
    for bk in by.values():
        for c in bk["ch"]:
            for v in c["v"]:
                v[1] = re.sub(r"[ \t]+", " ", v[1]).strip(" -\n")
            c["v"] = [v for v in c["v"] if v[1]]
    return list(by.values())


ot = parse(sys.argv[1])
nt = parse(sys.argv[2])
for b in ot + nt:
    b["ch"] = [c for c in b["ch"] if c["v"]]
for b in ot:
    b["t"] = 0
for b in nt:
    b["t"] = 1
B = ot + nt
json.dump(B, open(sys.argv[3], "w"), ensure_ascii=False, separators=(",", ":"))
tot = 0
bad = []
for b in B:
    nums = [c["n"] for c in b["ch"]]
    if nums != list(range(1, len(nums) + 1)):
        bad.append(
            (
                b["abbr"],
                "chapters",
                sorted(set(range(1, max(nums or [0]) + 1)) - set(nums)),
                [n for n in nums if nums.count(n) > 1][:6],
                len(nums),
            )
        )
    for c in b["ch"]:
        tot += len(c["v"])
        ns = [int(re.match(r"\d+", v[0]).group()) for v in c["v"]]
        miss = set(range(1, max(ns or [0]) + 1)) - set(ns)
        if miss or len(ns) != len(set(ns)) or not ns:
            bad.append((b["abbr"], c["n"], sorted(miss)[:5], len(ns)))
print(len(ot), len(nt), "verses", tot, "chapters", sum(len(b["ch"]) for b in B), "problems", len(bad))
print([(b["abbr"], len(b["ch"])) for b in B])
for x in bad[:80]:
    print(x)
longest = sorted(
    ((len(v[1]), b["abbr"], c["n"], v[0], v[1][-300:]) for b in B for c in b["ch"] for v in c["v"]),
    reverse=True,
)[:8]
for x in longest:
    print(x)

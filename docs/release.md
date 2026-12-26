# Vydanie

GitHub Pages zverejní každý push do `master` asi do minúty. Iný krok nasadenia nie je.

## Bežná zmena kódu alebo vzhľadu

Heslo netreba. Zvýš `VERSION` v `src/pages/about.js` a potom:

```bash
npm run format && npm run lint
npm run build            # bez tohto telefóny novú verziu nedostanú
npm test && npm run test:e2e
git add -A && git commit && git push
```

GitHub po pushnutí spustí tie isté testy (záložka Actions). Pages na ne nečakajú, chybná verzia sa teda zverejní aj tak,
len sa o nej dozvieš hneď.

Telefón stiahne novú verziu na pozadí. Ak ju nájde do 8 sekúnd od otvorenia, hneď sa obnoví, inak ju ukáže pri ďalšom
otvorení.

**Návrat k predošlej verzii:** `git revert <commit>`, `npm run build`, push.

## Zmena textu, úvodov alebo delenia kariet

```bash
python3 tools/decrypt.py                               # vytvorí private/ (je v .gitignore)
# uprav private/data.js alebo src/content/intros.js
python3 tools/build_pronunciation.py sk_SK-lili-medium.onnx
python3 tools/encrypt.py
npm run build
```

Heslo sa pýta v termináli, alebo ho vezme z premennej `BIBLIA_HESLO`. Soľ ostáva rovnaká, takže ho nikto nemusí zadávať
znova. Kto má stiahnutý hlas, dotiahne si len malý súbor výslovnosti.

**Nikdy necommituj** priečinok `private/` ani heslo.

## Zmena hesla

```bash
python3 tools/decrypt.py
python3 tools/encrypt.py --new-password
npm run build
```

Každý ho potom raz zadá. Staré `data.enc` ostáva v histórii gitu a staré heslo ho stále otvorí.

## Verzia pre Claude

`npm run build:claude` vytvorí `build/claude/` (potrebuje `private/data.js`). Text v nej **nie je zašifrovaný**, patrí len
do súkromného artefaktu. Postup sa v nej ukladá do účtu a hlas Lili tam nie je.

## Text úplne od začiatku

Netreba, kým sa nezmenia zdrojové PDF. Skripty sú v `tools/text_import/` v poradí `parse_pdf.py`, `clean_text.py`,
`parse_enoch.py`, `assemble.py`. Chýbajúce čísla veršov dopĺňa `restore_numbers.py`. Výsledok musí mať rovnaké poradie veršov, pozri [data.md](data.md).

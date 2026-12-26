# Bible-Reels

Čítačka Biblie po kartách: jeden ťah prstom, jedna strana. Funguje offline ako appka na ploche telefónu.
Beží na https://biblia.robertsmrek.org (GitHub Pages, vetva `master`).

Je to čistý JavaScript s ES modulmi, **bez frameworku a bez bundlera**. Prehliadač načíta priamo súbory z tohto
repozitára, takže to, čo tu čítaš, naozaj beží.

## Rýchly štart

```bash
npm install                                    # len eslint, prettier a esbuild
pip install -r requirements-dev.txt            # server a testy
npm start                                      # http://localhost:8000, heslo: test
```

`npm start` použije vymyslený text s rovnakými knihami, kapitolami a číslami veršov. Skutočný preklad je chránený
autorským právom, preto je v repozitári len zašifrovaný. S heslom ho otvoríš cez `python3 tools/serve.py`.

## Príkazy

| Príkaz | Čo robí |
| --- | --- |
| `npm start` | lokálny server s ukážkovým textom, bez cache |
| `npm test` | rýchle testy logiky (Node) |
| `npm run test:e2e` | testy celej appky v prehliadači (pytest, Playwright) |
| `npm run lint`, `npm run format` | kontrola a formátovanie |
| `npm run build` | zoznam súborov a verzia v `sw.js`, **treba po každej zmene** |

Pred prvými e2e testami môže byť potrebné `python3 -m playwright install chromium`.

## Kde čo je

```
index.html            kostra obrazovky
start.js              odomkne text a spustí src/main.js
sw.js                 offline režim
src/
  main.js             štart appky, tu začni čítať
  text/               knihy, verše, karty, plány, hľadanie
  content/            úvody ku knihám, témy a príbehy: bežné texty na úpravu
  state/              čo si appka pamätá, ukladanie, zlučovanie dvoch zariadení
  reader/             čítanie: karty, otáčanie, gestá, záložka, počítanie prečítaného
  art/                obrazy kreslené kódom
  playback/           automatické posúvanie a čítanie nahlas
  pages/              Knihy, Uložené, Pokrok, Nastavenia…
  sheets/, share/     spodné panely a editor obrázka na zdieľanie
  lib/                malé pomôcky
styles/               CSS v poradí, v akom sa načítava
hlas/                 hlas Lili: model, worker, zašifrovaná výslovnosť
tools/                šifrovanie, vydanie, príprava textu a hlasu (Python)
tests/                unit/ (Node), e2e/ (pytest)
```

## Ďalšie čítanie

- [docs/architecture.md](docs/architecture.md): ako časti spolupracujú a prečo je to tak
- [docs/data.md](docs/data.md): formát textu a uloženého postupu, čo sa nesmie zmeniť
- [docs/release.md](docs/release.md): vydanie, zmena textu a hesla, verzia pre Claude

## Licencie

`LICENSE` (MIT) platí pre kód. **Neplatí pre text Biblie** v `data.enc` a `hlas/vyslovnost-*.enc`, ktorého práva patria
ich držiteľom. Zdroje textu a licencie hlasu sú v appke v Nastaveniach pod „O aplikácii a zdroje“
(`src/pages/about.js`).

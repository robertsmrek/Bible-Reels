# Architektúra

## Od otvorenia po prvú kartu

```
index.html → start.js → (heslo, len prvýkrát) → window.BIBLE → import src/main.js

   text/library.js        rozdelí text na verše a karty
   state/sync.js          načíta uložený postup
   reader/navigation.js   resumeReading() vyberie balík kariet
   reader/pager.js        showPosition() ho ukáže
```

## Základné pojmy

- **Verš** a **karta** sú všade obyčajné čísla: poradie vo `VERSES` a `CARDS` (`text/library.js`). Karty sa delia podľa
  dĺžky textu, nie podľa displeja, takže sú na každom telefóne rovnaké.
- **Balík** (`session.deck`) je to, cez čo sa práve listuje: celý text, porcia plánu, alebo téma či príbeh. Číslo je
  karta textu, objekt je zvláštna karta (`intro`, `done`, `end`).
- **`state`** je to, čo si appka pamätá. **`session`** je to, čo je práve na obrazovke, a neukladá sa.
- Po zmene `state` treba zavolať `save()`. Ak sa zmenilo niečo v hlavičke, aj `updateHeader()`.

## Stránky a tlačidlá

Nie je tu žiadna reaktivita. Stránky sa kreslia celé ako HTML cez `openPage(name)`. Tlačidlo pomenuje svoju akciu
atribútom a `pages/index.js` ju nájde v jednej tabuľke: `<button data-goal="15">` zavolá `actions.goal('15', button)`.
Všetko, čo napísal používateľ, ide do HTML cez `escapeHtml()`.

- **Nová stránka:** súbor v `src/pages/` s objektom `{tab, parent, html, onOpen}` (`parent` je kam vedie Späť), riadok v `registerPages()` a akcia v `actions`.
- **Nová téma alebo príbeh:** jeden riadok v `src/content/`.
- **Nové nastavenie:** pole v `state/state.js`, riadok v `SETTINGS` v `state/serialize.js` a prepínač
  v `pages/settings.js`.

## Rozhodnutia, ktoré vyzerajú zvláštne

| Čo | Prečo |
| --- | --- |
| Vlastné otáčanie kariet (`reader/pager.js`), nie `scroll-snap` | Safari sa pri pridávaní kariet samo rozbiehalo. Nevracať sa k tomu. |
| Priehľadný `<label class="tic">` cez tlačidlá (`lib/haptics.js`) | iPhone vibruje len pri skutočnom ťuknutí na systémový prepínač, z kódu nie. |
| `fixStandaloneHeight()` (`lib/appearance.js`) | iOS hlási appke na ploche nižšiu výšku (chyba WebKitu 313800). |
| Hľadanie je obyčajné textové pole vo formulári | Predošlé pole na iPhone nepísalo, tento druh funguje aj pri hesle. |
| `user-select: none` nie je na rodičoch polí | iOS by v nich mohol blokovať písanie. |
| Jeden záznam v histórii prehliadača na každú otvorenú vrstvu (`pages/back-button.js`) | Tlačidlo Späť na Androide potom zavrie panel alebo stránku, nie appku. Na iOS je to vypnuté. |
| Obrazy sú určené semienkom kapitoly | Kapitola má vždy rovnaký obraz. Zmena poradia volaní `random()` ho zmení. |
| ONNX Runtime 1.18 s jedným vláknom | Viac vlákien potrebuje hlavičky, ktoré GitHub Pages nevie poslať. |

## Pravidlá správania

- **Záložka je svätá.** Hýbe sa len rukou. Kto na ňu ide, pristane presne na jej strane.
- Skok na iné miesto je len návšteva. Tlačidlo späť zmizne, až keď sa na novom mieste prečíta 5 strán.
- Strana sa ráta ako prečítaná, až keď bola na displeji aspoň 16 ms na znak a najmenej 1,5 s.
- Knihy mimo Biblie sa nerátajú do percent ani do plánov.

## Závislosti medzi priečinkami

`lib/format.js`, `text/` a `state/` nepotrebujú DOM, preto sa dajú testovať v Node. Časti `reader/`, `playback/`,
`pages/` a `sheets/` sa volajú navzájom, moduly sa teda importujú dokola. Je to v poriadku, kým sa importované veci
používajú až vo funkciách. Čo sa má stať pri štarte, patrí do `initNieco()` volaného z `main.js`.

## Známe dlhy

Priorita = (vplyv + riziko) × (6 − námaha), každé od 1 do 5.

| Dlh | Vplyv | Riziko | Námaha | Priorita |
| --- | --- | --- | --- | --- |
| Haptika, klávesnica a offline režim sa na skutočnom iPhone overujú len ručne | 3 | 4 | 4 | 14 |
| Krátke kľúče v uložených záznamoch (`g`, `q`, `n`), opísané v `state/state.js` | 2 | 1 | 4 | 6 |
| `tools/text_import/parse_pdf.py` je jednorazový a ťažko čitateľný | 1 | 1 | 4 | 4 |

# Dáta

## Text

`data.enc` = 16 bajtov soli, 12 bajtov IV a AES-GCM gzipovaného skriptu:

```js
window.BIBLE = [[názov, skratka, časť, kapitoly, motívy], …];
window.GONE = […];  // opravy textu, ktoré posunuli poradie veršov,
window.ADDED = […]; // aby sa dal prepočítať starší uložený postup
```

- **časť**: 0 Starý zákon, 1 Nový zákon, 2 mimo Biblie
- **kapitoly**: `[[[číslo, text, nadpis?], …], …]`, číslo je text („6a“), nový riadok v texte je riadok básne
- **motívy**: jedna šestnástková číslica na kapitolu, poradie v `MOTIFS` (`src/art/motifs.js`)

Kľúč vzniká z hesla cez PBKDF2 (600 000 opakovaní) a ostáva v `localStorage` pod `biblia-kluc`. Šifrovanie bráni
verejnému šíreniu textu. Kto heslo pozná, text získa.

## Postup používateľa

Je v `localStorage` pod `biblia-v1`, v zálohe a vo verzii pre Claude aj v účte. Všade rovnaký JSON, ktorý píše a číta
`src/state/serialize.js`. Význam polí je v `src/state/state.js`.

## Čo sa nesmie zmeniť

Porušenie nespôsobí chybu, len potichu pokazí postup ľuďom, ktorí appku používajú.

1. **Poradie veršov.** Postup ukladá poradové čísla. Novú knihu pridaj na koniec. Ak treba verš rozdeliť alebo zmazať,
   zvýš `FORMAT_VERSION` a doplň prepočet v `verseConverter()` (`state/serialize.js`), ako to robí `ADDED`.
2. **Názvy uložených polí** (`read`, `mk`, `bm`, …) a kľúče plánov (`rok`, `nz`, …).
3. **Poradie motívov** v `MOTIFS`.
4. **Kľúče v `localStorage`** a názov cache `hlas-1`.

Rozdelenie na karty (`CARD_LENGTH` a okolie) sa zmeniť dá, ale treba znova pripraviť výslovnosť.

# Hlas Lili

Súbory si appka stiahne, až keď si používateľ zapne čítanie nahlas. Potom číta aj offline.

| Súbor | Čo to je |
| --- | --- |
| `lili.onnx`, `lili.json` | model Piper `sk_SK-lili-medium` (Rhasspy, MIT; nahrávky Nabu Casa, CC0), váhy zmenšené na 16 bitov |
| `ort.wasm.min.js`, `ort-wasm-simd.wasm` | ONNX Runtime Web 1.18.0 (Microsoft, MIT), nemeniť ručne |
| `worker.js` | výpočet zvuku mimo hlavného vlákna |
| `vyslovnost-*.enc` | zašifrovaná výslovnosť každej karty |
| `pack.json` | zoznam a veľkosti súborov, píše ho `tools/encrypt.py` |

Priečinok a názvy sa nesmú premenovať: telefóny ich majú uložené pod touto adresou a sťahovali by 44 MB znova. Zmenený
súbor s rovnakým názvom si telefón **nestiahne**. Ak treba zmeniť `worker.js`, daj mu nový názov (aj
v `tools/encrypt.py` a `src/playback/lili.js`).

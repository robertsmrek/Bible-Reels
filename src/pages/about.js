/** Sources, licences and privacy. Raise VERSION with every release. */
import { escapeHtml } from '../lib/format.js';
import { lili } from '../playback/lili.js';
import { storageStatus } from '../state/sync.js';
import { subpageTitle } from './parts.js';

const VERSION = '26, december 2026';

const MIT_LICENSE =
  'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.';

export const aboutPage = {
  tab: 'progress',
  parent: 'settings',
  html: () => `${subpageTitle('O aplikácii a zdroje', 'settings')}
  <div class="legal"><h4>Text Biblie</h4><p>Sväté písmo Starého i Nového zákona, katolícky preklad. Slovenský ústav svätého Cyrila a Metoda, Rím 1995.</p><p>Preklad podľa vydaní Spolku svätého Vojtecha v Trnave: Starý zákon z roku 1955, Nový zákon z roku 1986.</p><p>Preklad je chránený autorským právom a práva patria ich držiteľom. V appke slúži na osobné čítanie, nie na ďalšie šírenie.</p><p>Text je prevedený z PDF. Opravené sú zjavné preklepy, úvodzovky a číslovanie. Čísla 372 veršov v PDF chýbali, sú doplnené ručne. Poznámky z tlačeného vydania tu nie sú. Presné znenie na citovanie over v tlačenom vydaní.</p>
  <h4>Kniha Enocha</h4><p>Slovenský preklad anglického vydania, ktoré pripravil R. H. Charles (1855 – 1931). Autor slovenského prekladu nie je v zdroji uvedený. Opravených je päť zjavných chýb prekladu.</p><p>Kniha nepatrí do katolíckej Biblie, preto sa neráta do jej percent.</p>
  <h4>Úvody, témy a príbehy</h4><p>Úvody ku knihám, výber tém a názvy príbehov vznikli s pomocou umelej inteligencie (Claude) a neprešli odbornou kontrolou. Nie sú súčasťou Svätého písma ani výkladom Cirkvi.</p>
  <h4>Obrazy a ikona</h4><p>Obrazy ku kapitolám kreslí priamo kód appky. Nie sú to fotografie ani diela iných autorov.</p>
  ${lili ? `<h4>Hlas Lili</h4><p>Model Piper sk_SK-lili-medium, projekt Rhasspy, licencia MIT. Nahrávky hlasu: Nabu Casa, CC0. Zvuk počíta ONNX Runtime Web 1.18.0, © Microsoft Corporation, licencia MIT.</p><details><summary>Znenie licencie MIT</summary><p lang="en">${escapeHtml(MIT_LICENSE)}</p></details>` : ''}
  <h4>Súkromie</h4><p>${lili ? 'Postup, srdiečka, poznámky aj záložka sú uložené len v tomto zariadení. Appka nemá účty, reklamy ani meranie návštevnosti. Web beží na službe GitHub Pages, ktorá ako každý hosting vidí IP adresu pri načítaní stránky.' : `Postup je ${storageStatus}. Appka nemá reklamy ani meranie návštevnosti.`}</p>
  <h4>Upozornenie</h4><p>Súkromná nekomerčná appka. Nie je to oficiálna aplikácia Cirkvi ani vydavateľa prekladu a používa sa bez záruky.</p>
  <p>Vytvoril Róbert Smrek. Verzia ${VERSION}.</p></div>`,
};

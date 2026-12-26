/**
 * Introductions to the books, in the same order as the books in the text.
 * Written with the help of AI and not reviewed by an expert; the About page says so.
 * After a change run tools/build_pronunciation.py, because the voice reads `about` aloud.
 */
export const INTROS = [
  // Genezis
  {
    author: 'Tradícia ju pripisuje Mojžišovi. Podľa biblistov vznikala postupne z viacerých prameňov.',
    written: 'Konečná podoba asi 6. – 5. stor. pred Kr.',
    about:
      'Začiatok sveta, prvý hriech a potopa. Potom príbeh rodiny, s ktorou Boh uzatvára zmluvu: Abrahám, Izák, Jakub a Jozef v Egypte.',
  },
  // Exodus
  {
    author: 'Tradícia ju pripisuje Mojžišovi, text vznikal postupne.',
    written: 'Konečná podoba asi 6. – 5. stor. pred Kr.',
    about:
      'Izraeliti sú otrokmi v Egypte a Boh ich cez Mojžiša vyvedie. Prechod cez more, Desatoro a stavba svätostánku na púšti.',
  },
  // Levitikus
  {
    author: 'Tradícia ju pripisuje Mojžišovi, text pochádza najmä z kňazského prostredia.',
    written: 'Konečná podoba asi 6. – 5. stor. pred Kr.',
    about:
      'Predpisy o obetách, čistote a sviatkoch. Číta sa ťažšie, no je v nej aj veta „Milovať budeš svojho blížneho ako seba samého“.',
  },
  // Numeri
  {
    author: 'Tradícia ju pripisuje Mojžišovi, text vznikal postupne.',
    written: 'Konečná podoba asi 6. – 5. stor. pred Kr.',
    about:
      'Štyridsať rokov na púšti. Sčítania ľudu, reptanie, vyzvedači a cesta až na hranicu zasľúbenej zeme.',
  },
  // Deuteronómium
  {
    author: 'Tradícia ju pripisuje Mojžišovi. Jadro sa spája s náboženskou reformou v Júdsku.',
    written: 'Asi 7. – 5. stor. pred Kr.',
    about:
      'Mojžišove rozlúčkové reči pred vstupom do zasľúbenej zeme. Opakuje zákon a vyzýva: miluj Boha celým srdcom.',
  },
  // Jozue
  {
    author: 'Autor je neznámy.',
    written: 'Asi 7. – 6. stor. pred Kr., zo starších tradícií',
    about: 'Jozue vedie Izrael do Kanaánu. Pád Jericha, boje o krajinu a jej rozdelenie medzi kmene.',
  },
  // Sudcovia
  {
    author: 'Autor je neznámy.',
    written: 'Asi 7. – 6. stor. pred Kr., zo starších tradícií',
    about:
      'Čas pred kráľmi. Ľud opakovane odpadá od Boha a zachraňujú ho sudcovia, napríklad Debora, Gedeon a Samson.',
  },
  // Rút
  {
    author: 'Autor je neznámy.',
    written: 'Datovanie je sporné, najčastejšie po babylonskom zajatí',
    about:
      'Krátky príbeh o vernosti. Cudzinka Rút neopustí svoju svokru Noemi a stane sa prababičkou kráľa Dávida.',
  },
  // 1. Samuelova
  {
    author: 'Autor je neznámy.',
    written: 'Asi 7. – 6. stor. pred Kr., zo starších prameňov',
    about: 'Prorok Samuel, prvý kráľ Šaul a mladý Dávid. Nájdeš tu aj súboj s Goliášom.',
  },
  // 2. Samuelova
  {
    author: 'Autor je neznámy.',
    written: 'Asi 7. – 6. stor. pred Kr., zo starších prameňov',
    about: 'Dávid ako kráľ: jeho víťazstvá, hriech s Betsabe a vzbura vlastného syna Absolóna.',
  },
  // 1. Kráľov
  {
    author: 'Autor je neznámy.',
    written: 'Asi 7. – 6. stor. pred Kr.',
    about: 'Múdry Šalamún stavia chrám. Po jeho smrti sa kráľovstvo rozdelí a vystupuje prorok Eliáš.',
  },
  // 2. Kráľov
  {
    author: 'Autor je neznámy.',
    written: 'Asi 6. stor. pred Kr.',
    about:
      'Prorok Elizeus a posledné storočia dvoch kráľovstiev. Končí sa pádom Samárie a zničením Jeruzalema.',
  },
  // 1. Kroník
  {
    author: 'Neznámy autor z prostredia chrámu, tradične nazývaný Kronista.',
    written: 'Asi 5. – 3. stor. pred Kr.',
    about:
      'Dejiny od Adama po Dávida. Začína sa dlhými rodokmeňmi, potom sleduje Dávidovu vládu a prípravu na stavbu chrámu.',
  },
  // 2. Kroník
  {
    author: 'Neznámy autor z prostredia chrámu, tradične nazývaný Kronista.',
    written: 'Asi 5. – 3. stor. pred Kr.',
    about: 'Šalamún, chrám a júdski králi až po babylonské zajatie. Posledné slovo má nádej na návrat.',
  },
  // Ezdráš
  {
    author: 'Neznámy autor. Kniha používa aj Ezdrášove záznamy.',
    written: 'Asi 5. – 4. stor. pred Kr.',
    about: 'Návrat z babylonského zajatia, obnova chrámu a kňaz Ezdráš, ktorý vedie ľud späť k zákonu.',
  },
  // Nehemiáš
  {
    author: 'Neznámy autor. Kniha používa aj Nehemiášove spomienky.',
    written: 'Asi 5. – 4. stor. pred Kr.',
    about: 'Nehemiáš opúšťa perzský dvor a napriek odporu stavia hradby Jeruzalema.',
  },
  // Tobiáš
  {
    author: 'Autor je neznámy.',
    written: 'Asi 3. – 2. stor. pred Kr.',
    about:
      'Rodinný príbeh o dôvere. Mladý Tobiáš ide na cestu a netuší, že jeho spoločníkom je anjel Rafael.',
  },
  // Judita
  {
    author: 'Autor je neznámy.',
    written: 'Asi 2. stor. pred Kr.',
    about:
      'Odvážna vdova Judita zachráni svoje mesto pred vojskom Holofernesa. Skôr poučný príbeh než presné dejiny.',
  },
  // Ester
  {
    author: 'Autor je neznámy.',
    written: 'Asi 4. – 2. stor. pred Kr., s neskoršími gréckymi dodatkami',
    about: 'Židovské dievča sa stane perzskou kráľovnou a riskuje život, aby zachránilo svoj národ.',
  },
  // Jób
  {
    author: 'Autor je neznámy.',
    written: 'Asi 6. – 4. stor. pred Kr.',
    about:
      'Spravodlivý Jób príde o všetko a pýta sa, prečo trpí. Priatelia majú rýchle odpovede, no Boh odpovedá inak.',
  },
  // Žalmy
  {
    author: 'Viacerí autori. Mnohé žalmy tradícia spája s Dávidom.',
    written: 'Vznikali počas viacerých storočí pred Kr.',
    about: 'Sto päťdesiat modlitieb a piesní. Je v nich radosť, strach, hnev, vďaka aj zúfalstvo.',
  },
  // Príslovia
  {
    author: 'Viacero zbierok, veľká časť sa tradične spája so Šalamúnom.',
    written: 'Zbierané počas viacerých storočí pred Kr.',
    about: 'Krátke rady do života: o práci, peniazoch, priateľstve, reči a výchove.',
  },
  // Kazateľ
  {
    author: 'Neznámy mudrc, ktorý vystupuje ako Kazateľ. Tradícia ho spájala so Šalamúnom.',
    written: 'Asi 3. stor. pred Kr.',
    about: '„Márnosť nad márnosť.“ Úprimné hľadanie zmyslu vo svete, kde všetko pominie.',
  },
  // Pieseň piesní
  {
    author: 'Autor je neznámy, tradícia ju spája so Šalamúnom.',
    written: 'Datovanie je sporné',
    about: 'Ľúbostná poézia ženicha a nevesty. Čítala sa aj ako obraz lásky medzi Bohom a jeho ľudom.',
  },
  // Múdrosť
  {
    author: 'Neznámy vzdelaný Žid, pravdepodobne z Alexandrie.',
    written: 'Asi 1. stor. pred Kr.',
    about: 'O múdrosti, spravodlivosti a nádeji, že život sa smrťou nekončí.',
  },
  // Sirachovec
  {
    author: 'Ježiš, syn Sirachov, učiteľ múdrosti z Jeruzalema.',
    written: 'Asi 180 pred Kr., grécky preklad neskôr',
    about: 'Široká zbierka praktických rád o rodine, priateľoch, práci a úcte k Bohu.',
  },
  // Izaiáš
  {
    author: 'Prorok Izaiáš. Neskoršie časti podľa väčšiny biblistov napísali jeho pokračovatelia.',
    written: '8. – 5. stor. pred Kr.',
    about:
      'Varovanie pred súdom aj veľká útecha. Kresťania v nej čítajú predpovede o Mesiášovi a trpiacom služobníkovi.',
  },
  // Jeremiáš
  {
    author: 'Prorok Jeremiáš, slová zapisoval aj jeho pisár Baruch.',
    written: 'Koniec 7. a začiatok 6. stor. pred Kr.',
    about: 'Prorok, ktorého nik nechce počúvať, varuje pred pádom Jeruzalema a sľubuje novú zmluvu.',
  },
  // Náreky
  {
    author: 'Autor je neznámy, tradícia ju pripisovala Jeremiášovi.',
    written: 'Po roku 587 pred Kr.',
    about: 'Päť žalospevov nad zničeným Jeruzalemom. Uprostred bolesti zaznie nádej.',
  },
  // Baruch
  {
    author: 'Tradične Baruch, Jeremiášov pisár. Kniha je pravdepodobne neskoršia.',
    written: 'Asi 2. – 1. stor. pred Kr.',
    about: 'Modlitba vyhnancov, chvála múdrosti a slová útechy. Na konci je list proti modlám.',
  },
  // Ezechiel
  {
    author: 'Prorok a kňaz Ezechiel.',
    written: '6. stor. pred Kr., v babylonskom zajatí',
    about: 'Nezvyčajné videnia a znamenia medzi vyhnancami. Nájdeš tu aj údolie suchých kostí, ktoré ožijú.',
  },
  // Daniel
  {
    author: 'Autor je neznámy, kniha nesie meno svojho hrdinu.',
    written: 'Konečná podoba asi 2. stor. pred Kr.',
    about:
      'Daniel a jeho priatelia zostávajú verní na cudzom dvore. Ohnivá pec, jama levov a videnia o konci ríš.',
  },
  // Ozeáš
  {
    author: 'Prorok Ozeáš.',
    written: '8. stor. pred Kr.',
    about: 'Prorokovo nešťastné manželstvo je obrazom Boha, ktorý miluje neverný ľud.',
  },
  // Joel
  {
    author: 'Prorok Joel, o ktorom vieme veľmi málo.',
    written: 'Asi 5. – 4. stor. pred Kr.',
    about: 'Pohroma kobyliek ako výzva na pokánie a prísľub, že Boh vyleje svojho Ducha na všetkých.',
  },
  // Amos
  {
    author: 'Prorok Amos, pastier z Tekoy.',
    written: '8. stor. pred Kr.',
    about: 'Ostré slová proti bohatým, ktorí utláčajú chudobných a pritom sa zbožne modlia.',
  },
  // Abdiáš
  {
    author: 'Prorok Abdiáš.',
    written: 'Asi 6. stor. pred Kr.',
    about: 'Najkratšia kniha Starého zákona. Súd nad Edomom, ktorý sa tešil z pádu Jeruzalema.',
  },
  // Jonáš
  {
    author: 'Autor je neznámy, kniha rozpráva o prorokovi Jonášovi.',
    written: 'Asi 5. – 4. stor. pred Kr.',
    about: 'Prorok uteká pred Bohom, skončí v bruchu veľkej ryby a hnevá sa, že Boh odpúšťa aj nepriateľom.',
  },
  // Micheáš
  {
    author: 'Prorok Micheáš.',
    written: '8. stor. pred Kr., s neskoršími časťami',
    about: 'Proti nespravodlivosti mocných. Je tu aj prísľub vládcu z Betlehema.',
  },
  // Nahum
  {
    author: 'Prorok Nahum.',
    written: '7. stor. pred Kr.',
    about: 'Báseň o páde Ninive, hlavného mesta krutej Asýrie.',
  },
  // Habakuk
  {
    author: 'Prorok Habakuk.',
    written: 'Asi koniec 7. stor. pred Kr.',
    about: 'Prorok sa háda s Bohom, prečo mlčí k násiliu, a nakoniec sa naučí dôverovať.',
  },
  // Sofoniáš
  {
    author: 'Prorok Sofoniáš.',
    written: '7. stor. pred Kr.',
    about: 'Deň Pánovho hnevu a zvyšok pokorných, ktorí sa zachránia.',
  },
  // Aggeus
  {
    author: 'Prorok Aggeus.',
    written: 'Rok 520 pred Kr.',
    about: 'Krátka výzva po návrate zo zajatia: prestaňte odkladať a postavte chrám.',
  },
  // Zachariáš
  {
    author: 'Prorok Zachariáš. Druhá časť je podľa biblistov neskoršia.',
    written: 'Od roku 520 pred Kr., druhá časť neskôr',
    about: 'Nočné videnia o obnove Jeruzalema a prísľub pokorného kráľa na osliatku.',
  },
  // Malachiáš
  {
    author: 'Autor je neznámy, meno znamená „môj posol“.',
    written: 'Asi 5. stor. pred Kr.',
    about: 'Rozhovor Boha s ľudom, ktorého viera ochladla. Ohlasuje posla, ktorý pripraví cestu.',
  },
  // 1. Machabejcov
  {
    author: 'Neznámy židovský autor.',
    written: 'Asi 2. polovica 2. stor. až začiatok 1. stor. pred Kr.',
    about: 'Povstanie Machabejcov proti kráľovi, ktorý chcel zničiť židovskú vieru.',
  },
  // 2. Machabejcov
  {
    author: 'Neznámy autor, ktorý skrátil dielo Jazona z Cyrény.',
    written: 'Asi koniec 2. stor. pred Kr.',
    about: 'To isté povstanie z iného pohľadu. Dôraz je na mučeníkoch, modlitbe za mŕtvych a vzkriesení.',
  },
  // Matúš
  {
    author: 'Tradícia ho pripisuje apoštolovi Matúšovi.',
    written: 'Asi roky 70 – 90',
    about: 'Ježiš ako prisľúbený Mesiáš a učiteľ. Nájdeš tu reč na vrchu, blahoslavenstvá aj Otčenáš.',
  },
  // Marek
  {
    author: 'Tradícia ho pripisuje Markovi, spolupracovníkovi Petra.',
    written: 'Asi roky 65 – 75',
    about:
      'Najkratšie a podľa väčšiny biblistov najstaršie evanjelium. Rýchle rozprávanie smeruje ku krížu. Dobré na začiatok.',
  },
  // Lukáš
  {
    author: 'Tradícia ho pripisuje Lukášovi, Pavlovmu spoločníkovi.',
    written: 'Asi roky 70 – 90',
    about:
      'Ježiš blízky chudobným a strateným. Len tu je márnotratný syn, milosrdný Samaritán a pastieri pri jasliach.',
  },
  // Ján
  {
    author: 'Tradícia ho pripisuje apoštolovi Jánovi.',
    written: 'Asi roky 90 – 100',
    about: 'Iné než ostatné tri evanjeliá. Menej príbehov, dlhšie rozhovory a otázka, kto Ježiš naozaj je.',
  },
  // Skutky apoštolov
  {
    author: 'Ten istý autor ako Lukášovo evanjelium.',
    written: 'Asi roky 70 – 90',
    about: 'Čo sa dialo po Ježišovom nanebovstúpení. Prvá Cirkev, Peter a Pavlove cesty až do Ríma.',
  },
  // Rimanom
  {
    author: 'Apoštol Pavol.',
    written: 'Asi roky 56 – 58',
    about: 'Najdôkladnejší Pavlov list: hriech, milosť, viera a nový život v Duchu.',
  },
  // 1. Korinťanom
  {
    author: 'Apoštol Pavol.',
    written: 'Asi roky 53 – 56',
    about: 'Odpovede rozhádanej obci v Korinte. Je tu aj známa pieseň o láske v 13. kapitole.',
  },
  // 2. Korinťanom
  {
    author: 'Apoštol Pavol.',
    written: 'Asi roky 55 – 57',
    about: 'Veľmi osobný list. Pavol obhajuje svoje poslanie a píše o sile, ktorá sa ukazuje v slabosti.',
  },
  // Galaťanom
  {
    author: 'Apoštol Pavol.',
    written: 'Asi roky 49 – 56',
    about: 'Rozhorčený list o slobode. Človeka nezachraňuje zákon, ale viera v Krista.',
  },
  // Efezanom
  {
    author: 'Tradične Pavol, časť biblistov uvažuje o jeho žiakovi.',
    written: 'Asi roky 60 – 90',
    about: 'O jednote Cirkvi, novom živote a duchovnej výzbroji.',
  },
  // Filipanom
  {
    author: 'Apoštol Pavol, písal z väzenia.',
    written: 'Asi roky 54 – 62',
    about: 'List plný radosti, hoci je autor uväznený. Obsahuje starobylý hymnus o Kristovi.',
  },
  // Kolosanom
  {
    author: 'Tradične Pavol, časť biblistov uvažuje o jeho žiakovi.',
    written: 'Asi roky 60 – 80',
    about: 'Kristus je nad všetkým, preto sa netreba báť iných síl ani náuk.',
  },
  // 1. Solúnčanom
  {
    author: 'Apoštol Pavol.',
    written: 'Asi roky 50 – 51',
    about: 'Pravdepodobne najstarší text Nového zákona. Povzbudenie mladej obci a nádej pre tých, čo smútia.',
  },
  // 2. Solúnčanom
  {
    author: 'Tradične Pavol, časť biblistov autorstvo spochybňuje.',
    written: 'Asi roky 51 – 90',
    about: 'Upokojenie tých, čo čakali koniec sveta každú chvíľu, a výzva poctivo pracovať.',
  },
  // 1. Timotejovi
  {
    author: 'Tradične Pavol, mnohí biblisti uvažujú o jeho žiakovi.',
    written: 'Asi roky 65 – 100',
    about: 'Rady mladému Timotejovi, ako viesť obec.',
  },
  // 2. Timotejovi
  {
    author: 'Tradične Pavol, mnohí biblisti uvažujú o jeho žiakovi.',
    written: 'Asi roky 65 – 100',
    about: 'Pôsobí ako Pavlov testament: „Dobrý boj som bojoval, beh som dokončil.“',
  },
  // Títovi
  {
    author: 'Tradične Pavol, mnohí biblisti uvažujú o jeho žiakovi.',
    written: 'Asi roky 65 – 100',
    about: 'Krátke pokyny Títovi, ktorý organizuje Cirkev na Kréte.',
  },
  // Filemonovi
  {
    author: 'Apoštol Pavol, písal z väzenia.',
    written: 'Asi roky 54 – 62',
    about: 'Najkratší Pavlov list. Prosí Filemona, aby prijal utečeného otroka Onezima ako brata.',
  },
  // Hebrejom
  {
    author: 'Autor je neznámy.',
    written: 'Asi roky 60 – 95',
    about: 'Ježiš ako večný veľkňaz. Výklad Starého zákona a silná kapitola o viere.',
  },
  // Jakubov list
  {
    author: 'Tradične Jakub, popredný muž jeruzalemskej Cirkvi.',
    written: 'Asi roky 50 – 100',
    about: 'Praktický list: viera bez skutkov je mŕtva. O jazyku, bohatstve a modlitbe.',
  },
  // 1. Petrov
  {
    author: 'Tradične apoštol Peter, časť biblistov uvažuje o jeho žiakovi.',
    written: 'Asi roky 60 – 90',
    about: 'Povzbudenie kresťanom, ktorí trpia za vieru.',
  },
  // 2. Petrov
  {
    author: 'Pripisuje sa Petrovi, väčšina biblistov ho pokladá za neskorší.',
    written: 'Asi roky 80 – 130',
    about: 'Varovanie pred falošnými učiteľmi a odpoveď na otázku, prečo Pán ešte neprišiel.',
  },
  // 1. Jánov
  {
    author: 'Tradične apoštol Ján, prípadne niekto z jeho okruhu.',
    written: 'Asi roky 95 – 110',
    about: 'Boh je láska. Kto nemiluje brata, nepozná Boha.',
  },
  // 2. Jánov
  {
    author: 'Podpísaný ako „starší“, tradične Ján.',
    written: 'Asi roky 95 – 110',
    about: 'Krátky list o pravde a láske, zmestí sa na pár kariet.',
  },
  // 3. Jánov
  {
    author: 'Podpísaný ako „starší“, tradične Ján.',
    written: 'Asi roky 95 – 110',
    about: 'Súkromný list Gájovi o pohostinnosti a o človeku, ktorý chce byť prvý.',
  },
  // Júdov list
  {
    author: 'Júda, ktorý sa predstavuje ako Jakubov brat.',
    written: 'Asi roky 60 – 100',
    about: 'Naliehavé varovanie pred ľuďmi, ktorí prekrúcajú vieru.',
  },
  // Zjavenie Jána
  {
    author: 'Autor sa volá Ján. Tradícia ho stotožňuje s apoštolom.',
    written: 'Asi roky 90 – 100',
    about:
      'Videnia plné symbolov pre prenasledovaných kresťanov. Nie je to rozpis budúcnosti, ale posolstvo, že zlo nemá posledné slovo.',
  },
  // Enoch
  {
    author: 'Neznámi židovskí autori, napísali ju v mene Enocha, Noemovho pradeda.',
    written: 'Asi 3. stor. pred Kr. až 1. stor. po Kr.',
    about:
      'Táto kniha nepatrí do katolíckej Biblie. Je to starý židovský apokryf o padlých anjeloch, potope a súde, ktorý cituje Júdov list. Za súčasť Písma ju má len etiópska a eritrejská cirkev. Text je slovenský preklad anglického vydania R. H. Charlesa.',
  },
];

# Puzzels

Logische puzzels voor op de telefoon, met niveaus 1–9 zoals in de Denksport-boekjes: Tectonic (Suguru), Binair, Hashi, Hanjie, Lingo, de Letterbijenkorf, de Codekraker, Zeeslag, Sudoku, Wie deed het? (moordraadsel in Murdoku-stijl), Tentje-boompje, Kakuro, Calcudoku, Paardensprong en Filippines (45 zelf geschreven, in `filippine-data.js`).

- Speel: https://robertwkorpershoek.github.io/puzzels/
- Boekjes: kies niveau (bv. 5–7), soort (gemengd of één spel; nieuwe gemengde boekjes hebben een E in de code en wisselen alle spellen af; oude M-, G- en A-codes blijven hetzelfde) en 12 of 20 bladzijdes. Een boekje is helemaal bepaald door zijn code (bv. `57M12-48213`), dus met dezelfde code speel je samen hetzelfde boekje. Code in `booklet.js`, overzicht in `boekje.html`.
- Elk niveau bewaart zijn eigen puzzel: wissel je van niveau, dan staat je halve puzzel er nog als je terugkomt. Alleen 'Nieuwe puzzel' (met bevestiging) gooit de puzzel van dat niveau weg.
- Speelgeschiedenis (`geschiedenis.html`): elke uitgespeelde puzzel met tijd, datum en code, ook die uit boekjes, en per puzzel een deelknop. Staat alleen op de telefoon zelf (localStorage `geschiedenis`, maximaal 2000). De Letterbijenkorf staat erin met punten; die lopen mee zolang je aan dezelfde korf bezig bent. **Verandert een engine welke puzzel bij een code hoort, dan kloppen oude codes niet meer**: verhoog dan `GEN` in `ui.js` en laat `geschiedenis.html` bij oudere puzzels van dat spel waarschuwen (zie `CHANGED`).
- Werkt offline: open de site één keer met internet en zet hem op je beginscherm.
- `index.html` is het beginscherm, elk spel heeft een eigen `.html` (en vaak een `-engine.js` die de puzzels maakt); `shell.js`/`shell.css` zijn gedeeld; `ui.js`/`ui.css` voegen op elke pagina het niveaumenu, spelregels (ⓘ), menu (⋯) met delen/code/instellingen, bevestigingen, pauze, feestje bij oplossen, statistieken en toetsenbordbediening toe; `fonts/` bevat Lexend (OFL) zodat het lettertype offline werkt; `intro.js` bevat de korte uitleg met Puk (de eerste keer vraagt elk spel "Ken je dit spel al?"; bij nee volgt de uitleg en begin je op niveau 2; na 3 keer oplossen op een niveau stelt de app één keer voor om een niveau hoger te proberen); `sw.js` bewaart alles voor offline gebruik (verhoog `VERSION` bij elke wijziging).

## Testen

Alleen Node is nodig (geen pakketten). De tests laden de engines zoals de browser dat doet.

```
node --test tests/                       # alle spellen, niveaus 1-9, 3 codes per niveau (ongeveer 3-4 minuten)
FULL=1 SEEDS=1,2,3,4,5 node --test tests/  # meer codes, en de brute-force-telling ook op de zwaarste niveaus
node tests/timing.js 5                   # hoe lang het maken van een puzzel duurt, per spel en niveau
```

Per spel en niveau controleren de tests: er komt altijd een puzzel, dezelfde code geeft dezelfde puzzel en de oplossing voldoet aan alle regels. Een eigen brute-force-teller in `tests/check.js` (los van de engines) telt daarnaast de oplossingen: standaard tot het niveau in `BRUTE_UP_TO` (zwaardere niveaus met `FULL=1`), niet bij Codekraker en Paardensprong; als de zoekgrens wordt bereikt, meldt de test dat in plaats van te falen. Verder: vaste boekjescodes geven altijd dezelfde bladzijdes, de 3×3-woorden van Paardensprong zijn maar op één manier te lezen en de woordenlijsten van de Letterbijenkorf zijn netjes. In PowerShell zet je een variabele zo: `$env:FULL=1; node --test tests/`.

## Bronnen

- Lingo-, Letterbijenkorf- en Codekraker-woorden: [OpenTaal-woordenlijst](https://github.com/OpenTaal/opentaal-wordlist) (BSD / CC BY 3.0).
- Keuze van Lingo-oplossingen en gewone bijenkorfwoorden op basis van [FrequencyWords](https://github.com/hermitdave/FrequencyWords) van Hermit Dave (CC BY-SA 4.0).
- `bee-words.js` staat verkort opgeslagen om het eerste bezoek kleiner te maken (BEE_ALL en BEE_CORE: elk woord begint met hoeveel letters het deelt met het vorige; `beeUnpack` maakt er bij het laden dezelfde lijst van). Een gewone lijst (`const BEE_ALL="..."`) werkt ook.
- Woorden en spreekwoorden voor Paardensprong (`paard-data.js`): zelf gekozen. Bij de woorden van 8 letters is gecontroleerd dat geen andere beginplek of leesrichting ook een woord uit de lijsten hierboven geeft.

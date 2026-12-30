# Pictures and diagrams in Amategeko y'Umuhanda

| Asset | Where | Made by | Source of the rule | Checked by a specialist |
|---|---|---|---|---|
| Line icons | `amategeko/icons.js` | Lucide 24 px outlines (ISC licence); the traffic light is our own | none (interface only) | not needed |
| Inter typeface | `amategeko/assets/fonts/` | The Inter Project (SIL Open Font License) | none | not needed |
| Priority from the right (`right`) | `amategeko/diagrams.js` | drawn for this app | Decree 85/01, Art. 16.1, page 13 | **not yet** |
| Roundabout (`round`) | same | drawn for this app | Decree 85/01, Art. 16.2, page 13 | **not yet** |
| Overtaking (`pass`) | same | drawn for this app | Decree 85/01, Arts. 21 and 22, pages 15 to 17 | **not yet** |
| Traffic lights (`lights`) | same | drawn for this app | Decree 85/01, Arts. 104 and 105, pages 52 and 53 | **not yet** |
| White lines (`lines`) | same | drawn for this app | Decree 85/01, Art. 110, pages 54 and 55 | **not yet** |
| Stopping near a pedestrian crossing (`park`) | same | drawn for this app | Decree 85/01, Art. 33, page 20 | **not yet** |
| Turning left (`left`) | same | drawn for this app | Decree 85/01, Art. 25, page 17 | **not yet** |
| Meeting on a narrow hill (`narrow`) | same | drawn for this app | Decree 85/01, Art. 20, page 15 | **not yet** |
| Main beam at night (`beam`) | same | drawn for this app | Decree 85/01, Art. 43, page 26 | **not yet** |
| Making way for an ambulance (`siren`) | same | drawn for this app | Decree 85/01, Art. 37, page 22 | **not yet** |
| The warning triangle (`triangle`) | same | drawn for this app | Decree 85/01, Art. 32, page 20 | **not yet** |
| Walking along the road (`walk`) | same | drawn for this app | Decree 85/01, Art. 48, page 28 | **not yet** |

## Photographs

All three are real photographs of Rwanda under the [Unsplash licence](https://unsplash.com/license) (free to use and change, commercial use included). None shows a vehicle on the wrong side or a sign that contradicts the lessons. Files are in `amategeko/assets/photos/`: `-1280` for computers, `-720` for phones, WebP. The place names are the ones the photographers gave.

| File | Shows | Photographer and source | Used on | Size |
|---|---|---|---|---|
| `nyungwe` | Road through Nyungwe forest, with a bend sign and a 40 km/h limit | [Faustin T](https://unsplash.com/photos/road-near-forest-cryqKSeLX74), 2017 | Welcome, login, registration, PIN; home; speed lesson | 204 / 75 KB |
| `kigali` | Road and pavement in Kigali | [Payam Moin Afshari](https://unsplash.com/photos/a-road-with-grass-and-trees-on-the-side-QRkbb0ZFW9s), 2022 | Fourth introduction screen; general rules lesson; end of flashcards | 215 / 68 KB |
| `dusk` | Kigali skyline at sunset | [Jean Claude Akarikumutima](https://unsplash.com/photos/the-sun-is-setting-over-a-city-with-tall-buildings-b-HnOOPRfTI), 2023 | Certificate page before it is earned | 41 / 19 KB |
| `road.svg` | Drawn hills and road | drawn for this app | Shown when a photo cannot load, for example the first time without internet | 1 KB |

To add a photo: check the licence and the place, look for wrong-side driving and unreadable or foreign signs, save the two sizes, and add a line here and in Settings (About).

Sign pictures (`assets/signs/`) and the PDFs (`assets/gazette/`) were not changed. The exact PDFs are identified by the SHA-256 values in `amategeko/data/register.json`.

The page numbers are those of the copy of the decree in the app, which has not been compared with an official original.

## What the reviewer should check

1. Does the movement match the article, including who waits and who signals?
2. Are the Kinyarwanda step texts correct and natural?
3. Is the rule still valid after Law 014/2026?

When a diagram is approved, record the name and date here and change `review` in `diagrams.js`. Until then the app tells learners that it has not been checked.

## Adding a diagram

Copy a scene in `diagrams.js`: one rule, an article and a page, a question, and one text per step in three languages. `node --test tests/amategeko/engine.test.js` checks that the quoted words are on that page. Add a few at a time and have each batch reviewed.

## Traffic lights and officer (30 December 2026)

`amategeko/lights.js` draws every traffic light: `Lights.svg(kind)` for a card, `Lights.head(on, options)` for the signal alone (used in the activities). `amategeko/officer.js` draws the officer. Each card names its article. "Red and amber together" is marked "Not described in Decree 85/01": Article 105 lists the order green, yellow, red, green. These drawings still need a reviewer.

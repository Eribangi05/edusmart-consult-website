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

Sign pictures (`assets/signs/`) and the PDFs (`assets/gazette/`) were not changed. The exact PDFs are identified by the SHA-256 values in `amategeko/data/register.json`.

The page numbers are those of the copy of the decree in the app, which has not been compared with an official original.

## What the reviewer should check

1. Does the movement match the article, including who waits and who signals?
2. Are the Kinyarwanda step texts correct and natural?
3. Is the rule still valid after Law 014/2026?

When a diagram is approved, record the name and date here and change `review` in `diagrams.js`. Until then the app tells learners that it has not been checked.

## Adding a diagram

Copy a scene in `diagrams.js`: one rule, an article and a page, a question, and one text per step in three languages. `node --test tests/amategeko/engine.test.js` checks that the quoted words are on that page. Add a few at a time and have each batch reviewed.

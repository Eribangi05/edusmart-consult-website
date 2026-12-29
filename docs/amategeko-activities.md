# Learning activities ("Kina wige")

Built on 30 December 2026. Kinyarwanda texts still need a professional language review, and the rules a lawyer's review.

| Activity | What the learner does | Source of the rounds |
|---|---|---|
| Umupolisi aragutegeka iki? | Stop or go, facing an officer | 12 rounds, Decree 85/01 Art. 5 |
| Shyira aho bikwiye | Drag to the right distance or size | 21 rounds |
| Shyiraho umuvuduko ntarengwa | Set the speedometer | 12 rounds, Art. 29 |
| Kanda itara | Tap the right lamp of the car | 9 rounds |
| Cana amatara akwiye | Try the lights, then choose | 7 rounds |
| Shaka amakosa | Find everything that breaks the rules | 4 scenes |
| Ni nde uhita mbere? | Tap the vehicles in the right order | generated |
| Icyapa kiri imbere | Recognise a sign while driving | sign library |
| Huza icyapa n'icyo kivuga | Match sign and meaning | sign library |
| Tondeka ibyapa | Warns, forbids, orders or guides | sign library |
| Ukuri cyangwa ikinyoma? | Judge a statement | question bank |
| Amatara yo mu muhanda | Stop or go at lights, next colour | 12 rounds, Art. 104, 105, 107 |
| Imirongo yo mu muhanda | What a line allows | 12 rounds, Art. 110 to 112 |
| Fata umubare ukwiye | Tap the balloon with the right number | question bank |

- `amategeko/play.js` is the framework (list, round, feedback, result). `amategeko/plays.js` holds the activities. `amategeko/officer.js` draws the officer.
- Questions on hold, and questions without an article, are never used. An activity made from questions is hidden when fewer than three fit (the public sample has too few for the numbers).
- Results are kept in the learner's record under `sims`, with a key that starts with `_p_`, and synchronise like the simulations. They do not count towards exam marks or readiness.
- Offline: drawn activities always work. Sign activities use the pictures already on the device and ask for the Settings download when fewer than 12 are there.
- Officer: only a raised arm and arms held out are in the decree. The other gestures on the signals page are labelled as common practice.
- Not to scale: the distance drawings say so.

To add an activity: `Play.add({...})` in `plays.js`, with each rule as `[article, page, quote]`. `tests/amategeko/browser.test.js` plays every activity in three languages and compares each quote with the page of the decree.

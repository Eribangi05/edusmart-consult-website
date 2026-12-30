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

## Added on 30 December 2026 (second round)

Activities are now the centre of the app: the home screen opens with them (`Play.home()`), they are the second tab on the phone, and lessons and practice results link to the ones on the same topic (`Play.topic(cat)`).

Six more, in `plays2.js` (20 in total). Drawing tools come from `Play.kit`.

| id | What the learner does | Source |
|---|---|---|
| `trip` | one drive of 8 decisions, taken from the activities below | the others |
| `road` | "you are driving: what now?" (12 situations) | Decree 85/01, articles 12 to 31 and 43 |
| `lanes` | steers into the lane that carries the right answer; questions missed in practice come first | question bank, only questions with an article |
| `chief` | inspects a stopped vehicle and says whether it follows the law (16 cases) | articles 29, 61 to 66, 79 to 88, 142 |
| `ladder` | puts speeds, distances and sizes in order | articles 29, 57, 77 to 83 |
| `fill` | the words of the article with one number missing | quotes of the question bank |

* Level (1 to 3) and "how to play" are in `HOW` in `play.js`; time is estimated from the number of rounds.
* A first visit shows an introduction (`Play.act('intro', id)`); later visits start at once and "How to play" stays available.
* "Redo what you missed" replays the wrong rounds and does not change the saved score.
* A teacher gives an activity from the learner's page. It is kept in `assignment.sims` as `_p_<id>`, next to the simulations, so nothing in the saved data or the synchronisation changed.
* Questions on hold and questions without an article are never used. No activity is marked as legally verified: all are still waiting for a lawyer.

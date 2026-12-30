# Road Safety Simulator ("Umuhanda w'imyitozo"): first release

Built on 29 December 2026. The Kinyarwanda name and all Kinyarwanda texts still need a professional language review.

## 1. What was missing before

| Needed | Before | Now |
|---|---|---|
| Decisions with consequences | Five step-by-step diagrams (`diagrams.js`) with one question each and no wrong path | 35 decisions; 18 situations also show the unsafe run |
| Hazard perception | None | Three moving clips with 11 hazards |
| Driver's view | None | Drawn from data, with fog, rain and night |
| Reusable engine | Each diagram had its own drawing | One engine, two views; scenarios are data |
| Modes | Step through | Watch, guided, on my own, compare, assessment, challenge |
| Simulation progress | None | Saved for each learner, with a recommendation and its reason |
| Law behind each action | Diagrams only | Each legal situation links to the page of the document |

Kept and reused: question topics, article viewer, sign pictures, officer drawings, icons, accounts, offline files. The five diagrams stay.

## 2. How it is built

- `amategeko/data/sims.json`: the scenarios. All texts, movements, answers, sources and review status. No code.
- `amategeko/sim.js`: the engine. Draws a round from above (SVG) or from the driver's seat (canvas) and plays it. Knows nothing about answers or languages.
- `amategeko/simview.js`: list, modes, feedback, brake laboratory, progress.
- `amategeko/app.js`: the menu entry, links and translations only.

No library or outside server was added and the security policy is unchanged. The three files are in the offline list (`tools/amategeko/stamp.py`).

Progress is in the learner's record under `sims`: attempts, last and best score, situations still wrong, decisions right, hazards found. It syncs with the rest of the record (the newer copy wins). "Erase progress" in Settings clears it.

Recommendation order: a scenario where more than 30% of situations are still wrong; a scenario on a topic the learner often misses in the question bank (at least 3 answers, under 70%); the next one not tried, easiest first; one with a remaining mistake; then the mixed assessment.

## 3. Scenarios

| Scenario | Kinyarwanda | Level | Situations | Topics |
|---|---|---|---|---|
| Where to drive on the road | Umwanya w’ikinyabiziga mu muhanda | Beginner | 3 | inzira, rusange |
| Junctions: who goes first? | Isangano: ni nde utambuka mbere? | Intermediate | 4 | inzira, ibyapa |
| Roundabouts | Isangano bazenguruka | Intermediate | 3 | inzira, ibyapa |
| Overtaking: when to go, when to stay | Kunyuranaho: ryari ukwiye kubireka? | Intermediate | 5 | inzira, imirongo, ibipimo |
| Signs and markings from the driver’s seat | Ibyapa n’imirongo uri mu modoka | Beginner | 5 | ibyapa, imirongo, umuvuduko |
| Pedestrian crossings | Aho abanyamaguru bambukira | Beginner | 4 | inzira, ibyapa |
| Hazard perception | Kubona ibyateza impanuka hakiri kare | Intermediate | 3 | rusange, umuvuduko |
| Following and stopping distance | Intera no guhagarara | Intermediate | 3 | ibipimo, umuvuduko |
| Traffic lights and officers | Amatara n’umupolisi | Beginner | 4 | amatara, ibyapa |
| Rain, fog and night | Imvura, igihu n’ijoro | Advanced | 4 | umuvuduko, amatara, inzira |
| Stopping and parking | Guhagarara umwanya muto n’umunini | Beginner | 4 | inzira, ibyapa |
| Speed limits | Umuvuduko ntarengwa | Beginner | 4 | umuvuduko, ibipimo |
| Walking and cycling along the road | Abanyamaguru n’abanyamagare mu muhanda | Beginner | 4 | rusange, inzira |
| Turning and changing direction | Gukata no guhindura icyerekezo | Intermediate | 4 | inzira, amatara |
| Meeting others where space is short | Kubisikana ahantu hafunganye | Intermediate | 5 | inzira, ibyapa |
| Ambulance, breakdown and accident | Ambilansi, imodoka yapfuye n’impanuka | Intermediate | 4 | rusange, inzira |
| Spotting hazards: village, rain and night | Kubona ibyago: umudugudu, imvura n’ijoro | Advanced | 3 | rusange, umuvuduko |

## 4. Traceability register

Nothing here is marked legally verified. "Awaiting legal review" means the words of the article were found on the named page, but no lawyer has confirmed how they are applied. Law 014/2026 leaves detailed rules to a ministerial order; none was found, so Decree 85/01 (2002) is used for the details.

| Situation | Scene | Expected action | Source | Status |
|---|---|---|---|---|
| position 1 | A leaves a parking place and wants to go towards the right of the picture. B is coming the other way. | Lane 2 | Law 014/2026, Art. 4, p. 13; Decree 85/01, Art. 12, p. 12 | Awaiting legal review |
| position 2 | The road has four lanes and traffic in both directions. A goes towards the right of the picture. | Only 3 and 4 | Decree 85/01, Art. 12, p. 12 | Awaiting legal review |
| position 3 | A reaches a junction and signals left. No one else is there. | Lane 1 | Decree 85/01, Art. 25, p. 17 | Awaiting legal review |
| priority 1 | No signs and no lights. A comes from below, B from the right, C from above. All go straight on. | C → B → A | Decree 85/01, Art. 16, p. 13 | Awaiting legal review |
| priority 2 | A reaches a STOP sign. B comes from A’s left on the other road. | Stops at the line and lets B pass | Decree 85/01, Art. 111, p. 56 | Awaiting legal review |
| priority 3 | A comes from a dirt road onto a tarmac road. B is driving on the tarmac, from the left. | B, because it is on the tarmac | Decree 85/01, Art. 15, p. 13 | Awaiting legal review |
| priority 4 | A wants to turn left. C comes from ahead and goes straight on. | Waits for C to pass | Decree 85/01, Art. 25, p. 17 | Awaiting legal review |
| roundabout 1 | A reaches a roundabout and wants to go straight on. | Way 2 | Law 014/2026, Art. 4, p. 13 | Awaiting legal review |
| roundabout 2 | B is already in the roundabout. A reaches the entrance. | Waits for B, then enters | Decree 85/01, Art. 16, p. 13 | Awaiting legal review |
| roundabout 3 | A is going round and will leave on the right of the picture. C is waiting to enter. | Signals right in good time | Decree 85/01, Art. 17, p. 14 | Awaiting legal review |
| overtaking 1 | A follows a slow truck, B. Ahead is a bend, with trees hiding the road. | No, it waits until it can see far ahead | Decree 85/01, Art. 22, p. 16 | Awaiting legal review |
| overtaking 2 | The road is straight, the centre line is broken and the view is clear. B is slow. | Check behind and ahead that it is clear → Signal left → Pass on the left with enough space → Return to the right without hindering B | Decree 85/01, Art. 21, p. 15 | Awaiting legal review |
| overtaking 3 | There is a pedestrian crossing ahead. B slows down. | No, it stays behind | Decree 85/01, Art. 22, p. 17 | Awaiting legal review |
| overtaking 4 | A wants to pass a cyclist, B. | At least 1 metre | Decree 85/01, Art. 21, p. 15 | Awaiting legal review |
| overtaking 5 | The centre line is solid. B is slow and the view ahead is clear. | No, a solid white line is never crossed | Decree 85/01, Art. 110, p. 54 | Awaiting legal review |
| signs 1 | You are behind a truck. There is a sign on the right. The centre line is broken. | Overtaking another vehicle | Decree 85/01, Art. 22, p. 16 | Awaiting legal review |
| signs 2 | You are driving at 70 km/h. A sign on the right shows 50. | Slow down to 50 km/h or less | Decree 85/01, Art. 29, p. 18 | Awaiting legal review |
| signs 3 | A triangular sign with a red border warns of a bend ahead. | Slow down and keep right | Decree 85/01, Art. 26, p. 18 | Awaiting legal review |
| signs 4 | The road ahead has this sign: a red disc with a white bar. | Do not enter, take another road | Decree 85/01, Art. 97, p. 51 | Awaiting legal review |
| signs 5 | There are two centre lines: the solid one is far from A, the broken one is next to A. | Yes, when the way ahead is clear | Decree 85/01, Art. 110, p. 55 | Awaiting legal review |
| pedestrians 1 | A pedestrian has started to cross at the crossing. No lights, no officer. | Stops and lets the pedestrian cross | Decree 85/01, Art. 27, p. 18 | Awaiting legal review |
| pedestrians 2 | A turns right. A pedestrian is crossing the road that A enters. | The pedestrian | Decree 85/01, Art. 25, p. 17 | Awaiting legal review |
| pedestrians 3 | A bus has stopped on the right at the roadside. Passengers are getting off. | Slow right down, ready to stop | none | Safety best practice, awaiting technical review |
| pedestrians 4 | Now you are the pedestrian, P. A crossing is 30 metres from where you stand. | At the crossing, after looking both ways | Decree 85/01, Art. 48, p. 28 | Awaiting legal review |
| hazards 1 | A town street near a school. You drive at 30 km/h. | Spot: A car pulling out from the side; A ball rolling into the road; A running child; A person crossing | none | Safety best practice, awaiting technical review |
| hazards 2 | A town road with a bus, motorcycles and cyclists. You drive at 40 km/h. | Spot: A bus pulling back into the road; A cyclist swerving; A motorcycle coming from a side road | none | Safety best practice, awaiting technical review |
| hazards 3 | It is raining on a rural road. The surface is slippery. You drive at 50 km/h. | Spot: A cow crossing the road; An oncoming car overtaking; Roadworks; A person walking in the road | none | Safety best practice, awaiting technical review |
| distance 1 | The road is wet. A cow stands in the road 40 metres ahead of A. | 40 km/h | none | Simplified educational model |
| distance 2 | A follows B very closely. The road is dry. | Enough to stop without hitting B: at least 2 seconds | Decree 85/01, Art. 31, p. 19 | Awaiting legal review |
| distance 3 | The road is dry. A doubles its speed, from 40 to 80 km/h. | Four times | none | Simplified educational model |
| lights 1 | A is still well before the line. The light turns yellow. | Stops at the line | Decree 85/01, Art. 104, p. 52 | Awaiting legal review |
| lights 2 | A has a green light. A police officer in the junction raises an arm. | The officer: it stops | Decree 85/01, Art. 5, p. 7 | Awaiting legal review |
| lights 3 | An officer stretches both arms to the left and right. A comes from below. | A | Decree 85/01, Art. 5, p. 7 | Awaiting legal review |
| lights 4 | All the lights are off. No officer and no sign. A comes from below, B from the right. | B, on A’s right | Decree 85/01, Art. 16, p. 13 | Awaiting legal review |
| conditions 1 | It is daytime but the fog is thick. You cannot see 100 metres. | Turn the lights on and slow down | Decree 85/01, Art. 43, p. 26 | Awaiting legal review |
| conditions 2 | It is night. You are using main beam. A car is coming towards you. | Switch from main beam to dipped lights | Decree 85/01, Art. 43, p. 26 | Awaiting legal review |
| conditions 3 | It is raining hard. The sign shows 50. B is ahead of you. | Below 50, with a longer gap to B | Decree 85/01, Art. 26, p. 18 | Awaiting legal review |
| conditions 4 | The fog is thick. The truck ahead is slow. The centre line is broken. | No, wait until the fog clears | Decree 85/01, Art. 22, p. 16 | Awaiting legal review |
| parking 1 | You want to stop and leave the car. There is a pedestrian crossing ahead. | 2: on the right, well before the crossing | Decree 85/01, Art. 33, p. 20 | Awaiting legal review |
| parking 2 | A wants to stop for a moment near a junction. | 1: well before the junction | Decree 85/01, Art. 33, p. 21 | Awaiting legal review |
| parking 3 | A is parked at the edge. Its driver wants to get out. K is a cyclist coming from behind. | Looks behind, lets K pass, then opens | Decree 85/01, Art. 32, p. 20 | Awaiting legal review |
| parking 4 | Outside built-up areas. A is about to stop in a bend where you cannot see far either way. | Drives on and stops where it can be seen from both directions | Decree 85/01, Art. 33, p. 21 | Awaiting legal review |
| speed 1 | You drive a passenger car in a built-up area. There is no speed sign. | 50 km/h | Decree 85/01, Art. 29, p. 19 | Awaiting legal review |
| speed 2 | You are in a built-up area with no speed sign. A is a motorcycle. | 40 km/h | Decree 85/01, Art. 29, p. 19 | Awaiting legal review |
| speed 3 | Outside built-up areas. Ahead is a truck of more than 12,500 kg. | 50 km/h | Decree 85/01, Art. 29, p. 18 | Awaiting legal review |
| speed 4 | A herder is taking cows across. One of them is getting frightened. | Slow down, keep clear or stop | Decree 85/01, Art. 28, p. 18 | Awaiting legal review |
| sharing 1 | You walk towards the right of the picture. There is no path or usable verge. | 1: on the left, facing traffic | Decree 85/01, Art. 48, p. 28 | Awaiting legal review |
| sharing 2 | Teacher T leads pupils in a line. There is no footpath. | On the right-hand side | Decree 85/01, Art. 48, p. 28 | Awaiting legal review |
| sharing 3 | In a built-up area. K and L ride side by side. A is behind. | Ride one behind the other | Decree 85/01, Art. 53, p. 30 | Awaiting legal review |
| sharing 4 | It is night. P and Q are walking. Q wears light clothes and carries a lamp. | Q | None: safety advice | Best practice, awaiting instructor review |
| turning 1 | A wants to turn right at the junction ahead. B is behind it. | At least 50 metres before | Decree 85/01, Art. 44, p. 27 | Awaiting legal review |
| turning 2 | A two-way road. A wants to turn left. M goes straight on. | 2: close to the centre line | Decree 85/01, Art. 25, p. 17 | Awaiting legal review |
| turning 3 | A wants to turn right. K, a cyclist, is on its right and goes straight on. | Lets K go by, then turns | Decree 85/01, Art. 25, p. 17 | Awaiting legal review |
| turning 4 | A wants to turn right. B is coming along the road A will enter. | Keeps right, slows down and turns tightly | Decree 85/01, Art. 25, p. 17 | Awaiting legal review |
| meeting 1 | Truck P is parked in A’s lane. B is coming the other way. | Slows down and waits until B has passed | Decree 85/01, Art. 20, p. 14 | Awaiting legal review |
| meeting 2 | The road is too narrow for two vehicles. The sign faces A. B is coming. | Let B go first | Decree 85/01, Art. 114, p. 58 | Awaiting legal review |
| meeting 3 | A narrow hill road. A goes down, B goes up with a load. Passing is hard. | A, going down | Decree 85/01, Art. 20, p. 15 | Awaiting legal review |
| meeting 4 | In a built-up area. Bus B is at a stop and signals that it is leaving. | Slows down, stops if needed, and lets the bus out | Decree 85/01, Art. 18, p. 14 | Awaiting legal review |
| meeting 5 | A narrow road. Small car A and bus B have met; one must go back. | A, the small car | Decree 85/01, Art. 20, p. 15 | Awaiting legal review |
| emergency 1 | Ambulance S comes from behind with blue lights and siren. | Moves right at once and stops if needed | Decree 85/01, Art. 37, p. 22 | Awaiting legal review |
| emergency 2 | A has a green light. S, with its siren on, comes from the right on red. | Stops and lets S through | Decree 85/01, Art. 37, p. 22 | Awaiting legal review |
| emergency 3 | A has broken down where stopping is forbidden. The driver has a warning triangle. | 1: well behind the car, where it is seen early | Decree 85/01, Art. 32, p. 20 | Awaiting legal review |
| emergency 4 | A has bumped into B. Nobody is hurt. C is coming behind. | Stops and warns others with a triangle or lights | Decree 85/01, Art. 4, p. 6 | Awaiting legal review |
| hazards2 1 | A village road. Children are leaving school. You drive at 40 km/h. | Notice 3 hazards in time | None: safety advice | Best practice, awaiting instructor review |
| hazards2 2 | A town in the rain. You follow another car. | Notice 3 hazards in time | None: safety advice | Best practice, awaiting instructor review |
| hazards2 3 | Night in the countryside with dipped lights. No street lights. | Notice 3 hazards in time | None: safety advice | Best practice, awaiting instructor review |

### Stopping-distance model

Distance = speed x thinking time + speed² / (2 x braking). Braking: 17.7 ft/s² on good grip and 13.8 on poor grip, the averages for emergency braking published by the [US Federal Highway Administration](https://highways.dot.gov/safety/speed-management/guidelines-use-variable-speed-limit-systems-wet-weather/chapter-2-driver). Slope is added as in the [Texas DOT manual, 4.11.1](https://www.txdot.gov/manuals/des/rdw/chapter-4--basic-design-criteria/4-11-sight-distance/4-11-1-stopping-sight-distance.html). Load, worn tyres and worn brakes are not included, and the app says so. The two-second gap is safety advice from the [UK Highway Code, rule 126](https://theorytest.org.uk/hwc/highway-code/rule-126.html), shown as advice and not as Rwandan law.

## 5. Drawings and signs

- Vehicles, people, roads and buildings are drawn by `sim.js`. No real junction is copied.
- Signs are the app's own pictures of the official signs, unchanged: B,2b; D,3; E,11; C,13a; C,14; C,1; A,1b; A,6; A,29.
- No near miss shows a collision. The run stops before contact with a warning.

## 6. How to add a scenario

1. Add an entry to `data/sims.json`: `id`, `lvl` (1 to 3), `cats` (question topics), `title`, `goal`, `rounds`.
2. Each round has `see` (the scene in words), `status` (`legal`, `best` or `model`), `ask` (`at` seconds, `q`, `hint`, options `o` with text `x`, reason `y` and `ok` on the right one; `type: "order"` for a sequence written in the right order, with `why`), `say` (captions with their second) and `T` (length).
3. A `legal` round needs `ref`: `doc`, `art`, `page` and an exact `quote`. The test looks for the quote on that page.
4. From above: `road` (`straight`, `bend`, `cross`, `round`) and `actors` with a route such as `S>N` and points `[second, distance]`. From the driver's seat: `drive` with `cam` (your own movement) and `objects` with `[second, sideways, ahead]` in metres. You drive at 1.75; oncoming traffic is at -1.75.
5. `bad` holds the unsafe run: new movements, `T`, `mark` for the warning and `say`.
6. Hazard clips have `hazards` instead of `ask`: the object `id`, `from` and `to` seconds, name `x`, advice `y`.
7. Run `python3 tools/amategeko/stamp.py`, then the tests in `tools/amategeko/README.md`. They check languages, answers, quotes, signs, and that the camera never drives into anyone.

## 7. Tests

29 December 2026, automated, in Chromium:

- Content and engine: 15 of 15 passed. New: every text in three languages, one right answer each, article quotes found on the named page, sign pictures exist, the camera never drives into anyone, brake distances match the formula.
- In the browser: 22 of 22 passed. New: a full round with wrong and right answers, the article and back, language change and reload without losing progress; all 35 decisions answered right and wrong; hazards found by tap and by button; brake laboratory; assessment and challenge; closed during an exam; works without internet.
- Layout: nine simulator screens in three languages at 320, 360, 375, 390, 414, 768, 1024, 1366 and 1920 pixels, 243 checks, no overflow and no button under 44 pixels on touch screens. The 819 checks of all other screens also pass.
- Accessibility (axe, WCAG 2.2 AA rules), light and dark: no violations found. Everything works with buttons; under reduced motion scenes jump to the result and hazard clips move in calm steps.
- By eye: pictures of every situation at the decision, the middle, the end and the unsafe run. This found and fixed vehicles that would have hit people in two clips, tags that covered motorcycles and people, and frames that gave the answer away.

Not done: a test on real phones, with real learners, or with a screen reader user.

### Second release, 30 December 2026

Seven scenarios were added (parking, speed, sharing the road, turning, narrow roads, emergencies, more hazards): now 17 scenarios and 66 situations. A teacher can give a learner chosen simulations and see which are done. Every situation is again answered right and wrong by the tests, and each picture was looked at.

## 8. Known limits and what comes next

- Legal, driving-instructor and Kinyarwanda reviews are still needed before anything can be shown as verified.
- Sign B,1 (give way) has no clean picture in the app, so no situation uses it.
- If two devices practise at the same time without internet, the newer simulator record replaces the older one.
- The road in the driver's view is always straight and there is no sound.
- The assessment has no pass mark: no official source sets one for simulations.
- Not built yet: switching between driver, motorcyclist and pedestrian in the same scene; vehicle checks; an editing screen for scenarios.

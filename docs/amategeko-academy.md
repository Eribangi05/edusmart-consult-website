# Driving academy ("Iga gutwara")

Built on 30 December 2026. It has two parts: **learn to drive** (9 exercises, three programmes) and **prepare for the Busanza practical examination** (every part, the whole examination, 7 tests). The learner drives: nothing moves unless the pedals, gears and steering are used. "Watch" is the only mode where the car follows a path.

## Files
| File | What it holds |
|---|---|
| `amategeko/data/practical-exam.json` | the official booklet as data: parts, steps, mistakes ("fails at once" or "marks taken off"), page numbers, categories, times |
| `amategeko/data/academy.json` | our own teaching: exercises, tips, training advice, the 37 spoken lines, quiz |
| `amategeko/data/voice.json`, `amategeko/assets/voice/` | recorded voices (empty for now) |
| `amategeko/vehicle.js` | vehicle physics, ground layouts, detection of mistakes, the demonstration driver. Runs in Node too |
| `amategeko/ground3d.js` | the 3D picture (own WebGL code, no library), 6 cameras, mirrors; a flat picture where WebGL is missing |
| `amategeko/examiner.js` | voice, engine and signal sounds, all made in the browser |
| `amategeko/academy.js`, `academy.css` | pages, cockpit, examination, report, replay, tests |

## What is official and what is ours
- Official: order of the parts, what the candidate does, the mistakes and their kind, 180 s (A) and 754 s (cars). Each shows its page in the 32-page booklet, which stays in the app unchanged.
- Pass mark: `pass` in `practical-exam.json`, 100 by decision of the product owner (30 December 2026). The booklet prints 80 (`passBook`); the police licence page says 100% without naming Busanza. The app says both and never calls 100 confirmed by the police.
- Practice examination: any mistake of the booklet means not passed; training advice is shown but never counted; nothing is explained until the report.
- Ours, and labelled "training": the score (10 a part, −2 for "marks taken off", −1 for training advice, 0 for "fails at once"), stalling, clutch and kerb advice, tips, spoken wording, exercises, readiness.

## Gaps in the booklet (said in the app, not filled in by guessing)
1. It does not say how many marks each mistake costs.
2. Slope: one page says 9 seconds, another 10.
3. Gear course: 20 km/h is given beside gear changes that a real car may do at other speeds.
4. It gives no vehicle sizes and not the way from one part to the next: each part is its own scene. Sizes of vehicles and gaps are estimates. The exit straight on from the roundabout is an assumption, and the ramp height does not match the stated gradient.
5. The road test (40 rules) has no route in the booklet. Ours is invented training ground, and 8 of the 40 rules are not judged (see below).

## Voice
A simulated examiner. It is not a recording or imitation of a police officer. Order: a recording, then the device's own voice for that language, then a chime with the written text. Kinyarwanda is never read by a voice of another language; most phones have none, so recordings are needed.
Add one: put `rw-hello.mp3` in `amategeko/assets/voice/`, add `"hello": "rw-hello.mp3"` under `rw` in `voice.json`, run `python3 tools/amategeko/stamp.py`. Get the speaker's written consent.

## Results
In `progress.sims`, as `_d_<category>_<part>` and `_d_t_<test>`, saved and synchronised like the simulations. Teachers give them from the candidate's page.

## Tests
`node --test tests/amategeko/vehicle.test.js` (no browser: every part for all six categories, data) and `tests/amategeko/academy.test.js` (real app).

## Limits
- Tested in Chromium at phone, sideways and computer sizes. Not yet on real cheap phones, nor on Safari.
- Needs a driving instructor (technique, sizes), a Kinyarwanda reviewer and a road lawyer before anything is called reviewed.
- It prepares; it does not certify that anyone can drive.

## Solid ground, motorcycle brakes and views

- **Contact** (`contact` in `vehicle.js`): slope walls stop the vehicle. A touch is a note; a blow at 5 km/h or more is counted as "Causing an accident" (`c.crash`). The 5 km/h is our reading, not a figure from the booklet: an instructor should confirm it. A kerb stops a slow tyre and shakes a faster vehicle (note only). A cone falls once and counts once.
- **Zigzag**: the half-width lines are painted, as the booklet draws them. They are lines with the mistake `zigzag.line`, not barriers.
- **Motorcycle brakes**: `brakes(s, front, rear)`; front 60%, rear 45%, together at most 100%. These shares are typical teaching values, not measured. A finger on the seam between the two holds both. Keys: F front, G rear, arrow down both.
- **Views**: driver, behind, above, examiner, front, back. In the examination only the driver's seat, until the report. Drag looks around, two fingers or the mouse wheel zoom, two quick taps or 0 reset.

## One examination ground (`busanza.js`, `busanza3d.js`, `busanza-view.js`, `yard.js`)

There is one site for all categories. `busanza.js` holds the master plan in metres (x east, y south): the ground for buses and trucks, the ground for cars and the ground for motorcycles, side by side as on page 4 of the booklet. Nothing else describes the place: the 3D ground, the plan on the page, the small map, the kerbs the vehicle hits and the replay all read this plan.

- `route(cat)` gives the way of a category: every part in order, the ways between them, the officer's places. `sheet(cat)` gives the same as plain data (id, start, waypoints, heading, direction, what is allowed, what ends the part). `spot(route, id)` puts one part, or a practice exercise, on the same ground.
- `busanza3d.js` draws the plan. `busanza-view.js` paints it from above and says which view suits the moment (`advise`).
- `yard.js` joins the parts, follows the learner between them and notices the wrong direction. A part that was driven past is a skipped part, never a finished one.
- Views: the automatic one follows the situation; ten can be chosen by hand. A view never touches the vehicle. In the examination only the driver's seat is open, without map.
- After a whole drive the learner can watch all of it again (`film`).

| From the booklet | Ours, an approximation |
|---|---|
| Which parts, their order, the sizes of each exercise | The size of the whole site and the lengths of the ways between the parts |
| Three grounds next to each other and how islands, roundabout and bays lie (page 4, no figures) | Exact widths and corners of the islands |
| | Gate, hall, tower, shelter, trees, lamps and colours, after the owner's photographs |

Not sure in the booklet: the small writing at START and FINISH on page 4 cannot be read; the first bar of the zigzag is on another side on page 4 than on page 19 (page 19 is followed); the place of the emergency braking is not drawn. The officer is a generic figure, with no real face, name, number or insignia.

Lengths driven by the test driver: B 833 m (5 min), BA 834 m, C 1140 m (7 min), D 1129 m, D1 1147 m, A 195 m.

## Motorcycle and sounds

Category A has its own handlebars, lever and throttle, lean and foot-down logic. Sounds are made in the browser (`examiner.js`), no recordings.

## The road (`road.js`)

- Three routes: `roadtown`, `roadhome`, `roadrural`. Streets, signs and traffic are invented, in the style of Kigali. They are not a police route. The app says so on the page. Categories B, BA, C, D, D1; not A.
- `JUDGED` lists the 32 mistakes the simulator sees for itself. Not judged: 10, 23, 24, 29, 31, 36, 37, 39.
- Distances, times and speeds at which a mistake is counted are our choice. A driving instructor must check them.
- Course ids are plain words (`/^\w{1,30}$/`, no `_`): the backup throws other ids away.
- A course carries its map as `c.streets` (`c.road` belongs to the gears exercise).
- `Road.Pilot` drives each route for "show me" and for the tests.

## History

Each exercise and test keeps the last 12 attempts in `h`: when, points, out of, seconds, how (0 alone, 1 guided, 2 test). It goes into the backup and is merged between devices. A test needs every mark (100%) to pass, as decided by the owner; the police document that says so is still to be added.

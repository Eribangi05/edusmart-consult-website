# Driving academy ("Iga gutwara")

Built on 30 December 2026. It has two parts: **learn to drive** (9 exercises, three programmes) and **prepare for the Busanza practical examination** (every part, the whole examination, 7 tests). The learner drives: nothing moves unless the pedals, gears and steering are used. "Watch" is the only mode where the car follows a path.

## Files
| File | What it holds |
|---|---|
| `amategeko/data/practical-exam.json` | the official booklet as data: parts, steps, mistakes ("fails at once" or "marks taken off"), page numbers, categories, times |
| `amategeko/data/academy.json` | our own teaching: exercises, tips, training advice, the 37 spoken lines, quiz |
| `amategeko/data/voice.json`, `amategeko/assets/voice/` | recorded voices (empty for now) |
| `amategeko/vehicle.js` | vehicle physics, ground layouts, detection of mistakes, the demonstration driver. Runs in Node too |
| `amategeko/ground3d.js` | the 3D picture (own WebGL code, no library), 4 cameras, mirrors; a flat picture where WebGL is missing |
| `amategeko/examiner.js` | voice, engine and signal sounds, all made in the browser |
| `amategeko/academy.js`, `academy.css` | pages, cockpit, examination, report, replay, tests |

## What is official and what is ours
- Official: order of the parts, what the candidate does, the mistakes and their kind, 80% to pass, 180 s (A) and 754 s (cars). Each shows its page in the 32-page booklet, which stays in the app unchanged.
- Ours, and labelled "training": the score (10 a part, −2 for "marks taken off", −1 for training advice, 0 for "fails at once"), stalling, clutch and kerb advice, tips, spoken wording, exercises, readiness.

## Gaps in the booklet (said in the app, not filled in by guessing)
1. It does not say how many marks each mistake costs.
2. Slope: one page says 9 seconds, another 10.
3. Gear course: 20 km/h is given beside gear changes that a real car may do at other speeds.
4. It gives no vehicle sizes and not the way from one part to the next: each part is its own scene. Sizes of vehicles and gaps are estimates. The exit straight on from the roundabout is an assumption, and the ramp height does not match the stated gradient.
5. The road test (40 rules) is listed for reading, not simulated.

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

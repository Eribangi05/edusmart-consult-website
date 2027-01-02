# Missions, Free Roam and Career Mode

How the three ways of driving work, where each number comes from, and how to change it.

## Files

| What | File |
|---|---|
| The mark for the driving, the same in every mode | `assess.js`, weights in `data/curriculum.json` (`assess`) |
| Missions: steps, start, end, events | `mission.js`, `data/missions.json` |
| Course: 12 categories, 4 levels, goal, plan, skills, hazards | `data/curriculum.json` |
| Missions on the screen: course, briefing, hints, report | `mission-view.js` |
| Start page tiles, Free Roam setup and summary, progress page | `roam-view.js` |
| Career rules: money, fines, deadlines, vehicles, stages | `career.js` (no drawing, runs in Node) |
| Career on the screen and on the road | `career-view.js` |
| All career amounts, days, jobs, stages | `data/career.json` |
| Joining and cleaning saved careers | `engine.js` (`mergeCareer`, `cleanProgress`) |

After a change run `tools/amategeko/stamp.py`, then `tools/amategeko/check_content.py`.

## The mark

Areas: road rules, speed, place on the road, signals, smoothness, distance, people on foot, no contact, and in missions the steps.
An area that did not come up on a drive is left out and the others share its weight.
Small mistakes take points from their area. A serious mistake (red light, officer, one-way road, person on foot, collision, roundabout) caps the mark at 69, two at 54, three at 39.
A mission is passed with 60. The weights are our own teaching choice, not police marks.
Results: `sims._s_<mission>` holds the marks, `sims._c_<area>` the skills; the older stars stay in `sims._d_<category>_<mission>`.

## Free Roam

Help that can be switched off: reminders, limit sign, navigation, hazard alerts, violation notices. It hides messages only. Rules, officers, cameras and the mark stay the same.
A drive longer than 100 metres ends with a summary and is kept in `roam` (the last 30).

## Career

Only events are saved (`career.e`). Balance, ledger, fines and vehicles are worked out from them in order, so the balance cannot differ from the ledger, a fine cannot be paid twice, and two devices join by taking each event once. An event that is not allowed is not saved. The balance never goes below zero: what cannot be paid stays open.

One job stands for 3 days; fuel and wear count 12 times the distance (`work.days`, `work.scale`).

What the career changes on the road: the tank empties and the engine stops; standing at a real petrol station (`lots.js`) with the engine off fills it and is paid at once; tyres below 40% slip; officers and cameras record fines at once; an officer may check the papers; a vehicle without insurance or inspection, or with a serious defect, is held; an impounded vehicle cannot be driven.
Nobody gets stuck: relief work uses the employer's vehicle, and each mission passed for the first time is paid.

### Three kinds of numbers, kept apart

1. **Law** (Law n° 014/2026, `assets/gazette/law_014_2026.pdf`): 30 days to pay, then 30% more and 30 more days, then impounding (Art. 34, 18); review within 3 working days, answer within 3 (Art. 36); at most 3 months in the yard (Art. 19); grounds to hold a vehicle (Art. 12). The owner confirmed the 30 days on 2 January 2027.
2. **Owner**, 2 January 2027: speeding, RWF 25,000 for a car and 10,000 for a motorcycle.
3. **Simulation values, not official:** every other fine, towing, yard fee, prices, pay. `src` says so for each fine, and the app shows it. They wait for the Ministerial Order with the amounts (Art. 33), which was not found.

To change an amount, edit `data/career.json`. Each amount is written into its event when it happens, so a change counts from then on and never rewrites the ledger.

Simplified on purpose: working days are counted as calendar days; a review looks only at the measured speed (up to 5 km/h over is cleared); demerit points of Article 25 are not simulated.

## Not simulated, because the map has no data or the world no model

Changing lanes, unbroken lines, stop signs, bus lanes, emergency vehicles, breakdowns of others, roadworks.

## Events on the way (events.js, props3d.js)

Free drives with traffic and career jobs only; never in a mission, an examination or the demonstration. A switch in the setup of a drive turns them off (on by default).

- `stall`: a broken-down vehicle at the right edge, all indicators on, a warning triangle 32 m behind it. `works`: a works vehicle with cones and the sign A.15 about 60 m before it. `brake`: the vehicle ahead brakes hard for about 3 seconds.
- Where: a straight piece of a paved road at least 6 m wide, 170 to 300 m ahead, away from junctions, crossings, officers, lights, cameras, bus stops and bridges. First after 350 to 700 m, then after another 600 to 1,200 m (sudden braking can come a little earlier). Where and when is invented.
- Judged: less than 0.55 m beside it or a cone or the triangle touched, more than 43 km/h beside it, being on the other half of the road while somebody comes and is near, less than 1 m to the one who brakes. These are practice values of the app, not values from the law; no fine belongs to them. The costs in the mark are in `data/curriculum.json`, the texts in `data/academy.json` (`note.ev_*`).
- While somebody passes the place, the note "keep right" and the share of driving on the wrong side stay silent.
- Limits: no people work at the road works, and nobody directs the traffic there.

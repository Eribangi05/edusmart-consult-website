# Play and Learn and the road safety simulator in 3D: delivery report

## What changed for the learner
- **One page for everything.** Play and Learn lists the 20 activities and the 17 simulations in five sections, with two more that lead to the driving academy and to exam practice. Each card shows a real picture, what it teaches, the level, the time and the last score.
- **What to do next, with the reason:** first what the teacher gave, then a weak topic, then what went badly, then something new.
- **Continue:** a round left in the middle can be taken up again until the app is closed.
- **Search and filters:** by section, recommended, not tried, unfinished, completed and level.
- **3D scenes:** the same test car, streets, people, officer and signs everywhere. Simulations with a road plan can be seen from above, from the driver's seat and from behind, and the driver can look left and right.
- **Officer's signals:** replay, slow, and after the answer a comparison with the signals that look alike.
- **Sound:** a short tone for right and wrong, the question read aloud when the device has a voice for the language, separate volumes and one mute.
- **Hands on the wheel** have bones: fingers open one after another, reach, grip and slide (car, truck, bus).

## What did not change
Questions, answers, articles and quotes; official signs; the vehicle engine; progress keys (`progress.sims`), synchronisation, teacher tasks and licences; all ways to operate things by touch, mouse and keyboard.

## Files
| File | What it does |
|---|---|
| `scene3d.js`, `scene3d-views.js`, `scene3d-show.js` | streets, traffic, people and cameras for activities and simulations |
| `plays3d.js` | the activities that need their own 3D place (lamps, distances, speed dial, find mistakes, steps…) |
| `hands3d.js`, `assets/models/hand.*` | the driver's hands |
| `play3d.css` | the look: dark blue panels, cards, sound panel |
| `play.js` | the page, recommendations, continue, sound |
| `assets/play/*.webp` | card pictures, taken from the scenes by `tools/amategeko/play_pictures.js` |
| `tools/amategeko/models/hand_rig.py`, `world_people.py` | how the hand and the people were made |

## Without 3D or without internet
Without WebGL every activity uses the earlier drawings. If the models are not on the device yet, the scene is drawn with plain surfaces; if a card picture is missing, the drawing takes its place.

## Tests
- Every activity is played to the end in three languages; every article quoted is compared with the decree.
- Every situation of every simulation runs right, wrong and in each mode.
- All academy and road tests: touch, keys, pedals, gears, mirrors, looking around, full examinations.
- Every activity opened at 360×740, 375×667, 844×390, 820×1180, 1440×900 and 1920×1080, and at 390×844 without 3D: nothing wider than the screen.

## Known limits
- Checked in Chromium on a computer that draws without a graphics card. The speed on real Android phones is **not measured yet**.
- Most phones have no Kinyarwanda voice: the app then says so and the text stays.
- The Kinyarwanda texts need a native reader, and the rules are still waiting for a lawyer's review.
- "Continue" does not survive closing the app.
- Reading order and names for screen readers were kept, but no test with a screen reader was made.

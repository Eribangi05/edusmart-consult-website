# The realistic driving simulator (Amategeko)

- `amategeko/vehicle.js` is the only source of truth: speed, revolutions, gear, pedals, steering, lamps, position, mistakes. Nothing on the screen has a value of its own.
- `amategeko/ground3d.js` draws it (WebGL 1, no library). Its interface is described at the top of the file.
- `amategeko/cockpit.js` paints the live faces: dials, warning lamps (lit only while their reason is true), middle screen, gear knob. Fuel and temperature are worked out from how the engine ran in this drive.
- `amategeko/academy.js` is the interface: touch, mouse, keyboard, game controller (left stick steers, triggers are the pedals, left shoulder is the clutch, A and X change gear), mirrors, "Learn the dashboard" (texts: `dash` in `data/academy.json`).
- Models and pictures: `amategeko/assets/models`, `amategeko/assets/world`. They are made by the scripts in `tools/amategeko/models` with Blender 5.3 as a Python module (`python vehicles_car.py` and so on).

## What is real and what is ours
The car follows three photographs of the Busanza test cars given by the product owner: white saloon, DRIVING TEST lettering, number circle, roof sign with three lamps. The plate is empty and the emblem neutral on purpose. Vehicle sizes are close to such a car (4.88 x 1.83 m, wheelbase 2.80 m), not official. The parts of the examination, their order, times and mistakes come from the booklet (`data/practical-exam.json`, with pages). The buildings, hedges, the place of the examiner and the way between the parts are ours. The examiner is an invented person.

## The scenes of "Kina wige" and the 2D simulations
`drive.js` and `sim.js` use pictures made from the same models: `seat-*` (cockpit), `road-*` (vehicles seen from the road), `top-*` (from above), by `scenes_seat.py` and `scenes_cars.py`. Speed and needles come from how the scene really moves. The simple drawings stay underneath for a phone that has not saved the pictures.

## Known limits
Checked with software drawing only, not on real phones. Quality steps down by itself on a slow device; Settings can fix it. The hands slide on the rim instead of crossing. The big cockpit serves truck, coaster and bus. First opening loads about 4 MB for a car; after that it works offline.
- The touch screen, the reversing camera and the close-up of the controls: see `amategeko-dashboards.md`. The screen that `cockpit.js` paints is now only for the practice examination and the demonstrations.

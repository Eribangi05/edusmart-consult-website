# Interactive dashboards

The touch screen, the reversing camera and the close-up of the dashboard are part of the vehicle. They read and change the same state as the pedals, the switches and the keys.

## Files
- `dashboards.js`: what each vehicle has (`HAS`), its small buttons (`KEYS`), warnings, parking sensors, air, battery, and the saved settings (`amg-dash` in the browser). A new vehicle needs one line in `HAS`.
- `headunit.js`: draws the touch screen and says what each place on it does. Pages: home, map, destination, radio, climate, camera, vehicle, settings, and 4x4 or doors where the vehicle has them.
- `dashview.js`: joins both to the drive (`academy.js`): fingers, mouse, keys, the close-up, mirrors.
- `dashlearn.js`: the exercises. A step is done when the vehicle is in the right state, not when a button was pressed.
- `ground3d.js`: the picture. `S.rear` renders the camera behind the vehicle, only while it is shown. `S.focus` is the part the driver leans towards.
- `cabin.js`: climate, mist on the windscreen and every switch. `radio.js` plays only the stations in `data/radio.json`.

## Two ways of sitting
Driving: the whole road is seen. Close-up (key 9 or the Dashboard button): only while the vehicle stands or creeps in R. The brake is held, except in R. Accelerating in a forward gear goes back to the road. Neither the practice examination nor a demonstration has the close-up.

Keys in the close-up: `[` and `]` change the part, Tab and arrows choose, Enter presses, Escape goes back. In R the arrows drive.

## What is our own choice
Times and amounts are our own round values, not those of a maker: how fast a windscreen mists and clears, fuel use, outside temperature, distances at which the sensors beep, the arrival time (three quarters of the limit plus the turns). The lorry, the minibus and the bus with gears get a screen on a foot, as fitted afterwards. The frequencies in `data/radio.json` are from RURA's list.

## For other parts of the app
`DashView.heed(function (e) {})` tells each control that is used: `id`, `node` of the cockpit model, `at` in cockpit space, `uv` on the screen. It returns a function that ends it.

## Tests
`dashboards.test.js` (without a browser) and `dash-app.test.js` (the real app: presses the screen in the picture, compares two camera pictures, goes through the exercises, opens every part in the vehicles).

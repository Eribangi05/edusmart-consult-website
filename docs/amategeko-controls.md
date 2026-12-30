# Driving controls: technical report

Keyboard, touch, game controllers, steering wheels, pedals and gear levers for the driving academy. Everything was tested with **simulated devices only**. No real wheel or controller has been tried yet.

## 1. Structure
Device or key → `controls.js` (find, map, calibrate) → driving actions → `academy.js` → the same `vehicle.js` as before. There is one vehicle engine, and it does not know which device was used.

| File | Job |
|---|---|
| `amategeko/controls.js` | devices, layouts, keys, calibration, learning, profiles. No screen |
| `amategeko/controls-view.js`, `controls.css` | the pages, the setup, the live test, the check before the examination |
| `amategeko/academy.js` | gives the actions to the vehicle, pauses when a device disappears |
| `tests/amategeko/_pads.js` | the simulated devices, used by tests only |

## 2. Status
| Part | State |
|---|---|
| Keyboard: W A S D and arrows, three layouts, own keys, a warning when a key has two jobs | Works, tested in the browser |
| Touch | Unchanged, older tests pass |
| Xbox, PlayStation and other standard controllers | Works with simulated devices; not tried on hardware |
| Logitech G29, G920, G923, Driving Force GT; Thrustmaster T150, TMX, T248, T300, TH8A | Set automatically from published layouts. The G29 was tested as a simulated device; none on hardware |
| PXN V9 and other PXN | Recognised as a wheel, then taught in about a minute. No published V9 layout was found. Tested with an invented device only |
| Any other USB wheel, pedals or lever | Same setup; not tried on hardware |
| Several devices together | Works with simulated devices |
| Force feedback, changing the wheel's own degrees | Not supported by browsers; would need a desktop program |
| A wheel on a phone | Depends on the phone; not tested |

## 3. Detection
A browser shows a device only after a button is pressed or it is moved. The PXN V9 has two modes: as an Xbox controller, where its clutch and lever are not seen, and as a wheel (hold MODE for 3 seconds). The page explains this.

## 4. Setup
Wheel left, right, centre; each pedal once; gears 1 to 6 and R; paddles; optional buttons. The app moves on by itself. It finds the direction, the ends and the resting place of each control, also for reversed pedals and two pedals on one axis.

## 5. Gear levers
H-pattern: moving the lever asks for the gear once. Without the clutch it grinds, as before, and goes in when the clutch comes down. In an automatic car a forward gear is D, R is R and the middle is N. Gears 7 and 8 can be assigned on the test page. The range switch of a truck lever is not used.

## 6. Safety
- When a device disappears: accelerator and brake are released, the wheel stays where it was, the drive pauses and says why.
- The accelerator counts only after it was seen released once. A pedal held down cannot start the car.
- Pedals the browser has not heard from yet read 0, not half.
- The setup and test pages cannot move the car.

## 7. Settings
Sensitivity, curve, dead areas, smoothing, turning range, pedal ends, keyboard speeds. Named profiles, separate for each account. Restore defaults. Changing them does not change rules, mistakes or marks.

## 8. Saved data
Only on the device, under `amg-controls`: profiles, the controller's name and product number, and its layout. Nothing is sent to the server, so another computer needs the setup again.

## 9. Before the practice examination
With a device plugged in, a check shows what was really seen moving. No car is on the ground yet and it does not count for marks. Without a device the examination opens directly.

## 10. Changed keys
C is now the camera (V still works), Left Shift the clutch, H the horn, J the hazard lights, T the seat belt, B look behind (X still works), and in an automatic car 1 is D because D now steers. "As it was before" brings the old keys back.

## 11. Measured
On the test computer: about 0.01 ms per picture for two devices, and 0 to 1 pictures from pedal to car. Not measured with real USB devices.

## 12. Tests
- `controls.test.js`: 11 tests of the logic.
- `controls-app.test.js`: 8 tests in the real app: V9 setup and drive, lever without clutch, cable out and in, plugging in during a drive, the examination check, keys and profiles, same result by each device, small phone in three languages.
- The academy and road tests pass again.

## 13. Still needed
- A real PXN V9, a controller and another wheel, in Chrome or Edge on a computer.
- A native reader for the Kinyarwanda texts.

## Setting everything by hand

- **Buttons** page: every action has a list (each button, arrow and axis of the device, or none) and "Press to choose". Pedals and steering also have their end positions and "Reverse". It works before the guided setup too; "Save and use" then puts the device in use. A button that already has a job is only moved after a question.
- **Gearbox** page: a lever that stays in gear (taking it out gives neutral), buttons pressed once (the gear stays), or the app decides. Gears 1 to 8, R, N, P, D, next and previous can each be set. The gear being held lights up.
- While a drive is open the menu, top bar and bottom tabs are not shown at all.
- Checked with simulated devices only, not yet with a real PXN V9.

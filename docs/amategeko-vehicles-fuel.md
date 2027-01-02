# Vehicles, load and fuel

Step 1 of the work on many vehicle types. What it does, where each number is, and what is not there yet.

## Files
- `data/vehicles.json`: every vehicle: licence category, fuel, tank, most it carries, air, idle use, roadside help, seats, difficulty; warning levels; how fast fuel goes; practice money.
- `vehicle.js`: size, empty weight, engine, gears. `s.load` (kg) slows pulling away, climbing and braking. `s.road` gives the lorry its long gears on the map; without both, nothing differs, so the examination ground is as before.
- `fuel.js`: litres an hour from revs, speed, weight, hills and air; level, range, the sum at the pump. No drawing, tested in Node.
- `fuel-view.js`: gauge, warnings, steps at the pump, payment, receipt, way to a station, roadside help, setup of Free Roam.
- `career.js`: events `buy` (fuel, with `had` level before and `key`) and `help`; `job.l` is the fuel really burnt. Older events have none of these and keep their old sums.
- `data/career.json`: `price.petrol`, `price.diesel`, `price.help`.

## Choices
- Prices: petrol RWF 2,938 and diesel RWF 2,927 a litre, the highest pump prices from RURA from 6 June 2026, as reported in the press. Later prices were not found on 2 January 2027. Check and change them in `data/career.json`.
- The price of help, loads, weights and use are our own values, not official.
- Career counts each drive 12 times (`work.scale`), as before. Free Roam has fast (12 times), real and never going down. In missions and with an employer's car the tank never runs dry.
- One purchase has one key; the event that takes the money also fills the tank. The same key is refused.
- Practice money is given again for every free drive and is kept apart from the career.
- Stations are the six of `lots.js`, with an invented name.

## Step 2: the city bus and the intercity bus
- Vehicles `busA` and `coachA` (`vehicle.js`), category D1, for the road only. The examination keeps the manual `bus`. Gears D, N, R; no P; the box changes by itself (`ak`).
- State for other files, numbers 0 to 1: `s.door`, `s.door2`, `s.kneel`, `s.stopbrake`, `s.cabinlight`; `s.air` in bar; `s.retard` 0 to 3; `s.bell` (set by the passengers: stop requested). `Vehicle.held(s)` says what holds the bus; `Vehicle.people(s, n)` sets the weight. A press on a door, kneeling or announcement button calls `r.o.onBus(name)` if it exists; true means "I have taken the announcement over".
- `cabin.js`: every switch, its text and what keeps it from doing harm (`bus()`): doors, kneeling, stop brake and wheel height only when standing; no door when locked; no lock with open doors; no high beam without headlamps.
- `cockpit.js`: `bus()` draws the dials, `panel()` the signs and lamps on the buttons, from the state only. `CELLS` must equal `CELLS` in `tools/amategeko/models/cockpit_bus_parts.py` (a test compares them).
- Keys, unless the learner has given them another use: U front door, K rear door, Y stop brake, Z kneeling, O announcement. When the bus stands, the view stays where the learner turned it, and goes back to the road when the bus moves.
- Model: `COCKPIT_WORK=/tmp/cb python cockpit_bus.py city|coach build`, then `bake 40`, `post`, `export`. Our own design after photographs; no maker's name or logo.
- Our own values, not those of a make: air pressures, door times, retarder steps, turns of the engine, 68 kg a person.
- Outside: bodies of their own, `bus-city` and `bus-coach` (`tools/amategeko/models/vehicles_bus.py`, our own design, no make). The doors follow `s.door` and `s.door2`, and the body of the city bus leans to the door side when it kneels; the wheels stay on the road.
- Still missing: passengers in these two buses (they ride in the coaster only, see `amategeko-bus-stations.md`). The Kinyarwanda texts wait for a check.

## Not there yet
Trailers, more lorry types, moving or uneven loads, tipping, brake heat, balance of the motorcycle, inspection before departure, career paths and examinations for each category, attendants and a hose at the pump.

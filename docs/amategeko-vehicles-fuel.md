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

## Not there yet
Trailers, more lorry and bus types, doors and passengers, moving or uneven loads, tipping, brake heat, balance of the motorcycle, inspection before departure, career paths and examinations for each category, attendants and a hose at the pump.

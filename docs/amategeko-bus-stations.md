# Bus stations, passengers and the bus missions

Files: `terminal.js` (stations and the life in them), `transit.js` (rules, without pictures), `transit-view.js` and `transit.css` (trip panel, report), `figures3d.js` (bodies), `data/transit.json` (companies, routes, stops, missions).

## What is real and what is not
- Real, from the open map: where the stations lie, their streets, the outline of the long hall of Nyabugogo and of the houses around it.
- Approximate, after photographs: the hall with its veranda, the rows of platforms.
- Invented for training: the number and place of the bays, which bay serves where, the companies, the times, the marks of the report.

## The way into the bay
- `route.js` plans as far as the gate of a station. `Terminal.lead(route, bay)` carries the blue line on into the bay, along `into` (one list for the station) and `lane` (one for each bay), in metres of the station.
- Remera is narrow. The points there were searched on the real map so that a coaster that follows them touches no wall and climbs no kerb; `transit.test.js` drives it. Whoever moves a bay or a house there must run that test. Bays stand at 13 m and 30 m along the platform for this reason.

## Tests
- `transit.test.js`: the rules, the seats and the ways into the bays R1, R2, A2 and A3.
- `transit-app.test.js`: one mission in the app: boarding, the way into the bay, everybody off, the report. The road between is skipped.

## Not there yet
- Passengers ride in the coaster only, not in the city bus or the intercity bus.
- Ways into the other bays of Nyabugogo are not driven by a test, because no mission ends there.

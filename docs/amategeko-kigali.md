# Drive in Kigali: what is real and what is not

Area: Kimihurura, KCC, Gishushu and Kisimenti, 3.0 x 1.8 km. Origin longitude 30.1, latitude -1.9548. Metres, x east, y south.

| Part | Source | Label |
|---|---|---|
| Road lines, street names, junctions, roundabouts | Overture Maps 2026-12-16.0 (OpenStreetMap contributors, ODbL) | From the open map, not surveyed by us |
| Outline of buildings | Overture Maps (ODbL) | From the open map |
| Hills | Copernicus DEM GLO-30, smoothed so that junctions are level | Approximation (30 m grid) |
| Road widths, lane lines, kerbs, footpaths, medians | From the road class and photographs of Kigali | Estimate |
| Speed limit shown on a street | The open map, only where it gives one | From the open map: the sign in the real street decides |
| Zebra crossings, signs, lamps, trees, borders, walls, gates | Placed by rule in the manner of the photographs | Invented for training |
| Height, colour and windows of houses | Chosen by rule where the map says nothing | Invented for training |
| Kigali Convention Centre, Radisson, Kigali Heights, Parliament, Simba | Place from the map; simple shapes, no logos | Approximation |
| Direction round a roundabout | Counter-clockwise where the map lacks it | Follows the rule of the road |

Roads that leave the area end at a barrier. There is no other traffic, no person and no officer yet, and nothing is marked. A one-way street entered the wrong way, a speed over the limit and a hard hit are pointed out, never fined.

## Making it again
`tools/amategeko/world/fetch.py <folder> 30.07 -1.98 30.13 -1.93` reads the open data; `build.py <folder> amategeko/assets/world` writes `kigali.json` and `kigali.bin`; `tools/amategeko/models/world_plants.py` (Blender) draws `plants.webp`. Then `stamp.py`. The world files are fetched when the drive is first opened, then kept on the device.

## Not tested yet
Speed on a real phone. The checks ran in a browser without a graphics card.

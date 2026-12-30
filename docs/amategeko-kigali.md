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
| Kigali Convention Centre, Radisson, KCC roundabout garden, KBC, Kigali Heights, Parliament | Outline and place from the map; own models, no logos (see Landmarks) | Approximation |
| Simba | Place from the map; simple shape, no logo | Approximation |
| Direction round a roundabout | Counter-clockwise where the map lacks it | Follows the rule of the road |

Roads that leave the area end at a barrier. There are no people on foot yet, and nothing is marked. A one-way street entered the wrong way, a speed over the limit and a hard hit are pointed out, never fined.


## Simulated traffic officers
Nine junctions of the map have an officer (`POSTS` in `world.js`). That an officer stands there is invented. Three invented people, made by `tools/amategeko/models/world_officers.py a|b|c`: a man and a woman with cap, a man with white helmet and gloves. The clothes follow photographs of traffic police at work. Left out on purpose: crest, rank, service number, name and any real face. The page says that they are simulated and that the Rwanda National Police has not endorsed this.

| Signal | Meaning shown | Source |
|---|---|---|
| One arm straight up | Everybody stops | Presidential Decree 85/01, Art. 5 |
| Arms held out to the sides | Stop for those whose way crosses the arms | Presidential Decree 85/01, Art. 5 |
| One arm out, the other hand beckons | Helps the side that may go; the rule is still the arm held out | Movement added by us |

The roads of a junction go in turn (11 s and 9 s, 3 s for everybody to stop between them: our choice). Waiting is praised, passing a stop is pointed out, never fined. The officer steps aside for a car that comes close.

Not there yet: slowing down, turning signals for one car, checking papers, talking to a driver, radio, checkpoints, Busanza.


## The other traffic
`traffic.js`: cars, minibuses, buses and moto-taxis, 0, 7, 14 or 24 at a time within about 200 m of the learner. How many there are, their kinds and their way are invented. They follow the lanes of the map, slow for bends, keep their distance, give way (smaller road to larger road, entry to roundabout, one at a time where ways cross), obey the officers, and pass a learner who stands still when the other side is free. The moto-taxis have a red or yellow vest and helmet and no company name.

Known limits: they do not change lanes, park, stop for passengers or use the horn; two vehicles touch now and then in a narrow merge (a few pairs in 37 simulated minutes of busy traffic). No people on foot yet.

## Landmarks
Six places have a model of their own: `landmarks.js` (where, how high, what must give way), `ground3d.js` (`marks_`, `marked`), files `assets/world/lm-*`. They are fetched within about 700 m; a simpler form is drawn beyond about 150 m from the edge. Until a model is there, or when it cannot be had, the simple house stands in its place. Collision still uses the outline of the map; the only solid thing added is the fountain.

| Landmark | From the map or a published figure | Approximation, made by us |
|---|---|---|
| Kigali Convention Centre (`kcc`) | Outline of the hall and circle of the dome, ground; dome about 40 m high and a self supporting steel lattice with spiral geometry (published by the engineers Knippers Helbig) | Shell drawn about 54 m wide so that it fits the 63 m circle of the map (the engineers give 45 m for the span of the hall); order and shade of the coloured bands, the hall, its fins, stone and roof |
| Radisson Blu (`radisson`) | Outline, ground | Number of floors, blades and colours after a photograph; court, roof, canopies (place and size) |
| KCC roundabout (`garden`) | Centre and size from the ring road | Six paths, circular path, hedges, beds, fountain after a photograph; the photograph is older than today's garden |
| Kigali Business Centre, map name Kigali Alliance Business Centre (`kbc`) | Outline, ground | Wave roof, columns and galleries after a photograph. That the photograph shows this building is our reading, not confirmed |
| Kigali Heights (`heights`) | Outline, ground, 5 floors | The whole facade: we had no photograph |
| Parliament (`parliament`) | Outline, ground, 5 floors | The whole facade, roof and entrance: we had no photograph |

No photograph is used as a texture. Making them again, with a Python that has bpy, numpy and Pillow, in `tools/amategeko/models`: `python world_landmarks_atlas.py` renders the shared picture sheet `lm-atlas.webp` (window bays as small rooms behind glass, in Cycles), then `python world_landmarks.py kcc|radisson|garden|kbc|heights|parliament` builds one model on the outline in `kigali.bin` and works out its light (sky, sun, one bounce) at every corner by ray casting. After a new map: run them all again and check `x z y own` in `landmarks.js`. Then `stamp.py`.

## Making it again
`tools/amategeko/world/fetch.py <folder> 30.07 -1.98 30.13 -1.93` reads the open data; `build.py <folder> amategeko/assets/world` writes `kigali.json` and `kigali.bin`; `tools/amategeko/models/world_plants.py` (Blender) draws `plants.webp`. Then `stamp.py`. The world files are fetched when the drive is first opened, then kept on the device.

## Not tested yet
Speed on a real phone. The checks ran in a browser without a graphics card.

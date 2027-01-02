# Drive in Kigali: what is real and what is not

Area: one network of roads, 1,962 km, that joins six parts of Kigali with Shyorongi, Musanze, Muhanga, Nyamata, Rwamagana and Kayonza (see One network of roads). Origin longitude 30.1, latitude -1.9548. Metres, x east, y south.

| Part | Source | Label |
|---|---|---|
| Road lines, street names, junctions, roundabouts | Overture Maps 2026-12-16.0 (OpenStreetMap contributors, ODbL) | From the open map, not surveyed by us |
| Outline of buildings | Overture Maps (ODbL) | From the open map |
| Hills and the height of every road | Copernicus DEM GLO-30, smoothed along the road so that junctions are level | Approximation (30 m grid) |
| That a bridge is there, and which road is above | Overture Maps (ODbL) | From the open map |
| Height, slopes and walls of a bridge, cuttings and banks | Calculated by us | Estimate |
| Road widths, lane lines, kerbs, footpaths, medians | From the road class and photographs of Kigali | Estimate |
| Speed limit shown on a street | The open map, only where it gives one | From the open map: the sign in the real street decides |
| Zebra crossings, signs, lamps, trees, borders, walls, gates | Placed by rule in the manner of the photographs | Invented for training |
| Height, colour and windows of houses | Chosen by rule where the map says nothing (see Ordinary buildings) | Invented for training |
| Kigali Convention Centre, Radisson, KCC roundabout garden, KBC, Kigali Heights, Parliament | Outline and place from the map; own models, no logos (see Landmarks) | Approximation |
| Simba | Place from the map; simple shape, no logo | Approximation |
| Direction round a roundabout | Counter-clockwise where the map lacks it | Follows the rule of the road |

Small roads that leave the mapped strip end at a barrier; no road between two places has one. Nothing is marked. A one-way street entered the wrong way, a speed over the limit and a hard hit are pointed out, never fined.


## Simulated traffic officers
Twelve junctions of the map have an officer (`POSTS` in `world.js`). That an officer stands there is invented. Three invented people, made by `tools/amategeko/models/world_officers.py a|b|c`: a man and a woman with cap, a man with white helmet and gloves. The clothes follow photographs of traffic police at work. Left out on purpose: crest, rank, service number, name and any real face. The page says that they are simulated and that the Rwanda National Police has not endorsed this.

| Signal | Meaning shown | Source |
|---|---|---|
| One arm straight up | Everybody stops | Presidential Decree 85/01, Art. 5 |
| Arms held out to the sides | Stop for those whose way crosses the arms | Presidential Decree 85/01, Art. 5 |
| One arm out, the other hand beckons | Helps the side that may go; the rule is still the arm held out | Movement added by us |

`order.js` decides. The officer looks who is really there: vehicles within 58 m on the roads of the junction. Nobody there: no order, the officer rests, looks round and walks a few steps, and the ordinary rules hold. One vehicle: the officer turns to it and lets it go. Two that want the same place: one is stopped, the other goes, then they change; nobody is stopped who can no longer stop. Waiting is praised, passing a stop is pointed out, never fined. The officer steps aside for a car that comes close.

At the busy junctions (`two` in `POSTS`) and at the lights a second officer stands on the footpath, hands behind the back, watches and gives no order. On an empty road the two change places now and then.

Whistle (`examiner.js`, made by calculation, no recording): one long blow to stop, two short ones to go. This code is our choice, not a rule we found.

Stopping a driver and talking at the window: see Police checks. Not there yet: checking papers, checkpoints.

## Police checks (`patrol.js`, `enforce.js`, `enforce-view.js`)
Everything in this part is training. Points of this app, never money; no real officer, crest, number or name; number plates from series that are not issued.

- **What is seen** (`enforce.js`, words and articles in `data/enforce.json`): speed over a limit that is really on the map or a sign, red light, one-way road the wrong way, overtaking without room or at a crossing or junction, not giving way, not stopping for people or for an officer, bad parking (crossing, junction, footpath, middle of the road, left side, traffic held up), driving too close, and driving away from a stop. Each is linked to what the learner did and is written once, until the learner has stopped doing it. Parking counts only for a vehicle that stands still with its hand brake on or for a longer time; a queue or a red light does not count.
- **What is not seen**, because the map has no data for it: stop signs, bus lanes, unbroken lines, private entrances.
- **Who comes.** A patrol motorcycle or patrol car is an ordinary vehicle of the other traffic. It comes into the picture from beyond what the learner can see, follows the lanes, lights and priorities, and may be too far away to come. An officer on foot is the one who already stands there. Nobody appears in front of the learner, and nobody stops a driver on a bridge. Chance, waiting time and distance depend on the setting *Police checks* (none, few, normal, many: `LEVELS`).
- **The stop**: lamps and a short signal, the learner stops on the right, the officer parks behind, gets off or out, walks to the window, talks, writes, walks back. Results: warning, move the vehicle, training points.
- **Cameras**: the eight columns, the tripods, red light cameras at some lights and one-way cameras. They do not need an officer. Their places are invented. The flash is one strong white pulse that is over in 0.3 s, and one weaker pulse half a second later; never more. Less motion asked for: no flash, only a steady lamp and the notice.
- **Where**: free drives only. Guided missions keep their own officers, and no police comes in an examination.
- **Encounter history**: kept with the progress of the learner (`sess().police`, last 60), on the Kigali page and in the profile. With two devices the newer copy counts, as for the visited places.

Models again: `tools/amategeko/models/vehicles_police.py`. Tests: `tests/amategeko/enforce.test.js`, `enforce-app.test.js`.

## Traffic lights
Five junctions (`PLACES` in `order.js`), models in `signals3d.js`. The learner is told about passing at red, never fined; the other vehicles obey.

| Junction | How we know of the lights | Label |
|---|---|---|
| Kimihurura, "Ku Kabindi" | On the open map (OpenStreetMap) and in The New Times, 30 August 2011 | Confirmed place; posts and layout estimated |
| Gishushu | The New Times, 30 August 2011 | Named in a newspaper; may have changed |
| Giporoso, Remera | A letter in The New Times, and a 2014 report on lights in Remera | Named in a newspaper; may have changed |
| Remera, KG 11 and KG 17 | None | Invented for training |
| Kacyiru, KG 9 and KG 13 | None | Invented for training |

Seconds (20 and 14 green, 3 amber, 2 all red), the counters, the posts and the white lines are ours.

## Finding the way (`route.js`)
A start and a destination are chosen on the map; the shortest way by the rules (one-way roads respected) is shown on the small map and the screen of the vehicle, with turns told in words. Weather, light and traffic can be left to chance.

## The other traffic
`traffic.js`: cars, off-road cars, pickups, people carriers, small lorries, minibuses, buses, moto-taxis and a few bicycles, 0, 7, 14 or 24 at a time within about 200 m of the learner. How many there are, their kinds and their way are invented. They follow the lanes of the map, slow for bends, keep their distance, give way (smaller road to larger road, entry to roundabout, one at a time where ways cross), obey the officers, and pass a learner who stands still when the other side is free. The moto-taxis have a coloured vest and helmet, half of them a passenger with a helmet, and no company name. About one motorcycle in seven carries a delivery box instead (dark jacket, no vest), and about half of the small lorries have a closed body (`pas` in fleet.js: `'case'`, `'box'`). How many there are in Kigali is not known to us.

`fleet.js` says which kinds there are, how often, their size, colour and file, and which form is drawn at which distance (`form`: lod0 near, lod1, lod2 far). Files `assets/models/traffic-*.glb` with one shade picture `traffic-ao.webp`, together about 1.8 MB. Own shapes without a maker's name; the mix is invented. The driver's side, sizes and lamps are approximate. While a file is missing the older simple form is drawn. Again, in `tools/amategeko/models` with `CARS_WORK=<folder>`: `python vehicles_traffic.py KIND` for suv, wagon, pickup, carrier, hatch, lorry (bakes), `python vehicles_traffic.py atlas`, then `python vehicles_far.py KIND` for the same six and for car, coaster, bus, moto; then `stamp.py`.

Bicycles (`traffic-bike.glb`, `tools/amategeko/models/vehicles_bike.py`, type `bike`): one, two or three at a time, depending on how much traffic there is. They ride at the right edge at about 17 km/h, slower uphill, give way and stop like the others and carry no number plate. The rider's legs are worked out from the crank (`Fleet.legs`), rest when it slows down, and one foot comes down when it stands. Cars wait behind a bicycle, or pass it with room when the road is straight, nobody comes and no junction is near. How many ride in Kigali, and where, is not known to us.

Habits (invented, only the places of the bus stops come from the map): buses and coasters pull in at most of the bus stops of the map that lie on their way, for 8 to 15 seconds; now and then a moto-taxi or a car lets somebody off at the side; both show the indicator and look back before they drive on. On a road with two lanes one way they change lanes to get past a slower or standing vehicle, never when somebody is beside them or comes up fast. A driver who is held up by a learner standing still sounds the horn after about 4 seconds, at most three times, and not near a junction or a crossing. Checks: `traffic.test.js`.

Known limits: they do not park at the kerb and leave; two vehicles still touch for a moment now and then when one gets past (about 2 seconds in 40 simulated minutes of busy traffic). Before this change a learner who stood just after the KCC roundabout could make a jam of several minutes; in the test runs since, nobody waited longer than 45 seconds.

## Landmarks
Eight places have a model of their own: `landmarks.js` (where, how high, what must give way), `ground3d.js` (`marks_`, `marked`), files `assets/world/lm-*`. They are fetched within about 700 m; a simpler form is drawn beyond about 150 m from the edge. Until a model is there, or when it cannot be had, the simple house stands in its place. Collision still uses the outline of the map; the only solid thing added is the fountain.

| Landmark | From the map or a published figure | Approximation, made by us |
|---|---|---|
| Kigali Convention Centre (`kcc`) | Outline of the hall and circle of the dome, ground; dome about 40 m high and a self supporting steel lattice with spiral geometry (published by the engineers Knippers Helbig) | Shell drawn about 60 m wide and with its top 46 m over the base of the model, after the figures of the contractor (see third round); number of turns, shade and night colours after a photograph; the hall, its stone, glass, roof, porch and forecourt |
| Radisson Blu (`radisson`) | Outline, ground | Number of floors, blades and colours after a photograph; court, roof, canopies (place and size) |
| KCC roundabout (`garden`) | Centre and size from the ring road; that the fountain of the mother and child stands in its middle (KIG-KCC-VEG-001 shows the dome behind it and the hotel to the right, which fits only this place) | Rebuilt 2027-01-02 after KIG-KCC-LMK-004 and KIG-KCC-VEG-001: raised terrace with a yellow wall and blue edge, steps, ball lamps, basin, saucer, bowl, two figures. The figures are plain forms of our own, not a copy of the sculpture; steps at all six paths and every size are estimates |
| Kigali Business Centre, map name Kigali Alliance Business Centre (`kbc`) | Outline, ground | Wave roof, columns and galleries after a photograph. That the photograph shows this building is our reading, not confirmed. 2027-01-02: the office tower behind the gallery (KIG-KCC-COM-001, -002, KIG-KCC-LMK-003), the low white house at the corner and the yellow shrubs; eight floors counted, metres estimated, no letters of the firm |
| Kigali Heights (`heights`) | Outline, ground; two parts, the higher one on the boulevard | Rebuilt 2027-01-01 after photographs from four sides (see the sources below): blue glass with slate and yellow panes, curved wing, stone blades, pale stone base with square openings, rows of windows behind. Heights, size of the panes and depth of the parts are estimates; no names or signs of firms. 2027-01-02: stone in panels with joints, calmer glass that mirrors the sky, and the terrace with wide steps, sloping beds, palms and lamps (KIG-KCC-COM-003, -004) |
| House opposite the Parliament (`igorofa`), older office at Gishushu (in `gishushu`) | Outline, ground | `world_landmarks5.py`, after the photographs in `amategeko-references.md`. Heights, depths, sides that no photograph shows and the forecourt are estimates |
| Parliament (`parliament`) | Outline, ground | Rebuilt 2027-01-01 after photographs from the south, the south-west, the drive, the yard and the air (see the sources below): long block of six floors in two parts, peaked grey edges, changing balconies, brown strips, three stepped halls with green roofs, low wing, drive, zigzag fence, open lawn. How the outline is divided, heights and bays are estimates. The marks of 1994 and the memorial on the roof exist, but are not shown |

No photograph is used as a texture. Making them again, with a Python that has bpy, numpy and Pillow, in `tools/amategeko/models`: `python world_landmarks_atlas.py` renders the shared picture sheet `lm-atlas.webp` (window bays as small rooms behind glass, in Cycles), then `python world_landmarks.py kcc|radisson|garden|kbc|heights|parliament` builds one model on the outline in `kigali2.bin` and works out its light (sky, sun, one bounce) at every corner by ray casting. After a new map: run them all again and check `x z y own` in `landmarks.js`. Then `stamp.py`.

## Landmarks, second round
Rebuilt after photographs sent by the owner (looked at, never used as a picture): the dome of the Convention Centre (one band of air cushions that winds up nearly nine times, dark blue rails, white struts, dark flat roof, pale stone wall on the north side) and the hotel (narrow fins, mostly pale, over all floors).

| New | From the map or a published source | Approximation, made by us |
|---|---|---|
| Amahoro Stadium (`stadium`), BK Arena (`arena`) | see third round | |
| Hill of the city centre (`city`) | Rough height of the ridge (Copernicus GLO-30), about 3 km west of the edge | Every building; the slim glass tower after a photograph, its exact place is not claimed |

`see` in `landmarks.js` says from how far a landmark is fetched and drawn, `near` up to where its fine form is drawn. The hill is drawn by `city_` in `ground3d.js` smaller and nearer in the same proportion, in one draw call.

Night: each corner of a landmark carries a small number in the fourth part of its colour (`glow` in `world_landmarks_lib.py`, `shine` in `ground3d.js`): lit rooms, the colours of the dome, light behind the holes of a facade. It is used only when `S.wx.dark` is set, so a day costs nothing. The driving world itself has no night yet; whoever adds one only has to set `S.wx`.

`Landmarks.PLACES` and `Landmarks.near(x, y)` are the data for finding places: names, one sentence each in three languages, point and reach. Sources stand in the comment above the list. The Kinyarwanda sentences should be read by a native speaker.

Making them again: as above, with `city` as a further name; `stadium`, `arena` and `parliament` see below. `python world_landmarks_atlas.py draw` draws the flat squares anew and keeps the window bays as they are.

## Landmarks, third round: stadium, arena, Parliament
Made by `world_landmarks2.py` (called through `python world_landmarks.py stadium|arena|parliament`) with a picture sheet of their own, `lm-atlas2.webp` (`python world_landmarks_atlas2.py`, `draw` keeps the rendered rooms). The map reaches to x 2500 since it was made longer, so **the stadium and the arena stand inside the area that can be driven, and roads of the map run round both**. What is built is therefore measured against roads and houses of the map (`Site`): nothing lies or stands on a road, and a test in `landmarks.test.js` checks it.

| Landmark | From the map | After the owner's photographs (looked at, never used as a picture) | Guess |
|---|---|---|---|
| Amahoro Stadium | Place, outline 187 x 250 m, ring road, smaller hall beside it, ground | Bronze woven shell, dark gap, folded pale roof with a rounded lip, pillars and dark hall below, name on the wall, paved ground, car parks, smaller hall in the same dress, training ground with track and floodlights, ball courts | Every height (shell about 31 m), size of the weave, where the entrances, steps and stand are, place of the name, size of the training ground |
| BK Arena | Place, outline 138 x 112 m, ring road, ground | Crown of bronze slats with rings and zigzags, tall glass, terrace on round pillars, golden walls, pale slabs, beds, white letters (only the word ARENA: no sponsor) | Every height, that the entrance looks towards the stadium, the order of the rings |
| Parliament | Place, stepped outline, drive, ground | none of the owner's; pictures looked at 2027-01-01, none is in the app: Wikimedia Commons, category Rwandan Parliament Grounds ("An aerial view of new look of Rwanda Parliament Building" 16 May 2019 by Emmanuel Kwizera; "Ingoro Ya CND", "Inkotanyi muri CND", "Inteko ishinga amategeko y'u Rwanda", "CND ba yisasaho", "RwandaParliament", "Umusozi wa Jali"), KT Press 30 June 2019 (https://www.ktpress.rw/2019/06/kwibohora25-does-the-new-look-of-parliament-building-symbolize-rwandas-stand-today/) | White since 2019 (older pictures show it ochre: not used for colour). Heights, number of bays, halls behind the front row, lamps |

`wall` in `landmarks.js`: lines that stop a vehicle (edges of terraces, fences). `gone`: small houses of the map that give way to the model; they are neither drawn nor solid.

## Landmarks, third round: round the KCC roundabout
Convention Centre, hotel, garden, KBC and Kigali Heights were rebuilt after the owner's test ("recognizable at the first sight"). What is known and from where:

- Dome: more than 60 m across, 46 m high, clear skin, light in colours and lines of lamps by night; facade of the hotel "inspired by rush mats": the contractor Summa, https://summa.com.tr/en/projects/kigali-convention-center-and-hotel.htm. Steel and ETFE lattice with spiral geometry: Knippers Helbig, https://www.knippershelbig.com/en/projects/kongresszentrum/ (they give about 40 m for the height of the steel dome alone). We put the 46 m from the base of the model to the top of the shell; what the contractor measured from is not said.
- Kigali Heights: one block of nine floors on the boulevard and one of six towards the roundabout, https://constructionreviewonline.com/2016/12/us40m-kigali-heights-in-rwanda-officially-opened ; nine floors, shops below, offices above, https://ktpress.rw/?p=34040 . Look of the building: previews of photographs at Alamy (search "Kigali Heights", views from the roundabout garden, the steps, the avenue and the yard) and The New Times 2016, looked at 2027-01-01, not copied. We draw two floors of stone with eight of glass above on the boulevard and four on the wing: counted on the pictures, may be wrong by one.
- All else (rooms, words on the wall, porch, flag poles, beds, lamps, palms) is an approximation after the photographs of the owner, which were only looked at.

What is new in the making: a third sheet `lm-atlas3.webp` (2048 x 1024, `world_landmarks_atlas3.py`) with four furnished rooms behind glass, pale stone, white sheets, clay bars, slabs, the skin of the dome, fins of the hotel and eight common words for boards (IKAWA, ISOKO, BOOKS ...). A model that uses both sheets is two draw calls more. `THRU` in `world_landmarks_lib.py` is the light that comes through the skin of the dome. The first sheet is unchanged.

In `landmarks.js`: `clear` keeps the view of the dome open from the roundabout and from both ways of the avenue, `bare` takes away invented poles and cables, `trees` may name a plant of `flora.js` or a street lamp, `lines` gives the hedges and lilies of the garden, which are drawn like those of the streets. The flags have one plain colour each: no country, no company.

Again: `python world_landmarks_atlas3.py` (`draw` keeps the rooms), then `python world_landmarks.py kcc` and so on.

## Ordinary buildings
`houses.js` draws every building that is not a landmark; the pieces of wall come from `assets/world/facades.webp`, modelled and rendered in Blender.

| Part | Source | Label |
|---|---|---|
| Place and outline of a building | Overture Maps (ODbL) | From the open map |
| Number of floors | The map where it gives one; else a rule by size and road. Along main roads some low, large buildings get one or two floors more | Mostly invented |
| Kind (house, shops, flats, offices, shed, building site), windows, doors, balconies, roofs, colours | Chosen by rule from the style of the file, size, floors and nearness to a road, in the manner of photographs of Kigali. The same place always gets the same building | Invented |
| Sign boards | IDUKA, RESITORA, FARUMASI, KOGOSHA, GARAGE, UBUBIKO or no word. No names of real businesses | Invented |
| Rain runs, red earth at the foot of walls, rust, bare plaster, goods before shops, painted signs, pipes, gutters | By rule; not the state of any real building | Invented |
| Paved places before shops, water tanks, aerials, dishes, air conditioners, water heaters | By rule | Invented |

A real building therefore stands where it should but does not look like itself. What sticks out of a wall (balcony, awning, steps, posts) cannot be hit; the outline for collisions is still that of the map. Balconies are at most 1 m deep and awnings 1.25 m, only on the side of the nearest road, and only where the ground before them is free.

The cells of the picture are 3.2 x 3.1 m (one bay, one storey), 240 pixels with 8 pixels of the neighbouring bay all round. `KIT` in `houses.js` says which cell is used where; its numbers are the order of `KIT` in the script. `facades-mask.webp`: red takes the wall colour, green is glass (reflection, and light at night), blue is paint of doors and shutters. While the pictures are missing the walls show the simpler computed windows.

Buildings from 24 m are drawn in parts with their own colour, windows and roof height; the outline for collisions does not change. Dirt has two sources: `weather()` in the script paints runs below sills and edges into the picture, and the shader in `ground3d.js` adds unevenness, splash at the foot and shade under the eaves. The corner alpha of a wall piece says how near foot and eaves are; on materials 25, 27 and 28 (stone, brick, plaster) it carries the height of the wall. Cells 26 (pipe and meter) and 49 (plaster off) are for blind walls only, 50 is the steel gate that `yards.js` uses on slow devices, where its own sheet is not loaded.

To make the pictures again (about 20 minutes on two processor threads; it can be split):
`python tools/amategeko/models/world_facades.py render 0 28`, `... render 28 56`, `... sheet`, then `stamp.py`. Needs Python with bpy 4.5, numpy, Pillow; photographs were looked at, none is used in a picture.

## Making it again
In `tools/amategeko/world`, with Python (numpy, scipy, shapely, pyarrow, rasterio, networkx) and Node. About half an hour; the pieces of step 3 can run side by side.
1. `python fetch.py <src> <west> <south> <east> <north>` reads the open data: Overture Maps 2026-12-16.0 and Copernicus GLO-30.
2. `python network.py <src> <net.pkl>` joins the roads, finds the ways between the places, and works out widths, curves and heights for the whole network at once.
3. Copy `parts/*` into an empty folder `<pieces>`, then for every name that network.py prints: `python build.py <src> <net.pkl> <pieces> <name>`. `parts/` holds the twelve places as they were first made; they keep their houses and plants.
4. `python join.py <net.pkl> <pieces> ../../../amategeko/assets/world` writes `net.json`, `land.bin` and `t/*.bin`.
5. `node finish.js` adds bridges (`bridges.js`), islands, rails and cameras, and takes away barriers on roads that go on. Then `python ../stamp.py`.

The pictures of plants: see Plants, ground and road surface.

## Not tested yet
Speed on a real phone. The checks ran in a browser without a graphics card.

## People on foot

`walkers.js` moves them; the figures are ten looks (young, office, elder, street cleaner, kitenge, blouse, headscarf, umbrella, schoolboy, schoolgirl), drawn by `figures3d.js` from `assets/world/walkers.bin` and `walkers.webp` (`world_walkers.py`, about 890 KB); without them the older ones of `people.glb` (`world_people.py`) are used. The faces and clothes are invented. They walk along the footpaths and cross only at the 27 zebra crossings that the open map has here. They look ahead: they wait for a vehicle that moves, go round one that stands, and turn back where there is no room; never through it. How many there are and where they go is invented. Traffic stops for people who cross or wait. The learner is told when somebody is at the crossing, when they waited well, and when they drove on; nothing is marked and no fine is shown. Nobody is ever run over: the vehicle is stopped and the person steps back.

## Beside the road
`Yards.sellers`: who sells at the stalls and under the small umbrellas (some sit on the chair of the model), and who buys at less than half of the stalls; the shares are our choice. Sitting is `hum.sit` and `hum.sk` in `figures3d.js`: the place of the person stays the place of the feet.

`Lots.lanes(i)`: the two lanes beside the pumps of a petrol station, with the free width and whether a car or a bus of 9.6 m gets in and out forwards (tried out by `tools/amategeko/world/lots_lanes.js`; run it with `write` after a change to the map or the yards). The search is careful: it may say no where a skilled driver could manage.

`yards.js`: gates, boundary walls, driveways, poles with cables, drains, parked cars, stalls with somebody who sells there (`sellers`; no stall stands behind a wall), benches, bus shelters, guard rails and boards with words. **All of it is invented by rule**, in the manner of Kigali; only roads, outlines and hills come from the map. The names on the boards are made up; should a real shop have such a name, it is chance. The same place always gets the same things, and nothing stands on a road (`tests/amategeko/street.test.js` checks the whole map). Models `assets/world/street.bin` (`world_street.py`, then `world_parked.py` for the parked cars), pieces of wall `yards.webp` (`world_yards.py`), boards drawn as text. Without the files poles are plain and walls bare. On slow devices the walls are simpler (plaster, brick, stone and one steel gate) but stand in the same places.

### Car parks and petrol stations (`lots.js`, 2027-01-02)

| Part | Source | Label |
|---|---|---|
| Where a car park is, and its outline (136) | Overture Maps 2026-12-16.0, class `parking` (OpenStreetMap contributors, ODbL) | From the open map |
| Where a petrol station is (6) | Overture places (CDLA-Permissive 2.0) with a confidence of 0.5 or more; moved by at most 25 m to where the canopy has room | From the open map; the list is not complete |
| Surface (asphalt or paving bricks), bays of 2.5 x 5 m, parked cars, low edge of concrete | By rule | Invented |
| Canopy, pumps, forecourt and its lamps | One form for all, no name or mark of a company | Invented |

Left out: car parks without ground in the app, steeper than 13 %, smaller than 120 m2, mostly road, or on the ground of a landmark with its own model. To make the tables again: `lots.py raw.json`, then `node lots_fit.js raw.json` (both in `tools/amategeko/world`), then `stamp.py`. Tests: `tests/amategeko/lots.test.js`.

### Lines, arrows, guard rails and rain channels (`roadside.js`, 2027-01-01)

| Part | Source | Label |
|---|---|---|
| Yellow dashed middle line on KN 5 Road, guard rail of steel on concrete posts between the road and the paved footpath | Two photographs of KN 5 Road on Wikimedia Commons ("A bridge 2.jpg", "A bridge home.jpg") | Seen on a photograph; not surveyed along the whole road |
| Yellow middle line on the other avenues for both directions | In the manner of KN 5 Road | Invented |
| White middle line on KN 3 Road, Kacyiru and the smaller roads | Photographs of 2013, 2014 and 2021 on Wikimedia Commons | Seen on photographs |
| Where a guard rail stands: outer side of a bend (radius under 240 m) or above a drop of more than 1.5 m, never before a zebra, a bus stop or a junction | Real bends and slopes of the map, rule of ours | Invented |
| Arrows in the lanes | Exactly the ways the map leaves open at that junction. Where a divided road also has a way to the left nothing is painted, because nobody has seen which lane may turn | Invented, but true to the map |
| Open concrete channel behind the footpath on one side of smaller avenues, lids before gates | In the manner of photographs of Kigali | Invented |

The surface of the roads is cut along the squares of the height grid (4 m; 8 m on slow devices) when a tile is drawn (`fit` in `world3d.js`). Before that it lay up to 30 cm over the hollows and hid its own lines between Gishushu and Remera. `tests/amategeko/roadside.test.js` checks all of this.

## Number plates

`models/plates-own.webp` (`world_plates.py`). Layout as published for Rwanda: black on white in front, black on yellow behind, R and two letters, three digits, one letter, 520 x 110 mm. Every vehicle in traffic has a number of its own: the sheet has ten rows and `ground3d.js` takes each sign from the row it needs. Only the series RAV to RAZ and, for motorcycles, RV to RZ are used. They are ahead of the issued ones (the list of the revenue authority of May 2026 reaches RAI and RJ), so no plate is that of a real vehicle. Parked cars, which are simple shapes, have blank plates. The two-line plate of motorcycles is an approximation.

## Plants, ground and road surface

`flora.js` chooses and draws every plant of the driving world. `kigali2.bin` only gives places; the kind follows from the place, always the same for the same place, so collisions do not change.

| Part | Source | Label |
|---|---|---|
| Where a tree, palm or shrub stands | Rule of `build.py` | Invented |
| Which kind: palms, day lilies, cypress and clipped shrubs in middle strips; jacaranda, grevillea, ficus, acacia beside streets; mango, banana, bougainvillea in gardens; eucalyptus and grevillea in open land; Norfolk pine rare | `MIX`, `STREET`, `ROW` in `flora.js`, in the manner of photographs of Kigali. Botany is approximate | Invented |
| Worn wheel ways, repaired places, cracks, oil, bare earth beside paths | By rule | Invented |

A tree farther than about 46 m (24 m on slow devices) is a standing picture that turns to the eye. Nearer it is a mesh of leaf twigs (`flora2.bin`), made from the same model and turned with its pictured side to the driver when it comes near, so that the change is hardly seen. All near trees and tufts of grass share one buffer and one draw call. They move a little in the wind, not with reduced motion or on slow devices. In the mirrors all trees are pictures. If `flora2.webp` cannot be had, `trees.webp` (training ground, lessons) serves instead.

To make them again, with a Python that has bpy 4.5, numpy, Pillow, in `tools/amategeko/models`, `WORLD_TMP` = a scratch folder: `python world_flora_leaves.py` (twigs with real leaves, palm leaves, borders; Cycles, about 8 minutes on one thread), `python world_flora.py trees` (trunk, limbs, twigs; pictures, shade and crowns from above; names of trees may follow), `python world_flora.py sheet` (writes `flora2.webp`, `flora2.bin` and the table in `flora.js`), `python world_flora.py old` (`trees.webp`), `python world_ground.py grass soil asphalt`. `FLORA_BLEND=<folder>` also saves each tree as a .blend file. Then `stamp.py`. No photograph is used in a picture.

Street corners (`tools/amategeko/world/corners.py`): the roads, their places and their widths are the same as before. Kerbs now go round the corner in a curve, footpaths follow them, islands have rounded ends, and the kerb is lowered at the marked crossings. The radius of each corner is our estimate from the kind of road, not a measurement.

## Speed cameras

`cameras.js` (places, measuring, words), drawn in `ground3d.js` (`eyes_`, `flash_`), models `assets/world/cameras.glb` with one picture sheet `cameras.webp`, stills `cam-*.webp` for the page. Start place `cam`.

- Models: the fixed round column known as Sophia with its concrete base, four posts and crossed tubes; the camera on a tripod with its case; the hand radar held by a simulated officer; the limit sign with the board SPEED CAMERA AHEAD. Own models after photographs that were only looked at. All measures are estimates. No maker's name, no crest.
- **The places are invented.** A rule picks eight columns, two tripods and one officer on straight stretches of main roads without a junction between sign and camera, each sign 60 to 120 m before its camera. They are not the places of real cameras. `SEEDS` holds the roads the rule found, only to save time; if the map changes, the rule looks at every road again (a test compares the two).
- **The limit** is always the one on the sign before the camera: the limit of the map where the map has one, and 60 only on streets for which the map gives none anywhere. 60 there is an assumption from local knowledge, not a source.
- **The measurement** is the speed of the vehicle engine when the nose of the vehicle crosses the line (13 m before a camera, 32 m before the officer). No tolerance is assumed, no fine and no amount is named, and the words say that it is practice. Stopping distance: 1.5 s to react and 5.4 m/s2, our own sum, as in the simulations of this app.
- Each pass is kept in the progress of the learner under `<category>_free-cam` as within or over the limit. The flash is described under Police checks.
- The other traffic keeps to the limit on a road with a camera.

Again: `WORLD_TMP=<folder> python tools/amategeko/models/world_cameras.py` writes model and sheet, with `cards` also the stills (Cycles, about two minutes each). Then `stamp.py`. Tests: `tests/amategeko/cameras.test.js` and one in `world-app.test.js`.

## Vehicles to choose, and what is inside them (`cabin.js`)
Category B and B AUTO have four vehicles: the saloon, a 4x4 jeep, a small city car and a double-cab pickup. The jeep, the small car and the pickup are our own designs (`tools/amategeko/models/vehicles_{jeep,hatch,pickup}.py`, `cockpit_{jeep,hatch,pickup}.py`): no make, no badge. Size, weight, engine and gears are typical values we chose for the kind of vehicle, not the data of one real model. All of them are driven by the same engine (`vehicle.js`).
- The jeep can also be used on the Busanza ground, so in the hill start (démarrage). The booklet does not say which vehicle is used; the jeep there is the owner's wish. A pilot drives the whole examination in it without a mistake (`cabin.test.js`). The pickup is left out of the ground: it is longer than the parking bays allow for.
- The jeep has its own interior with 14 switches that work: lights, wipers, fog lamps, fan, temperature, air conditioning, air to the windscreen, door locks, two windows, two sun visors, glove box, low range (4L). They answer in the picture and in a list for small screens. Electric ones need the engine; low range needs a standstill and neutral or the clutch. Fan, wipers and open windows are heard. Air conditioning, temperature and door locks only show on the middle screen: they change nothing else in the drive.
- The small car and the pickup have their own interiors too, with the same switches (the small car has no low range).

## Weather and light (`air.js`)
Morning, day, clouds, light rain, heavy rain, fog, evening and night. In light rain there are fewer and shorter drops, one sees further and the glass fills more slowly; the road is as wet as in heavy rain. The sun stands in the same place in the morning as by day; only its colour, the haze and the sky change. Without sun (clouds, rain, fog) the shadows of trees and lamps are faint. At night the road is lit by the learner's own headlamps and by street lamps where the map has them. Drops lie and run on the windscreen and the side windows themselves (`RAIN` in ground3d.js), so the frame and the dashboard hide them; each sweep of the wipers clears what it passes over and new drops gather behind it. At speed the wind pushes them up. Rain does **not** change the grip of the tyres yet. Other drivers do not slow down for weather.

## One network of roads (`atlas.js`, `regions.js`, 2027-01-02)

All places lie on one map. A drive goes from any place to any other in both directions, without a change of map, a gate or a jump. The roads of the whole network are read once (`net.json`, 1.7 MB); the near ground comes in 231 blocks while one drives, those ahead first, and those far behind are let go. If a block ahead is missing because there is no connection, the vehicle waits before it and the app says so.

| Way | Length in the app |
|---|---|
| Giporoso to Nyamirambo | 10.5 km |
| Nyamirambo to Shyorongi | 23.7 km |
| Giporoso to Shyorongi | 29.2 km |
| Shyorongi to Musanze | 72.0 km |
| Giporoso to Rwamagana | 44.7 km |
| Rwamagana to Kayonza | 17.3 km |
| Giporoso to Muhanga | 57.6 km |
| Giporoso to Nyamata | 28.7 km |

Real, from the map: the line of every road, names, junctions, roundabouts, one-way, surface, bridges. Estimated: widths, lanes, kerbs, lines, slopes of cuttings, and everything beside the road (made by the same rules as in the first part; it is **not** what stands there). Between the towns only a strip along the main road is mapped.

Known limits:
- Heights come from a 30 m grid, so short pieces can be steeper or flatter than the real road (the steepest on a way between towns is 14 in 100). On the mountain road north of Shyorongi the grid is wrong near -36704, -36853 by about 40 m (a narrow valley), so the height there is approximate.
- A roundabout that the grid made lean more than 3.5 in 100 was made even by us (13 of them); its island lies in the same surface.
- Two bridges have a deck of their own: KN 5 Road over KN 7 Road, and KK 15 Road over its roundabout. Their clearance (4.9 m) is our assumption.
- One crossing that the map shows on two levels is built on one level (roads 9479 and 9470 of `net.json`).
- Giticyinyoni is a junction of three roads with two small islands in the map data, not a roundabout.
- The islands of the City Hall roundabout (5.2 m) and of Muhanga (4 m) are missing in the map data; their size is our estimate.

`tests/amategeko/network.test.js` checks that every place can be reached, that no road ends just beside another, that heights, curves and bridges are smooth, and drives ten ways.

| Building with its own model | Where (metres on the map of its part) | Label |
|---|---|---|
| Kigali City Tower | city centre, 107 E 551 N | Place and outline from the map. 20 floors are our count from the map and a photograph; approximation |
| Grand Pension Plaza | city centre, 176 E 203 N | Place and outline of its lower floors from the map. Size of the glass block estimated from photographs; the map says 10 floors, the photographs show more |
| M Peace Plaza, two towers | city centre, 113 E 226 N and 105 E 197 N | Place and outline from the map. Floors and the pointed arch estimated from two photographs that do not name the building |
| Kigali International Airport, terminal | Kanombe, 805 W 75 S | Place and outline from the map. Fins and roofs after photographs of 2006 to 2012: it may look different today. The exact place of the V-shaped sign is our choice |

The photographs and their licences are listed in `amategeko-references.md`. Make a model again with `python tools/amategeko/models/world_landmarks.py tower` (or `plaza`, `airport`, and for the roundabout before the City Hall `ingagi`, `cityhall`; `isoko` for the main roundabout of the city centre; `inka` in Kayonza, `umucukuzi` in Muhanga: world_monuments.py).

Fines: the only amounts shown are those of Article 39 of Law 014/2026 (refusing to stop). The fines of ordinary mistakes are left to an Order of the Minister (Article 33), which was not found on 2027-01-01, so the app names none.

Radio Rwanda plays from the address of the Rwanda Broadcasting Agency (`listen.rba.co.rw`). Its sound could not be heard from where the app was built.

## Names of places
Within reach of a landmark (`landmarks.js`) a card gives its name, one checked sentence and how true its picture is, once in a drive.

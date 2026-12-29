# Lyulin Express

[Explore public finances in Lyulin](https://www.theprivilegedcompany.com/share/lyulin/?lang=bg&explore=1) on foot, by car, by metro, on tram 8 or as a bus and trolleybus passenger. The game covers a stylized 3.94 × 3.13 km section of Sofia in a WebGL 2 browser. It needs no sign-in, API key, location permission or installation. The game is in Bulgarian, including links opened with older language parameters. Camera, weather, lighting, graphics and sound settings are stored on this device when available. Viewed locations are tracked only during the current session.

## Follow the money

- On foot, the street card follows the nearest accessible marker. It shows one document or ledger at a time, with its price basis, contractor when available, transfer scope and period. The small counter cycles through other records at that address. Tap the card for primary sources. **Всички записи** opens the site's list. An amount for the whole site does not establish a payment to the contractor shown. The chevron folds the card.

- Select a glowing € marker, select **Досиета** and tap a colored dot on the map or use **F** to inspect the nearest location. **I** or the top left button opens the finance panel. Choose **Обекти** for the full location index. Search by institution, contractor or document. Choose a record to see the amounts, evidence, contracting authority and transfer dates. Pick a bar on the monthly chart to narrow the timeline. Use **Walk here** to visit immediately or **Directions** to navigate there.
- Yellow indicates a published payment match. Orange indicates a record without a verified transfer. Red flags a specific discrepancy between documents, which alone cannot establish misconduct. A site with several records prioritizes red, then yellow, then orange. An unknown payment amount is distinct from zero.
- [The public register](../public-money/README.md) supplies the geographic references, currency conversion, audit notes and reviewed matches. The game loads those same local files and links to the original records. It includes 386 geolocated document rows and 38 institution or site ledgers with 1,538 transfers. Ledgers and project records overlap. Do not add them together. A school’s address can represent a payer, and a payment naming a site may have no confirmed link to a specific contract.
- Of 87 locations, 85 are inside the playable footprint. The others remain accessible through the index. The map uses source coordinates. A beacon appears at a nearby accessible approach to avoid walls, parked vehicles and trees. Neither scenery nor marker placement establishes actual construction or completion.
- The [4D link](https://www.theprivilegedcompany.com/share/public-money/#map?layer=projects) opens the game directly. The separate Projects entry opens the title screen. Shared URLs can include a project or transfer ID such as [this school record](https://www.theprivilegedcompany.com/share/lyulin/?lang=bg&project=eu-c240837).

The [finance panel](https://www.theprivilegedcompany.com/share/lyulin/?stats=overview) also includes locationless payments. The [thematic maps](https://www.theprivilegedcompany.com/share/lyulin/?stats=maps) share the public register’s source data. Road features describe the playable rectangle. Equipment, traffic and the twelve partly kerb-parked cars are fictional. No parking report or plate identifies a driver.

## Play

- A dashed red trace is a passable design outline. See [the parking tender near block 957](https://www.theprivilegedcompany.com/share/lyulin/?project=c-619962) and [the source geometry notes](../public-money/README.md#проектни-контури). No site progress or payment is inferred.

- Walk and drive with **WASD** or the arrow keys. Sprint with **Shift**, jump or brake with **Space**, drag to look around and sound the horn or tram bell with **H**.
- Press **E** or use the on-screen action to drive a parked vehicle, take a stopped or slow car from traffic, greet a dog or board a tram. The driver needs a clear exit. Slow down before getting out.
- At a served stop press **E** or open **M → Градски транспорт**. Choose the line, direction and boarding stop. A playable vehicle arrives on demand. **E** during travel requests the next stop. Use **E** at rest for an immediate exit. Try [trolleybus 7 at Община Люлин](https://www.theprivilegedcompany.com/share/lyulin/?line=TB779&stop=1716). The last playable stop can be short of the advertised destination.
- **M → Строежи** opens a separate map layer. Pick a marker or a list entry to see the sources and visit it. Press **E** on arrival or near a visible outline. [Example permit](https://www.theprivilegedcompany.com/share/lyulin/?permit=68134.4354.636).
- Press **M** or tap the minimap. **Телепорт** moves you on foot to the nearest available spot or a marked location. A vehicle stays behind. **Маршрут** sets a waypoint. **Досиета** opens financial records. You can also switch to tram 8. The tram reverses at the ends. Call the van with **R**. Pause with **Esc** to change the weather, return to the van or reset the city.
- Touch controls use the left pad for walking, separate **←** and **→** buttons for steering a car or van, and the right buttons for acceleration, reversing, braking and jumping. Drag outside the controls to look around.

- Press **V** or tap the camera to switch between two third-person distances on foot, in a car or on the tram. Pause to change sunset to daylight, or choose Automatic, High detail or Performance graphics.
- **Метро** opens [Lyulin station](https://www.theprivilegedcompany.com/share/lyulin/?place=metro-Lyulin). Use **E** or **Влез в подлеза** on foot by an entrance. Walk down the hall and use **E** at a staircase, or choose **Изходи**. **Качи се** opens travel to the other two stations. Use **I** in the station to inspect the separate land-transfer dossier for the extension from Lyulin. It includes internal transfers and does not price this ride or the existing station.
- **Места** on the opening screen or **B** during play opens the walking tour. Search by block number, business name, street or service. The category list includes shops, fuel stations, residential blocks and metro entrances. **Виж на място** starts a third-person visit. Use **Route** during play to navigate there instead. Store interiors are outside the playable area. Copy the address after selecting a place to share the same starting view, for example [block 625](./?lang=en&place=block-625) or [West Mall](./?lang=en&place=w1025184332). The map’s route button keeps the actual door approach even when the shared view starts further back.
- Search the map in English or Bulgarian for a shop, street, metro station or numbered block. Selecting a result follows the selected map action. **Satellite** and **Street View** open Google Maps with the current game position. Street photos can be unavailable or out of date. A new tab sends the game coordinates to Google only if you follow the link.

## Street life and collisions

Walking speed is 1.75 m/s. Parked cars include simulated bays in mapped parking areas. Parking positions and access restrictions in the game have no bearing on real parking rights. Residents and shoppers walk, try to avoid traffic and can fall and recover after impacts. An impact gives no reward.

Vehicles use overlapping rounded footprints and mass, inertia, contact speed and impact angle to estimate momentum transfer, skids and rotation. The game deforms the struck parts of vehicle meshes and adds material-specific sounds and brief camera movement. Rails embedded in the road give an axle jolt. Hard obstacles include buildings, tree trunks, lamp posts, metro railings and roadside barriers. The game uses a simplified planar simulation. The tram stays on its track. Resetting the city restores the vehicles. Reduced motion suppresses camera jolts and impact particles.

## Rendering

Buildings, road markings, trees and props are batched or instanced. Road and pavement surfaces use local [Poly Haven materials](textures/README.md) with color, normal and roughness maps. Buildings and vehicles use generated surface maps and emissive details. A filtered sky environment lights reflective materials. Areas of wet asphalt also sample a second camera mirrored across the road plane.

The main render target uses half-float color where supported. A lower-resolution pass integrates shadowed sunlight along the view ray up to the nearest surface and combines it with an emissive bright pass. The final pass adds bloom, scattering, color grading and highlight compression. Automatic mode adjusts the reflection rate and render resolution, dropping the extra passes on slower devices. Performance uses direct rendering without the mirror or postprocessing. Lighting and traffic phases are simulated. Rain adds depth-tested streaks, wet asphalt, ripples, mist and locally synthesized rain noise. Reduced motion suppresses moving rain.

## Map and credits

[Map geometry](./district.json), [mapped features](./features.json), [shop locations](./shops.json) and [building and business details](./streetscape.json). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), made available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The input was the [BBBike Sofia extract](https://download.bbbike.org/osm/bbbike/Sofia/) dated 2026-12-26 and the repository’s [processed Lyulin geometry](../public-money/data/iso-lyulin.json). Coordinates are local metres, east and south from 42.718° N, 23.254° E. The data includes a small buffer outside the play area.

Street geometry, building footprints, labeled residential blocks, crossings, traffic signals, entrances and the tram corridor come from mapped features. The geometry includes a buffer around the playable bounds. Only some buildings have measured heights or floor counts. The model uses estimates elsewhere. Road widths, heights, signs, building finishes, terrain, traffic and game destinations are illustrative. Routing allows pedestrian shortcuts and ignores traffic regulations. It is for gameplay only.

The playable area covers approximately 12.33 km². The export contains 6,381 building footprints including the outer buffer. There are 24 entrance points around Lyulin, Slivnitsa and Zapaden Park metro stations. Each exit retains its source node, with west/east disambiguation for repeated numbers. The game links the entrances in stylized, compressed walkable halls. Stairs, corridors, trains and travel times are simulated, and do not establish an accessible route in real life. Cracked surfaces, scattered grit and sunken curbs are decorative and are not observations about any particular address. Some fences are mapped, others are generated along roads and tram tracks. Canopies and stairs are illustrative.

The walking tour includes 551 numbered residential blocks, three metro stations and 665 business and service listings. Block views prefer mapped entrances and longer facades with unobstructed approaches. The data includes 1,242 entrance associations across the full extract. 169 building footprints with sufficient mapped coverage have 579 separate rendered sections. Rooflines follow the recorded heights and storey counts where available. Panel construction, glazing, balconies, facade colors and aging use local architectural patterns and remain estimates.

The 28 branch records in [shops.json](./shops.json) link to sources such as [Fantastico](https://www.fantastico.bg/shops), [Lidl](https://www.lidl.bg/s/bg-BG/magazini/sofiya/) and [BILLA](https://www.billa.bg/magazini). The additional 637 entries comprise 442 street fronts, 17 fuel stations, 116 shared entrances, two shopping centre listings and 60 approximate map locations. Each entry links to the relevant map object or directory. The [West Mall list](./tools/west-mall.json) has 79 tenants and floor numbers from its [shop](https://www.westmall.bg/bg/magazini) and [food](https://www.westmall.bg/bg/zavedeniya) directories. BILLA is counted once among the original branches. Multiple listings may refer to a single entrance. This snapshot is incomplete and businesses can move or close.

[Branch-specific models](./retail-halls.js) use original geometry and lettering inspired by [West Mall](https://www.westmall.bg/bg/za-west-mall), [Technopolis](https://www.technopolis.bg/stores) on Tsaritsa Yoanna, [Fantastico on Nehru](https://www.fantastico.bg/shops/f16) and [Lidl on Rayko Daskalov](https://corporate.lidl.bg/medien-cent-r/pressreleases/2024/p-rviyat-magazin-na-lidl-za-2024-g.-otvori-vrati-v-sofiya). Sign positions, glazing and stocked displays are illustrative. Business names identify places and do not imply endorsement.

The [surrounding relief](./relief.json) samples [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. See [terrain attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). This is a reduced angular mesh for the skyline. Playable streets stay level. The sky uses [Kloppenheim 03 by Greg Zaal](https://polyhaven.com/a/kloppenheim_03), CC0, converted from the tonemapped panorama to 3072 × 1536 WebP. The game samples only the sky and applies its own light and atmosphere.

Original procedural scenery, characters, vehicles and synthesized sound effects. The social preview is captured from the game. Rendering uses the repository’s local copy of [Three.js](../wreckshift/vendor/THREE-LICENSE.txt). [Manrope](../../assets/fonts/manrope-OFL.txt) is served locally.

The play equipment at mapped playgrounds is illustrative. Regenerate its candidate locations with `python3 dev/lyulin/tools/parks.py /path/to/Sofia.osm.pbf`. The loader also checks clearance against game objects.

### Streets and public transport

The 26 December 2026 extract includes 1,425 surface tags matched to the road network and 783 street objects, including benches, recycling points, carpet beaters and bollards. Local asphalt wear, paving, shop details and repeated facade modifications are illustrative. The original, unbadged body meshes use the proportions of a [Golf IV](https://auto.ru/catalog/cars/volkswagen/golf/3492981/6329706/specifications/6329706__20399444/), [E46 sedan](https://treffseiten.de/bmw/info/daten_320i_325i_330i_limousine.pdf), [Logan](https://daciast.ams3.cdn.digitaloceanspaces.com/downloads/germany/de-pricelist-dacia-logan-sedan-2006-02.pdf), [Yutong ZK6126HGA](https://yutong.bg/avtobusi/gradski/zk6126hga/) and [Škoda 26Tr](https://admin.skodagroup.com/wp-content/uploads/2021/06/Leaflet_Trolleybus_SKODA-26T_Galati.pdf). Fleet assignments, paint, overhead wires and plates are illustrative. The physical collision shapes are simplified.

The municipality view and game use [the same service file](../public-money/data/services.json). The [Sofia Urban Mobility Center](https://www.sofiatraffic.bg/bg/info-center/danni) [static GTFS export](https://gtfs.sofiatraffic.bg/api/v1/static) for 29 December 2026 matched 138 stop codes within 40 m. Codes 1048 and 6452 were too far apart to match. The independently controlled tram retains its playable alignment. The other playable lines include both directions of А42, А82, А108, А111, А309, А310, ТБ6 and ТБ7. Only contiguous sequences of matched stops inside the game are used. Points are fitted to lanes, so the pavement pole and the stopping vehicle occupy different positions. Service times, traffic, frequencies and stopping durations are simulated.

### Construction records

The layer covers 30 OpenStreetMap works inside the playable boundary and a reviewed selection of 10 building permits from 2026. Data checked 29 December 2026. [Акт 16 Тракер](https://akt16.org/data/) по данни на [НАГ — Столична община](https://nag.sofia.bg/RegisterBuildingPermitsPortal/Index). The public [BGPermit](https://bgpermit.info/) geometry snapshot is from 14 September 2026. Match by district, permit number, date, effective status and parcel ID. Exclude exact parcel or child building IDs in the completion export. Missing matches cannot establish construction status. OSM works and permit records can refer to the same place. Neither layer is evidence of public expenditure.

Red outlines indicate the approximate area associated with a permit. Six overlap the game's road surface and appear only as point references on the map. Orange outlines mark mapped construction. The [KAIS viewer](https://kais.cadastre.bg/bg/Map) is a separate lookup by parcel ID. The outlines carry no cadastral or legal authority.

## Development

Serve the repository root with `python3 -m http.server 5393 --bind 127.0.0.1` and open [the game](http://127.0.0.1:5393/dev/lyulin/).

From the repository root, with current Node.js, Chrome and Playwright available:

```sh
node --test dev/lyulin/*.test.mjs dev/scripts/test-hub.mjs
node dev/lyulin/tools/sync-share.mjs --check
python3 dev/public-money/tools/check.py
python3 dev/public-money/tools/sync_share.py --check
node dev/lyulin/tools/browser.cjs
node dev/lyulin/tools/district.cjs
node dev/lyulin/tools/walk.cjs
```

The current 1200×630 poster in `cover.jpg` is original illustrated artwork created for this project with ChatGPT ImageGen (source image ID `exec-39d7e0cb-350c-4fbf-b0a4-4a7d7c358151`). The chart on the illustrative paper is decorative. `OUT=/tmp/lyulin-scene.jpg node dev/lyulin/tools/cover.cjs` writes a separate gameplay preview. Update the versioned share filename together with the HTML and share checks when changing artwork. Run `node dev/lyulin/tools/sync-share.mjs` after HTML or cover changes and `python3 dev/public-money/tools/sync_share.py` after public register HTML changes.

Set `SITE` to the site origin to run the same browser checks after deployment. Browser tests open the game through the Projects search in English and Bulgarian, then use keyboard and emulated touch inputs.

To regenerate only the district data, install Python osmium and run `python3 dev/lyulin/tools/district.py /path/to/Sofia.osm.pbf`. Use the same dated extract as the processed geometry. Review the track way ID, stop list, mission points and spawn positions before switching snapshots. The PBF is a build input and is never fetched by the player.

Regenerate street and building details with the same snapshot using `python3 dev/lyulin/tools/features.py /path/to/Sofia.osm.pbf`. The script checks the map timestamp and matches geometry before applying metadata. Then run `python3 dev/lyulin/tools/shops.py /path/to/Sofia.osm.pbf`. With Shapely 2 and osmium installed, finish with `python3 dev/lyulin/tools/streetscape.py /path/to/Sofia.osm.pbf`. The source timestamp must match. Review the branch list, mall tenants, facade hints, approach offsets and coverage checks whenever updating the source map. For the distant skyline run `python3 dev/lyulin/tools/relief.py /path/to/temporary-cache` with Pillow installed. This samples public zoom 10 Terrarium elevations during generation. No terrain or map service is accessed during play.

The register and the game share `dev/public-money/data/mobility.json`. Regenerate it with `python3 dev/public-money/tools/mobility.py /path/to/Sofia.osm.pbf` and refresh playground geometry with `python3 dev/lyulin/tools/parks.py /path/to/Sofia.osm.pbf` from the same extract. Run `node --test dev/lyulin/transit.test.mjs dev/lyulin/crossing.test.mjs` and `node dev/public-money/tools/pulse.cjs` before releasing either view.

Use `python3 dev/lyulin/tools/routes.py /path/to/gtfs.zip --check` with Shapely 2 and `python3 dev/lyulin/tools/permits.py /path/to/input-folder --check` to reproduce the dated files. The second input directory must contain `permits.geojson` from BGPermit plus `permits.csv` and `act16.csv` from Акт 16 Тракер. Keep raw exports outside the public directory. Omit `--check` to regenerate. Review the selection, geometry date, reference URLs, labels and tests before switching snapshots.

Stops are keyed by OSM object. Opposite directions retain their separate codes (try `?stop=1717` and `?stop=1718`). The 3D scene places the player on nearby walkable ground, with signs moved slightly where needed to fit the playable track or curb. Stations lead to entrances. The tram simulates a single route. This is a dated map, without live service information.

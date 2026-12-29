# Lyulin Express

[Explore public finances in Lyulin](https://www.theprivilegedcompany.com/share/lyulin/?lang=bg&explore=1) on foot, by car or on tram 8. The game covers a stylized 3.94 × 3.13 km section of Sofia in a WebGL 2 browser. It needs no sign-in, API key, location permission or installation. The game is in Bulgarian, including links opened with older language parameters. Camera, weather, lighting, graphics and sound settings are stored on this device when available. Viewed locations are tracked only during the current session.

## Follow the money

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
- Press **M** or tap the minimap. **Телепорт** moves you on foot to the nearest available spot or a marked location. A vehicle stays behind. **Маршрут** sets a waypoint. **Досиета** opens financial records. You can also switch to tram 8. The tram reverses at the ends. Call the van with **R**. Pause with **Esc** to change the weather, return to the van or reset the city.
- Touch controls use the left pad for walking or steering and the right buttons for acceleration, reversing, braking and jumping. Drag outside the controls to look around.

- Press **V** or tap the camera to switch between two third-person distances on foot, in a car or on the tram. Pause to change sunset to daylight, or choose Automatic, High detail or Performance graphics.
- **Shops & blocks** on the opening screen or **B** during play opens the walking tour. Search by block number, business name, street or service. The category list includes shops, fuel stations, residential blocks and metro entrances. **Виж на място** starts a third-person visit. Use **Route** during play to navigate there instead. Store interiors and underground train service are outside the playable area. Copy the address after selecting a place to share the same starting view, for example [block 625](./?lang=en&place=block-625) or [West Mall](./?lang=en&place=w1025184332). The map’s route button keeps the actual door approach even when the shared view starts further back.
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

The playable area covers approximately 12.33 km². The export contains 6,381 building footprints including the outer buffer. There are 24 entrance points around Lyulin, Slivnitsa and Zapaden Park metro stations. Some fences are mapped, others are generated along roads and tram tracks. Canopies and stairs are illustrative.

The walking tour includes 551 numbered residential blocks, three metro stations and 665 business and service listings. Block views prefer mapped entrances and longer facades with unobstructed approaches. The data includes 1,242 entrance associations across the full extract. 169 building footprints with sufficient mapped coverage have 579 separate rendered sections. Rooflines follow the recorded heights and storey counts where available. Panel construction, glazing, balconies, facade colors and aging use local architectural patterns and remain estimates.

The 28 branch records in [shops.json](./shops.json) link to sources such as [Fantastico](https://www.fantastico.bg/shops), [Lidl](https://www.lidl.bg/s/bg-BG/magazini/sofiya/) and [BILLA](https://www.billa.bg/magazini). The additional 637 entries comprise 442 street fronts, 17 fuel stations, 116 shared entrances, two shopping centre listings and 60 approximate map locations. Each entry links to the relevant map object or directory. The [West Mall list](./tools/west-mall.json) has 79 tenants and floor numbers from its [shop](https://www.westmall.bg/bg/magazini) and [food](https://www.westmall.bg/bg/zavedeniya) directories. BILLA is counted once among the original branches. Multiple listings may refer to a single entrance. This snapshot is incomplete and businesses can move or close.

[Branch-specific models](./retail-halls.js) use original geometry and lettering inspired by [West Mall](https://www.westmall.bg/bg/za-west-mall), [Technopolis](https://www.technopolis.bg/stores) on Tsaritsa Yoanna, [Fantastico on Nehru](https://www.fantastico.bg/shops/f16) and [Lidl on Rayko Daskalov](https://corporate.lidl.bg/medien-cent-r/pressreleases/2024/p-rviyat-magazin-na-lidl-za-2024-g.-otvori-vrati-v-sofiya). Sign positions, glazing and stocked displays are illustrative. Business names identify places and do not imply endorsement.

The [surrounding relief](./relief.json) samples [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. See [terrain attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). This is a reduced angular mesh for the skyline. Playable streets stay level. The sky uses [Kloppenheim 03 by Greg Zaal](https://polyhaven.com/a/kloppenheim_03), CC0, converted from the tonemapped panorama to 3072 × 1536 WebP. The game samples only the sky and applies its own light and atmosphere.

Original procedural scenery, characters, vehicles and synthesized sound effects. The social preview is captured from the game. Rendering uses the repository’s local copy of [Three.js](../wreckshift/vendor/THREE-LICENSE.txt). [Manrope](../../assets/fonts/manrope-OFL.txt) is served locally.

The play equipment at mapped playgrounds is illustrative. Regenerate its candidate locations with `python3 dev/lyulin/tools/parks.py /path/to/Sofia.osm.pbf`. The loader also checks clearance against game objects.

## Development

Serve the repository root with `python3 -m http.server 5393 --bind 127.0.0.1` and open [the game](http://127.0.0.1:5393/dev/lyulin/).

From the repository root, with current Node.js, Chrome and Playwright available:

```sh
node --test dev/lyulin/*.test.mjs dev/scripts/test-hub.mjs
node dev/lyulin/tools/sync-share.mjs --check
python3 dev/public-money/tools/check.py
python3 dev/public-money/tools/sync_share.py --check
node dev/lyulin/tools/browser.cjs
```

When the title card changes, regenerate the social image against the server with `node dev/lyulin/tools/cover.cjs`. Run `node dev/lyulin/tools/sync-share.mjs` after HTML or cover changes and `python3 dev/public-money/tools/sync_share.py` after public register HTML changes.

Set `SITE` to the site origin to run the same browser checks after deployment. Browser tests open the game through the Projects search in English and Bulgarian, then use keyboard and emulated touch inputs.

To regenerate only the district data, install Python osmium and run `python3 dev/lyulin/tools/district.py /path/to/Sofia.osm.pbf`. Use the same dated extract as the processed geometry. Review the track way ID, stop list, mission points and spawn positions before switching snapshots. The PBF is a build input and is never fetched by the player.

Regenerate street and building details with the same snapshot using `python3 dev/lyulin/tools/features.py /path/to/Sofia.osm.pbf`. The script checks the map timestamp and matches geometry before applying metadata. Then run `python3 dev/lyulin/tools/shops.py /path/to/Sofia.osm.pbf`. With Shapely 2 and osmium installed, finish with `python3 dev/lyulin/tools/streetscape.py /path/to/Sofia.osm.pbf`. The source timestamp must match. Review the branch list, mall tenants, facade hints, approach offsets and coverage checks whenever updating the source map. For the distant skyline run `python3 dev/lyulin/tools/relief.py /path/to/temporary-cache` with Pillow installed. This samples public zoom 10 Terrarium elevations during generation. No terrain or map service is accessed during play.

The register and the game share `dev/public-money/data/mobility.json`. Regenerate it with `python3 dev/public-money/tools/mobility.py /path/to/Sofia.osm.pbf` and refresh playground geometry with `python3 dev/lyulin/tools/parks.py /path/to/Sofia.osm.pbf` from the same extract. Run `node --test dev/lyulin/transit.test.mjs dev/lyulin/crossing.test.mjs` and `node dev/public-money/tools/pulse.cjs` before releasing either view.

Stops are keyed by OSM object. Opposite directions retain their separate codes (try `?stop=1717` and `?stop=1718`). The 3D scene places the player on nearby walkable ground, with signs moved slightly where needed to fit the playable track or curb. Stations lead to entrances. The tram simulates a single route. This is a dated map, without live service information.

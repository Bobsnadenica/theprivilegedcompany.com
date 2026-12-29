# Lyulin Express

A single-player courier game set in a stylized, 3.94 × 3.13 km section of Lyulin, Sofia. It runs in a WebGL 2 browser. No sign-in, API key, location permission, backend or installation is required. The game stores the camera, lighting, graphics, language and sound preferences and best completed delivery time locally when storage is available.

## Play

- Walk up to the yellow van and press **E** or tap **Drive van**. Use **WASD** or the arrow keys to drive. Follow the yellow minimap route and brake with **Space** inside each parcel ring. You can also finish deliveries on foot.
- **E** also lets you drive parked cars, greet dogs, board at a tram stop or leave a stopped vehicle. Sprint with **Shift**, jump with **Space** on foot and drag to turn the camera. **H** sounds the horn or tram bell.
- Press **M** or tap the map. Pick a point to explore, return to the delivery route or switch to tram 8. For the tram challenge, stop within 10 metres of each orange stop. The tram reverses at the ends. Collect all nine stamps in either direction.
- Call the van with **R**. The pause menu (**Esc**) has a return-to-depot option and a delivery restart. Restarting deliveries retains dogs and tram stamps for the current page session.
- Touch controls use the left pad for walking or steering and the right buttons for acceleration, reversing, braking and jumping. Drag outside the controls to look around.

- Switch cameras with **V** or the camera icon. Driving starts inside the vehicle. Pause to change sunset to daylight, or choose Automatic, High detail or Performance graphics.
- **Shops & blocks** on the opening screen or **B** during play opens the walking tour. Search by block number, business name, street or service. The category list includes shops, fuel stations, residential blocks and metro entrances. **Walk here** starts a first-person visit. Use **Route** during play to navigate there instead. The tour pauses parcel deliveries and the timer. **Delivery route** on the map returns to the depot with progress intact. Store interiors and underground train service are outside the playable area. Copy the address after selecting a place to share the same starting view, for example [block 625](./?lang=en&place=block-625) or [West Mall](./?lang=en&place=w1025184332). The map’s route button keeps the actual door approach even when the shared view starts further back.
- Search the map in English or Bulgarian for a shop, street, metro station or numbered block. Selecting a result routes toward a point nearby. **Satellite** and **Street View** open Google Maps with the current game position. Street photos can be unavailable or out of date. A new tab sends the game coordinates to Google only if you follow the link.

## Street life and collisions

Walking speed is 1.75 m/s and eye height is 1.67 m. Parked cars include simulated bays in mapped parking areas. Parking positions and access restrictions in the game have no bearing on real parking rights. Residents and shoppers walk, try to avoid traffic and can fall and recover after impacts. An impact gives no reward.

Vehicles use overlapping rounded footprints and mass, inertia, contact speed and impact angle to estimate momentum transfer, skids and rotation. The game deforms the struck parts of vehicle meshes and adds material-specific sounds and brief camera movement. Rails embedded in the road give an axle jolt. Hard obstacles include buildings, tree trunks, lamp posts, metro railings and roadside barriers. The game uses a simplified planar simulation. The tram stays on its track. Restarting deliveries resets the playable vehicles. Reduced motion suppresses camera jolts and impact particles.

## Rendering

Buildings, road markings, trees and props are batched or instanced. Road and pavement surfaces use local [Poly Haven materials](textures/README.md) with color, normal and roughness maps. Buildings and vehicles use generated surface maps and emissive details. A filtered sky environment lights reflective materials. Areas of wet asphalt also sample a second camera mirrored across the road plane.

The main render target uses half-float color where supported. A lower-resolution pass integrates shadowed sunlight along the view ray up to the nearest surface and combines it with an emissive bright pass. The final pass adds bloom, scattering, color grading and highlight compression. Automatic mode adjusts the reflection rate and render resolution, dropping the extra passes on slower devices. Performance uses direct rendering without the mirror or postprocessing. Lighting and traffic phases are simulated.

## Map and credits

[Map geometry](./district.json), [mapped features](./features.json), [shop locations](./shops.json) and [building and business details](./streetscape.json). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), made available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The input was the [BBBike Sofia extract](https://download.bbbike.org/osm/bbbike/Sofia/) dated 2026-12-26 and the repository’s [processed Lyulin geometry](../public-money/data/iso-lyulin.json). Coordinates are local metres, east and south from 42.718° N, 23.254° E. The data includes a small buffer outside the play area.

Street geometry, building footprints, labeled residential blocks, crossings, traffic signals, entrances and the tram corridor come from mapped features. The geometry includes a buffer around the playable bounds. Only some buildings have measured heights or floor counts. The model uses estimates elsewhere. Road widths, heights, signs, building finishes, terrain, traffic and game destinations are illustrative. Routing allows pedestrian shortcuts and ignores traffic regulations. It is for gameplay only.

The playable area covers approximately 12.33 km². The export contains 6,381 building footprints including the outer buffer. There are 24 entrance points around Lyulin, Slivnitsa and Zapaden Park metro stations. Some fences are mapped, others are generated along roads and tram tracks. Canopies and stairs are illustrative.

The walking tour includes 551 numbered residential blocks, three metro stations and 665 business and service listings. Block views prefer mapped entrances and longer facades with unobstructed approaches. The data includes 1,242 entrance associations across the full extract. 169 building footprints with sufficient mapped coverage have 579 separate rendered sections. Rooflines follow the recorded heights and storey counts where available. Panel construction, glazing, balconies, facade colors and aging use local architectural patterns and remain estimates.

The 28 branch records in [shops.json](./shops.json) link to sources such as [Fantastico](https://www.fantastico.bg/shops), [Lidl](https://www.lidl.bg/s/bg-BG/magazini/sofiya/) and [BILLA](https://www.billa.bg/magazini). The additional 637 entries comprise 442 street fronts, 17 fuel stations, 116 shared entrances, two shopping centre listings and 60 approximate map locations. Each entry links to the relevant map object or directory. The [West Mall list](./tools/west-mall.json) has 79 tenants and floor numbers from its [shop](https://www.westmall.bg/bg/magazini) and [food](https://www.westmall.bg/bg/zavedeniya) directories. BILLA is counted once among the original branches. Multiple listings may refer to a single entrance. This snapshot is incomplete and businesses can move or close.

[Branch-specific models](./retail-halls.js) use original geometry and lettering inspired by [West Mall](https://www.westmall.bg/bg/za-west-mall), [Technopolis](https://www.technopolis.bg/stores) on Tsaritsa Yoanna, [Fantastico on Nehru](https://www.fantastico.bg/shops/f16) and [Lidl on Rayko Daskalov](https://corporate.lidl.bg/medien-cent-r/pressreleases/2024/p-rviyat-magazin-na-lidl-za-2024-g.-otvori-vrati-v-sofiya). Sign positions, glazing and stocked displays are illustrative. Business names identify places and do not imply endorsement.

The [surrounding relief](./relief.json) samples [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. See [terrain attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). This is a reduced angular mesh for the skyline. Playable streets stay level. The sky uses [Kloppenheim 03 by Greg Zaal](https://polyhaven.com/a/kloppenheim_03), CC0, converted from the tonemapped panorama to 3072 × 1536 WebP. The game samples only the sky and applies its own light and atmosphere.

Original procedural scenery, characters, vehicles and synthesized sound effects. The social preview is captured from the game. Rendering uses the repository’s local copy of [Three.js](../wreckshift/vendor/THREE-LICENSE.txt). [Manrope](../../assets/fonts/manrope-OFL.txt) is served locally.

## Development

Serve the repository root with `python3 -m http.server 5393 --bind 127.0.0.1` and open [the game](http://127.0.0.1:5393/dev/lyulin/?lang=en). Use `?lang=bg` for Bulgarian.

From the repository root, with current Node.js, Chrome and Playwright available:

```sh
node --test dev/lyulin/game.test.mjs dev/scripts/test-hub.mjs
node dev/lyulin/tools/browser.cjs
```

Set `SITE` to the site origin to run the same browser checks after deployment. Browser tests open the game through the Projects search in English and Bulgarian, then use keyboard and emulated touch inputs.

To regenerate only the district data, install Python osmium and run `python3 dev/lyulin/tools/district.py /path/to/Sofia.osm.pbf`. Use the same dated extract as the processed geometry. Review the track way ID, stop list, mission points and spawn positions before switching snapshots. The PBF is a build input and is never fetched by the player.

Regenerate street and building details with the same snapshot using `python3 dev/lyulin/tools/features.py /path/to/Sofia.osm.pbf`. The script checks the map timestamp and matches geometry before applying metadata. Then run `python3 dev/lyulin/tools/shops.py /path/to/Sofia.osm.pbf`. With Shapely 2 and osmium installed, finish with `python3 dev/lyulin/tools/streetscape.py /path/to/Sofia.osm.pbf`. The source timestamp must match. Review the branch list, mall tenants, facade hints, approach offsets and coverage checks whenever updating the source map. For the distant skyline run `python3 dev/lyulin/tools/relief.py /path/to/temporary-cache` with Pillow installed. This samples public zoom 10 Terrarium elevations during generation. No terrain or map service is accessed during play.

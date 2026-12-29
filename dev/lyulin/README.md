# Lyulin Express

A single-player courier game set in a stylized, roughly 2.8 × 1.9 km section of Lyulin, Sofia. It runs in a WebGL 2 browser. No sign-in, API key, location permission, backend or installation is required. The game stores the language, sound preference and best completed delivery time locally when storage is available.

## Play

- Walk up to the yellow van and press **E** or tap **Drive van**. Use **WASD** or the arrow keys to drive. Follow the yellow minimap route and brake with **Space** inside each parcel ring. You can also finish deliveries on foot.
- **E** also lets you drive parked cars, greet dogs, board at a tram stop or leave a stopped vehicle. Sprint with **Shift**, jump with **Space** on foot and drag to turn the camera. **H** sounds the horn or tram bell.
- Press **M** or tap the map. Pick a point to explore, return to the delivery route or switch to tram 8. For the tram challenge, stop within 10 metres of each orange stop. The tram reverses at the ends. Collect all nine stamps in either direction.
- Call the van with **R**. The pause menu (**Esc**) has a return-to-depot option and a delivery restart. Restarting deliveries retains dogs and tram stamps for the current page session.
- Touch controls use the left pad for walking or steering and the right buttons for acceleration, reversing, braking and jumping. Drag outside the controls to look around.

## Map and credits

[Download the map database](./district.json). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), made available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The input was the [BBBike Sofia extract](https://download.bbbike.org/osm/bbbike/Sofia/) dated 2026-12-26 and the repository’s [processed Lyulin geometry](../public-money/data/iso-lyulin.json). Coordinates are local metres, east and south from 42.718° N, 23.254° E. The data includes a small buffer outside the play area.

Street geometry, building footprints and the tram corridor come from mapped features. Road widths, heights, signs, building finishes, terrain, traffic and game destinations are illustrative. Routing allows pedestrian shortcuts and ignores traffic regulations. It is for gameplay only.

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

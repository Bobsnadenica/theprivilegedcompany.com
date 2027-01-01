# Ground materials

[Asphalt 02](https://polyhaven.com/a/asphalt_02) and [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) by Rob Tuytel, distributed under [CC0 by Poly Haven](https://polyhaven.com/license). All maps are served locally. The source downloads were the 1K diffuse JPG, OpenGL normal PNG and roughness JPG for each surface.

| Surface | Diffuse | Normal | Roughness |
| --- | --- | --- | --- |
| Asphalt 02 | 1024 px, q74 | 768 px, q87 | 512 px, q75 |
| Concrete Floor 02 | 512 px, q77 | 512 px, q87 | 512 px, q76 |

Encoded with cwebp, method 5. Diffuse maps use sRGB. Normal and roughness textures contain linear data. Both materials are dielectrics with zero metalness. The wetness mask is generated in-game.

## Residential and metro finishes

The six diffuse maps below are also [CC0 from Poly Haven](https://polyhaven.com/license). Each is the original 1024 × 1024 diffuse JPG re-encoded as WebP with `cwebp -m 5 -q 81`. The filenames retain the Poly Haven asset IDs. [finishes.js](../finishes.js) shares six samplers on demand, using raw channels as material variation and explicitly converting colour for the parquet. No third-party requests are made during play.

| Original | Contributors | In the game |
| --- | --- | --- |
| [Marble 01](https://polyhaven.com/a/marble_01) | Rob Tuytel | Station walls, piers and counter panels |
| [Terrazzo Tiles](https://polyhaven.com/a/terrazzo_tiles) | Amal Kumar | Passage floors, platforms, stair treads and landings |
| [White Plaster 02](https://polyhaven.com/a/white_plaster_02) | Rob Tuytel | Room and building walls, surface variation on steel |
| [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) | Jenelle van Heerden | Furniture, lift panels, doors and handrails |
| [Herringbone Parquet](https://polyhaven.com/a/herringbone_parquet) | Sergej Majboroda (photography), Jenelle van Heerden (processing) | Apartment floors |
| [Poly Wool Herringbone](https://polyhaven.com/a/poly_wool_herringbone) | colormass (photography), Rico Cilliers (processing) | Woven rugs, curtains, sofa and train seats |

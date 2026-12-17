# The mountain road

The pass leaves the city northbound at (−984, −400) and returns eastbound at (−400, −984). Both junctions meet the original avenues at zero height. The summer route fits **10.84 km of continuous pavement** into the northwestern corner, rising 238 m from the quay to the high forecourt. The four long bends on the north face cross beneath the cable. The road has 11.6 m of asphalt plus shoulders. The tightest sampled radius is about 37 m and the steepest sampled grade is 8.93%.

| Place             | Distance from southern join | Road height |
| ----------------- | --------------------------: | ----------: |
| A.C.R. gate       |                       340 m |         4 m |
| Vidraru viewpoint |                     1,265 m |        60 m |
| Dam crest         |               1,356–1,661 m |        60 m |
| Capra tunnel      |               4,312–4,494 m |   215–226 m |
| Bâlea Lac         |                     4,904 m |       238 m |
| Bâlea Cascadă     |                     8,787 m |        66 m |
| Cârțișoara        |                     9,903 m |        21 m |

Look from the sidewalk on the right before the dam for a view of the lightning bearer. Above the tunnel, a marked path leaves the opposite verge from the cable station and leads down to the little wooden sign on the lake moraine. At the lower terminal, another path goes past the trees to the pool at the foot of the falls.

## Art direction and sources

- [AGERPRES on the 1974 opening](https://agerpres.ro/documentare/2024/09/20/fragment-de-istorie-a-fost-inaugurat-drumul-national-transfagarasan-20-septembrie-1974--1357398) describes the rock cuts, bridges, retaining works and long summit tunnel. The game condenses the more than 90 km road, uses a 182 m tunnel and folds the return journey back toward the same city. Red-and-white chevrons face each approach. The kilometre stones count the playable route.
- [The inauguration of Vidraru](https://agerpres.ro/documentare/2026/12/09/fragment-de-istorie-60-de-ani-de-la-inaugurarea-hidrocentralei-vidraru-9-decembrie-1966--1620514) and [the reservoir guide](https://transfagarasan.travel/ghid/locatie/barajul-vidraru/) describe the arch, the 1966 generating works and the left-bank monument. The real dam spans about 307 m and rises nearly 167 m. Here the arch is 305 m long, with 22 concrete sections and approximately 59 m of relief above the tailrace. The maintenance gallery, spillway machinery and raised letters are artist-designed. A new folded-metal figure carrying a zigzag of lightning interprets Constantin Popovici’s _Electricitatea_.
- [Bâlea Lake](https://www.transfagarasan.travel/ghid/en/locatie/balea-lake/) informed the glacial bowl, shoreline and moraine. The real lake sits at 2,034 m. All game heights use a local datum. [Cascada Bâlea](https://transfagarasan.travel/ghid/locatie/cascada-balea/) describes the stepped 60 m cascade and marked trails near the cable terminal. The game’s separate drops, spray and pool follow the terrain. The route and placements are fictionalized for play.

All structures, fir profiles, mineral textures and signs in this module are generated locally. The asphalt and micrograin use the same material inputs as the city.

## Integration

- `src/carpati/terrain.ts` is the pure simulation entry point. Coordinates are metres, +X east and +Z south. `passAt(s, right)` clamps the horizontal travel distance to either end. `nearestPass(x, z)` projects onto the sampled line and returns the signed right offset. `passDepth(x, z)` is negative on dry ground, zero at a bank and positive over water or outside the region.
- `elevation(x, z)` follows the road over the dam and spans, and the tunnel pavement inside the mountain. The rendered valley floor and tunnel roof are separate surfaces. Terrace origins sit at the front centre, yaw pointing into each forecourt. Positive local X goes right and negative local Z goes into the building lot.
- `buildRange` creates the roadside collision boxes and camera clearances independently of the visible meshes. The landscape, vegetation, procedural textures and water are constructed on the first approach. Coarse terrain covers the skyline. Closer tiles refine along the road and refine once more around the walking camera. Distant high-resolution tiles are released. Tree and scree clusters share instanced geometry and retire by distance.
- Each inland water mesh advertises its basin in `userData.passLake`. When available, the current reflected render from `scene.userData.passMirror` is sampled in clip space with a small ripple displacement. A coarse height atlas supplies terrain reflections outside its coverage. The open-sea surfaces never sample the active reflection target.
- After editing height or shoreline data, `npm run terrain` regenerates both the city survey and mountain relief. Run `node --experimental-transform-types --test tests/terrain-pass.test.mjs` to verify the paved surface, collision clearances, navigation, sites and offline map.

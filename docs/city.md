# Bucharest street geometry

`createCity(scene, quality)` builds the districts and returns collision boxes, fire positions and a frame update. Call `update(time, liberated, broadcast, dusk, camera, printed, screened, broken, hour, showSeconds)` before rendering. The camera controls distant building silhouettes and nearby street detail. Physical contacts are independent of camera culling.

The facade atlas uses a 4096-unit layout. Performance, Balanced and Cinema paint it at 2048, 3072 and 4096 pixels per side. Use `setQuality(level)` when the preset changes. Keep tile coordinates inside the sheet because normalised 16-bit UVs encode only the range from 0 to 1.

Reserve fixed boxes for architecture. For a freestanding object, wrap its contact shapes and geometry in `Batch.beginProp(kind)` and `Batch.endProp()`. Call `Batch.solid(x, z, width, depth, height, kind, lift)` in the same local frame as the mesh. Dimensions are full metres and yaw is the Three.js Y rotation. Reuse an explicit ID for geometry split across meshes. Include shadows, lenses and glows so they switch off with the fixture. Small glass shards, weeds and paper are decorative. Keep the 864 street lamps, AFI Park 1 interior and movable cargo in `src/obstacles.ts` so they enter the physics world once.

The game appends both queue buildings to `city.solids` before constructing the simulation. Their seven patrons enter and leave the nearby pedestrian pool as the player travels. Each patron is a solid, independently moving actor. The ticket interaction is a separate point in front of the counter.

The contact solver checks closing speed along the surface normal and the mass of the vehicle. An assembly can also fail under pressure or repeated blows. The solver disables contacts for the whole assembly on the breaking step. Each piece moves within its original draw batch and settles as decoration. A street lamp also darkens its patch of road and drops the spans that depended on it. Selecting a fresh world restores the original position and normal buffers. Mission equipment can return within a run when the site is clear.

## Leaving town

The original grid ends at ±400 m. Beyond the asphalt, `src/fringe.ts` supplies the waterline and gravel tracks to the renderer, vehicle handling and route planner. The side channels open beyond the two outer bridges. New roads and scenery should keep the track clear. Press **M** and click a patch of open land to snap a pin to a trail.

The water is traversable. `src/water.ts` slows vehicles and pedestrians, tracks the last dry spot and finds room to return a stranded vehicle or walker. The inner channel can be crossed on foot. A checkpoint inside it restores Ilie's wading depth if the position is still clear. Deep water outside the city returns him to the bank.

The street-job stands and projection cart are also present in `city.solids`. The cart faces a 42-metre cloth that descends across the Palace above the climbable stairs. Its light volume runs from the lens to the four screen corners. The projector hardware and the film texture load when you approach and start a screening. The lights returning to Obor use one mesh for the apartments. A finished press run and the secret screening change the shared state screen texture.

## Check the routes

Run `npm run dev` and start a game at the URL printed by Vite. In the browser's developer console, run the following command and save the clipboard as `/tmp/after-hours-solids.json`. The development build exposes `window.game` after the city loads.

```js
copy(JSON.stringify(window.game.city.solids))
```

With the same checkout and dependencies, run both surveys from the repo root. The scenery check puts the nearby collision boxes around each target and tries a vehicle strike or an approach on foot. It verifies every piece of a broken assembly leaves the solver, then drives every vehicle out of town on each of the 36 roads.

```sh
node --experimental-transform-types scripts/city/survey.mjs /tmp/after-hours-solids.json
node --experimental-transform-types scripts/city/scenery.mjs /tmp/after-hours-solids.json
```

For an automated export from a running dev server, the following commands use an optional [agent-browser](https://agent-browser.dev/) session. Substitute the actual port if Vite chose another one. Stringify in the browser so that coordinates keep their full precision. Rounding them can change contact order in a long chase.

```sh
export AGENT_BROWSER_SESSION=street-survey
agent-browser open http://127.0.0.1:5187/
agent-browser click '#start'
agent-browser wait --fn 'window.game?.city.solids.length > 0'
agent-browser eval 'JSON.stringify(window.game.city.solids)' | node -p "JSON.parse(require('node:fs').readFileSync(0,'utf8'))" > /tmp/after-hours-solids.json
agent-browser close
node --experimental-transform-types scripts/city/survey.mjs /tmp/after-hours-solids.json
node --experimental-transform-types scripts/city/scenery.mjs /tmp/after-hours-solids.json
```

The survey combines the exported geometry with the fixed obstacles from the checkout. It checks all four lanes on both axes at half-metre intervals, including a separate 30 m drive north from the Dacia's starting position. A pedestrian search checks for a walkable approach with line of sight within 1.6 m of each objective and kiosk. It assumes the gate has been cleared for the trip to the lift. Traffic, movable cargo and story state require separate gameplay tests.

## Surface imagery

The walls of the city share one array texture of fourteen 1024 px layers (`src/city/walls.ts`, files in `src/city/textures/walls`). A layer packs the relief in red and green (surface normal) and the grain in blue (square root of the brightness, with the mean at the middle), so the colour always comes from the paint of the mesh. The last layer holds weather: slow stains, chips, hanging streaks and rising damp. `surface` in `src/city/batch.ts` names the finish of each quad and `src/city/surfaces.ts` reads the layer in metres. Façades, their rooms and the shops are drawn by `src/city/fronts.ts` near the player; beyond about 150 m the painted atlas tile takes over. Performance reads fewer layers and draws no rooms behind the glass.

The remaining 1024 px diffuse maps in `src/city/textures` and the sources of the layers are CC0 assets from [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/), credited in `public/NOTICES.txt`. The game and garage share WebP files in the web build. The portable game embeds them in its HTML.

- [Cracked Concrete Wall](https://polyhaven.com/a/cracked_concrete_wall) by Dimitrios Savva with guidance from Rico Cilliers
- [Rusty Metal Sheet](https://polyhaven.com/a/rusty_metal_sheet) by Amal Kumar
- [Snow 01](https://polyhaven.com/a/snow_01) by Rob Tuytel
- [Snow Floor](https://polyhaven.com/a/snow_floor) by eye-candy.xyz

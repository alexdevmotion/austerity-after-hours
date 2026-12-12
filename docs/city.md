# Bucharest street geometry

`createCity(scene, quality)` builds the districts and returns the fixed collision boxes, fire positions and a frame update. Call `update(time, liberated, broadcast, dusk, camera, printed, screened)` before rendering. The camera controls distant building silhouettes and nearby street detail. All collision boxes stay active at every distance.

The facade atlas uses a 4096-unit layout. Performance, Balanced and Cinema paint it at 2048, 3072 and 4096 pixels per side. Use `setQuality(level)` when the preset changes. Keep tile coordinates inside the sheet because normalised 16-bit UVs encode only the range from 0 to 1.

When adding a street object, call `Batch.solid(x, z, width, depth, height, kind)` in the same local frame as the mesh. Dimensions are full metres and yaw is the Three.js Y rotation. Reserve solid boxes for substantial obstacles. Small glass shards, weeds and paper are decorative. Keep lamps, the AFI Park 1 interior and movable obstacles in `src/obstacles.ts` so they enter the physics world once.

The game appends both queue buildings to `city.solids` before constructing the simulation. Their seven patrons enter and leave the nearby pedestrian pool as the player travels. Each patron is a solid, independently moving actor. The ticket interaction is a separate point in front of the counter.

A hard vehicle impact releases an indexed lamp from the static contact set. Its recorded direction and time drive a fall, bounce and slide. The same index controls the light cone, pavement reflection and glow. The mast settles as decoration low enough to roll over. A new world restores the lamp.

The street-job stands and projection cart are also present in `city.solids`. The cart faces a 42-metre cloth that descends across the Palace, beyond the playable curb. Its real-world light volume runs from the lens to the four screen corners. The projector hardware and the film texture load when you approach and start a screening. The lights returning to Obor use one mesh for the apartments. A finished press run and the secret screening change the shared state screen texture.

## Check the routes

Run `npm run dev` and start a game at the URL printed by Vite. In the browser's developer console, run the following command and save the clipboard as `/tmp/after-hours-solids.json`. The development build exposes `window.game` after the city loads.

```js
copy(JSON.stringify(window.game.city.solids))
```

With the same checkout and dependencies, run the survey from the repo root.

```sh
node --experimental-transform-types scripts/city/survey.mjs /tmp/after-hours-solids.json
```

For an automated export from a running dev server, the following commands use an optional [agent-browser](https://agent-browser.dev/) session. Substitute the actual port if Vite chose another one.

```sh
export AGENT_BROWSER_SESSION=street-survey
agent-browser open http://127.0.0.1:5187/
agent-browser click '#start'
agent-browser wait --fn 'window.game?.city.solids.length > 0'
agent-browser eval 'window.game.city.solids' > /tmp/after-hours-solids.json
agent-browser close
node --experimental-transform-types scripts/city/survey.mjs /tmp/after-hours-solids.json
```

The survey combines the exported geometry with the fixed obstacles from the checkout. It checks all four lanes on both axes at half-metre intervals, including a separate 30 m drive north from the Dacia's starting position. A pedestrian search checks for a walkable approach with line of sight within 1.6 m of each objective and kiosk. It assumes the gate has been cleared for the trip to the lift. Traffic, movable cargo and story state require separate gameplay tests.

## Surface imagery

The three 1024 px diffuse maps in `src/city/textures` are [Poly Haven CC0 assets](https://polyhaven.com/license). The game and garage share WebP files in the web build. The portable game embeds them in its HTML.

- [Cracked Concrete Wall](https://polyhaven.com/a/cracked_concrete_wall) by Dimitrios Savva with guidance from Rico Cilliers
- [Broken Brick Wall](https://polyhaven.com/a/broken_brick_wall) by Amal Kumar
- [Rusty Metal Sheet](https://polyhaven.com/a/rusty_metal_sheet) by Amal Kumar

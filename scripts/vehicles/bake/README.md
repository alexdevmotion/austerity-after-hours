# From a Blender master to a car in the game

```sh
node --experimental-transform-types --no-warnings scripts/vehicles/bake/bake.mjs NAME...
node --experimental-transform-types --no-warnings scripts/vehicles/bake/bake.mjs --stale   # every master newer than its GLB
```

`--masters DIR` reads the masters from another place (default `$WORKSHOP/masters`),
`--out DIR` writes elsewhere. Several bakes may run at once; the manifest is written under a lock.

Each master gives, in `src/models/vehicles/bodies/`:

| File              | Holds                                                                              | Used                                    |
| ----------------- | ---------------------------------------------------------------------------------- | --------------------------------------- |
| `NAME.glb`        | body, glass, both front doors, their panes and one or two wheels, 39,000 triangles | the player's car, the garage, the prize |
| `NAME.street.glb` | one shell with wheels and glass (7,000 to 9,000) and a far shell (900 to 1,800)    | traffic, the parked and the queueing    |
| `manifest.ts`     | the card: size, axles, sockets, lamps, windscreen, mirrors, colours, bytes         | before the GLB has arrived              |

It also writes the licence line of each source to `public/NOTICES.txt`, from
`recipes/credits_*.json` beside the masters.

## Add a car

1. Export the master to the contract in `masters.md`: metres, nose at −Z, road at y = 0, the mesh and
   material names listed in `owner` (`bake.mjs`) and `masterMaterials` (`coats.ts`), and the empties as sockets.
2. Bake it. The line it prints names the triangles that were inside out and warns when wipers or a credit are missing.
3. Give a style that master in `bodies/roster.ts`, with its paint and the other colours of its year.
4. If the car wears a livery, stickers or a roof load, add them in `bodies/kits.ts`. They are cut out of the
   baked skin, so positions are metres in car space.
5. `node --experimental-transform-types --test tests/bodies.test.mjs`

A style whose master is missing keeps its procedural body. Nothing else has to change.

## What a vertex holds

`position`, `normal` and `_kit` = coat (`coats.ts`), openness to the sky, part (`parts.ts`) and flags
(wheel, folding top up or down, cabin). Edges shared by two panels share one normal. Openness is the mean
over the triangles round a corner, because corners lie buried under seals and rails.

## Limits

- Rear doors, bonnet and boot are parts of the shell. They dent and tear off, but only the front doors swing.
- The windscreen is measured as one curved pane with straight sides; the wipers and rain follow that.
- The instrumented cockpit stays procedural. It is moved to the measured glass, and the master's own cabin
  is hidden in first person.
- Lettering must not be modelled. Badges, scripts and plates go on the sockets.
- Panels exported inside out are found by their shading and turned. A panel seen from both sides needs thickness.
- Wheels of the street and far levels are not reduced. `turned.mjs` measures the detailed wheel from outside and turns a new one, with holes and spokes as shading.
- An export that splits the normals of a smooth panel at every edge doubles the file. Above 1.12 vertices per triangle the bake merges normals that differ by less than 26 degrees and lowers the triangle budget to 33,000.

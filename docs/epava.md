# Aboard the E. Evangelia

Swim out from the beach at Costinești, or take a boat at the rescue stand. A rope ladder hangs at the stern on the side facing the beach. Press **E** beside it and climb with **W**. On the same side, a breach at the waterline leads straight into the flooded hold. A boat stays tied up under the ladder until you come back for it.

**Shift** runs, **Space** jumps, **V** crouches and **E** uses ladders and whatever lies in reach. **C** changes between the shoulder and first person. **X** brings you back to the beach from anywhere. With a controller: **X** jumps, **RB** crouches, **A** uses, **B** leaves.

There are eight things to find, a bell to ring at sunrise, two students from Politehnica camping on the forecastle, a plank at the bow and a place for the family photograph on top of the bridge. The students mark every jump. Tuck with **V** in the air and open up before the water. Finds stay in the ledger and four pins hang in the cabinet under **Evangelia**.

## Facts and inventions

Harland & Wolff launched the ship in Belfast on 28 May 1942. She was completed that December as _Empire Strength_, a refrigerated cargo ship, and later sailed as _Saxon Star_, _Redbrook_ and _E. Evangelia_. She ran aground off Costinești on 15 October 1968. The story of a wreck arranged for the insurance is a rumour, and nobody aboard tells it as a fact. The room plan, the engine’s details, the log page, the graffiti and everybody on board are invented.

## How it is built

- `src/litoral/epava/` holds the rules: the level plan in the ship’s own metres, the walker, the sweep of the camera, the finds and the jump. It runs at 60 steps a second and knows nothing about the page or the renderer.
- `src/render/litoral/evangelia/` models the ship in eight zones. They are built a slice per frame when the lens comes near. Only the zones that can be seen from the current one are drawn. The low silhouette in `src/city/litoral/evangelia.ts` stands in for her from the beach.
- `src/audio/epava.ts` makes every sound of the hull. There are no recordings.

**The ship’s frame.** `x` runs from the stern (−68) to the bow (+68), `y` is height above the keel line with the sea at 0, `z` points to the beach. The hull leans 0.038 radians to that side. `toWorld` and `toShip` in `src/litoral/epava/frame.ts` convert.

**Start a scene aboard** from the console of a development build, in ship metres and ship heading. A heading of 0 looks to sea, −π/2 to the bow.

```js
const { sim } = game
sim.life.setClock(6.2)
sim.life.aquatics.ship.enter(58.3, 8.1, 0.5, -1.3)
```

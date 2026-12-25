# The Bucharest cast

The twelve local GLBs contain dressed bodies, complete skeletons and baked motion. The loader shares geometry, textures and keyframes between people. Each instance has its own bones, mixer and expression weights. A base character takes one skinned draw. Fitted garments, headwear and sewn accessories share a second draw. A loose prop such as a shopping bag adds one more. Beyond 21 metres, or 16 on Performance, the crowd switches to a second body with about 3,000 triangles, retaining the same rig and pose.

Call `await preloadPeople()` before constructing a scene. `makePerson(role, seed, outfit?)` returns a root group at foot level, an animation function, the hand-mounted `emitter` transform and the current `gait`. Forward is local −Z. Distance is in metres and time in seconds. The named builder with seed 28 is Mara. Other builders and citizens use a deterministic cast of seven residents with different scales and coat dyes.

`animate(time, speed, dance, carry, reaction, action)` samples the supplied game clock. The simulation owns horizontal movement, jumping height and vehicle transfers. The actor owns the stride, head and hand poses. `reaction` is the impact strength. The optional action fields accept these inputs.

| Field                       | Motion                                                                                   |
| --------------------------- | ---------------------------------------------------------------------------------------- |
| `task`, `taskPhase`         | Station gesture, with an optional normalized phase for a single interaction.             |
| `speaking`, `gaze`          | Address the listener during a conversation. Pass the listener's world position.          |
| `wardrobe`                  | Ilie's selected outfit. Omit for the original courier jacket and pack.                   |
| `hardHat`                   | Fit Ilie's work helmet and stow the pack during a factory shift.                         |
| `bag`, `plate`              | Carry a shopping bag or a plate. A plate occupies both hands.                            |
| `jump`                      | Flight progress from takeoff to landing. Zero when grounded.                             |
| `landing`                   | Decaying landing impulse. The knees absorb the drop while the boots stay planted.        |
| `immersion`                 | Normalized water depth. Deep water switches to a wading gait.                            |
| `fighting`, `guard`         | Hold the fighting stance and blend into a high guard with a weight from 0 to 1.          |
| `punch`, `heavy`            | Strike progress from 0 to 1. Contact is at 0.43 for light attacks and 0.52 for heavy.    |
| `combo`, `ring`             | 1 for jab, 2 for hook, 3 for finisher. Ring bouts use gloves and an overhand finish.     |
| `wrench`, `riposte`         | Hold the adjustable spanner. A successful parry gives the guard one short rebound.       |
| `ringTarget`                | Opponent's `gap` in metres, `guard` from 0 to 1, and citizen `seed`. Omit seed for Ilie. |
| `dodge`                     | Evasion progress from 0 to 1. Zero when inactive.                                        |
| `dodgeSide`, `dodgeForward` | Local unit direction of the step. Positive means right and ahead.                        |
| `aim`, `fire`               | Upper-body aim weight and a decaying flash impulse. Legs keep moving.                    |
| `weapon`, `recharge`        | Select `pulse`, `scatter` or `arc`. Pass the fraction of recharge time remaining.        |
| `pitch`                     | Camera elevation in radians. Positive angles point the signal down.                      |
| `strafe`, `forward`         | Signed local velocity in metres per second. Positive means right and ahead.              |
| `down`                      | Progress through the fall. Hold at 1 for the resting pose.                               |
| `seat`, `side`              | Seated blend weight. Use −1 at the left door and +1 at the right.                        |
| `doorPhase`, `doorAngle`    | Transfer progress from 0 standing to 1 seated, and signed hinge yaw in radians.          |
| `vehicle`                   | Fleet style ID for the door, seat and step dimensions. Defaults to the Scara B Dacia.    |
| `steer`                     | Signed input from −1 to 1. Both hands follow the steering wheel.                         |
| `audience`, `clapping`      | Ilie sits in the front row and can applaud. Citizens sit on train seats.                 |
| `operator`                  | With `audience`, place a seated citizen at the train controls.                           |
| `rail`                      | A standing citizen holds a vertical pole at local `{x,y,z}`.                             |
| `passenger`                 | Use the passenger seat when entering through the opposite door.                          |
| `takeover`, `driver`        | Transfer sequence and the departing driver's root for the hand targets.                  |

A walker or officer at zero health holds the resting pose. Their physics and AI stop participating in the crowd. The traffic pool can reuse a slot for a new arrival once the fallen person is out of sight. A fresh world repopulates the streets. A nonlethal stumble and the boxing bout have separate recovery rules.

### Walking and running

Set the root position and heading before calling `animate`. The gait follows measured body speed. A full walking cycle covers 1.61 metres and a running cycle covers 2.59 metres, measured between consecutive plants of the same boot in Ilie's clips. Shorter residents take more steps to cover the same distance. The stride shortens for small movements and extends once the cadence reaches 2.28 cycles per second. Carrying the Last Server keeps Ilie's arms on the carry tracks while his legs blend into a run.

The rig samples the silhouette of each shoe once in its bind pose. During a step it projects those points through the shin, ankle and toe joints to find the lowest edge. The heel can rise while the ball of the foot carries the weight. The first step leaves one boot where it stood, a reversal loads one knee, and braking brings the feet back under the body in sequence. These adjustments affect the visible pose. The simulation responds to input on the same tick.

When aiming or fighting, the feet follow the signed local velocity so the actor can sidestep or backpedal while facing a target. Two-link inverse kinematics places each foot and hand. An unarmed street combo ends with a left kick. A ring bout uses an overhand instead, with blue gloves for Ilie and red gloves for his opponent. The mixer can skip unchanged tracks, so the actor restores the original sampled pose before mixing each frame, including when paused.

Pass `Transfer.t` as `doorPhase` during the door movement and leave it undefined during the approach. The actor samples `Transfer.pose` with the car at the origin. Two-link inverse kinematics places the nearer hand at the latch before it moves to the interior pull. The leading foot lifts over the sill while the trailing foot supports the body's weight. Exit plays these targets in reverse. The truck cabs use an intermediate step and a partial reach to account for the longer climb. Crowd drivers use the same driving motion with tracks filtered to their available joints.

The driver grips the wheel in its tilted plane and plants both boots on the floor. The heavy vehicles use a longer reach and a flatter wheel. The circus bench seat is 0.52 metres above the floor, with Ilie's root centred on the bench at floor level. He leans forward and rests his hands near his knees between rounds of applause. An alternate index buffer removes the backpack and harness when seated, boxing, shopping or working. The Last Server follows the hands while carried and moves behind Ilie during a jump, strike or signal.

A citizen with `audience: true` sits on a 0.455 metre train cushion on a 0.482 metre seat pitch. Centre the root on the floor below the seat. The commuter stows bags, tucks coat tails clear of the seat, and either rests the palms on the thighs or folds the hands. Add `operator: true` for the two cab controls. For standing riders pass `rail: { x: .312, y: 1.26, z: -.195 }` in the rider's local frame before yaw. The sign of X chooses the hand. The fingertips curve around the 38 mm pole. The actor's original geometry returns when the ride ends.

The induction cuff projects cyan rings for Pulse, a gold fan for Scatter and violet fins for Arc. All three share the `emitter` transform. Sample its world position after `animate` so the glow and beam follow the selected projection through recoil and recharge.

### Cheie franceză

`makeSpanner()` in [spanner.ts](../src/models/spanner.ts) returns a single mesh in metres. Its origin is the centre of the grip. The jaws point along +Y and the broad faces lie parallel to XY. The body spans −0.090 to +0.298 m along Y. To hang it from a peg, place the eye at local `(0, -0.07, 0)` over the peg. The shop and both hands share the casting. The eye camera has its own material so the steel uses the same depth range as the glove at a wall.

The simulation sets `wrench` while the tool is in use. Both rigs follow the same normalized strike clock, including shortened counters. Light strikes alternate a diagonal cut, a backhand and an overhead chop. The heavy attack sweeps across the body. The rear boot stays planted at contact. Guard and dodge can interrupt the strike immediately while the arm eases out of the swing over 132 ms. The two sets of poses account for the difference between the full skeleton and the close leather glove.

## Residents and jobs

Choose the `Outfit` once per resident. The seed fixes the body, clothing colours, headwear, stance and timing. Keeping the same instance while changing `task` preserves the hands, face and accessories across interactions.

| Outfit      | Distinguishing details                                                                               |
| ----------- | ---------------------------------------------------------------------------------------------------- |
| `factory`   | Blue bib overalls, an enamel workshop badge, pencils and a ribbed hard hat.                          |
| `clerk`     | Folded white bonnet, high collar, shop apron and a parcel wrapped in paper and twine.                |
| `farmer`    | Lambskin cap, turned wool edges, a stitched vest and paired fastenings.                              |
| `shopper`   | A checked cloth bag, empty milk bottles, a printed headscarf or cap and a ration card on some seeds. |
| `postman`   | Peaked cap, post horn badge, cross-body satchel, envelopes and a rolled newspaper.                   |
| `neighbour` | Everyday coats and a mix of uncovered hair, caps, glasses and printed kerchiefs.                     |
| `office`    | Blazer, blouse and neck scarf with a savings book or a folded travel form.                           |
| `peco`      | Yellow shirt, denim bib, peaked service cap, enamel badge and a pocket for petrol vouchers.          |
| `tata`      | Tudor's felt hat, wire spectacles, turn-down collar, old gear pin and fringed red scarf.             |

Use `makePerson('citizen', 43, 'tata')` for Ilie's father. He stands about 1.74 m in his hat with eyes at 1.58 m. Give him `gaze: camera.position` to hold a smile for the photograph. Set `task: 'greet', taskPhase: 0.5` for a shoulder-height wave on his local +X side. In conversation set `task: 'chat', speaking: true` and direct his gaze to Ilie's eyes.

At the PECO station, `makePerson('citizen', 6, 'peco')` gives Dumitru the navy cap. Set `task` to `work` to check the pump and wave a driver forward. Set it to `serve` when he holds out his palm for a voucher.

```ts
const doina = makePerson('citizen', 10, 'clerk')
scene.add(doina.root)
doina.animate(time, 0, false, false, 0, { task: 'serve', taskPhase: progress })
```

Omit `task` for free movement. A shopper still holds the bag while walking. Omit `taskPhase` to loop a gesture with a seed-dependent offset. A phase from 0 to 1 eases a single job in and out. Both `work` and `serve` reach the counter at 0.55. A clerk presents a parcel on upturned palms. Ilie can serve a plate or press a part on the factory line. Other tasks are `queue` for watching the line and checking a card, `chat` for conversation, `greet` for a wave and `cheer` for applause or raised arms.

Between jobs the seed determines stance width, leading foot, glances and resting hands. Changing task blends the last upper-body pose into the new one. An explicitly timed handover completes the blend before the parcel appears. The lower body can start walking immediately, including when a customer leaves the queue mid-gesture.

At the Alimentara, Nae and Viorica use shopper seeds 7 and 8. Give both actors `task: 'queue'` and each other's eye position as `gaze`. Set `speaking` only on the person with the current line. The listener follows the speaker and nods while the speaker gestures with the free hand or ration card. Their left hands keep hold of the bags. Remove both gaze targets to return them to checking the queue.

Three outdoor shoppers have their own December clothes. Seed 3 wears a navy coat with brass buttons and a brown căciulă. Seed 5 wears a quilted olive jacket and knitted cap. Seed 11 wears a short russet shearling with turned cuffs and earflaps. Each outfit uses one skinned layer for its cap, collar, coat and sleeves. Both body detail levels omit the covered clothing and the worker's bare arm panels. The commuter seeds keep their usual clothes.

The long coat's leather belt and the blazer's pocket welts are drawn in the original garment material. They follow the garment across its UV seams and fade between 3.6 and 7.4 metres, along with the extra colour around the cheeks, jaw, eyelids and fingers. They need no extra meshes or texture maps.

For `office`, seed 14 gives the CEC cashier her amber glasses, a bun and a savings book. Seed 0 gives the hire clerk a braid, hoop earrings and a travel form. Both alternate between looking down at the paperwork and addressing the visitor. Three `neighbour` seeds have older faces and their own clothes. Seed 7 is Veta at the farm, 13 is Mioara at the shops and 31 is Anica in the apartment block. Anica wears a patterned wool cardigan and pins her hair back with a comb. Her greeting continues into conversation without resetting her hands.

The near rigs derive six expression shapes from each head for blinking, jaw movement, brow tension, smiling and horizontal and vertical gaze. For the speaking resident pass `{ task: 'chat', speaking: true, gaze: camera.position }`. A clerk can use `'serve'` instead. The head turns partway to the listener and the eyes complete the turn. The same animation clock drives blinks, pauses for breath and syllables. Keep it running while a dialogue panel is open and freeze it when paused. The distant rigs keep the body animation without the expression targets.

The apron straps inherit the shirt's bone weights along each shoulder. Independent hand props use the final wrist positions, so they follow the same gestures when the whole scene is rotated. `makeQueueBag(seed)` returns a separate place marker ready to put on the pavement, with its bottom at local Y = 0 and its broad side facing −Z.

## Ilie's wardrobe

Pass a `Wardrobe` id on each call to `animate`. The selection can change without creating another actor. A fresh campaign starts in `courier`. A București ’89 outing defaults to `palton` until the player chooses a different look. Ilie owns both. The four purchasable Unirea styles are `cojoc` for the embroidered sheepskin, `salopeta` for blue cotton workwear, `trening` for the zip tracksuit and `tribuna` for the stadium jacket and striped scarf.

The `palton` outfit replaces the courier pack and jacket with a double-breasted wool coat, burgundy scarf and flat cap. Its back vent opens with the stride, the hem gathers when seated and the fringed scarf moves with turns and speed. The cuffs follow the same wrist joints as the courier gloves. The first-person sleeves use the same herringbone weave and buttons. Both views store the twill in the existing fabric texture. On a factory shift, `hardHat: true` hides the cap by shortening the coat's draw range. The boxing kit takes precedence in the ring.

## Costinești in summer

Pass `wardrobe: 'vacanta'` for Ilie's striped cotton polo, cap, tennis shorts and canvas shoes. The walking and driving cameras share the bronze watch and bare forearms. His city outfits remain available when he returns.

- `makePerson('citizen', seed, 'turist')` chooses between eight adult holiday profiles. Seeds 8–15 repeat their silhouettes in a second palette. Pass `towel: true` to sit or recline on a 1.03 × 2.01 m towel. Place the root at the centre of its top surface with the head toward local −Z.
- `makePerson('citizen', 10, 'btt')` keeps Nadia's face and adds a sailor collar, navy neckerchief and B.T.T. insignia. During `serve` or `chat`, she supports a ticket booklet with her left hand and points to the page with her right.
- `makePerson('citizen', seed, 'sportiv')` uses seeds 0, 1 and 2 for Dana, Mircea and Ana. Set `volley` to `ready`, `serve`, `dig`, `swing` or `spike`. During a stroke, pass `volleyPhase` from 0 to 1. At `VOLLEY_HIT` (0.55), `VOLLEY_CONTACT[stroke]` gives the centre of the 21 cm ball in the player's local frame. Both exports live in `src/models/volley.ts`. The simulation moves and rotates the root, including the jump. Pass the same height in metres as `jump` to bend the legs in flight. Add `serving: true` while waiting in `ready` to cradle the ball at (0.18, 1.04, −0.43) m.

For dancing, pass `true` as the third argument of `animate`. Add `disco: { direction, phase }` for a timed step. Directions 0–3 correspond to left, up, down and right. One beat takes 0.46875 s and runs from phase 0 to 1. Multiply the step displacement by `sin(π × phase)²` and apply it in the actor's local frame. Left and right move 0.145 m along −X and +X. Up and down move 0.112 m along −Z and +Z. The rig offsets the supporting foot to keep it planted.

The [Radio Vacanța-Costinești collection](https://cultural-opposition.eu/registry/?lang=ro&sort=creationDate%2Casc&type=collections&uri=http%3A%2F%2Fcourage.btk.mta.hu%2Fcourage%2Findividual%2Fn14244) and [AGERPRES photographs of Discoteca Ring](https://foto.agerpres.ro/ro/costinesti-discoteca-ring-1988) provide period context for the holiday camp and dance floor. The uniforms, sportswear and visitor booklet are original designs.

The following browser check draws 106 frames. It measures the skinned palms and forearms against the ball at rest and in motion, checks all four steps on nine dancers, tests towel bounds and ticket contact, and compares the detailed and distant clothing geometry.

```js
await import('/tests/people/summer.mjs').then(({ checkSummer }) => checkSummer())
```

### Open water and the rowing boat

Ilie's `vacanta` wardrobe and the adult `turist` rigs take `swim: { phase, effort, immersion, fast }`. Use a full cycle from 0 to 1 and place the root at the water surface when fully immersed. The last planted steps on sand give way to sculling. The stroke lengthens with effort and depth, with the wet striped top, shorts and bare feet replacing the day outfit above 0.805 immersion. Dry, wet and rowing outfits reuse the same material and skeleton.

At rest, the hands scull against alternating knees. For breaststroke, both hands extend at phase 0 and the swimmer draws breath around 0.39. With `fast: true`, the right hand enters at 0, the left at 0.5 and the swimmer rolls to breathe at 0.73. The change between strokes takes 276 ms without restarting the current cycle.

The first-person swimmer uses the same stroke clock and heading. The hands stay at the local wave height when the camera turns or looks down. The first dive creates two arms that share one skinned shape and one wet material, plus one instanced spray mesh. Wrist roll and finger curl guide the hands through the surface. While standing or boarding, the swimming rig is hidden. Run `node --experimental-transform-types --test tests/first-person-hands.test.mjs` to check equipment changes, alternating reach, spray limits and both screen orientations.

For `row: { phase, effort }`, place the root at the centre of the bench top. The rower faces local −Z as the boat advances toward +Z. Use `oarlock(side)` and `rowGrip(side, row)` from `src/models/water-sports.ts` in this same frame. Side −1 is the rower's left. The hands stay 602 mm from their fixed pins, from the catch at 0 to the finish at 0.46. The handles are 38 mm across. Place the footboard 380 mm below the seat. The heels and toes extend from 563 to 831 mm toward the stern.

Run `node --experimental-transform-types --test tests/water-rig.test.mjs` to check the oar geometry and timing. The following browser check renders 42 frames, measures hand entry and mouth height, and tests changes of stroke and entry from shore. It also checks the seat, soles, palms and all ten fingers during rowing, including clearance between the handles, vest and thighs.

```js
await import('/tests/people/water.mjs').then(({ checkWater }) => checkWater())
```

## In the ring

Pass `ring: true` for Ilie and the opposing citizen without an outfit. The supported seeds are 6 for Doru, 5 for Vera and 4 for Anton. Each boxer keeps the original face and skeleton, with a different build, hairstyle, singlet, trunks and lace-up boots. Ilie wears blue AVA number 7, Doru red ITB number 3, Vera teal VOLȚI number 5 and Anton black and gold UZINA number 8. The club kit replaces the street layers, hat and backpack until the bout is over.

The solver uses the opposing head height and guard to place the pad at contact before the hit reaction begins. The rig raises the feet 37 mm to the painted canvas. Keep `ring` active during `down` so the fighter lands in the same kit and the closest points of the body meet the mat.

## Animals in the yard

`farmPig(troughHeight = 0)`, `sheepdog()` and `farmBird(rooster = false, seed = 0)` in `src/models/farm` generate their own geometry, skin and joints. Each returns a `root` group facing local −Z with its feet at ground height and an `animate(time, feeding)` function. Use seconds for time and a weight from 0 to 1 to lower the head. Set the position and heading on the group. Each animal uses one skinned draw. Hooves, paws and claws step in turn and return to the ground during the idle motion.

The Bazna's ears have separate folding tips. The pig shifts its weight as it roots, sniffs and chews. Use `farmPig(.115)` for the village manger and the default for ground feeding. The yard dog has a layered coat and folded ears. Hens use the seed to vary their plumage and the timing of their pecks.

## Period references

The winter coats and hats draw on [Tamás Urbán's 1986 Bucharest street photographs](https://www.muzeuldefotografie.ro/2014/04/bucuresti-in-1986-21-de-fotografii/) and [Ilie Marian's 1985 view of Piața Romană for AGERPRES](https://foto.agerpres.ro/ro/bucuresti-iarna-anul-1985/968394). The blue-grey wool, rounded shoulders and contrasting knitwear take cues from [“Moda în iarna 1983” in Revista economică, page 36](https://www.bibliotecadeva.ro/periodice/revistaeco/1983/01/revista_economica_1983_01_4.pdf#page=36). All of the garment meshes, patterns and trims are original.

The characters and garment designs are fictional. All fitted clothing and props are generated locally. [Digi24's Alimentara oral history](https://www.digi24.ro/special/campanii-digi24/romania-furata/romania-furata-alimentara-o-avere-de-care-s-a-ales-praful-cele-mai-bune-spatii-comerciale-din-bucuresti-au-ajuns-la-speculantii-imobiliari-294927) and [its account of milk queues](https://www.digi24.ro/stiri/actualitate/29-de-ani-de-la-revolutia-romana-oamenii-sufereau-de-foame-si-frig-ne-dadeau-un-sfert-de-paine-1051290) informed the bags and bottles reserved for a place in line. [The Gornești postal museum](https://agerpres.ro/social/2022/01/31/reportaj-mures-primul-muzeu-al-postasilor-din-romania-infiintat-la-gornesti--856338) informed the postman's cap, leather satchel and rolled paper. [The Revolution Museum](https://www.muzeulrevolutiei.ro/pagina/munca-in-fabricile-comuniste) describes the rhythm of factory shifts.

[The Museum of Bucharest](https://bmim.muzeulbucurestiului.ro/fisiere/23-Bucuresti-Materiale-de-Istorie-si-Muzeografie-XXIII-2009_080.pdf#page=10) documents Unirea's clothing departments. The winter wardrobe draws on [ASTRA's textile collection](https://muzeulastra.ro/colectii/muzeul-civilizatiei-transilvane/) and [the National Heritage Institute's record of an embroidered man's coat](https://clasate.cimec.ro/Detaliu.asp?k=5c0893cfeeb8414da443c573fc0e3e53&tit=cojoc--cojoc-barbatesc). The enamel plate combines roast, mămăligă and pickles from [AGERPRES's account of the Ignat meal](https://agerpres.ro/documentare/2019/11/26/sarbatori-i-tradi-ii-populare-ignatul--423140).

The older women's aprons and warm vests draw on [the Romanian Peasant Museum's archive of women in Oltenia](https://arhiva.muzeultaranuluiroman.ro/arhiva/femei-din-oltenia) and [the National Heritage Institute's record of a sheepskin vest](https://clasate.cimec.ro/Detaliu.asp?k=335B699A40D440D3B75BC3D57525470F&tit=pieptar--pieptar-femeiesc). The Bazna's pale shoulder belt and stocky build follow [the Turda agricultural research station's breed description](https://scdaturda.ro/wp-content/uploads/2013/11/RAPORT-%C5%9ETIIN%C5%A2IFIC-2013.pdf#page=44). The household's brown mixed-breed dog borrows its stance and folded ears from [the Carpathian Shepherd standard](https://www.carpatin.net/ro/standard/).

## Skin, cloth and hair

`surface(shader)` in `src/models/surface/index.ts` is the shared look of every person. Call it first in `onBeforeCompile` on a standard material. It provides scanned cloth, leather and skin at their true scale, light that bleeds past the edge of a cheek, sky reflections in eyes and wet leather, and highlights along the strands of hair. Everything scales with the lights of the scene, so nobody glows at night. Performance skips the reflections of small creases through `setSurfaceQuality`, which `setCastQuality` calls.

`swatches.webp` holds eleven greyscale layers with slope and brightness. Cloth and leather come from CC0 scans. Rebuild it with `python3 -I scripts/people/swatches.py SCANS src/models/people/surface/swatches.webp`.

`visageOf(key, seed)` gives the seven citizens' bodies 28 faces with their own hair colour, complexion, stubble and years. `withFace` warps the head before the eyelids and lips are located, so every expression works on every face. It also lets idle fingers curl, and shaves off some of the moustaches. Residents who hold a bag, a book or a hose keep the flat hand their grip was fitted to.

Ilie's overcoat, cap and scarf are cut in code under `src/models/winter`. The folds of the coat come from a cloth simulation of that exact pattern, stored as offsets in `palton.bin`. A changed pattern has another vertex count and falls back to the plain cut until the simulation runs again. Open `/scripts/people/studio.html` on the dev server, save `JSON.stringify(studio.coat())` as `coat.json`, then run:

```sh
BLENDER=/path/to/python-with-bpy node scripts/people/coat.mjs coat.json src/models/people/surface/palton.bin
```

The studio page shows anyone in the cast without the city: `studio.cast([['ilie', 0, undefined, { wardrobe: 'palton' }]])`, then `studio.view([0.3, 1.66, 1], [0, 1.6, 0], 24, 'day')`.

## Asset checks

Run `node scripts/people/check.mjs` to validate the shipped geometry, surface channels, bone names, facial shapes and animation contracts without installing authoring dependencies. The regular TypeScript and Vite builds use only the generated files and Three.js. The portable build embeds the same GLBs and [asset credits](../public/people/NOTICE.txt).

Run `node --experimental-transform-types --test tests/locomotion.test.mjs` to check acceleration, braking, jump momentum, directional evasions, collisions and stride timing. With `npm run dev` running, open the game and run the following in the browser console to check the decoded rigs. The probe samples Ilie, three arena opponents and an inspector. It checks contacts, direction, glove and cuff visibility, recharge, and pose stability while paused.

```js
await import('/scripts/people/motion.mjs').then(({ checkMotion }) => checkMotion())
```

Run `node --experimental-transform-types --test tests/people.test.mjs` for the gesture, expression, wardrobe, shopping bag and seam checks. Run `node --experimental-transform-types --test tests/farm.test.mjs` for the animal rigs, foot contacts and manger height. Run `node --experimental-transform-types --test tests/spanner-rig.test.mjs tests/first-person-hands.test.mjs` for the casting, contact timing, equipment changes and wide and narrow camera views.

The browser check below draws 101 frames in a separate WebGL surface. It samples 38 residents, checks both palms through four parcel deliveries and measures 144 guarded and unguarded boxing contacts and 40 landings. It also tests spanner grip and clearance through four attacks and both dodge directions, conversation gaze, all six city wardrobe options, wheel and floor contacts in five vehicles, applause, 35 seated commuters and six rail or cab grips. The winter checks measure clearance between Ilie's hair and cap, compare his contacts with the courier rig, and verify sleeve coverage on both shopper meshes.

```js
await import('/tests/people/render.mjs').then(({ checkResidents }) => checkResidents())
```

The movement check measures horizontal slip of the same skinned sole vertex on consecutive frames within 20 mm of the ground. It tests five speeds for Ilie, all seven citizen bodies, a sprint reversal through the live simulation, idle foot placement and 280 gesture changes.

```js
await import('/tests/people/walking.mjs').then(({ checkMovement }) => checkMovement())
```

## Rebuilding the art

The TypeScript files in `scripts/people`, apart from `studio.ts`, are an offline recipe for the pinned [Ara 3D Gen source](https://github.com/olatunde85/3d-gen/tree/3f58a69b0832b07e298f2ca410179f4080657945). Run them inside that checkout. Its asset loader and character compiler supply the relative imports. Keep this toolchain in a separate directory. The commands below start in the game repository and use Node 24, npm and git. Downloading the MakeHuman source and clothing library requires several hundred megabytes. Clothes are hung by Blender's cloth solver, so `BLENDER` must point at a Python with the `bpy` 5.2 module.

```sh
game="$PWD"
studio="$(mktemp -d)"
git clone https://github.com/olatunde85/3d-gen.git "$studio"
cd "$studio"
git checkout --detach 3f58a69b0832b07e298f2ca410179f4080657945
npm ci --ignore-scripts --no-audit --no-fund
npm install --no-save --ignore-scripts --no-audit --no-fund \
  @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 \
  @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0 three-mesh-bvh@0.10.1
git clone --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman.git vendor/mh
git -C vendor/mh sparse-checkout set makehuman/data
git -C vendor/mh checkout --detach a8bc2d54ff0ac92e78ff71431b1023eda42bf482
./node_modules/.bin/tsx scripts/setup-assets.ts
mkdir -p scripts/people
cp "$game"/scripts/people/{bake,atlas,cast,kit,motions,drape}.ts "$game"/scripts/people/drape.py scripts/people/
./node_modules/.bin/tsx scripts/people/bake.ts "$game/src/models/people"
cd "$game"
node scripts/people/check.mjs
```

Append one or more cast names such as `Ilie Mara` to the bake command to rebuild those models only. The original [CC0 system archive](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip) had SHA-256 `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`. The library also obtains optional community packs. The game uses the core MakeHuman meshes, garments, hair and textures plus procedural surfaces. The walk and run data are retargeted from CMU. Their [terms](https://mocap.cs.cmu.edu/faqs.php) permit games and prohibit direct resale of motion data.

`cast.ts` defines body proportions, age and clothing. `kit.ts` builds the custom packs, work badges, scarves, straps and boot details in rig space. `atlas.ts` packs only visible skin UVs, garments and insignia into WebP atlases. It adds scuffs and facial weathering. `motions.ts` fits action poses and the steering wheel. `drape.ts` gives each garment enough cloth, lengthens sleeves and trouser legs, hangs them on the bare body in `drape.py` and carries the folds back with their shading. In `cuts`, `keep` holds on to the tailored shape of a lined jacket and takes only its creases. `bake.ts` turns every hem inside, samples ambient occlusion, adds facial and equipment motion, prunes static channels and compresses both detail levels with Meshoptimizer.

The second texture coordinate records surface classes and coat dye coverage. Its second component is 0 for fixed materials, 1 for dyed fabric and 0.5 for removable gear. Keep these values consistent with the material and seated geometry code in `src/models/people.ts`.

## Character texture quality

Call `setCastQuality(q)` after `preloadPeople()` and when changing graphics presets. Balanced and Cinema use the original images. Performance also swaps citizens for their distant bodies at 16 m instead of 21 m, which balances the finer close ones. It halves each dimension of cast maps larger than 1,500 pixels. For Ilie and Mara this changes each 3,072 px colour atlas to 1,536 px and each 1,536 px normal map to 768 px. The other ten cast members keep their original maps.

With both characters visible, those four RGBA textures and their mipmaps use about 30 MiB on Performance and 120 MiB on Balanced or Cinema. Each switch between sizes releases the previous GPU allocations. Existing outfits, new actors and distant meshes share the same texture objects. The first visit to Performance caches about 22.5 MiB of reduced image pixels in system memory alongside the decoded originals. Restoring detail needs no download or asset rebuild.

Run `node --experimental-transform-types --test tests/portrait-quality.test.mjs` to check the lazy resize path. On a fresh development page, this browser probe checks GPU texture lifetimes, coat and distance variants, and exact pixel restoration after repeated switches.

```js
await import('/tests/people/quality.mjs').then(({ checkCastQuality }) => checkCastQuality())
```

## Farul signal pistol

`makeSignalPistol()` in `src/models/signal.ts` returns the fictional Farul prop. Its root sits in the glove, with local −Z forward and +Y up. The street and eye rigs share the weathered enamel and steel geometry. The two main surfaces draw while equipped. A third surface follows the free hand during a change. The pistol, glove poses and extra meshes are created on first use.

Pass `signal: true` on Ilie to carry it low, `signalAim` to raise it, and `signalReload` as the remaining fraction of the 1.65 second change. The first-person rig reads the corresponding action fields directly. Both views keep the same public `emitter` object across equipment changes. Its origin follows the moving muzzle, even during the kick, and returns to the induction cuff when holstered.

Run `node --experimental-transform-types --test tests/signal-rig.test.mjs` to check material sharing, shot alignment and weapon changes. On a fresh development page the browser probe renders both views, measures the articulated thumb and forefinger against the moving flare, checks body clearance, and puts a wall in front of the camera in landscape and portrait.

```js
await import('/tests/people/signal.mjs').then(({ checkSignalRig }) => checkSignalRig())
```

## Shoe contact

Place a standing character’s root at the walking surface. Ilie’s free-play height and camera both use `boardRise` on the raised disco, reception and factory floors. The ring kit handles the painted canvas height itself. Send `immersion` or the swim or rowing pose in water, and `jump` in the air.

Each standing character uses one shared, depth-tested quad. Up to 10 m away, the shader follows both soles independently from heel strike through toe-off. Raising the heel softens that end of the contact while the ball of the foot can still bear weight. Street shoes flex at the toe joint. The court shoes and boxing boots use their own rigid outsole angles. Detail fades into the original body shadow between 10 and 18 m. Seated, reclining and fallen characters keep their own broader shadows.

On a development page, this probe checks the rendered mask under two dancers, a walker pushing off, an opaque obstruction and the distant cast. It also measures the skinned boots of Ilie and a patrol officer in guard.

```js
await import('/tests/people/ground.mjs').then(({ checkGround }) => checkGround())
```

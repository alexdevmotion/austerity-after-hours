# The Bucharest cast

The twelve local GLBs contain dressed bodies, complete skeletons and baked motion. The loader shares geometry, textures and keyframes between people. Each instance has its own bones, mixer and expression weights. One skinned surface draws each outfit. Beyond 21 metres the crowd switches to a second mesh with about 3,000 triangles, retaining the same rig and pose.

Call `await preloadPeople()` before constructing a scene. `makePerson(role, seed)` returns a root group at foot level, an animation function and the hand-mounted `emitter` transform. Forward is local −Z. Distance is in metres and time in seconds. The named builder with seed 28 is Mara. Other builders and citizens use a deterministic cast of seven residents with different scales and coat dyes.

`animate(time, speed, dance, carry, reaction, action)` samples the supplied game clock. The simulation owns horizontal movement, jumping height and vehicle transfers. The actor owns the stride, head and hand poses. `reaction` is the impact strength. The optional action fields accept these inputs.

| Field                    | Motion                                                                                 |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `jump`                   | Flight progress from takeoff to landing. Zero when grounded.                           |
| `punch`                  | Strike progress, extending at about 0.44 and returning by 1.                           |
| `aim`, `fire`            | Upper-body aim weight and a decaying flash impulse. Legs keep moving.                  |
| `pitch`                  | Camera elevation in radians. Positive angles point the Pulse down.                     |
| `strafe`, `forward`      | Signed local velocity in metres per second. Positive means right and ahead.            |
| `down`                   | Progress through the fall. Hold at 1 for the resting pose.                             |
| `seat`, `side`           | Seated blend weight. Use −1 at the left door and +1 at the right.                      |
| `doorPhase`, `doorAngle` | Transfer progress from 0 standing to 1 seated, and signed hinge yaw in radians.        |
| `vehicle`                | Fleet style ID for the door, seat and step dimensions. Defaults to the Builders Dacia. |

When aiming, Ilie's legs turn into the step and the spine compensates for that turn. His hands follow the camera while his head and torso share the change in pitch. The mixer can skip unchanged tracks, so the actor restores the original sampled pose before mixing each frame, including when paused.

Pass `Transfer.t` as `doorPhase` during the door movement and leave it undefined during the approach. The actor samples `Transfer.pose` with the car at the origin. Two-link inverse kinematics places the nearer hand at the latch before it moves to the interior pull. The leading foot lifts over the sill while the trailing foot supports the body's weight. Exit plays these targets in reverse. The truck cabs use an intermediate step and a partial reach to account for the longer climb. Crowd drivers use the same driving motion with tracks filtered to their available joints.

The seat pose follows the Dacia's wheel and floor. An alternate index buffer removes only the backpack and its harness at the seat. The Last Server follows the hands while carried and moves under the pack during a jump, strike or signal. The blue induction cuff is a fictional communication device.

## Asset checks

Run `node scripts/people/check.mjs` to validate the shipped geometry, surface channels, bone names, facial shapes and animation contracts without installing authoring dependencies. The regular TypeScript and Vite builds use only the generated files and Three.js. The portable build embeds the same GLBs and [asset credits](../public/people/NOTICE.txt).

## Rebuilding the art

The five TypeScript files in `scripts/people` are an offline recipe for the pinned [Ara 3D Gen source](https://github.com/olatunde85/3d-gen/tree/3f58a69b0832b07e298f2ca410179f4080657945). Run them inside that checkout. Its asset loader and character compiler supply the relative imports. Keep this toolchain in a separate directory. The commands below start in the game repository and use Node 24, npm and git. Downloading the MakeHuman source and clothing library requires several hundred megabytes.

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
cp "$game"/scripts/people/*.ts scripts/people/
./node_modules/.bin/tsx scripts/people/bake.ts "$game/src/models/people"
cd "$game"
node scripts/people/check.mjs
```

Append one or more cast names such as `Ilie Mara` to the bake command to rebuild those models only. The original [CC0 system archive](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip) had SHA-256 `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`. The library also obtains optional community packs. The game uses the core MakeHuman meshes, garments, hair and textures plus procedural surfaces. The walk and run data are retargeted from CMU. Their [terms](https://mocap.cs.cmu.edu/faqs.php) permit games and prohibit direct resale of motion data.

`cast.ts` defines body proportions, age and clothing. `kit.ts` builds the custom packs, work badges, scarves, straps and boot details in rig space. `atlas.ts` packs only visible skin UVs, garments and insignia into WebP atlases. It adds scuffs and facial weathering. `motions.ts` fits action poses and the steering wheel. `bake.ts` samples ambient occlusion, adds facial and equipment motion, prunes static channels and compresses both detail levels with Meshoptimizer.

The second texture coordinate records surface classes and coat dye coverage. Its second component is 0 for fixed materials, 1 for dyed fabric and 0.5 for removable gear. Keep these values consistent with the material and seated geometry code in `src/models/people.ts`.

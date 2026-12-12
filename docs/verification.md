# Build and play checks

The game runs locally in the browser. Simulation and regression checks used Node 24 and Chromium on Linux with software WebGL 2. Separate browser timing used Apple Silicon. Simulation time measures game progress. Frame-by-frame captures do not measure display performance.

## Campaign and city

- The [input-driven replay](playthrough.md) took 17,623 fixed steps, or 293.72 simulated seconds. It entered and left the Dacia twice, reached the five-star return with seven active pursuers, restored power on floor 01 of AFI Park 1 and took the lift back to the street. No detentions, 40.9% car integrity remaining. This is one scripted route through live traffic.
- Reloading the 13 campaign snapshots retained story order, health, vehicle state, alert level, signal and floor. The two free-roam snapshots cover the celebration and the return downstairs.
- The [city survey](city.md#check-the-routes) checked 3,671 city solids and 906 additional obstacles. All 115,909 lane probes were clear of fixed geometry. It found walkable approaches to the story objectives and six radio kiosks.
- A 900-second AFI simulation averaged 14.5 moving vehicles out of 20. A 420-second tram corridor simulation averaged 14.6. In these seeded runs traffic stopped at 623 and 283 red lights respectively, with no red entries and two prop contacts in each run. They exclude player interference and pursuit driving.
- The automated suite covers the campaign, recovery, contacts and damage, doors, active drivers, jumping, Pulse, keyboard and pointer bindings, radio relays, the circuit, vehicle rigs and 12 skinned characters. Run `npm test` from the repository root.

## Driving checks

- The entry sweep used a ring of approach points in five-degree increments, with a second pass blocking the driver door. All 1,532 plans with a clear path reached the seat. The truck walk around the bumper exposed a timeout, now based on progress toward the next waypoint.
- The driver handover check completed both approach sides across the ten civilian vehicles, then reloaded and got out. All eleven vehicles opened the AFI gate in separate collision tests.
- A second run tested immediate starts and 1.5- and 8-second delays for all eleven vehicles in Pursuit. The three vans began behind the player. No run lost over half a point of integrity in the first four seconds of accelerating straight ahead. Traffic farther along the road still requires steering.
- A garage drive preserved the exact campaign save across pause, page hide, return and reload. The two pursuit endings are tested independently.

## Browser checks

- Clicking the world captured the pointer without punching. Moving the mouse changed both camera angles. Opening the map released the pointer and cleared held keys. Jumping lifted the hero off the pavement. Attacking while aiming spent Pulse charge.
- The [standalone file](../play/Austerity.html) loaded from disk with no HTTP resource requests. The checks covered New game, Continue, the map, photo mode, pause, Garage, the ROMAN night drive, arrow controls and the cab camera. Continue, pointer lock and the map were also checked with the browser reporting offline. The standalone build exposes no development game object.
- The [sound demos](progress/blackout/) are in-engine stereo captures. Character dialogue is subtitled. Ministry loudspeaker lines use synthesized Romanian speech.
- In a running campaign paused at 64 km/h during the opening escape, a ROMAN drive followed by a Papuc drive returned to the same physics world. The simulation clock, state, checkpoint bytes and camera choice matched the values captured before opening the Garage.

## Device and memory checks

- On a MacBook Pro with an Apple M4 Max and 36 GiB memory, the first public fleet build (`0930964`) ran the Tico in muted Chrome 158 using ANGLE Metal. At 1512 × 900 and DPR 1, Balanced measured 59.8–60.0 FPS outside and 60.0 in the cockpit. Performance used a 1289 × 767 canvas and measured 60.0 FPS in each view. Median and 95th-percentile frame intervals were 16.7 and 16.8 ms after warmup. One 50 ms interval occurred during the first Balanced run. This headless test had a 60 Hz ceiling. Arrow Up reached 82 km/h, C changed the view, and clicking captured the pointer.
- On an 8 GB M2 Mac mini the first release started a Tico drive on Metal. Memory pressure rose during warmup, so timing stopped. No M2 frame rate was measured.
- A local allocation comparison followed the same path from the title into a Balanced Tico drive at 1512 × 900. With garbage collection requested, reported JavaScript heap dropped from 167.39 to 124.79 MiB. Estimated live buffer, texture and renderbuffer storage across the two WebGL contexts dropped from 441.49 to 355.36 MiB. The estimate tracks WebGL calls, approximates mip chains and excludes browser framebuffers, driver overhead and untracked allocations. These measurements do not establish total process memory or the impact on the Mac mini.

## Limits

The world uses rigid-body contacts on the street plane, with separate elevation tests for jumping, projectiles, line of sight and the office floor. Deformation and loose debris are visual approximations. The playable interior covers the lobby and first-floor workspace. Paper, glass fragments and other small dressing are decorative. The compressed street grid and vehicle specifications are tuned for this game.

[Rebuild captures and audio](progress/blackout/) · [Earlier prototype](progress/)

# Build and play checks

## Legends and realism

The build of 25 December 2026 passed TypeScript, 1,165 automated tests, 12 character rig checks and the production build. The [playthroughs](playthrough.md) use the city exported from the running game: 19,701 city solids and 906 further fixtures.

| Check | Result |
| --- | --- |
| [Both endings](scara-b.md) | Each run played from the bill to the street in 330.6 s and restored 18 checkpoints in fresh worlds, with the new driving. |
| Nine starts | Every start in **București ’89** was opened in Chromium on Performance, Balanced and Cinema and played for a moment. No WebGL error and no black picture. |
| Hagi, Nadia, the castle | Scripted players can win and lose each piece, leave it halfway and come back. A careful script beats Hagi in 14 of 40 rounds, scores a median of 9.0 to 9.6 on the beam and gets out of the castle on 11 of 12 first tries. |
| [Aboard the wreck](epava.md) | Scripted walks reach every deck and all eight finds. A gamepad can jump. |
| [Driving](driving.md) | Acceleration, braking and cornering are tested against the figures in the driving guide, dry and wet, for cars and lorries. |
| Impacts | Two bodies share a crash by their mass. Panels, glass, lamps, wheels and steering take damage where they were hit, and a wreck stays drivable or stops for the reason you can see. |
| Household and coast | The milk queue to the family portrait with the prize Dacia at 100%, both factory shifts, the concert, Ignat, the circus and the empties for a loaf. The seaside stay ends in Satul Nou with five stamps, 378 lei and an undamaged car. |
| Mountains | The rally Dacia crosses the whole pass in 6:17.73 against 33 oncoming vehicles and takes gold at 100% condition. The cable car, the rescue and the postcard end with 429 lei. |
| Street jobs | The taxi run takes 86.85 s and the video run 42.20 s with five police vehicles behind. The Dacia 1300 wins the five gates 5.50 s ahead of the state car, the Porsche 24.50 s ahead. |
| Night drives | The M3 rounds the outer circuit in 3:32.65, the Dacia 1100 in 4:08.02 and the Estafette in 4:21.25, all without a scratch. |
| Five-star chases | The Tico, ARO, DAC and Porsche each clear the roadblock and escape in 44 to 81 s. With the handbrake held, all four are caught. |
| Chase camera | No close-camera failures in 71,768 frames across 96 runs with the 48 civilian vehicles. |
| Routes | 115,909 lane probes, 240 direct starts and 192 passenger stops are clear. |

The offline file is 109 MiB, too large for GitHub, so the repository carries only the [zip](../play/Grand-Theft-Austerity.zip). Unpacked and opened from disk in Chromium with the network off, it reached the gymnasium in under a minute with no page error and no network request.

All pictures and films of this build were rendered in Chromium with software WebGL 2. Frame rate on a real graphics card, the feel of a gamepad, touch screens, sound by ear and native Mac or Windows playback remain unmeasured.

## Launch build · S-a dat apă!

The build of 24 December 2026 passed TypeScript, 896 unit tests, the audio and vehicle checks, 12 character rig checks, the production build and the single-file build. Vite flagged large JavaScript chunks. The [playthroughs](playthrough.md) use the city exported from the running game, with 12,753 city solids, 906 further fixtures and 1,818 camera obstacles.

All 24 scripted playthroughs passed, including the passbook and bottle returns, the extended night drives and the mountain return trip. The results below use simulated time and ordinary game inputs.

| Check | Result |
| --- | --- |
| [Both endings](scara-b.md) | Each run read the bill, stole the meter, found the pool, collected the signatures, finished the broadcast and returned to the street in 325.1 s. Each restored 18 checkpoints in fresh worlds. The patrol fired six times. |
| Walking directions | Reached Scara B from the service yard and bus stop, TVR from the flat and the AFI stop, then the Ministry from the fenced yard. Checked both banks at four fountains and all six relay sites. |
| [Costinești](holiday.md#costinești) | Found an unobstructed interaction position for all 95 beachgoers, 403 pieces of gear and 13 loose balls. Also exercised impacts, guest reactions, dedications, drinks, volleyball and dancing. |
| [Miliția](militia.md#on-patrol) | Checked an exposed target, a wall, a bystander, a dodge, vehicle damage and interrupted aim. Keyboard and virtual gamepad inputs both triggered a dodge. |
| Bâlea Lac | Keyboard and analog steering each cleared the 3.07 km ascent and seven gates flat out at an average 89 km/h, with 100% condition. With steering inputs updated only every 200 ms, the rally Dacia averaged 88 km/h on keys and 89 km/h on analog, still with no damage. The climb now holds the car back. Before the hill change the average was 110 km/h. |
| Full rally | On arrow keys and in traffic, the rally Dacia won gold on all four stages with 100% condition. The full crossing took 6:02.67 with 36 oncoming vehicles. |
| [Bears](holiday.md#urșii) | Standing still at the roadside, Ilie took the first swipe after 6 to 8 s and was down after 13 to 15 s, with one trailing bear rearing up to roar on the way. Salvamont picked him up with no stars. The [clip](progress/ursi/ursi.mp4) shows the bow, an attack and the spray, rendered frame by frame from the running game. |
| Free driving | The extended mountain replay drove the Dacia 1300 both ways in normal traffic with 184 oncoming cars and no damage. |
| Chase camera | No close-camera failures in 54,436 frames across 62 runs. |
| Five-star chases | The Tico, ARO, DAC and Porsche each cleared the roadblock once and escaped. Stopping with the handbrake led to detention in all four. The Tico also got caught after missing its turn. |
| Passbook | A pedestrian walked around the stopped Dacia at the coastal crossing. The 1,745 m drive home ended at the family portrait with 100% condition. |

### Menus, papers and failed starts

These ran in Chromium on Linux with software WebGL 2.

- Settings fit without cut-off values at 23 window sizes from 390 × 844 to 1920 × 1080. Narrow and portrait windows scroll to **Back**.
- With English subtitles on, the four newspapers, eight postcards, all four letters from Anica and the counters fit at 1280 × 720.
- With the main script blocked, the page says so and offers **Reload**. After a lost graphics context, **Esc** and **Resume** return to the same notice until the browser hands the context back.
- On the Cloudflare preview, all 110 files matched the local build. A first visit reached the street with 89 requests and 37 MB, no failed request and no other host.

### Sound, controls and street encounters

The portable ZIP contains the same HTML and start guide as the unpacked edition. All 14 audio banks are embedded once. The packed files contain 224 spoken cues and 58 [original programme extracts](recorder.md). Rebuilding the music, effects and dialogue from the offline masters reproduced all 12 MP3 and index pairs byte for byte.

In Chromium, a mouse click on **New story** captured the game canvas during loading. The map and pause menu released the pointer and returning to play captured it again. The stereo recording included Mama’s call, the hot water announcement and the original morning greeting. Taking the cruiser with **F** and tuning with **R** played Mihai Radu’s introduction after the pursuit warning. The browser reported no playback errors or HTTP requests.

In the running development game, a pedestrian and an inspector remained down at zero health for over 17 simulation seconds as reinforcements arrived. The dispatch test also moves the player beyond 100 m during an active pursuit and checks that fallen officers stay out of service. A separate crossing test checks that pedestrians can pass a stopped car without contact.

### Earlier browser checks

In Chromium on Linux, the standalone file loaded from disk with networking disabled. The player reached Mara with movement keys, used **E** to read and take the bill, reloaded into the meter mission and opened the map and pause menu. The title menu was measured with and without a save at 18 window sizes from 320 × 480 to 2560 × 1080. The game used zero HTTP resources.

For the closing scene, each run started from a dispatch-office checkpoint in a separate test profile. **E** opened the valve panel. **2** saved the 60 °C block circuit and **1** saved the 38 °C city circuit. Skipping with **Space** or a virtual controller trigger left Ilie standing at the console. Reloading restored the citywide result.

Chromium used software WebGL 2. Hardware frame rate, controller feel, physical vibration and native Mac or Windows playback remain unmeasured.

## Earlier build · București ’89

The local build used Node 24.21.0 and Chromium with WebGL 2 on Linux. TypeScript, 759 automated tests, 12 character rig checks, the production build and the standalone build passed. Vite reports two JavaScript chunks above its 500 kB advisory threshold. The single HTML file includes the artwork, geometry and audio and is about 56.4 MB.

### Playing through the city

These [input replays](playthrough.md#bucurești-89) use 60 physics steps per simulated second, the geometry exported by the browser and the normal traffic, pedestrian and pursuit systems. Times are examples for the routes the controllers drove.

| Route | Result |
| --- | --- |
| Alimentara to Satul Nou | 23,290 steps including the queue, the blackout and the battery radio, two shifts, four shops, 60 concert notes, Ignat, the circus and the passbook draw. The last drive covered 1,745 m in the prize Dacia. The family photograph completed at 100 health with 242 lei. |
| Costinești | 26,940 steps, 32 buoys, five holiday stamps, 323 lei, 100 health and 100% car integrity at Satul Nou. |
| Transfăgărășan | 54,474 steps, 12,126 metres driven, 1,038 metres on foot, four cable crossings, rescue, food, a postcard and Anica’s reply. 429 lei, 100 health and 100% car integrity. |
| PECO | Both deliveries reached their stops at 100% integrity. The net fees were 115 and 130 lei after fuel. |
| Magistrala II | Six train segments, four returned objects, one bus fare and one metro fare. The wallet went from 75 to 205 lei. |
| Boxing | Repeated light strikes and repeated heavy strikes both lost. The winning run in each camera view used three guard breaks and five parries and paid 125 lei. |
| Portul Liber | Nine shots across three different emitters lit 15 speakers in each camera view. |
| Police vehicles | The opening cruiser took 2.87 seconds from one **F** to driver control. The Ministry van took 3.83 seconds. The moving approaches started at 12 and 30 km/h. |
| Circuit | The M3, 1100 and Estafette each reached all 32 gates at 100% integrity with 28 moving cars. |
| Campaign | 18,972 steps, zero detentions, 13 checkpoints restored in fresh physics worlds and a return to the street after liberation. |

The five-star replay still requires a clean pass, a search, a working car and an escape. On the final approach its driver holds the same 35 m/s ceiling used on the first boulevard and brakes before the Palace steps. Moving a cone out of the kerb lane exposed a patrol that repeatedly ran under the DAC’s tailgate. It now brakes behind a fast lorry and can approach again. A stationary truck is still vulnerable.

| Vehicle | Escaped | Detained after stopping |
| --- | ---: | ---: |
| Daewoo Tico | 25.02 s | 15.48 s |
| ARO 244 | 29.43 s | 15.72 s |
| DAC 26.280 | 40.75 s | 14.27 s |
| Porsche 911 Turbo | 25.83 s | 18.77 s |

The missed turn also ended in detention. A separate [camera replay](playthrough.md#check-the-chase-camera) checked 54,485 frames in 62 runs against 1,818 overhangs. The automatic lift kept the camera above the test’s minimum distance in all 62 runs.

### Street and browser checks

- The [city survey](city.md#check-the-routes) covered 12,475 city boxes and 906 interior and fixed obstacles. It cleared 115,909 lane probes, 155 direct starts and 124 passenger stops. The scenery test exercised 7,360 breakable assemblies.
- Three simulated minutes each at AFI and the tram crossing produced 129 and 132 traffic-light stops, with no settled-red entries or hard collisions in either run. These checks cover undisturbed traffic. With the player at the wheel, crashes, knockdowns and damage remain possible.
- The [game gallery](progress/bucuresti-89/) includes frames from the standalone file with HTTP and HTTPS blocked. The queue, the nine-lei receipt, the cruiser and the Ministry van each ran with zero HTTP resources. The driving checks include the dashboard view and the siren on both stolen vehicles.
- In the offline build, the sixth starting point led to the A.C.R. clerk and timed rally start. Opening the fifth then reached Nadia’s working B.T.T. counter. Both ran with the network disabled and no WebGL errors.
- Local development checks covered both camera views, the apartment blackout, both sets of eight photo prints, rotation of the four personal frames and a mailed print that survives a retake, plate-based delivery routes, all four metro interiors, a train journey, the costume preview and the family photograph. Some checks set up the player or the clock directly. Others used keys, pointer input and simulated controller reports. Timed browser checks advanced frames explicitly.
- A Web Audio analyser picked up all five music settings and the shortwave bulletin on the Gloria in apartment 16. The seventh button silenced it. Captions advanced on mute and held their place on pause. The 20:39 power cut left the radio running.
- A [virtual standard controller](gamepad.md) exercised the menus, map, food, shopping, driving, first-person combat, photo mode, the workbench and the concert. Pausing and disconnecting during work and music preserved progress. Reconnection required neutral controls before resuming.

The browser used software rendering. The fixed-step replays and [edited reel](progress/bucuresti-89/Bucuresti-89.mp4) do not measure interactive frame rate on a gaming PC or Mac. Physical controller feel, hardware vibration and native-speaker review of the synthetic performances remain unverified. These checks cover local files. The hosted version has its own release history.

## Previous builds

The counts, hardware measurements and captures below describe earlier maps and fleets.

### At the AFI lights

- The [two-sided replay](playthrough.md#take-a-car-at-the-afi-lights) starts in the original yellow 1300, walks to a red light and takes a Daewoo Tico. Both approaches ended at 48 km/h with two stars and three pursuers. The [15-second clip](progress/doors/) shows the passenger-side approach.
- The door tests cover 44 empty-car approaches across 22 vehicles. They block the closer door, follow the route to the other side, then block both doors. A separate set checks the left-side pull from both sides of all 21 occupied models, including rotated trucks.
- The interruption cases cover cancelling on foot, losing the approach to a moving obstacle and side impacts before and after the driver's feet reach the pavement. The campaign replay still finished in 18,591 steps and restored all 13 checkpoints.
- At the AFI lights, a Volga behind the Tico pushed the camera close enough to hide Ilie for 26 simulation steps. The camera now checks the gap before turning. The same approach stayed clear in WebGL. The automated test puts a Volga and a DAC behind the Tico in turn.
- The standalone game opened from disk with HTTP and HTTPS blocked. With the browser reporting offline, **→ + F** exited the original yellow 1300 on the right, **F** re-entered and **↑** accelerated to 35 km/h. The browser reported zero HTTP resources and no WebGL errors.
- The release passed 217 tests, 12 character rig checks, TypeScript, the production build and the standalone build.

## Marginea orașului

The Marginea orașului checks used Node 24 and geometry exported by a local Chromium WebGL 2 build on Linux. The local browser used software rendering. Times below measure simulation progress. The [gameplay reel](progress/fringe/Marginea-Orasului.mp4) uses scripted cameras and fixed steps, so its frame rate is independent of real-time performance.

## Outskirts and breakage

- The [scenery sweep](city.md#check-the-routes) tested 3,675 shapes in 3,544 assemblies. A Dacia starting at 25 m/s dislodged 3,516. The other 28, including raised stair fittings and furniture upstairs at AFI, were reached with strikes on foot. Each trial starts near its target with neighbouring collision shapes present. This checks local access and detachment.
- The sweep includes all 1,164 trees, 864 road lamps, 162 other poles and 324 signals. A separate browser stress test broke the whole set plus the campaign server in a single frame. All 5,545 affected mesh sections moved or disappeared, including 613 wire sections. Reload restored every sampled position and normal with zero mismatches.
- The river tests cover all nine dry decks, entering and reversing out of the shallows, resuming a save midstream and recovery with a blocked landing site. A separate browser check tracked the driver and vehicle through a splash, submersion and tow. The height of the driver's seat relative to the chassis stayed constant.
- Navigation tests cover road and trail pins, the two river mouths, short routes around the bank and the Palace frontage. Player collision and the map use the same shoreline function.
- A second sweep started each of the 22 vehicles from rest in the right lane on all 36 outbound roads with the surrounding scenery present. All 770 drives along the 35 open roads crossed the old boundary, entered water and returned to clear, dry ground. On the central northern approach, all 22 vehicles met the Palace staircase.
- In the standalone file with the browser offline, an ARO 244 pinned the northwest trail. The distance fell from 710 to 704 metres under arrow input. The handbrake brought the car to a stop and right-click cleared the pin. The browser reported zero HTTP resources and no WebGL error.

## Campaign and city

- The [input-driven replay](playthrough.md) took 18,591 fixed steps, or 309.85 simulated seconds. Ilie entered and exited the Dacia twice, reached a peak of nine pursuers, restored power on floor 01 of AFI Park 1 and took the lift back to the street. He ended with 100 health, 100% car integrity and no detentions. This is one scripted route through live traffic.
- Reloading all 13 campaign snapshots retained story order, health, vehicle state, alert level, signal and floor. The two free-roam snapshots cover the celebration and the return downstairs.
- The [city survey](city.md#check-the-routes) checked 4,640 city solids and 906 additional obstacles. All 115,909 lane probes were clear of fixed geometry. It found walkable approaches to the story objectives, six radio kiosks, five jobs, eight tapes and the projection booth. It also checked all 110 vehicle and quick-start pairings and 88 combinations of vehicle and taxi stop.
- Over 180 simulated seconds beside AFI, an average of 15.8 of 21 cars were moving. A second 180-second run on the tram corridor averaged 15.4. The drivers stopped 126 and 123 times respectively. Both runs had zero red-light entries or collisions with traffic, pedestrians or fixed obstacles. The tram run recorded one contact with a loose prop.
- `npm test` passed 208 tests and 12 skinned character checks, including controls, active drivers, police, props, archive recovery, the projector, the Palace stairs and the projection volume.

## Live checks and follow-up

- On the public build at `baf1d7b`, a fresh campaign captured the mouse, released it with the map open, accepted and cleared a trail pin, and resumed after a Garage drive. A Porsche leaving the rally start reached 207 km/h, broke roadside scenery, stalled against a shop and attracted patrols on foot. After repair it reached Triaj and backed into the water. The tow returned the car to the bank with the campaign checkpoint intact. The [live screenshots](progress/fringe/#live-drive) show this session.
- Backing in exposed an incorrect steering hint. The subsequent fix samples the bank ahead and behind the car before suggesting a direction. The tests drive out of the shallows in both gears and check the prompt on a sideways slide. In the [offline retest](progress/fringe/#backing-into-lunca-de-sud) an ARO reversed from AFI into the southern reservoir. The prompt said to drive forward. Following it got the car back on the track without a tow, with no HTTP requests or WebGL errors.
- A separate headless Chrome 158 run on an M4 Max used hardware ANGLE Metal at 1512 × 900, DPR 1 and Balanced. The ARO pursuit ran at 60 FPS over 7.016 s outside and 3.017 s in the cockpit, with 16.7 ms p95 animation frame intervals in both views. The exterior run accelerated to 67 km/h in 2.496 s. The cockpit sample was nearly stationary and excluded the first 414 ms of the transition. These short samples do not establish Retina or sustained performance.
- In build `7fcde23` the M4 Max backed the ARO down to Lunca de Sud. The warning appeared after 20.884 seconds and the tow after 23.070 seconds. This run recorded 59.77 FPS on the road and 60.00 FPS by the water at 1512 × 900, DPR 1. One 83.4 ms frame spanned the first splash. The follow-up primes the effect during startup. A local WebGL check confirmed that triggering the 156-instance splash reused an existing shader program and let the instance count return to zero.
- After crashing through the AFI barrier the ARO stopped against the shops opposite. Holding **B** exposed the inside of a cornice. The [camera fix](progress/fringe/#across-from-afi) adds 1,479 overhead bounds while leaving all 4,640 physical shapes unchanged. The [full camera replay](playthrough.md#check-the-chase-camera) covers 38,824 ticks in 44 pursuits. With fixed pitch the view shortened below 36% of its usual distance for 4,379 ticks. With automatic lift it stayed above that threshold throughout. The largest change in pitch was 3.75 degrees in one tick.

## Planul cincinal

| Scripted job | Score or time | Result |
| --- | ---: | --- |
| Logan · Ultima tură | 163 lei | 66.95 seconds, all three passengers, 100% car integrity |
| M3 E30 · Caseta cu probă | 42.32 s | Three copies, 71.06% tape, five stars to zero |
| Dacia 1300 · Raliu | 49.33 s | Beat the state ghost by 7.67 s |
| 911 Turbo · Raliu | 36.98 s | Beat the state ghost by 20.02 s |

[Reproduce these runs](playthrough.md#street-jobs). The timers start on launch. Each run also includes a 1.5-second setup. The game used the same saved split times and trajectory when reloading the ghost.

In a local development browser I entered the missing words and switch positions through game methods, replayed the recorded driving inputs, and placed Ilie at each tape for the interaction tests. The same profile reloaded with all five records, eight tapes, three rumours and a 1,110-number ghost. The map delivered a Porsche, **F** opened its door and seated the driver, and the portable receiver tuned to Radio 89,9. At the Palace I used actual arrow keys to synchronise the projector, changed tapes, checked that the film continued from street level, and found the new window sign in Lipscani. See [screenshots 44–65](progress/plan/).

The standalone file ran from disk with the browser offline. I selected job 03, changed the car to the Porsche, started with **E**, accelerated with the up arrow, and abandoned the run from the map. The test drive created no campaign save. In another session I paused at the opening objective, completed the press job with key input, ended the drive and resumed. The archive stamp appeared in the story map and the stored campaign was unchanged. I then clicked the twelve switches in order. Reloading the offline file displayed Continue and the two completed annexes. No HTTP resources or development game global were present.

## Five-star pursuit

The [pursuit controller](playthrough.md#five-star-pursuit) started behind the same five-unit formation with a fixed launch delay. In all four escape runs the radio warned of a moving roadblock in advance, the reserve pair joined the pursuit, the vehicle made one clean pass through the open lane and patrols entered a search. Peak patrol speed was 136 km/h. A ninth run missed the turn in the Tico and ended in detention after 12.22 seconds.

| Five-star start | Escaped after a right turn | Detained after braking |
| --- | ---: | ---: |
| Daewoo Tico | 25.02 s | 15.48 s |
| ARO 244 | 31.98 s | 15.72 s |
| DAC 26.280 | 38.05 s | 14.27 s |
| Porsche 911 Turbo (930) | 25.73 s | 18.77 s |

The [camera replay](playthrough.md#check-the-chase-camera) with the original physics geometry compared fixed pitch and automatic lift on 38,824 ticks in 44 fresh pursuits. The view shortened below 36% of its normal distance on 3,904 ticks at fixed pitch and zero with automatic lift. The largest automatic pitch change was 3.75 degrees in one tick. The sightline test ignores people and the player's own car.

## Earlier releases

The checks below are historical observations from the earlier fleet and Canal 0 builds.

### Driving checks

- The entry sweep used a ring of approach points in five-degree increments, with a second pass blocking the driver door. All 2,252 plans with a clear path reached the seat. The truck walk around the bumper exposed a timeout, now based on progress toward the next waypoint.
- The driver handover check completed both approach sides across the fifteen civilian vehicles, then reloaded and got out. All sixteen vehicles opened the AFI gate in separate collision tests.
- All 20 ambient car meshes matched their assigned registration. Both rendered bumper ends were within 4 cm of their collision bounds, including the repeated registrations at the end of the pool.
- A separate 48-run sweep took all 16 vehicles straight ahead with immediate, 1.5-second and 8-second launches. Each started with all five police vehicles behind it. With an immediate launch, the first patrol car caught the DAC at 1.95 seconds and the ROMAN at 2.07 seconds. A straight line through the next intersections can end in a civilian collision.
- The two-star approach test reproduces a patrol coming up behind a stopped car as the player takes the wheel. The patrol brakes before contact and still builds detention pressure. Separate physical tests cover external impacts during door movement.
- A normally spawned Dacia Nova knocked Ilie down outside AFI in a browser replay. The camera followed the fall, the car passed, health fell from 100 to about 62, and sprinting worked again after recovery. In a separate replay, a Trabant hit a walker, took front damage, scattered the crowd and triggered a two-star response.
- A garage drive preserved the exact campaign save across pause, page hide, return and reload. The two pursuit endings are tested independently.

### Browser checks

- Clicking the world captured the pointer without punching. Moving the mouse changed both camera angles. Opening the map released the pointer and cleared held keys. Jumping lifted the hero off the pavement. Attacking while aiming spent Pulse charge.
- The standalone file loaded from disk with no HTTP resource requests. The checks covered New game, Continue, the map, photo mode, pause, Garage, the ROMAN night drive, arrow controls and the cab camera. Continue, pointer lock and the map were also checked with the browser reporting offline. The standalone build exposes no development game object.
- The [sound demos](progress/blackout/) are in-engine stereo captures. Character dialogue is subtitled. Ministry loudspeaker lines use synthesized Romanian speech.
- In a running campaign paused at 64 km/h during the opening escape, a ROMAN drive followed by a Papuc drive returned to the same physics world. The simulation clock, state, checkpoint bytes and camera choice matched the values captured before opening the Garage.
- In a manual-frame browser replay the ARO 244 escaped in 21.53 s. Enter gave the player another intact ARO with a zeroed clock, five stars and a clear road ahead. A subsequent detention left the best time in the Garage and the campaign save unchanged.
- The ARO also started from the portable file in a disconnected browser. The browser reported zero HTTP resources. Pointer lock, arrow acceleration, cockpit view, pause and exit worked.
- The Garage was exercised at 1512 × 900, 1280 × 720, 1072 × 645, 1024 × 768, 844 × 390 and 430 × 932. The selected ARO remained visible while resizing. Gameplay still requires a keyboard.

- On the public 16-car release (`8588626`), a fresh story captured the pointer and fired a Pulse from 12 to 11 cells. The map released the mouse, and reload showed Continue. Every vehicle rendered in the garage. A live ARO pursuit ended in detention after 11.65 s. Enter reset the five-star timer and speed, with the campaign save unchanged.
- In an isolated browser the same release loaded the lift checkpoint exported by the full replay. Keyboard input moved Ilie through the lobby to floor 01 and restored power. The celebration played, the lift returned to street level, and the saved free-roam stage survived reload.

### Device and memory checks

- The 16-car build (`8588626`) ran an ARO 244 five-star pursuit in muted headless Chrome on the M4 Max using ANGLE Metal, Balanced and a 1512 × 900 canvas at DPR 1. The exterior measured 60.00 FPS for 7.016 s and the cockpit measured 60.00 FPS for 5.016 s after a 405 ms transition. The median and p95 frame intervals were 16.7 ms in each view. ArrowUp reached 67 km/h in 2.5 s. Pressure stayed normal. The browser required focus emulation on retry, logged display-link errors and rejected pointer lock in this run. Retina was skipped. This measurement predates the follow camera adjustment.

- On a MacBook Pro with an Apple M4 Max and 36 GiB memory, the first public fleet build (`0930964`) ran the Tico in muted Chrome 158 using ANGLE Metal. At 1512 × 900 and DPR 1, Balanced measured 59.8–60.0 FPS outside and 60.0 in the cockpit. Performance used a 1289 × 767 canvas and measured 60.0 FPS in each view. Median and 95th-percentile frame intervals were 16.7 and 16.8 ms after warmup. One 50 ms interval occurred during the first Balanced run. This headless test had a 60 Hz ceiling. Arrow Up reached 82 km/h, C changed the view, and clicking captured the pointer.
- The wet-road build (`f480355`) measured 60.00 FPS driving and 60.00 FPS after switching cameras in the same Tico test at DPR 1. The p95 intervals were 16.7 and 16.8 ms, respectively. A Retina attempt stopped at a memory warning. Another Retina attempt in the campaign ended after a Chrome display-link error and target crash. Neither supplied valid frame times. These timings predate the 16-car expansion.
- On an 8 GB M2 Mac mini the first release started a Tico drive on Metal. Memory pressure rose during warmup, so timing stopped. No M2 frame rate was measured.
- A local allocation comparison followed the same path from the title into a Balanced Tico drive at 1512 × 900. The 16-car build releases the garage's copy of the plate and lettering sheet before driving. The cabin, chase view and showroom retain full-resolution lettering.

| Local Chrome with SwiftShader | JS heap after GC | Estimated live WebGL allocations |
| --- | ---: | ---: |
| First fleet | 167.39 MiB | 441.49 MiB |
| Wet roads | 124.79 MiB | 355.36 MiB |
| 16 vehicles, before releasing the lettering sheet | 143.39 MiB | 385.48 MiB |
| 16 vehicles, after | 143.37 MiB | 362.82 MiB |

The estimate tracks buffer, texture and renderbuffer calls across both WebGL contexts, approximates mip chains and excludes browser framebuffers, driver overhead and untracked allocations. These measurements do not establish total process memory or the impact on the Mac mini.

## Limits

The world uses rigid-body contacts on the street plane, with separate elevation tests for jumping, projectiles, line of sight and the office floor. Deformation, loose debris and knockdown poses are approximations. Broken poles and ambient damage reset when a fresh game world loads. The story checkpoint, current car damage and approved forms persist in campaign saves. A partial street job restarts after reloading. The [outing checkpoint](life.md) is separate. Walkable interiors include the office, shops, factory, apartment, circus and metro. Many other buildings have only exterior detail. Paper, glass fragments and other small dressing are decorative. The compressed street grid and vehicle specifications are tuned for this game.

[Rebuild captures and audio](progress/blackout/) · [Earlier prototype](progress/)

# Populated campaign replay

Export the running development build’s city boxes using the [city survey instructions](city.md#check-the-routes). Use the same checkout for the export and the replay. Run this from the repository root with Node 24 and the project dependencies installed.

```sh
node --experimental-transform-types scripts/city/playthrough.mjs /tmp/after-hours-solids.json
node --experimental-transform-types scripts/city/playthrough.mjs /tmp/after-hours-solids.json --block
node --experimental-transform-types scripts/city/heist.mjs /tmp/after-hours-solids.json
```

The script starts a fresh game with the exported geometry, AFI Park 1 interior, traffic, pedestrians, cargo and police. It steps the simulation at 60 Hz. A controller faces waypoints, holds sprint or arrow-up, applies the handbrake and uses the normal interact, vehicle and car-call actions.

The run reads the bill, removes the meter and compares its number against the roll. It enters and leaves the Dacia twice, escapes the pursuit, takes the bus, collects the signatures, tunes three feeds and shelters behind TVR through the broadcast. The return under five stars ends at the gate. Ilie takes the lift, selects a water circuit and walks back outside. The default chooses the city. Pass `--block` for Scara B. Detention and recovery remain active. Each saved checkpoint is loaded into a fresh physics world to check for changed state, overlap and drift.

The separate `heist` run follows the floating marker on every tick. It walks to the block from the service yard and bus stop, signs all three floors, and follows both approaches to TVR and the exit to the Ministry. It also checks the interaction on each of the eight bankside approaches and all six relay kiosks. This isolates navigation from the five-star pursuit.

## București ’89

The same export drives the household, transit, combat and police checks.

```sh
for run in household sunday metrou night night-drive patrol capital-traffic litoral resort-traffic carpati mountain-traffic shot-geometry
do
  node --experimental-transform-types "scripts/city/$run.mjs" /tmp/after-hours-solids.json || exit 1
done
```

- **household** follows the milk queue through the flat, the television outage, music and shortwave on the Gloria, both factory jobs, the shops, a concert, Ignat, the circus and the family trip. Use `book` as a final argument to start the shorter passbook replay. Use `glass` to leave a bag in line, exchange six empties for a loaf, return to the same queue and collect all twelve carriers on foot and by bus. The final cash receipt is checked against the fares and the remaining glass.
- **litoral** completes the seaside stay, water races, dance, volleyball, three chess problems and the drive back to Satul Nou.
- **carpati** drives the pass, takes the cable car both ways, finds the hikers, calls in the rescue and brings a postcard back to Scara B. **resort-traffic** and **mountain-traffic** check the two summer road networks.
- **shot-geometry** verifies the on-foot line of fire over the bonnet of the car outside AFI.
- **sunday** takes the two deliveries from the filling station, checks both number plates and accounts for fuel and damage.
- **metrou** boards trains, changes direction, returns four lost items and checks the balance after fares and rewards.
- **night** tests how the three boxers respond to an idle player, repeated quick strikes or repeated heavy blows. It also checks a timed guard and counter strategy and all three waves of the sound wall in both camera modes.
- **night-drive** covers the outer circuit and the Ministry van escape. **patrol** takes both kinds of occupied police vehicles from rest and on the move.
- **capital-traffic** exercises the outer districts with live traffic and pedestrians.

These are fixed-step simulation checks. The [game gallery](progress/bucuresti-89/) and [build notes](verification.md) describe what was also checked in the browser.

## Take a car at the AFI lights

```sh
node --experimental-transform-types scripts/city/takeover.mjs /tmp/after-hours-solids.json
```

The replay leaves the Scara B 1300 at the Garage start, sprints to the intersection and takes a Tico stopped at the red light. It runs once from each side. The driver must clear the left door and flee before Ilie can drive away. The replay checks the door and contact sounds in order, two stars and an active pursuit.

## Five-star pursuit

Use the same geometry for the pursuit controller.

```sh
node --experimental-transform-types scripts/city/pursuit.mjs /tmp/after-hours-solids.json --trace
```

The controller samples the road and heading ten times a second and uses the arrow keys and handbrake. It takes the first right in a Tico, ARO, DAC and Porsche. Each driver steers through the announced gap in a moving roadblock. Each vehicle has to escape the search, then get caught on a second run with the handbrake held. A ninth run overshoots a turn and tests whether the officers can follow the Tico onto a forecourt. The test checks the five-car starting formation, alert changes, continuous patrol movement, detention pressure and both results. It fails on any story save from the Garage.

## Street jobs

```sh
node --experimental-transform-types scripts/city/plan.mjs /tmp/after-hours-solids.json
```

Four controllers start at their job locations and drive with the same keys as the player. The Logan has to board three fares and reach all four bays. The M3 must reach three copy gates with a surviving tape, face five stars and escape the search. Both the Dacia 1300 and the Porsche must finish the five-gate rally ahead of the state pace car. Loading a new archive must recover its ghost and split times.

Add `--trace` to see the run and `--record=/tmp/after-hours-replays` to write the inputs and camera reference points. The timings are simulation results. See the [release checks](verification.md) for what was played in Chromium.

## Check the chase camera

For the full camera test, run this in the developer console of a local game and save the clipboard as `/tmp/after-hours-overhangs.json`. These camera bounds cover shop awnings, cornices, balconies and projecting signs above the walkable pavement. Omit the second JSON file to check the original route with physics geometry alone.

```js
copy(JSON.stringify(window.game.city.overhangs.map(b => [...b.min.toArray(), ...b.max.toArray()])))
```

```sh
node --experimental-transform-types scripts/city/camera.mjs /tmp/after-hours-solids.json /tmp/after-hours-overhangs.json
```

Each of the 48 civilian cars starts a fresh pursuit twice. After 1.5 seconds on the grid the driver accelerates for 30 or 110 ticks and applies the handbrake. Two cameras observe the same car for up to 15 seconds or until the pursuit ends. Both retract in front of obstacles. The automatic one can also rise over traffic and along a wall. The test counts ticks below 36% of normal camera distance, checks the sightline against the physical scene and records the largest change of pitch.

## Diagnose a changed route

Capture a trace before changing the simulation. Repeat the command with a second filename after the change, refreshing the city export if its layout changed.

```sh
node --experimental-transform-types scripts/city/playthrough.mjs /tmp/after-hours-solids.json --trace > /tmp/before.log
node --experimental-transform-types scripts/city/playthrough.mjs /tmp/after-hours-solids.json --trace > /tmp/after.log
diff -u /tmp/before.log /tmp/after.log | head -80
```

Trace lines include the tick, next waypoint, driver actions, tuning attempts and a sample every two simulated seconds. Look for the first changed positions or impacts. The opening delay and ordered route coordinates live in the script. A timeout can indicate a new traffic pattern, a collision or a genuine mission blocker. Check the surrounding route before changing the timing.

This is one seeded, input-driven route through the simulation. Browser input mapping, visuals, sound, frame rate, alternate routes and the optional activities need separate checks.

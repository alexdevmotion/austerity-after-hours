# Populated campaign replay

Export the running development build’s city boxes using the [city survey instructions](city.md#check-the-routes). Use the same checkout for the export and the replay. Run this from the repository root with Node 24 and the project dependencies installed.

```sh
node --experimental-transform-types scripts/city/playthrough.mjs /tmp/after-hours-solids.json
```

The script starts a fresh game with the exported geometry, AFI Park 1 interior, traffic, pedestrians, cargo and police. It steps the simulation at 60 Hz. A controller faces waypoints, holds sprint or arrow-up, applies the handbrake and uses the normal interact, vehicle and car-call actions.

The run checks each story checkpoint in order. It enters and leaves the Dacia twice, escapes the pursuit, tunes all three frequencies, shelters behind TVR through the broadcast, returns under five stars, opens the gate on foot, restores power on the first floor and walks back outside. The normal detention and recovery mechanics remain active. The script prints stage, location, health, vehicle integrity, peak pursuer count and detentions. It then reloads each checkpoint in a fresh physics world, compares the full save and checks for overlaps and unexpected movement.

## Five-star pursuit

Use the same geometry for the pursuit controller.

```sh
node --experimental-transform-types scripts/city/pursuit.mjs /tmp/after-hours-solids.json --trace
```

The controller samples the road and heading ten times a second and uses the arrow keys and handbrake. It takes the first right in a Tico, ARO and DAC. Each vehicle has to escape the search, then get caught on a second run with the handbrake held. A seventh run overshoots a turn and tests whether the officers can follow the Tico onto a forecourt. The test checks the five-car starting formation, alert changes, continuous patrol movement, detention pressure and both results. It fails on any story save from the Garage.

## Check the chase camera

```sh
node --experimental-transform-types scripts/city/camera.mjs /tmp/after-hours-solids.json
```

Each of the 16 cars starts a fresh pursuit twice. After 1.5 seconds on the grid the driver accelerates for 30 or 110 ticks and applies the handbrake. Two cameras observe the same car for up to 15 seconds or until the pursuit ends. Both retract in front of obstacles. The automatic one can also rise over traffic and along a wall. The test counts ticks below 36% of normal camera distance, checks the sightline against the physical scene and records the largest change of pitch.

## Diagnose a changed route

Capture a trace before changing the simulation. Repeat the command with a second filename after the change, refreshing the city export if its layout changed.

```sh
node --experimental-transform-types scripts/city/playthrough.mjs /tmp/after-hours-solids.json --trace > /tmp/before.log
node --experimental-transform-types scripts/city/playthrough.mjs /tmp/after-hours-solids.json --trace > /tmp/after.log
diff -u /tmp/before.log /tmp/after.log | head -80
```

Trace lines include the tick, next waypoint, driver actions, tuning attempts and a sample every two simulated seconds. Look for the first changed positions or impacts. The opening delay and ordered route coordinates live in the script. A timeout can indicate a new traffic pattern, a collision or a genuine mission blocker. Check the surrounding route before changing the timing.

This is one seeded, input-driven route through the simulation. Browser input mapping, visuals, sound, frame rate, alternate routes and the optional activities need separate checks.

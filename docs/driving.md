# How the cars drive

The car you sit in has four wheels on springs, tyres that can only do so much at once, an engine with a torque curve and a gearbox. Four keys are still enough. Everyone else on the road gathers speed no faster than their own engine allows.

## What to feel for

- A Dacia pushes wide when you ask too much. Lift off, wait for the nose and turn again.
- A Lada or a Volga lets its tail go in the wet. Hold the throttle and steer into the slide.
- The Porsche 911 Turbo swings its tail if you lift in the middle of a bend. Brake before it, then stay on the power.
- A Citroën 2CV or a Renault 4 leans over like a boat and hangs on.
- A lorry needs about 60% more road to stop than a car, and brakes on a wet hill long before the bend.
- Tap **Space** with the wheel turned to bring the tail round. Hold it and the rear wheels lock.
- Grass, gravel, snow and rain each take a share of the grip. One wheel on the kerb works one spring.

## Road test

Level dry road, full pedal, driver aboard. Top speeds are those in the [garage](fleet.md). Seconds, metres and g.

| Car                     | 0–50 km/h |    0–100 km/h | 50–0 dry | 100–0 dry | 100–0 wet | Cornering |
| ----------------------- | --------: | ------------: | -------: | --------: | --------: | --------: |
| Dacia 1300              |       5.4 |          18.1 |       14 |        52 |        70 |      0.72 |
| Dacia 1310 A.C.R.       |       3.3 |           8.8 |       12 |        45 |        48 |      0.93 |
| GAZ-24 Volga            |       5.3 |          16.8 |       14 |        53 |        70 |      0.71 |
| ARO 244                 |       6.5 |          24.2 |       14 |        53 |        65 |      0.70 |
| Lada 2105 VFTS          |       2.8 |           7.2 |       12 |        45 |        47 |      0.95 |
| BMW M3 E30              |       3.0 |           7.6 |       12 |        45 |        52 |      0.94 |
| Porsche 911 Turbo (930) |       2.5 |           5.7 |       13 |        46 |        54 |      0.90 |
| Trabant 601             |       7.6 | 19 to 80 km/h |       14 |        52 |        69 |      0.71 |
| ROMAN 8.135 F           |      14.5 | 39 to 80 km/h |       22 |        83 |        83 |      0.61 |

The figures come from the same code as the game. The [dynamics tests](../tests/dynamics.test.mjs) hold them against period road tests and check that a car at rest stays put on a slope, never gains energy and costs well under a fifth of a millisecond per step.

## Where it lives

- `src/dynamics/specs.ts` has one row per vehicle: power, weight distribution, springs, bars, tyres, brakes and the period figures it is tuned to.
- `src/dynamics/vehicle.ts` runs eight small steps per tick: springs and dampers, load on each tyre, grip shared between braking and cornering, differentials, engine and brakes. Planck still owns the position and every contact.
- `src/dynamics/pilot.ts` turns four keys into a pair of hands and feet: smooth steering, braking at the limit, a foot that eases off a spinning wheel and a correction once the tail is out.
- `src/dynamics/pull.ts` gives traffic, patrols and hills the pull of the same engines.
- `src/models/vehicles/ride.ts` puts the body and wheels where the springs are. `src/render/marks.ts` and `src/audio/tyres.ts` draw and voice the same four tyres.

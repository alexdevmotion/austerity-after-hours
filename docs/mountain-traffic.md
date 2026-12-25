# Driving the Transfăgărășan

See [how the cars drive](driving.md) for the springs, tyres and road-test figures.

The pass carries two-way traffic between the western and northern avenues. At the gate, dam, summit, falls and village, the marked bays leave a central path to the buildings. On foot, **T** calls your car and **F** takes the vehicle shown in the prompt. Turnout cars still have drivers. The gate coach shelter also has room to call a truck. Press **C** to change the driving view.

For a timed ascent, enter at the control desk. The club’s [Dacia 1310 A.C.R.](fleet.md#echipajul-nr-23) is available even if your own vehicle is too large. A lighter stream of traffic continues downhill. Emptying the uphill lane gives you room to brake for the bends. The oncoming lane can still be occupied.

## Road and drivetrain

- All controllers use distance along the same road. Cars follow right-hand lanes 2.4 m from the centre. Distances are horizontal metres. A pair of legs on a hairpin can be close in the world and far apart along the road.
- A five-metre chord through the actual heading measures rise over run. Uphill gravity reduces acceleration and downhill gravity adds speed. Each engine has a limited pull at speed, so a steep ramp also sets a top speed. On the 8.4% ramp the Dacia 1300 settles at 63 km/h, the rally Dacia at 110, the DAC truck at 14, the ARO at 51, the Lăstun at 45 and the Porsche at 174. AROs keep climbing away from the road. The driver changes up early on a light foot and late on a heavy one, and the engine sound follows the gear that is in. An upshift under load on a slope briefly eases off the power. The handbrake, damaged tyres and loose shoulders still matter.
- Approaching drivers use the radius ahead to set a braking speed. They slow for courtyards, the tunnel and dam. To pass a stopped vehicle they need a clear forward view, a clear opposing lane and room to merge. An opening door, a pedestrian, a bear or approaching traffic can keep them waiting.
- Sirens send drivers to an open strip at the edge. They check the rear of the whole column before returning. Patrols search along the road after losing sight at a ridge or switchback. Inspectors can continue on foot into places a car cannot reach.

## Replaying the route

Run the focused checks from the repository root with Node’s TypeScript support.

```sh
node --experimental-transform-types --test tests/mountain-traffic.test.mjs scripts/vehicles/rally.test.mjs
node --experimental-transform-types scripts/city/mountain-traffic.mjs /path/to/solids.json --extended
```

The second command takes a fresh export of the complete city’s **solids** array, including mountain barriers, kiosks, shelters and trees. The script adds house walls. It checks all 60 marked spaces, the gate bus approach, two walking lines on each side and vehicle clearance across the pass. It then tests the gate pickup, occupied cars in five turnouts and 16 approaches to a cruiser with a 400 ms delay after the **F** prompt.

For the timed stages, the replay uses the control desk and the same physics as normal play. A [keyboard driver](../scripts/city/pass-driver.mjs) chooses the arrow keys every six frames at 60 Hz. It follows a short tangent and brakes for bends and slower traffic. The extended run also tests a 1410 Sport and a Lăstun, plus a civilian 1300 travelling over ten kilometres in each direction. These are repeatable simulation checks. They do not measure human completion rates.

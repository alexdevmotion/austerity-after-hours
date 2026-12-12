# The Cotroceni motor pool

Open **Garage** from the title or pause menu. Pick a body, drag to rotate, use the mouse wheel to zoom, **D** to open or close the door and **X** to preview a collision. A test drive always starts with an intact vehicle. The three starts share the same street geometry and handling.

Press **F** in the Garage to jump to the six fast cars or return to the first car. **Home** selects the Builders 1300 and **End** selects the Porsche. Use **↑** and **↓** to change cars, then **Enter** to drive.

- **Sunset** gives you the opening light over Cotroceni.
- **Night** switches on the late-game sky and lighting without advancing the campaign.
- **Pursuit** starts under the helicopter with two Miliția Dacias and three vans behind you. Hold **B** to see them. The clock stays at zero until you accelerate, reverse or start getting out. On escape or detention, your time appears on screen. Keep driving or press **Enter** within 12 seconds to line up again in the original vehicle. The Garage keeps your fastest escape for each start vehicle. It stores hundredths of a second on this device, independently of campaign progress.

![Five-star start](progress/blackout/104-patrol.png)

## In-game specifications

| Garage slot | Body | Game mass | Speed cap | On the road |
| --- | --- | ---: | ---: | --- |
| 01 | Builders Dacia 1300 | 995 kg | 130 km/h | Yellow and violet escape car with a loaded roof rack |
| 02 | Dacia 1300 | 955 kg | 130 km/h | Lighter civilian four-door saloon |
| 03 | Dacia Break | 1,060 kg | 126 km/h | Long glazed load bay and estate tailgate |
| 04 | Dacia Liberta | 970 kg | 130 km/h | Shorter five-door rear with a sloping hatch |
| 05 | Dacia Nova | 980 kg | 140 km/h | Quick five-door liftback |
| 06 | Dacia Papuc | 1,220 kg | 119 km/h | Open work bed and a longer wheelbase |
| 07 | Oltcit Club | 860 kg | 122 km/h | Three doors with a wide swing and a tight turning circle |
| 08 | Daewoo Tico | 680 kg | 108 km/h | Narrow body and a high-pitched engine |
| 09 | Daewoo Cielo | 1,085 kg | 144 km/h | Yellow taxi with a roof light and dashboard meter |
| 10 | DAC 26.280 | 14,600 kg | 85 km/h | Three-axle tipper with a high step and dual rear wheels |
| 11 | ROMAN 8.135 F | 7,650 kg | 95 km/h | Canvas-covered freight body and the widest turns |
| 12 | Dacia 500 Lăstun | 550 kg | 96 km/h | Lightest and shortest car in the garage |
| 13 | Trabant 601 | 675 kg | 105 km/h | Raised wings, DDR sticker and blue two-stroke exhaust |
| 14 | Dacia Logan | 1,075 kg | 147 km/h | The council’s mobile public counter, with blue stripes |
| 15 | GAZ-24 Volga | 1,530 kg | 136 km/h | Official saloon with a flag on the wing |
| 16 | ARO 244 | 1,785 kg | 114 km/h | Forestry 4×4 with roof cargo and a rear spare |
| 17 | Dacia 1410 Sport | 930 kg | 169 km/h | Red and white Pitești coupé with long doors and a roll cage |
| 18 | Lada 2105 VFTS | 975 kg | 184 km/h | Wide rally arches, four spotlights and a loose rear end |
| 19 | Renault 5 Turbo | 990 kg | 205 km/h | Mid-engine hatch with side scoops and quick turn-in |
| 20 | Mercedes-Benz 500 E | 1,730 kg | 242 km/h | Long-wheelbase ministry V8 with tall gearing |
| 21 | BMW M3 E30 | 1,230 kg | 231 km/h | Quickest off the line, gold mesh wheels and a raised wing |
| 22 | Porsche 911 Turbo (930) | 1,320 kg | 252 km/h | Rear engine, wide back tyres and a central tachometer |

The numbers are tuned for this fictional city. All 22 vehicles have separate dimensions, seating positions, braking and steering parameters in [fleet.ts](../src/fleet.ts). The two 1300s share an engine family. The vehicles are built from original geometry. Sources of visual reference include the [Dacia Roșie archive](https://daciarosie.ro/arhiva/), a [period Oltcit illustration](https://www.copcea.ro/files/tehnium/revista/8302.pdf#page=15) and [Brașov trucks](https://www.gruzovikpress.ru/article/2508-istoriya-avtomobilnoy-promyshlennosti-rumynii-brashovskie-kamiony-ch-2/).

## Behind the wheel

The M3 launches harder than the Porsche. In the [60 Hz driving test](../tests/fleet.test.mjs), holding **↑** from rest gets the BMW to 72 km/h after a second, while the Porsche reaches 65. At two seconds the Porsche has built boost and leads 138 to 133. The Renault also gains power as it comes on boost. Try a standing start, then a short sprint between the tram stops.

Check the paperwork on each dashboard. Cabinetul 2 still has a driver on the payroll, and the collective farm has registered the 930 as a threshing machine.

Press **C** to sit inside. Engine revs drive the tachometer and engine sound. The speedometer reads road speed. Rain collects on the glass between wiper strokes. The mirrors share a small live rear view. Auxiliary dials, switches and radio faces are decorative. Use **R** to change the music.

Vehicle contacts transfer momentum and can spin or push a lighter car. The front, rear and both sides retain dents and cracks separately. Front damage cuts power, rear damage reduces grip and uneven side damage can pull the steering. Hold **T** while stationary to repair. If a truck is boxed in on both sides, tap **T** to recover it on a nearby street. Complete Dosar cu șină to reduce the repair hold from 2.5 seconds to 1.25.

The first getaway needs the Builders Dacia. After clearing the cordon, you can take a car stopped in traffic.

- **Empty car** — Press **F** to walk to the nearest clear door. Ilie can slide across from the passenger seat.
- **Occupied car** — Press **F** from either side. Ilie walks to the left, opens the driver's door, pulls the driver out and climbs in. Leave room for both people beside the door. Opening it brings at least two stars.
- **Cancel** — Tap **F** again while walking to keep your current car and let traffic move on.
- **Get out** — Stop and press **F**. Hold **←** or **→** with **F** to pick a side. If that door is blocked, Ilie tries the other one. Taxi passengers keep the right seat.

The campaign remembers the current vehicle and the original Dacia. Other parked cars can leave the simulation when you travel far away. [See the sequence at the AFI lights](progress/doors/).

| DAC tipper | ROMAN freight truck |
| --- | --- |
| ![Tipper in the garage](progress/blackout/32-dac.png) | ![Freight truck in the garage](progress/blackout/58-night-drive.png) |
| ![DAC instruments](progress/blackout/44-dac-at-afi.png) | ![ROMAN instruments](progress/blackout/59-roman.png) |


| ARO 244 in the depot | Behind the wheel |
| --- | --- |
| ![Ocolul silvic](progress/blackout/88-aro-garage.png) | ![ARO driver view](progress/blackout/86-aro-wheel.png) |

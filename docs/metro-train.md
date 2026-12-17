# The Arad trains on Magistrala II

At the platform, look for the destination board behind the driver's windscreen. **Pipera** and **Depoul I.M.G.B.** are the two directions of travel. Each train has four passenger compartments. Choose a door, walk through it or press **E** to board, and use **C** by an empty seat. The driver’s partition and the doors between cars stay closed.

## What to look for

Aboard, follow the line above the windows from Pipera through Pieptănari to the industrial terminus. The printed strip shows the full period line. The playable section joins Piața Unirii II, Universitate, Piața Romană and Piața Victoriei. Look through the front partition to see the operator’s hands at the controls and a speedometer that follows the train. In the tunnel, the fluorescent tubes stay lit, the hanging handles rock and the platform lights give way to passing service lamps.

The driver’s desk, brown vinyl cushions, seat piping, fittings, period posters, brass builder’s plates, route strips and lettering were drawn or built for the game. Vehicle numbers and passenger assignments are fictional. The map uses the era’s station names and includes the two interchange points. No reference photograph or scanned page appears in the game.

## Dimensions and references

- [Metrorex, *Raport de activitate 2023*, section 5.2.2.1, p. 25](https://www.metrorex.ro/storage/documents/1734954377raport-metrorex-2023-RO.pdf#page=25) gives the two-car IVA unit’s 38 m length, 3.10 m width, 3.59 m overall height with the depot pantograph folded, 1.165 m floor height, 34 seats per car and four double doors per side.
- [Academia Română, *Istoria tehnicii românești*, vol. II, p. 264](https://academiaromana.ro/sectii/sectia08_tehnica/doc2020/IstoriaTehnicii/25IstoriaTehnicii-Vol2.pdf#page=264) describes the 18.6 m body and 900 mm wheels. The model uses a 19 m pitch over couplers and 450 mm wheel radii.
- [Antonio Bianco, *Metroul bucureștean*, *Modelism* 2/1986, pp. 12–13](https://www.copcea.ro/files/tehnium/modelism/m8602.pdf#page=12) shows the crown and rake of the windscreen, the red fascia and belt, paired tilting windows, wheel assemblies, roof louvres and the folded current collector. Its drawing gives 12.30 m between bogie centres and 2.20 m between axles. [The Metrou Ușor fleet discussion](https://forum.metrouusor.com/ViewTopic?handler=ByPostId&postId=4203) adds contemporary enthusiasts’ accounts of the different liveries.
- [AGERPRES’s account of the original southern section](https://agerpres.ro/documentare/2021/01/24/documentar-in-imagini-35-de-ani-de-la-inaugurarea-primei-linii-a-magistralei-a-ii-a-imgb-piata-unirii--648197) and [the anniversary history carried by RO-TRANS](https://portal.ro-trans.net/bucuresti-metrorex-va-aniversa-34-de-ani-de-existenta-pe-19-noiembrie-2013/) informed the station names and destinations.

The game uses two paired units per train, 76 m over couplers. The 1.40 m clear doorways, seat pitch and exact compartment layout were chosen for first-person movement on the game’s 114 m island. Four seats per train are left free behind standing riders. Of the 136 seats, 35 have seated commuters and 97 remain available. Eight other passengers stand.

## Rendering and checks

The first descent creates the source meshes, a shared lettering sheet and one small surface texture. The second train reuses them. Opposite cars have mirrored bodies and individually oriented lettering. Each car moves two groups of door leaves with their panes. A single batch of seated and standing silhouettes per car gives way to animated residents as the camera approaches. The controller and renderer share the same seat positions, obstacles, door centres and rail height in [the train layout](../src/city/metro/train-layout.ts).

Run the focused checks from the project root.

```sh
node --experimental-transform-types --test tests/metro-train.test.mjs tests/metro.test.mjs
```

The train tests cast rays through open, half-open and closed leaves on both tracks. They also check seat access, hand positions, vehicle dimensions, geometry sharing, disposal and the distant mesh budget. All triangle faces must have positive area and finite normals. Degenerate edges on a window frame can cause isolated invalid pixels that the high-dynamic-range bloom pass spreads into visible black squares.

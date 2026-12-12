# Austerity — After Hours

[**Download the standalone game**](https://github.com/alexdevmotion/austerity-after-hours/raw/refs/heads/main/play/Austerity.html) · [Screenshots](docs/progress) · [Validation](docs/verification.md)

![Austerity After Hours](docs/progress/01-title.png)

## Play on a Mac

Download [play/Austerity.html](play/Austerity.html) and open the saved file in a current desktop browser with WebGL 2 enabled. Chrome is a good starting point. The game, fonts, artwork and synthesized soundtrack are inside that one file. No server, login or extra downloads are needed.

Choose **New game**. You can skip the flyover with a key. Walk to the yellow diamond over Mara and press **E**. Story checkpoints save automatically. Keep using the same browser and file location. If your browser blocks local file storage, run the development version below to give the game a stable local origin.

The default **Balanced** preset limits the main render to 1.9 megapixels and refreshes wet-road reflections every other frame. **Cinema** raises the cap to 3.6 megapixels and updates reflections each frame. **Performance** limits the main render to 0.99 megapixels and uses simplified reflections. Switch under Settings at the title or pause screen. These are rendering budgets. Frame rates on an M4 MacBook Pro have yet to be measured.

![Street-level opening outside AFI Park 1](docs/progress/08-afi-park.png)

## The night the Ministry shut down Builders House

President George Georgescu has declared independent builders a threat to national stability. His Ministry of National De-Acceleration has sealed the workspace on the first floor of AFI Park 1, next to AFI Cotroceni. You play Ilie Bolojan-Agatinei. You have a battered Dacia 1300, one surviving community server and a narrow window before the president's national address.

1. **Ordin de Evacuare.** Find Mara, recover the Last Server and break the cordon in the yellow-and-purple Dacia.
2. **Bootstrap Resistance.** Meet Recorder operative Alex Need-Aid and network specialist Nicușor LAN. Once you have the credentials, outrun the Ministry or break contact until all the Crisis Stars fade.
3. **Term Sheet for the Republic.** Lock three frequencies at the TV tower. Keep the broadcast alive inside a 55 m radius. Detention costs ten seconds of signal.
4. **Exit Through the Gift Shop.** Return under five-star pursuit. Ram the barrier at 25 km/h or dismantle it on foot. Walk into AFI Park 1, take the lift to floor 01 and restore power at reception.

After liberation you can revisit the party, return to the streets, pirate six state radio kiosks or race the midnight circuit for a personal best. Free roaming is available throughout the story. The city is a compressed, fictional interpretation of Bucharest, with nine road crossings along the Dâmbovița, working trams, public squares and a Ministry broadcast network. The political cast is fictional. Dialogue appears in Romanian with English objectives.

| Escape from Cotroceni | The return at dusk |
| --- | --- |
| ![Dacia leaving AFI](docs/progress/09-drive.png) | ![Ministry helicopter](docs/progress/25-chase.png) |

## Controls

| Key | Action |
| --- | --- |
| W A S D | Walk relative to the camera or accelerate, brake, reverse and steer |
| Shift | Sprint |
| Drag or left/right arrow | Look around |
| E | Interact, tune a frequency, pirate a relay or start a race |
| F | Enter or leave the Dacia at low speed |
| Space | Handbrake |
| T | Call or recover the Dacia while stopped |
| H / R | Horn / switch radio |
| M | Map. Click a road to set GPS, right-click to clear it |
| P | Freeze for a photo. Drag to orbit and scroll to zoom |
| Esc | Back or pause |

## Develop

Use Node.js 24 and npm. The web build goes to `dist/`. The standalone build is generated separately. Rebuild it when changing the game.

```sh
npm ci
npm run dev
# http://localhost:5187
npm test
npm run build
npm run portable
```

The game uses TypeScript, Three.js, WebGL 2 and Web Audio. The window and signage atlases are drawn at startup. Characters use skinned geometry and procedural poses. Street actors come from bounded pools. The minimap uses the same building footprints and river path as the playable world. All assets run locally.

## Credits and references

A new implementation based on Alex Constantin's [Grand Theft Austerity](https://github.com/alexdevmotion/grand-theft-austerity) and [Open World](https://github.com/alexdevmotion/grand-theft-austerity-open-world) story. Adrian Ciubotaru co-developed the original jam game. Independent political parody. No affiliation with the organizations and locations referenced.

The AFI district is stylized from [office building references](https://www.iopartners.com/en/property/afi-park-1) and [the complex and mall entrance](https://danya-cebus.com/project/afi-park-romania/). All in-game geometry is generated in code. The original [title illustration](public/after-hours.png) was created with the built-in image generation tool using [this prompt](docs/art.md). See [third-party notices](public/NOTICES.txt).

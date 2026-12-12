# Sound in After Hours

Enter the game to start audio. A click or keypress at the title gives the browser permission to play. The audio files are local. The game makes no voice or music service requests.

## What to listen for

- A four-note station call accompanies the opening. The Ministry airs six original Romanian addresses through street loudspeakers, including the order to surrender the yellow Dacia and an interrupted transmission.
- Listen for twelve satirical notices between conversations. Try the horn on a quiet stretch, run through the city or visit Obor, Gara de Nord, Cotroceni and Piața Victoriei. Short captions follow the new announcements. Urgent messages can interrupt them, and liberation silences the Ministry.
- At the counter, seven clicks feed the ticket through the printer. The stamp lands a quarter of a second later.
- On foot, leather and wet boot layers follow the character's gait. Jumping breaks the cadence. In a car, drive one side through a puddle and listen for the tyre wash to shift toward that side. The sound and the wheel spray sample the same water pattern as the road.
- Both Dacia 1300s use the original four engine recordings. The Tico shifts early with a quick clutch and a higher horn. The DAC and Roman pull away with a diesel clatter and a slower clutch. Brake to a stop from road speed to hear them vent compressed air.
- The Lăstun idles unevenly. The two-stroke Trabant sputters when you lift off the throttle at speed. The municipal Logan has a smoother intake, the Volga has a paired horn and the forestry ARO carries a coarse diesel note into top gear.
- The fleet uses model-specific shift points and ratios. Two nearby vehicles can pass at once. Their engines and tires follow them through the stereo field. Wheel slip, engine damage, a stall and a repair have distinct sounds.
- Press **C** while driving to hear the road from the driver's seat. The glass muffles traffic, low engine vibrations carry through the dashboard, and rain taps on the roof. The wipers follow the same 2.4-second cycle as the animation. Switching views keeps the radio playing.
- At four and five stars, listen for the patrol helicopter. Its four-blade rhythm follows the rotor speed on screen. The pitch changes during a flyby, the sound pans as you turn, and buildings muffle the air wash.
- The Miliția Dacia alternates between two short tones. The Ministry van has a slower rising and falling call. Each tracks the nearest active vehicle of its type. Both recede during a search. A radio chirp marks a new sighting and a falling fifth accompanies the all-clear.
- In the car, **R** cycles through two original arrangements and radio off. Engine, traffic and physical impacts remain audible. The opening string motif builds into short bow strokes during pursuit. The party switches to a fast hora in D harmonic minor.
- Pause, map, photo mode and the Sound option fade the complete output, including reverberation.

## Editing audio

The game decodes a single mono MP3 into Web Audio. Stereo placement, sound propagation from lightning, Doppler shift, indoor filtering and reflections run in the game. The MP3 holds individual recordings and instrument notes. Its first 100 ms contain a synchronization signal for MP3 decoder differences. This section is never played.

To recut the sound bank, install FFmpeg with libmp3lame and run the following command at the project root. `uv` prepares the offline authoring dependencies. The cache holds downloaded sources, a Romanian voice model and synthesized speech takes.

```sh
uv run scripts/audio/field.py /tmp/after-hours-audio
```

The script writes `src/audio/field.mp3`, its cut list in `field.json` and the matching Romanian captions in `bulletins.json`. Keep the three files together. Edit the script's `bulletins` dictionary and remove just the matching cached WAV before rendering a new line. For example, delete `petition.wav` to replace the response to a horn. The renderer preserves all other cached voice takes. Generating new speech can vary timing and articulation. Normal game builds use the checked-in files.

Run `node --experimental-transform-types --test scripts/audio/check.mjs` to check the bulletin triggers, station signature, spatial patrol channels and engine profiles.

## Fleet recordings

These are composites tuned for the game. The six additional Freesound recordings below are available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [complete sound credits](../public/audio/NOTICES.txt) include the original engine, effects, instruments and voice.

The Lăstun and Trabant combine original synthesized exhaust pulses with filtered intake noise from the compact-car recordings. The Logan, Volga and ARO use different cuts and filtering of the existing petrol and diesel sources. Those sounds are interpretations for the game.

- The Tico combines a [Daewoo Matiz starter and idle by evsecrets](https://freesound.org/people/evsecrets/sounds/170744/) with a [three-cylinder Volkswagen by rodrigocswm](https://freesound.org/people/rodrigocswm/sounds/584878/).
- The trucks combine a [Ford LTL 9000 by YellowJacketStudios](https://freesound.org/people/YellowJacketStudios/sounds/435656/) with a [diesel truck by wesleywestmusic](https://freesound.org/people/wesleywestmusic/sounds/680686/).
- The truck controls use a [truck air horn by goose278](https://freesound.org/people/goose278/sounds/174819/) and a [bus air brake by okpato123](https://freesound.org/people/okpato123/sounds/801435/).

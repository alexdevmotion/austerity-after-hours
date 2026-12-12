# Sound in After Hours

Enter the game to start audio. A click or keypress at the title gives the browser permission to play. The audio files are local. The game makes no voice or music service requests.

## What to listen for

- The opening address comes through a distorted street loudspeaker in Romanian. The Ministry also airs three rotating announcements, a call to surrender the yellow Dacia and an interrupted transmission. Liberation stops the notices. Story dialogue still has subtitles.
- On foot, leather and wet boot layers follow the character's gait. Jumping breaks the cadence. In a car, drive one side through a puddle and listen for the tyre wash to shift toward that side. The sound and the wheel spray sample the same water pattern as the road.
- Both Dacia 1300s use the original four engine recordings. The Tico shifts early with a quick clutch and a higher horn. The DAC and Roman pull away with a diesel clatter and a slower clutch. Brake to a stop from road speed to hear them vent compressed air.
- The fleet uses model-specific shift points and ratios. Two nearby vehicles can pass at once. Their engines and tires follow them through the stereo field. Wheel slip, engine damage, a stall and a repair have distinct sounds.
- Press **C** while driving to hear the road from the driver's seat. The glass muffles traffic, low engine vibrations carry through the dashboard, and rain taps on the roof. The wipers follow the same 2.4-second cycle as the animation. Switching views keeps the radio playing.
- At four and five stars, listen for the patrol helicopter. Its four-blade rhythm follows the rotor speed on screen. The pitch changes during a flyby, the sound pans as you turn, and buildings muffle the air wash.
- In the car, **R** cycles through two original arrangements and radio off. Engine, traffic and physical impacts remain audible. The opening string motif builds into short bow strokes during pursuit. The party switches to a fast hora in D harmonic minor.
- Pause, map, photo mode and the Sound option fade the complete output, including reverberation.

## Editing audio

The game decodes a single mono MP3 into Web Audio. Stereo placement, sound propagation from lightning, Doppler shift, indoor filtering and reflections run in the game. The MP3 holds individual recordings and instrument notes. Its first 100 ms contain a synchronization signal for MP3 decoder differences. This section is never played.

To recut the sound bank, install FFmpeg with libmp3lame and run the following command at the project root. `uv` prepares the offline authoring dependencies. The cache holds downloaded sources, a Romanian voice model and synthesized speech takes.

```sh
uv run scripts/audio/field.py /tmp/after-hours-audio
```

This rewrites `src/audio/field.mp3` and `src/audio/field.json` together. Keep the two files in sync. Generating new speech takes can vary timing and articulation. Normal game builds use the checked-in pair and need none of the authoring tools.

## Fleet recordings

These are composites tuned for the game. The six additional Freesound recordings below are available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [complete sound credits](../public/audio/NOTICES.txt) include the original engine, effects, instruments and voice.

- The Tico combines a [Daewoo Matiz starter and idle by evsecrets](https://freesound.org/people/evsecrets/sounds/170744/) with a [three-cylinder Volkswagen by rodrigocswm](https://freesound.org/people/rodrigocswm/sounds/584878/).
- The trucks combine a [Ford LTL 9000 by YellowJacketStudios](https://freesound.org/people/YellowJacketStudios/sounds/435656/) with a [diesel truck by wesleywestmusic](https://freesound.org/people/wesleywestmusic/sounds/680686/).
- The truck controls use a [truck air horn by goose278](https://freesound.org/people/goose278/sounds/174819/) and a [bus air brake by okpato123](https://freesound.org/people/okpato123/sounds/801435/).

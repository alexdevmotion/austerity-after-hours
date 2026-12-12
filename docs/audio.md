# Sound in After Hours

Enter the game to start audio. A click or keypress at the title gives the browser permission to play. The audio files are local. The game makes no voice or music service requests.

## What to listen for

- Take one side of the car off the asphalt. Tyre noise changes on gravel and long grass, and the spray turns to a displacing wake in the shallows. Walk into the river to hear the footfalls change again.
- A broken tree cracks and rustles. A snapped signal spits electrical arcs. Barriers and stalls have separate impact sounds. The force and direction of the hit affect the sound in the stereo field.

- A four-note station call accompanies the opening. The Ministry airs six original Romanian addresses through street loudspeakers, including the order to surrender the yellow Dacia and an interrupted transmission.
- Listen for eighteen satirical notices between conversations. Try the horn on a quiet stretch, run through the city or visit Obor, Gara de Nord, Cotroceni and Piața Victoriei. Each of the six performance cars also provokes a different reaction. Short captions follow the announcements. Urgent messages can interrupt them, and liberation silences the Ministry.
- At the counter, seven clicks feed the ticket through the printer. The stamp lands a quarter of a second later.
- On foot, leather and wet boot layers follow the character's gait. Jumping breaks the cadence. In a car, drive one side through a puddle and listen for the tyre wash to shift toward that side. The sound and the wheel spray sample the same water pattern as the road.
- Both Dacia 1300s use the original four engine recordings. The Tico shifts early with a quick clutch and a higher horn. The DAC and Roman pull away with a diesel clatter and a slower clutch. Brake to a stop from road speed to hear them vent compressed air.
- The Lăstun idles unevenly. The two-stroke Trabant sputters when you lift off the throttle at speed. The municipal Logan has a smoother intake, the Volga has a paired horn and the forestry ARO carries a coarse diesel note into top gear.
- The Dacia 1410 Sport, Lada VFTS and M3 E30 have different induction notes, gear spacing and shift sounds. The 500 E has a deep, uneven V8 burble. The Renault 5 Turbo and 911 Turbo build a whistle under load, then vent pressure on a shift or a quick lift. Listen for the alternating banks of the Porsche's flat six under the turbo.
- The fleet uses model-specific shift points and ratios. Two nearby vehicles can pass at once. Their engines and tires follow them through the stereo field. Wheel slip, engine damage, a stall and a repair have distinct sounds.
- Press **C** while driving to hear the road from the driver's seat. The glass muffles traffic, low engine vibrations carry through the dashboard, and rain taps on the roof. The wipers follow the same 2.4-second cycle as the animation. Switching views keeps the radio playing.
- At four and five stars, listen for the patrol helicopter. Its four-blade rhythm follows the rotor speed on screen. The pitch changes during a flyby, the sound pans as you turn, and buildings muffle the air wash.
- The Miliția Dacia alternates between two short tones. The Ministry van has a slower rising and falling call. Each tracks the nearest active vehicle of its type. Both recede during a search. A radio chirp marks a new sighting and a falling fifth accompanies the all-clear.
- At a roadblock, the intercepted Miliția warning pans towards the **open** side of the road. Traffic and music fade back while the officer speaks. At four and five stars a faster rhythm takes over the regular stations, keeping time with the original track until the patrols lose sight of you.
- In the car, **R** cycles through two original arrangements and radio off. Engine, traffic and physical impacts remain audible. The opening string motif builds into short bow strokes during pursuit. The party switches to a fast hora in D harmonic minor.
- Pause, map, photo mode and the Sound option fade the city, including reverberation. You can play an archived tape on the map with the city quiet. The Sound option silences both.

## Planul Cincinal

The registered typewriter uses individual typebar strikes, a bell and a ratcheting carriage return. The transformer, taxi meter, video deck and rally finish each have a separate cue. When the crew has finished speaking, listen for a short pirate report on the job you just completed.

Each lost VHS has a Romanian voice-over. One dubber reads all eight accounts and the hidden ninth recording over tape hiss and the hum of a borrowed VCR. Open **M** then **V** and choose a discovered tape to replay it. Leaving the archive, choosing another recording or muting the game stops playback.

Recovering the eighth tape tunes in **Radio 89,9**. Its eight transmissions interrupt an original 120 BPM track with a two-oscillator keyboard, a plucked 3+3+2 figure and a clarinet response. Leave it playing for just over three minutes to hear the full sequence. Use **R** in a car or **U** on foot. Switching the portable receiver off restores your previous car preset.

Press **I** on the map once you've found a tape. The projector starts with a tracking fault. Centre the signal using **←** and **→** to hear the recording. The ninth dub triggers a short clap and its two courtyard reflections during the pause after the third sentence. The windows answer in the projected image.

## Editing audio

The game decodes a single mono MP3 into Web Audio. Stereo placement, sound propagation from lightning, Doppler shift, indoor filtering and reflections run in the game. The MP3 holds individual recordings and instrument notes. Its first 100 ms contain a synchronization signal for MP3 decoder differences. This section is never played.

The bank decodes at its native 32 kHz, keeping its size near 45 MiB even on 48 kHz hardware. Each cut gives a start time and stored duration in seconds. A third value of 0.5 marks a band-limited voice stored at twice normal speed. The clip player applies that rate before calculating the audible duration. Continuous engine layers stay at full rate.

To recut the sound bank, install FFmpeg with libmp3lame and run the following command at the project root. `uv` prepares the offline authoring dependencies. The cache holds downloaded sources, a Romanian voice model and synthesized speech takes.

```sh
uv run scripts/audio/field.py /tmp/after-hours-audio
```

The script writes `src/audio/field.mp3`, its cut list in `field.json` and the matching Romanian captions in `bulletins.json` and `airwaves.json`. Keep these four files together. Edit the script's speech dictionaries and remove just the matching cached WAV before rendering a new line. For example, delete `petition.wav` to replace the response to a horn. The nine archival texts come directly from `src/plan/districts.ts` through Node. Editing a transcript automatically changes its cached filename on the next render. The renderer preserves all other cached voice takes. Generating new speech can vary timing and articulation. Normal game builds use the checked-in files.

Run `node --experimental-transform-types --test scripts/audio/check.mjs` to check the cut list, bulletin triggers, typewriter, earned station, spatial patrol channels, turbo releases and engine profiles.

## Fleet recordings

These are composites tuned for the game. The six additional Freesound recordings below are available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [complete sound credits](../public/audio/NOTICES.txt) include the original engine, effects, instruments and voice.

The Lăstun and Trabant combine original synthesized exhaust pulses with filtered intake noise from the compact-car recordings. The Logan, Volga and ARO use different cuts and filtering of the existing petrol and diesel sources. Those sounds are interpretations for the game.

The six performance cars layer original four-, six- and eight-cylinder pulse patterns over filtered intake recordings from the existing GiocoSound sources. The cab and the engine audio use the same gear and RPM calculations. The turbo whistle and pressure release use generated noise and a pitched oscillator.

- The Tico combines a [Daewoo Matiz starter and idle by evsecrets](https://freesound.org/people/evsecrets/sounds/170744/) with a [three-cylinder Volkswagen by rodrigocswm](https://freesound.org/people/rodrigocswm/sounds/584878/).
- The trucks combine a [Ford LTL 9000 by YellowJacketStudios](https://freesound.org/people/YellowJacketStudios/sounds/435656/) with a [diesel truck by wesleywestmusic](https://freesound.org/people/wesleywestmusic/sounds/680686/).
- The truck controls use a [truck air horn by goose278](https://freesound.org/people/goose278/sounds/174819/) and a [bus air brake by okpato123](https://freesound.org/people/okpato123/sounds/801435/).

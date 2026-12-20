# Ce Ne Enervează

Press **R** once from Radio Plan in a car to hear **Ce Ne Enervează**. The first tune-in brings up Mihai Radu’s introduction. After each extract the station leaves at least 6.5 seconds for the music. All 58 cuts play before the station repeats one. A recording rests for at least 190 seconds, including uses elsewhere in the city.

On foot and on Radio Plan, the show reacts to events. Listen after Mama’s first call, by the milk queue, at the factory, in a Dacia, during a blackout or when the last patrol loses sight of you. Ordinary reactions start at least 13 seconds apart. Tuning in deliberately can override this wait. A conversation, archive tape, roadblock warning or programme on the beach takes priority. A missed factory part or police escape only gets a reaction while it is still relevant.

## Sources and edits

These are the original **Recorder Talks, Ce Ne Enervează** recordings, including music, sound effects and overlapping voices in the programme. The project owner confirmed approval for their use in this game. The recordings remain separate from the CC0 sound libraries.

The release of *Grand Theft Austerity Open World* at revision `0618c73b32f08de6087c5558731ca9eafa2ee293` supplied the MP3s under `audio/vo`. The selection covers the introductory montages, episodes 50, 52, 54 and 57, and the closing compilations from 55 and 61. The earlier game’s `scripts/audio/finalize-radio-clips.ts` at revision `479615a041875a60f8ac492fd4ee4ca0cb370241` identifies the original cue set. The longer episode files allow clean edits where the old gate cut a syllable short.

[The cut list](../scripts/audio/recorder.py) gives each cue’s source directory, numbered file, time range in seconds and caption. Use the original release assets to regenerate the bank.

```sh
uv run scripts/audio/recorder.py /path/to/audio/vo
node --experimental-transform-types --test tests/recorder.test.mjs
```

The packer writes a 24 kHz mono MP3, [region index](../src/audio/recorder.json) and [captions](../src/audio/recorder-lines.json). It places a sync pulse 50 ms into the unplayed lead-in. Each region has 45 ms before the recording and 230 ms after it to protect the last syllable during the fade. [RecorderRadio](../src/audio/recorder.ts) owns the rotation, event choices and cooldowns.

# The sound of the Transfăgărășan

## A listening route

Choose **Transfăgărășan** or take the bus to the A.C.R. gate. Listen for a little radio on the timekeeper’s desk. Turn around and the sound follows the desk.

- **Pe baraj** starts with “Trei! Doi! Unu!” and a start tone. The co-driver sits on your right. The voice and display share a [route book](../src/carpati/notes.ts). Faster approaches and tighter bends earn earlier warnings.
- **Tunelul Capra** takes the club 1310 up the climb. Hold the throttle through a gear change, then lift. Tap **H** inside the tunnel and again past the exit. Five staggered reflections carry the horn, engine and tyres across the bore.
- **Patru ace** gives you all four downhill hairpins. Brake for the co-driver’s first warning. Backing up a few metres won’t repeat it.
- **Transfăgărășan** runs the whole road to Cârțișoara. Walk toward the workshop, the sheep pen and the church to place each sound. Thrushes and cuckoos give way to a hawk higher up the mountain.

At Vidraru, open **Macheta barajului**. Each relay lamp has a pitch. Repeat the three, four and five notes with **1–4**. Press **Space** to hear a pattern again.

Ride the cableway between Bâlea Cascadă and Bâlea Lac. Listen for the doors locking, four distinct tower crossings and the other cabin passing halfway. Press **C** for the outside view. The waterfall falls away as the cabin climbs. Station captions follow the ride even with sound muted.

## Music and voices

_Sub muchia Bâlii_ pairs a folk flute with violin. This piece plays on the desk radio and during the 46-second crossing. Switch off the portable receiver to hear it.

The co-driver and station attendant are fictional. Gemini generated their 33 Romanian lines. ElevenLabs supplied the music, mountain ambience, wildlife and cableway sounds. See the [audio notices](../public/audio/NOTICES.txt).

The first visit loads one local MP3 bank containing 45 cuts. The mono samples take about 9 MiB decoded at 24 kHz. No speech engine or online service runs in the game.

## Checks and rebuilding

Run the cue, timing, mixer and location tests from the project root.

```sh
node --experimental-transform-types --test tests/mountain-audio.test.mjs scripts/audio/check.mjs
```

In a previous Chromium offline playback check with the original sound bank, scripted scenes drove the game mixer at 44.1 and 48 kHz. The club 1310 and road 1310 each ran through 236 seconds of driving, cable travel, stops and desks. A further 20 seconds combined skidding, horn blasts, impacts and footsteps inside the tunnel. All 492 seconds were free of clipped or invalid samples.

The quietest co-driver call across 36 measured windows was 7.28 dB above the background, based on the RMS level of each bus. A listener still needs to judge pronunciation and intelligibility.

To regenerate the original source bank with Node, uv and FFmpeg installed, use the audio studio’s cache directory. Reapply the [current recordings](audio.md#editing-audio) afterwards. The [render script](../scripts/audio/mountain-audio.py) rebuilds the MP3, cut timings and dialogue list together.

```sh
uv run --python 3.12 scripts/audio/mountain-audio.py /path/to/recording-cache
```

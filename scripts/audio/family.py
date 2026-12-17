# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm", "piper-tts==1.9.1", "pyworld==0.3.5", "setuptools<81"]
# ///
"""One photograph at the gate. Render the CEC epilogue independently of all other banks."""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal

sys.dont_write_bytecode = True
from cast import colour
from studio import Studio, empty, fade, filter_audio, level, put, rate, room, root

# The actors, subtitles and the mix all follow one script.
src = root / 'src/audio'
book = (src / 'family-lines.ts').read_text()
length = float(re.search(r'familyDuration = ([\d.]+)', book)[1])
cues = [(float(a), float(b), text) for a, b, text in
        re.findall(r"start: ([\d.]+), end: ([\d.]+), text: '([^']+)'", book)]
assert len(cues) == 3
meter = pyln.Meter(rate)
time = np.arange(round(length * rate)) / rate


def reprise(studio):
    # La fereastra dinspre sat, for the two people outside. The first
    # four bars carry the village singers' call in the right hand. A reed
    # answers, then the violin takes it up an octave above that answer.
    beats = np.array([.327, .31, .315, .381, .303, .301, .324, .336, .361])
    starts = .084 + np.r_[0, np.cumsum(6 * beats)]
    piano, harp, reed, fiddle, bells, strings = [empty(length) for _ in range(6)]
    melody = [
        [(3, 69), (2, 69), (1, 67)], [(2, 65), (1, 67), (3, 69)],
        [(2, 72), (1, 71), (2, 69), (1, 67)], [(3, 65), (3, 62)],
        [(3, 65), (2, 69), (1, 72)], [(2, 74), (1, 72), (2, 71), (1, 69)],
        [(2, 67), (1, 69), (3, 72)], [(2, 71), (1, 69), (3, 67)],
        [(2, 65), (1, 67), (2, 64), (1, 61)],
    ]
    broken = [
        (38, 45, 50, 53), (41, 48, 53, 57), (36, 43, 52, 55),
        (38, 45, 50, 53), (41, 48, 53, 57), (43, 50, 55, 59),
        (36, 43, 52, 55), (40, 47, 52, 55), (45, 52, 55, 61),
    ]
    for bar, (phrase, chord, beat) in enumerate(zip(melody, broken, beats)):
        on = starts[bar]
        at = on
        for i, (n, pitch) in enumerate(phrase):
            span = n * beat
            weight = [.72, .59, .54, .72, .58, .63, .73, .55, .51][bar] * (1 if i == 0 else .82)
            studio.note(piano, 'piano', at, pitch, span + .26, weight, release=.43)
            if bar in (2, 3, 7, 8):
                wave = studio.render('clarinet', pitch - 12, span - .057, release=.135)
                put(reed, at - .018, fade(wave, .063, .154), .39 if bar == 3 else .22)
            if bar in (5, 6):
                wave = studio.render('violin', pitch, span - .054, glide=.31 if i == 0 else .08, release=.148)
                put(fiddle, at - .046, fade(wave, .111, .155), .36 if bar == 6 else .29)
            at += span
        low, fifth, third, upper = chord
        # Leave alternate eighths empty. The LH and the plucked response
        # change places under the second sentence.
        for i, key, gain in [(0, low, .37), (1, fifth, .18), (3, third, .28), (4.92, upper, .18)]:
            if bar == 8 and i > 3:
                continue
            studio.note(harp, 'harp', on + i * beat, key + .085, 1.31, gain, release=.45)
        if bar in (0, 3, 5, 7):
            studio.note(bells, 'glock', on + .037, phrase[0][1] + 12, 1.85, .052, release=.5)
        if 2 <= bar <= 7:
            tone = studio.render('strings', [62, 62, 65, 67, 64, 64][bar - 2], 6 * beat, release=.403)
            put(strings, on - .15, fade(tone, .32, .5), .136)
    # A quiet, open fifth. The final D is shared between the two hands.
    on = starts[-1]
    for i, pitch in enumerate([38, 45, 50, 57, 62]):
        studio.note(piano, 'piano', on + i * .039, pitch, 1.96, .29 if i < 4 else .61, release=.75)
    studio.note(harp, 'harp', on + .23, 69.08, 1.81, .25, release=.72)
    studio.note(bells, 'glock', on + .3, 81, 1.99, .079, release=.72)
    put(reed, on - .016, fade(studio.render('clarinet', 50, 1.15, release=.62), .104, .68), .26)
    music = np.zeros((len(time), 2))
    for part, pan in [(piano, -.11), (harp, .61), (reed, -.44), (fiddle, .38), (bells, -.56), (strings, -.17)]:
        music += part[:, None] * np.sqrt([1 - pan, 1 + pan])
    for channel in music.T:
        stage = room(filter_audio(filter_audio(channel, 54, 'highpass'), 5870), 1.37, .255)
        channel[:] = fade(stage, .045, 1.27)
    return music * 10 ** ((-22.1 - meter.integrated_loudness(music)) / 20)


def tata(studio):
    # Two distinct pauses. He takes a moment before remembering the
    # application, then stops the photographer to invite him into frame.
    for i, (at, end, words) in enumerate(cues):
        name, pace = [('tata00', 1.08), ('tataB2', 1.117), ('tataC0', 1.15)][i]
        x = studio.speech(name, words, pace)
        x = signal.resample_poly(x, 1000, 944)
        x = colour(x, [103, 105, 110][i], .991)
        x = filter_audio(x, 89, 'highpass')
        x += .084 * filter_audio(x, 530)
        x = room(x, .263, .075)
        x = level(fade(np.tanh(level(x, -12.7) * 1.69), .013, .071), -17.9)
        assert at + len(x) / rate <= end, words
        yield at, x


def render(cache, proof):
    studio = Studio(cache)
    music = reprise(studio)
    speech = empty(length)
    for i, (at, line) in enumerate(tata(studio)):
        stop = at + len(line) / rate
        put(speech, at, line)
        # Ride the music slightly ahead of each consonant, then leave
        # enough time for the instrumental reply to bloom.
        ramp = np.interp(time, [at - .38, at - .048, stop - .018, stop + .52], [0, 1, 1, 0])
        music *= (10 ** (-6.6 * (.5 - .5 * np.cos(np.pi * ramp)) / 20))[:, None]
        if proof:
            sf.write(proof / f'tata{i}.wav', line, rate)
        print(f'{at:.2f}–{stop:.2f} s  {cues[i][2]}')
    stereo = music + speech[:, None] * np.sqrt([.49, .51])
    if proof:
        sf.write(proof / 'music.wav', music, rate)
        sf.write(proof / 'speech.wav', speech, rate)
    take = np.tanh(stereo * 1.14) * .91
    print(f'{meter.integrated_loudness(take):.2f} LUFS, {20 * np.log10(np.max(abs(take))):.2f} dBFS')
    assert np.isfinite(take).all() and np.max(abs(take)) < .89
    # Same reference click and start padding as the mono banks. A single
    # stereo source keeps speech and accompaniment sample-aligned on seek.
    body = np.pad(take, ((round(.21 * rate), round(.06 * rate)), (0, 0)))
    body[round(.05 * rate)] = .91
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '2',
                    '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '96k', str(src / 'family.mp3')],
                   input=body.astype('<f4').tobytes(), check=True)
    (src / 'family.json').write_text(json.dumps({'winterPortrait': [.21, length]}) + '\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Directory for CC0 samples, model and speech takes')
    parser.add_argument('--proof', type=Path, help='Optional directory for solo stems and voice checks')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    if args.proof:
        args.proof.mkdir(parents=True, exist_ok=True)
    render(args.cache, args.proof)

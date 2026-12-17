# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm", "piper-tts==1.9.1", "pyworld==0.3.5", "setuptools<81"]
# ///
"""Original summer music. Radio Vacanța on the sand and a separate dance floor."""

import argparse
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

sys.dont_write_bytecode = True
from radio import pack
from studio import (
    Studio,
    empty,
    equalize,
    fade,
    filter_audio,
    hz,
    level,
    master,
    put,
    rate,
    rng,
    room,
    time,
)
from summer_voice import lines, links, refrain

tau = np.pi * 2

# Concert pitches. Bass, fifth above the bass, then the upper four notes.
# The bass walks down through the first phrase of the refrain.
chords = {
    'D':   (38, 45, 54, 57, 62, 64),
    'Ac':  (37, 45, 52, 57, 59, 64),
    'Bm':  (35, 42, 54, 57, 59, 62),
    'G':   (31, 38, 55, 59, 62, 69),
    'Df':  (30, 38, 54, 57, 62, 66),
    'Em':  (40, 47, 55, 59, 62, 66),
    'A':   (33, 40, 55, 57, 61, 64),
    'F#m': (30, 37, 52, 57, 61, 66),
    'E':   (40, 47, 56, 59, 62, 66),
    'A4':  (33, 40, 55, 57, 62, 64),
    'C':   (36, 43, 52, 55, 59, 64),
    'B':   (35, 42, 51, 57, 59, 66),
    'Am':  (33, 40, 52, 55, 60, 64),
}


@lru_cache(maxsize=80)
def patch(kind, midi):
    """Three period keyboard patches. Each speaks at its own rate."""
    t = time(2.6 if kind == 'pad' else 1.2)
    a = tau * hz(midi) * t
    if kind == 'bell':
        # A glassy two-operator pluck. The modulator dies before the bell.
        mod = 2.71 * np.sin(2.003 * a) * np.exp(-9 * t)
        x = np.sin(a + mod) + .43 * np.sin(2 * a + mod * .29) + .16 * np.sin(3.017 * a)
        x *= .68 * np.exp(-4.9 * t) + .32 * np.exp(-1.83 * t)
        return equalize(fade(x, .002, .092))
    if kind == 'pad':
        # Two detuned saws through a slow filter and a narrow pulse.
        x = signal.sawtooth(a * .997) + .73 * signal.sawtooth(a * 1.003)
        x += .46 * signal.square(a * .501, .4 + .07 * np.sin(t * 8))
        x = filter_audio(x, min(3900, 1700 + 1.44 * hz(midi)), order=4)
        return equalize(fade(x, .11, .26))
    # A muted pick and a short sweep. Let the plucked octave cut through
    # a loudspeaker that can't reproduce the bass fundamental.
    p = a + .68 * (1 - np.exp(-79 * t))
    x = np.sin(p) + .49 * np.sin(2 * p) + .35 * np.sin(3 * p) * np.exp(-9 * t)
    x += .26 * signal.sawtooth(p) * np.exp(-12 * t)
    return equalize(fade(np.tanh(x * 1.55) * np.exp(-2.87 * t), .0015, .091))


def play(out, voice, start, key, duration, volume):
    release = .12 if voice == 'pad' else .032
    take = patch(voice, key)[:round((duration + release) * rate)].copy()
    put(out, start, fade(take, 0, release), volume)


def echo(x, seconds, amount):
    n = round(rate * seconds)
    # A single tape repeat and a quieter, darker return.
    bounce = filter_audio(filter_audio(x, 355, 'highpass'), 3900)
    x[n:] += amount * bounce[:-n]
    x[n * 2:] += amount * amount * bounce[:-2 * n]


def drum_machine():
    t = time(.45)
    kick = np.sin(tau * (50.2 * t + 2.63 * (1 - np.exp(-45 * t)))) * np.exp(-12.2 * t)
    kick += filter_audio(rng.normal(size=len(t)), 2920) * .69 * np.exp(-415 * t)
    clap = empty(.32)
    for delay, vol in [(0, .66), (.011, 1), (.023, .69), (.034, .48)]:
        burst = rng.normal(size=len(t)) * np.exp(-t * (51 if delay else 105))
        put(clap, delay, burst, vol)
    clap = filter_audio(filter_audio(clap, 835, 'highpass'), 5010)
    # Gated reverb tail. Cut the bloom well before the next eighth note.
    gate = filter_audio(rng.normal(size=len(t)), 4800)
    gate += .74 * np.sin(tau * (183 * t + .94 * (1 - np.exp(-57 * t))))
    gate *= np.exp(-7.3 * t) * np.minimum(1, np.maximum(0, (.231 - t) * 50))
    return [equalize(fade(x, .0007, .016)) for x in [kick, clap, gate]]


def bar(studio, kit, skins, at, beat, lift, *, fill=False, club=False, muted=False):
    kick, clap, gate = skins
    for j in range(4):
        t = at + beat * j
        if not (fill and j == 3) and (not muted or j in (0, 2)):
            put(kit, t, kick, (.9 if club else .74) * lift)
        if j % 2:
            studio.drum(kit, 'snare', t + .005, .41 * lift, -1.65 if club else -.95, .18)
            put(kit, t + .011, clap, .51 * lift)
            put(kit, t + .018, gate, .34 * lift)
        if not muted:
            studio.drum(kit, 'hat', t + beat * .5, .19 * lift, .95, .18 if club or j == 3 else .11)
            studio.drum(kit, 'hat', t, .071 * lift, 1.52, .072)
            if lift >= .85:
                studio.drum(kit, 'shaker1', t + beat * .256, .13, 1.46, .082)
                studio.drum(kit, 'shaker2', t + beat * .756, .087, .4, .078)
    if fill:
        for i, d in enumerate((2.75, 3.02, 3.25, 3.63, 3.78)):
            studio.drum(kit, 'tom', at + beat * d, [.24, .38, .32, .44, .53][i], 1 - i * 2.45, .29)
    elif not muted:
        put(kit, at + beat * 3.748, kick, .21 * lift)


# The sax answers the seven-note refrain with an eight-bar verse. Each
# cell specifies the offset in eighths, the concert pitch and the length.
solo = [
    [(0, 66, 2.8), (3, 64, .89), (4, 62, 1.5), (6.5, 59, 1.4)],
    [(0, 62, 1), (1.5, 66, 1), (3, 67, 2), (5, 66, .7), (6, 62, 1.8)],
    [(0, 64, 2), (2, 67, .85), (3, 69, 3.72), (7, 67, .85)],
    [(0, 66, 3), (3.5, 62, 1.37), (5, 57, 2.6)],
    [(0, 59, 1.92), (2, 62, .94), (3, 64, .85), (4, 66, 2.78), (7, 69, .78)],
    [(0, 68, 1.32), (1.5, 66, .97), (3, 64, 1.86), (5, 62, 1), (6, 59, 1.76)],
    [(0, 62, 2.67), (3, 59, 1), (4, 62, 1.5), (6, 67, 1.26), (7.5, 71, .47)],
    [(0, 69, 2.91), (3, 67, .88), (4, 64, 1), (5, 61, 1), (6, 57, 1.75)],
]


def train(studio, proof):
    # Ultimul tren spre mare. Two quick returns to the hook, with a
    # verse for the sax in between. The DJ speaks over the instrumental
    # intro and the breakdown. Keep both hooks clear of the microphone.
    beat = .5
    hook = 'D Ac Bm G Df Ac Em A'
    chart = f'D Ac Bm G Df G A4 A {hook} Bm Em A D Bm E G A4 G Df Em A F#m G Bm A {hook} G A D D'.split()
    span = len(chart) * 4 * beat
    assert span == 88
    kit, bass, band, lead, song = (empty(span) for _ in range(5))
    skins = drum_machine()
    voice, harmony = refrain(studio, beat)
    for i, backing in [(8, .26), (32, .48)]:
        put(song, 4 * beat * i - .18, voice + backing * harmony)

    for i, name in enumerate(chart):
        at = .025 + i * 4 * beat
        root_note, five, *voicing = chords[name]
        chorus = 8 <= i < 16 or 32 <= i < 40
        verse = 16 <= i < 24
        solo_dj = i in (0, 1, 4, 5, 6, 24, 25, 28, 29, 30)
        stop = i == 43
        if not stop:
            bar(studio, kit, skins, at, beat, .92 if chorus else .8 if verse else .72,
                muted=i in (0, 1, 24, 25, 28, 29), fill=i in (3, 7, 15, 23, 31, 39, 42))
        else:
            put(kit, at, skins[0], .72)
        if i in (2, 8, 16, 20, 32, 36, 40, 43):
            studio.drum(kit, 'crash', at - .015, .255 if chorus else .296, .6, 1.64)
        # A clipped octave on the upbeats and a little anticipation
        # of the next bass note. Leave space for the first two DJ links.
        steps = [(0, root_note, .65), (1.25, five, .19), (1.54, root_note + 12, .29),
                 (2, root_note, .6), (2.76, root_note + 12, .18), (3.47, five, .34)]
        if i % 2:
            steps = [(0, root_note, .62), (.76, root_note + 12, .17), (1.48, five, .3),
                     (2.03, root_note, .47), (2.5, five, .38), (3.26, root_note + 12, .21),
                     (3.76, chords[chart[(i + 1) % len(chart)]][0], .16)]
        if i in (0, 1, 24, 25, 28, 29):
            steps = [(0, root_note, .9), (1.5, five, .32), (2.5, root_note + 12, .43)]
        if stop:
            steps = [(0, root_note, 2.2)]
        for t, n, d in steps:
            play(bass, 'rubber', at + beat * t + .008, n, beat * d, .86 if t % 1 < .1 else .63)
        for j, n in enumerate(voicing):
            play(band, 'pad', at + .004 * j, n, 1.2 if stop else 1.93, .185 if chorus else .146)
        # The electric piano is slightly behind the drummer. Shift the
        # top notes on the turnaround so it doesn't play the same shape.
        for t in ((0,) if stop else (0, 2.49) if solo_dj else (.51, 1.51, 2.49, 3.49)):
            for j, n in enumerate(voicing[:3]):
                pitch = n + 12 * int(j == 0 and i % 4 == 3)
                studio.note(band, 'electric', at + beat * t + .006 * j, pitch, .68 if t == 0 else .166, .21)
        if chorus or verse:
            for j in (0, 1, 3, 4, 6, 7):
                start = at + beat * (j / 2 + .248)
                play(band, 'bell', start, voicing[(j + i) % 4] + 12, .127, .117 if j % 2 else .086)
        if verse:
            for j, n, dur in solo[i - 16]:
                start = at + beat * j / 2
                studio.note(lead, 'saxv' if dur > 2.5 else 'sax', start, n,
                            beat * dur * .473, .86 if dur > 1 else .62, .83 if dur > 2 else .18)
                play(lead, 'bell', start + .017, n + 12, .22, .143)
        # Leave space for the singer's breath before the brass answers.
        if chorus and i % 2:
            reply = [(64, 69), (59, 62), (64, 69), (61, 64)][(i // 2) % 4]
            for j, n in enumerate(reply):
                studio.note(lead, 'brass', at + (3.03 + j * .51) * beat, n, .144, .27)
                studio.note(lead, 'brass', at + (3.03 + j * .51) * beat + .008, n - 12, .151, .176)
        if i in (6, 7, 26, 27, 30, 31):
            # Two bars of little runs signalling the handoff from the DJ.
            for j, k in enumerate([0, 1, 2, 3, 1, 2, 3, 2]):
                play(lead, 'bell', at + (j + .03) * beat / 2, voicing[k] + 12, .285, .14 + j * .042)
        if i in (0, 2, 8, 12, 32, 36, 40):
            # The ident shares the exact pitches and syncopation of the song.
            _, _, _, timing, melody, _ = lines[0 if i != 2 else 1]
            for b, end, n in zip(timing, timing[1:], melody):
                start = at + b * beat
                play(lead, 'bell', start, n + 12, (end - b) * beat * .88, .22 if chorus else .53)
                if i in (2, 40):
                    studio.note(lead, 'sax', start + .008, n + 12, (end - b) * beat * .91, .61, .22)
        if i in (42, 43):
            for j, n in enumerate([62, 66, 69, 74]):
                start = at if stop else at + j * .245
                studio.note(lead, 'trumpet' if stop else 'brass', start, n, .62 if stop else .21, .24, .33)
                play(lead, 'bell', start, n + 12, .78, .24)
    echo(lead, .75 * beat, .23)
    echo(song, .5 * beat, .094)
    bed = room(kit, .49, .19) + filter_audio(bass, 2900) + room(band, 1.16, .225) + room(lead, 1.35, .19)
    music = level(bed, -18.9)
    singers = level(song, -15.1)
    if proof:
        for name, bus in [('train', music), ('singers', singers), ('kit', kit), ('bass', bass), ('lead', lead)]:
            sf.write(proof / f'{name}.wav', bus, rate, subtype='FLOAT')
    return master(music + singers, .169, .0006)


def ring(studio):
    # Ora de bronz. A 128 BPM night shift in E minor, a brighter middle
    # eight and a final B7. Run the groove past both ends to print the
    # reverb and tape repeats across the splice.
    beat = 60 / 128
    chart = ['Em', 'C', 'G', 'B', 'Em', 'C', 'Am', 'B', 'G', 'D', 'Am', 'B', 'Em', 'C', 'B', 'B']
    answer = [
        [71, 74, 76, 79, 78, 76], [67, 72, 76, 74, 72, 67],
        [67, 71, 74, 76, 74, 71], [66, 71, 75, 78, 75, 71],
        [79, 78, 76, 71, 74, 76], [76, 74, 72, 67, 71, 72],
        [72, 71, 69, 64, 67, 69], [75, 76, 78, 83, 78, 75],
    ]
    n = len(chart)
    kit, bass, band, lead = (empty((n + 4) * 4 * beat) for _ in range(4))
    skins = drum_machine()
    for i in range(-2, n + 2):
        t = 4 * (i + 2) * beat
        k = i % n
        root_note, five, *voicing = chords[chart[k]]
        bar(studio, kit, skins, t, beat, 1, club=True, fill=k in (3, 7, 11, 15))
        if k % 4 == 0:
            studio.drum(kit, 'crash', t, .325, .4, 1.94)
        for j in range(4):
            for d, key, gain in [(0, root_note, .71), (.5, root_note + 12, .53), (.749, five, .27)]:
                play(bass, 'rubber', t + (j + d) * beat, key, .143 if d == 0 else .094, gain)
            for d in (0, 1, 2, 3):
                key = voicing[(d + j * 2) % 4]
                play(band, 'bell', t + beat * (j + d / 4), key + 12 * (d % 2), .096, .143 if d else .23)
        for key in voicing:
            play(band, 'pad', t, key, 3.78 * beat, .285)
        for j, (d, key) in enumerate(zip([0, .75, 1.26, 2, 2.75, 3.5], answer[k % 8])):
            start = t + d * beat
            dur = (.61 if j % 3 == 0 else .38) * beat
            studio.note(lead, 'synth', start, key, dur, .54, .41)
            play(lead, 'bell', start, key, dur, .39)
            if k >= 8:
                studio.note(lead, 'brass', start + .015, key - 12, .17, .27)
    echo(lead, .75 * beat, .26)
    piece = master(room(kit, .67, .23) + bass + room(band + lead, .94, .19), .18, .00052)
    pos, count, join = (round(t * rate) for t in (8 * beat, 4 * n * beat, .092))
    y = piece[pos:pos + count].copy()
    y[-join:] += np.linspace(0, 1, join) * (piece[pos - join:pos] - y[-join:])
    return y


def breakers():
    # Three uneven breakers in a cycle. The low swell arrives first,
    # followed by the white edge, the fizz and a softer receding wash.
    span = 13.42
    t = time(span + .4)
    sea = empty(span + .4)
    for when, height, pace in [(.2, .88, .91), (4.72, 1, 1.13), (9.03, .76, .87)]:
        u = ((t - when) % span) / pace
        rumble = filter_audio(filter_audio(rng.normal(size=len(t)), 63, 'highpass'), 291)
        edge = filter_audio(filter_audio(rng.normal(size=len(t)), 370, 'highpass'), 4400)
        pulse = np.clip(1 + filter_audio(rng.normal(size=len(t)), 7) * 7.6, .49, 1.37)
        sea += height * rumble * np.minimum(1, u / .76) * np.exp(-.60 * u) * 1.54
        foam = np.maximum(0, u - .72)
        sea += height * edge * pulse * np.minimum(1, foam / .36) * np.exp(-.99 * foam) * .19
        sea += edge * .026 * np.exp(-((u - 3.13) / .86) ** 2)
    # Small air pockets come up through the foam. Keep them quiet and
    # irregular enough that the listener hears texture, not a pitched part.
    for _ in range(670):
        start = rng.uniform(0, span)
        p = time(rng.uniform(.016, .074))
        y = np.sin(tau * rng.uniform(330, 1850) * p * (1 + p * 3.9))
        put(sea, start, fade(y * np.exp(-83 * p), .001, .01), rng.uniform(.002, .039))
    k = round(.4 * rate)
    sea[:k] += np.linspace(1, 0, k) * (sea[-k:] - sea[:k])
    return level(np.tanh(sea[:-k] * 2.71), -19)


def render(cache, proof):
    studio = Studio(cache)
    tracks = {'summerTrain': train(studio, proof), 'summerRing': ring(studio), 'summerSea': breakers()}
    announcements = {}
    for key, text, voice in links(studio):
        announcements[key] = text
        tracks[key] = voice
    for name, samples in tracks.items():
        seconds = len(samples) / rate
        print(f'{name:14s} {seconds:.2f} seconds, {20 * np.log10(np.max(np.abs(samples))):.2f} dBFS')
        if proof:
            sf.write(proof / f'{name}.wav', samples, rate)
    pack(tracks, announcements, bank='summer', text='summer-notices', seamless={'summerRing', 'summerSea'})


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Cache for the existing instruments and Romanian voice model')
    parser.add_argument('--proof', type=Path, help='Optional directory for solo parts and announcer takes')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    if args.proof:
        args.proof.mkdir(parents=True, exist_ok=True)
    render(args.cache, args.proof)

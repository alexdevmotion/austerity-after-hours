# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm"]
# ///
"""Cântecul tricolorului. A new small wind-band arrangement for Radio Plan."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import pyloudnorm as pyln
import soundfile as sf

sys.dont_write_bytecode = True
from studio import Studio, empty, filter_audio, master, put, rate, rng, room, root

# Ciprian Porumbescu, published in Vienna in 1880. Concert pitch, F major.
# Each row of the monophonic tune is a 3/4 bar. Durations are sixteenths.
# See the melody reproduced in Familia Paul Leu, No. 14 Plus Minus, 2011.
call = [(60, 3), (60, 1), (65, 6), (65, 2)]
answer = [(67, 3), (60, 1), (69, 4), (65, 4)]
tune = [
    call, answer,
    [(65, 3), (64, 1), (62, 4), (67, 4)],
    [(65, 3), (64, 1), (65, 8)],
    call, answer,
    [(65, 3), (64, 1), (62, 4), (69, 4)],
    [(69, 3), (68, 1), (69, 8)],
    [(69, 3), (70, 1), (72, 6), (69, 2)],
    [(70, 3), (72, 1), (74, 4), (70, 2), (67, 2)],
    [(65, 3), (62, 1), (60, 4), (65, 4)],
    [(69, 3), (67, 1), (65, 8)],
]

# The conductor gives three beats to the side drummer. Slightly lift the
# second phrase, broaden the last two bars and hold the final fermata.
length = 28.8
beats = [
    (.590, .620, .686),
    (.656, .674, .645), (.641, .660, .667), (.643, .673, .678), (.669, .730, .756),
    (.640, .643, .629), (.637, .643, .651), (.630, .654, .672), (.650, .705, .766),
    (.632, .640, .633), (.625, .635, .673), (.663, .690, .777), (.751, 1.150, 1.320),
]
downbeats = .082 + np.r_[0, np.cumsum(beats)]


def at(bar, beat=0):
    pos = 3 * bar + beat
    return float(np.interp(pos, np.arange(len(downbeats)), downbeats))


# Bass, two inner voices, length in beats. The horns carry common notes
# over the bar while the tuba and tenor trombone trade downbeats.
parts = [
    [(41, 53, 57, 3)],
    [(36, 52, 58, 1), (45, 53, 60, 1), (41, 53, 57, 1)],
    [(46, 50, 58, 2), (36, 52, 58, 1)],
    [(36, 53, 57, .75), (36, 52, 58, .25), (41, 53, 57, 2)],
    [(45, 53, 60, 3)],
    [(43, 52, 58, 1), (45, 53, 60, 2)],
    [(46, 50, 58, 2), (38, 53, 57, 1)],
    [(45, 52, 61, 2), (40, 55, 61, 1)],
    [(38, 53, 57, 1), (45, 53, 60, 2)],
    [(46, 50, 53, 2), (43, 50, 58, 1)],
    [(46, 50, 58, 1), (45, 53, 57, 1), (43, 50, 58, 1)],
    [(36, 53, 57, .75), (36, 52, 58, .25), (41, 53, 57, 2)],
]
swell = [1, .92, .99, .89, .78, .82, .88, .91, 1.04, 1.13, 1.05, 1.13]


def perform(studio, proof):
    front, reeds, middle, bass, drums = (empty(length) for _ in range(5))

    def breath(bus, name, start, end, pitch, gain, gap=.036, release=.064):
        # The reeds speak later than the brass. Give a held note a slight
        # crescendo and ease the air off before the next tongue attack.
        early = {'clarinet': .054, 'tongue': .024, 'flute': .03, 'horn': .031}.get(name, .012)
        dur = end - start + early - gap
        wave = studio.render(name, pitch + rng.normal(0, .021), dur, release=release)
        if dur > .37:
            curve = np.interp(np.linspace(0, 1, len(wave)), [0, .16, .63, .93, 1], [.97, .87, 1.04, .93, .73])
            wave *= curve
        put(bus, start - early + rng.normal(0, .005), wave, gain * rng.uniform(.965, 1.035))

    def roll(start, end, count, lo, hi):
        for j, t in enumerate(np.linspace(start, end, count, endpoint=False)):
            gain = lo + (hi - lo) * j / count
            studio.drum(drums, 'rattle', t - .019, gain * (1 if j % 2 else .81), rng.uniform(-1.3, .7), .115)

    # A rim flam, two hands answering and a press roll into the first C.
    for i, g in [(0, .44), (.26, .22), (.50, .31), (.75, .21), (1, .49), (1.51, .35)]:
        studio.drum(drums, 'marchA' if i % 1 else 'marchB', at(0, i) - .019, g, -.66, .32)
    roll(at(0, 1.7), at(1) - .024, 17, .073, .28)
    for bar, (line, chords, weight) in enumerate(zip(tune, parts, swell, strict=True), 1):
        assert sum(d for _, d in line) == 12 and sum(d for *_, d in chords) == 3
        reed_solo = bar in (5, 6, 7)
        last = bar == 12
        pos = 0
        for n, d in line:
            start, end = at(bar, pos / 4), at(bar, (pos + d) / 4)
            accent = weight * (1.07 if not pos else .77 if d < 3 else 1)
            final = last and d == 8
            short = d <= 2
            # The clarinet takes the repeated line. The first trumpet
            # rejoins on the high A, with a flute above the last phrase.
            if not reed_solo or (bar == 7 and pos == 8):
                gain = .68 if short else .74
                breath(front, 'brass' if short else 'trumpet', start, end, n, gain * accent,
                       .013 if short else .046, .21 if final else .053)
            if reed_solo or bar >= 8 or d > 2:
                voice = 'tongue' if short else 'clarinet'
                gain = .91 if reed_solo else .37 if bar >= 8 else .29
                breath(reeds, voice, start, end, n + (.19 if short else 0), gain * accent,
                       .012 if short else .024, .17 if final else .052)
            if bar >= 9 or (bar == 8 and d == 8):
                breath(reeds, 'flute', start + .008, end, n + 12, .23 * accent, .028, .14 if final else .047)
            if bar >= 9 and d >= 3:
                breath(front, 'brass', start + .009, min(end, start + .27), n - .11, .26 * accent)
            pos += d

        pos = 0
        for root_note, low, high, count in chords:
            start, end = at(bar, pos), at(bar, pos + count)
            final = last and pos == 1
            if count > .25:
                breath(bass, 'tuba', start, min(end, start + .75), root_note, .65 * weight)
            for n in (low, high):
                breath(middle, 'horn', start, end, n, .245 * weight, .048, .17 if final else .086)
            if final:
                # The tuba attack gives way to a sustained low F.
                breath(bass, 'horn', start, end, 41, .47, .09, .23)
                breath(middle, 'trumpet', start + .017, end, 60, .32, .064, .196)
            elif count >= 2:
                for j in range(1, count):
                    off = at(bar, pos + j)
                    breath(middle, 'trombone', off, off + .29, high if j == 1 else low, weight * .32)
            pos += count

        # The middle phrase leaves space around the clarinet.
        strength = weight * (.51 if reed_solo else 1)
        studio.drum(drums, 'kick', at(bar), .68 * strength, -1.65, .56)
        studio.drum(drums, 'marchB', at(bar) - .02, .38 * strength, -.36, .34)
        if bar in (1, 9):
            studio.drum(drums, 'crash', at(bar) - .042, .37 * weight, -.88, 1.35)
        if last:
            roll(at(bar, .035), at(bar, 1), 15, .076, .34)
            studio.drum(drums, 'kick', at(bar, 1), 1.02, -2.29, .75)
            studio.drum(drums, 'crash', at(bar, 1) - .044, .66, -1.41, 2.64)
        else:
            for i, g in [(.75, .165), (1, .265), (1.52, .12), (2, .205)]:
                studio.drum(drums, 'rattle' if i % 1 else 'marchA', at(bar, i) - .019, strength * g, .61, .22)
            if bar in (4, 8, 10, 11):
                roll(at(bar, 2.27), at(bar + 1) - .023, 10, .061, .206 * weight)

    # Short instrumental replies fit inside the held notes and breaths.
    for bar, first, pitches in [(4, 1.5, (69, 67, 65)), (8, 1.5, (76, 73, 69))]:
        for j, n in enumerate(pitches):
            beat = first + .5 * j
            breath(reeds, 'flute', at(bar, beat), at(bar, beat + .48), n + 12, .214)
    if proof:
        for name, bus in [('front', front), ('reeds', reeds), ('middle', middle), ('bass', bass), ('drums', drums)]:
            sf.write(proof / f'{name}.wav', bus, rate, subtype='FLOAT')
    band = room(front + reeds, 1.21, .235) + room(middle + bass, 1.53, .32)
    mix = filter_audio(band + room(drums, .86, .195), 6840)
    return master(mix, .166, .00072)


def write_clip(name, wave):
    """Single-cut mono bank, with the same decoder alignment mark as Radio Plan."""
    assert np.isfinite(wave).all() and .01 < np.max(abs(wave)) <= .95
    out = root / 'src/audio' / name
    body = np.pad(wave, (round(.21 * rate), round(.06 * rate)))
    body[round(.05 * rate)] = .91
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1',
                    '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '80k', str(out.with_suffix('.mp3'))],
                   input=body.astype('<f4').tobytes(), check=True)
    out.with_suffix('.json').write_text(json.dumps({name: [.21, len(wave) / rate]}) + '\n')
    print(f'{name} {len(wave) / rate:.3f} s, {pyln.Meter(rate).integrated_loudness(wave):.2f} LUFS')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Cache for the CC0 instrument notes')
    parser.add_argument('--proof', type=Path, help='Optional directory for solo parts')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    if args.proof:
        args.proof.mkdir(parents=True, exist_ok=True)
    write_clip('tricolor', perform(Studio(args.cache), args.proof))

# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm", "piper-tts==1.9.1", "pyworld==0.3.5", "setuptools<81"]
# ///
"""Original intercom, cableway, wildlife and score for the Făgăraș road."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import signal

sys.dont_write_bytecode = True
from cast import colour
from radio import pack
from studio import Studio, empty, fade, filter_audio, level, put, rate, room, root, time

rng = np.random.default_rng(1974)
tau = 2 * np.pi


def dialogue():
    # The co-driver, station, HUD and bank all start from the same words.
    script = """
import {paceLines} from './src/carpati/notes.ts'
import {calls} from './src/audio/mountain/lines.ts'
console.log(JSON.stringify({...paceLines,...calls}))
"""
    return json.loads(
        subprocess.check_output(
            ['node', '--experimental-transform-types', '--no-warnings', '--input-type=module', '-e', script],
            cwd=root,
        )
    )


def record(studio, words):
    recordings = {}
    for key, line in words.items():
        cabin = key in ('passUp', 'passDown', 'passTop', 'passBottom')
        count = key in ('passOne', 'passTwo', 'passThree')
        # Alternate orthography guides the local voice on stânga.
        # Brief breaths separate the two opening turns and the numbers.
        reading = line.replace('stânga', 'stînga').replace('Stânga', 'Stînga')
        reading = reading.replace(' scurtă.', ', scurtă.')
        if count:
            reading = reading.replace('!', '.')
        take = studio.speech(key + 'B', line, 1.08) if cabin else studio.speech(key + 'C', reading, 1.01)
        # Keep the co-driver crisp, close and a little brighter than the
        # radio. The station attendant speaks into a narrow, reverberant PA.
        if cabin:
            voice = colour(take, 166, 1.066)
            direct = filter_audio(filter_audio(voice, 255, 'highpass'), 3420, order=4)
            x = np.tanh(level(direct, -13.6) * 1.76)
            x = room(np.r_[x, empty(0.21)], 0.81, 0.23)
        else:
            x = filter_audio(take, 142, 'highpass')
            x += 0.192 * filter_audio(x, 1420, 'highpass')
            if count and len(x) > rate * 0.6:
                x = signal.resample_poly(x, 1000, round(len(x) * 1000 / (rate * 0.6)))
            x = np.tanh(level(x, -12.5) * 1.46)
            x = room(filter_audio(x, 8020), 0.24, 0.043)
        recordings[key] = np.r_[level(fade(x), -16.8 if cabin else -15.85), empty(0.124)]
        print(f'{len(x) / rate:5.2f}s {line}', flush=True)
    return recordings


def song(studio):
    """Sub muchia Bâlii. Eight bars up the ridge, eight bars back, in 7/8."""
    # The low string marks 3+2+2. The wooden flute pulls a little against
    # the pulse. A fiddle answers one octave lower on the way back.
    beat = 0.262
    out = empty(16 * 7 * beat + 1.69)
    melody = [
        [(0, 76, 2.45), (3, 79, 0.79), (4, 81, 0.71), (5, 83, 1.77)],
        [(0, 81, 1.81), (2, 79, 0.69), (3, 78, 3.13)],
        [(0, 76, 2.63), (3, 74, 0.82), (4, 72, 0.89), (5, 74, 1.53)],
        [(0, 71, 3.55), (5, 71, 0.76), (6, 74, 0.77)],
        [(0, 76, 2.84), (3, 79, 1.54), (5, 83, 0.91), (6, 81, 0.77)],
        [(0, 79, 2.28), (3, 78, 0.82), (4, 79, 0.74), (5, 81, 1.74)],
        [(0, 78, 1.98), (2, 76, 0.86), (3, 75, 1.66), (5, 71, 0.92), (6, 75, 0.83)],
        [(0, 76, 5.44)],
        [(0, 83, 1.67), (2, 81, 0.8), (3, 83, 0.85), (4, 84, 0.83), (5, 86, 1.77)],
        [(0, 84, 1.66), (2, 83, 0.67), (3, 81, 1.88), (5, 79, 0.76), (6, 78, 0.78)],
        [(0, 76, 2.37), (3, 78, 0.74), (4, 79, 0.87), (5, 81, 1.75)],
        [(0, 83, 3.58), (5, 81, 0.74), (6, 79, 0.82)],
        [(0, 81, 1.68), (2, 79, 0.74), (3, 78, 1.68), (5, 76, 1.75)],
        [(0, 74, 2.63), (3, 72, 0.76), (4, 71, 0.82), (5, 69, 1.61)],
        [(0, 71, 1.69), (2, 75, 0.8), (3, 78, 0.87), (4, 76, 0.81), (5, 75, 1.61)],
        [(0, 76, 5.34)],
    ]
    harmony = [
        (40, 55, 59),
        (38, 54, 57),
        (36, 52, 55),
        (35, 54, 57),
        (40, 55, 59),
        (33, 52, 60),
        (35, 51, 57),
        (40, 55, 59),
        (43, 55, 59),
        (38, 54, 57),
        (33, 52, 60),
        (40, 55, 59),
        (38, 54, 57),
        (33, 52, 60),
        (35, 51, 57),
        (40, 55, 59),
    ]
    for bar, (notes, (bass, third, fifth)) in enumerate(zip(melody, harmony)):
        origin = 0.29 + 7 * beat * bar
        for offset, midi, duration in notes:
            at = origin + offset * beat + 0.017 * np.sin(tau * bar / 8)
            accent = 1.08 if offset == 0 else 0.86 if duration < 1 else 0.98
            if (offset == 0 and bar in [0, 3, 5, 8, 11, 12]) or (offset == 5 and bar in [4, 9]):
                studio.note(out, 'flute', at - 0.072, midi - 2, 0.037, 0.51)
            studio.note(
                out, 'flute', at, midi, beat * duration, 0.73 * accent, 1.5 if duration > 1.4 else 0.18, 0.07
            )
            if bar in [4, 5, 6, 7] or bar >= 10:
                studio.note(
                    out, 'violin', at + 0.018, midi - 12, beat * duration * 1.04, 0.34 * accent, 0.4, 0.078
                )
            if offset == 0 and bar != 15:
                studio.note(out, 'horn', at - 0.033, bass + 12, beat * 5.2, 0.14, release=0.36)
        if bar == 0:
            continue
        studio.note(out, 'bass', origin, bass, beat * 3.35, 0.49)
        if bar in [3, 7, 11, 15]:
            studio.note(out, 'clarinet', origin + 0.072, notes[0][1] - 12, beat * 3.38, 0.44, release=0.28)
        for t, pitch in [(0, bass + 12), (1.5, third), (3, fifth), (4, third + 12), (5, fifth), (6, third)]:
            if bar == 15 and t > 3:
                continue
            at = origin + t * beat
            studio.note(out, 'harp', at, pitch, 0.62, 0.225)
            studio.note(out, 'wire', at + 0.013, pitch + 12, 0.46, 0.18)
            if t in (3, 5):
                studio.note(out, 'viola', at, third, 0.177, 0.267)
                studio.note(out, 'bow', at + 0.011, fifth + 12, 0.15, 0.16)
        if 4 <= bar < 15:
            studio.drum(out, 'frame', origin, 0.38, -1.6)
            studio.drum(out, 'frame', origin + beat * 3, 0.133, 2.5)
            studio.drum(out, 'frame', origin + beat * 5, 0.164, 3.5)
    y = level(filter_audio(out, 47, 'highpass'), -16.3)
    y = np.tanh(room(y * 1.38, 1.63, 0.28))
    # A quiet, farther return from the opposite crag.
    put(y, 0.298, filter_audio(y, 2220), 0.116)
    return level(fade(y, 0.022, 1.16), -17.9)


def noise(t, low, high):
    x = filter_audio(filter_audio(rng.normal(size=len(t)), low, 'highpass', 3), high, order=3)
    return x / np.std(x)


def wrap(y, seconds=0.47):
    # Equal-power overlapped join. The encoder also gets wrapped handles.
    n = round(seconds * rate)
    a = np.linspace(0, 0.5 * np.pi, n)
    y[:n] = np.sin(a) * y[:n] + np.cos(a) * y[-n:]
    return level(y[:-n], -18.3)


def valley():
    t = time(9.46)
    hiss = noise(t, 480, 2630)
    wind = noise(t, 101, 414) * (0.79 + 0.18 * np.sin(t * 2.85))
    wind += hiss * (0.25 + 0.06 * np.sin(t * 4.31))
    for pitch, centre in [(586, 2.57), (861, 6.78), (432, 7.7)]:
        u = t - centre
        wind += 0.18 * np.sin(tau * pitch * (u - 0.016 * u * u) + 1.4 * np.sin(t * 12)) * np.exp(-2 * u * u)
    wind *= 0.72 + 0.19 * np.sin(t * 1.62) + 0.082 * np.sin(t * 2.49)
    t = time(7.84)
    falls = noise(t, 57, 275) * 0.45 + noise(t, 220, 3780) * 0.62 + noise(t, 1600, 9450) * 0.68
    falls *= 0.79 + 0.06 * np.sin(t * 3.21) + 0.058 * np.cos(t * 7.9)
    u = time(0.064)
    for _ in range(1200):
        pitch = rng.uniform(340, 2570)
        bubbles = np.sin(tau * pitch * (u + rng.uniform(1.7, 9.5) * u * u))
        put(falls, rng.uniform(0, t[-1]), bubbles * np.exp(-124 * u), rng.uniform(0.02, 0.87))
    return {'passWind': wrap(wind), 'passFalls': wrap(falls)}


def ropeway():
    t = time(5.58)
    # Stranded wire running across a pair of steel sheaves. Two resonances
    # slightly out of tune beat against the bearings and the rope pitch.
    cadence = tau * (7.82 * t + 0.107 * np.sin(t * 2.7) + 0.043 * np.sin(t * 5.13))
    line = noise(t, 91, 472) * 0.46 + noise(t, 1180, 4130) * 0.086
    for p, power in [(54.7, 0.36), (56.2, 0.26), (148, 0.21), (325.3, 0.15), (655, 0.05)]:
        line += power * np.sin(tau * p * t + 0.58 * np.sin(cadence))
    line *= 0.7 + 0.06 * np.sin(cadence) + 0.09 * np.sin(cadence * 2) + 0.18 * np.cos(0.91 * t)
    line += noise(t, 598, 1215) * 0.23 * np.exp(-6 * (1 + np.cos(cadence)))
    t = time(0.91)
    doors = noise(t, 740, 4100) * 0.134 + noise(t, 145, 460) * 0.46
    doors += np.sin(tau * 372 * (t - 0.119 * t * t)) * 0.19 + 0.083 * np.sin(166 * tau * t)
    doors *= np.sin(np.pi * t / t[-1]) ** 0.54 * (1 + 0.19 * np.sin(t * 118))
    doors += noise(t, 168, 3770) * np.exp(-49 * t) * 1.01
    u = time(0.62)
    clank = noise(u, 121, 3700) * np.exp(-89 * u)
    for f, strength, decay in [(88, 0.9, 15), (222, 0.57, 17), (1590, 0.29, 33), (744, 0.39, 13)]:
        clank += strength * np.cos(tau * f * u) * np.exp(-decay * u)
    hit = empty(0.92)
    for i, gap in enumerate([0, 0.035, 0.106, 0.145, 0.213]):
        put(hit, gap + 0.018, clank, [0.6, 0.45, 0.77, 0.48, 0.41][i])
    hit += noise(time(0.92), 183, 468) * 0.34 * np.exp(-110 * (time(0.92) - 0.116) ** 2)
    return {
        'passCable': wrap(line),
        'passLatch': level(fade(clank, 0.001), -17),
        'passCarriage': level(fade(hit), -17.3),
        'passDoors': level(fade(doors), -17.3),
    }


def calls():
    out = {}
    # Durations, glides in Hz, and the strength of the reflected call.
    sequences = {
        'passHawk': [
            (0, 0.73, [1410, 1960, 1820, 1610, 1200, 940], 0.66),
            (0.87, 0.275, [1550, 1740, 1400, 1160], 0.38),
        ],
        'passThrush': [
            (0, 0.136, [1860, 2520, 2790], 0.65),
            (0.165, 0.084, [2150, 1620, 1560], 0.65),
            (0.291, 0.193, [1560, 1880, 2610, 2280], 0.79),
            (0.6, 0.11, [2370, 2260, 2940], 0.71),
            (0.748, 0.17, [2110, 1890, 1730], 0.5),
        ],
        'passCuckoo': [(0, 0.216, [697, 720, 709, 698], 0.89), (0.249, 0.34, [584, 582, 570], 0.82)],
    }
    for key, notes in sequences.items():
        x = empty(2.45)
        for at, duration, pitches, strength in notes:
            t = time(duration)
            freq = np.interp(t, np.linspace(0, duration, len(pitches)), pitches)
            freq += np.sin(t * 157) * rng.uniform(7, 22)
            phase = np.cumsum(freq) * tau / rate
            y = np.sin(phase) + 0.17 * np.sin(phase * 2) + 0.055 * np.sin(phase * 3)
            y += noise(t, 1300, 5400) * (0.15 if key == 'passHawk' else 0.082)
            put(x, at + 0.019, fade(y, 0.018, 0.062), strength)
        put(x, 0.19, filter_audio(x, 2840), 0.21)
        out[key] = level(room(x, 1.52, 0.23), -18.75)
    for key, pitch in [('passBell', 427), ('passSteeple', 158)]:
        large = key == 'passSteeple'
        t = time(4.21 if large else 1.09)
        x = noise(t, 891, 3167) * np.exp(-105 * t) * 0.46
        for i, q in enumerate([1, 1.021, 1.43, 2.053, 2.52, 3.711, 4.81]):
            decay = (0.91 + 0.51 * i) * (1 if large else 5.1)
            x += np.sin(tau * pitch * q * t) * np.exp(-decay * t) / (1 + i * 0.36)
        out[key] = level(room(fade(x, 0.0015), 1.04, 0.2), -18)
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Piper, instrumental samples and speech take cache')
    cache = parser.parse_args().cache
    cache.mkdir(parents=True, exist_ok=True)
    studio = Studio(cache)
    words = dialogue()
    cuts = record(studio, words)
    cuts.update(valley())
    cuts.update(ropeway())
    cuts.update(calls())
    cuts['passSong'] = song(studio)
    bank = 'mountain/pass'
    (root / 'src/audio/mountain').mkdir(parents=True, exist_ok=True)
    pack(cuts, words, bank=bank, text=bank + '-lines', seamless={'passCable', 'passWind', 'passFalls'})

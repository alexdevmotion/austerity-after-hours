# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm", "piper-tts==1.9.1", "pyworld==0.3.5", "setuptools<81"]
# ///
"""Render the M2 in a separate, lazily decoded bank. No train audio samples."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import signal

sys.dont_write_bytecode = True
from neighbours import overlap
from radio import pack
from studio import Studio, fade, filter_audio, level, put, rate, root, time

rng = np.random.default_rng(19791119)
tau = 2 * np.pi
# Record the same station names and receipts the passenger reads on screen.
stations, receipts = json.loads(subprocess.check_output([
    'node', '--experimental-transform-types', '--input-type=module', '-e',
    "import {metroStops} from './src/metro-stops.ts';"
    "import {parcels} from './src/metro/lost.ts';"
    "console.log(JSON.stringify([metroStops.map(s=>s.name), parcels.map(p=>p.line)]))",
], cwd=root))
captions = {
    'm2Close': 'Atenție, se închid ușile!',
    'm2CloseB': 'Atenție, se închid ușile!',
    'm2Pipera': 'Trenul circulă în direcția Pipera.',
    'm2Imgb': 'Trenul circulă în direcția Depoul I.M.G.B.',
    'm2Line': 'Tovarăși călători, vă rugăm să nu depășiți linia continuă.',
    **{f'm2Next{i}': f'Urmează stația {name}.' for i, name in enumerate(stations)},
    **{f'm2At{i}': f'Stația {name}.' for i, name in enumerate(stations)},
}


def voices(studio):
    # Stage a driver at a narrow-band cab microphone. The three hall
    # announcements have a second voice on the platform's PA circuit.
    # The default phonemizer stresses the second syllable of "ușile".
    # Give the first vowel the stress and spell out the depot's initials.
    readings = {
        'm2Close': ('Atenție, se închid [[ˈuʃʲile!]]', 0.997),
        'm2CloseB': ('Atenție! Se închid [[ˈuʃile!]]', 0.96),
        'm2Imgb': ('Trenul circulă în direcția Depoul, [[i me dʒe bˈe.]]', 1.02),
        'm2Line': (captions['m2Line'], 1.05),
    }
    for key, text in captions.items():
        platform = key in ('m2Line', 'm2Pipera', 'm2Imgb')
        default = (text.replace('Unirii II', 'Unirii doi'), 0.97 if platform else 0.91)
        x = studio.speech(key, *readings.get(key, default))
        x = signal.resample_poly(x, 1000, 1053 if platform else 941)
        x = filter_audio(filter_audio(x, 321 if platform else 280, 'highpass'), 3680, order=4)
        cone = signal.lfilter(*signal.iirpeak(1675, 1.63, fs=rate), x)
        x = np.tanh(level(x + 0.46 * cone, -14) * (2.12 if platform else 1.73))
        x += 0.006 * rng.normal(size=len(x))
        yield key, level(fade(x, 0.005, 0.043), -16)


def counter(studio):
    from cast import colour

    # A shift worker, a young supporter, a shopper and an older traveller.
    # Split on a sentence boundary so the second thought can wait for a PA.
    roles = [(0, 1, 0.944, 0.964), (149, 1.055, 0.952, 1.061),
             (173, 1.087, 0.951, 1.019), (0, 1, 0.981, 0.885)]
    if len(receipts) != len(roles):
        raise ValueError('Check lost-and-found dialogue against the M2 cast')
    for i, (line, (target, tone, pace, speed)) in enumerate(zip(receipts, roles)):
        first, last = line.rsplit('. ', 1)
        for half, words in zip('AB', [first + '.', last]):
            key = f'm2Owner{i}{half}'
            text = words.replace('lînă', 'lână')
            # Give the lunch pail its final stress and the shopper a beat
            # longer on the teasing last sentence.
            if text.endswith('sufertaș.'):
                x = studio.speech(key, text.replace('sufertaș.', '[[sufertˈaʃ!]]'), 1.01)
            else:
                x = studio.speech(key, text, 1.08 if key == 'm2Owner2B' else pace)
            x = signal.resample_poly(x, 1000, round(speed * 1000))
            if target:
                x = colour(x, target, tone)
            x = np.tanh(level(filter_audio(x, 113, 'highpass'), -13.1) * 1.63)
            yield key, words, level(fade(x), -16.7)


def noise(t, low, high):
    x = filter_audio(filter_audio(rng.normal(size=len(t)), low, 'highpass'), high)
    return x / np.std(x)


def resonance(x, modes):
    out = np.zeros_like(x)
    for hz, q, weight in modes:
        tone = signal.lfilter(*signal.iirpeak(hz, q, fs=rate), x)
        out += weight * tone / np.std(tone)
    return out


def join(x, seconds=0.36):
    return level(overlap(x, seconds), -19)


def platform():
    # Ventilation, strip-light ballast and the rattle of the escalator chain.
    t = time(3.95)
    shaft = noise(t, 38, 172)
    lamps = 0.46 * np.sin(tau * 100 * t) + 0.21 * np.sin(tau * 200 * t + 0.4)
    draft = (1 + 0.29 * np.sin(2.7 * t)) * (0.32 * noise(t, 262, 1100) + 0.17 * noise(t, 1580, 4160))
    yield 'm2Vent', join(shaft + lamps + draft, 0.45)
    t = time(3.15)
    shaft = tau * 23.8 * t + 0.095 * np.sin(7 * t)
    chain = (t + 0.007 * np.sin(shaft / 18)) % 0.61
    tread = 0.67 * np.cos(4 * shaft) + 0.36 * np.sin(20 * shaft)
    tread += noise(t, 76, 630) * (0.54 + 1.3 * np.exp(-chain * 17))
    tread += noise(t, 640, 3800) * (0.23 + 0.6 * np.exp(-chain * 25)) * (1 + 0.42 * np.cos(shaft))
    yield 'm2Escalator', join(tread, 0.71)


def running_gear():
    # The converter runs at a fixed speed even with the traction cut off.
    t = time(2.48)
    rotor = tau * 49.63 * t + 0.073 * np.sin(8.1 * t)
    vent = 0.24 * np.cos(rotor) + 0.36 * np.sin(2 * rotor) + 0.094 * np.cos(8 * rotor)
    vent += 0.3 * noise(t, 42, 242) + 0.112 * noise(t, 290, 1510) * (1 + 0.39 * np.sin(rotor))
    yield 'm2Converter', join(vent, 0.48)

    # The pitch of the DC motor, gear mesh and brush chatter follows the
    # wheels. The pair of bogies drift slightly relative to one another.
    t = time(2.67)
    drive = np.zeros_like(t)
    for speed in [15.9, 15.96]:
        wheel = tau * t * speed / (np.pi * 0.9)
        axle = wheel * 5.7 + 0.026 * np.sin(wheel) + 0.012 * np.sin(8.2 * t)
        drive += 0.38 * np.sin(2 * axle) + 0.64 * np.sin(4 * axle + 0.18 * np.sin(wheel))
        drive += 0.36 * np.sin(7 * axle) + 0.33 * np.cos(14 * axle + 0.05 * np.sin(axle))
        drive += 0.18 * np.cos(28 * axle) + 0.05 * np.sin(42 * axle)
        drive += 0.13 * noise(t, 350, 1870) * (1 + 0.52 * np.sin(14 * axle))
    yield 'm2Drive', join(drive, 0.53)

    t = time(4.37)
    air = noise(t, 33, 3300)
    rail = resonance(air, [(52, 4, 1), (78, 4, 0.77), (124, 7, 0.51), (373, 11, 0.34), (843, 21, 0.21)])
    low = noise(t, 28, 132) * (0.82 + 0.19 * np.sin(10.3 * t))
    wind = noise(t, 97, 1290) + 0.48 * noise(t, 1350, 4920)
    yield 'm2Rail', join(rail + low + wind * (0.51 + 0.13 * np.sin(31.3 * t) + 0.15 * np.sin(4.2 * t)), 0.63)

    # A flange rings at its own resonances as the wheels slow. The quieter,
    # low brake-shoe scrape survives the pull-down at the end of the stop.
    t = time(2.64)
    scrape = noise(t, 223, 2920)
    metal = resonance(scrape, [(452, 60, 0.38), (992, 165, 0.54), (1627, 219, 0.57), (2640, 310, 0.28)])
    bend = np.cos(tau * 985 * t + 3.8 * np.cos(5.1 * t)) + 0.41 * np.sin(tau * 1971 * t)
    pressure = 0.69 + 0.19 * np.sin(9.7 * t) + 0.15 * np.cos(5.63 * t)
    yield 'm2Brake', join(pressure * (metal + bend * (0.64 + 0.49 * np.sin(11.6 * t))) + 0.28 * scrape, 0.47)


def contact(length, modes, surface, attack=0.0007):
    t = time(length)
    y = surface * noise(t, 253, 4100) * np.exp(-75 * t)
    for hz, strength, decay in modes:
        y += strength * np.cos(tau * hz * t) * np.exp(-t / decay)
    return fade(y, attack, 0.04)


def mechanisms():
    # Single wheel hit. The mixer schedules the trailing axle 2.2 m later.
    wheel = contact(0.35, [(65, 1.15, 0.062), (171, 0.91, 0.035), (420, 0.39, 0.028), (1136, 0.31, 0.043)], 0.73)
    put(wheel, 0.024, wheel.copy(), -0.29)
    yield 'm2Joint', level(wheel, -19)
    relay = contact(0.165, [(209, 0.53, 0.037), (490, 0.74, 0.021), (1377, 0.5, 0.013)], 0.69)
    put(relay, 0.038, relay.copy(), 0.44)
    yield 'm2Relay', level(relay, -21)
    t = time(0.9)
    valve = noise(t, 411, 3200) * np.exp(-t * 6.21) + 0.72 * noise(t, 1450, 6140) * np.exp(-t * 12)
    valve += noise(t, 77, 290) * (t * 14) * np.exp(-t * 11.6)
    yield 'm2Valve', level(fade(valve, 0.022, 0.042), -19)
    # Sliding leaves, pressure falling and rubber seals meeting.
    t = time(0.97)
    p = 0.5 - 0.5 * np.cos(np.pi * t)
    runners = resonance(noise(t, 112, 4510), [(173, 7, 0.58), (315, 4, 0.3), (982, 11, 0.27)])
    runners *= np.sin(np.pi * t) * (1 + 0.55 * np.sin(tau * p * 13))
    runners += 0.8 * noise(t, 1253, 4280) * np.exp(-t * 4.8)
    put(runners, 0.016, relay, 0.77)
    yield 'm2Slide', level(fade(runners, 0.008, 0.058), -17.5)
    leaves = contact(0.41, [(88, 1.04, 0.064), (153, 0.51, 0.072), (264, 0.48, 0.044), (621, 0.34, 0.02)], 0.49)
    put(leaves, 0.045, relay, 0.76)
    put(leaves, 0.084, leaves.copy(), -0.28)
    yield 'm2Seal', level(leaves, -18)


def render(cache):
    cache.mkdir(parents=True, exist_ok=True)
    studio = Studio(cache)
    words = dict(voices(studio))
    lines = captions.copy()
    for key, text, samples in counter(studio):
        words[key] = samples
        lines[key] = text
    continuous = {**dict(platform()), **dict(running_gear())}
    pack({**words, **continuous, **dict(mechanisms())}, lines, bank='metro', text='metro-lines', seamless=continuous)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Local directory for the voice model and synthesized speech takes')
    render(parser.parse_args().cache)

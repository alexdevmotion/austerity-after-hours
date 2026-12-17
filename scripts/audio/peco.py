# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm", "piper-tts==1.9.1", "pyworld==0.3.5", "setuptools<81"]
# ///
"""Render the PECO forecourt, including the meter, motor and six spoken lines."""

import argparse
import sys
from pathlib import Path

import numpy as np
from scipy import signal

sys.dont_write_bytecode = True
from cast import colour
from neighbours import overlap
from radio import pack
from studio import Studio, fade, filter_audio, level, put, rate, room, time

rng = np.random.default_rng(19891217)
tau = 2 * np.pi

# Three motorists and the attendant. Keep the question about registration
# plates open so the reply works on either Sunday of the driving rota.
script = {
    'pecoLast': ('Cine e ultimul?', 180, 1.075, 1.046, 1.036),
    'pecoAfter': ('După mine, doamnă!', 0, 1, 1.057, 0.917),
    'pecoSunday': ('Duminică ies cei cu număr par sau impar?', 0, 1, 1.068, 1.018),
    'pecoForward': ('Mai trageți puțin în față!', 128, 1.018, 1.056, 1.038),
    'pecoCoupon': ('Bonul de benzină, vă rog!', 128, 1.018, 1.056, 1.038),
    'pecoRoad': ('Drum bun!', 128, 1.018, 1.056, 1.038),
}


def voices(studio):
    for key, (text, target, tone, pace, speed) in script.items():
        voice = studio.speech(key, text, pace)
        voice = signal.resample_poly(voice, 1000, round(speed * 1000))
        if target:
            voice = colour(voice, target, tone)
        # A short reflection from the underside of the steel canopy.
        voice = room(filter_audio(voice, 113, 'highpass'), 0.32, 0.108)
        # Keep the last consonant ahead of the clip player's release ramp.
        mastered = level(fade(np.tanh(level(voice, -13.1) * 1.78)), -16.9)
        yield key, np.pad(mastered, (0, round(0.102 * rate)))


def noise(t, low, high):
    x = filter_audio(filter_audio(rng.normal(size=len(t)), low, 'highpass'), high)
    return x / np.std(x)


def motor():
    # An induction motor, a loose cover and the rasp of liquid in a hose.
    # The armature slips a little below half the mains frequency.
    t = time(2.94)
    shaft = tau * 24.36 * t + 0.12 * np.sin(15.1 * t)
    field = 0.52 * np.sin(tau * 100 * t) + 0.17 * np.sin(tau * 200 * t + 0.67)
    rotor = 0.74 * np.cos(4 * shaft) + 0.32 * np.cos(8 * shaft) + 0.21 * np.sin(11 * shaft)
    cover = (0.25 + 0.24 * np.cos(shaft)) * noise(t, 252, 895)
    flow = 0.34 * noise(t, 93, 410) + 0.14 * noise(t, 960, 3560)
    flow *= 1 + 0.21 * np.cos(4 * shaft) + 0.19 * np.sin(10.3 * t)
    return level(overlap(field + rotor + cover + flow, 0.41), -19.3)


def strike(duration, modes, rasp):
    t = time(duration)
    x = rasp * noise(t, 480, 5400) * np.exp(-168 * t)
    for pitch, volume, decay in modes:
        x += volume * np.sin(tau * pitch * t) * np.exp(-t / decay)
    return fade(x, 0.00055, 0.029)


def meter():
    # Pawl, return spring, and the heavier carry into the next whole digit.
    pawl = strike(0.13, [(681, 0.59, 0.013), (1524, 0.52, 0.012), (2731, 0.4, 0.016)], 0.81)
    put(pawl, 0.017, pawl.copy(), 0.47)
    yield 'pecoTick', level(pawl, -21.5)
    digit = strike(0.192, [(272, 0.83, 0.022), (437, 0.68, 0.023), (956, 0.43, 0.019)], 0.69)
    put(digit, 0.024, pawl, 0.73)
    put(digit, 0.049, pawl, 0.35)
    yield 'pecoDigit', level(digit, -19.2)
    # The final latch has a springy double impact and a short pressure release.
    t = time(0.462)
    latch = strike(0.462, [(117, 0.93, 0.047), (368, 0.88, 0.043), (1830, 0.43, 0.073)], 0.93)
    latch += 0.24 * noise(t, 615, 3730) * np.exp(-t * 13.7) * np.sin(34 * t)
    put(latch, 0.051, digit, 0.78)
    put(latch, 0.133, pawl, 0.36)
    yield 'pecoLatch', level(latch, -18.2)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Local directory for the voice model and synthesized speech takes')
    cache = parser.parse_args().cache
    cache.mkdir(parents=True, exist_ok=True)
    cuts = {**dict(voices(Studio(cache))), 'pecoMotor': motor(), **dict(meter())}
    lines = {key: part[0] for key, part in script.items()}
    pack(cuts, lines, bank='peco', text='peco-lines', seamless={'pecoMotor'})

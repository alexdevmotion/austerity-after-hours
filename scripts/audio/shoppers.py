# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm", "piper-tts==1.9.1", "pyworld==0.3.5", "setuptools<81"]
# ///
"""Record the two neighbours at Alimentara without repacking the radio."""

import argparse
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

sys.dont_write_bytecode = True
from cast import colour
from radio import pack
from studio import Studio, empty, fade, filter_audio, level, rate, room, root

# Median pitch, vowel colour, speaking time and playback speed.
actors = {
    'Nae': (111, .978, 1.047, 1.005),
    'Viorica': (185, 1.081, 1.016, 1.045),
}


def record(studio, key, words):
    actor, line = words.split('|')
    target, tone, pace, speed = actors[actor]
    # The speech engine reads a hyphen as a pause and sometimes splits
    # a contraction. Give it a phonetic cue, preserving the actual script.
    text = line.replace('-', '‑').replace('scara B?', 'scara Be?')
    text = text.replace('rîndul', 'rândul').replace('cînd', 'când').replace('Scînteia', 'Scânteia')
    x = studio.speech(key, text, pace)
    speed = max(speed, len(x) / (rate * 2.16))
    x = colour(signal.resample_poly(x, 1000, round(speed * 1000)), target, tone)
    voice = room(filter_audio(x, 112, 'highpass'), .44, .101)
    voice = level(fade(np.tanh(level(voice, -13.1) * 1.64)), -16.9)
    return np.pad(voice, (0, round(.082 * rate)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Local directory for the voice model and synthesized speech takes')
    parser.add_argument('--proof', type=Path, help='Directory for audition takes')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    bank = Studio(args.cache)
    source = (root / 'src/audio/queue-lines.ts').read_text()
    script = dict(re.findall(r"(milk\w+): \['([^']+)'", source))
    assert len(script) == 13
    cuts = {name: record(bank, name, words) for name, words in script.items()}
    for key, x in cuts.items():
        print(f'{key:<14} {len(x)/rate:.2f} s  {script[key]}')
    if args.proof:
        args.proof.mkdir(parents=True, exist_ok=True)
        for key, x in cuts.items():
            sf.write(args.proof / f'{key}.wav', x, rate)
        joined = np.concatenate([np.r_[empty(.28), x] for x in cuts.values()])
        sf.write(args.proof / 'audition.wav', joined, rate)
    pack(cuts, script, bank='shoppers', text='shoppers-lines')

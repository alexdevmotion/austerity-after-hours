# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm", "piper-tts==1.9.1", "pyworld==0.3.5", "setuptools<81"]
# ///
"""Nina at the bottle return window. Render separately from the other shops."""

import argparse
import sys
from pathlib import Path

import numpy as np
from scipy import signal

sys.dont_write_bytecode = True
from cast import colour
from radio import pack
from studio import Studio, empty, fade, filter_audio, level, room

# Three short breaths. The display retains the period spelling of pîine.
lines = [
    ('Sticlele aici, vă rog.', 1.02, .082),
    ('Să nu fie ciobite.', 1.113, .167),
    ('Vă dau banii sau luați o pîine?', 1.076, .143),
]


def record(studio):
    parts = []
    for i, (words, pace, rest) in enumerate(lines):
        x = studio.speech(f'ninaC{i}', words.replace('pîine', 'pâine'), pace)
        x = colour(signal.resample_poly(x, 1000, 1043), 171, 1.061)
        x = room(filter_audio(x, 104, 'highpass'), .31, .071)
        parts.extend((level(fade(np.tanh(level(x, -13.1) * 1.59)), -16.7), empty(rest)))
    return np.concatenate(parts)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Directory for the voice model and synthesized speech takes')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    words = 'Nina|' + ' '.join(text for text, _, _ in lines)
    pack({'shopReturns': record(Studio(args.cache))}, {'shopReturns': words}, bank='nina', text='nina-lines')

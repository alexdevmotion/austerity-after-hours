# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm", "piper-tts==1.9.1"]
# ///
"""A fictional shortwave newsreader for the radio in Ilie’s flat."""

import argparse
import sys
from pathlib import Path

import numpy as np
from scipy import signal

sys.dont_write_bytecode = True
from studio import Studio, empty, fade, filter_audio, level, put, rate
from tricolor import write_clip

# Start times are relative to the programme, excluding the calibration mark.
# The pause after the fourth line gives the families a moment before sign-off.
length = 20.60
script = [
    (.30, 2.46, 1.21, 'E miercuri, douăzeci decembrie.'),
    (3.13, 8.34, 1.235, 'Din Timișoara ne parvin vești despre muncitorii care au ieșit din fabrici.'),
    (8.90, 13.61, 1.224, 'În centrul orașului, în fața Operei, s-au adunat mii de oameni.'),
    (14.14, 17.01, 1.205, 'Familiile îi caută pe cei dispăruți.'),
    (18.08, 20.00, 1.19, 'Vom reveni cu amănunte.'),
]


def read_news(studio):
    # Keep a clean microphone feed. The radio supplies reception effects.
    programme = empty(length)
    for i, (start, end, pace, words) in enumerate(script):
        voice = studio.speech(f'shortwaveC{i}', words, pace)
        # Fit each utterance to its caption even on a fresh Piper render.
        expected = round((end - start) * rate)
        ratio = round(1000 * expected / len(voice))
        assert 930 < ratio < 1170, words
        voice = signal.resample_poly(voice, ratio, 1000)[:expected]
        voice = filter_audio(voice, 72, 'highpass')
        voice = fade(np.tanh(level(voice, -13.1) * 1.65), .007, .057)
        put(programme, start, level(voice, -17.25))
        print(f'{start:5.2f}–{end:5.2f}  {words}')
    return programme


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Local directory for the voice model and speech takes')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    write_clip('shortwave', read_news(Studio(args.cache)))

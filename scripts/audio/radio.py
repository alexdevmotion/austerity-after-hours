# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm", "piper-tts==1.9.1", "pyworld==0.3.5", "setuptools<81"]
# ///
"""Render the fictional Radio Plan schedule and ambient cuts to a local MP3."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

loops = {'mill', 'pan', 'turboprop', 'carousel', 'chatter', 'kitchen', 'receiver'}


def pack(cuts, captions, *, bank='plan', text='voices', seamless=loops):
    from scipy import signal
    from studio import empty, rate, root

    intro = empty(0.15)
    intro[round(0.05 * rate)] = 0.91
    tracks, index = [intro], {}
    padding = round(0.06 * rate)
    for name, samples in cuts.items():
        assert np.isfinite(samples).all() and 0.01 < np.max(abs(samples)) <= 0.95, name
        # A 12 kHz sampling rate holds the speech band. Keep the people
        # and TV at half rate. Preserve full bandwidth in the radio studio.
        pitch = []
        if name in captions and not name.endswith('Link'):
            samples = signal.resample_poly(samples, 1, 2)
            pitch = [0.5]
        index[name] = [(sum(map(len, tracks)) + padding) / rate, len(samples) / rate, *pitch]
        tracks.append(np.pad(samples, padding, 'wrap' if name in seamless else 'constant'))
    out = root / 'src/audio'
    raw = np.concatenate(tracks).astype('<f4')
    subprocess.run(
        [
            'ffmpeg',
            '-v',
            'error',
            '-y',
            '-f',
            'f32le',
            '-ar',
            str(rate),
            '-ac',
            '1',
            '-i',
            'pipe:0',
            '-c:a',
            'libmp3lame',
            '-b:a',
            '80k',
            str(out / (bank + '.mp3')),
        ],
        input=raw.tobytes(),
        check=True,
    )
    for filename, values in [(bank, index), (text, captions)]:
        (out / (filename + '.json')).write_text(json.dumps(values, indent=2, ensure_ascii=False) + '\n')
    print(f'{len(cuts)} cuts · {len(raw) / rate:.2f} seconds · {raw.nbytes / 1048576:.1f} MiB in memory')


def render(cache):
    import cast
    import chorus
    import concert
    import neighbours
    from studio import Studio, rate

    import plan

    cache.mkdir(parents=True, exist_ok=True)
    studio = Studio(cache)
    takes = {}
    for tune in [plan.march, plan.pop, plan.folk, plan.rooftops, plan.carousel, plan.supper, chorus.anthem]:
        samples = tune(studio)
        print(f'{tune.__name__}: {len(samples) / rate:.2f} s', flush=True)
        takes[tune.__name__] = samples
    voices = neighbours.takes(studio)
    takes.update(voices)
    takes.update(neighbours.street(studio, voices))
    takes.update(neighbours.evening(studio))
    takes['colind'] = chorus.colind(studio)
    actors, lines = cast.record(studio)
    takes.update(actors)
    takes.update(concert.dance(studio))
    captions = {
        **neighbours.links,
        **neighbours.television,
        **{key: line[0] for key, line in neighbours.neighbours.items()},
        **lines,
    }
    pack(takes, captions)


if __name__ == '__main__':
    sys.dont_write_bytecode = True
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Local directory for CC0 samples, model and speech takes')
    render(parser.parse_args().cache)

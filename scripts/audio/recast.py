# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm"]
# ///
"""Master recorded dialogue, music and effects into the local game banks.

uv run scripts/audio/recast.py TAKES CACHE [--family-music PATH | --eleven DIR] [--output DIR] [--strict]

TAKES contains mono WAVs named after the cue, plus tata0..2 and shortwaveC0..4.
Keep all takes in place between runs. CACHE holds the original MP3/index pairs
so incremental builds never transcode a previous render. Use a fresh cache when
the underlying score or effects change. The stereo accompaniment is music.wav
from family.py --proof. Pass --eleven instead when mastering the full soundtrack
from the original ElevenLabs downloads. Without --strict only available voice
performances are used.
"""

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal

sys.dont_write_bytecode = True
import neighbours
import shortwave
from studio import fade, filter_audio, rate, root

source = root / 'src/audio'
scripts = {
    'field': ['airwaves', 'bulletins'],
    'plan': ['voices'],
    'shoppers': ['shoppers-lines'],
    'story': ['story-lines'],
    'peco': ['peco-lines'],
    'nina': ['nina-lines'],
    'metro': ['metro-lines'],
    'mountain/pass': ['mountain/pass-lines'],
    'summer': ['summer-notices'],
}
family = re.findall(r'start: ([\d.]+), end: ([\d.]+), text:', (source / 'family-lines.ts').read_text())
scenes = {
    'family': {f'tata{i}': (float(a), float(b)) for i, (a, b) in enumerate(family)},
    'shortwave': {f'shortwaveC{i}': (a, b) for i, (a, b, _, _) in enumerate(shortwave.script)},
}


def read(name):
    return json.loads((source / name).with_suffix('.json').read_text())


bulletins = set(read('bulletins'))


def slot(bank, key):
    # Durations include the release on the Web Audio gain envelope. Respect the
    # queue rotation, train doors, rally course and subtitle clocks independently.
    if bank == 'field':
        if key in bulletins:
            return 3.05, 7.92
        if key.startswith('vhs'):
            return 5.1, 19.9
        return 1.04, 3.32 if key in ('left', 'right') else 8.93
    if bank == 'story':
        # The tower inserts are six seconds apart. All other dialogue
        # appears for 6.6 s, including the first frame after the intro.
        return 1.04, 5.85 if key.startswith('storyAir') else 6.36
    if bank == 'shoppers':
        return 1.04, 2.24
    if key.startswith('line'):
        return 1.04, 6.5 if key == 'line8' else 2.30
    if key == 'aptThanks':
        return 1.04, 6.5
    if key == 'anthemLink':
        return 1.04, 6.12
    if bank == 'nina':
        return 4.05, 5.42
    if bank == 'peco':
        return 0.5, 1.54 if key in ('pecoLast', 'pecoAfter') else 3.48
    if bank == 'metro':
        return 1.04, 2.44 if key.startswith('m2Close') else 4.65
    if bank == 'summer':
        return 2.05, 5.94
    if bank == 'mountain/pass':
        if key in ('passThree', 'passTwo', 'passOne'):
            return 0.4, 0.89
        # The closest turns come just two seconds apart at top speed.
        if key in (
            'passRightShort',
            'passRightOpen',
            'passLeftTight',
            'passRightTight',
            'passLeftCloses',
            'passLeftOpen',
            'passTunnel',
            'passLeftEasy',
            'passLower',
        ):
            return 0.4, 1.96
        if key in ('passSummit', 'passDownhill', 'passLeftShort'):
            return 0.4, 2.92
        return 0.4, 5.44
    return 1.04, 9.95


def slots(bank, index):
    if bank in scenes:
        return {key: (0, end - at) for key, (at, end) in scenes[bank].items()}
    keys = [key for script in scripts[bank] for key in read(script)]
    if bank == 'field':
        keys.extend(key for key in index if re.fullmatch('(pa|vhs)[0-9]+', key))
    return {key: slot(bank, key) for key in keys}


def trim(x):
    # Keep breaths and unvoiced consonants. Only remove silence outside the line.
    peak = np.max(abs(x))
    if not np.isfinite(peak) or peak < 0.001:
        raise ValueError('Silent or corrupt recording')
    active = np.flatnonzero(abs(x) > peak * 0.005)
    return x[max(0, active[0] - round(0.029 * rate)) : active[-1] + round(0.046 * rate)]


def take(path):
    x, sr = sf.read(path)
    if x.ndim != 1 or len(x) < sr * 0.13:
        raise ValueError(f'Expected a mono voice recording: {path}')
    return trim(filter_audio(signal.resample_poly(x, rate, sr), 74, 'highpass'))


def tempo(x, speed):
    # Pad the time stretcher so its final analysis window includes the last word.
    raw = np.pad(x, round(rate * 0.14)).astype('<f4')
    data = subprocess.check_output(
        [
            'ffmpeg',
            '-v',
            'error',
            '-f',
            'f32le',
            '-ar',
            str(rate),
            '-ac',
            '1',
            '-i',
            '-',
            '-af',
            f'atempo={speed}',
            '-f',
            'f32le',
            '-',
        ],
        input=raw.tobytes(),
    )
    return trim(np.frombuffer(data, '<f4').astype(float))


def fit(key, x, maximum):
    if len(x) <= round(maximum * rate):
        return x
    speed = len(x) / (rate * maximum)
    for _ in range(4):
        y = tempo(x, min(2, speed * 1.012))
        if len(y) <= round(maximum * rate):
            print(f'  {key}: {speed * 1.012:.2f}x tempo')
            return y
        speed *= len(y) / (rate * maximum) + 0.008
    raise ValueError(f'{key}: needs a shorter take ({len(x) / rate:.2f}s for {maximum:.2f}s)')


def master(bank, key, x, limits):
    low, high = limits
    # The per-shot gain ramps to zero in the final 200 ms. Programme segments
    # instead share one envelope with the rest of the scene.
    release = 0.025 if bank in scenes else 0.195
    x = fit(key, x, high - release)
    x = fade(x, 0.002, 0.009)
    pa = (
        key in bulletins
        or re.fullmatch('pa[0-9]+', key)
        or bank == 'summer'
        or (bank == 'metro' and not key.startswith('m2Owner'))
    )
    if key.startswith('phone'):
        x = filter_audio(x, [290, 3710], 'bandpass')
    elif pa or key in ('left', 'right', 'chase'):
        x = filter_audio(x, [177, 5300], 'bandpass')
    elif key.startswith(('tv', 'vhs', 'storyAir', 'storyHeat')) or bank == 'field':
        x = filter_audio(x, [115, 5490], 'bandpass')
    meter = pyln.Meter(rate, block_size=min(0.32, 0.8 * len(x) / rate))
    target = -17 if bank in scenes else -16
    x *= 10 ** ((target - meter.integrated_loudness(x)) / 20)
    # A gentle soft knee catches plosives without flattening quiet phrases.
    x = 0.83 * np.tanh(x / 0.83)
    x = np.pad(x, (0, max(round(rate * release), round(rate * low) - len(x))))
    if pa:
        x += 0.084 * np.roll(x, round(rate * 0.053)) + 0.044 * np.roll(x, round(rate * 0.112))
    if not np.all(np.isfinite(x)) or np.max(abs(x)) > 0.96:
        raise ValueError(f'{key}: invalid sample level')
    return x


def programme(bank, lines, duration, music):
    body = np.zeros(round(duration * rate))
    for key, (at, end) in scenes[bank].items():
        start = round(at * rate)
        x = lines[key]
        if start + len(x) > round(end * rate):
            raise ValueError(f'{key} exceeds caption')
        body[start : start + len(x)] = x
    if bank == 'family':
        # The proof stem already includes the original score's dialogue duck.
        bed, sr = (music, rate) if isinstance(music, np.ndarray) else sf.read(music)
        if sr != rate or bed.shape != (len(body), 2):
            raise ValueError('Expected the stereo music.wav from family.py --proof')
        return 0.91 * np.tanh(1.14 * (bed + body[:, None] * np.sqrt([0.49, 0.51])))
    return body


def render(bank, original, index, lines, music, loops=()):
    sr = 32000 if bank == 'field' else rate
    channels = 2 if bank in ('family', 'score') else 1
    if bank in scenes:
        (key,) = index
        lines = {key: programme(bank, lines, index[key][1], music)}
    elif bank == 'plan' and lines.keys() >= neighbours.neighbours.keys():
        lines['chatter'] = neighbours.chatter(lines)
    data = b''
    if index.keys() - lines.keys():
        data = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(original), '-f', 'f32le', '-'])
    pcm = np.frombuffer(data, '<f4').reshape(-1, channels)
    pad = round(sr * 0.06)
    intro = np.zeros((round(sr * 0.15), channels))
    intro[round(sr * 0.05)] = 0.91
    parts, samples, updated = [intro], len(intro), {}
    for key, (at, span, *pitch) in index.items():
        if key in lines:
            x = signal.resample_poly(lines[key], int(sr * (pitch or [1])[0]), rate, axis=0)
            segment = np.pad(
                x.reshape(-1, channels),
                ((pad, pad), (0, 0)),
                mode='wrap' if key == 'chatter' or key in loops else 'constant',
            )
        else:
            # Copy both original guards too: loop edges wrap the neighbouring
            # period to keep the encoder continuous at the playback boundary.
            start = round(at * sr)
            segment = pcm[start - pad : start + round(span * sr) + pad]
            if len(segment) != round(span * sr) + 2 * pad:
                raise ValueError(f'Incomplete baseline for {bank}/{key}')
        parts.append(segment)
        updated[key] = [(samples + pad) / sr, (len(segment) - 2 * pad) / sr, *pitch]
        samples += len(segment)
    return np.concatenate(parts).astype('<f4'), updated, sr


def save(bank, body, index, sr, output):
    path = output / bank
    path.parent.mkdir(parents=True, exist_ok=True)
    bitrate = {'field': '112k', 'family': '96k', 'score': '112k'}.get(bank, '80k')
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        mp3 = Path(tmp) / 'bank.mp3'
        subprocess.run(
            [
                'ffmpeg',
                '-v',
                'error',
                '-f',
                'f32le',
                '-ar',
                str(sr),
                '-ac',
                str(body.shape[1]),
                '-i',
                '-',
                '-c:a',
                'libmp3lame',
                '-compression_level',
                '0',
                '-b:a',
                bitrate,
                str(mp3),
            ],
            input=body.tobytes(),
            check=True,
        )
        sidecar = Path(tmp) / 'bank.json'
        sidecar.write_text(json.dumps(index, indent=2) + '\n')
        mp3.replace(path.with_suffix('.mp3'))
        if bank not in scenes or not path.with_suffix('.json').exists():
            sidecar.replace(path.with_suffix('.json'))


def budget(index, limits, takes, keys, seconds):
    """Share the allowed time proportionally among lines that can still shrink."""
    slack = {}
    for key in keys:
        if key not in takes:
            seconds -= index[key][1] / index[key][2]
            continue
        low, high = limits[key]
        seconds -= low
        slack[key] = max(0, min(high, len(takes[key]) / rate + 0.195) - low)
    if seconds < 0:
        raise ValueError(f'No room left for {keys}')
    total = sum(slack.values())
    if total > seconds:
        for key, span in slack.items():
            low = limits[key][0]
            limits[key] = (low, low + span * seconds / total)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('takes', type=Path)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--output', type=Path, default=source)
    music = parser.add_mutually_exclusive_group()
    music.add_argument('--family-music', type=Path)
    music.add_argument(
        '--eleven', type=Path, help='Directory of named ElevenLabs masters for music and foley'
    )
    parser.add_argument('--strict', action='store_true')
    args = parser.parse_args()
    if args.cache.resolve() in (source.resolve(), args.output.resolve()):
        parser.error('Use a separate cache directory to preserve the original banks')
    if not args.takes.is_dir():
        parser.error(f'Missing takes directory: {args.takes}')

    missing, jobs = [], []
    for bank in [*scripts, *scenes]:
        original = args.cache / bank
        original.parent.mkdir(parents=True, exist_ok=True)
        for ext in ('.json', '.mp3'):
            if not original.with_suffix(ext).exists():
                shutil.copyfile((source / bank).with_suffix(ext), original.with_suffix(ext))
        index = json.loads(original.with_suffix('.json').read_text())
        limits = slots(bank, index)
        files = {k: args.takes / f'{k}.wav' for k in limits if (args.takes / f'{k}.wav').is_file()}
        missing.extend(limits.keys() - files.keys())
        if not files or (bank in scenes and len(files) != len(limits)):
            continue
        if bank == 'family' and not (args.family_music or args.eleven):
            parser.error('Supply --family-music from family.py --proof when replacing the three tata lines')
        jobs.append((bank, original.with_suffix('.mp3'), index, limits, files))
    if missing and args.strict:
        parser.error('Missing: ' + ', '.join(sorted(missing)))

    accompaniment = args.family_music
    loops = set()
    if args.eleven:
        import eleven

        backing = dict(eleven.score(args.eleven))
        cuts = {name: [0, 0] for name in backing}
        save('score', *render('score', None, cuts, backing, None, eleven.music_loops), args.output)
        accompaniment = eleven.portrait(args.eleven, scenes['family'].values())
        loops = eleven.loops

    total = 0
    for bank, original, index, limits, files in jobs:
        takes = {k: take(path) for k, path in files.items()}
        if bank == 'metro':
            for owner in range(4):
                budget(index, limits, takes, [f'm2Owner{owner}{ab}' for ab in 'AB'], 5.94)
        if bank == 'shoppers':
            # 145 kB at 80 kbps allows 25.3 audible seconds after guard padding.
            budget(index, limits, takes, limits.keys(), 25.28)
        lines = {k: master(bank, k, v, limits[k]) for k, v in takes.items()}
        print(f'{bank}: {len(lines)}/{len(limits)}')
        total += len(lines)
        if args.eleven:
            for name, audio in eleven.replacements(args.eleven, bank):
                lines[name] = audio
                index.setdefault(name, [0, 0])
        save(bank, *render(bank, original, index, lines, accompaniment, loops), args.output)
    print(f'{total} lines packed')
    if missing:
        print('Missing:', ', '.join(sorted(missing)))


if __name__ == '__main__':
    main()

"""Two original choruses. A factory song and a village rehearsal."""

import numpy as np
import pyworld as pw
from scipy import ndimage
from studio import empty, fade, filter_audio, hz, level, master, put, rate, room

# Vowel centres measured in seconds in each spoken take, followed by two
# melodies in concert MIDI pitch. The fourth take starts with a pickup
# so the /p/ of Planul is audible. We cut the pickup before stretching.
lines = [
    (
        'Hai tovarăși la uzină!',
        [0.111, 0.343, 0.538, 0.687, 0.895, 1.015, 1.253, 1.41],
        [50, 54, 57, 57, 55, 54, 52, 50],
        [45, 50, 54, 54, 52, 50, 49, 45],
    ),
    (
        'Zi de zi muncim cu spor.',
        [0.417, 0.579, 0.827, 0.998, 1.268, 1.458, 1.808],
        [54, 55, 57, 59, 57, 54, 52],
        [50, 52, 54, 55, 54, 50, 49],
    ),
    (
        'Când se stinge iar lumina,',
        [0.186, 0.415, 0.675, 0.884, 1.086, 1.262, 1.457, 1.672],
        [57, 59, 62, 61, 59, 57, 55, 54],
        [54, 55, 57, 57, 55, 54, 52, 50],
    ),
    (
        'Și planul crește-n difuzor!',
        [0.365, 0.539, 0.845, 1.068, 1.215, 1.445, 1.677],
        [52, 54, 55, 57, 54, 52, 50],
        [49, 50, 52, 54, 50, 49, 45],
    ),
]
beat = 60 / 124


def line(studio, i, parts):
    text, mid, lead, answer = lines[i]
    x = np.ascontiguousarray(studio.speech(f'song{i}', text, 1.31, sung=True))
    f, t = pw.dio(x, rate, f0_floor=58)
    f = pw.stonemask(x, f, t, rate)
    spectrum = pw.cheaptrick(x, f, t, rate)
    air = pw.d4c(x, f, t, rate)

    # Map 50 ms around each vowel to the sustain of the corresponding
    # note, reserving room at either end for the consonants. Piper can
    # vary the lead-in slightly, so count back from the end of the phrase.
    shift = len(x) / rate - (1.644, 2.154, 1.884, 1.914)[i]
    syllables = np.array(mid) + shift
    starts = (
        np.array([0, 1.27, 2, 3.04, 4, 4.87, 5.63, 6.83] if i in (0, 2) else [0, 1.16, 2, 3.02, 4, 5.1, 5.91])
        * beat
    )
    ends = np.r_[starts[1:], 7.73 * beat]
    pickup = max(0, (0, 0.16, 0, 0.196)[i] + shift)
    spoken = np.r_[pickup, np.ravel(np.column_stack([syllables - 0.024, syllables + 0.026])), len(x) / rate]
    sung = np.r_[0, np.ravel(np.column_stack([starts + 0.096, ends - 0.109])), 8.03 * beat]
    u = np.arange(0, 8.03 * beat, 0.005)
    cursor = np.interp(u, sung, spoken) / 0.005
    step = np.searchsorted(starts, u, side='right') - 1
    voiced = np.interp(cursor, np.arange(len(f)), f) > 42

    def warp(frames, timbre):
        freqs = np.arange(frames.shape[1]) / timbre
        index = np.array(np.meshgrid(cursor, freqs, indexing='ij'))
        return ndimage.map_coordinates(frames, index, order=1, mode='nearest')

    out = empty(8.15 * beat)
    for k, (voice, transpose, timbre, delay, w) in enumerate(parts):
        notes = np.array(lead if voice == 0 else answer) + transpose
        pitch = ndimage.gaussian_filter1d(notes[step].astype(float), 3.7)
        pitch += (
            0.091 * np.sin(2 * np.pi * (5.2 + 0.22 * k) * u + k)
            + 0.053 * np.sin(2 * np.pi * 1.3 * u + 1.4 * k)
            + (0.038 if k % 2 else -0.034)
        )
        pitch -= 0.31 * np.exp(-28 * (u - starts[step]))
        contour = np.where(voiced, hz(pitch), 0)
        y = pw.synthesize(contour, warp(spectrum, timbre), warp(air, timbre), rate)
        power = ndimage.gaussian_filter1d(y * y, 850) ** 0.5
        y = y / np.maximum(np.median(power) * 0.46, power) ** 0.65
        put(out, delay, level(fade(y, 0.019, 0.15), -18), w)
    return out


# A little song for the radio relay at the plant. The second couplet asks what
# still goes up when the lights go out. Let the accompaniment fail on the repeat.
def anthem(studio):
    upper = [
        (0, 0, 1.005, 0, 1.6),
        (0, 0, 0.976, 0.019, 0.53),
        (0, 0, 1.04, 0.031, 0.52),
        (0, 0, 0.943, 0.012, 0.39),
    ]
    lower = [
        (1, 0, 0.955, 0.008, 0.42),
        (1, 0, 1.027, 0.023, 0.34),
        (0, 12, 1.147, 0.018, 0.25),
        (0, 12, 1.09, 0.033, 0.24),
    ]
    voices = empty(72 * beat + 1.11)
    backing = np.zeros_like(voices)
    percussion = np.zeros_like(voices)
    parts = [line(studio, i, upper) for i in range(4)]
    for i, phrase in enumerate(parts):
        put(voices, (16 + 8 * i) * beat, level(phrase, -18))
    for i in (2, 3):
        mass = line(studio, i, lower)
        put(voices, (32 + 8 * i) * beat, level(parts[i] + 0.41 * level(mass, -13), -17.5))
    chords = {
        'D': (38, 45, 54, 57, 62, 66),
        'A': (33, 40, 52, 57, 61, 67),
        'G': (31, 38, 55, 59, 62, 67),
        'Bm': (35, 42, 54, 59, 62, 66),
        'Em': (40, 47, 55, 59, 64, 67),
    }
    overture = [
        (74, 1.4),
        (73, 0.5),
        (71, 1),
        (69, 1),
        (67, 1),
        (69, 1),
        (66, 1.6),
        (62, 0.4),
        (67, 1.5),
        (69, 0.5),
        (71, 0.9),
        (74, 1.1),
        (73, 1),
        (76, 1),
        (69, 1.5),
    ]
    at = 0.061
    for j, (n, d) in enumerate(overture):
        studio.note(backing, 'trumpet', at, n, d * beat * 0.91, 0.42, 0.49 if d > 1 else 0.21)
        studio.note(backing, 'flute', at + 0.012, n + 12, d * beat * 0.92, 0.17)
        studio.note(backing, 'horn', at - 0.019, n - 12, d * beat * 0.88, 0.45)
        if j in (0, 4, 8, 12):
            studio.note(backing, 'glock', at, n + 12, 0.66, 0.23)
        at += d * beat
    change = ['D Bm G A', 'D Bm G A', 'D D G D', 'D G D A', 'D A G D', 'Em A D D', 'D A G D', 'Em A D D', 'G A D D']
    for i, chord in enumerate(' '.join(change).split()):
        at = 0.042 + 2 * i * beat
        final = i >= 32
        if i == 27:
            continue
        band = 1.5 if i < 8 or final else 0.88 if i < 24 else 1.18
        root, _, a, b, c, d = chords[chord]
        if i == 35:
            continue
        studio.note(backing, 'bass', at, root, beat * 0.97, 0.59 * band)
        for n in (a, b, c):
            studio.note(
                backing,
                'strings',
                at,
                n + (12 if i < 8 or i >= 24 else 0),
                beat * (3.28 if i == 34 else 1.79),
                0.094 * band,
            )
        if i < 8 or i >= 28:
            studio.note(backing, 'horn', at, a, beat * 1.78, 0.17 * band)
            studio.note(backing, 'horn', at, b, beat * 1.78, 0.129 * band)
        studio.note(backing, 'piano', at, root + 12, beat * 1.72, 0.39 * band)
        for n in (a, b, c):
            studio.note(backing, 'piano', at + beat * 0.93, n, 0.25, 0.13 * band)
        if i in (1, 3, 7, 9, 13, 15, 17, 19, 23, 25, 29, 31):
            for j, n in enumerate([a, b, c, d]):
                studio.note(backing, 'harp', at + beat * (j * 0.44 + 0.23), n + 12, 0.64, 0.14 * band)
        if i < 8 or i >= 28:
            studio.drum(percussion, 'marchA', at + beat, 0.2 * band, -0.3, 0.27)
            studio.drum(percussion, 'rattle', at + beat * 1.5, 0.1 * band, -1.7, 0.11)
            studio.drum(percussion, 'kick', at, 0.235 * band, -0.3, 0.43)
        else:
            studio.drum(percussion, 'rattle', at + beat, 0.112 * band, -0.9, 0.26)
            studio.drum(percussion, 'kick', at, 0.16 * band, -1.7, 0.39)
        if i in (0, 6, 8, 24, 28, 34):
            studio.drum(percussion, 'crash', at, 0.25 * band, -1.48, 1.6)
        if i in (10, 14, 18, 22, 26, 30):
            for j, n in enumerate([a, b, c, d]):
                studio.note(backing, 'tongue', at + (0.18 + j * 0.45) * beat, n + 12, 0.17, 0.105 * band)
    for j, n in enumerate((67, 71, 74, 79, 76, 73, 69, 67, 66, 69, 74, 74)):
        at = (64 + j * 0.5) * beat
        for instrument, offset, gain in [('brass', 0, 0.34), ('trombone', -12, 0.31), ('bow', 12, 0.21)]:
            studio.note(backing, instrument, at, n + offset, 0.21, gain)
    for n in [50, 54, 57, 62]:
        studio.note(backing, 'horn', 70 * beat, n, 0.66, 0.38)
    studio.note(backing, 'trumpet', 70 * beat, 74, 0.62, 0.34)
    studio.note(backing, 'trumpet', 70 * beat, 69, 0.65, 0.26)
    studio.drum(percussion, 'crash', 70 * beat, 0.43, 0, 1.92)
    studio.drum(percussion, 'kick', 70 * beat, 0.67, -2, 0.64)
    studio.note(backing, 'bass', 70 * beat, 38, 1.85, 0.88)
    # A tiny relay flicker on the repeat opens half a bar of a cappella.
    music = room(backing, 1.19, 0.25) + room(percussion, 0.73, 0.19)
    music[round(53.25 * beat * rate) : round(56 * beat * rate)] *= np.interp(
        np.arange(round(53.25 * beat * rate), round(56 * beat * rate)) / (rate * beat),
        [53.25, 53.42, 55.94, 56],
        [1, 0.015, 0.015, 1],
    )
    studio.drum(music, 'bang', 53.38 * beat, 0.08, 4.6, 0.1)
    choir = room(voices, 1.18, 0.19)
    return master(0.84 * music + 1.43 * choir, 0.14, 0.00067)


def colind(studio):
    """La fereastra dinspre sat. A wordless colind in three parts."""
    # Rehearsal at Satul Nou. Duration in eighths, two upper parts and bass.
    # A single voice starts the call. The other men pick up the return.
    score = [
        [(3, 57, 50, 38), (2, 57, 50, 38), (1, 55, 50, 38)],
        [(2, 53, 50, 38), (1, 55, 52, 40), (3, 57, 53, 41)],
        [(2, 60, 55, 48), (1, 59, 55, 43), (2, 57, 53, 45), (1, 55, 52, 45)],
        [(3, 53, 50, 38), (3, 50, 45, 38)],
        [(3, 53, 50, 38), (2, 57, 53, 45), (1, 60, 55, 48)],
        [(2, 62, 57, 41), (1, 60, 57, 41), (2, 59, 55, 43), (1, 57, 55, 43)],
        [(3, 55, 52, 48), (2, 57, 53, 45), (1, 55, 52, 45)],
        [(6, 57, 53, 38)],
        [(2, 60, 55, 48), (1, 59, 55, 43), (3, 57, 53, 41)],
        [(2, 55, 52, 40), (1, 53, 50, 38), (2, 52, 49, 45), (1, 50, 45, 38)],
        [(2, 53, 50, 38), (1, 55, 52, 40), (3, 57, 53, 41)],
        [(1, 55, 52, 43), (2, 52, 49, 45), (4.5, 50, 45, 38)],
    ]
    lengths = [0.334, 0.314, 0.318, 0.398, 0.317, 0.291, 0.309, 0.396, 0.311, 0.326, 0.347, 0.419]
    notes = np.array([event for bar in score for event in bar])
    seconds = [d * lengths[i] for i, bar in enumerate(score) for d, *_ in bar]
    starts = np.r_[0, np.cumsum(seconds)]
    duration = starts[-1]
    u = np.arange(0, duration, 0.005)
    x = np.ascontiguousarray(studio.speech('song0', lines[0][0], 1.31, sung=True))
    f, t = pw.dio(x, rate, f0_floor=58)
    f = pw.stonemask(x, f, t, rate)
    sp, ap = pw.cheaptrick(x, f, t, rate), pw.d4c(x, f, t, rate)
    # Blend the vowel spectra through each note. No text from the source
    # syllables is audible in the finished choir.
    base = np.array([0.343, 0.532, 1.015, 0.887, 0.565]) + (len(x) / rate - 1.644)
    centres = np.round(base / 0.005).astype(int)
    a = np.array([np.mean(sp[i - 5 : i + 6], axis=0) for i in centres])
    a /= a.sum(axis=1, keepdims=True)
    b = np.array([np.mean(ap[i - 5 : i + 6], axis=0) for i in centres])
    out = empty(duration + 2.72)
    drift = np.random.default_rng(126)

    def blend(values, index, centre, step, elapsed):
        colours = ndimage.map_coordinates(values, index, order=1, mode='nearest')
        # Only crossfade over the boundary of each syllable.
        cur = colours[centre[step]]
        prev = colours[centre[np.maximum(0, step - 1)]]
        alpha = np.minimum(elapsed / 0.116, 1)[:, None]
        return np.ascontiguousarray(cur * alpha + prev * (1 - alpha))

    entries = [0, 1.82, 3.8, 1.8, 4, 2.1, 4.1]
    for k, (voice, timbre, weight) in enumerate(
        [
            (1, 1.042, 1),
            (1, 0.991, 0.68),
            (1, 1.085, 0.51),
            (2, 0.966, 0.66),
            (2, 1.016, 0.61),
            (3, 0.969, 0.79),
            (3, 0.91, 0.72),
        ]
    ):
        offset = drift.uniform(-0.026, 0.03, len(starts))
        offset[0] = offset[-1] = 0
        beats = starts + offset
        step = np.searchsorted(beats, u, side='right') - 1
        elapsed = u - beats[step]
        tail = beats[step + 1] - u
        pitch = ndimage.gaussian_filter1d(notes[step, voice], 5.0)
        pitch += 0.088 * np.sin(2 * np.pi * (4.7 + k * 0.177) * u + k) + 0.064 * np.cos(
            2 * np.pi * 0.43 * u + k * 0.37
        )
        pitch += drift.uniform(-0.08, 0.08) - 0.29 * np.exp(-elapsed * 24)
        pitch -= 0.17 * np.exp(-np.maximum(0, duration - u - 0.14) * 7.2)
        vowel = np.array([2, 0, 1, 1, 0, 3, 4, 0, 3, 0, 1, 2], dtype=int)
        centre = vowel[(np.arange(len(notes)) + (k % 2)) % len(vowel)]
        freq = np.arange(a.shape[1]) / timbre
        index = np.array(np.meshgrid(np.arange(len(a)), freq, indexing='ij'))

        y = pw.synthesize(
            hz(pitch), blend(a, index, centre, step, elapsed), blend(b, index, centre, step, elapsed), rate
        )
        power = ndimage.gaussian_filter1d(y * y, 550) ** 0.5
        y = y / np.maximum(np.median(power) * 0.34, power) ** 0.79
        env = (1 - 0.38 * np.exp(-elapsed * 17)) * (1 - 0.22 * np.exp(-tail * 21))
        env *= 1 + 0.088 * np.cos(2 * np.pi * (0.32 + k * 0.072) * u + k)
        for bar in (4, 8):
            boundary = sum(lengths[:bar]) * 6 + offset[bar]
            env *= 1 - 0.97 * np.exp(-(((u - boundary + 0.089) / 0.219) ** 2))
        env *= np.interp(
            u / duration,
            [0, 0.15, 0.29, 0.45, 0.58, 0.67, 0.78, 0.9, 0.978, 1],
            [0.63, 1, 0.71, 1.05, 0.86, 0.54, 0.85, 1, 0.68, 0.12],
        )
        if k > 0:
            entry = entries[k]
            env *= np.clip((u - entry) * 4, 0, 1)
        levelled = level(fade(y, 0.163, 0.41), -20)
        put(out, 0.18 + 0.014 * k, levelled * np.interp(np.arange(len(y)) / rate, u, env), weight)
    return master(room(filter_audio(out, 4850), 2.57, 0.58), 0.085, 0.00004)

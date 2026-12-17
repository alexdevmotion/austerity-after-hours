"""Radio Plan. Concert pitches in MIDI numbers, a dash ties the preceding note.
March and pop rows divide each bar into eight quavers. The sârba uses two
triplets per bar and a different bowing on the repeat.
"""

import numpy as np
from studio import (
    empty,
    fade,
    level,
    master,
    rate,
    rng,
    room,
)


def line(row, divisions=8):
    part = row.split()
    assert len(part) == divisions, row
    for i, token in enumerate(part):
        if token in ('-', '.'):
            continue
        j = i + 1
        while j < len(part) and part[j] == '-':
            j += 1
        yield i, int(token), j - i


# The tuba gives the bass and alternating fifth. Upper brass are voiced
# separately, so a change of bass need not make all four players jump.
march_band = {
    'F': (41, 36, 53, 57, 60, 65),
    'C7': (36, 43, 52, 58, 60, 67),
    'Dm': (38, 45, 50, 57, 62, 65),
    'Gm': (43, 38, 50, 58, 62, 67),
    'Bb': (34, 41, 53, 58, 62, 65),
    'F7': (41, 36, 51, 57, 60, 65),
    'Eb': (39, 46, 51, 55, 58, 67),
    'Cm': (36, 43, 51, 55, 60, 63),
    'A7': (33, 40, 49, 55, 57, 64),
}
call = [
    ('F', '65 - . 60 65 - 69 72'),
    ('C7', '76 - - 74 72 - 70 67'),
    ('F', '69 - 72 69 65 - 60 -'),
    ('C7', '64 67 70 72 76 - . 67'),
]
first = [
    ('F', '72 - 69 70 72 - 77 -'),
    ('Dm', '76 74 72 - 69 - 65 -'),
    ('Gm', '67 69 70 72 74 - 70 -'),
    ('C7', '69 - 67 - 64 - 60 64'),
    ('F', '65 - 72 72 74 - 72 -'),
    ('Bb', '70 - 74 72 70 69 67 65'),
    ('C7', '67 - 70 - 69 67 64 67'),
    ('F', '65 - - - . . 65 67'),
]
reply = [
    ('Dm', '69 - 74 73 74 - 77 -'),
    ('A7', '76 - 73 69 67 - 64 67'),
    ('Dm', '65 - 62 65 69 - 74 -'),
    ('Gm', '70 69 67 70 74 - - .'),
    ('Gm', '79 - 77 76 74 70 67 74'),
    ('C7', '76 - 72 70 67 - 64 67'),
    ('F', '69 - 72 - 77 76 74 72'),
    ('F7', '75 - - 72 69 - 65 -'),
]
choir = [
    ('Bb', '70 - - 72 74 - 77 -'),
    ('Eb', '79 - - - 77 75 74 72'),
    ('Bb', '74 - 77 74 70 - 65 -'),
    ('F7', '69 - 72 - 75 - - .'),
    ('Gm', '74 - 70 74 79 - 77 -'),
    ('Cm', '75 - - 74 72 - 67 -'),
    ('Gm', '70 - 74 - 67 - 70 -'),
    ('C7', '72 - - - . 67 69 70'),
]


def march(studio):
    beat = 60 / 116
    reprise = first[:-1] + [('F', '65 - . 60 65 - . 72')]
    coda = [
        ('Bb', '74 70 74 77 82 - 79 77'),
        ('C7', '76 - 79 76 72 - 70 67'),
        ('F', '69 72 77 - 72 - 69 -'),
        ('F', '65 - - - 65 - . .'),
    ]
    chart = call + first + reply + choir + reprise + coda
    band = empty(4 * beat * len(chart) + 0.84)
    drums = np.zeros_like(band)
    for i, (chord, melody) in enumerate(chart):
        bar = 0.053 + 4 * i * beat
        bass, five, t, u, v, w = march_band[chord]
        trio, end = 20 <= i < 28, i == len(chart) - 1
        a = 0.66 if trio else 1.04 if i >= 28 else 0.94
        for j in range(4):
            at = bar + j * beat
            if end and j not in (0, 2):
                continue
            root = bass if j in (0, 2) else five
            studio.note(band, 'tuba', at, root, beat * 0.78, 0.62 * a)
            studio.note(band, 'trombone', at, root + 12, beat * 0.43, 0.29 * a)
            if not end:
                for n in (u, v):
                    studio.note(band, 'trombone', at + beat * 0.49, n, beat * 0.34, 0.18 * a)
            if not j % 2:
                studio.drum(drums, 'kick', at, 0.72 * a, -1.4, 0.49)
            studio.drum(drums, 'marchA' if j % 2 else 'marchB', at, (0.56 if j % 2 else 0.37) * a, 1, 0.32)
            if j in (1, 3) and not end:
                studio.drum(drums, 'rattle', at + beat * 0.5, 0.2 * a, -0.38, 0.14)
                studio.drum(drums, 'marchB', at + beat * 0.75, 0.19 * a, 1.5, 0.125)
        if i in (0, 4, 12, 16, 20, 28, 36, 39):
            studio.drum(drums, 'crash', bar, 0.45 if trio else 0.66, 0, 2.45)
        if i % 4 == 3 and not end:
            for j in range(9):
                studio.drum(
                    drums, 'rattle', bar + beat * (3 + j / 9), a * (0.085 + 0.026 * j), rng.uniform(-0.7, 0.7), 0.13
                )
        for n in (t, u, v):
            studio.note(band, 'horn', bar, n, beat * (2.45 if end else 3.65), 0.14 * a, release=0.15)
        if i >= 16:
            for n in (v, w):
                studio.note(band, 'strings', bar, n + 12, beat * (2.4 if end else 3.82), 0.165, release=0.15)
        for j, n, beats in line(melody):
            at = bar + beat * 0.5 * j
            length = beat * (beats * 0.48 - 0.085)
            accent = 1 if j in (0, 4) else 0.79 if j % 2 else 0.9
            if trio:
                for register, amount in ((0, 0.28), (-12, 0.76)):
                    studio.note(band, 'choir', at, n + register, length + 0.043, amount * accent, release=0.094)
                studio.note(band, 'clarinet', at, n, length, 0.32 * accent)
            else:
                studio.note(
                    band,
                    'brass' if beats == 1 else 'trumpet',
                    at,
                    n,
                    length,
                    0.64 * accent,
                    0.3 if beats >= 2 else 0.12,
                )
                studio.note(band, 'brass', at + 0.018, n - 0.046, length * 0.87, 0.32 * accent)
                studio.note(band, 'trombone' if beats == 1 else 'horn', at, n - 12, length, 0.39 * accent)
            if 12 <= i < 20 or i >= 28:
                studio.note(band, 'tongue' if beats == 1 else 'flute', at, n + 12, length, 0.18 * accent)
            if i >= 28:
                studio.note(band, 'choir', at, n - 12, length, 0.42 * accent)
            if i in (2, 7, 10, 19, 23, 26, 28, 30, 35, 38):
                studio.note(band, 'glock', at, n + 12, 0.53, 0.15 * accent)
        if trio or 28 <= i < 36:
            for j, n in enumerate((v, w, v, u)):
                studio.note(band, 'brass' if trio else 'bow', bar + (j + 0.53) * beat, n + 12, beat * 0.3, 0.24 * a)
    return master(room(band, 1.34, 0.29) + room(drums, 0.74, 0.19), 0.158)


# Slow-dance verse in B minor. The bright D major chorus returns a
# semitone higher after the bridge. Voices are listed bottom to top.
pop_band = {
    'D': (38, 57, 61, 64, 66),
    'G': (31, 54, 57, 59, 62),
    'A': (33, 52, 57, 59, 61),
    'Em': (40, 55, 59, 62, 66),
    'F#': (30, 54, 58, 61, 64),
    'Bm': (35, 54, 57, 59, 62),
    'B7': (35, 51, 57, 59, 66),
    'Am': (33, 52, 55, 60, 62),
    'Bb': (34, 53, 56, 58, 62),
}
hook = [
    ('G', '71 - - 69 66 - 67 69'),
    ('A', '73 - 71 69 - 64 . 66'),
    ('D', '69 - - 66 62 - 64 66'),
    ('Bm', '62 - - . . 59 62 66'),
    ('Em', '67 - 71 69 67 - 66 64'),
    ('A', '61 - 64 69 71 - 73 -'),
    ('D', '74 - - 73 69 - 66 64'),
    ('D', '62 - - - . . . 61'),
]
verse = [
    ('Bm', '. . 59 62 66 - 64 62'),
    ('G', '59 - - . . 57 59 62'),
    ('Em', '64 - 67 66 64 - 62 59'),
    ('F#', '61 - - - . . 61 64'),
    ('Bm', '66 - 69 66 - 64 62 59'),
    ('Am', '60 - 64 67 69 - . 67'),
    ('G', '66 - 62 59 64 - 67 66'),
    ('A', '64 - - . 64 66 67 69'),
]
bridge = [
    ('B7', '75 - 71 66 - 63 66 69'),
    ('Em', '67 - - - . 66 67 71'),
    ('A', '73 - 69 64 61 - 64 67'),
    ('Bb', '68 - 65 . 65 67 68 70'),
]


def pop(studio):
    beat = 60 / 108
    tag = [
        ('G', '71 - - 69 66 - 67 69'),
        ('A', '73 - 71 69 - 64 66 69'),
        ('D', '74 - - 73 69 - 66 64'),
        ('D', '62 - - - - - . .'),
    ]
    chart = hook[:4] + verse + hook + bridge + hook + tag
    mix = empty(4 * beat * len(chart) + 1.05)
    kit, lead = np.zeros_like(mix), np.zeros_like(mix)
    for i, (chord, melody) in enumerate(chart):
        bar = 0.064 + 4 * i * beat
        key = int(i >= 24)
        root, *voicing = [n + key for n in pop_band[chord]]
        chorus = 12 <= i < 20 or i >= 24
        stop = i == len(chart) - 1
        fill = i % 4 == 3 and not stop
        for j in (0,) if stop else (0, 1.49, 2.74):
            for k, n in enumerate(voicing):
                studio.note(
                    mix,
                    'electric',
                    bar + beat * j + k * 0.008,
                    n,
                    beat * (4 if stop else 0.83),
                    0.35 if j == 0 else 0.19,
                    release=0.21,
                )
        if chorus or i < 4:
            for k, n in enumerate(voicing[1:]):
                studio.note(mix, 'strings', bar + 0.022 * k, n + 12, beat * 3.86, 0.16, release=0.28)
        if not stop:
            arp = [0, 2, 1, 3, 2, 0, 3, 2]
            for j, k in enumerate(arp):
                if j % 2 or chorus:
                    studio.note(mix, 'synth', bar + j * beat / 2, voicing[k] + 12, 0.087, 0.13 if j % 2 else 0.057)
        # A gated snare, offbeat tambourine and a bass pickup into each change.
        for j, octave, dur in (
            (0, 0, 1.05),
            (1.24, 12, 0.21),
            (1.5, 7, 0.38),
            (2, 0, 0.62),
            (2.75, 7, 0.35),
            (3.48, 12, 0.36),
        ):
            if (stop and j) or (i < 2 and j not in (0, 2)):
                continue
            studio.note(
                mix,
                'finger',
                bar + j * beat,
                root + octave,
                (3 if stop else dur) * beat,
                0.74 if not j % 2 else 0.51,
            )
        for j in (0,) if stop else (0, 1.5, 2, 3.75) if i % 2 else (0, 2, 2.77):
            studio.drum(kit, 'kick', bar + j * beat, 0.69 if j % 1 == 0 else 0.38, 1.8, 0.26)
        if i % 8 == 4 or i in (0, 24, 35):
            studio.drum(kit, 'crash', bar, 0.35, 1.3, 1.94)
        if not stop:
            for j in (1, 3):
                studio.drum(kit, 'snare', bar + j * beat + 0.009, 0.55, -2.4, 0.182)
                studio.drum(kit, 'marchB', bar + j * beat + 0.018, 0.2, 1.5, 0.117)
                if chorus:
                    studio.drum(kit, 'tamb', bar + j * beat, 0.24, 0.14)
            for j in range(8):
                studio.drum(kit, 'hat', bar + beat * j * 0.5, 0.135 if j % 2 else 0.048, 1.2, 0.11)
                if chorus:
                    studio.drum(kit, 'shaker1' if j % 2 else 'shaker2', bar + beat * (j * 0.5 + 0.25), 0.112)
        if fill:
            for j in range(4):
                studio.drum(kit, 'tom', bar + beat * (3 + j * 0.25), 0.38 + j * 0.048, -3 * j, 0.35)
        for j, n, beats in line(melody):
            at = bar + beat * j * 0.5 + 0.018
            length = beats * beat * 0.48 - 0.025
            pitch = n + key
            primary = (
                'muted' if i < 4 or 20 <= i < 24 else 'saxv' if beats >= 3 and n in (61, 62, 64, 73, 74) else 'sax'
            )
            studio.note(
                lead,
                primary,
                at,
                pitch,
                length,
                0.72 if j % 2 == 0 else 0.59,
                0.92 if beats >= 2 else 0.16,
                release=0.083,
            )
            if chorus:
                studio.note(lead, 'synth', at + 0.026, pitch + 12, length, 0.22, 0.65)
                if j in (0, 4):
                    studio.note(lead, 'glock', at + 0.041, pitch + 12, 0.64, 0.144)
            if i % 2 == 1 and j > 4:
                studio.note(lead, 'electric', at, pitch + 12, length, 0.21)
        if i in (5, 7, 9, 13, 15, 19, 21, 25, 27, 31):
            for j, k in enumerate((3, 2, 1, 0)):
                studio.note(mix, 'electric', bar + (2 + j * 0.25) * beat, voicing[k] + 12, 0.35, 0.27)
                studio.note(mix, 'harp', bar + (2 + j * 0.25) * beat, voicing[k] + 12, 0.46, 0.206)
    echo = int(beat * 0.75 * rate)
    lead[echo:] += 0.17 * lead[:-echo]
    return master(room(mix, 0.88, 0.18) + room(lead, 1.68, 0.25) + room(kit, 0.44, 0.31), 0.154)


# Sârba de la Obor. One bar contains two sets of three. The second player
# hangs back on the middle notes of a triplet, then leans into the cadence.
folk_band = {
    'Gm': (31, 38, 55, 58, 62),
    'D7': (38, 33, 54, 57, 60),
    'Cm': (36, 43, 55, 60, 63),
    'Bb': (34, 41, 53, 58, 62),
    'F7': (41, 36, 57, 60, 63),
    'Eb': (39, 34, 55, 58, 63),
}
a = [
    ('Gm', '67 69 70 74 75 74'),
    ('Gm', '70 69 67 66 67 69'),
    ('D7', '69 66 62 69 70 69'),
    ('D7', '66 64 62 66 67 69'),
    ('Gm', '70 72 73 74 - 70'),
    ('Cm', '72 75 74 72 70 67'),
    ('D7', '69 70 69 67 66 69'),
    ('Gm', '67 - - 62 66 67'),
]
b = [
    ('Bb', '77 - 74 70 72 74'),
    ('F7', '75 74 72 69 70 72'),
    ('Bb', '74 70 65 70 72 74'),
    ('Bb', '77 79 77 74 - 70'),
    ('Eb', '75 77 79 82 - 79'),
    ('F7', '81 79 77 75 74 72'),
    ('F7', '69 72 75 77 75 72'),
    ('Bb', '70 - - 74 75 77'),
]
c = [
    ('Gm', '79 77 79 82 - 79'),
    ('Cm', '84 82 79 75 - 79'),
    ('D7', '81 79 78 74 75 78'),
    ('Gm', '79 78 79 74 70 67'),
    ('Cm', '67 70 72 75 74 72'),
    ('Gm', '74 70 67 66 67 70'),
    ('D7', '69 67 66 62 66 69'),
    ('Gm', '67 - - 67 . .'),
]


def folk(studio):
    # A short free introduction. Both hammered courses answer the fiddle.
    solo = [
        (0.08, 67, 0.56),
        (0.69, 69, 0.114),
        (0.82, 70, 0.092),
        (0.93, 73, 0.143),
        (1.09, 74, 0.83),
        (1.94, 75, 0.082),
        (2.03, 74, 0.069),
        (2.11, 72, 0.084),
        (2.22, 70, 0.306),
        (2.55, 69, 0.154),
        (2.72, 67, 0.43),
        (3.17, 66, 0.7),
        (3.91, 62, 0.18),
        (4.11, 66, 0.146),
        (4.28, 69, 0.15),
    ]
    band = empty(64)
    for t, n, length in solo:
        studio.note(band, 'violin', t, n, length, 0.81, 1.3 if length > 0.35 else 0.12, release=0.071)
    for j in range(24):
        studio.note(band, 'wire', 0.12 + j * 0.132, [55, 62, 70, 74][j % 4], 0.63, 0.19 if j % 2 else 0.28)
    for j, n in enumerate((50, 57, 60, 66, 69, 72, 78)):
        studio.note(band, 'wire', 3.13 + j * 0.043, n, 1.2, 0.34)
    for n in (54, 57):
        studio.note(band, 'bellows', 3.04, n, 1.27, 0.14)
    bar = 4.48
    chart = a + a + b + b + a + c + c + a
    chart[-1] = ('Gm', '67 - . 67 - .')
    for i, (chord, melody) in enumerate(chart):
        beat = 60 / (131 + 11 * i / len(chart) - (11 if i == len(chart) - 1 else 0))
        root, fifth, x, y, z = folk_band[chord]
        reed = 8 <= i < 16 or 24 <= i < 32 or 48 <= i < 56
        final = i == len(chart) - 1
        for j in (0, 1):
            t = bar + j * beat
            studio.note(band, 'bass', t, root if not j or final else fifth, 0.252, 0.85 if j == 0 else 0.68)
            studio.drum(band, 'frame' if j == 0 else 'darbuka', t, 0.53 if not j else 0.36, 2 if not j else 1)
            if final:
                continue
            studio.drum(band, 'darbuka2', t + beat * 0.64, 0.19, 2)
            for n in (x, y, z):
                studio.note(band, 'viola', t + beat * 0.52 + 0.014, n, 0.17, 0.22)
                studio.note(band, 'bellows', t + beat * 0.52, n, 0.13, 0.116)
            for k, n in enumerate((x, z, y + 12) if j == 0 else (z, y, x + 12)):
                studio.note(band, 'wire', t + beat * (k / 3), n, 0.293, 0.255 if k == 0 else 0.194)
                if i % 4 == 3 and j:
                    studio.note(band, 'wire', t + beat * (k / 3 + 0.14), n + 12, 0.22, 0.139)
            if i >= 32:
                studio.drum(band, 'tamb', t + beat * 0.48, 0.135, 0.37)
        for j, n, steps in line(melody, 6):
            at = bar + beat * (j / 3 + 0.042 * (j % 3 == 1))
            length = steps * beat * 0.32
            stress = 0.81 if j % 3 else 1
            if steps >= 2 or (i % 2 and j == 0):
                grace = n + 1 if n in (69, 74, 78) else n + 2
                studio.note(band, 'tongue' if reed else 'violin', at - 0.048, grace, 0.047, 0.37, release=0.019)
            voice = ('clarinet' if steps > 1 else 'tongue') if reed else ('violin' if steps > 1 else 'bow')
            studio.note(band, voice, at, n, length, 0.72 * stress, 0.67 if steps > 1 else 0.13, release=0.034)
            if i >= 32 or j % 3 == 0:
                studio.note(
                    band,
                    'violin' if reed else 'clarinet',
                    at + 0.018,
                    n - (12 if n > 75 else 0),
                    length,
                    0.28 * stress,
                )
            if i >= 48 and n <= 74:
                studio.note(band, 'flute', at - 0.007, n + 12, length, 0.18 * stress)
        if i % 8 == 7:
            studio.drum(band, 'tamb', bar, 0.35, 0.12)
        bar += beat * 2
    return master(room(band[: round((bar + 0.9) * rate)], 0.83, 0.21), 0.137)


def carousel(studio):
    # The barrel organ plays an original eight-bar waltz in the amusement
    # park. Render one extra turn so the previous bar rings over the loop.
    beat = 60 / 125
    length = round(24 * beat * rate)
    out = np.zeros(2 * length)
    chords = [
        (38, 57, 62, 65),
        (33, 55, 61, 64),
        (38, 57, 62, 65),
        (34, 58, 62, 65),
        (31, 55, 58, 62),
        (38, 57, 62, 65),
        (33, 55, 61, 64),
        (38, 57, 62, 65),
    ]
    for i, row in enumerate(
        [
            '69 - 74 76 77 74',
            '73 - 69 - 64 67',
            '65 69 74 - 69 -',
            '70 - 74 77 82 -',
            '79 82 79 77 76 74',
            '77 - 74 - 69 65',
            '64 67 69 73 76 73',
            '74 - - - . .',
        ]
        * 2
    ):
        t = i * 3 * beat
        root, *voices = chords[i % 8]
        studio.note(out, 'tuba', t, root, 0.31, 0.52)
        for d in (1, 2):
            for pitch in voices:
                studio.note(out, 'bellows', t + d * beat, pitch, 0.24, 0.14)
        for j, n, steps in line(row, 6):
            studio.note(out, 'clarinet', t + j * beat / 2, n, steps * beat * 0.455, 0.55)
            studio.note(out, 'glock', t + j * beat / 2, n + 12, 0.37, 0.18)
    return level(fade(room(out, 0.7, 0.21)[length:], 0.008, 0.012), -20)


def rooftops(studio):
    # A minor shadow of the station fanfare. The news call lasts 1.5 s.
    # A rising string run follows the aerial shot and settles on the courtyard.
    out = empty(9.08)
    for i, (at, root, chord) in enumerate(
        [
            (1.28, 38, [50, 57, 64, 65]),
            (3.08, 34, [53, 58, 62, 69]),
            (4.79, 31, [50, 55, 58, 64]),
            (6.42, 33, [52, 55, 61, 64]),
            (7.47, 38, [50, 57, 62, 65, 69]),
        ]
    ):
        for j, n in enumerate(chord):
            studio.note(out, 'strings', at + j * 0.031, n, 1.52 if i < 3 else 1.07, 0.32, release=0.33)
            studio.note(out, 'horn', at + 0.09, n - 12, 1.24, 0.26, release=0.21)
        studio.note(out, 'bass', at, root, 1.93, 0.89)
        studio.drum(out, 'kick', at, 0.58, -2, 0.68)
    for i, n in enumerate([62, 69, 70, 69, 65, 62, 64, 61, 62]):
        at = 3.08 + 0.544 * i
        studio.note(out, 'violin', at, n, 0.495 if i < 8 else 0.99, 0.56, 0.58, release=0.111)
        studio.note(out, 'piano', at, n + 12, 0.79, 0.34)
    for i, n in enumerate([52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82]):
        studio.note(out, 'bow', 6.43 + 0.094 * i, n, 0.1, 0.125 + 0.027 * i)
    studio.drum(out, 'crash', 7.46, 0.46, -2)
    return fade(master(room(out, 1.34, 0.27)), 0.4, 0.58)


def supper(studio):
    # Three dancers stamp once each, then a short, swinging violin cadence.
    out = empty(5.15)
    beat = 0.36
    row = '67 69 70 72 74 - 79 78 79 - 74 - 75 74 72 70 69 70 72 69 67 - - -'
    for i, n, steps in line(row, 24):
        t = i * beat / 2
        studio.note(out, 'violin', t, n, steps * beat * 0.46, 0.71, 0.47 if i in (0, 6, 8, 20) else 0)
        studio.note(out, 'wire', t, n + 12, 0.55, 0.28)
    for i, (bass, a, b) in enumerate(
        [(43, 58, 62), (38, 58, 62), (43, 58, 62), (36, 55, 63), (38, 54, 60), (43, 58, 62)]
    ):
        t = i * beat * 2
        studio.note(out, 'bass', t, bass, 0.69, 0.78)
        for note in (a, b):
            studio.note(out, 'bellows', t + (0.016 if i == 5 else beat), note, 0.77 if i == 5 else 0.21, 0.25)
        studio.drum(out, 'sleigh', t, 0.32 if i != 5 else 0.57)
    return master(room(out, 1.21, 0.19), 0.14, 0.0)

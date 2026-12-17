"""Hora tramvaielor, a live 2/4 for the I.T.B. workers' club.

One line per bar in sixteenth notes. The soloist's part is intentionally
absent from the backing. We render four isolated courses for Ilie instead.
"""

import json

import numpy as np
from studio import empty, fade, filter_audio, level, master, put, room, root

from plan import line

platform = [
    '69 - 74 73 74 - 77 -',
    '76 77 76 74 69 - 65 -',
    '67 - 70 69 70 - 74 -',
    '73 74 73 70 69 - . 67',
    '65 - 69 73 74 73 74 77',
    '79 - 77 76 74 - 70 -',
    '69 67 64 67 70 - 73 -',
    '74 - - . 62 - 65 67',
]
bridge = [
    '77 - 76 74 72 - 69 -',
    '67 - 70 69 67 65 64 -',
    '64 - 67 72 76 - 79 -',
    '81 79 77 76 77 - - .',
    '82 - 81 79 77 - 74 -',
    '79 - 77 74 70 - 67 -',
    '68 - 71 74 76 - 80 -',
    '81 - 76 73 69 - 73 76',
]
offbeats = [
    '77 - . 77 76 - 74 72',
    '70 - . 72 70 69 67 -',
    '64 - . 67 72 - 76 79',
    '81 79 77 . 77 - 72 69',
    '70 - . 74 77 - 79 81',
    '82 - . 79 77 76 74 -',
    '76 - . 74 71 72 71 68',
    '69 - 73 76 81 - . 69',
]


def dance(studio):
    score = json.loads((root / 'src/life/concert-score.json').read_text())
    beat = 60 / score['bpm']
    intro = score['countIn'] * beat
    length = intro + (2 * len(score['bars']) + score['coda']) * beat
    band = empty(length)
    # Four rim taps with two tram-bell strikes on beats one and three.
    for i in range(score['countIn']):
        t = i * beat + 0.021
        studio.drum(band, 'darbuka2', t, 0.52, 4)
        studio.drum(band, 'frame', t, 0.26, 1)
        if i % 2 == 0:
            studio.note(band, 'glock', t, 81 + i * 2.5, 0.39, 0.64)
            studio.drum(band, 'metals', t + 0.013, 0.11, 6, 0.28)
    for k, n in enumerate((64, 65, 68)):
        studio.note(band, 'bow', intro - (3 - k) * beat / 4, n, 0.099, 0.46)
    second = platform[:-1] + ['74 - 69 73 74 - 76 -']
    finish = platform[:-2] + ['69 67 64 67 69 70 73 76', '74 - - - 62 - - .']
    tune = platform + second + bridge + offbeats + finish
    for i, ((symbol, _), row) in enumerate(zip(score['bars'], tune, strict=True)):
        bar = intro + 2 * beat * i
        root_note, a, b, c, d = score['chords'][symbol]
        bass = root_note - 12 if root_note > 43 else root_note
        last = i == len(tune) - 1
        syncopated = 24 <= i < 32
        reeds = 8 <= i < 16 or syncopated
        # The accordion answers a plucked double bass on the second half
        # of each beat. Its offbeat grows into a short bellows shake.
        for j in (0, 1):
            t = bar + j * beat
            fundamental = bass if not j or last else bass + (7 if bass <= 37 else -5)
            studio.note(band, 'bass', t, fundamental, 0.294, 0.98 if not j else 0.78)
            studio.drum(band, 'frame' if not j else 'darbuka', t, 0.49 if not j else 0.33, 1)
            if i % 2:
                studio.drum(band, 'darbuka2', t + beat * 0.77, 0.24, j * 2)
            if not last:
                for k, pitch in enumerate((a, b, c)):
                    studio.note(band, 'bellows', t + beat * 0.52 + k * 0.003, pitch, 0.14, 0.194)
                    studio.note(band, 'viola', t + beat * 0.52, pitch, 0.123, 0.109)
                if i >= 16:
                    studio.drum(band, 'tamb', t + beat * 0.515, 0.122, 1.5, 0.22)
                if i >= 32 and i % 2 == j:
                    for k, pitch in enumerate((d, b)):
                        studio.note(band, 'bellows', t + beat * (0.76 + 0.12 * k), pitch, 0.079, 0.173)
            else:
                for pitch in (a, b, c, d):
                    studio.note(band, 'bellows', t, pitch, 0.36 if j == 0 else 0.51, 0.176)
        for k, pitch, dur in line(row):
            t = bar + beat * (0.25 * k + (0.028 if k % 2 else 0))
            length = beat * dur * (0.236 if dur > 1 else 0.195)
            emphasis = 0.62 if k % 2 else 0.79
            if dur > 1 and (k == 0 or i % 8 == 3):
                grace = pitch + (1 if pitch in (64, 69, 73, 76, 81) else 2)
                studio.note(band, 'tongue' if reeds else 'bow', t - 0.045, grace, 0.047, 0.33, release=0.018)
            voice = ('clarinet' if dur > 1 else 'tongue') if reeds else ('violin' if dur > 1 else 'bow')
            studio.note(band, voice, t, pitch, length, emphasis, 0.43 if dur > 1 else 0, release=0.035)
            if i >= 16 or (k == 0 and i % 2 == 1):
                # Octave doubling leaves the leading phrase to a single voice.
                shadow = pitch - 12 if pitch > 72 else pitch
                other = 'violin' if reeds else 'clarinet'
                studio.note(band, other, t + 0.014, shadow, length, 0.25 if syncopated else 0.34)
            if not k and i >= 32:
                studio.note(band, 'bellows', t, d, length * 1.3, 0.18)
    # Let the final chord ring into the two seconds reserved for the crowd.
    takes = {'tramHora': master(room(band, 1.08, 0.194), 0.117, 0.00015)}
    for pitch in (48, 57, 64, 72):
        note = empty(1.37)
        put(note, 0.0, studio.render('wire', pitch, 1.18), 1)
        put(note, 0.004, studio.render('wire', pitch + 12, 0.532), 0.08)
        body = filter_audio(note, 760)
        course = np.tanh((note + 0.34 * body) * 1.36)
        takes['course' + str(pitch)] = level(fade(room(course, 0.57, 0.146), 0.0014, 0.13), -22)
    return takes

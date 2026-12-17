"""Original links and the seven-syllable hook for Ultimul tren spre mare."""

import re

import numpy as np
import pyworld as pw
from scipy import ndimage, signal
from studio import empty, fade, filter_audio, hz, level, put, rate, room, root

# A little more space around the name and the dedication. All the
# announcements come from the same fictional presenter and dry microphone.
delivery = {
    'summerID': ('A', 1.088),
    'summerLost': ('A', 1.08),
    'summerFound': ('A', 1.135),
    'summerCourt': ('A', 1.08),
    'summerDana': ('B', 1.145),
}


def links(studio):
    source = (root / 'src/audio/summer-lines.ts').read_text()
    words = dict(re.findall(r"\b(summer\w+):\s*\[\s*'([^']+)'", source))
    assert words.keys() == delivery.keys()
    for key, text in words.items():
        take, pace = delivery[key]
        x = studio.speech(key + take, text.replace('S-a găsit', 'Sa găsit'), pace)
        x = filter_audio(signal.resample_poly(x, 1000, 1032), 95, 'highpass')
        x = level(fade(np.tanh(level(x, -12.1) * 1.57)), -16.3)
        yield key, text, np.r_[x, empty(.11)]


# Text, measured vowel centres in the Piper take, time of the recording,
# then syncopated onsets in beats and two interlocking vocal parts.
lines = [
    ('Ultimul tren spre mare!', [.082, .303, .474, .785, 1.217, 1.46, 1.652], 1.867,
     [0, .5, 1, 1.5, 2.76, 3.49, 4.73, 5.64], [57, 54, 55, 59, 57, 54, 52], [54, 50, 52, 55, 54, 50, 49]),
    ('Două bilete la geam!', [.21, .331, .495, .663, .763, .915, 1.245], 1.495,
     [0, .5, 1.02, 1.59, 2.4, 2.97, 3.54, 5.05], [59, 57, 54, 62, 61, 57, 55], [54, 54, 50, 59, 57, 54, 50]),
    ('Și noi, și noi alergam!', [.231, .409, .911, 1.067, 1.206, 1.379, 1.631], 1.964,
     [0, .48, 1.53, 2, 2.74, 3.36, 4, 5.19], [55, 59, 57, 62, 61, 59, 57], [52, 55, 54, 59, 57, 55, 52]),
]


def phrase(studio, i, beat):
    text, vowels, length, timing, melody, answer = lines[i]
    if i == 1:
        # A continuing phrase keeps the last vowel open and the final
        # 'm' audible over the snare. Cut before the answering words.
        take = studio.speech('litoralWindow4', text[:-1] + ', amândoi la geam.', 1.31, sung=True)
        x = np.ascontiguousarray(take[:round(length * rate)])
    else:
        x = np.ascontiguousarray(studio.speech(f'litoralSong{i}', text, 1.39, sung=True))
    pitch, frames = pw.dio(x, rate, f0_floor=58)
    pitch = pw.stonemask(x, pitch, frames, rate)
    spectrum = pw.cheaptrick(x, pitch, frames, rate)
    air = pw.d4c(x, pitch, frames, rate)

    # Map each sustained vowel onto its note. Keep quick consonants in
    # their own time, with an earlier pickup for the last line's long Ș.
    vowels = np.array(vowels) + len(x) / rate - length
    onset = beat * np.array(timing)
    pickup = [.055, .144, .173][i]
    spoken = np.r_[0, np.column_stack([vowels - .024, vowels + .024]).ravel(), len(x) / rate]
    intervals = np.diff(onset)
    if i == 1:
        advance = np.minimum(np.r_[.026, np.diff(vowels) * .369], .39 * intervals)
        release = np.minimum(np.r_[np.diff(vowels) * .576, .154], .50 * intervals)
    else:
        advance = np.minimum(np.r_[.026, np.diff(vowels) * .312], .35 * intervals)
        release = np.minimum(np.r_[np.diff(vowels) * .52, .128], .50 * intervals)
    sung = np.r_[0, np.column_stack([onset[:-1] + advance, onset[1:] - release]).ravel() + pickup,
                 onset[-1] + pickup + (.225 if i == 1 else .078)]
    t = np.arange(0, sung[-1], .005)
    cursor = np.interp(t, sung, spoken) / .005
    position = np.maximum(0, np.searchsorted(onset[:-1] + pickup, t, side='right') - 1)
    voiced = np.interp(cursor, np.arange(len(pitch)), pitch) > 40

    def warp(values, timbre):
        bins = np.arange(values.shape[1]) / timbre
        indices = np.array(np.meshgrid(cursor, bins, indexing='ij'))
        return ndimage.map_coordinates(values, indices, order=1, mode='nearest')

    def voice(notes, register, formants, detune):
        # Slide up to the vowel. Vibrato only settles in on a long note.
        u = np.maximum(0, t - (onset[position] + pickup))
        tone = ndimage.gaussian_filter1d(np.array(notes, float)[position], 3.5)
        tone += register + detune - .34 * np.exp(-28 * u)
        tone += (.025 + .102 * np.minimum(1, 3.6 * u)) * np.sin(2 * np.pi * t * (5.4 + detune * 8))
        tone += np.clip(np.interp(cursor, np.arange(len(pitch)), pitch) / 25 - 5, -.4, .4) * .26
        tone += .052 * np.sin(8.7 * t + register)
        y = pw.synthesize(np.where(voiced, hz(tone), 0), warp(spectrum, formants), warp(air, formants), rate)
        power = np.sqrt(ndimage.gaussian_filter1d(y * y, 765))
        y /= np.maximum(np.median(power) * .44, power) ** .68
        return level(fade(filter_audio(y, 93, 'highpass'), .015, .104), -17.5)

    lead = voice(melody, 0, 1.002, -.018)
    put(lead, .016, voice(melody, 0, 1.028 if i == 1 else 1.036, .042), .21 if i == 1 else .36)
    harmony = voice(answer, 12, 1.113, .012)
    put(harmony, .022, voice(melody, 12, 1.129, -.052), .44)
    return pickup, level(lead, -17.4), level(harmony, -17.9)


def refrain(studio, beat):
    vocals = empty(32 * beat + .4)
    doubles = np.zeros_like(vocals)
    parts = [phrase(studio, i, beat) for i in range(len(lines))]
    for j, i in enumerate([0, 1, 0, 2]):
        pickup, singer, answer = parts[i]
        at = .2 + j * 8 * beat - (.02 if i == 1 else pickup)
        put(vocals, at, singer)
        put(doubles, at + .029, answer, [.74, .53, 1, 1][j])
    return room(vocals, .92, .16), room(doubles, 1.26, .21)

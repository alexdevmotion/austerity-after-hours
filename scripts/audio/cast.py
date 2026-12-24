"""Read the Romanian queue and counter texts from the game, then direct each part."""

import re

import numpy as np
import pyworld as pw
from scipy import ndimage, signal
from studio import fade, filter_audio, level, rate, room, root

# Median pitch in Hz, vowel colour, speaking time, and tape speed. The
# changing pitch contour and all consonants come from the original take.
people = {
    'Tanti Mioara': (168, 1.09, 0.97, 1.038),
    'Rodica': (208, 1.105, 0.945, 1.079),
    'Doina': (186, 1.072, 0.99, 1.081),
    'Irina': (179, 1.135, 0.94, 1.02),
    'Maistrul Sandu': (0, 1, 0.92, 0.873),
    'Geta': (197, 1.11, 1.023, 1.052),
    'Emil': (0, 1, 1.017, 1.03),
    'Tanti Veta': (158, 1.082, 1.01, 1.00),
    'Nea Petre': (0, 1, 0.985, 0.923),
    'Lenuța': (217, 1.105, 0.984, 1.043),
    'Tanti Anica': (171, 1.051, 1.04, 0.981),
}

# The code before each line can change without altering a take. Require
# one match and copy the whole line to the bank for exact playback.
counters = {
    'crate': ('Rodica', 'Am scos ultima lădiță.'),
    'coupons': ('Doina', 'Arătați cartela,'),
    'neighbour': ('Tanti Mioara', 'Eu stau la rând'),
    'peas': ('Irina', 'Muștar de Bârlad'),
    'foreman': ('Maistrul Sandu', 'Vrei la control'),
    'cakes': ('Geta', 'Amandinele le-am'),
    'tools': ('Emil', 'Trusa o ții'),
    'welcome': ('Tanti Veta', 'Pe toți i-am chemat'),
    'guests': ('Tanti Veta', 'Nu-i lăsa pe oameni'),
    'plates': ('Tanti Veta', 'Ia și du-le oamenilor'),
    'loaves': ('Tanti Veta', 'La schimb pentru'),
}


def script():
    src = root / 'src/life'
    queue = (src / 'queue.ts').read_text()
    matches = re.findall(r"['\"]((?:Rodica|Tanti Mioara|Doina)\|[^'\"\n]+)['\"]", queue)
    if len(matches) != 10:
        raise ValueError('Check the pace and number of lines in queue.ts before recording')
    lines = {f'line{i}': full for i, full in enumerate(matches)}
    quotes = re.findall(r"""['"]([^'"\n]+)['"]""", (src / 'counters.ts').read_text())
    for cue, (name, start) in counters.items():
        (text,) = (q for q in quotes if q.startswith(start))
        lines['shop' + cue.title()] = name + '|' + text
    visits = re.findall(
        r"""['"]((?:Lenuța|Tanti Mioara|Tanti Veta|Nea Petre)\|[^'"\n]+)['"]""", (src / 'life.ts').read_text()
    )
    for i, words in enumerate(visits):
        lines[f'visit{i}'] = words
    guest = r"""name:\s*['"]([^'"]+)['"],\s*hint:\s*['"][^'"]+['"],\s*response:\s*['"]([^'"]+)['"]"""
    for i, (name, text) in enumerate(re.findall(guest, (src / 'places.ts').read_text())):
        lines[f'guest{i}'] = name + '|' + text

    home = re.findall(r"""['"]([^'"\n]+)['"]""", (src / 'home.ts').read_text())

    def phrase(opening):
        (words,) = (q for q in home if q.startswith(opening))
        return words

    lines['aptDark'] = 'Tanti Anica|' + phrase('Mi-am pus încă')
    lines['aptStairs'] = 'Tanti Anica|' + phrase('Tu ești, Ilie?')
    lines['aptThanks'] = phrase('Tanti Anica|Săru')
    for milk in ['La lapte s-a terminat.', 'Am și lapte']:
        for fruit in [' S-au dat și', ' Au mai rămas']:
            key = (
                'phone'
                + ('Milk' if milk.startswith('Am') else 'Empty')
                + ('Fruit' if 'Au' in fruit else 'Sold')
            )
            lines[key] = 'Doina|' + phrase(milk) + phrase(fruit) + phrase(' Mazăre avem')
    return lines


def colour(x, target, tone):
    x = np.ascontiguousarray(x)
    f, t = pw.dio(x, rate, f0_floor=62, f0_ceil=360)
    f = pw.stonemask(x, f, t, rate)
    sp = pw.cheaptrick(x, f, t, rate)
    air = pw.d4c(x, f, t, rate)
    # Retain some variation between excited questions and matter-of-fact
    # answers. Leave the unvoiced parts of s, ș, ț and f in place.
    voice = ndimage.gaussian_filter1d((f > 35).astype(float), 3.1)
    f *= np.clip((target / np.median(f[f > 35])) ** 0.9, 0.82, 1.88)
    vowels = 1 + (tone - 1) * voice
    bins = np.arange(sp.shape[1])
    indices = np.array(np.broadcast_arrays(np.arange(len(f))[:, None], bins[None, :] / vowels[:, None]))
    spectrum = ndimage.map_coordinates(sp, indices, order=1, mode='nearest')
    y = pw.synthesize(f, spectrum, air, rate)
    return fade(y[: len(x)], 0.007, 0.069)


def record(studio):
    takes, captions = {}, script()
    # A hyphen can turn a contraction into two separate sounds. These
    # readings guide the synthesizer without changing the displayed text.
    direction = {
        'N-au zis ce bagă, să știi.': ('Nau zis ce bagă, să știi.', 1.11),
        'Lasă sacoșa, ți-o păzesc eu!': ('Lasă sacoșa, ți-o păzesc eu.', 1.02),
        'Cartela la îndemână, vă rog!': ('Cartela la îndemână, vă rog.', 1.14),
        'Se dă ulei! Ai sticlă?': ('Se dă ulei! Ai, sticlă?', 1.18),
    }
    for key, line in captions.items():
        name, text = line.split('|')
        target, tone, tempo, speed = people[name]
        text, tempo = direction.get(text, (text, tempo))
        text = text.replace('Săru’ mâna,', 'Săru-mâna,').replace('pîine', 'pâine').replace('rămîne', 'rămâne')
        x = studio.speech(key, text, tempo)
        if key.startswith('line') and key != 'line8':
            speed = max(speed, len(x) / (rate * 2.26))
        if key == 'aptThanks':
            speed = max(speed, len(x) / (rate * 6.35))
        x = signal.resample_poly(x, 1000, round(speed * 1000))
        if target:
            x = colour(x, target, tone)
        voice = room(filter_audio(x, 113, 'highpass'), 0.39, 0.087)
        if key in ('aptDark', 'aptStairs'):
            # Anica waits out the three knocks on her door before she answers.
            voice = np.pad(voice, (int(rate * 0.67), 0))
        if key.startswith('phone'):
            # Narrow receiver and a weak 50 Hz buzz from the exchange.
            voice = filter_audio(filter_audio(voice, 344, 'highpass'), 3140, order=4)
            voice = np.pad(np.tanh(level(voice, -13) * 2.1), (int(rate * 0.22), int(rate * 0.06)))
            voice += 0.005 * np.sin(np.arange(len(voice)) * 100 * np.pi / rate)
            voice = fade(voice, 0.014, 0.039)
        takes[key] = level(np.tanh(level(voice, -13.1) * 1.59), -16.7)
    return takes, captions

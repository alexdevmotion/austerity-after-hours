"""Original Romanian continuity links, snatches of conversation and environmental stems."""

import numpy as np
from scipy import signal
from studio import (
    empty,
    fade,
    filter_audio,
    level,
    put,
    rate,
    rng,
    room,
    time,
)

# The announcer is a fictional studio employee. Everyone at the counter
# speaks from the line, so no shopkeeper's name has to stand in for a voice.
links = {
    'marchLink': 'Aici Radio Plan. Pentru fruntașii de la Uzinele Roșii, Marșul schimbului doi!',
    'popLink': 'Din studioul patru, muzică ușoară. Formația Unda Scurtă, cu melodia Ultimul tramvai.',
    'folkLink': 'Cântă taraful de la Casa de Cultură a Sindicatelor. Sârba de la Obor.',
    'anthemLink': 'Din repertoriul corului Uzinei Douăzeci și Trei August, Planul la difuzor!',
}
television = {
    'tvJournal': 'Bună seara, stimați telespectatori! Începem programul cu telejurnalul.',
    'tvReport': 'La Uzina Douăzeci și Trei August, planul a fost îndeplinit înainte de termen.',
    'tvSavings': 'În Capitală, fiecare bloc de locuințe face economii însemnate de energie.',
    'tvNight': 'În continuare, un reportaj de la schimbul de noapte.',
    'tvWeather': 'La noapte, în sudul țării, cer acoperit și ninsori slabe.',
    'tvClose': 'Aici se încheie programul de astăzi. Vă dorim noapte bună!',
}
neighbours = {
    'lastInLine': ('La ce oră aduc laptele?', 0.97, 0.94),
    'bottles': ('Eu sunt după domnul cu sticlele.', 0.93, 1.07),
    'bag': ('E cineva înaintea mea. Și-a lăsat sacoșa.', 0.96, 0.91),
    'ration': ('Tovarășe, îmi țineți și mie rândul?', 1.01, 1.09),
    'paperBag': ('Aveți cumva o pungă în plus?', 1.03, 0.97),
    'arrival': ('Ce se dă aici? A venit mașina?', 0.93, 1.035),
    'change': ('N-aveți să-mi schimbați o sută?', 1.02, 0.87),
    'biscuit': ('Bomboane în loc de rest. Ca de obicei.', 1.01, 1.04),
    'coffee': ('Două cafele, dacă mai aveți.', 1.02, 0.94),
    'tray': ('Puneți și pentru acasă, vă rog.', 0.96, 1.1),
    'punchClock': ('Să nu uitați să pontați la ieșire!', 0.99, 0.88),
    'lathe': ('Te caută la poartă, Sandule!', 1.02, 0.99),
    'bus': ('Hai că pierdem autobuzul de schimb!', 0.92, 1.065),
    'clay': ('Mai aduceți două farfurii, vă rog!', 1, 0.94),
    'polenta': ('Veniți la masă, cât e caldă mămăliga!', 1.015, 1.025),
    'ticket': ('Ce număr aveți, tovarășe?', 1.04, 0.9),
    'fileCopy': ('Trebuia și o copie? Nu mi-a zis nimeni.', 0.94, 1.03),
}


def takes(studio):
    from cast import colour

    voices = {}
    for key, text in links.items():
        x = studio.speech(key, text, 0.98)
        # A desk microphone, bass cut and very short studio reflections.
        x = room(filter_audio(filter_audio(x, 180, 'highpass'), 5150), 0.32, 0.086)
        voices[key] = level(np.tanh(level(x, -14) * 1.6), -16)
    shoppers = {
        'bottles': 192,
        'arrival': 168,
        'biscuit': 186,
        'tray': 202,
        'polenta': 188,
        'fileCopy': 191,
    }
    for key, (text, duration, ratio) in neighbours.items():
        x = studio.speech(key, text, duration)
        x = signal.resample_poly(x, 1000, round(1000 * ratio))
        if key in shoppers:
            x = colour(x, shoppers[key], 1.09)
        voices[key] = level(room(x, 0.41, 0.085), -17)
    return voices


def overlap(x, seconds):
    """Equal-power splice for seamless environmental loops."""
    n = round(rate * seconds)
    theta = np.linspace(0, np.pi / 2, n)
    x[:n] = x[:n] * np.sin(theta) + x[-n:] * np.cos(theta)
    return x[:-n]


def chatter(voices):
    # Layers of the same original performances, heard from farther away.
    crowd = empty(11.9)
    lines = [voices[k] for k in neighbours]
    for _ in range(13):
        at = rng.uniform(-1.96, 0.41)
        while at < 12:
            line = lines[rng.integers(len(lines))]
            put(crowd, at, line, rng.uniform(0.32, 0.68))
            at += len(line) / rate + rng.uniform(0.33, 1.1)
    crowd = filter_audio(filter_audio(crowd, 227, 'highpass'), 1730)
    return level(overlap(room(crowd, 0.72, 0.46), 0.64), -20)


def turboprop():
    # Two propellers running a little out of sync. The game applies Doppler
    # according to the aircraft's shared trajectory relative to the camera.
    t = time(4.5)
    y = np.zeros_like(t)
    for rpm, phase in [(1165, 0), (1179, 2.45)]:
        crank = 2 * np.pi * rpm / 60 * t + phase + 0.06 * np.sin(t * 5)
        blades = 4 * crank
        y += (
            0.55 * np.cos(blades)
            + 0.22 * np.sin(2 * blades)
            + 0.17 * np.cos(3 * blades)
            + 0.093 * np.sin(5 * blades)
        )
        y += 0.07 * np.sin(13 * crank) + 0.044 * np.cos(21 * crank)
        y += filter_audio(rng.normal(size=len(t)), 740) * (0.95 + 0.69 * np.cos(blades))
        y += 0.096 * filter_audio(rng.normal(size=len(t)), 5600)
    return level(overlap(y, 0.54), -19)


def factory(studio, machinery):
    t = time(10.88)
    y = level(machinery[: len(t)], -22)
    y += 0.028 * np.sin(2 * np.pi * 50 * t) + 0.012 * np.sin(2 * np.pi * 100 * t)
    for i in range(8):
        at = i * 1.3 + 0.54
        studio.drum(y, 'bang', at, 0.46, -3.4)
        studio.drum(y, 'metals', at + 0.08, 0.27, -7, 0.39)
        studio.drum(y, 'metals', at + 0.57, 0.15, -3, 0.19)
        if i % 4 == 2:
            studio.drum(y, 'metals', at + 0.74, 0.093, -5, 0.24)
    return level(overlap(room(y, 1.24, 0.26), 0.48), -18)


def belfry():
    # A bronze profile. Split each mode very slightly so the tail swells
    # and recedes instead of settling into an organ chord.
    t = time(5.43)
    modes = [
        (0.50, 0.58, 1.41),
        (1.00, 0.74, 1.03),
        (1.194, 0.47, 0.97),
        (1.49, 0.22, 0.79),
        (2.01, 0.54, 0.63),
        (2.54, 0.25, 0.43),
        (2.99, 0.14, 0.38),
        (3.41, 0.19, 0.31),
        (4.11, 0.18, 0.12),
        (5.30, 0.12, 0.08),
        (6.48, 0.08, 0.046),
    ]
    x = np.zeros_like(t)
    for i, (ratio, strength, decay) in enumerate(modes):
        pitch = 311 * ratio
        phase = rng.uniform(-np.pi, np.pi)
        sound = np.sin(2 * np.pi * pitch * t + phase)
        sound += 0.64 * np.sin(2 * np.pi * (pitch + 0.82 + i * 0.32) * t + phase)
        x += strength * sound * np.exp(-t / decay) * (1 - np.exp(-t * (90 + i * 94)))
    x += 2.8 * filter_audio(rng.normal(size=len(t)), 1920) * np.exp(-56 * t)
    return level(fade(room(x, 2.46, 0.35), 0.001, 0.37), -23)


def mains(tv):
    # A steel transformer core rattles at twice the mains frequency. The
    # kitchen motor runs just below that speed and never quite locks to it.
    t = time(2.42)
    phase = 2 * np.pi * 50 * t
    noise = rng.normal(size=len(t))
    if tv:
        buzz = np.cos(phase) + 0.53 * np.cos(phase * 2) + 0.33 * np.cos(phase * 4)
        hiss = filter_audio(filter_audio(noise, 280, 'highpass'), 3900)
        x = buzz + 0.8 * hiss * (1 + 0.31 * np.cos(phase))
    else:
        crank = 2 * np.pi * 48.26 * t + 0.14 * np.sin(t * 3.14)
        x = 0.62 * np.sin(phase * 2) + np.sin(crank) + 0.91 * np.cos(2 * crank)
        x += 0.27 * np.sin(3 * crank) + 0.16 * np.sin(5 * crank)
        x += 1.06 * filter_audio(noise, 493) * (1 + 0.56 * np.sin(crank))
    return level(overlap(x, 0.42), -23)


def evening(studio):
    voices = {}
    for key, text in television.items():
        voice = studio.speech(key, text, 1.015)
        cone = filter_audio(filter_audio(voice, 326, 'highpass'), 3520, order=4)
        signal_out = np.tanh(level(cone, -14) * 1.48)
        signal_out += 0.006 * rng.normal(size=len(signal_out))
        voices[key] = level(fade(room(signal_out, 0.51, 0.16)), -16)
    return voices


def street(studio, voices):
    from studio import read, source

    def cut(key, start, end, high=84):
        ident = key.split('_')[0]
        filename = f'{ident}.mp3'
        url = f'https://cdn.freesound.org/previews/{int(ident) // 1000}/{key}-hq.mp3'
        sound = read(source(studio.cache, filename, url))
        return filter_audio(sound[round(rate * start) : round(rate * end)], high, 'highpass')

    def one(key, start, end, attack=0.006, decay=0.099):
        return level(fade(cut(key, start, end), attack, decay), -18)

    till = empty(2.07)
    put(till, 0, one('452572_612689', 0.29, 1.94))
    put(till, 1.18, one('452572_612689', 18.61, 19.5), 0.68)
    field = {
        'cash': level(till, -17),
        'glassMilk': one('67041_451339', 0, 0.72),
        'glassBag': one('67041_451339', 1, 1.85),
        'crinkle': one('445783_8292592', 3.24, 4.14, 0.026),
        'paperFold': one('445783_8292592', 13.02, 14.5, 0.04),
        'crunch': one('543559_11124579', 0.24, 1.23),
        'pan': level(overlap(cut('811952_7414526', 0.84, 7.93), 0.62), -20),
        'mill': factory(studio, cut('249636_2633921', 0.29, 11.26, 73)),
        'crowd': one('859009_14269391', 0.125, 5.43, 0.015, 0.43),
        'ringBell': one('520998_10756146', 0.036, 2.38, 0.001, 0.12),
        'pigGrass': one('612677_13582756', 0.84, 2.68, 0.083, 0.15),
        'pigSnuffle': one('612680_13582756', 0.15, 1.91, 0.042, 0.12),
        'gulls': one('468080_2247456', 13.32, 17.74, 0.22, 0.46),
        'chatter': chatter(voices),
        'turboprop': turboprop(),
        'belfry': belfry(),
        'dogYard': one('189895_71257', 0.513, 1.51),
        'dogReply': one('813116_71257', 0, 0.53),
        'hens': one('362069_612689', 4.93, 7.38, 0.031, 0.142),
        'cluck': one('362069_612689', 20.99, 22.87, 0.032, 0.15),
        'receiver': mains(True),
        'kitchen': mains(False),
    }
    snow = cut('451962_612689', 0, 9.0, 167)
    for i, at in enumerate([2.399, 3.514, 4.672, 5.881, 6.43, 7.628]):
        step = snow[round(rate * at) : round(rate * (at + 0.39))].copy()
        field[f'snow{i}'] = level(fade(step, 0.004, 0.068), -19)
    return field

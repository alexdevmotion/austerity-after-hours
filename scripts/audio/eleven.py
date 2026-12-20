"""Offline edit points for the ElevenLabs Music v2.5 and Sound Effects v3 masters.

Pass the directory of named, unedited MP3 downloads to recast.py --eleven.
The game only loads the mastered banks. No provider credentials are needed here.
"""

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal
from studio import fade, rate

# Match musical phrases on both sides of each splice. The radio receivers
# and score all loop on the audio thread, independent of the frame rate.
music_loops = {
    # seconds from the master, period, overlap on each side of the edit
    'bulevard': (6.77, 44.445, 0.13),
    'nocturne': (8.255, 55.335, 0.36),
    'streets': (4.07, 52.505, 0.58),
    'pirate': (1.795, 48.015, 0.105),
    'pursuit': (1.71, 37.505, 0.14),
    'hora': (2.31, 27.82, 0.093),
}
stings = {
    'news': 1.475,
    'stingStart': 1.73,
    'stingMission': 1.15,
    'stingDelivered': 2.26,
    'stingWin': 1.88,
    'stingFail': 1.51,
    'stingMedal': 1.93,
    'stingPing': 1.04,
}
ambience = {
    'sirenCar': -13,
    'sirenVan': -13,
    'wind': -20,
    'rain': -20,
    'fire': -24,
    'rail': -16,
    'skid': -20,
    'scrape': -18,
    'streetTires': -18,
    'wheelsWet': -18,
    'rotor': -19,
}
actions = [
    'jump',
    'land',
    'swing',
    'punch',
    'punchAlt',
    'heavy',
    'block',
    'parry',
    'dodge',
    'hurt',
    'scuffle',
    'patrolAim',
    'patrolFire',
    'patrolImpact',
    'scatter',
    'arc',
    'pulse',
    'shock',
    'empty',
    'charge',
    'repair',
    'glass',
    'switch',
    'doorOpen',
    'doorShut',
    'door',
    'stamp',
    'delivered',
    'spotted',
    'escaped',
    'tune',
    'start',
    'stop',
    'horn',
    'airHorn',
    'bell',
    'airBrake',
    'bump',
    'crumple',
    'smash',
    'clang',
    'shards',
    'thunder',
    'fxTv',
    'fxPhone',
    'fxKey',
    'fxLever',
    'fxCamera',
    'fxSteam',
    'fxStatic',
    'fxPress',
    'fxPower',
    'fxMeter',
    'fxFinish',
    'fxVhs',
    'fxCassette',
    'fxWiper',
    'fxKnock',
    'fxPhoneDown',
    'fxGravel',
    'fxShift',
    'fxBird',
]
equipment = [
    'ironDraw',
    'ironSwing',
    'ironHit',
    'ironGuard',
    'flareDraw',
    'flareFire',
    'flareBloom',
    'flareLoad',
    'bottles',
    'returns',
    'serveBall',
    'setBall',
    'spikeBall',
    'sandBall',
    'beachPoint',
    'pushboat',
    'buoy',
    'lap',
    'hand',
    'blade',
    'sweep',
    'lift',
    'air',
    'timber',
    'plate',
    'landboat',
    'lifeguard',
]
sources = {
    'march': 'brassBand',
    'skid': 'skidRoad',
    'start': 'ignition',
    'parry': 'deflect',
    'dodge': 'brush',
    'clang': 'fender',
    'bump': 'rubber',
    'fxTv': 'tv',
    'fxPhone': 'phone',
    'fxKey': 'keyboard',
    'fxLever': 'lever',
    'fxCamera': 'camera',
    'fxSteam': 'steam',
    'fxStatic': 'static',
    'bottles': 'fxBottles',
    'returns': 'fxReturns',
}
landscapes = {
    'metro': {
        'm2Vent': -24,
        'm2Escalator': -24,
        'm2Converter': -24,
        'm2Drive': -21,
        'm2Rail': -19,
        'm2Brake': -23,
    },
    'peco': {'pecoMotor': -22},
    'mountain/pass': {'passWind': -19, 'passFalls': -20, 'passCable': -23},
    'summer': {'summerSea': -20},
    'plan': {'mill': -22, 'receiver': -24, 'kitchen': -25, 'turboprop': -21},
}
local_effects = {
    'metro': ['m2Joint', 'm2Relay', 'm2Valve', 'm2Slide', 'm2Seal'],
    'peco': ['pecoTick', 'pecoDigit', 'pecoLatch'],
    'mountain/pass': [
        'passLatch',
        'passCarriage',
        'passDoors',
        'passHawk',
        'passThrush',
        'passCuckoo',
        'passBell',
        'passSteeple',
    ],
    'plan': ['belfry'],
}
loops = set(ambience).union(*landscapes.values(), {'summerRing', 'carousel', 'supper'})
# Chosen heel contacts in three continuous walks. Leave the scuff and
# the first reflection after the heel, but keep the following step out.
steps = {
    'step': ('footPaving', [0.11, 0.76, 1.43, 2.11, 2.81, 3.54]),
    'wet': ('footWet', [0.46, 0.99, 1.52, 2.07, 2.59, 3.14, 3.69]),
    'snow': ('footSnow', [0.22, 1.03, 1.42, 2.27, 3.22, 3.98]),
}


def load(folder, name, stereo=False):
    x, sr = sf.read(folder / (sources.get(name, name) + '.mp3'), always_2d=True)
    if not stereo:
        x = x.mean(axis=1)
    x = signal.resample_poly(x, rate, sr, axis=0)
    return signal.sosfilt(signal.butter(2, 36, 'highpass', fs=rate, output='sos'), x, axis=0)


def master(x, target):
    meter = pyln.Meter(rate, block_size=min(0.32, len(x) / rate * 0.8))
    loudness = meter.integrated_loudness(x)
    if not np.isfinite(loudness) or np.max(abs(x)) < 0.001:
        raise ValueError('Silent or corrupt master')
    x = x * 10 ** ((target - loudness) / 20)
    # Respond only to the peaks, leaving the quiet sections linear.
    return np.sign(x) * np.where(abs(x) < 0.55, abs(x), 0.55 + 0.26 * np.tanh((abs(x) - 0.55) / 0.26))


def loop(x, at, duration, overlap):
    start, size, wing = (round(t * rate) for t in (at, duration, overlap))
    if start < wing or start + size + wing > len(x):
        raise ValueError('Loop outside the master')
    edge = np.arange(2 * wing) * np.pi / (2 * wing - 1) / 2
    if x.ndim == 2:
        edge = edge[:, None]
    head = x[start - wing : start + wing]
    tail = x[start + size - wing : start + size + wing]
    join = tail * np.cos(edge) + head * np.sin(edge)
    return np.concatenate([join[wing:], x[start + wing : start + size - wing], join[:wing]])


def score(folder):
    for name, edit in music_loops.items():
        yield name, master(loop(load(folder, name, True), *edit), -18)
    for name, duration in stings.items():
        x = load(folder, name, True)[: round(duration * rate)]
        for channel in x.T:
            fade(channel, 0.001, 0.14)
        yield name, master(x, -20 if name == 'stingPing' else -18)


def footsteps(folder, prefix):
    source, times = steps[prefix]
    x = load(folder, source)
    for i, t in enumerate(times):
        start = round((t - (0.089 if prefix == 'snow' else 0.04)) * rate)
        cut = x[start : start + round(0.39 * rate)].copy()
        yield prefix + str(i), master(fade(cut, 0.008, 0.076), -25 if prefix == 'step' else -24)


def effects(folder, beds, hits):
    for name, level in beds.items():
        x = load(folder, name)
        if name == 'sirenCar':
            # One complete low/high pair from the middle of the pass.
            x = signal.resample_poly(loop(x, 2.64, 1.095, 0.048), 6, 5)
        elif name == 'sirenVan':
            x = loop(x, 2.99, 3.92, 0.076)
        else:
            # SFX v3 supplied a full loop. Remove only the encoder-edge transient.
            wing = 0.018
            x = loop(x, wing, len(x) / rate - 2 * wing, wing)
        yield name, master(x, level)
    for name in hits:
        x = load(folder, name)
        if name == 'charge':
            coil = master(load(folder, 'coil'), -27)
            x = master(x, -21)
            start = round(0.096 * rate)
            x[start : start + len(coil)] += coil
        start = np.flatnonzero(abs(x) > np.max(abs(x)) * 0.062)[0]
        if name not in ('thunder', 'flareLoad'):
            x = x[max(0, start - round(0.009 * rate)) :]
        # Preserve the train and fuel counter timings. A new counter
        # tick can arrive 120 ms after the preceding one.
        end = {
            'm2Joint': 0.325,
            'm2Relay': 0.195,
            'pecoTick': 0.119,
            'pecoDigit': 0.19,
            'sandBall': 0.32,
        }.get(name)
        if end:
            x = x[: round(end * rate)]
        target = {
            'thunder': -22,
            'patrolFire': -17,
            'smash': -17,
            'tune': -24,
            'beachPoint': -24,
            'lifeguard': -24,
            'pecoTick': -25,
            'pecoDigit': -25,
            'm2Valve': -23,
            'm2Relay': -24,
            'fxBird': -24,
            'air': -25,
            'lap': -23,
            'plate': -23,
        }.get(name, -20)
        key = 'gear_' + name if name in equipment else name
        yield key, master(fade(x, 0.0005, 0.047), target)


def replacements(folder, bank):
    yield from effects(folder, landscapes.get(bank, {}), local_effects.get(bank, []))
    if bank == 'field':
        yield from effects(folder, ambience, actions + equipment)
        yield from footsteps(folder, 'step')
        yield from footsteps(folder, 'wet')
    elif bank == 'plan':
        yield from footsteps(folder, 'snow')
        for name in ('march', 'pop', 'folk', 'tramHora', 'rooftops', 'colind', 'anthem'):
            x = load(folder, name)
            if name == 'rooftops':
                x = x[: round(9.08 * rate)]
            yield name, master(fade(x, 0.005, 0.32), -18)
        for name, edit in [('carousel', (0.64, 11.52, 0.12)), ('supper', (0.6, 8.5, 0.28))]:
            yield name, master(loop(load(folder, name), *edit), -20)
    elif bank == 'summer':
        yield 'summerTrain', master(fade(load(folder, 'summerTrain')[: 88 * rate], 0.004, 0.28), -17)
        x = load(folder, 'summerRing')
        # Preserve the sixteen bars used by the dance clock.
        yield 'summerRing', master(fade(x[: 30 * rate], 0.004, 0.011), -18)
    elif bank == 'mountain/pass':
        yield 'passSong', master(fade(load(folder, 'passSong'), 0.015, 0.34), -19)


def portrait(folder, captions):
    """Duck the new stereo score on the same clock as Dad's three captions."""
    x = load(folder, 'winterPortrait', True)[: round(20.4 * rate)]
    for channel in x.T:
        fade(channel, 0.017, 0.37)
    t = np.arange(len(x)) / rate
    gain = np.ones(len(x))
    for start, end in captions:
        gain = np.minimum(gain, np.interp(t, [start - 0.27, start, end, end + 0.44], [1, 0.34, 0.34, 1]))
    return master(x, -21) * gain[:, None]

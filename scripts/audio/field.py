"""Rebuild the mono field recording and instrument bank. Only needed when re-editing sound assets.

Run with uv run scripts/audio/field.py /path/to/cache (FFmpeg with libmp3lame on PATH).
The game itself just decodes the rendered MP3. All inputs are public, credited in public/audio/NOTICES.txt.
"""
# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "piper-tts==1.9.1"]
# ///

import json
import math
import subprocess
import sys
import urllib.request
import wave
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

repo = Path(__file__).resolve().parents[2]
cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
rate = 32000


def source(name, url):
    path = cache / name
    if not path.exists():
        data = urllib.request.urlopen(url, timeout=60).read()
        path.write_bytes(data)
    return path


# The six original takes stay at their old offsets. The dispatcher selects
# additional bulletins by name, so editing one never invalidates the others.
addresses = {
    'pa0': 'Constructorii independenți destabilizează națiunea. De-azi, statul construiește singur.',
    'pa1': 'Cetățeni, stingeți luminile. Sectorul șase intră în carantină.',
    'pa2': 'Atenție, tovarăși! Orice inițiativă se declară la ghișeul numărul doi.',
    'pa3': 'Circulația se suspendă în cartierul Cotroceni. Autorizațiile vechi nu mai sunt valabile.',
    'pa4': 'Dacia galbenă! Pe dreapta! Predați serverul!',
    'pa5': 'Emisia a fost întreruptă. Rămâneți în locuințe!',
}
bulletins = {
    'queue': 'Coada de la biroul doi a fost desființată. Acum e la biroul unu.',
    'water': 'În sectorul șase s-a dat apă caldă. Din păcate, erați la serviciu.',
    'train': 'La linia trei sosește trenul de Constanța. Cel de ieri.',
    'market': 'La piața din Obor comerțul e liber. Aveți nevoie doar de aprobare.',
    'protest': 'Pentru proteste în Piața Victoriei vă trebuie semnătura celor vizați.',
    'parking': 'În București s-a eliberat un loc de parcare. Anulăm anunțul.',
    'collision': 'Ați lovit un bun public. Acum e al dumneavoastră. Urmează factura.',
    'speeding': 'Ați depășit viteza legală în București. Vă rugăm să ne spuneți pe unde.',
    'petition': 'Semnalul sonor a fost înregistrat ca petiție. Răspundem în treizeci de zile.',
    'runner': 'Cetățeanul care aleargă e rugat să precizeze ce se dă și unde.',
    'municipal': 'Mașina primăriei se poate folosi și în interes de serviciu.',
    'lost': 'Proprietarul Lăstunului e rugat să ridice mașina de la obiecte pierdute.',
}


def pa(lines):
    from piper_tts import PiperVoice, SynthesisConfig
    url = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/ro/ro_RO/mihai/medium/'
    name = 'ro_RO-mihai-medium.onnx'
    source(name + '.json', url + name + '.json')
    model = PiperVoice.load(source(name, url + name))
    for key, text in lines.items():
        with wave.open(str(cache / f'{key}.wav'), 'wb') as wav:
            model.synthesize_wav(text, wav, SynthesisConfig(
                length_scale=1.04 if key in addresses else .99,
                noise_scale=.53 if key == 'pa4' else .42,
                noise_w_scale=.26 if key == 'pa4' else .29,
                sentence_silence=.15 if key in addresses else .27))


def load(path):
    samples, sr = sf.read(path, always_2d=True)
    return signal.resample_poly(samples.mean(axis=1), rate, sr)


def filt(x, hz, type='highpass'):
    return signal.sosfilt(signal.butter(2, hz, type, output='sos', fs=rate), x)


# Pad loops with their own endings/beginnings. Lossy encoder pre-echo then stays off the splice.
index = {}
audio = [np.zeros(round(rate * .15))]
audio[0][round(.05 * rate)] = .98  # timing reference for decoders with different delay compensation


def add(name, x, hp=40, loop=0, fade=.055):
    x = filt(x, hp)
    if loop:
        n = round(rate * loop)
        angle = np.linspace(0, math.pi / 2, n)
        x[:n] = x[:n] * np.sin(angle) + x[-n:] * np.cos(angle)
        x = x[:-n]
    else:
        x[:64] *= np.linspace(0, 1, 64)
        end = round(fade * rate)
        x[-end:] *= np.linspace(1, 0, end)
    x = .92 * np.tanh(x * 1.28 / np.max(abs(x)))
    pad = round(rate * .06)
    index[name] = [(sum(map(len, audio)) + pad) / rate, len(x) / rate]
    audio.append(np.pad(x, pad, 'wrap' if loop else 'constant'))


# GiocoSound's four recorded engine speeds have distinct combustion pulse rates.
# Cut a whole number of periods so their crossfades reinforce the fundamental.
def take(key, full_name, start, end, hp=40, loop=0, period=0, fade=.055, presence=1.55, body=0, lp=0,
         triple=False):
    ident = full_name.split('_')[0]
    url = f'https://cdn.freesound.org/previews/{int(ident) // 1000}/{full_name}.mp3'
    x = load(source(ident + '.mp3', url))
    if period:
        cycle = (3 if triple else 1) / period
        end = start + loop + round((end - start - loop) / cycle) * cycle
    x = x[round(rate * start):round(rate * end)]
    if period:
        x += presence * filt(x, period * 1.65)
    if body:
        x += body * filt(x, 175, 'lowpass')
    if lp:
        x = filt(x, lp, 'lowpass')
    if triple:
        # A small intake rasp with one accent every three pulses. Use the
        # recording itself so loading the engine doesn't add a pitched synth.
        phase = np.arange(len(x)) * (2 * math.pi * period / rate)
        intake = filt(x, [235, 810], 'bandpass')
        intake *= 1 + .26 * np.sin(phase / 3) + .42 * np.sin(phase)
        x += .58 * np.std(x) / np.std(intake) * intake
    add(key, x, hp, loop, fade)


take('idle', '401552_5820033-hq', .18, 2.85, 26, .24, 27.91)
take('low', '401556_5820033-hq', .12, 1.90, 34, .27, 49.28)
take('mid', '401555_5820033-hq', .22, 2.61, 43, .29, 67.04)
take('high', '401551_5820033-hq', .2, 1.87, 67, .27, 84.96)
take('start', '401558_5820033-hq', .05, 1.64, 33, fade=.45)
take('stop', '401557_5820033-hq', .58, 1.89, 36)
take('horn', '871628_14978258-hq', .30, .71)
take('bell', '497561_10809263-lq', .30, 2.04)
take('unlatch', '558146_9250976-lq', 2.21, 2.79)
take('slam', '558146_9250976-lq', 3.75, 4.25)
take('door', '724095_2593765-lq', .0, .66)
take('skid', '71738_995351-lq', 6.09, 7.24, 150, .19)
take('scrape', '697758_13085623-lq', .27, .79, 125, .09)
take('clang', '697758_13085623-lq', .78, 2.02, 75)
take('bump', '151624_71257-hq', 0, .53)
take('crumple', '420356_7614679-hq', 0, 1.06, 30)
take('smash', '592388_11537497-hq', 0, 2.14, 33)
take('glass', '877216_18388875-hq', 10.15, 11.39, 100)
take('shards', '778603_8927049-lq', .29, .67, 170)
take('punch', '348243_4067257-lq', 0, .29)
for i, t in enumerate([.665, 1.61, 2.59, 3.54, 7.51, 9.515]):
    take(f'step{i}', '546827_2247456-hq', t, t + .42, 75)
for i, t in enumerate([.99, 2.09, 4.21, 7.7, 8.61, 9.48, 10.86]):
    take(f'wet{i}', '548384_9250976-hq', t, t + .42, 57)
take('thunder', '717907_97550-hq', .54, 8.67, 29, fade=1.4)
take('rain', '522129_2282212-lq', 13.68, 24.36, 118, 1.29)
take('wind', '518459_1654547-lq', 9.4, 25.8, 67, 2.16)
take('fire', '363092_6612464-lq', 7.8, 17.45, 98, 1.27)

def loudspeaker(key):
    x = load(cache / f'{key}.wav')
    # A saturated horn speaker and two discrete reflections off apartment blocks.
    x = np.tanh(filt(filt(x, 162), 6500, 'lowpass') * 2.95)
    x += .24 * filt(x, [1210, 1670], 'bandpass')
    x = np.pad(x, (0, round(rate * .38)))
    x += .13 * np.roll(x, round(rate * .091)) + .06 * np.roll(x, round(rate * .167))
    add(key, x, 167)


missing = {key: text for key, text in (addresses | bulletins).items() if not (cache / f'{key}.wav').exists()}
if missing:
    pa(missing)
for key in addresses:
    loudspeaker(key)

instruments = json.loads((Path(__file__).parent / 'instruments.json').read_text())
for name, seconds, hp in [
    ('cello', 5.4, 89), ('bass', 5.3, 54), ('spic', .97, 82), ('fiddle', .53, 185),
    ('violin', 3.1, 170), ('pizz', 2.33, 54), ('piano', 2.85, 170), ('clarinet', 1.1, 210),
    ('harp', 2.38, 135), ('darbuka', .77, 80), ('darbuka2', .43, 110), ('snare', .54, 105),
    ('hat', .35, 950), ('kick', 1.7, 33), ('frame', .83, 54), ('brake', 3.31, 162),
    ('bang', .62, 85),
]:
    x = load(source(name + '.wav', instruments[name]))
    start = max(0, np.flatnonzero(abs(x) > np.max(abs(x)) * .02)[0] - 160)
    add(name, x[start:start + round(rate * seconds)], hp, fade=min(seconds * .3, .46))
    if name == 'brake':
        add('rail', x[round(rate * 3.2):round(rate * 4.85)], hp, loop=.21)

# Keep the original cuts fixed. The compact recordings have very strong
# cabin resonances below 60 Hz. Bring out the valve train for small speakers.
take('tripleIdle', '170744_2367065-hq', 10.96, 13.1, 141, .25, 25.55, presence=5.1)
take('triplePull', '584878_8667144-hq', 32.07, 33.88, 89, .21, 56.84, presence=2.4, lp=3480, triple=True)
take('tripleStart', '170744_2367065-hq', 5.76, 7.59, 78, fade=.38)
take('dieselIdle', '435656_2347916-hq', 10.92, 12.98, 25, .26, 29.60, presence=.18, body=2.9)
take('dieselPull', '680686_14164674-hq', 32.21, 34.18, 30, .27, 24.96, presence=.33, body=3.1)
take('dieselStart', '435656_2347916-hq', 1.12, 3.06, 39, fade=.38, body=1.9)
take('airBrake', '801435_17244242-hq', .97, 2.295, 182, fade=.22)
take('airHorn', '174819_2994289-hq', 3.13, 3.78, 83, fade=.12)

for key in bulletins:
    loudspeaker(key)


def twin(key, hz, two_stroke=False):
    """Lay an uneven pair of exhaust pulses over a filtered recording of intake noise."""
    rng = np.random.default_rng(hz)
    overlap = .21
    cycles = 2 * round(.83 * hz)
    t = np.arange(round(rate * (cycles / hz + overlap))) / rate
    # A slow idle hunts much more than an engine running against a load.
    idle = hz <= 30
    phase = hz * t + (.043 if idle else .013) * np.sin(t * 19) + .008 * np.sin(t * 44)
    n = np.floor(phase).astype(int)
    p = phase - n
    s = p / hz
    accent = 1 - (.11 if two_stroke else .23) * (n % 2)
    accent *= rng.uniform(.72 if idle else .9, 1, n.max() + 1)[n]
    if idle and two_stroke:
        accent[(n % 13 == 4) | (n % 17 == 9)] *= .24
    envelope = accent * (1 - np.exp(-3600 * s)) * (1 - p ** 3)
    # A quicker pressure drop and higher exhaust resonance give the Trabant
    # its short metallic bark. The four-stroke has a second, softer valve tick.
    thump = np.sin(2 * np.pi * ((135 if two_stroke else 85) * s + .32 * (1 - np.exp(-660 * s))))
    ring = np.sin(2 * np.pi * (490 if two_stroke else 330) * s)
    rasp = filt(rng.normal(size=len(t)), [510, 3250 if two_stroke else 2200], 'bandpass')
    exhaust = envelope * (thump * np.exp(-93 * s) + (.5 * ring + rasp) * np.exp(-264 * s))
    if not two_stroke:
        exhaust += .24 * np.roll(exhaust, round(rate * .0049))
    intake = load(cache / ('584878.mp3' if two_stroke else '170744.mp3'))
    start = round(rate * (32 if two_stroke else 11))
    intake = filt(intake[start:start + len(t)], [175, 2950], 'bandpass')
    intake *= .6 + .4 * np.cos(2 * np.pi * (p - .12))
    body = exhaust / np.std(exhaust) + (.66 if two_stroke else .84) * intake / np.std(intake)
    add(key, np.tanh(body * .53), 52, loop=overlap)


for name, hz in [('lastunIdle', 17), ('lastunPull', 36), ('lastunRun', 64),
                 ('trabantIdle', 30), ('trabantPull', 59), ('trabantRun', 96)]:
    twin(name, hz, name.startswith('trabant'))

# Same microphone sources as the original fleet. A smooth midrange ignition
# note, a long low resonance and an open diesel clatter, respectively.
take('loganIntake', '401555_5820033-hq', .39, 2.45, 70, .29, 67.04, presence=2.3, lp=1710)
take('volgaLow', '401556_5820033-hq', .3, 1.99, 34, .27, 49.28, presence=.62, body=1.84, lp=2600)
take('aroPull', '680686_14164674-hq', 34.21, 36.35, 44, .23, 24.96, presence=1.78, body=.7)

out = repo / 'src' / 'audio'
(out / 'bulletins.json').write_text(json.dumps(bulletins, ensure_ascii=False, indent=2) + '\n')
(out / 'field.json').write_text(json.dumps(index, indent=2) + '\n')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1',
                '-i', '-', '-codec:a', 'libmp3lame', '-b:a', '112k', str(out / 'field.mp3')],
               input=np.concatenate(audio).astype('<f4').tobytes(), check=True)

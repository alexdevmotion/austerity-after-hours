"""Instrument sources for the soundtrack master, all CC0."""

import json
from functools import lru_cache
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal

rate = 24000
root = Path(__file__).resolve().parents[2]
rng = np.random.default_rng(1989)
intro = json.loads((root / 'scripts/audio/instruments.json').read_text())

# Keys are rendered instruments. Source octaves follow the library's
# nomenclature, with C3 = middle C except for the solo violin sustains and FM piano.
instruments = {
    'trumpet': ('Brass/Trumpet/susvib/Sum_SHTrumpet_susvib_{}_v2_rr1', 'C3 G3 A#3 D4 F4 A4 C5'),
    'brass': ('Brass/Trumpet/stac/Sum_SHTrumpet_stac_{}_v3_rr1', 'C3 G3 A#3 D4 F4 A4 C5'),
    'muted': ('Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_{}_v3_rr1', 'A#2 C3 G#3 D4 F4'),
    'horn': ('Brass/F Horn/sus/MOHorn_sus_{}_v2_1', 'A#1 D2 F2 A2 C3'),
    'trombone': ('Brass/Tenor Trombone/stac/tenortbn_stac_{}_v3_rr1', 'A#1 F2 A#2 D3 F3'),
    'tuba': ('Brass/Tuba/stac/Tuba3_stac_{}_v2_rr1_Sum', 'A#0 D#1 F1 A#1 D2 F2'),
    'strings': ('Strings/Violin Section/susVib/VlnEns_susVib_{}_v2', 'G2 B2 D3 F#3 A3 C4 E4 G4 B4'),
    'violin': ('Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_{}_f', 'G3 C4 E4 G4 A4 C5 E5 G5 A5'),
    'bow': ('Strings/Solo Violin/spic/LLVln_spic_{}_v2_rr1', 'G2 C3 E3 G3 A3 C4 E4 G4 A4'),
    'viola': ('Strings/Viola Section/spic/Violas_spic_{}_v2_rr1', 'C2 E2 B2 D3 F3 C4'),
    'clarinet': ('Woodwinds/Clarinet/susLong/DCClar_susLong_{}_v2_rr1_sum', 'A#2 D3 F3 A#3 D4 F4 A#4'),
    'tongue': ('Woodwinds/Clarinet/stac/DCClar_stac_{}_v2_rr1_sum', 'A#2 D3 F3 A#3 D4 F4 A#4'),
    'flute': ('Woodwinds/Flute/susvib/LDFlute_susvib_{}_v1_1', 'E4 A4 C5 E5'),
    'bass': ('Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_{}_v3_rr1', 'G0 A#0 C1 E1'),
    'marchA': ('VSCO 1 Percussion/drums/snare/drum3_marching/snare3_f_1', ''),
    'marchB': ('VSCO 1 Percussion/drums/snare/drum3_marching/snare3_f_2', ''),
    'rattle': ('VSCO 1 Percussion/drums/snare/drum3_marching/snare3_p_2', ''),
    'crash': ('VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_ff_loose', ''),
}
extras = {
    'sax': (
        'Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato/BrettTenor_NV_Main_{}_vl2_rr1',
        'G#2 C3 E3 G#3 C4 E4 G#4',
    ),
    'saxv': ('Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_{}_var1', 'D3 D4'),
    'bellows': (
        'Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_{}',
        'C3 E3 C4 E4 G4',
    ),
    'electric': ('Electrophones/TX81Z/FM Piano/FMPiano_{}_vl2', 'C2 E2 G#2 C3 E3 G#3 C4 E4 G#4'),
    'metals': ('Idiophones/Struck Idiophones/Anvil/Anvil_Hit1_v2_rr1_Mid', ''),
    'glock': ('Idiophones/Struck Idiophones/Glockenspiel/glock_medium_{}_01', 'G4 C5 G5'),
    'sleigh': ('Idiophones/Struck Idiophones/Sleigh Bells/Sleighbells_Hit_rr1_Mid', ''),
    'shaker1': ('Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerHighFaster_Down_rr1', ''),
    'shaker2': ('Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerHighFaster_Up_rr1', ''),
    'tamb': ('Idiophones/Struck Idiophones/Tambourine 1/Tamb1_Hit_v2_rr1_Mid', ''),
    'tom': ('Membranophones/Struck Membranophones/Tom 1/Stick/TomH_HitS_v3_rr1_Mid', ''),
}


def source(cache, name, url):
    path = cache / name
    if not path.exists():
        path.write_bytes(urlopen(url, timeout=60).read())
    return path


def sources():
    for repo, ref, lines in (
        ('VSCO-2-CE', '440300901dfe9275fd84e0b7763af1f8443ae62e', instruments),
        ('VCSL', 'c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e', extras),
    ):
        for name, (pattern, notes) in lines.items():
            for n in notes.split() or ['']:
                filename = 'take-' + name + '-' + n + '.wav'
                url = (
                    'https://raw.githubusercontent.com/sgossner/'
                    + repo
                    + '/'
                    + ref
                    + '/'
                    + quote(pattern.format(n) + '.wav')
                )
                pitch = 60
                if n:
                    pitch = 24 + int(n[-1]) * 12 + 'C D EF G A B'.index(n[0]) + int('#' in n)
                    if name in ('violin', 'electric'):
                        pitch -= 12
                yield name, pitch, filename, url
    for name in ('kick', 'snare', 'hat', 'frame', 'darbuka', 'darbuka2', 'bang', 'piano', 'harp'):
        yield name, {'piano': 77, 'harp': 55}.get(name, 60), name + '.wav', intro[name]


def time(seconds):
    return np.arange(round(seconds * rate)) / rate


def empty(seconds):
    return np.zeros(round(seconds * rate))


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def filter_audio(x, cutoff, mode='lowpass', order=2):
    return signal.sosfilt(signal.butter(order, cutoff, mode, fs=rate, output='sos'), x)


def fade(x, attack=0.006, release=0.033):
    a = min(round(attack * rate), len(x))
    b = min(round(release * rate), len(x))
    if a:
        x[:a] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a))
    if b:
        x[-b:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, b))
    return x


def put(track, at, samples, gain=1):
    i = round(at * rate)
    if i < 0:
        samples = samples[-i:]
        i = 0
    n = min(len(samples), len(track) - i)
    if n > 0:
        track[i : i + n] += samples[:n] * gain


def room(x, rt=0.86, wet=0.2):
    t = time(rt)
    # The first three returns stay discrete even in mono.
    tail = filter_audio(rng.normal(size=len(t)), 4750) * np.exp(-6.9 * t / rt)
    tail[t < 0.026] = 0
    tail /= np.linalg.norm(tail)
    for sec, level in ((0.019, 0.56), (0.043, -0.35), (0.076, 0.31)):
        tail[round(rate * sec)] += level
    return x + wet * signal.fftconvolve(x, tail)[: len(x)]


def level(x, target=-18):
    meter = pyln.Meter(rate, block_size=min(0.32, 0.8 * len(x) / rate))
    gain = 10 ** ((target - meter.integrated_loudness(x)) / 20)
    return x * min(gain, 0.85 / max(abs(x).max(), 0.0001))


def master(x, warmth=0.13, hiss=0.001):
    x = filter_audio(filter_audio(x, 47, 'highpass'), 8650, order=4)
    t = np.arange(len(x)) / rate
    # Subtle transport drift and a soft tape knee, without periodic pitch resets.
    drift = np.sin(2 * np.pi * 0.53 * t) + 0.17 * np.sin(2 * np.pi * 3.13 * t)
    x = np.interp(t + drift * 0.00037, t, x)
    envelope = np.sqrt(np.maximum(0, signal.sosfilt(signal.butter(1, 2.4, fs=rate, output='sos'), x * x)))
    ref = np.quantile(envelope, 0.74)
    x = x / np.maximum(envelope, 0.76 * ref) ** 0.33
    x = np.tanh(x * (warmth / np.sqrt(np.mean(x * x))))
    x += rng.normal(0, hiss, len(x))
    return fade(level(x, -17.5), 0.009, 0.19)


def trim(wave, threshold, pre=0.006):
    active = np.where(np.abs(wave) > np.max(np.abs(wave)) * threshold)[0]
    return wave[max(0, active[0] - round(pre * rate)) :]


def read(path):
    x, sr = sf.read(path, always_2d=True)
    return signal.resample_poly(x.mean(axis=1), rate, sr)


def equalize(x):
    # Balance the loudest 60 ms of each take. Leave the attack and decay intact.
    n = int(rate * 0.06)
    frames = x[: len(x) // n * n].reshape(-1, n)
    peak = np.sqrt(np.mean(frames**2, axis=1)).max()
    return x * (0.15 / peak)


@lru_cache(maxsize=60)
def model(name, note):
    # Choir formants are four broad resonances driven by independent glottal
    # pulses. The hammered string course has three slightly mistuned wires.
    t = time(3.2 if name == 'choir' else 1.65)
    a = 2 * np.pi * hz(note)
    y = np.zeros_like(t)
    if name == 'choir':
        for k in range(5):
            phase = a * (1 + rng.normal(0, 0.0031)) * t + 0.18 * np.sin((30 + k) * t + k)
            y += signal.sawtooth(phase + k, 0.71)
        x = np.zeros_like(y)
        for f, q, weight in [(655, 7, 0.82), (1040, 9, 0.74), (2410, 11, 0.33), (3185, 13, 0.11)]:
            x += weight * signal.lfilter(*signal.iirpeak(f, q, fs=rate), y)
        return equalize(fade(x + 0.055 * y, 0.084, 0.15))
    if name == 'wire':
        for ratio in (0.9978, 1, 1.0036):
            for i in range(1, 10):
                partial = a * ratio * i * (1 + 0.00029 * i**2)
                if partial > np.pi * rate * 0.86:
                    break
                y += (-1) ** i * np.cos(t * partial) * np.exp(-t * (3.74 + 0.84 * i)) / i**0.78
        y += rng.normal(size=len(t)) * np.exp(-82 * t) * 0.33
    elif name == 'synth':
        freq = a * t + np.sin(t * 35) * 0.13
        y = (
            0.31 * signal.sawtooth(freq * 0.995, 0.33)
            + 0.51 * signal.sawtooth(freq * 1.004, 0.28)
            + 0.24 * np.sin(freq * 2)
            + 0.28 * np.sin(freq)
        )
        y = filter_audio(y, 3200)
    else:
        phase = a * t + 0.36 * (1 - np.exp(-53 * t))
        y = (
            np.sin(phase)
            + 0.63 * np.sin(2 * phase)
            + 0.43 * np.sin(3 * phase) * np.exp(-7 * t)
            + 0.14 * np.sin(5 * phase) * np.exp(-28 * t)
        ) * np.exp(-2.2 * t)
    return equalize(fade(y, 0.0015, 0.15))


class Studio:
    def __init__(self, cache):
        self.cache = cache
        self.takes = {}
        self.samples = {}
        for name, pitch, file, url in sources():
            self.takes.setdefault(name, {})[pitch] = (file, url)

    def take(self, name, root):
        file, url = self.takes[name][root]
        if file not in self.samples:
            x = read(source(self.cache, file, url))
            self.samples[file] = equalize(trim(x[: 4 * rate], 0.044, 0.014))
        return self.samples[file]

    def render(self, name, pitch, duration, glide=0, release=0.048):
        synth = name in ('wire', 'synth', 'choir', 'finger')
        root = round(pitch) if synth else min(self.takes[name], key=lambda k: abs(k - pitch))
        x = model(name, root) if synth else self.take(name, root)
        ratio = 2 ** ((pitch - root) / 12)
        length = min(len(x) / ratio, round(rate * (duration + release)))
        samples = np.arange(length) * ratio
        if glide:
            # Portamento starts below the note and lands before its main accent.
            samples -= (glide * 0.057 * rate * 0.046) * (1 - np.exp(-samples / (rate * 0.046)))
        i = samples.astype(np.int32).clip(0, len(x) - 2)
        y = x[i] + (x[i + 1] - x[i]) * (samples - i).clip(0, 1)
        return fade(y, 0.002, release)

    def note(self, out, voice, at, midi, duration, strength, glide=0, release=0.048):
        pitch = midi + rng.normal(0, 0.024)
        wav = self.render(voice, pitch, duration, glide, release)
        put(out, at + rng.normal(0, 0.0057), wav, strength * rng.uniform(0.94, 1.06))

    def drum(self, out, name, at, strength, offset=0, length=1.5):
        self.note(out, name, at, 60 + offset + rng.normal(0, 0.26), length, strength)

    def speech(self, key, text, speed=1, sung=False):
        import hashlib
        import wave

        filename = f'{key}-{hashlib.sha256((text + str(speed)).encode()).hexdigest()[:10]}.wav'
        path = self.cache / filename
        if not path.exists():
            from piper_tts import PiperVoice, SynthesisConfig

            if not hasattr(self, 'voice'):
                url = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/ro/ro_RO/mihai/medium/'
                name = 'ro_RO-mihai-medium.onnx'
                source(self.cache, name + '.json', url + name + '.json')
                self.voice = PiperVoice.load(source(self.cache, name, url + name))
            with wave.open(str(path), 'wb') as wav:
                self.voice.synthesize_wav(
                    text,
                    wav,
                    SynthesisConfig(
                        length_scale=speed,
                        noise_scale=0.45,
                        noise_w_scale=0 if sung else 0.29,
                        sentence_silence=0.15,
                    ),
                )
        y = read(path)
        y = trim(trim(y, 0.012, 0.038)[::-1], 0.016, 0.106)[::-1]
        return fade(filter_audio(y, 95, 'highpass'), 0.01, 0.07)

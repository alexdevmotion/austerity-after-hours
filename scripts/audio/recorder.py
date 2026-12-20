# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "pyloudnorm"]
# ///
"""Pack approved Ce Ne Enervează extracts from the original game's audio/vo directory."""

import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal

rate = 24000
sources = {
    'i0': 'ce-ne-enerveaza-intro-clips',
    'i55': 'ce-ne-enerveaza-55-intro-clips',
    'm55': 'ce-ne-enerveaza-55-matze-clips',
    'm61': 'ce-ne-enerveaza-61-matze-clips',
    **{f'e{n}': f'ce-ne-enerveaza-new/episode-{n}' for n in (50, 52, 54, 57)},
}

# Cue, source, in/out seconds (None = end of file), Romanian caption.
# The same list defines the running order on the dashboard. Interleave
# the signature montage, the studio monologue and the closing compilations.
cuts = [
    (
        'cneIdent',
        'i55-00',
        60.097,
        64.622,
        'Salut, eu sunt Mihai Radu. N-am eroi, nu vreau să fiu salvat, iar voi vă uitați la Ce Ne Enervează.',
    ),
    ('cneOrder', 'i0-09', 0, 2.82, 'Ce este cu această debandadă?'),
    ('cneWires', 'e52-03', 0, 3.24, 'Toată România de azi e legată cu sârme, bate, troncăne.'),
    ('cneNorth', 'm61-00', 76.255, 78.55, 'Noi nu putem fi nordici.'),
    ('cneYear', 'i0-07', 0, 3.051, 'Nici anul viitor nu va fi simplu pentru România.'),
    ('cneDacia', 'm61-00', 147.903, 152.68, 'Apropo, Danemarca se numea Dacia. Aha! Logic.'),
    ('cneMoney', 'e54-04', 0.043, 1.58, 'Banii. Vreți banii?'),
    (
        'cneOfficials',
        'm55-00',
        119.797,
        124.715,
        'Și cine sunt tiriplicii ăștia? Deci sunt niște marionete masonice, asta sunt.',
    ),
    ('cneExact', 'i55-00', 70.018, 71.378, 'Exact!'),
    ('cneQueue', 'e50-02', 11.18, 13.31, 'Doriți ceva? Nu, doar mă uit.'),
    ('cneBananas', 'e57-90', 67.712, 72.05, 'Dumneavoastră, vă plac bananele? Vă plac blugii?'),
    ('cneWhistle', 'm61-00', 35.748, 38.472, 'Trebuie să fim atenți! Pericol!'),
    ('cneCrawl', 'e52-02', 0, 3.39, 'Nu ne lansăm niciunde. Pare că ne vom târî și atât.'),
    (
        'cneStability',
        'm55-00',
        69.674,
        76.09,
        'România are nevoie de stabilitate și de rezultate, la greu, nu de circ.',
    ),
    ('cneRefusal', 'i55-00', 101.175, 102.38, 'Nu vreau!'),
    ('cneMorning', 'i55-00', 0.181, 4.54, 'Salutare, patrioți ai poporului român! V-ați trezit?'),
    (
        'cneCourt',
        'e54-06',
        6.79,
        11.22,
        'A, faceți contestație! Vedeți că e hârtie la baie. Luați de acolo să scrieți. Citeț, da?',
    ),
    ('cneRoad', 'm61-21', 0, 0.87, 'Circulați, vă rog!'),
    ('cneDark', 'i55-22', 0, 2.28, 'Aici nu se mai poate trăi, este clar.'),
    ('cneBrave', 'e57-04', 10.77, 13.54, 'Pe bune? Nu știe cu cine s-a pus.'),
    ('cneSuccess', 'e50-10', 0, 1.057, 'Despre asta este vorba!'),
    ('cneSociety', 'm55-00', 196.623, 198.81, 'Societatea s-a schimbat.'),
    ('cneHorses', 'i55-00', 34.479, 35.757, 'Ați venit cu caii?'),
    ('cneNoLaunch', 'e52-04', 5.758, 8.48, 'Noi tot cu căruța, cu boi, tragem barca pe uscat.'),
    ('cneGovernment', 'i55-00', 31.519, 34.454, 'A, și urmează sigur o altă guvernare de rahat.'),
    ('cneDazed', 'm55-00', 198.81, 200.589, 'Bă, deci eu rămân tâmpit.'),
    ('cneBeach', 'm61-01', 0, None, 'A venit vacanța!'),
    ('cneFuel', 'e52-10', 0, 2.8, 'Dar mie de benzinari mi s-a rupt sufletul.'),
    ('cneInspect', 'i55-00', 99.96, 101.165, 'Vă place cum arată?'),
    ('cneReprise', 'e54-13', 2.824, 4.943, 'Băi, ești nebun? Fix asta făceam și eu!'),
    ('cneArmy', 'i55-00', 96.283, 98.126, '…armata, domnule Georgescu?'),
    ('cneDisaster', 'm61-00', 12.834, 16.804, 'Să nu uităm cine suntem. Suntem niște catastrofe, bă!'),
    ('cneApology', 'i55-00', 10.094, 11.741, 'Îmi cer scuze la domnii polițiști.'),
    (
        'cneCredit',
        'e54-07',
        0,
        7.63,
        'Nu mai faci față cu plățile? Noi avem soluția! Apelați cu încredere la noi! S.C. Veșnicia S.R.L.',
    ),
    ('cneQuestion', 'm55-00', 3.31, 6.442, 'Urmează întrebarea roșie. Cine suntem noi?'),
    ('cneYes', 'i55-00', 30.111, 31.514, 'Ați înțeles ideea. Da!'),
    (
        'cneExplosions',
        'm55-00',
        181.914,
        187.079,
        'Mai multe explozii în această dimineață… au putut, putut fi văzute.',
    ),
    ('cneTruth', 'e50-11', 1.62, 5.67, 'Știți care e adevărul? Cea mai bună minciune e adevărul, domnilor!'),
    ('cneBlessing', 'i55-00', 74.99, 78.718, 'Aduce roadă! Doamne-ajută, Doamne-ajută!'),
    ('cneAddress', 'i55-00', 64.59, 66.609, 'Stimați tovarăși, prieteni, cetățeni!'),
    (
        'cneKeepGoing',
        'i55-00',
        55.823,
        60.125,
        'Important este să treci peste aceste lucruri și să mergi înainte, gândindu-te la interesul mare.',
    ),
    ('cneReview', 'e54-05', 12.82, 15.26, 'Nu vă pot da mai multe detalii.'),
    ('cneLost', 'm55-00', 6.42, 8.885, 'Păi unde suntem, bă? Unde suntem?'),
    ('cneTrouble', 'e57-03', 4.77, 7.29, 'S-a deschis dosar penal, din ce înțeleg.'),
    ('cneHeart', 'm61-00', 62.855, 65.639, 'Gata! Pauză, că-mi bate inima ca toba mare!'),
    ('cneCow', 'i0-05', 0, 2.88, 'Avem o vacă. Dumnezeu să ne ajute!'),
    ('cneRage', 'i55-00', 68.061, 70.007, 'Mă, nenorociților, mă! Mă, javrelor!'),
    ('cneMinister', 'e52-07', 0.274, 2.31, 'Bă, da’ prost mai eram când eram ministru!'),
    ('cneFormula', 'm55-13', 7.78, 10.96, 'Formula este una simplă.'),
    ('cneRise', 'i55-01', 5.18, 9.69, 'Nu v-ați trezit? Păi treziți-vă odată! Ce faceți?'),
    ('cneGeorgescu', 'i0-11', 1.008, None, 'Oil is very dangerous.'),
    ('cnePride', 'e52-01', 0, 1.44, 'Asta e ce poate România.'),
    (
        'cneHoliday',
        'm55-17',
        1.43,
        6.724,
        'Că în perioada de sărbători, românii consumă între șapte și nouă milioane de cozonaci.',
    ),
    ('cneGuilty', 'e50-05', 7.98, 10.415, 'Păi, tu ești prost? Cred că da.'),
    ('cneDenim', 'e57-10', 0, 1.89, 'Nouă ne plac blugii și bananele!'),
    ('cneGrill', 'm55-00', 17.035, 21.945, 'După ce trece fumul de la grătare, unde vrem să ajungem?'),
    ('cneEuro', 'i55-00', 81.596, 84.208, 'Vedeți, mă, că vrea să-mi extragă euro din buzunar!'),
    ('cneCourage', 'e50-04', 0.968, 2.36, 'Bă, mă fac de râs, mă vede lumea!'),
]


def excerpt(folder, source, start, end):
    group, number = source.split('-')
    (path,) = (folder / sources[group]).glob(f'{number}-*.mp3')
    pcm, sr = sf.read(path, always_2d=True)
    if not 0 <= start < (end or len(pcm) / sr) <= len(pcm) / sr + 0.001:
        raise ValueError(f'Bad edit for {path.name}')
    mono = pcm[round(start * sr) : round(end * sr) if end else None].mean(axis=1)
    x = signal.resample_poly(mono, rate, sr)
    x = signal.sosfilt(signal.butter(2, 78, 'highpass', fs=rate, output='sos'), x)
    # Keep breaths, applause and any music already under the speaker. Only
    # taper the cut itself. A noise gate clips consonants on the older titles.
    x[:144] *= np.linspace(0, 1, 144)
    n = round(rate * (0.024 if end is None else 0.046))
    x[-n:] *= np.linspace(1, 0, n)
    meter = pyln.Meter(rate, block_size=min(0.32, len(x) / rate * 0.8))
    x *= 10 ** ((-16.5 - meter.integrated_loudness(x)) / 20)
    if not np.all(np.isfinite(x)):
        raise ValueError(f'Silent or corrupt extract {source}')
    return np.pad(0.84 * np.tanh(x / 0.84), (round(0.045 * rate), round(0.23 * rate)))


def pack(folder, dest):
    lead = np.zeros(round(0.21 * rate))
    lead[round(0.05 * rate)] = 0.91
    gap = np.zeros(round(0.12 * rate))
    parts, samples = [lead], len(lead)
    regions, lines = {}, {}
    for key, source, start, end, text in cuts:
        if key in lines:
            raise ValueError(f'Duplicate {key}')
        take = excerpt(folder, source, start, end)
        regions[key] = [samples / rate, len(take) / rate]
        lines[key] = text
        parts.extend([take, gap])
        samples += len(take) + len(gap)

    dest.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            'ffmpeg',
            '-v',
            'error',
            '-y',
            '-f',
            'f32le',
            '-ar',
            str(rate),
            '-ac',
            '1',
            '-i',
            '-',
            '-b:a',
            '96k',
            str(dest / 'recorder.mp3'),
        ],
        input=np.concatenate(parts).astype('<f4').tobytes(),
        check=True,
    )
    for name, items in [('recorder', regions), ('recorder-lines', lines)]:
        rows = [f'  "{key}": {json.dumps(value, ensure_ascii=False)}' for key, value in items.items()]
        (dest / f'{name}.json').write_text('{\n' + ',\n'.join(rows) + '\n}\n')
    print(f'{len(lines)} clips, {samples / rate:.2f} seconds')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[2] / 'src/audio')
    args = parser.parse_args()
    pack(args.folder, args.output)

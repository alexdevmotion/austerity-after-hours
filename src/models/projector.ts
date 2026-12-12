import * as T from 'three'
import { tagProp } from '../city/batch.ts'
import { Coach, tube, tau, type Surface } from './vehicles/fabrication.ts'
import { weathering } from './vehicles/enamel.ts'
import type { P } from './forms.ts'

const rubber = 0x15181c,
  ink = 0x0b0e11,
  slate = 0x374447,
  edge = 0x72817e
const zinc = 0xa9aea4,
  brass = 0xc49956,
  ivory = 0xe7dcb6
const blue = 0x1d5795,
  gold = 0xf3b332,
  red = 0xca3023,
  orange = 0xe45423
const pilot = 3,
  live = 4,
  optic = 5
const wheel = 0.065,
  pitch = 0.555
const fanX = 0.243,
  fanY = 1.405

// The test card and every printed surface share a single 1024 × 512 sheet.
const cards = {
  test: [0, 0, 384, 288],
  gas: [0, 288, 384, 96],
  club: [0, 384, 384, 64],
  serial: [0, 448, 384, 64],
  cue: [384, 0, 384, 174],
  tape: [384, 174, 384, 62],
  master: [384, 236, 238, 60],
  spare: [384, 296, 238, 60],
  subtitled: [622, 236, 146, 60],
  transfer: [622, 296, 146, 60],
  ministry: [384, 356, 384, 92],
  hint: [384, 448, 384, 64],
  danger: [768, 0, 256, 144],
  counter: [768, 144, 256, 76],
  meter: [768, 220, 256, 128],
  tv: [768, 348, 256, 46],
  play: [768, 394, 256, 64],
  seal: [768, 458, 256, 54],
} as const
type Card = keyof typeof cards

// Felt-tip script stays the same on machines without a handwriting font.
function cue(g: CanvasRenderingContext2D) {
  const letters: Record<string, [number, string]> = {
    I: [23, 'M0 4 Q10 1 24 2 M15 3 Q9 26 9 37 M1 39 L21 36'],
    l: [14, 'M0 28 Q19 2 11 0 Q4 0 3 28 Q3 44 14 33'],
    i: [11, 'M4 19 Q0 44 11 33 M6 9 l1 -2'],
    e: [22, 'M1 30 Q20 25 15 19 Q12 15 5 23 C-3 36 7 44 22 31'],
    ',': [9, 'M5 36 Q5 43 0 48'],
    ' ': [14, ''],
    n: [25, 'M4 18 L2 38 C12 9 20 15 17 26 Q13 43 24 33'],
    u: [24, 'M4 17 C-3 48 10 41 18 17 Q12 45 24 32'],
    o: [23, 'M14 18 C0 16 -4 39 7 38 Q17 38 17 19 Q18 25 23 25'],
    p: [23, 'M4 16 L1 50 M4 27 C25 1 23 38 8 38 L22 35'],
    r: [20, 'M4 18 L2 38 Q10 11 18 20'],
    d: [23, 'M15 20 C3 11 -5 43 5 38 Q17 32 19 1 Q8 45 23 33'],
    ă: [23, 'M14 19 C4 13 -4 38 5 38 Q12 37 17 18 Q12 45 23 32 M6 6 Q12 16 19 5'],
    g: [24, 'M14 18 C4 13 -5 41 6 38 Q16 34 17 17 C16 60 -6 57 1 49 Q3 46 23 33'],
    c: [20, 'M15 22 C9 3 -14 57 20 32'],
    '!': [12, 'M7 3 L4 29 M2 38 l1 -1'],
  }
  g.strokeStyle = '#202e61'
  g.lineJoin = g.lineCap = 'round'
  g.lineWidth = 2.9
  for (const [i, s] of ['Ilie, nu opri', 'după generic!'].entries()) {
    g.save()
    g.translate(36, 30 + 61 * i)
    const width = Array.from(s).reduce((sum, ch) => sum + letters[ch][0], 0)
    g.transform(315 / width, -0.033, -0.18, 1, 0, 0)
    for (const [j, ch] of Array.from(s).entries()) {
      const [advance, path] = letters[ch]
      g.save()
      g.rotate(0.056 * Math.sin(1.7 * j + i))
      g.stroke(new Path2D(path))
      g.restore()
      g.translate(advance, 0.64 * Math.sin(3 * j + 1))
    }
    g.restore()
  }
}

function artwork() {
  if (typeof document === 'undefined') return new T.Texture()
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const g = canvas.getContext('2d')!
  const cream = '#f7e9bc',
    black = '#13181d',
    rust = '#a12716'
  const box = (c: string, x: number, y: number, w: number, h: number) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const text = (s: string, c: string, x: number, y: number, px: number, w: number, font = '900') => {
    g.fillStyle = c
    g.font = font + ' ' + px + 'px "Barlow Condensed",Arial,sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(s, x, y, w)
  }
  let seed = 198912
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function card(k: Card, c: string, paint: (w: number, h: number) => void) {
    const [x, y, w, h] = cards[k]
    g.save()
    g.translate(x, y)
    g.beginPath()
    g.rect(0, 0, w, h)
    g.clip()
    box(c, 0, 0, w, h)
    paint(w, h)
    if (k !== 'test') {
      for (let i = 0; i < 550; i++)
        box(rand() < 0.4 ? '#fff9e040' : '#27140933', rand() * w, rand() * h, rand() * 4, rand() * 2.5)
      for (let i = 0; i < 50; i++)
        box('#1f151655', rand() * w, i % 2 ? 0 : h, rand() * 8, (i % 2 ? 1 : -1) * rand() ** 2 * 0.12 * h)
    }
    g.restore()
  }
  const pen = (s: string, x: number, y: number, size: number, width = 331) => {
    g.save()
    g.translate(x, y)
    g.transform(1, -0.027, -0.17, 1, 0, 0)
    g.fillStyle = '#162964'
    g.font = 'bold italic ' + size + 'px "Comic Sans MS",cursive'
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    const step = g.measureText(s).width
    g.scale(width / step, 1)
    for (const ch of s) {
      g.save()
      g.rotate((rand() - 0.5) * 0.11)
      g.fillText(ch, 0, rand() * 3 - 1.5)
      g.restore()
      g.translate(g.measureText(ch).width, 0)
    }
    g.restore()
  }
  card('test', '#25333c', (w, h) => {
    for (let i = 0; i <= 16; i++) {
      box('#9cabb4', i * 24, 0, 1.7, h)
      box('#9cabb4', 0, i * 24, w, 1.7)
      for (const y of [0, h - 12]) box(i % 2 ? black : cream, i * 24, y, 24, 12)
    }
    const bands = ['#f6fff9', '#fce620', '#00dadd', '#1ccb52', '#bc3fca', '#fd3932', '#284eb7', '#111']
    bands.forEach((c, i) => box(c, 12 + 45 * i, 86, 45, 116))
    g.save()
    g.beginPath()
    g.arc(192, 144, 126, 0, tau)
    g.clip()
    box('#e4e6d9', 52, 17, 278, 256)
    bands.forEach((c, i) => box(c, 64 + 32 * i, 78, 32, 49))
    for (let i = 0; i < 42; i++) box(i % 2 ? black : cream, 66 + 6 * i, 179, 6, 24)
    for (let i = 0; i < 7; i++) box('hsl(0 0% ' + (100 - 16 * i) + '%)', 66 + 36 * i, 203, 36, 32)
    box(black, 60, 127, 269, 51)
    text('CANAL   0', '#fffde8', 192, 151, 43, 207)
    text('BUCUREȘTI', black, 192, 55, 26, 138)
    box(rust, 182, 235, 20, 45)
    g.restore()
    for (let i = 0; i < 4; i++) box('#091521', 16 + i * 7, 206, 4, 43)
    text('SP', cream, 347, 232, 24, 35)
  })
  card('gas', '#a62c17', () => {
    text('DISTRIGAZ', cream, 192, 35, 63, 328)
    text('INTERVENȚII     •     SECTOR   6', cream, 192, 76, 23, 342)
    for (let i = 0; i < 10; i++) box('#a62c17', 29 + i * 35, 12, 2, 43)
  })
  card('club', '#122e49', () => text('CINECLUB   •   COTROCENI', cream, 192, 32, 51, 353))
  card('serial', black, () => text('I.O.R.     P V – 8 9    •    NR.  0006', cream, 192, 31, 34, 354))
  card('cue', '#f1d992', () => {
    for (let i = 0; i < 6; i++) box('#b0a374', 0, 30 * i + 5, 384, 1)
    box('#be5a49', 35, 0, 2, 174)
    cue(g)
    g.strokeStyle = rust
    g.lineWidth = 4
    g.beginPath()
    g.moveTo(187, 146)
    g.quadraticCurveTo(297, 138, 353, 143)
    g.stroke()
  })
  card('tape', '#e5dac0', () => pen('Balul bobocilor   1988', 24, 33, 38))
  card('master', '#f2dbc5', () => pen('Desene  +  Evacuări', 15, 30, 39, 206))
  card('spare', '#adac9b', () => pen('TELEJURNAL  (gol)', 15, 33, 36, 206))
  card('subtitled', '#c4b8a0', () => text('DUBLAT   LA   4', black, 73, 30, 37, 128))
  card('transfer', '#d2ded0', () => text('NU   ȘTERGE!', rust, 73, 30, 37, 124))
  card('ministry', '#203e68', () => {
    text('CINEMATOGRAFIA', cream, 192, 29, 44, 356)
    text('BUCUREȘTI   /   1989', cream, 192, 67, 30, 353)
  })
  card('hint', black, () => text('STOP   ◀◀   ▶   ▶▶   II   ● REC', cream, 192, 31, 39, 353))
  card('danger', '#edb638', () => {
    text('⚡   220 V', black, 128, 48, 62, 220)
    box(black, 0, 84, 256, 60)
    text('NU ATINGEȚI', cream, 128, 112, 38, 235)
  })
  card('counter', '#071815', () => text('0 : 1 9 : 8 9', '#69ffcf', 128, 37, 48, 229))
  card('meter', '#d9d2ac', () => {
    for (let i = -16; i <= 16; i++) {
      g.save()
      g.translate(128, 194)
      g.rotate(i * 0.045)
      box(i > 10 ? rust : black, -1.7, -169, 3.4, i % 4 ? 12 : 25)
      g.restore()
    }
    text('VU', black, 128, 91, 36, 83)
  })
  card('tv', black, () => text('ELECTRONICA', cream, 128, 23, 32, 233))
  card('play', black, () => text('▶  PLAY    SP', '#9bffb4', 128, 29, 44, 213))
  card('seal', rust, () => text('CONFISCAT', cream, 128, 26, 37, 228))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

class Transfers {
  private xyz: number[] = []
  private uv: number[] = []
  private idx: number[] = []
  place(card: Card, at: Surface, n = 1, m = 1) {
    const [x, y, w, h] = cards[card]
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / m,
          k = this.xyz.length / 3
        this.xyz.push(...at(u, v))
        this.uv.push((x + 3 + u * (w - 6)) / 1024, 1 - (y + 3 + (1 - v) * (h - 6)) / 512)
        if (i && j) this.idx.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2)
      }
  }
  face(card: Card, x: number, y: number, z: number, w: number, h: number, angle = 0) {
    this.place(card, (u, v) => [
      x + w * (u - 0.5) * Math.cos(angle),
      y + h * (v - 0.5),
      z - w * (u - 0.5) * Math.sin(angle),
    ])
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    return g
  }
}

function cable(f: Coach, c: number, p: P[], r = 0.009) {
  const curve = new T.CatmullRomCurve3(p.map((v) => new T.Vector3(...v)))
  tube(
    f,
    c,
    curve.getPoints(p.length * 3).map((v) => v.toArray()),
    r,
    0.045
  )
}

function bolt(f: Coach, x: number, y: number, z: number, s = 1) {
  f.rod(zinc, [x, y, z], [x, y, z + s * 0.006], 0.008, 6, 0.47)
  f.rod(ink, [x - 0.004, y - 0.003, z + s * 0.0063], [x + 0.004, y + 0.003, z + s * 0.0063], 0.00095, 4)
}

function cart(f: Coach, d: Transfers) {
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = s * 0.48,
        z = t * 0.337
      f.rod(rubber, [x - 0.024, 0.185, z], [x + 0.024, 0.185, z], wheel, 16, 0.038)
      for (const side of [-1, 1]) {
        f.rod(edge, [x + side * 0.024, 0.185, z], [x + side * 0.028, 0.185, z], 0.041, 12, 0.46)
        f.box(zinc, x + side * 0.028, 0.223, z - 0.007, 0.007, 0.092, 0.044, 0.32)
        f.rod(brass, [x + side * 0.03, 0.185, z], [x + side * 0.04, 0.185, z], 0.014, 6, 0.4)
      }
      f.rod(edge, [x, 0.255, z], [x, 0.287, z], 0.042, 10, 0.39)
      f.box(blue, x, 0.713, z, 0.039, 0.842, 0.039, 0.17)
      f.box(zinc, x + 0.017 * s, 0.715, z + 0.018 * t, 0.008, 0.806, 0.004, 0.38)
      for (const [k, c] of [blue, gold, red].entries())
        f.box(c, x, 0.983 + k * 0.025, z, 0.042, 0.024, 0.042, 0.11)
      for (const y of [0.347, 0.758, 1.057]) bolt(f, x, y, z + t * 0.02, t)
    }
    f.rod(edge, [s * 0.481, 0.31, -0.317], [s * 0.481, 0.676, 0.316], 0.012, 6, 0.21)
    f.rod(edge, [s * 0.481, 0.707, 0.315], [s * 0.481, 1.085, -0.321], 0.012, 6, 0.21)
    cable(
      f,
      zinc,
      [
        [s * 0.481, 1.079, -0.253],
        [s * 0.573, 1.121, -0.247],
        [s * 0.579, 1.126, 0],
        [s * 0.579, 1.123, 0.228],
        [s * 0.479, 1.084, 0.246],
      ],
      0.016
    )
    f.rod(rubber, [s * 0.579, 1.126, -0.152], [s * 0.579, 1.126, 0.132], 0.024, 10, 0.045)
    for (const z of [-0.147, 0.125])
      f.rod(gold, [s * 0.579, 1.126, z], [s * 0.579, 1.126, z + 0.014], 0.025, 10, 0.11)
  }
  for (const [i, y] of [0.291, 0.694, 1.105].entries()) {
    f.box(slate, 0, y, 0, 1.056, 0.038, 0.752, 0.19)
    f.box(0x756348, 0, y + 0.021, 0, 1.018, 0.01, 0.714)
    for (const s of [-1, 1]) {
      f.box(blue, 0, y, s * 0.375, 1.063, 0.052, 0.017, 0.19)
      f.box(zinc, 0, y + 0.026, s * 0.382, 1.06, 0.006, 0.008, 0.41)
      for (let k = 0; k < 3; k++) {
        f.box([blue, gold, red][k], (k - 1) * 0.349, y - 0.013, s * 0.385, 0.347, 0.013, 0.004, 0.17)
      }
      for (const x of [-0.49, -0.41, 0.41, 0.49]) bolt(f, x, y + 0.006, s * 0.384, s)
      f.box([blue, gold, red][i], s * 0.526, y, 0, 0.017, 0.051, 0.747, 0.16)
    }
  }
  for (const s of [-1, 1]) d.face('club', 0, 1.11, s * 0.389, 0.482, 0.049, s < 0 ? Math.PI : 0)

  // A ratty coil of mains flex hung from a pair of steel hooks.
  for (const z of [-0.116, 0.116]) f.rod(edge, [-0.49, 0.645, z], [-0.61, 0.648, z], 0.011)
  for (let i = 0; i < 4; i++)
    tube(
      f,
      i === 2 ? 0x3e382e : rubber,
      Array.from({ length: 25 }, (_, j) => {
        const a = (tau * j) / 24
        return [
          -0.548 - i * 0.014 + 0.006 * Math.sin(a * 3 + i),
          0.488 + (0.178 + i * 0.005) * Math.cos(a),
          0.154 * Math.sin(a) + 0.012 * i,
        ]
      }),
      0.009,
      0.029
    )
  cable(
    f,
    rubber,
    [
      [-0.55, 0.654, 0.07],
      [-0.572, 0.914, 0.17],
      [-0.534, 0.961, 0.363],
      [-0.39, 0.851, 0.398],
    ],
    0.011
  )
  cable(f, 0xb55722, [
    [0.379, 0.46, 0.119],
    [0.53, 0.59, 0.202],
    [0.549, 0.93, 0.243],
    [0.533, 1.032, -0.303],
    [0.356, 1.29, -0.254],
  ])
  cable(
    f,
    rubber,
    [
      [0.398, 1.255, 0.318],
      [0.434, 1.154, 0.398],
      [0.5, 0.877, 0.396],
      [0.522, 0.393, 0.281],
      [0.446, 0.387, 0.219],
    ],
    0.012
  )
}

// Keep the centres on the shelf layout. Coach.bezel extrudes from one face.
function casing(
  f: Coach,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  depth: number,
  r: number,
  coat: number
) {
  f.bezel(c, x, y, z - depth * 0.5, w, h, depth, r, coat, r < 0.015 ? 1 : 3)
}

function power(f: Coach, d: Transfers) {
  // The gas company toolbox doubles as a ballast and hides the spare cassettes.
  const x = -0.133
  casing(f, orange, x, 0.457, 0.053, 0.621, 0.28, 0.543, 0.031, 0.18)
  casing(f, 0x5d291a, x, 0.52, 0.057, 0.639, 0.018, 0.546, 0.009, 0.12)
  casing(f, orange, x, 0.567, 0.058, 0.64, 0.071, 0.547, 0.022, 0.24)
  casing(f, 0xc03c13, x, 0.597, 0.051, 0.591, 0.027, 0.497, 0.009, 0.2)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      f.box(slate, x + s * 0.299, 0.345, 0.051 + t * 0.26, 0.036, 0.051, 0.038, 0.24)
      f.box(edge, x + s * 0.302, 0.562, 0.051 + t * 0.264, 0.04, 0.05, 0.038, 0.4)
    }
    const a = x + s * 0.247
    casing(f, edge, a, 0.503, 0.339, 0.067, 0.111, 0.022, 0.005, 0.34)
    f.box(zinc, a, 0.517, 0.355, 0.043, 0.063, 0.012, 0.29)
    f.rod(brass, [a - 0.032, 0.54, 0.363], [a + 0.032, 0.54, 0.363], 0.009, 8, 0.35)
    bolt(f, a, 0.46, 0.352)
    f.box(ink, x + s * 0.089, 0.62, 0.042, 0.044, 0.024, 0.056)
    f.rod(zinc, [x + s * 0.089, 0.622, 0.042], [x + s * 0.089, 0.627, 0.171], 0.009, 6, 0.46)
  }
  f.rod(rubber, [x - 0.1, 0.627, 0.166], [x + 0.1, 0.627, 0.166], 0.018, 8, 0.044)
  d.face('gas', x, 0.422, 0.329, 0.396, 0.103)
  d.face('gas', x, 0.434, -0.22, 0.425, 0.108, Math.PI)
  for (const s of [-1, 1]) {
    f.box(edge, x + s * 0.205, 0.529, -0.221, 0.082, 0.08, 0.008, 0.28)
    f.rod(zinc, [x + s * 0.205 - 0.05, 0.526, -0.23], [x + s * 0.205 + 0.05, 0.526, -0.23], 0.009, 8, 0.35)
  }
  d.face('seal', x, 0.562, 0.334, 0.173, 0.035)

  const b = 0.317
  casing(f, 0x232c30, b, 0.439, -0.015, 0.237, 0.243, 0.508, 0.016, 0.047)
  for (let i = 0; i < 7; i++) f.box(edge, b - 0.099 + i * 0.033, 0.443, 0.243, 0.011, 0.183, 0.013, 0.26)
  f.box(ink, b, 0.564, -0.015, 0.241, 0.023, 0.512)
  for (const s of [-1, 1]) {
    const z = s * 0.15
    f.rod(s < 0 ? red : slate, [b, 0.571, z], [b, 0.609, z], 0.028, 9, 0.24)
    f.rod(brass, [b, 0.61, z], [b, 0.625, z], 0.018, 6, 0.53)
    cable(f, s < 0 ? red : rubber, [
      [b, 0.62, z],
      [b + 0.084, 0.637, z],
      [0.451, 0.585, z * 0.75],
      [0.462, 0.404, 0.051],
    ])
  }
  d.face('danger', b, 0.493, 0.254, 0.166, 0.089)
}

function deck(f: Coach, d: Transfers) {
  const z = 0.101
  casing(f, 0x333333, 0, 0.817, z, 0.835, 0.183, 0.511, 0.014, 0.17)
  casing(f, ink, 0, 0.819, 0.358, 0.828, 0.15, 0.014, 0.009, 0.067)
  casing(f, zinc, 0, 0.747, 0.361, 0.828, 0.038, 0.02, 0.008, 0.38)
  f.box(0x191c20, 0, 0.901, 0.359, 0.829, 0.009, 0.019)
  casing(f, 0x555656, -0.135, 0.844, 0.372, 0.485, 0.08, 0.019, 0.008, 0.24)
  casing(f, ink, -0.135, 0.844, 0.384, 0.459, 0.067, 0.009, 0.004, 0.027)
  f.box(rubber, -0.135, 0.842, 0.396, 0.368, 0.052, 0.04, 0.044)
  for (const s of [-1, 1]) f.box(edge, -0.135 + s * 0.17, 0.843, 0.418, 0.016, 0.047, 0.005, 0.081)
  d.face('tape', -0.135, 0.842, 0.419, 0.289, 0.045)
  d.face('counter', 0.214, 0.846, 0.375, 0.182, 0.056)
  for (let i = 0; i < 6; i++)
    f.box(i < 4 ? 0x54f584 : orange, 0.135 + i * 0.025, 0.8, 0.381, 0.018, 0.007, 0.012, i < 3 ? pilot : live)
  for (let i = 0; i < 7; i++)
    f.box(i === 2 ? gold : i === 6 ? red : zinc, -0.321 + i * 0.061, 0.771, 0.387, 0.054, 0.03, 0.044, 0.27)
  d.face('hint', -0.145, 0.797, 0.383, 0.369, 0.021)
  f.rod(zinc, [0.36, 0.826, 0.365], [0.36, 0.826, 0.391], 0.046, 18, 0.46)
  f.rod(slate, [0.36, 0.826, 0.39], [0.36, 0.826, 0.401], 0.04, 18, 0.17)
  f.rod(ivory, [0.372, 0.833, 0.403], [0.39, 0.845, 0.403], 0.0025)
  for (let i = 0; i < 3; i++) {
    const x = 0.159 + i * 0.047
    f.rod([gold, ivory, red][i], [x, 0.76, 0.377], [x, 0.76, 0.395], 0.015, 9, 0.13)
    f.rod(ink, [x, 0.76, 0.395], [x, 0.76, 0.398], 0.008, 7)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) f.box(ink, s * 0.419, 0.835, -0.087 + 0.028 * i, 0.004, 0.067, 0.016)
    const a = 0.198 * s
    for (let i = 0; i < 2; i++) {
      const y = 0.937 + i * 0.057,
        x = a + 0.014 * (i - s),
        b = 0.17 + i * 0.017
      casing(f, i === 1 && s > 0 ? 0x723931 : rubber, x, y, b, 0.33, 0.054, 0.193, 0.007, 0.06)
      f.box(ink, x, y + 0.002, b + 0.096, 0.316, 0.044, 0.007)
      d.face(s < 0 ? (i ? 'master' : 'spare') : i ? 'transfer' : 'subtitled', x, y, b + 0.101, 0.265, 0.039)
      if (i) {
        for (const t of [-1, 1]) {
          const core = x + t * 0.094
          f.rod(edge, [core, y + 0.027, b], [core, y + 0.029, b], 0.043, 16, 0.47)
          f.rod(ivory, [core, y + 0.029, b], [core, y + 0.031, b], 0.023, 12, 0.046)
          f.rod(ink, [core, y + 0.031, b], [core, y + 0.032, b], 0.012, 8)
        }
      }
    }
  }
  // The recorder's exposed patch panel faces the Palace.
  f.box(edge, 0, 0.815, -0.16, 0.767, 0.131, 0.013, 0.26)
  f.box(ink, -0.132, 0.815, -0.17, 0.392, 0.105, 0.011)
  for (let i = 0; i < 14; i++) f.box(slate, -0.304 + i * 0.026, 0.817, -0.18, 0.009, 0.084, 0.013, 0.17)
  for (let i = 0; i < 3; i++) {
    const x = 0.122 + 0.075 * i,
      c = [gold, red, ivory][i]
    f.rod(ink, [x, 0.832, -0.164], [x, 0.832, -0.189], 0.029, 12)
    f.rod(c, [x, 0.832, -0.189], [x, 0.832, -0.241], 0.02, 10, 0.23)
    f.rod(rubber, [x, 0.832, -0.236], [x, 0.832, -0.26], 0.015)
    cable(
      f,
      i === 0 ? 0x846132 : rubber,
      [
        [x, 0.832, -0.26],
        [x - 0.026, 0.833, -0.34],
        [x - 0.056, 0.997, -0.349],
        [x - 0.091, 1.09, -0.217],
      ],
      0.008
    )
  }
  for (const x of [-0.358, 0.351]) bolt(f, x, 0.803, -0.167, -1)
}

function monitor(f: Coach, d: Transfers) {
  const x = -0.241
  casing(f, 0xafa78c, x, 1.37, 0.19, 0.433, 0.443, 0.38, 0.032, 0.14)
  for (const t of [-1, 1]) f.box(ink, x + t * 0.157, 1.143, 0.18, 0.082, 0.026, 0.267)
  casing(f, 0x554f42, x, 1.374, 0.376, 0.425, 0.423, 0.031, 0.027, 0.17)
  casing(f, zinc, x, 1.412, 0.396, 0.393, 0.303, 0.025, 0.023, 0.44)
  casing(f, ink, x, 1.412, 0.408, 0.384, 0.296, 0.022, 0.029, 0.03)
  const screen: Surface = (u, v) => {
    const a = 2 * u - 1,
      b = 2 * v - 1
    return [
      x + 0.18 * a * (1 - 0.05 * b ** 6),
      1.412 + 0.133 * b * (1 - 0.104 * a ** 6),
      0.421 + 0.018 * (1 - a * a) * (1 - b * b),
    ]
  }
  d.place('test', screen, 18, 14)
  for (let i = 0; i < 13; i++) f.box(ink, x - 0.218, 1.386, 0.055 + i * 0.02, 0.004, 0.143, 0.009)
  f.box(rubber, x, 1.219, 0.398, 0.381, 0.065, 0.016)
  d.face('tv', x - 0.025, 1.219, 0.408, 0.174, 0.031)
  for (let i = 0; i < 2; i++) {
    const a = x + 0.099 + 0.056 * i
    f.rod(zinc, [a, 1.219, 0.403], [a, 1.219, 0.427], 0.023, 14, 0.39)
    f.rod(ink, [a, 1.219, 0.427], [a, 1.219, 0.433], 0.018, 12)
    f.rod(ivory, [a, 1.219, 0.434], [a - 0.006, 1.232, 0.434], 0.0018)
  }
  f.ball(red, x - 0.156, 1.219, 0.409, 0.011, 0.011, 0.009, 7, pilot)
  for (const s of [-1, 1]) f.rod(edge, [x + s * 0.119, 1.587, 0.187], [x + s * 0.119, 1.638, 0.187], 0.011)
  f.rod(rubber, [x - 0.127, 1.641, 0.187], [x + 0.127, 1.641, 0.187], 0.018, 8, 0.06)
}

function lens(f: Coach) {
  // One optical axis for the focus rings, convex glass and film beam.
  const center = (r: number, a = 0, t = 0): P => [
    r * Math.cos(a),
    1.53 + Math.cos(pitch) * r * Math.sin(a) - Math.sin(pitch) * t,
    -0.53 + Math.sin(pitch) * r * Math.sin(a) + Math.cos(pitch) * t,
  ]
  const collar = (c: number, t: number, d: number, r: number, k: number, h = r) =>
    f.rod(c, center(0, 0, t + d), center(0, 0, t), h, 24, k, r)
  collar(slate, 0.186, 0.157, 0.157, 0.21, 0.178)
  collar(zinc, 0.169, 0.029, 0.16, 0.41)
  collar(rubber, 0.043, 0.136, 0.128, 0.093)
  for (let i = 0; i < 6; i++) collar(i === 4 ? brass : edge, 0.07 + i * 0.017, 0.006, 0.136, 0.32)
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    f.rod(i % 4 === 0 ? ivory : slate, center(0.127, a, 0.044), center(0.127, a, 0.067), 0.004, 4, 0.21)
  }
  collar(zinc, 0.025, 0.021, 0.141, 0.56)
  collar(ink, 0.011, 0.02, 0.146, 0.11)
  collar(brass, 0.008, 0.004, 0.121, 0.4)
  collar(ink, 0.006, 0.004, 0.116, 0.05)
  collar(0x105567, 0.003, 0.004, 0.108, 0.83)
  collar(ink, 0.002, 0.003, 0.087, 0.07)
  f.grid(0x2a6678, 28, 5, (u, v) => center(0.083 * v, u * tau, 0.0018 * v * v), optic)
  for (let i = 0; i < 2; i++) {
    const a = 1 + i * 3
    tube(
      f,
      i ? 0x439cbe : ivory,
      Array.from({ length: 8 }, (_, j) => center(0.074, a + j * 0.085, -0.001)),
      0.002,
      0.48
    )
  }
}

function projector(f: Coach, d: Transfers) {
  // Raised carriage on the downhill side, with the lamp duct behind the CRT.
  casing(f, 0x435153, 0, 1.357, -0.188, 0.879, 0.421, 0.357, 0.028, 0.24)
  casing(f, slate, 0, 1.572, -0.185, 0.854, 0.038, 0.354, 0.013, 0.33)
  f.box(ink, 0, 1.162, -0.188, 0.846, 0.06, 0.33)
  casing(f, 0x616d68, 0.215, 1.379, 0.14, 0.431, 0.461, 0.361, 0.018, 0.19)
  casing(f, 0x2a3131, 0.214, 1.384, 0.325, 0.396, 0.423, 0.028, 0.013, 0.23)
  for (const s of [-1, 1]) {
    f.box(0x212626, s * 0.441, 1.37, -0.011, 0.012, 0.294, 0.541, 0.067)
    for (let i = 0; i < 18; i++) {
      const z = -0.268 + i * 0.03
      const end = 1.495 + (i % 7 === 1 ? -0.036 : 0.015)
      f.rod(i % 7 === 1 ? 0x97633e : edge, [s * 0.447, 1.235, z], [s * 0.447, end, z + 0.044], 0.007, 5, 0.3)
    }
    casing(f, ink, s * 0.308, 1.366, -0.372, 0.212, 0.304, -0.014, 0.012, 0.038)
    for (let i = 0; i < 11; i++)
      f.box(edge, s * 0.309, 1.25 + i * 0.022, -0.392, i === 7 ? 0.153 : 0.186, 0.009, 0.021, 0.28)
    for (const y of [1.186, 1.544]) bolt(f, s * 0.413, y, -0.365, -1)
    f.rod(slate, [s * 0.275, 1.59, -0.193], [s * 0.275, 1.732, -0.193], 0.02, 8, 0.23)
    f.rod(zinc, [s * 0.29, 1.726, -0.193], [s * 0.241, 1.726, -0.193], 0.022, 8, 0.45)
  }
  f.rod(rubber, [-0.246, 1.726, -0.193], [0.245, 1.726, -0.193], 0.027, 12, 0.062)
  for (let i = 0; i < 14; i++) f.box(ink, -0.197 + i * 0.03, 1.594, -0.174, 0.017, 0.007, 0.225)
  casing(f, edge, 0, 1.217, -0.368, 0.406, 0.132, -0.029, 0.012, 0.29)
  d.face('serial', 0, 1.204, -0.402, 0.344, 0.056, Math.PI)
  d.face('ministry', -0.464, 1.334, 0.168, 0.294, 0.077, -Math.PI / 2)
  d.face('danger', 0.458, 1.337, -0.132, 0.146, 0.081, Math.PI / 2)
  lens(f)

  // Fan with a wire safety cage, a VU meter and three bakelite piano keys.
  f.rod(ink, [fanX, fanY, 0.337], [fanX, fanY, 0.344], 0.134, 24)
  f.rod(brass, [0.398, 1.255, 0.32], [0.398, 1.255, 0.359], 0.022, 9, 0.39)
  f.rod(rubber, [0.398, 1.255, 0.355], [0.419, 1.209, 0.384], 0.014, 8)
  for (const r of [0.045, 0.081, 0.112, 0.128])
    tube(
      f,
      zinc,
      Array.from({ length: 25 }, (_, j) => [
        fanX + r * Math.cos((j * tau) / 24),
        fanY + r * Math.sin((j * tau) / 24),
        0.38,
      ]),
      0.0028,
      0.34,
      4
    )
  for (const a of [0.77, 2.37]) {
    const dx = Math.cos(a) * 0.147,
      dy = Math.sin(a) * 0.147
    f.rod(edge, [fanX - dx, fanY - dy, 0.384], [fanX + dx, fanY + dy, 0.384], 0.004, 6, 0.35)
  }
  for (const x of [0.053, 0.376]) for (const y of [1.2, 1.567]) bolt(f, x, y, 0.34)
  for (let i = 0; i < 6; i++)
    f.box(
      i < 2 ? red : i < 5 ? gold : 0x5df698,
      0.066,
      1.284 + i * 0.039,
      0.347,
      0.019,
      0.022,
      0.018,
      i < 3 ? live : pilot
    )
  casing(f, ink, 0.159, 1.222, 0.35, 0.146, 0.083, 0.016, 0.009, 0.034)
  d.face('meter', 0.159, 1.222, 0.359, 0.127, 0.067)
  for (let i = 0; i < 3; i++)
    f.box([red, ivory, slate][i], 0.268 + i * 0.042, 1.222, 0.356, 0.036, 0.052, 0.042, 0.133)
  f.box(edge, 0.233, 1.635, 0.35, 0.377, 0.163, 0.024, 0.18)
  f.box(slate, 0.233, 1.623, 0.31, 0.324, 0.069, 0.077, 0.14)
  f.rod(brass, [0.19, 1.707, 0.367], [0.279, 1.707, 0.367], 0.01, 8, 0.35)
  // Curl the bottom edge of the cue sheet away from the grille.
  d.place(
    'cue',
    (u, v) => [
      0.24 + 0.32 * (u - 0.5) + 0.011 * v,
      1.568 + 0.139 * v - 0.013 * u,
      0.372 + 0.016 * (1 - v) ** 3 + 0.003 * Math.cos(8 * u),
    ],
    12,
    4
  )
  f.box(0xa38852, 0.232, 1.695, 0.375, 0.116, 0.029, 0.006, 0.04)
}

function rotor() {
  const blades = new Coach()
  for (let i = 0; i < 7; i++) {
    blades.grid(
      0x7d908a,
      5,
      3,
      (u, v) => {
        const r = 0.023 + u * 0.094
        const a = (i * tau) / 7 + 0.36 * u + 0.513 * v
        return [r * Math.cos(a), r * Math.sin(a), 0.018 * (v - 0.5)]
      },
      0.27
    )
  }
  blades.rod(slate, [0, 0, -0.013], [0, 0, 0.013], 0.036, 14, 0.21)
  blades.rod(brass, [0, 0, 0.011], [0, 0, 0.019], 0.023, 12, 0.34)
  return blades.finalize()
}

function surfaces() {
  const time = { value: 0 },
    playing = { value: 0 }
  const frame = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  frame.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time
    shader.uniforms.playing = playing
    shader.uniforms.patina = { value: weathering() }
    const v = 'varying float coating; varying vec3 local;\n'
    shader.vertexShader =
      v +
      'attribute float finish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n coating=finish; local=position;'
      )
    shader.fragmentShader =
      v +
      'uniform float seconds,playing; uniform sampler2D patina;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 p=local.xy+local.z*vec2(.71,.43);
      vec3 grain=texture2D(patina,p*2.39).rgb;
      vec3 wear=texture2D(patina,p*.75).rgb;
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float rim=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
      vec3 steel=mix(vec3(.033,.023,.019),vec3(.29,.38,.43),smoothstep(.0,.48,ray.y));
      steel+=vec3(.45,.28,.13)*(1.-smoothstep(.0,.12,abs(ray.y-.16)));
      outgoingLight=(outgoingLight+diffuseColor.rgb*.14)*(.65+.35*grain.g+.23*wear.r);
      if(coating<1.){
        float scratch=smoothstep(.72,.93,grain.b+.11*wear.r);
        float oxide=smoothstep(.68,.81,wear.r*.7+grain.r*.3);
        outgoingLight+=steel*(clamp(coating,.0,.68)*(.19+rim*.68)+.17*scratch);
        outgoingLight=mix(outgoingLight,vec3(.095,.034,.013)+wear.g*.037,oxide*.58);
      }else if(coating>4.5){
        float flicker=.86+.11*sin(seconds*49.)+.032*cos(seconds*91.);
        vec2 glass=vec2(local.x,dot(local.yz-vec2(1.53,-.53),vec2(.8499,.527))) / .083;
        float radius=length(glass);
        float shutter=cos(7.*atan(glass.y,glass.x)+6.*radius);
        float iris=smoothstep(.27,.29,radius+.014*shutter);
        float gleam=1.-smoothstep(.0,.48,length(glass-vec2(-.37,.48)));
        outgoingLight=steel*vec3(.053,.21,.34)*(.15+iris*(.63+.18*shutter));
        outgoingLight+=vec3(.044,.094,.18)*(.6*radius+gleam)+rim*.13;
        outgoingLight+=vec3(3.9,3.22,1.68)*flicker*playing*(1.-smoothstep(.33,1.08,radius));
      }else{
        float level=coating<3.5?.6+playing:.07+playing*step(.22,sin(seconds*8.+local.y*39.));
        outgoingLight=diffuseColor.rgb*(.25+3.1*level);
      }
      #include <opaque_fragment>`
      )
  }
  const print = new T.MeshLambertMaterial({ map: artwork(), side: T.DoubleSide })
  print.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time
    shader.uniforms.playing = playing
    shader.fragmentShader =
      'uniform float seconds,playing;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 px=vMapUv*vec2(1024.,-512.)+vec2(0.,512.);
      if(px.x<384. && px.y<288.){
        vec2 uv=px/vec2(384.,288.);
        float scan=sin(px.y*1.35)*.12;
        float sync=1.-smoothstep(.0,.042,abs(fract(uv.y+seconds*.173)-.5));
        vec3 col=diffuseColor.rgb;
        if(playing>.5 && px.x>18. && px.x<126. && px.y>15. && px.y<48.){
          vec2 off=(px-vec2(18.,15.))/vec2(108.,33.);
          col=texture2D(map,vec2((773.+off.x*246.)/1024.,1.-(397.+off.y*58.)/512.)).rgb;
        }
        outgoingLight=col*(1.45+scan+sync*.28-.78*dot(uv-.5,uv-.5));
        outgoingLight+=vec3(.015,.03,.044)+sync*.067;
      }else if(px.x>768. && px.y>144. && px.y<220.){
        outgoingLight=diffuseColor.rgb*(.79+playing);
      }else if(px.x>768. && px.y>220. && px.y<348.){
        float swing=-.67+playing*(.79+.29*sin(seconds*8.6)+.18*sin(seconds*14.1));
        vec2 v=px-vec2(896.,414.);
        float needle=abs(dot(v,vec2(cos(swing),sin(swing))));
        float edge=max(2.4,fwidth(needle));
        float mask=(1.-smoothstep(1.,1.+edge,needle))*(1.-smoothstep(152.,160.,length(v)));
        outgoingLight=mix(diffuseColor.rgb*(.75+.46*playing),vec3(.35,.023,.009),mask);
      }else outgoingLight+=diffuseColor.rgb*.24;
      #include <opaque_fragment>`
      )
  }
  return { frame, print, time, playing }
}

/** The optical origin is (0,1.53,-.53), measured from the sidewalk footprint
 * in world heights. The Palace image and beam are handled by the cinema. */
export function makeProjector(scene: T.Scene, x: number, z: number) {
  const root = new T.Group()
  root.name = 'Cineclub Cotroceni • PV-89'
  root.position.set(x, 0, z)
  root.rotation.y = Math.atan2(x, 421 + z)
  root.visible = false
  const f = new Coach(),
    d = new Transfers()
  cart(f, d)
  power(f, d)
  deck(f, d)
  monitor(f, d)
  projector(f, d)
  const { frame, print, time, playing } = surfaces()
  const chassis = new T.Mesh(f.finalize(), frame)
  chassis.name = 'Trolley and projector'
  chassis.castShadow = chassis.receiveShadow = true
  const labels = new T.Mesh(d.build(), print)
  labels.name = 'Control room and CRT'
  const fan = new T.Mesh(rotor(), frame)
  fan.name = 'Lamp exhaust'
  fan.position.set(fanX, fanY, 0.358)
  root.add(chassis, labels, fan)
  scene.add(root)
  tagProp(root, 'projector')
  return {
    update(seconds: number, near: boolean, running: boolean) {
      root.visible = near
      if (!near) return
      time.value = seconds
      playing.value = running ? 1 : 0
      if (running) fan.rotation.z = seconds * 15.3
    },
  }
}

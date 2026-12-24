import * as T from 'three'
import { judges } from '../../../legends/nadia/marks.ts'
import { apparatus, hall } from '../../../legends/nadia/places.ts'
import { stuff, type Craft } from './craft.ts'
import { east, south, west } from './room.ts'

type Pen = CanvasRenderingContext2D
const size = 2048
type Patch = readonly [x: number, y: number, w: number, h: number]
const patches = {
  motto: [0, 0, 2048, 176],
  youth: [0, 180, 2048, 176],
  face: [0, 360, 1024, 420],
  smoke: [1030, 360, 330, 250],
  shoes: [1366, 360, 330, 250],
  hours: [1702, 360, 340, 480],
  stretch: [0, 790, 300, 400],
  leap: [304, 790, 300, 400],
  stand: [608, 790, 300, 400],
  bridge: [912, 790, 300, 400],
  swing: [1216, 790, 300, 400],
  squad: [0, 1200, 640, 420],
  cup: [650, 1200, 420, 300],
  diploma: [1080, 1200, 420, 300],
  pennant: [1520, 850, 256, 420],
  crest: [1520, 1280, 420, 420],
  judge1: [0, 1720, 420, 160],
  judge2: [430, 1720, 420, 160],
  judge3: [860, 1720, 420, 160],
} as const satisfies Record<string, Patch>
export type Print = keyof typeof patches
export const uvOf = (name: Print): [number, number, number, number] => {
  const [x, y, w, h] = patches[name]
  return [(x + 1) / size, 1 - (y + h - 1) / size, (x + w - 1) / size, 1 - (y + 1) / size]
}
const sans = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif'

/** One gymnast in a few strokes of a wide brush: joints in head heights. */
export function gymnast(
  c: Pen,
  x: number,
  y: number,
  s: number,
  pose: readonly (readonly (readonly [number, number])[])[],
  ink: string
) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.strokeStyle = c.fillStyle = ink
  c.lineCap = c.lineJoin = 'round'
  const [[head], torso, ...limbs] = pose
  c.beginPath()
  c.ellipse(head[0], head[1], 0.42, 0.5, 0, 0, 7)
  c.fill()
  c.beginPath()
  c.arc(head[0] - 0.36, head[1] - 0.26, 0.2, 0, 7)
  c.fill()
  // The trunk swells at the shoulders and hips.
  const stroke = (line: readonly (readonly [number, number])[], from: number, to: number) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      for (let k = 0; k <= 14; k++) {
        const t = k / 14,
          u = (i - 1 + t) / (line.length - 1)
        c.beginPath()
        c.arc(
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
          (from + (to - from) * u) * (1 + 0.16 * Math.sin(u * 9)),
          0,
          7
        )
        c.fill()
      }
    }
  }
  stroke(torso, 0.46, 0.5)
  limbs.forEach((l, i) => stroke(l, i < 2 ? 0.2 : 0.35, i < 2 ? 0.11 : 0.12))
  c.restore()
}
export const figures = {
  // Head, trunk from the neck to the hips, two arms, two legs.
  scale: [
    [[2.35, -4.75]],
    [
      [1.9, -4.2],
      [0.9, -3.8],
      [0.05, -3.55],
    ],
    [
      [1.75, -4.1],
      [3, -4.75],
      [4.2, -5.35],
    ],
    [
      [1.7, -4],
      [0.7, -4.9],
      [-0.5, -5.6],
    ],
    [
      [0.1, -3.5],
      [0.12, -1.8],
      [0.05, 0],
    ],
    [
      [0, -3.6],
      [-1.75, -4.1],
      [-3.5, -4.75],
    ],
  ],
  leap: [
    [[0.2, -5.6]],
    [
      [0.05, -4.95],
      [-0.02, -4],
      [0, -3.1],
    ],
    [
      [0, -4.8],
      [1.35, -5.35],
      [2.6, -5.6],
    ],
    [
      [0, -4.8],
      [-1.35, -5.2],
      [-2.6, -5.1],
    ],
    [
      [0.05, -3],
      [1.75, -3.1],
      [3.5, -3.5],
    ],
    [
      [-0.05, -3],
      [-1.75, -2.9],
      [-3.5, -3.1],
    ],
  ],
  handstand: [
    [[0.1, -1.15]],
    [
      [0, -1.9],
      [0.1, -2.9],
      [0, -3.8],
    ],
    [
      [0.1, -1.8],
      [0.2, -0.9],
      [0.25, 0],
    ],
    [
      [-0.1, -1.8],
      [-0.2, -0.9],
      [-0.25, 0],
    ],
    [
      [0, -3.9],
      [0.9, -5.4],
      [2, -6.7],
    ],
    [
      [0, -3.9],
      [-0.9, -5.4],
      [-1.9, -6.8],
    ],
  ],
  bridge: [
    [[-1.55, -1.55]],
    [
      [-1.4, -2.2],
      [-0.4, -3],
      [0.7, -2.9],
    ],
    [
      [-1.4, -2.2],
      [-1.85, -1.1],
      [-1.9, 0],
    ],
    [
      [-1.5, -2.2],
      [-2.1, -1.1],
      [-2.2, 0],
    ],
    [
      [0.8, -2.8],
      [1.75, -1.6],
      [1.7, 0],
    ],
    [
      [0.7, -3],
      [1.4, -4.8],
      [1.9, -6.5],
    ],
  ],
  salute: [
    [[0, -6.3]],
    [
      [0, -5.6],
      [0.02, -4.6],
      [0, -3.7],
    ],
    [
      [0.35, -5.5],
      [0.95, -6.6],
      [1.2, -7.9],
    ],
    [
      [-0.35, -5.5],
      [-0.95, -6.6],
      [-1.2, -7.9],
    ],
    [
      [0.15, -3.6],
      [0.15, -1.8],
      [0.12, 0],
    ],
    [
      [-0.15, -3.6],
      [-0.15, -1.8],
      [-0.14, 0],
    ],
  ],
} as const satisfies Record<string, readonly (readonly (readonly [number, number])[])[]>

function photograph(c: Pen, [x, y, w, h]: Patch, seed: number, draw: (c: Pen) => void, caption: string) {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.fillStyle = '#e9e1cc'
  c.fillRect(x, y, w, h)
  const m = w * 0.055,
    foot = h * 0.12
  c.beginPath()
  c.rect(x + m, y + m, w - m * 2, h - m - foot)
  c.clip()
  const g = c.createRadialGradient(x + w * 0.62, y + h * 0.3, 10, x + w / 2, y + h / 2, h * 0.8)
  g.addColorStop(0, '#cbbfa5')
  g.addColorStop(0.5, '#8d8069')
  g.addColorStop(1, '#3f372b')
  c.fillStyle = g
  c.fillRect(x, y, w, h)
  // Bleachers out of focus, and a floor.
  for (let i = 0; i < 70; i++) {
    const r = Math.sin(seed * 91 + i * 12.9898) * 43758.5453
    const n = r - Math.floor(r)
    c.fillStyle = i % 2 ? 'rgba(40,33,25,.16)' : 'rgba(231,217,186,.13)'
    c.beginPath()
    c.arc(x + n * w, y + h * (0.16 + 0.32 * ((i * 0.618) % 1)), w * 0.028, 0, 7)
    c.fill()
  }
  c.fillStyle = 'rgba(52,43,32,.55)'
  c.fillRect(x, y + h * 0.77, w, h)
  draw(c)
  c.restore()
  c.fillStyle = '#4a3f30'
  c.font = `italic 500 ${Math.round(h * 0.052)}px ${sans}`
  c.textAlign = 'center'
  c.fillText(caption, x + w / 2, y + h - h * 0.04)
}

export function printSheet() {
  const page = document.createElement('canvas')
  page.width = page.height = size
  const c = page.getContext('2d')!
  c.fillStyle = '#d8cfba'
  c.fillRect(0, 0, size, size)
  const cloth = ([x, y, w, h]: Patch, field: string, ink: string, text: string) => {
    c.fillStyle = field
    c.fillRect(x, y, w, h)
    c.fillStyle = ink
    c.fillRect(x, y + 9, w, 5)
    c.fillRect(x, y + h - 14, w, 5)
    c.font = `700 ${h * 0.64}px ${sans}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.letterSpacing = '10px'
    c.fillText(text, x + w / 2, y + h * 0.54, w * 0.95)
    c.letterSpacing = '0px'
    c.textBaseline = 'alphabetic'
  }
  cloth(patches.motto, '#8c2a25', '#f3e6c8', 'ECHILIBRU  ·  RĂBDARE  ·  CRETĂ')
  cloth(patches.youth, '#23497f', '#f3e6c8', 'TINEREȚE  ·  SPORT  ·  SĂNĂTATE')
  // Scoreboard face.
  {
    const [x, y, w, h] = patches.face
    c.fillStyle = '#14191a'
    c.fillRect(x, y, w, h)
    c.strokeStyle = '#6f7a76'
    c.lineWidth = 6
    c.strokeRect(x + 14, y + 14, w - 28, h - 28)
    c.fillStyle = '#e9dfc4'
    c.textAlign = 'left'
    c.font = `600 62px ${sans}`
    c.fillText('BÂRNĂ', x + 48, y + 84)
    c.textAlign = 'right'
    c.fillText('NOTA', x + w - 48, y + 84)
    c.font = `500 25px ${sans}`
    c.fillStyle = '#a9a48f'
    c.fillText('TABELĂ ELECTRONICĂ  ·  TIP 3 CIFRE  ·  1971', x + w - 48, y + h - 36)
    c.textAlign = 'left'
    c.fillText('NU SE LOVEȘTE CU MINGEA', x + 48, y + h - 36)
  }
  const plate = ([x, y, w, h]: Patch, lines: string[], ink = '#8c2a25') => {
    c.fillStyle = '#efe7d2'
    c.fillRect(x, y, w, h)
    c.strokeStyle = ink
    c.lineWidth = 9
    c.strokeRect(x + 12, y + 12, w - 24, h - 24)
    c.fillStyle = ink
    c.textAlign = 'center'
    lines.forEach((s, i) => {
      c.font = `700 ${h * 0.24}px ${sans}`
      c.fillText(s, x + w / 2, y + h * (0.3 + 0.27 * i), w * 0.82)
    })
  }
  plate(patches.smoke, ['FUMATUL', 'OPRIT.', 'SALTUL, NU.'])
  plate(patches.shoes, ['PANTOFII', 'DE STRADĂ', 'LA UȘĂ'], '#23497f')
  {
    const [x, y, w, h] = patches.hours
    c.fillStyle = '#efe7d2'
    c.fillRect(x, y, w, h)
    c.fillStyle = '#2b2a26'
    c.textAlign = 'center'
    c.font = `700 42px ${sans}`
    c.fillText('ORAR 1989', x + w / 2, y + 56)
    c.textAlign = 'left'
    c.font = `500 25px ${sans}`
    const rows = [
      '07 · Încălzire',
      '08 · Bârnă',
      '10 · Bârnă',
      '12 · Bârnă',
      '13 · Pauză (creta stă)',
      '14 · Paralele',
      '16 · Sol, cu pian',
      '18 · Bârnă, că n-a ieșit',
      '20 · Se stinge lumina',
      '    la toată lumea',
    ]
    rows.forEach((s, i) => c.fillText(s, x + 26, y + 108 + i * 38, w - 40))
  }
  const g = (name: keyof typeof figures, x: number, y: number, s: number, ink = '#1f1912') =>
    gymnast(c, x, y, s, figures[name], ink)
  const line = (x0: number, y: number, x1: number, t: number) => {
    c.fillStyle = '#1f1912'
    c.fillRect(x0, y, x1 - x0, t)
  }
  const shot = (name: Print, seed: number, draw: () => void, caption: string) =>
    photograph(c, patches[name], seed, draw, caption)
  shot('stretch', 1, () => (line(0, 1066, 300, 9), g('scale', 150, 1066, 27)), 'Cumpănă, 1971')
  shot('leap', 2, () => (line(304, 1096, 604, 9), g('leap', 452, 1066, 28)), 'Săritură, 1974')
  shot('stand', 3, () => (line(608, 1096, 908, 9), g('handstand', 758, 1096, 34)), 'Stând în mâini')
  shot('bridge', 4, () => (line(912, 1096, 1212, 9), g('bridge', 1064, 1096, 32)), 'Pod, Cupa Orașelor')
  shot('swing', 5, () => (line(1216, 1106, 1516, 5), g('salute', 1366, 1106, 33)), 'Salutul de la final')
  shot(
    'squad',
    6,
    () => {
      for (let i = 0; i < 8; i++) g('salute', 76 + i * 70, 1530, 27 + (i % 3) * 1.6, i % 2 ? '#2a221a' : '#1f1912')
    },
    'Lotul, după ce a prins ultimul tramvai'
  )
  for (const [name, title] of [
    ['cup', 'CUPA ORAȘELOR'],
    ['diploma', 'DIPLOMĂ'],
  ] as const) {
    const [x, y, w, h] = patches[name]
    c.fillStyle = '#efe5c9'
    c.fillRect(x, y, w, h)
    c.strokeStyle = '#a4813c'
    c.lineWidth = 7
    c.strokeRect(x + 14, y + 14, w - 28, h - 28)
    c.fillStyle = '#7d2a24'
    c.textAlign = 'center'
    c.font = `700 50px ${sans}`
    c.fillText(title, x + w / 2, y + 90)
    c.fillStyle = '#4a4032'
    c.font = `italic 500 27px ${sans}`
    for (let i = 0; i < 3; i++)
      c.fillText(
        ['pentru locul întâi la bârnă', 'și pentru ordine la vestiar', 'Secția de gimnastică'][i],
        x + w / 2,
        y + 142 + i * 40
      )
  }
  {
    const [x, y, w, h] = patches.pennant
    c.fillStyle = '#23497f'
    c.fillRect(x, y, w, h)
    c.fillStyle = '#e0b04a'
    c.fillRect(x, y, w, 22)
    g('salute', x + w / 2, y + 330, 32, '#f0e4c6')
    c.fillStyle = '#c23a32'
    c.fillRect(x, y + h - 60, w, 20)
  }
  // Three judges, as many as could be found on a Sunday.
  judges.forEach(({ note }, i) => {
    const [x, y, w, h] = patches[(['judge1', 'judge2', 'judge3'] as const)[i]]
    c.fillStyle = '#f1e9d3'
    c.fillRect(x, y, w, h)
    c.fillStyle = '#7d2a24'
    c.textAlign = 'center'
    c.font = `800 76px ${sans}`
    c.fillText('ARBITRU ' + (i + 1), x + w / 2, y + 82)
    c.fillStyle = '#2b2a26'
    c.font = `600 38px ${sans}`
    c.fillText(note, x + w / 2, y + 132, w * 0.92)
  })
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  map.name = 'Sala de gimnastică · tipărituri'
  return map
}

/** Banners, photographs, pennants and house rules. `frame` takes the wood. */
export function hang(c: Craft, frame: Craft) {
  const sheet = (name: Print, w: number, h: number, bottom: number, sag = 0) => {
    const uv = uvOf(name)
    c.sheet(
      sag ? 40 : 1,
      sag ? 3 : 1,
      (u, v) => [
        (u - 0.5) * w,
        bottom + v * h + (sag ? (v - 1) * 0.02 * Math.sin(u * 25) : 0),
        0.03 + (sag ? sag * (1 - v) * (0.5 + 0.5 * Math.sin(u * 44)) : 0),
      ],
      0xffffff,
      1,
      uv
    )
  }
  const photo = (name: Print, w: number, h: number, middle: number) => {
    c.of(stuff.paint, 0.55)
    sheet(name, w, h, middle - h / 2)
    frame.of(stuff.wood, 0.5)
    for (const s of [-1, 1]) {
      frame.box((s * (w + 0.05)) / 2, middle, 0.03, 0.05, h + 0.1, 0.05, 0x4a2f1c, 'k', 0.01)
      frame.box(0, middle + (s * (h + 0.05)) / 2, 0.03, w, 0.05, 0.05, 0x4a2f1c, 'klr', 0.01)
    }
  }
  const place = (x: number, z: number, yaw: number) => {
    c.at(x, 0, z, yaw)
    frame.at(x, 0, z, yaw)
  }
  c.of(stuff.cloth, 0)
  place(hall.x + 6, south - 0.02, Math.PI)
  sheet('motto', 14, 1.2, 5.1, 0.07)
  place(east - 0.02, hall.z + 1, -Math.PI / 2)
  c.of(stuff.cloth, 0)
  sheet('youth', 14, 1.2, 6.2, 0.07)
  // Period photographs in a row at eye height on the way in.
  const row: [Print, number, number][] = [
    ['stretch', 0.99, 1.32],
    ['leap', 0.99, 1.32],
    ['squad', 2.06, 1.35],
    ['stand', 0.99, 1.32],
    ['bridge', 0.99, 1.32],
    ['swing', 0.99, 1.32],
  ]
  let z = -300.6
  for (const [name, w, h] of row) {
    z -= w / 2
    place(west + 0.005, z, Math.PI / 2)
    photo(name, w, h, 2.86)
    z -= w / 2 + 0.36
  }
  place(west + 0.005, -293.6, Math.PI / 2)
  photo('hours', 0.68, 0.96, 1.9)
  place(west + 0.005, -292.2, Math.PI / 2)
  photo('cup', 0.84, 0.6, 2.05)
  place(west + 0.005, -291, Math.PI / 2)
  photo('diploma', 0.84, 0.6, 2.05)
  for (const [name, at] of [
    ['smoke', -289.6],
    ['shoes', -294.8],
  ] as const) {
    place(west + 0.005, at, Math.PI / 2)
    c.of(stuff.paint, 0.4)
    sheet(name, 0.62, 0.47, 2.2)
  }
  for (let i = 0; i < 7; i++) {
    place(1100.5 + i * 2.4, south - 0.04, Math.PI)
    c.of(stuff.cloth, 0)
    sheet('pennant', 0.62, 1.02, 3.1, 0.03)
  }
  c.at()
  const desk = apparatus.judges
  // Cards against the windows would read as slates: these carry their own light.
  c.of(stuff.glow, 0)
  ;(['judge1', 'judge2', 'judge3'] as const).forEach((name, i) => {
    const px = desk.x + (i - 1) * 1.4,
      y = 0.768,
      z = desk.z + 0.302
    c.quad(
      [px - 0.17, y, z + 0.045],
      [px + 0.17, y, z + 0.045],
      [px + 0.17, y + 0.125, z],
      [px - 0.17, y + 0.125, z],
      0xb5ada0,
      1,
      uvOf(name)
    )
  })
  c.at()
  frame.at()
  return apparatus
}

export const boardPlace = { x: west + 0.36, y: 6.15, z: -304.4, w: 5.6, h: 2.3 } as const
export function boardCase(c: Craft, print: Craft) {
  const { x, y, z, w, h } = boardPlace
  c.at(x, 0, z, Math.PI / 2)
  print.at(x, 0, z, Math.PI / 2)
  c.of(stuff.paint, 0.4)
  c.box(0, y, -0.19, w + 0.16, h + 0.16, 0.36, 0x2d3532, 'k', 0.03)
  for (const s of [-1, 1]) c.box(s * w * 0.36, y + h / 2 + 0.5, -0.24, 0.07, 1.1, 0.07, 0x2d3532, 'tb', 0.01)
  // A hood keeps the low sun off the lamps.
  c.box(0, y + h / 2 + 0.1, 0.12, w + 0.16, 0.03, 0.4, 0x2d3532, 'k', 0.008)
  print.of(stuff.paint, 0.35)
  print.quad(
    [-w / 2, y - h / 2, 0],
    [w / 2, y - h / 2, 0],
    [w / 2, y + h / 2, 0],
    [-w / 2, y + h / 2, 0],
    0xffffff,
    1,
    uvOf('face')
  )
  c.at()
  print.at()
}

const glyphs: Record<string, string> = {
  '0': '01110 10001 10001 10001 10001 10001 01110',
  '1': '00100 01100 00100 00100 00100 00100 01110',
  '2': '01110 10001 00001 00110 01000 10000 11111',
  '3': '01110 10001 00001 00110 00001 10001 01110',
  '4': '00010 00110 01010 10010 11111 00010 00010',
  '5': '11111 10000 11110 00001 00001 10001 01110',
  '6': '01110 10000 10000 11110 10001 10001 01110',
  '7': '11111 00001 00010 00100 01000 01000 01000',
  '8': '01110 10001 10001 01110 10001 10001 01110',
  '9': '01110 10001 10001 01111 00001 00001 01110',
  '-': '00000 00000 00000 11111 00000 00000 00000',
}
/** Three digits of small filament lamps. Two have been dead since the spring,
 * in corners where no figure turns into another. */
export function digits() {
  const page = document.createElement('canvas')
  page.width = 768
  page.height = 320
  const c = page.getContext('2d')!
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const { x, y, z, w, h } = boardPlace
  const m = new T.MeshBasicMaterial({
    map,
    transparent: true,
    blending: T.CustomBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
  m.blendSrc = m.blendDst = T.OneFactor
  m.blendSrcAlpha = T.ZeroFactor
  m.blendDstAlpha = T.OneFactor
  m.color.setRGB(2.3, 2.1, 1.7)
  m.name = 'Sala de gimnastică · cifre'
  const mesh = new T.Mesh(new T.PlaneGeometry(w * 0.72, h * 0.62), m)
  mesh.position.set(x + 0.012, y - 0.03, z)
  mesh.rotation.y = Math.PI / 2
  mesh.name = m.name
  let shown = ''
  return {
    mesh,
    show(text: string) {
      if (text === shown) return
      shown = text
      c.fillStyle = '#000'
      c.fillRect(0, 0, 768, 320)
      const pitch = 40,
        chars = text.replace('.', '')
      for (let i = 0; i < 3; i++) {
        const rows = (glyphs[chars[i]] ?? glyphs['-']).split(' ')
        const left = 26 + i * 246 + (i ? 14 : 0)
        for (let j = 0; j < 7; j++)
          for (let k = 0; k < 5; k++) {
            const px = left + k * pitch + 12,
              py = 24 + j * pitch + 12
            const dead = (i === 2 && j === 6 && k === 4) || (i === 0 && j === 0 && k === 0)
            const on = rows[j][k] === '1'
            const g = c.createRadialGradient(px, py, 1, px, py, on ? 25 : 12)
            if (on && !dead) {
              g.addColorStop(0, '#fff2cf')
              g.addColorStop(0.32, '#ffb04a')
              g.addColorStop(0.6, 'rgba(200,80,10,.3)')
              g.addColorStop(1, 'rgba(120,30,0,0)')
            } else {
              g.addColorStop(0, '#1d1a15')
              g.addColorStop(0.8, '#100e0b')
              g.addColorStop(1, 'rgba(0,0,0,0)')
            }
            c.fillStyle = g
            c.fillRect(px - 26, py - 26, 52, 52)
          }
      }
      if (text.includes('.')) {
        const g = c.createRadialGradient(258, 278, 1, 258, 278, 27)
        g.addColorStop(0, '#fff2cf')
        g.addColorStop(0.35, '#ffb04a')
        g.addColorStop(1, 'rgba(120,30,0,0)')
        c.fillStyle = g
        c.fillRect(230, 250, 56, 56)
      }
      map.needsUpdate = true
    },
  }
}

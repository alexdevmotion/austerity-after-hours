import * as T from 'three'
import { clamp, tau } from './fabrication.ts'
import { Sport, W124, type Profile } from './profiles.ts'

type Dash = Pick<Profile, 'style'> &
  Partial<Pick<Profile, 'taxi' | 'modern' | 'small' | 'vintage' | 'club' | 'pickup'>>

const lettering = [
  'DACIA   1300',
  'DACIA   1310   B',
  'OLTCIT   CLUB',
  'NOVA   GTi',
  'DAEWOO   CIELO',
  '1325   LIBERTA',
  'DACIA   1304',
  'DAEWOO   TICO',
  'DACIA   1300',
  'DAC',
  'ROMAN',
  'LĂSTUN  500',
  'TRABANT   601',
  'DACIA   LOGAN',
  'ВОЛГА   24',
  'ARO   244',
  'DACIA   SPORT',
  'ЛАДА    ВФТС',
  'RENAULT   5   turbo',
  '500   E',
  'M   TECHNIK',
  '911   turbo',
]
const illumination = [
  '#ffe9ae',
  '#c9edc9',
  '#ffb460',
  '#d7ecac',
  '#accfdd',
  '#c2eaae',
  '#f5d496',
  '#bfe9e8',
  '#ffe6bc',
  '#eeeecc',
  '#deb978',
  '#e6fb9b',
  '#d5ecb8',
  '#ffab54',
  '#e9d8a4',
  '#ffd792',
  '#ffdf9a',
  '#e5f7c4',
  '#ff9039',
  '#ffce88',
  '#ff8134',
  '#fff5db',
]
const tile = {
  speed: [0, 0, 320, 320],
  tach: [320, 0, 320, 320],
  fuel: [640, 0, 320, 320],
  badge: [0, 320, 450, 72],
  radio: [0, 392, 450, 120],
  meter: [450, 320, 260, 90],
  pass: [710, 320, 314, 102],
  hazard: [960, 0, 64, 64],
  mot: [960, 64, 64, 64],
  heater: [450, 422, 496, 90],
} as const

const competitionScales = [200, 200, 240, 260, 260, 300]
export const tachScale = (p: Dash) => (p.style >= Sport && p.style !== W124 ? 8000 : 7000)
export const dialScale = (p: Dash) =>
  p.style >= Sport
    ? competitionScales[p.style - Sport]
    : p.style === 11 || p.style === 12
      ? 120
      : p.style === 13
        ? 200
        : p.taxi
          ? 220
          : p.modern
            ? 180
            : p.small
              ? 140
              : 160
export const dialAngle = (fraction: number) => Math.PI * (1.22 - 1.44 * clamp(fraction))

/** One atlas of printed parts per dashboard. Only the two sprung needles move. */
function print(p: Dash) {
  if (typeof document === 'undefined') return null
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 512
  const pen = sheet.getContext('2d')!
  const ink = illumination[p.style],
    ember = p.club ? '#f84d20' : '#ff6238'
  function fill(color: string, x: number, y: number, w: number, h: number) {
    pen.fillStyle = color
    pen.fillRect(x, y, w, h)
  }
  function line(color: string, x: number, y: number, a: number, b: number, width = 2) {
    pen.strokeStyle = color
    pen.lineWidth = width
    pen.beginPath()
    pen.moveTo(x, y)
    pen.lineTo(a, b)
    pen.stroke()
  }
  function text(
    str: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    font = 'Arial, sans-serif',
    weight = 'bold'
  ) {
    pen.font = weight + ' ' + size + 'px ' + font
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillStyle = color
    pen.fillText(str, x, y)
  }
  function arc(radius: number, start: number, end: number, color: string, w = 3) {
    pen.strokeStyle = color
    pen.lineWidth = w
    pen.beginPath()
    pen.arc(0, 0, radius, -dialAngle(start), -dialAngle(end))
    pen.stroke()
  }
  fill('#0d1010', 0, 0, sheet.width, sheet.height)
  for (let id = 0; id < 3; id++) {
    pen.save()
    pen.translate(160 + id * 320, 160)
    const shade = pen.createRadialGradient(0, -90, 0, 0, -12, 158)
    shade.addColorStop(
      0,
      p.style === 12
        ? '#43473b'
        : p.style === 14
          ? '#41423e'
          : p.vintage
            ? '#454137'
            : p.club
              ? '#493324'
              : '#303e44'
    )
    shade.addColorStop(0.9, p.vintage ? '#191915' : '#15191c')
    shade.addColorStop(1, '#080a0b')
    pen.fillStyle = shade
    pen.fillRect(-160, -160, 320, 320)
    if (id === 2) {
      for (const s of [-1, 1]) {
        pen.save()
        pen.translate(0, s * 21)
        if (s > 0) pen.scale(1, -1)
        arc(115, 0.268, 0.732, ink, 4)
        arc(115, s < 0 ? 0.65 : 0.268, s < 0 ? 0.731 : 0.35, ember, 9)
        for (let i = 0; i < 9; i++) {
          const a = dialAngle(0.268 + (0.464 * i) / 8),
            x = Math.cos(a),
            y = -Math.sin(a)
          line(ink, x * 117, y * 117, x * (i % 4 ? 106 : 99), y * (i % 4 ? 106 : 99), i % 4 ? 3 : 6)
        }
        line('#f67d37', 0, 0, s < 0 ? 21 : 53, -97, 8)
        pen.restore()
      }
      text('C            H', 0, -43, 26)
      text('E            F', 0, 43, 26)
      fill('#0b0c0b', -100, -24, 200, 48)
      for (let i = 0; i < 4; i++) fill(['#a04534', '#ffbd5c', '#6c8c69', '#486979'][i], -90 + i * 48, -10, 32, 20)
    } else {
      const dash = id === 0 ? dialScale(p) / 20 : tachScale(p) / 1000
      const limit = p.style >= Sport ? (p.style === W124 ? 6 : 6.75) / dash : 5.5 / 7
      arc(146, 0, 1, ink, p.club ? 6 : 2)
      if (id === 1) arc(142, limit, 1, ember, 15)
      for (let i = 0; i <= dash * 4; i++) {
        const fraction = i / (dash * 4)
        const a = dialAngle(fraction),
          x = Math.cos(a),
          y = -Math.sin(a),
          minor = i % 4 !== 0
        const hue = id === 1 && fraction > limit ? ember : ink
        const r = minor ? (i % 2 ? 135 : 129) : 121
        line(hue, x * r, y * r, x * 144, y * 144, minor ? 2.8 : 5.5)
        if (!minor && (dash <= 11 || i % 8 === 0 || fraction === 1))
          text(String(i * (id === 0 ? 5 : 0.25)), x * 99, y * 99 + 1, id === 0 ? (dash > 11 ? 19 : 24) : 29, hue)
      }
      text(id === 0 ? 'km/h' : 'x1000', 0, -34, 19)
      if (id === 0) {
        fill('#070805', -61, 34, 122, 33)
        const digits =
          p.style >= Sport
            ? ['221289', '010589', '050500', '000002', '201989', '009309'][p.style - Sport]
            : p.style === 11
              ? '005001'
              : p.style === 12
                ? '060101'
                : p.style === 13
                  ? '481960'
                  : p.style === 14
                    ? '124824'
                    : p.vintage
                      ? '874261'
                      : p.taxi
                        ? '605184'
                        : '148750'
        for (let i = 0; i < 6; i++) {
          const x = -50 + i * 20
          fill(i === 5 ? '#cebb94' : '#323331', x - 9, 36, 18, 29)
          text(digits[i], x, 52, 22, i === 5 ? '#25261f' : '#e9dfbc', 'monospace')
        }
        text('km', 0, 85, 15)
      } else {
        text('rpm', 0, 46, 22)
        fill('#2d3727', -28, 77, 56, 19)
        fill('#c9e8a4', -15, 84, 30, 5)
      }
      for (const s of [-1, 1]) {
        fill('#675f4b', s * 44 - 4, 9, 8, 7)
        line('#101213', s * 44 - 2, 14, s * 44 + 2, 10, 2)
      }
    }
    const lens = pen.createLinearGradient(-40, -140, 40, 130)
    lens.addColorStop(0, 'rgba(249,231,173,.14)')
    lens.addColorStop(0.36, 'rgba(215,217,220,.012)')
    lens.addColorStop(0.37, 'rgba(30,40,32,.01)')
    lens.addColorStop(1, 'rgba(10,8,6,.12)')
    pen.fillStyle = lens
    pen.fillRect(-160, -160, 320, 320)
    pen.restore()
  }
  pen.save()
  pen.translate(992, 96)
  fill('#ad9972', -32, -32, 64, 64)
  pen.fillStyle = p.pickup ? '#7d422f' : '#305054'
  pen.beginPath()
  pen.arc(0, 0, 28, 0, tau)
  pen.fill()
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * tau
    line('#d4c194', Math.cos(a) * 21, Math.sin(a) * 21, Math.cos(a) * 26, Math.sin(a) * 26, 2)
  }
  text('I T P', 0, -9, 10, '#e1ddc2')
  text(String(92 + (p.style % 4)), 0, 6, 20, '#ebdfb6')
  pen.restore()
  fill('#231f1c', 0, 320, 450, 72)
  text(
    lettering[p.style],
    224,
    359,
    p.club ? 49 : 43,
    '#e1d6b7',
    p.vintage ? 'serif' : 'Arial, sans-serif',
    p.club ? 'italic bold' : 'bold'
  )
  fill('#151917', 0, 392, 450, 120)
  if (p.modern || p.small || p.pickup) {
    fill('#162822', 15, 402, 420, 100)
    text('FM   98.3', 178, 458, 68, ink, 'monospace')
    text('STEREO', 369, 436, 21)
    for (let i = 0; i < 7; i++) fill(ink, 323 + i * 14, 483 - (i % 4) * 6, 7, 5 + (i % 4) * 6)
  } else {
    text('RADIO     BUCUREȘTI', 224, 412, 21)
    for (let j = 0; j <= 60; j++) fill(ink, 16 + j * 6.92, 434, j % 5 === 0 ? 4 : 2, j % 5 === 0 ? 28 : 12)
    for (let i = 0; i <= 10; i++) text(String(88 + 2 * i), 20 + 41 * i, 482, 20)
    fill('#ee5b34', 213, 400, 5, 106)
  }
  fill('#170f0b', 450, 320, 260, 90)
  text('2.49', 548, 370, 71, '#ff912a', 'monospace')
  text('LEI', 669, 352, 25, '#ffc980')
  text('/km', 669, 381, 23, '#ffc980')
  fill('#c8b991', 710, 320, 314, 102)
  fill('#9c3325', 718, 330, 43, 82)
  text('B', 739, 374, 37, '#e1d2b1')
  text('AFI  PARK  1', 891, 352, 35, '#322b22', 'monospace')
  text('ACCES   •   1989', 887, 393, 24, '#70513b', 'monospace')
  const cards: Record<number, [string, string, string]> = {
    11: ['ÎMPINGEȚI', 'DOAR LA DEAL', '#93301d'],
    12: ['FĂRĂ PLOAIE', 'GARANȚIE DDR', '#30565c'],
    13: ['RESPINS', 'LIPSEȘTE ȘINA', '#a42e25'],
    14: ['PROTOCOL', 'FĂRĂ COADĂ', '#84201f'],
    16: ['ETAPA 89', 'PITEȘTI — AFI', '#9d2020'],
    17: ['LOCUL I', 'DECIZIE C.A.E.R.', '#183d7d'],
    18: ['2 KG CAFEA', 'VAMĂ • CADOU', '#ab3824'],
    19: ['CABINET 2', 'ACCES SPECIAL', '#77272a'],
    20: ['TRANZIȚIA', 'CAPITAL 200 LEI', '#1b395c'],
    21: ['TREIERAT', 'C.A.P. COTROCENI', '#6c4a24'],
  }
  const card = cards[p.style]
  if (card) {
    const [title, subtitle, c] = card
    fill('#e0d2ae', 710, 320, 314, 102)
    fill(c, 717, 327, 300, 51)
    text(title, 867, 355, 36, '#eee7cc', 'monospace')
    text(subtitle, 867, 399, 26, '#48291b', 'monospace')
  }
  fill('#a32117', 960, 0, 64, 64)
  line('#ffe1b5', 972, 50, 992, 13, 5)
  line('#ffe1b5', 992, 13, 1012, 50, 5)
  line('#ffe1b5', 970, 50, 1014, 50, 5)
  for (let i = 0; i < 26; i++) fill(i < 13 ? '#5788a8' : '#c34527', 466 + 18 * i, 448, 11, 14)
  text('0       1       2       3       4', 697, 485, 26, '#d7c6a9')
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

const paint = new Map<number, T.MeshBasicMaterial>()
export function instruments(p: Dash) {
  const vertices: number[] = [],
    uv: number[] = [],
    triangles: number[] = []
  return {
    decal(
      key: keyof typeof tile,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      circle = false,
      rake = 0
    ) {
      const [u, v, s, t] = tile[key]
      const start = vertices.length / 3,
        segments = circle ? 48 : 4
      function add(a: number, b: number) {
        vertices.push(x + a * w, y + b * h * Math.cos(rake), z + b * h * Math.sin(rake))
        uv.push((u + 2 + (0.5 + a) * (s - 4)) / 1024, 1 - (v + 2 + (0.5 - b) * (t - 4)) / 512)
      }
      add(0, 0)
      for (let i = 0; i < segments; i++) {
        const a = (tau * i) / segments
        if (circle) add(0.5 * Math.cos(a), 0.5 * Math.sin(a))
        else add(i === 0 || i === 3 ? -0.5 : 0.5, i < 2 ? -0.5 : 0.5)
        triangles.push(start, start + 1 + i, start + 1 + ((i + 1) % segments))
      }
    },
    finish() {
      let pigment = paint.get(p.style)
      if (!pigment) {
        pigment = new T.MeshBasicMaterial({ map: print(p), side: T.DoubleSide })
        paint.set(p.style, pigment)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.setIndex(triangles)
      const model = new T.Mesh(g, pigment)
      model.name = 'Dial faces and fascia printing'
      return model
    },
  }
}

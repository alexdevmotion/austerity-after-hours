import * as T from 'three'
import { trainBenches, trainCabDoors } from './train-layout.ts'

const width = 2048,
  height = 1024
type Rect = [number, number, number, number]
const route: Rect = [4, 4, 2040, 158]
const builder: Rect = [4, 169, 624, 351]
const travel: Rect = [636, 169, 454, 578]
const books: Rect = [1098, 169, 454, 578]
const rules: Rect = [1560, 169, 480, 578]
const north: Rect = [4, 528, 624, 111]
const south: Rect = [4, 647, 624, 111]
const metro: Rect = [4, 769, 222, 141]
const warning: Rect = [636, 757, 1012, 86]
const privateDoor: Rect = [636, 851, 547, 70]
const alarm: Rect = [1192, 851, 456, 73]
const noSmoking: Rect = [1656, 757, 178, 177]
const speedometer: Rect = [1840, 757, 200, 176]
const landing: Rect = [636, 931, 1012, 84]
const serial = (n: number): Rect => [233 + Math.floor(n / 4) * 198, 767 + (n % 4) * 63, 189, 56]
const id = (n: number) => [168, 179, 151, 163][n >> 1] + (n % 2 ? ' B' : ' A')

const paper = '#ecdfbc',
  black = '#15282c',
  red = '#b22e1f',
  blue = '#215466',
  gold = '#e99f48',
  white = '#fff4d5'

/** One shared print sheet for all eight carriages. Lettering is drawn to the
 * sheet in its reading direction, even on the reverse half of a paired unit. */
function printSheet() {
  if (typeof document === 'undefined') return new T.Texture()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const p = canvas.getContext('2d')!
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    p.fillStyle = color
    p.fillRect(x, y, w, h)
  }
  const dot = (color: string, x: number, y: number, r: number) => {
    p.fillStyle = color
    p.beginPath()
    p.arc(x, y, r, 0, 2 * Math.PI)
    p.fill()
  }
  const polygon = (color: string, ...points: number[]) => {
    p.fillStyle = color
    p.beginPath()
    for (let i = 0; i < points.length; i += 2) p.lineTo(points[i], points[i + 1])
    p.closePath()
    p.fill()
  }
  const type = (
    text: string,
    x: number,
    y: number,
    size: number,
    color = black,
    max = 2048,
    weight = 700,
    font = '"Barlow Condensed", "Arial Narrow", sans-serif'
  ) => {
    p.fillStyle = color
    p.font = weight + ' ' + size + 'px ' + font
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.fillText(text, x, y, max)
  }
  const tile = ([x, y, w, h]: Rect, bg: string | undefined, render: (w: number, h: number) => void) => {
    p.save()
    p.translate(x, y)
    p.beginPath()
    p.rect(0, 0, w, h)
    p.clip()
    if (bg) rect(bg, 0, 0, w, h)
    render(w, h)
    p.restore()
  }
  const mark = (x: number, y: number, w: number, color: string) => {
    const l = w / 222
    p.save()
    p.translate(x, y)
    p.scale(l, l)
    polygon(
      color,
      0,
      141,
      0,
      0,
      51,
      0,
      89,
      61,
      89,
      0,
      140,
      0,
      222,
      141,
      171,
      141,
      133,
      77,
      133,
      141,
      86,
      141,
      45,
      77,
      45,
      141
    )
    p.restore()
  }
  tile(metro, undefined, (w) => mark(0, 0, w, white))
  tile(route, paper, (w, h) => {
    rect(black, 0, 0, w, 6)
    rect(black, 0, h - 6, w, 6)
    rect(black, 0, 0, 161, h)
    mark(11, 23, 70, paper)
    type('II', 119, 50, 59, gold, 46)
    type('MAGISTRALA', 80, 106, 23, paper, 138)
    const stops = [
      'Pipera',
      'Aurel Vlaicu',
      'Aviatorilor',
      'Piața Victoriei',
      'Piața Romană',
      'Universitate',
      'Piața Unirii II',
      'Tineretului',
      'Pieptănari',
      'C. Brâncoveanu',
      'Piața Sudului',
      'Apărătorii Patriei',
      'I.M.G.B.',
      'Depoul I.M.G.B.',
    ]
    const x0 = 234,
      x1 = w - 113
    rect(red, x0, h / 2 - 7, x1 - x0, 14)
    stops.forEach((name, i) => {
      const x = x0 + ((x1 - x0) * i) / (stops.length - 1)
      const transfer = i === 3 || i === 6
      const terminal = i === 0 || i === 13
      const s = i % 2 === 0 ? -1 : 1
      rect(black, x - 2, h * 0.5 + (s > 0 ? 0 : -27), 4, 27)
      dot(transfer ? blue : black, x, h * 0.5, transfer ? 21 : 15)
      dot(transfer ? gold : paper, x, h * 0.5, transfer ? 13 : 8)
      type(name, x, h * 0.5 + s * 46, 30, terminal ? red : black, terminal ? 206 : 242, terminal ? 800 : 700)
    })
    for (const x of [178, w - 17]) for (const y of [15, h - 15]) dot('#675e43', x, y, 4)
  })
  tile(builder, '#332c20', (w, h) => {
    rect('#bfa05e', 5, 5, w - 10, h - 10)
    rect(black, 14, 14, w - 28, h - 28)
    rect('#d3b373', 18, 18, w - 36, h - 36)
    const color = '#302322'
    type('ÎNTREPRINDEREA DE VAGOANE', w / 2, 53, 35, color, w - 98)
    type('ARAD', w / 2, 117, 84, color, w - 117, 800)
    for (const a of [-1, 1])
      for (let i = 0; i < 4; i++) rect(color, w * 0.5 + a * 175 - (64 - 7 * i) / 2, 98 + 13 * i, 64 - 7 * i, 7)
    rect(color, 53, 168, w - 106, 4)
    type('R A M Ă   E L E C T R I C Ă   D E   M E T R O U', w / 2, 197, 25, color, w - 105)
    type('TIP   I V A     •     750 V     •     ANUL   1986', w / 2, 243, 29, color, w - 87)
    type('R. S.  R O M Â N I A', w / 2, 298, 31, color, w - 102)
    for (const x of [33, w - 33])
      for (const y of [33, h - 33]) {
        dot('#5b493d', x, y, 10)
        dot('#897465', x, y, 7)
        rect(color, x - 6, y - 1, 12, 2)
      }
  })
  tile(travel, paper, (w) => {
    rect(red, 12, 12, w - 24, 320)
    dot(gold, 280, 161, 119)
    for (let i = 0; i < 8; i++) {
      const x = 13 + 55 * i,
        y = 165 + ((i * 47) % 87)
      rect(blue, x, y, 44, 327 - y)
      for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) rect(paper, x + 5 + 12 * k, y + 8 + 15 * j, 6, 9)
    }
    polygon(black, 12, 344, 442, 264, 442, 319, 12, 451)
    polygon(white, 91, 251, 429, 183, 429, 281, 86, 370)
    polygon(red, 88, 320, 429, 241, 429, 257, 88, 346)
    for (let i = 0; i < 7; i++) {
      const x = 105 + i * 47,
        y = 259 - i * 9.5
      polygon(blue, x, y, x + 34, y - 7, x + 34, y + 33, x, y + 40)
    }
    polygon(red, 58, 224, 202, 199, 223, 341, 24, 386)
    polygon(black, 69, 235, 188, 216, 205, 296, 49, 328)
    polygon(blue, 79, 244, 181, 228, 192, 285, 59, 314)
    for (const x of [58, 180]) dot(white, x, 350 - (x - 58) * 0.205, 10)
    type('CU METROUL', w * 0.5, 464, 67, red, w - 43, 800)
    type('prin București', w * 0.5, 525, 44, black, w - 54, 700, 'Georgia, serif')
  })
  tile(books, blue, (w) => {
    rect(gold, 14, 14, w - 28, 8)
    type('O CARTE', w / 2, 93, 104, white, w - 49, 800)
    type('la drum', w / 2, 169, 56, gold, w - 67, 600, 'Georgia, serif')
    dot('#ec5e30', w * 0.5, 355, 152)
    polygon(black, 25, 275, 224, 334, 422, 243, 410, 461, 223, 521, 34, 490)
    polygon(white, 36, 255, 225, 323, 405, 232, 396, 443, 225, 505, 49, 472)
    polygon('#dbbe80', 227, 324, 407, 238, 394, 443, 226, 505)
    polygon(red, 193, 289, 214, 297, 215, 391, 202, 374, 194, 385)
    for (let j = 0; j < 11; j++) {
      const y = 326 + j * 12
      polygon('#97754a', 79, y - 12, 170, y + 16, 170, y + 20, 79, y - 8)
      polygon('#8e683b', 266, y + 10, 369, y - 35, 369, y - 31, 266, y + 14)
    }
    type('CITIȚI  ÎN  FIECARE  ZI', w / 2, 549, 23, white, w - 45)
  })
  tile(rules, paper, (w) => {
    rect(black, 0, 0, w, 102)
    mark(25, 27, 83, white)
    type('CĂLĂTORI !', 288, 53, 48, paper, 300)
    const lines = [
      ['Lăsați liberă', 'trecerea la uși.'],
      ['Oferiți locul', 'persoanelor în vîrstă.'],
      ['În timpul mersului', 'țineți-vă de bare.'],
      ['Păstrați curățenia', 'în vagoane.'],
    ]
    for (const [j, l] of lines.entries()) {
      const y = 154 + 106 * j
      dot(red, 54, y + 9, 27)
      type(String(j + 1), 54, y + 9, 34, white)
      type(l[0], 262, y - 11, 32, black, 331)
      type(l[1], 262, y + 25, 31, black, 340)
      rect('#a89468', 40, y + 58, w - 80, 2)
    }
  })
  for (const [name, box] of [
    ['PIPERA', north],
    ['DEPOUL  I.M.G.B.', south],
  ] as const)
    tile(box, black, (w, h) => {
      type(name, w / 2, h / 2 - 1, 91, '#ffe5a0', w - 50, 800)
      for (let i = 0; i < h; i += 4) rect('rgba(42,34,14,.18)', 0, i, w, 1)
    })
  for (let n = 0; n < 8; n++)
    tile(serial(n), undefined, (w, h) => type(id(n), w / 2, h / 2, 59, '#201e1c', w, 700, 'Arial, sans-serif'))
  tile(warning, paper, (w, h) => {
    for (const x of [39, w - 39]) {
      polygon(red, x - 34, h - 9, x, 8, x + 34, h - 9)
      type('!', x, h * 0.62, 42, white)
    }
    type('ATENȚIE LA ÎNCHIDEREA UȘILOR', w / 2, h / 2, 57, red, w - 167)
  })
  tile(landing, black, (w, h) => {
    type('ÎNTREPRINDEREA DE EXPLOATARE A METROULUI • BUCUREȘTI', w / 2, h / 2, 45, paper, w - 37)
  })
  tile(privateDoor, black, (w, h) => type('ACCESUL INTERZIS', w / 2, h / 2, 51, white, w - 38))
  tile(alarm, red, (w, h) => type('SEMNAL DE ALARMĂ', w / 2, h / 2, 46, white, w - 35))
  tile(noSmoking, paper, (w, h) => {
    dot(red, w / 2, h / 2, 78)
    dot(paper, w / 2, h / 2, 64)
    rect(black, 44, 92, 77, 15)
    rect(red, 124, 92, 11, 15)
    polygon(black, 103, 54, 112, 54, 130, 79, 120, 79)
    polygon(red, 35, 47, 45, 37, 143, 134, 133, 144)
  })
  tile(speedometer, undefined, (w, h) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 5) * 3.98 - 1.99
      type(String(i * 20), w / 2 + 68 * Math.sin(a), h / 2 - 68 * Math.cos(a), 18, paper, 34)
    }
    type('km/h', w / 2, h * 0.75, 18, paper, 66)
  })
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function lettering(direction: 1 | -1, index: number) {
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const facing = index % 2 ? -1 : 1
  const place = (r: Rect, x: number, y: number, z: number, w: number, h: number, dx: number, dz: number) => {
    const [u, v, a, b] = r
    const l = (u + 0.75) / width,
      rr = (u + a - 0.75) / width,
      t = 1 - (v + 0.75) / height,
      bt = 1 - (v + b - 0.75) / height
    const count = pos.length / 3
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      pos.push(x + i * w * 0.5 * dx * facing, y + j * h * 0.5, z + i * w * 0.5 * dz * facing)
      uv.push(i < 0 ? l : rr, j < 0 ? bt : t)
    }
    indices.push(count, count + 1, count + 2, count + 2, count + 3, count)
  }
  const destination = direction === 1 ? north : south
  const registration = serial(index + (direction === 1 ? 0 : 4))
  place(destination, 0, 1.829, -8.866, 1.176, 0.199, -1, 0)
  place(speedometer, 0.576, 1.015, -8.551, 0.164, 0.145, 1, 0)
  place(privateDoor, 0, 1.972, -7.226, 0.587, 0.074, 1, 0)
  place(builder, 0.863, 1.575, -7.229, 0.574, 0.324, 1, 0)
  place(travel, -0.882, 1.584, -7.229, 0.465, 0.596, 1, 0)
  place(alarm, 0.854, 1.255, -7.229, 0.313, 0.05, 1, 0)
  place(noSmoking, -0.879, 0.838, -7.229, 0.132, 0.132, 1, 0)
  place(rules, -0.914, 1.492, 9.122, 0.473, 0.569, -1, 0)
  place(books, 0.926, 1.516, 9.122, 0.462, 0.59, -1, 0)
  place(landing, 0, 0.958, 9.123, 0.514, 0.043, -1, 0)
  for (const s of [-1, 1]) {
    place(metro, s * 1.484, 0.693, -8.293, 0.445, 0.282, 0, -s)
    place(registration, s * 1.482, 0.303, -8.306, 0.369, 0.109, 0, -s)
    place(registration, s * 1.482, 0.289, 8.163, 0.321, 0.095, 0, -s)
    place(destination, s * 1.437, 1.009, -8.26, 0.479, 0.09, 0, -s)
    for (const z of trainCabDoors) {
      place(warning, s * 1.244, 2.012, z, 1.215, 0.105, 0, s)
    }
    for (const { z, places } of trainBenches) {
      if (places === 5) place(route, s * 1.263, 2.019, z, 2.427, 0.189, 0, s)
      else place(landing, s * 1.263, 2.024, z, 0.941, 0.086, 0, s)
    }
    for (const z of [-5.225, 1.26, 5.505]) place(noSmoking, s * 1.41, 1.717, z, 0.089, 0.089, 0, s)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}

export function printWorks() {
  const map = printSheet()
  const material = new T.MeshBasicMaterial({ map, color: 0xebdfcc, side: T.DoubleSide, alphaTest: 0.341 })
  material.name = 'IVA · email, litografii și indicatoare'
  const sheets = new Map<number, T.BufferGeometry>()
  return {
    material,
    coach(direction: 1 | -1, index: number) {
      const id = direction * 8 + index
      if (!sheets.has(id)) sheets.set(id, lettering(direction, index))
      return sheets.get(id)!
    },
    dispose() {
      map.dispose()
      material.dispose()
      for (const g of sheets.values()) g.dispose()
    },
  }
}

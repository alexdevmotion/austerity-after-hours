import * as T from 'three'
import { metroStops } from '../../metro-stops.ts'
import { random, type Tile } from '../atlas.ts'
import { linings } from './palette.ts'

// Batch addresses a 4096-unit square, independent of the actual texture
// resolution. Keep the lower right corner white for the unprinted stone.
export const print = {
  station: (index: number): Tile => [0, index * 256, 1984, 232],
  pipera: [2048, 0, 2048, 292],
  depot: [2048, 320, 2048, 292],
  tickets: [2048, 640, 2048, 352],
  property: [2048, 1024, 2048, 256],
  exit: [0, 1024, 1552, 288],
  smoke: [1580, 1024, 436, 288],
  edge: [0, 3976, 1624, 105],
  map: [0, 1344, 1000, 1440],
  fare: [1024, 1344, 728, 1024],
  notice: [1792, 1344, 1024, 1440],
  month: [2848, 1344, 1136, 928],
  badge: [2848, 2304, 1136, 312],
  pass: [1024, 2400, 728, 376],
  clock: [2848, 2688, 1088, 1088],
  anniversary: [0, 2832, 1352, 1120],
  theatre: [1408, 2832, 1352, 1120],
} satisfies Record<string, Tile | ((index: number) => Tile)>

type Ink = CanvasRenderingContext2D
const paper = '#ebe2c3',
  white = '#f8f3da',
  ink = '#1c344b',
  red = '#a33224',
  brass = '#d1a462',
  black = '#242427'
const colour = (n: number) => '#' + n.toString(16).padStart(6, '0')
function field(c: Ink, tile: Tile, fill: string, draw: (w: number, h: number) => void) {
  const [x, y, w, h] = tile
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  c.fillStyle = fill
  c.fillRect(0, 0, w, h)
  draw(w, h)
  c.restore()
}
function rect(c: Ink, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = fill
  c.fillRect(x, y, w, h)
}
function rule(c: Ink, x: number, y: number, w: number, h: number, fill: string, width = 5) {
  c.strokeStyle = fill
  c.lineWidth = width
  c.strokeRect(x, y, w, h)
}
function label(
  c: Ink,
  text: string,
  x: number,
  y: number,
  size: number,
  width: number,
  fill = ink,
  weight = 700,
  face = 'Arial'
) {
  c.fillStyle = fill
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.font = weight + ' ' + size + 'px ' + face + ', sans-serif'
  c.fillText(text, x, y, width)
}
function disc(c: Ink, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
function border(c: Ink, w: number, h: number, colour: string, n = 16) {
  rule(c, n, n, w - 2 * n, h - 2 * n, colour, 5)
}
function polygon(c: Ink, points: number[][], fill: string) {
  c.fillStyle = fill
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fill()
}

function enamel(c: Ink) {
  for (const [i, stop] of metroStops.entries()) {
    field(c, print.station(i), colour(linings[i].sign), (w, h) => {
      rect(c, 0, h - 19, w, 9, colour(linings[i].trim))
      label(c, stop.name.toUpperCase(), w / 2, h * 0.506, 167, w - 150, white, 700)
    })
  }
  for (const [board, name, side] of [
    [print.pipera, 'PIPERA', 1],
    [print.depot, 'DEPOUL  I.M.G.B.', 2],
  ] as const) {
    field(c, board, ink, (w, h) => {
      rect(c, 0, 0, 302, h, '#315e88')
      label(c, 'M', 148, h * 0.54, 236, 243, white, 900)
      rect(c, 326, 31, 5, h - 62, '#7898af')
      label(c, name, w / 2 + 57, h * 0.53, 178, 1328, white)
      disc(c, w - 165, h / 2, 104, white)
      label(c, String(side), w - 165, h * 0.527, 167, 155, ink, 800)
    })
  }
  field(c, print.exit, '#126148', (w, h) => {
    label(c, 'IEȘIRE', w * 0.59, h * 0.497, 186, w - 576, white)
    for (let i = 0; i < 4; i++) rect(c, 81 + 51 * i, 204 - i * 41, 54, 30 + 41 * i, white)
    polygon(
      c,
      [
        [267, 31],
        [267, 94],
        [247, 74],
        [144, 163],
        [123, 139],
        [226, 51],
        [205, 31],
      ],
      white
    )
  })
  field(c, print.tickets, ink, (w, h) => {
    rect(c, 0, 0, w, 14, brass)
    rect(c, 0, h - 14, w, 14, brass)
    label(c, 'CASĂ DE ABONAMENTE', w / 2, h * 0.38, 171, w - 112, white)
    label(c, 'S C H I M B    D E    M O N E D E', w / 2, h * 0.803, 70, w - 162, brass)
  })
  field(c, print.property, '#772e23', (w, h) => {
    border(c, w, h, '#d7ad6c')
    label(c, 'OBIECTE  PIERDUTE', w / 2, h * 0.54, 150, w - 135, white)
  })
  field(c, print.smoke, paper, (w, h) => {
    border(c, w, h, red, 9)
    disc(c, w / 2, 112, 91, red)
    disc(c, w / 2, 112, 70, white)
    rect(c, 159, 125, 94, 15, ink)
    rect(c, 260, 125, 11, 15, red)
    polygon(
      c,
      [
        [266, 115],
        [252, 83],
        [264, 62],
        [262, 88],
      ],
      ink
    )
    polygon(
      c,
      [
        [146, 66],
        [162, 45],
        [284, 164],
        [266, 178],
      ],
      red
    )
    label(c, 'FUMATUL INTERZIS', w / 2, 238, 33, w - 45, red)
  })
  field(c, print.edge, '#d7c7aa', (w, h) => {
    label(c, 'NU  DEPĂȘIȚI  LINIA  CONTINUĂ !', w / 2, h * 0.519, 61, w - 114, '#79291e')
  })
  field(c, print.badge, ink, (w, h) => {
    label(c, 'I.E.M.B.', w / 2, h * 0.53, 219, w - 89, white)
  })
}
function route(c: Ink) {
  field(c, print.map, paper, (w, h) => {
    rect(c, 0, 0, w, 184, ink)
    label(c, 'METROUL BUCUREȘTI', w / 2, 94, 83, w - 78, white)
    label(c, 'M A G I S T R A L A   II', w / 2, 267, 59, w - 106, red)
    const stops = [
      'Pipera',
      'Aurel Vlaicu',
      'Aviatorilor',
      ...metroStops.map((s) => s.name).reverse(),
      'Tineretului',
      'Pieptănari',
      'C. Brîncoveanu',
      'Piața Sudului',
      'Apărătorii Patriei',
      'I.M.G.B.',
      'Depoul I.M.G.B.',
    ]
    const dot = (i: number) => 358 + i * 73
    rect(c, 141, dot(0), 25, dot(13) - dot(0), '#315475')
    rect(c, 134, dot(3), 39, dot(6) - dot(3), red)
    for (const [i, s] of stops.entries()) {
      const active = i >= 3 && i <= 6
      const y = dot(i)
      disc(c, 153, y, active ? 29 : 22, active ? red : ink)
      disc(c, 153, y, 13, paper)
      label(c, s, 541, y + 3, active ? 52 : 47, 586, active ? red : ink, active ? 800 : 500)
      if (i === 3 || i === 6) {
        rect(c, 842, y - 24, 72, 48, '#887133')
        label(c, i === 3 ? 'III' : 'I', 878, y + 2, 43, 59, white)
      }
    }
    label(c, 'I.E.M.B.      •      DECEMBRIE 1989', w / 2, h - 58, 33, w - 92)
  })
}
function papers(c: Ink) {
  field(c, print.notice, '#ece3cc', (w, h) => {
    border(c, w, h, ink, 32)
    label(c, 'I.E.M.B.', w / 2, 129, 69, w - 166)
    label(c, 'ORARUL TRENURILOR', w / 2, 246, 74, w - 160, black)
    label(c, 'PROGRAM DE IARNĂ   •   1989', w / 2, 344, 49, w - 168, red)
    rect(c, 95, 419, w - 190, 7, ink)
    label(c, 'INTERVALUL', 274, 496, 45, 343)
    label(c, 'FRECVENȚA', 744, 496, 45, 345)
    for (const [i, line] of [
      ['05.00 – 06.30', '8 min.'],
      ['06.30 – 09.00', '4 min.'],
      ['09.00 – 14.00', '6 min.'],
      ['14.00 – 18.00', '4 min.'],
      ['18.00 – 21.00', '6 min.'],
      ['21.00 – 23.00', '9 min.'],
    ].entries()) {
      const y = 608 + 91 * i
      rect(c, 95, y - 52, w - 190, 3, ink)
      for (const [j, txt] of line.entries()) label(c, txt, 286 + 454 * j, y, 47, 384, black, 500, 'monospace')
    }
    rect(c, 521, 429, 4, 678, ink)
    rect(c, 95, 1115, w - 190, 7, ink)
    label(c, 'ULTIMUL TREN DE LA CAPETE', w / 2, 1202, 38, w - 201)
    label(c, 'ora 23.00', w / 2, 1296, 75, w - 311, red)
  })
  field(c, print.fare, paper, (w, h) => {
    border(c, w, h, red, 25)
    label(c, 'TARIF', w / 2, 149, 109, w - 98, red)
    label(c, 'O CĂLĂTORIE', w / 2, 292, 64, w - 117)
    disc(c, w / 2, 588, 223, '#b49557')
    disc(c, w / 2, 588, 210, '#dac281')
    disc(c, w / 2, 588, 187, '#91713d')
    disc(c, w / 2, 588, 179, '#dbc275')
    label(c, '1', w / 2, 547, 267, 353, black, 900, 'Georgia')
    label(c, 'LEU', w / 2, 699, 70, 223, black, 800, 'Georgia')
    label(c, 'SCHIMBAȚI MONEDA AICI', w / 2, 906, 42, w - 103)
  })
  field(c, print.month, paper, (w) => {
    rect(c, 0, 0, w, 221, red)
    label(c, 'DECEMBRIE   1989', w / 2, 117, 102, w - 127, white)
    for (let i = 0; i < 7; i++) {
      const colour = i === 6 ? red : ink
      label(c, 'LMMJVSD'[i], 118 + i * 150, 297, 56, 120, colour)
      for (let d = i - 3; d < 32; d += 7)
        if (d > 0) {
          const x = 118 + i * 150,
            y = 407 + 107 * Math.floor((d + 3) / 7)
          label(c, String(d), x, y, 57, 120, colour, 500)
        }
    }
  })
  field(c, print.pass, '#e6beae', (w, h) => {
    border(c, w, h, '#823529')
    label(c, 'ABONAMENT', w / 2, 104, 86, w - 107, red)
    label(c, 'METROU  •  BUCUREȘTI', w / 2, 205, 44, w - 110)
    label(c, 'SERIA  M  Nr. 0142', w / 2, 286, 40, w - 107, ink, 400, 'monospace')
  })
}
function dial(c: Ink) {
  field(c, print.clock, paper, (w, h) => {
    const x = w / 2,
      y = h / 2
    disc(c, x, y, 522, ink)
    disc(c, x, y, 512, white)
    c.translate(x, y)
    for (let i = 0; i < 60; i++) {
      const bold = i % 5 === 0
      const f = bold ? 32 : 10
      rect(c, -f / 2, -486, f, bold ? 98 : 39, black)
      c.rotate(Math.PI / 30)
    }
    label(c, 'I.E.M.B.', 0, -194, 52, 244)
    label(c, 'BUCUREȘTI', 0, 208, 37, 266)
  })
}
function posters(c: Ink) {
  // Two original, limited-ink posters. The M and the circles form the
  // cross-section of a four-track interchange on the anniversary sheet.
  field(c, print.anniversary, ink, (w, h) => {
    const orange = '#cb5833'
    rect(c, 0, 0, w, 237, paper)
    label(c, '10 ANI DE METROU', w / 2, 122, 135, w - 135, red, 900)
    for (const [x, tint] of [
      [488, orange],
      [864, brass],
    ] as const) {
      disc(c, x, 687, 344, tint)
      disc(c, x, 687, 264, ink)
      disc(c, x, 687, 185, tint)
      disc(c, x, 687, 132, ink)
    }
    polygon(
      c,
      [
        [329, 873],
        [329, 422],
        [462, 422],
        [676, 677],
        [890, 422],
        [1023, 422],
        [1023, 873],
        [889, 873],
        [889, 639],
        [676, 905],
        [463, 639],
        [463, 873],
      ],
      paper
    )
    rect(c, 0, h - 126, w, 126, ink)
    label(c, 'BUCUREȘTI   •   1979 – 1989', w / 2, h - 62, 63, w - 132, paper)
  })
  field(c, print.theatre, '#e3cf9b', (w, h) => {
    rect(c, 0, 0, w, 258, red)
    label(c, 'TEATRUL NAȚIONAL', w / 2, 98, 112, w - 140, white, 900)
    label(c, 'I. L. CARAGIALE    •    BUCUREȘTI', w / 2, 201, 57, w - 163, paper)
    for (const s of [-1, 1]) {
      c.save()
      c.translate(w * 0.5 + s * 225, 635 - s * 44)
      c.rotate(s * 0.29)
      const tone = s === 1 ? red : ink
      polygon(
        c,
        [
          [-271, -283],
          [-111, -252],
          [0, -292],
          [111, -252],
          [271, -283],
          [204, 72],
          [102, 241],
          [0, 318],
          [-102, 241],
          [-204, 72],
        ],
        tone
      )
      for (const a of [-1, 1]) {
        polygon(
          c,
          [
            [a * 181, -128],
            [a * 48, -70],
            [a * 81, -27],
            [a * 177, -63],
          ],
          paper
        )
      }
      polygon(
        c,
        [
          [-146, 88 + 76 * s],
          [0, 110 - 80 * s],
          [146, 88 + 76 * s],
          [0, 159 - 64 * s],
        ],
        paper
      )
      c.restore()
    }
    label(c, 'S T A G I U N E A    1 9 8 9', w / 2, h - 79, 68, w - 88, ink)
  })
}

export function printRoom() {
  const page = document.createElement('canvas')
  page.width = page.height = 2048
  const c = page.getContext('2d')!
  rect(c, 0, 0, 2048, 2048, '#ffffff')
  c.scale(0.5, 0.5)
  enamel(c)
  route(c)
  papers(c)
  posters(c)
  dial(c)
  const rand = random(1979)
  c.globalAlpha = 0.089
  for (let i = 0; i < 7700; i++) {
    const x = rand() * 3960,
      y = rand() * 3940
    rect(c, x, y, 1 + rand() * 5, rand() * 8, i % 2 ? paper : ink)
  }
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

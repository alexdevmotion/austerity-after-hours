import * as T from 'three'
import { random, type Tile } from '../city/atlas.ts'
import { Batch, propSpans, type PropSpan, type Vec } from '../city/batch.ts'
import { Forms, type P } from '../models/forms.ts'
import { workDesks } from '../obstacles.ts'
import type { WaterSupply } from '../story.ts'
import { atlasInk } from './ink.ts'

const black = 0x1d192b,
  walnut = 0x8a5532,
  oak = 0xa66f43,
  brass = 0xc79a5c,
  iron = 0x2c3136,
  cladding = 0x85877f,
  hot = 0xc93a27,
  cold = 0x2f77b5,
  leather = 0x6e3d18,
  cream = 0xe9dcbc

type Pen = CanvasRenderingContext2D
type Water = 'sealed' | WaterSupply
const districts = ['TITAN', 'MILITARI', 'BERCENI', 'COLENTINA', 'PANTELIMON', 'SCARA B', 'BAZIN PRIMĂVERII']
const flows = (i: number, water: Water) => (water === 'sealed' ? i === 6 : water === 'block' ? i === 5 : i !== 6)
const degrees = (water: Water) => (water === 'block' ? 60 : 38)

// Batch tiles are measured on a 4096 square, whatever the size of the canvas.
const cell =
  (w: number, h: number) =>
  ([x, y, a, b]: Tile): Tile => [(x * 4096) / w, (y * 4096) / h, (a * 4096) / w, (b * 4096) / h]
const onScreen = cell(2048, 896),
  print = cell(1024, 1536)
const board = onScreen([0, 0, 2048, 480])
const monitors = 6
const monitor = (i: number) => onScreen([i * 341, 484, 340, 232])
const lamp = (i: number) => onScreen([i * 48, 722, 40, 40])
const pressure = (i: number): Tile => [i * 126, 772, 120, 120]
const printed = {
  supply: [0, 0, 384, 96] as Tile,
  back: [384, 0, 384, 96] as Tile,
  names: districts.map((_, i): Tile => [(i % 4) * 256, 100 + Math.floor(i / 4) * 64, 256, 60]),
  clock: [0, 232, 144, 144] as Tile,
  wait: [448, 232, 560, 48] as Tile,
  placard: [448, 286, 560, 104] as Tile,
  doily: [0, 396, 288, 160] as Tile,
  lace: [0, 560, 288, 64] as Tile,
  papers: [
    [296, 396, 180, 254],
    [480, 396, 180, 254],
    [664, 396, 180, 254],
  ] as Tile[],
  spine: [964, 396, 56, 160] as Tile,
  rules: [656, 660, 360, 510] as Tile,
  ground: [0, 660, 640, 866] as Tile,
  keys: [656, 1180, 360, 124] as Tile,
}

const text = (p: Pen, value: string, x: number, y: number, size: number, width = 9999, face = 'Condensed') => {
  p.font = face ? `900 ${size}px "Barlow Condensed"` : `800 ${size}px Barlow`
  p.fillText(value, x, y, width)
}
const line = (p: Pen, points: number[][]) => {
  p.beginPath()
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  p.stroke()
}

/** Everything the room says on a screen, painted once for each state of the network. */
function drawScreens(p: Pen, water: Water) {
  const live = water !== 'sealed'
  const open = live ? '#7dfbd4' : '#ffae45',
    shut = live ? '#ff6a3d' : '#a33a1e',
    dim = live ? '#5d8f8c' : '#5a4334',
    pale = live ? '#f3f0d8' : '#b98f62'
  p.setTransform(1, 0, 0, 1, 0, 0)
  p.fillStyle = '#04090b'
  p.fillRect(0, 0, 2048, 896)
  p.fillStyle = live ? '#0a2126' : '#140d0c'
  p.fillRect(0, 0, 2048, 480)
  p.strokeStyle = live ? '#12343a' : '#21140f'
  p.lineWidth = 1
  for (let x = 0; x < 2048; x += 40)
    line(p, [
      [x, 0],
      [x, 480],
    ])
  for (let y = 0; y < 480; y += 40)
    line(p, [
      [0, y],
      [2048, y],
    ])

  p.textAlign = 'left'
  p.fillStyle = pale
  text(p, 'REȚEAUA DE APĂ CALDĂ', 36, 62, 50)
  p.fillStyle = dim
  text(p, 'SCHEMA GENERALĂ   /   BUCUREȘTI   /   2039', 38, 94, 22, 400, '')
  // The plant, the trunk main and a tap for every district.
  p.fillStyle = live ? '#143f43' : '#2a1a12'
  p.strokeStyle = pale
  p.lineWidth = 4
  p.beginPath()
  p.roundRect(40, 178, 230, 124, 8)
  p.fill()
  p.stroke()
  p.fillStyle = pale
  text(p, 'CET GROZĂVEȘTI', 58, 226, 33, 196)
  p.fillStyle = open
  text(p, 'TUR  90 °C', 58, 256, 22, 190, '')
  p.fillStyle = dim
  text(p, 'RETUR  41 °C', 58, 284, 22, 190, '')
  const xs = [380, 540, 700, 860, 1020, 1200, 1390]
  const last = xs[water === 'sealed' ? 6 : 5]
  for (const [y, wide] of [
    [226, 13],
    [256, 6],
  ]) {
    p.strokeStyle = dim
    p.lineWidth = wide
    line(p, [
      [270, y],
      [1390, y],
    ])
    p.strokeStyle = y === 226 ? open : live ? '#4d9fe0' : '#71604f'
    line(p, [
      [270, y],
      [last, y],
    ])
  }
  districts.forEach((name, i) => {
    const x = xs[i],
      up = i % 2 === 1,
      on = flows(i, water),
      c = on ? open : shut
    const from = up ? 220 : 262,
      to = up ? 158 : 324
    p.strokeStyle = on ? open : dim
    p.lineWidth = on ? 11 : 6
    line(p, [
      [x, from],
      [x, to],
    ])
    // A bow tie is a valve. Filled when shut, as on the paper drawings.
    const y = (from + to) / 2
    p.fillStyle = on ? '#0a2126' : c
    p.strokeStyle = c
    p.lineWidth = 4
    p.beginPath()
    p.moveTo(x - 17, y - 15)
    p.lineTo(x + 17, y - 15)
    p.lineTo(x - 17, y + 15)
    p.lineTo(x + 17, y + 15)
    p.closePath()
    p.fill()
    p.stroke()
    p.textAlign = 'center'
    p.fillStyle = on ? pale : dim
    text(p, name, x, up ? 98 : 370, 36, i === 6 ? 250 : 150)
    p.fillStyle = c
    text(p, on ? degrees(water) + ' °C' : 'ÎNCHIS', x, up ? 142 : 414, on ? 48 : 34, 150)
  })
  p.textAlign = 'left'
  p.fillStyle = dim
  p.fillRect(36, 432, 1464, 2)
  const note = {
    sealed: 'DECRETUL 47   ·   APA CALDĂ SE REPARTIZEAZĂ PE MERIT   ·   MERITUL SE REPARTIZEAZĂ SEPARAT',
    block: 'CIRCUIT UNIC: SCARA B   ·   RESTUL ORAȘULUI ESTE RUGAT SĂ REVINĂ',
    city: 'TOATE VANELE DESCHISE   ·   BAZINUL DE PROTOCOL ÎNCHIS PENTRU INVENTAR',
  }[water]
  text(p, note, 38, 462, 22, 1460, '')
  // Status, large enough to read from the lift.
  p.fillStyle = live ? (water === 'city' ? '#0f4a45' : '#4a2413') : '#30100b'
  p.fillRect(1548, 28, 472, 424)
  p.strokeStyle = water === 'city' ? open : shut
  p.lineWidth = 6
  p.strokeRect(1548, 28, 472, 424)
  p.fillStyle = water === 'city' ? open : live ? '#ffc07a' : '#d2512c'
  p.textAlign = 'center'
  text(p, live ? degrees(water) + ' °C' : 'BLOCAT', 1784, 218, live ? 178 : 150, 430)
  text(
    p,
    { sealed: 'DIN ORDINUL M.N.D.', block: 'NUMAI SCARA B', city: 'TOT BUCUREȘTIUL' }[water],
    1784,
    306,
    58,
    430
  )
  p.fillStyle = pale
  text(
    p,
    {
      sealed: 'PERSOANE FĂRĂ APĂ: TOATE',
      block: 'VANE DESCHISE: 1 DIN 1 204',
      city: 'VANE DESCHISE: 1 204 DIN 1 204',
    }[water],
    1784,
    392,
    25,
    430,
    ''
  )

  for (let i = 0; i < monitors; i++) {
    p.save()
    p.translate(i * 341, 484)
    p.beginPath()
    p.rect(0, 0, 340, 232)
    p.clip()
    p.fillStyle = live ? ['#06262a', '#071f33', '#0a2a20', '#2a1a0a', '#200f22', '#0a2126'][i] : '#0c0807'
    p.fillRect(0, 0, 340, 232)
    p.textAlign = 'left'
    if (live) screen(p, i, water)
    else if (i % 3 === 0) {
      p.fillStyle = '#a8431f'
      text(p, 'BLOCAT', 32, 122, 84, 276)
      p.fillStyle = '#6d3420'
      text(p, 'LIPSĂ TENSIUNE  /  LIPSĂ CHEF', 34, 156, 17, 272, '')
    } else {
      p.fillStyle = '#6d3420'
      text(p, i % 2 ? 'C:\\ APA>  _' : 'SEMNAL: NU', 32, 50, 20, 270, '')
    }
    p.fillStyle = '#00000030'
    for (let y = 0; y < 232; y += 4) p.fillRect(0, y, 340, 1)
    p.restore()
  }
  districts.forEach((_, i) => {
    p.fillStyle = flows(i, water) ? open : shut
    p.fillRect(i * 48 - 4, 718, 48, 48)
    dialFace(p, pressure(i), flows(i, water) ? 0.45 : 2.36)
  })
}

function screen(p: Pen, i: number, water: Water) {
  const city = water === 'city',
    open = '#7dfbd4',
    shut = '#ff7a4d',
    pale = '#f3f0d8'
  const head = (value: string) => {
    p.fillStyle = pale
    text(p, value, 20, 38, 29, 300)
    p.fillRect(20, 48, 300, 3)
  }
  if (i === 0) {
    head('TEMPERATURI LA ROBINET')
    districts.forEach((name, j) => {
      const on = flows(j, water),
        y = 72 + j * 24
      p.fillStyle = on ? open : shut
      text(p, name, 20, y, 19, 122, '')
      p.fillRect(150, y - 13, on ? degrees(water) * 1.75 : 16, 13)
      text(p, on ? degrees(water) + '°' : '9°', 276, y, 20, 50, '')
    })
  } else if (i === 1) {
    head('PRESIUNE ÎN REȚEA')
    p.strokeStyle = '#2b5a78'
    p.lineWidth = 2
    for (let k = 0; k < 5; k++)
      line(p, [
        [20, 74 + k * 30],
        [320, 74 + k * 30],
      ])
    p.strokeStyle = open
    p.lineWidth = 6
    line(
      p,
      Array.from({ length: 31 }, (_, k) => [
        20 + k * 10,
        k < 17
          ? 186 + 5 * Math.sin(k * 2.1)
          : (city ? 92 : 172) + (186 - (city ? 92 : 172)) * Math.exp((17 - k) / 2.4),
      ])
    )
    p.fillStyle = pale
    text(p, city ? '6,2 BAR   /   STABIL' : '1,1 BAR   /   O SCARĂ', 20, 218, 21, 300, '')
  } else if (i === 2) {
    head('VANE')
    ;[
      ['V-01', 'BAZIN', false],
      ['V-16', 'SCARA B', true],
      ['V-17', 'SCARA A', city],
      ['V-*', 'BUCUREȘTI', city],
    ].forEach(([code, name, on], j) => {
      const y = 84 + j * 39
      p.fillStyle = '#ffffff12'
      p.fillRect(20, y - 25, 300, 34)
      p.fillStyle = pale
      text(p, code + '   ' + name, 30, y, 22, 170, '')
      p.fillStyle = on ? open : shut
      text(p, on ? 'DESCHIS' : 'ÎNCHIS', 216, y + 1, 28, 98)
    })
  } else if (i === 3) {
    head(city ? 'BUCUREȘTI' : 'SCARA B')
    p.fillStyle = '#ffc56b'
    text(p, degrees(water) + ' °C', 20, 158, 122, 300)
    p.fillStyle = pale
    text(p, city ? 'CĂLDUȚĂ. PENTRU TOȚI.' : 'FIERBINTE. PENTRU UNII.', 20, 202, 25, 300, '')
  } else if (i === 4) {
    head('SESIZĂRI NOI')
    p.fillStyle = city ? open : shut
    text(p, city ? '1' : '1 204 316', 20, 144, 100, 300)
    p.fillStyle = pale
    text(p, city ? '„E CĂLDUȚĂ.”' : '„DE CE LA EI DA?”', 20, 184, 30, 300)
    text(p, city ? 'Ap. 17, tanti Anica' : 'Semnează: toate celelalte scări', 20, 214, 19, 300, '')
  } else {
    head('PROGRAM DE LUCRU')
    p.fillStyle = '#ffc56b'
    text(p, 'PAUZĂ DE MASĂ', 20, 118, 58, 300)
    p.fillStyle = pale
    text(p, '08:00 – 16:00', 20, 166, 46, 300)
    text(p, 'Apa rămâne deschisă din neatenție.', 20, 206, 18, 300, '')
  }
}

function crochet(p: Pen) {
  p.strokeStyle = '#fff5d8'
  p.lineWidth = 3
  const oval = (r: number) => {
    p.beginPath()
    p.ellipse(144, 476, r, r * 0.55, 0, 0, Math.PI * 2)
    p.stroke()
  }
  for (const r of [8, 16, 26, 52, 58, 88, 95, 124, 130]) oval(r)
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20,
      at = (r: number, turn = 0) => [144 + r * Math.cos(a + turn), 476 + r * 0.55 * Math.sin(a + turn)]
    line(p, [at(24), at(54, 0.09), at(92, -0.09), at(130, 0.09)])
    line(p, [at(24), at(54, -0.09), at(92, 0.09), at(130, -0.09)])
    const [x, y] = at(135)
    p.beginPath()
    p.arc(x, y, 7, 0, Math.PI * 2)
    p.stroke()
  }
  for (let i = 0; i < 12; i++) {
    const x = 12 + i * 24
    for (const r of [5, 11]) {
      p.beginPath()
      p.arc(x, 582 + 14 * Math.sin(((i + 0.5) / 12) * Math.PI), r, 0, Math.PI * 2)
      p.stroke()
    }
    p.lineWidth = 2
    line(p, [
      [x - 12, 562],
      [x, 582 + 14 * Math.sin(((i + 0.5) / 12) * Math.PI) - 8],
      [x + 12, 562],
    ])
    p.lineWidth = 3
  }
  p.fillStyle = '#fff5d8'
  p.fillRect(0, 560, 288, 5)
}

function dialFace(p: Pen, [x, y, w]: Tile, needle: number) {
  p.fillStyle = '#a59d89'
  p.fillRect(x, y, w, w)
  p.save()
  p.translate(x + w / 2, y + w / 2)
  p.scale(w / 144, w / 144)
  p.lineWidth = 9
  p.strokeStyle = '#c93a27'
  p.beginPath()
  p.arc(0, 0, 54, -0.4, 0.75)
  p.stroke()
  p.strokeStyle = p.fillStyle = '#1b1a1c'
  for (let i = 0; i <= 10; i++) {
    const a = 2.4 + i * 0.46
    p.lineWidth = i % 5 ? 3 : 6
    line(p, [
      [48 * Math.cos(a), 48 * Math.sin(a)],
      [60 * Math.cos(a), 60 * Math.sin(a)],
    ])
  }
  p.textAlign = 'center'
  text(p, 'BAR', 0, 42, 20, 60, '')
  p.lineWidth = 7
  line(p, [
    [-14 * Math.cos(needle), -14 * Math.sin(needle)],
    [50 * Math.cos(needle), 50 * Math.sin(needle)],
  ])
  p.beginPath()
  p.arc(0, 0, 9, 0, 7)
  p.fill()
  p.restore()
}

function sheets(p: Pen) {
  const forms = [
    ['CERERE', 'APĂ CALDĂ', 'RESPINS', '#b3271e'],
    ['PROCES-VERBAL', 'AȚI FĂCUT DUȘ', 'AMENDĂ', '#b3271e'],
    ['SCÂNTEIA 2039', 'APA RECE ÎNTĂREȘTE', 'EXCLUSIV', '#1f4f7a'],
  ]
  printed.papers.forEach(([x, y, w, h], i) => {
    const [kind, title, stamp, tint] = forms[i]
    p.fillStyle = ['#efe6cf', '#e8dfc9', '#dcd2b8'][i]
    p.fillRect(x, y, w, h)
    p.textAlign = 'left'
    p.fillStyle = '#23232a'
    text(p, kind, x + 14, y + 30, 22, w - 28)
    text(p, title, x + 14, y + 62, 31, w - 28)
    p.fillRect(x + 14, y + 72, w - 28, 3)
    p.fillStyle = '#23232a70'
    for (let j = 0; j < 12; j++) p.fillRect(x + 14, y + 90 + j * 12, (w - 28) * (j % 4 === 3 ? 0.6 : 0.97), 4)
    p.save()
    p.translate(x + w / 2, y + 180)
    p.rotate(-0.24)
    p.strokeStyle = p.fillStyle = tint
    p.lineWidth = 5
    p.strokeRect(-70, -26, 140, 50)
    p.textAlign = 'center'
    text(p, stamp, 0, 13, 38, 126)
    p.restore()
  })
}

function rules(p: Pen) {
  const [x, y, w, h] = printed.rules
  p.fillStyle = '#efe3c4'
  p.fillRect(x, y, w, h)
  p.fillStyle = '#a5281f'
  p.fillRect(x, y, w, 92)
  p.fillStyle = '#fff3d2'
  p.textAlign = 'center'
  text(p, 'REGULAMENT', x + w / 2, y + 66, 64, w - 40)
  p.textAlign = 'left'
  p.fillStyle = '#26232a'
  ;[
    ['1.', 'Apa caldă există.', 'Nu insistați.'],
    ['2.', 'Vanele se ating numai', 'cu aprobare scrisă.'],
    ['3.', 'Aprobările se scriu', 'numai cu apă caldă.'],
    ['4.', 'Bătutul în țevi', 'se taxează pe bătaie.'],
  ].forEach(([n, a, b], i) => {
    const v = y + 146 + i * 84
    p.fillStyle = '#a5281f'
    text(p, n, x + 22, v + 14, 56, 50)
    p.fillStyle = '#26232a'
    text(p, a, x + 76, v, 27, w - 96, '')
    text(p, b, x + 76, v + 31, 27, w - 96, '')
  })
  p.fillStyle = '#26232a'
  p.fillRect(x + 22, y + h - 40, w - 44, 3)
  text(p, 'Direcția Repartizare. Semnat: indescifrabil.', x + 22, y + h - 15, 16, w - 44, '')
}

function cityPlan(p: Pen) {
  const [x, y, w, h] = printed.ground,
    rng = random(47)
  p.save()
  p.translate(x, y)
  p.beginPath()
  p.rect(0, 0, w, h)
  p.clip()
  p.fillStyle = '#4c5a50'
  p.fillRect(0, 0, w, h)
  for (let i = 0; i < 40; i++) {
    p.fillStyle = i % 3 ? '#57675a' : '#43604c'
    p.fillRect(rng() * w, rng() * h, 40 + rng() * 90, 40 + rng() * 90)
  }
  p.strokeStyle = '#8d8875'
  for (let i = -7; i <= 7; i++) {
    p.lineWidth = i % 3 ? 5 : 10
    const u = w / 2 + (i + 0.5) * 45.4
    line(p, [
      [u, 0],
      [u, h],
    ])
  }
  for (let i = -10; i <= 10; i++) {
    p.lineWidth = i % 4 ? 5 : 10
    const v = h / 2 + (i + 0.5) * 45.4
    line(p, [
      [0, v],
      [w, v],
    ])
  }
  // The Dâmbovița, bluer here than anywhere along its banks.
  for (const [c, wide] of [
    ['#c9bb95', 30],
    ['#3f93b5', 22],
  ] as const) {
    p.strokeStyle = c
    p.lineWidth = wide
    p.beginPath()
    p.moveTo(0, h / 2 + 96)
    p.bezierCurveTo(w * 0.3, h / 2 + 70, w * 0.6, h / 2 - 90, w, h / 2 - 142)
    p.stroke()
  }
  // Scara B, omitted from the model for reasons of presentation.
  p.fillStyle = '#8b7a62'
  p.fillRect(40, h / 2 + 252, 92, 104)
  p.setLineDash([10, 7])
  p.strokeStyle = '#ffd98a'
  p.lineWidth = 4
  p.strokeRect(40, h / 2 + 252, 92, 104)
  p.setLineDash([])
  p.fillStyle = '#fff0c8'
  p.fillRect(30, h / 2 + 362, 184, 40)
  p.fillStyle = '#26232a'
  p.textAlign = 'left'
  text(p, 'SCARA B: ÎN AVIZARE', 38, h / 2 + 391, 25, 168)
  p.fillStyle = '#fff0c8'
  p.fillRect(w - 218, h / 2 + 346, 196, 40)
  p.fillStyle = '#a5281f'
  text(p, 'BAZIN DE PROTOCOL', w - 210, h / 2 + 375, 25, 180)
  p.restore()
}

function keycaps(p: Pen) {
  const [x, y, w, h] = printed.keys
  p.fillStyle = '#35332f'
  p.fillRect(x, y, w, h)
  const key = (u: number, v: number, wide: number, tint: string) => {
    p.fillStyle = '#00000060'
    p.fillRect(x + u + 1, y + v + 3, wide, 20)
    p.fillStyle = tint
    p.fillRect(x + u + 1, y + v, wide, 18)
    p.fillStyle = '#3a372f'
    if (wide < 30) p.fillRect(x + u + 7, y + v + 4, 5, 6)
  }
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 14; i++) {
      if (row === 4 && i > 3 && i < 10) continue
      const edge = i === 0 || i === 13
      key(5 + i * 25, 4 + row * 24, 22, edge ? '#77806f' : row === 2 && i === 12 ? '#c93a27' : '#ede2c6')
    }
  key(105, 100, 147, '#ede2c6')
}

/** Labels, dials and paperwork for both floors share one page. */
export function paperwork() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1536
  const p = atlasInk(c)
  for (const [[x, y, w, h], tint, value, arrow] of [
    [printed.supply, '#c93a27', 'TUR', 1],
    [printed.back, '#2f77b5', 'RETUR', -1],
  ] as const) {
    p.fillStyle = tint
    p.fillRect(x, y, w, h)
    p.fillStyle = '#fff3da'
    p.textAlign = 'center'
    text(p, value, x + w / 2, y + 74, 78, 200)
    for (const s of [-1, 1]) {
      const u = x + w / 2 + s * 146
      p.beginPath()
      p.moveTo(u - arrow * 26, y + 24)
      p.lineTo(u + arrow * 26, y + 48)
      p.lineTo(u - arrow * 26, y + 72)
      p.fill()
    }
  }
  printed.names.forEach(([x, y, w, h], i) => {
    p.fillStyle = i === 6 ? '#e5b24a' : '#efe6cf'
    p.fillRect(x, y, w, h)
    p.fillStyle = '#1f1d24'
    p.textAlign = 'center'
    text(p, districts[i], x + w / 2, y + 46, 47, w - 24)
  })
  const [cx, cy, cw] = printed.clock
  p.fillStyle = '#f4ead0'
  p.fillRect(cx, cy, cw, cw)
  p.strokeStyle = p.fillStyle = '#1b1a1c'
  p.save()
  p.translate(cx + cw / 2, cy + cw / 2)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    p.lineWidth = i % 3 ? 4 : 8
    line(p, [
      [50 * Math.cos(a), 50 * Math.sin(a)],
      [62 * Math.cos(a), 62 * Math.sin(a)],
    ])
  }
  p.lineWidth = 8
  line(p, [
    [0, 0],
    [0, -36],
  ])
  p.lineWidth = 5
  line(p, [
    [0, 0],
    [0, -54],
  ])
  p.restore()
  const [bx, by, bw, bh] = printed.wait
  p.fillStyle = '#d9b36a'
  p.fillRect(bx, by, bw, bh)
  p.fillStyle = '#2a1c14'
  p.textAlign = 'center'
  text(p, 'LOC DE AȘTEPTARE   ·   MAXIMUM 4 ANI', bx + bw / 2, by + 37, 37, bw - 30)
  const [mx, my, mw, mh] = printed.placard
  p.fillStyle = '#15191c'
  p.fillRect(mx, my, mw, mh)
  p.fillStyle = '#ffd68b'
  text(p, 'BUCUREȘTI. APĂ CALDĂ PENTRU TOȚI.', mx + mw / 2, my + 48, 44, mw - 40)
  p.fillStyle = '#d8d2c0'
  text(p, 'Machetă, scara 1:500. Scara B nu figurează.', mx + mw / 2, my + 84, 23, mw - 40, '')
  crochet(p)
  sheets(p)
  const [sx, sy, sw, sh] = printed.spine
  p.fillStyle = '#efe6cf'
  p.fillRect(sx, sy, sw, sh)
  p.save()
  p.translate(sx + 40, sy + sh - 12)
  p.rotate(-Math.PI / 2)
  p.fillStyle = '#26232a'
  p.textAlign = 'left'
  text(p, 'SESIZĂRI', 0, 0, 36, 138)
  p.restore()
  rules(p)
  cityPlan(p)
  keycaps(p)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.4, side: T.DoubleSide })
}

/** Rounded parts of many fittings in one draw. Each keeps its own prop id,
 * and a shape which stands in several places is only modelled once. */
class Fittings {
  private parts: { shape: Forms; id?: string; at: T.Matrix4 }[] = []
  private origin = new T.Matrix4()
  private id?: string
  stand(x: number, z: number, yaw: number, id?: string) {
    this.origin = new T.Matrix4().makeRotationY(yaw).setPosition(x, 0, z)
    this.id = id
  }
  add(shape = new Forms(), x = 0, z = 0, yaw = 0) {
    const at = new T.Matrix4().makeRotationY(yaw).setPosition(x, 0, z).premultiply(this.origin)
    this.parts.push({ shape, id: this.id, at })
    return shape
  }
  emit(parent: T.Object3D, name: string) {
    const models = new Map<Forms, T.BufferGeometry>()
    let vertices = 0,
      corners = 0
    for (const { shape } of this.parts) {
      const model = models.get(shape) ?? shape.geometry()
      models.set(shape, model)
      vertices += model.getAttribute('position').count
      corners += model.index!.count
    }
    const mesh = new Forms().mesh(),
      spans: PropSpan[] = [],
      joined = new T.BufferGeometry(),
      faces = new Uint16Array(corners)
    for (const [key, size] of [
      ['position', 3],
      ['normal', 3],
      ['color', 3],
      ['finish', 1],
    ] as const)
      joined.setAttribute(key, new T.BufferAttribute(new Float32Array(vertices * size), size))
    let start = 0,
      corner = 0
    for (const { shape, id, at } of this.parts) {
      const model = models.get(shape)!,
        { count } = model.getAttribute('position')
      for (const [key, { array, itemSize }] of Object.entries(joined.attributes)) {
        const part = array.subarray(start * itemSize, (start + count) * itemSize)
        part.set(model.getAttribute(key).array)
        if (key === 'position') new T.BufferAttribute(part, 3).applyMatrix4(at)
        if (key === 'normal') new T.BufferAttribute(part, 3).transformDirection(at)
      }
      for (const v of model.index!.array) faces[corner++] = start + v
      if (id) spans.push({ id, start, count, motion: 'move' })
      start += count
    }
    joined.setIndex(new T.BufferAttribute(faces, 1))
    // The shared finish, in a copy which dims with the floor. Faces need its
    // violet rim light. On a seat seen from standing height it hides the leather.
    const { onBeforeCompile } = mesh.material
    mesh.material = mesh.material.clone()
    mesh.material.onBeforeCompile = (shader, renderer) => {
      onBeforeCompile(shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace(
        'vec3(.09,.046,.16) * rim',
        'vec3(.02,.012,.026) * rim'
      )
    }
    mesh.geometry = joined
    mesh.name = name
    mesh.receiveShadow = true
    propSpans.set(mesh, spans)
    parent.add(mesh)
    return mesh
  }
}

/** An upholstered block: rounded corners, a darker underside and optional piping. */
function pad(f: Forms, c: number, [x, y, z]: P, [w, h, d]: P, shine = 0.1, seam = 0) {
  const a = w / 2,
    b = d / 2,
    r = Math.min(w, h, d) * 0.27,
    t = h / 2
  f.loft(
    c,
    x,
    [
      [y - t, a - r, b - r, z, 0.5],
      [y - t + r * 0.3, a - r * 0.3, b - r * 0.3, z, 0.66],
      [y - t + r, a, b, z, 0.82],
      [y + t - r, a, b, z, 0.98],
      [y + t - r * 0.3, a - r * 0.3, b - r * 0.3, z, 1.08],
      [y + t, a - r, b - r, z, 1.12],
    ],
    24,
    0.22,
    shine
  )
  if (!seam) return
  // Piping: a narrow lip along the upper edge.
  const bend = (v: number) => Math.sign(v) * Math.abs(v) ** 0.22
  f.patch(
    seam,
    24,
    2,
    (i, j) => {
      const k = (i * Math.PI) / 12,
        out = r * 0.22 - (j === 1 ? 0.012 : 0)
      return [x + (a - out) * bend(Math.cos(k)), y + t - r * 0.4 + j * r * 0.18, z + (b - out) * bend(Math.sin(k))]
    },
    0.2
  )
}

function ring(f: Forms, c: number, [x, y, z]: P, r: number, thick: number, n = 16, shine = 0.3) {
  const at = (i: number): P => [
    x + r * Math.cos((i * 2 * Math.PI) / n),
    y + r * Math.sin((i * 2 * Math.PI) / n),
    z,
  ]
  for (let i = 0; i < n; i++) f.rod(c, at(i), at(i + 1), thick, 4, shine)
}

function sheet(g: Batch, x: number, y: number, z: number, w: number, d: number, tile: Tile, turn = 0) {
  const c = Math.cos(turn),
    s = Math.sin(turn)
  const at = (u: number, v: number): Vec => [x + c * u + s * v, y, z - s * u + c * v]
  g.quad(at(-w / 2, d / 2), at(w / 2, d / 2), at(w / 2, -d / 2), at(-w / 2, -d / 2), 0xffffff, tile)
}

function terminal(f: Forms, x: number, top: number, c: number) {
  const y = top + 0.31,
    z = -0.16
  pad(f, iron, [x, top + 0.022, z - 0.19], [0.36, 0.044, 0.3])
  f.rod(iron, [x, top + 0.03, z - 0.2], [x, top + 0.09, z - 0.2], 0.09, 12, 0.1)
  f.loft(
    c,
    x,
    [
      [z - 0.47, 0.15, 0.11, y - 0.01, 0.5],
      [z - 0.45, 0.19, 0.145, y - 0.01, 0.62],
      [z - 0.16, 0.315, 0.225, y, 0.86],
      [z - 0.13, 0.335, 0.24, y, 0.9],
      [z - 0.012, 0.335, 0.24, y, 1],
      [z, 0.325, 0.23, y, 1.06],
    ],
    24,
    0.24,
    0.14,
    true
  )
  f.box(0x14171b, x, y + 0.017, z + 0.003, 0.572, 0.394, 0.012, 0.3)
  for (let i = 0; i < 4; i++) f.box(0x57513f, x - 0.25 + i * 0.045, y - 0.207, z + 0.004, 0.03, 0.013, 0.012)
  f.rod(0x57513f, [x + 0.25, y - 0.206, z], [x + 0.25, y - 0.206, z + 0.016], 0.013, 8)
  for (let i = 0; i < 6; i++)
    f.box(0x3d382e, x, y + 0.204 - i * 0.004, z - 0.2 - i * 0.032, 0.3 - i * 0.012, 0.006, 0.012)
}

function keyboard(f: Forms, x: number, y: number, z: number, c: number) {
  f.box(c, x, y + 0.009, z, 0.47, 0.018, 0.17)
  const at = (u: number, h: number, v: number): Vec => [x + u, y + h, z + v]
  f.panel(c, [
    at(-0.235, 0.018, 0.085),
    at(0.235, 0.018, 0.085),
    at(0.235, 0.04, -0.085),
    at(-0.235, 0.04, -0.085),
  ])
  f.box(c, x, y + 0.02, z - 0.085, 0.47, 0.04, 0.008)
}

function chair(f: Forms, x: number, z: number, c: number) {
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 + 0.3,
      end: P = [x + 0.27 * Math.cos(a), 0.075, z + 0.27 * Math.sin(a)]
    f.rod(iron, [x, 0.12, z], end, 0.026, 6, 0.4, 0.017)
    f.ball(black, end[0], 0.036, end[2], 0.034, 0.034, 0.034, 8, 0.2)
  }
  f.rod(0x9fa5a6, [x, 0.1, z], [x, 0.4, z], 0.024, 10, 0.55)
  pad(f, iron, [x, 0.415, z], [0.4, 0.04, 0.38])
  pad(f, c, [x, 0.475, z - 0.01], [0.48, 0.1, 0.45], 0.08, 0x2b2022)
  f.path(
    iron,
    [
      [x, 0.41, z + 0.14],
      [x, 0.43, z + 0.27],
      [x, 0.64, z + 0.275],
    ],
    0.017,
    0.4
  )
  f.loft(
    c,
    x,
    [
      [z + 0.215, 0.17, 0.17, 0.83, 0.8],
      [z + 0.228, 0.215, 0.205, 0.83, 1.05],
      [z + 0.262, 0.225, 0.215, 0.83, 0.92],
      [z + 0.285, 0.17, 0.17, 0.83, 0.7],
    ],
    20,
    0.4,
    0.08,
    true
  )
}

/** A towel on the back of a chair, in case the water comes during the shift. */
function towel(f: Forms, x: number, y: number, z: number, w: number, drop: number, c: number) {
  const fold = (i: number, j: number): P => {
    const t = (j / 16) * 2 - 1,
      reach = Math.max(0, Math.abs(t) - 0.12) * drop
    const wave = 0.008 * Math.sin(i * 1.7 + 1) * Math.min(1, reach * 6)
    return [
      x + (i / 10 - 0.5) * w * (1 - 0.05 * reach),
      y - reach,
      z + Math.sign(t) * Math.min(1, Math.abs(t) * 5) * 0.047 + wave,
    ]
  }
  f.patch(c, 10, 16, fold, 0, (i, j) => (j % 16 === 2 || j % 16 === 14 ? 0.35 : 0.92 + 0.08 * Math.sin(i * 2)))
}

function telephone(f: Forms, x: number, y: number, z: number, c: number, dial: boolean) {
  f.loft(
    c,
    x,
    [
      [y, 0.105, 0.095, z, 0.7],
      [y + 0.02, 0.11, 0.1, z, 0.9],
      [y + 0.065, 0.085, 0.065, z - 0.025],
      [y + 0.085, 0.06, 0.035, z - 0.035, 1.1],
    ],
    16,
    0.4,
    0.42
  )
  f.rod(c, [x - 0.085, y + 0.115, z - 0.035], [x + 0.085, y + 0.115, z - 0.035], 0.016, 8, 0.45)
  for (const s of [-1, 1])
    f.rod(c, [x + s * 0.095, y + 0.122, z - 0.035], [x + s * 0.095, y + 0.083, z - 0.03], 0.024, 10, 0.45, 0.031)
  // The red line has no dial. It only takes calls from above.
  f.rod(dial ? cream : 0x7e1a17, [x, y + 0.05, z + 0.03], [x, y + 0.063, z + 0.037], dial ? 0.045 : 0.03, 16, 0.3)
  if (dial)
    for (let i = 0; i < 9; i++) {
      const a = 0.6 + i * 0.6
      f.rod(
        black,
        [x + 0.032 * Math.cos(a), y + 0.058 - 0.028 * Math.sin(a) * 0.5, z + 0.036 + 0.028 * Math.sin(a)],
        [x + 0.032 * Math.cos(a), y + 0.066 - 0.028 * Math.sin(a) * 0.5, z + 0.04 + 0.028 * Math.sin(a)],
        0.006,
        6
      )
    }
}

function mug(f: Forms, x: number, y: number, z: number, c: number) {
  f.loft(
    c,
    x,
    [
      [y, 0.036, 0.036, z, 0.7],
      [y + 0.09, 0.041, 0.041, z],
    ],
    14,
    1,
    0.3
  )
  f.rod(0x2f1c14, [x, y + 0.09, z], [x, y + 0.092, z], 0.035, 14, 0.5)
  f.path(
    c,
    [
      [x + 0.038, y + 0.075, z],
      [x + 0.068, y + 0.068, z],
      [x + 0.066, y + 0.03, z],
      [x + 0.036, y + 0.02, z],
    ],
    0.007,
    0.3
  )
}

/** Red enamel, as on every hob while the boiler is "under review". */
function kettle(f: Forms, x: number, y: number, z: number) {
  f.loft(
    hot,
    x,
    [
      [y, 0.085, 0.085, z, 0.6],
      [y + 0.015, 0.1, 0.1, z, 0.85],
      [y + 0.09, 0.09, 0.09, z],
      [y + 0.15, 0.062, 0.062, z, 1.08],
      [y + 0.165, 0.066, 0.066, z],
    ],
    18,
    1,
    0.5
  )
  f.rod(cream, [x, y + 0.165, z], [x, y + 0.174, z], 0.066, 18, 0.3, 0.05)
  f.rod(black, [x, y + 0.17, z], [x, y + 0.2, z], 0.013, 8, 0.4)
  f.rod(hot, [x - 0.08, y + 0.08, z], [x - 0.15, y + 0.155, z], 0.02, 8, 0.45, 0.012)
  f.path(
    black,
    [
      [x + 0.075, y + 0.13, z],
      [x + 0.14, y + 0.135, z],
      [x + 0.135, y + 0.06, z],
      [x + 0.095, y + 0.04, z],
    ],
    0.01,
    0.3
  )
}

function duck(f: Forms, x: number, y: number, z: number) {
  const yellow = 0xf6bd22
  f.ball(yellow, x, y + 0.036, z, 0.062, 0.038, 0.045, 14, 0.35)
  f.rod(yellow, [x + 0.045, y + 0.045, z], [x + 0.078, y + 0.071, z], 0.022, 8, 0.35, 0.005)
  f.ball(yellow, x - 0.035, y + 0.092, z, 0.034, 0.034, 0.032, 12, 0.35)
  f.rod(0xe8641c, [x - 0.06, y + 0.088, z], [x - 0.086, y + 0.085, z], 0.013, 8, 0.3, 0.008)
  for (const s of [-1, 1]) f.ball(black, x - 0.054, y + 0.101, z + s * 0.021, 0.006, 0.007, 0.006, 6, 0.6)
}

/** The regulation glass fish, nose left, on its crocheted doily. */
function glassFish(f: Forms, x: number, y: number, z: number) {
  const glass = 0x1c93b4,
    amber = 0xf08a35
  f.loft(
    0x0e5975,
    x,
    [
      [y, 0.05, 0.036, z],
      [y + 0.01, 0.052, 0.038, z],
      [y + 0.03, 0.018, 0.016, z],
    ],
    12,
    1,
    0.6
  )
  f.patch(
    glass,
    16,
    10,
    (i, j) => {
      const t = j / 10,
        a = (i * Math.PI) / 8,
        r = Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.9)) ** 0.7
      return [
        x - 0.12 + 0.21 * t,
        y + 0.07 + 0.02 * Math.sin(t * 4) + 0.044 * r * Math.cos(a),
        z + 0.03 * r * Math.sin(a),
      ]
    },
    0.62,
    (i, j) => 0.72 + 0.7 * (j / 10) * (i % 8 ? 1 : 1.3)
  )
  for (const s of [-1, 1]) {
    f.panel(
      amber,
      [
        [x + 0.075, y + 0.062, z],
        [x + 0.145, y + 0.062 + s * 0.062, z + 0.014],
        [x + 0.118, y + 0.062, z],
      ],
      0.6,
      [0.6, 1.5, 1]
    )
    f.rod(cream, [x - 0.083, y + 0.087, z + s * 0.018], [x - 0.083, y + 0.087, z + s * 0.026], 0.011, 10, 0.3)
    f.rod(black, [x - 0.083, y + 0.087, z + s * 0.024], [x - 0.083, y + 0.087, z + s * 0.029], 0.006, 8, 0.6)
  }
  f.panel(
    amber,
    [
      [x - 0.045, y + 0.115, z],
      [x + 0.05, y + 0.138, z],
      [x + 0.045, y + 0.092, z],
    ],
    0.6
  )
}

function readingLamp(f: Forms, x: number, y: number, z: number, c: number) {
  f.rod(iron, [x, y, z], [x, y + 0.022, z], 0.085, 16, 0.3, 0.07)
  const elbow: P = [x - 0.05, y + 0.29, z - 0.04],
    head: P = [x + 0.12, y + 0.44, z + 0.09]
  for (const s of [-0.012, 0.012])
    f.path(
      brass,
      [
        [x + s, y + 0.02, z],
        [elbow[0] + s, elbow[1], elbow[2]],
        [head[0] + s, head[1], head[2]],
      ],
      0.006,
      0.5
    )
  f.rod(
    c,
    [head[0], head[1] + 0.03, head[2]],
    [head[0] + 0.03, head[1] - 0.07, head[2] + 0.03],
    0.026,
    14,
    0.4,
    0.078
  )
}

const desktop = 0.772

/** Issued to every desk alike. What people have added since is in desk(). */
function deskSet(f: Forms) {
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const y = 0.195 + i * 0.205
      f.rod(brass, [s * 1.2 - 0.065, y, 0.237], [s * 1.2 + 0.065, y, 0.237], 0.007, 6, 0.55)
      for (const u of [-0.06, 0.06]) f.rod(brass, [s * 1.2 + u, y, 0.215], [s * 1.2 + u, y, 0.24], 0.006, 5, 0.55)
    }
  readingLamp(f, -1.32, desktop, -0.45, 0x2f6a58)
}

function desk(room: Batch, glow: Batch, f: Forms, decals: Batch, screens: Batch, n: number) {
  const top = desktop,
    rng = random(410 + n)
  room.box(0, 0.748, -0.2, 2.96, 0.044, 0.92, oak, true)
  room.box(0, 0.7705, -0.2, 2.88, 0.003, 0.84, 0x33504a)
  room.box(0, 0.716, -0.2, 2.9, 0.026, 0.86, 0x5d3825)
  room.box(0, 0.43, -0.58, 2.1, 0.52, 0.03, walnut)
  for (const s of [-1, 1]) {
    room.box(s * 1.2, 0.385, -0.2, 0.48, 0.64, 0.8, walnut)
    room.box(s * 1.2, 0.035, -0.2, 0.42, 0.07, 0.72, black)
    for (let i = 0; i < 3; i++) room.box(s * 1.2, 0.165 + i * 0.205, 0.207, 0.44, 0.187, 0.02, oak)
  }
  for (const [i, x] of [-0.62, 0.55].entries()) {
    screens.panel(x, top + 0.327, -0.144, 0.548, 0.374, monitor((n * 2 + i) % monitors))
    const at = (u: number, h: number, v: number): Vec => [x - 0.02 + u, top + h, 0.075 + v]
    decals.quad(
      at(-0.222, 0.021, 0.076),
      at(0.222, 0.021, 0.076),
      at(0.222, 0.042, -0.078),
      at(-0.222, 0.042, -0.078),
      0xffffff,
      print(printed.keys)
    )
  }
  glow.box(-1.169, top + 0.37, -0.329, 0.1, 0.008, 0.1, 0xffd58e, true)
  // Lever arch files, each labelled in the same hand.
  for (let i = 0; i < 4 - (n % 2); i++) {
    const x = 1.05 + i * 0.088
    room.box(x, top + 0.155, -0.5, 0.079, 0.31, 0.25, [0x7a2a2b, 0x2f5570, 0x3f5c40, 0x292a33][(i + n) % 4])
    decals.panel(x, top + 0.18, -0.373, 0.052, 0.15, print(printed.spine))
  }
  for (let i = 0; i < 3; i++)
    sheet(
      decals,
      0.02 + i * 0.03,
      top + 0.002 + i * 0.0015,
      -0.02 - i * 0.02,
      0.2,
      0.283,
      print(printed.papers[(n + i) % 3]),
      0.4 * rng() - 0.2
    )
  sheet(decals, 1.13, top + 0.003, -0.06, 0.2, 0.283, print(printed.papers[(n + 1) % 3]), -0.18)
  telephone(f, -1.18, top, -0.08, n === 1 ? hot : [0x2f3b39, 0, 0xc9b88f][n], n !== 1)
  mug(f, 0.96, top, 0.1, [cream, 0x39748c, 0xd8953c][n])
  const roof = top + 0.55
  if (n === 0) {
    sheet(decals, -0.62, roof + 0.004, -0.3, 0.46, 0.25, print(printed.doily))
    decals.panel(-0.62, roof - 0.045, -0.151, 0.46, 0.1, print(printed.lace))
    glassFish(f, -0.62, roof + 0.007, -0.27)
  }
  if (n === 1) towel(f, -0.02, 1.055, 0.605, 0.3, 0.42, cream)
  if (n === 2) {
    duck(f, 0.5, roof, -0.24)
    kettle(f, 0.02, top, -0.36)
  }
}

function sofa(f: Forms) {
  for (const x of [-2.6, -0.93, 0.93, 2.6])
    for (const z of [-0.52, 0.48]) f.rod(brass, [x, 0.15, z], [x * 1.008, 0, z * 1.06], 0.03, 8, 0.6, 0.018)
  const dark = 0x57301c,
    piping = 0xb9834a
  pad(f, dark, [0, 0.29, -0.01], [5.52, 0.12, 1.24])
  pad(f, dark, [0, 0.58, -0.6], [5.62, 0.66, 0.2], 0.12, piping)
  for (const s of [-1, 1]) {
    pad(f, leather, [s * 2.85, 0.44, 0.0], [0.23, 0.44, 1.32], 0.05, piping)
    pad(f, oak, [s * 2.85, 0.675, 0.02], [0.17, 0.035, 1.12], 0.3)
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.83
    pad(f, leather, [x, 0.44, 0.11], [1.8, 0.21, 1.08], 0, piping)
    pad(f, leather, [x, 0.71, -0.4], [1.8, 0.41, 0.24], 0.03, piping)
    for (const u of [-0.45, 0, 0.45]) {
      f.box(0x3c2114, x + u, 0.71, -0.279, 0.007, 0.3, 0.005)
      f.ball(dark, x + u, 0.73, -0.276, 0.02, 0.02, 0.012, 8, 0.3)
    }
  }
}

function leftBehind(f: Forms, decals: Batch, side: number) {
  pad(f, 0xd29a35, [side * 2.4, 0.73, -0.14], [0.44, 0.4, 0.17], 0.02, 0xf2d9a0)
  if (side > 0) {
    towel(f, -1.83, 0.935, -0.53, 0.5, 0.36, 0xdfe7dd)
    duck(f, -2.85, 0.692, 0.32)
  } else {
    pad(f, 0x2f7f7c, [2.42, 0.73, -0.18], [0.44, 0.4, 0.17], 0.02, 0xf2d9a0)
    sheet(decals, 0.55, 0.553, 0.2, 0.3, 0.42, print(printed.papers[2]), 0.5)
    mug(f, 2.85, 0.692, 0.35, cream)
  }
}

function valve(f: Forms, x: number, y: number, z: number, c: number, r = 0.1) {
  f.rod(0x9c6a3a, [x, y - 0.09, z], [x, y + 0.09, z], 0.062, 10, 0.4)
  for (const s of [-1, 1]) f.rod(0x6d7274, [x, y + s * 0.09, z], [x, y + s * 0.115, z], 0.082, 10, 0.4)
  f.rod(0xb98a4a, [x, y, z], [x, y, z + 0.1], 0.02, 8, 0.5)
  ring(f, c, [x, y, z + 0.1], r, 0.012, 12)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.5
    f.rod(c, [x, y, z + 0.1], [x + r * Math.cos(a), y + r * Math.sin(a), z + 0.1], 0.008, 5, 0.3)
  }
  f.rod(brass, [x, y, z + 0.09], [x, y, z + 0.116], 0.018, 8, 0.5)
}

function gauge(f: Forms, x: number, y: number, z: number) {
  f.rod(brass, [x, y - 0.17, z], [x, y - 0.06, z], 0.012, 6, 0.5)
  f.rod(brass, [x, y, z - 0.015], [x, y, z + 0.024], 0.104, 20, 0.5)
}

/** Oil paint to shoulder height, as in any stairwell. */
function panelling(room: Batch, glow: Batch, length: number, bays: number) {
  const w = length / bays
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * w - length / 2
    room.box(x, 0.66, 0, w - 0.02, 1.26, 0.1, i % 2 ? 0x2b5752 : 0x2f5e57)
    room.box(x, 2.92, 0, w - 0.02, 3.2, 0.1, i % 2 ? 0x59505c : 0x625764)
    room.box(x, 1.31, 0.012, w - 0.02, 0.05, 0.12, walnut)
    room.box(x, 0.07, 0.02, w - 0.02, 0.14, 0.12, black)
    if (i) room.box(x - w / 2, 2.36, 0.07, 0.085, 4.62, 0.1, 0x231f31)
    glow.box(x, 3.92, 0.08, w - 0.1, 0.047, 0.07, 0xf3bd86)
  }
}

/** Cast iron, fourteen columns, never known to be warm. */
function radiator(f: Forms) {
  for (let i = 0; i < 14; i++) {
    f.loft(
      0xb9b29c,
      (i - 6.5) * 0.085,
      [
        [0.16, 0.022, 0.03, 0.14, 0.6],
        [0.2, 0.034, 0.055, 0.14, 0.8],
        [0.76, 0.034, 0.055, 0.14],
        [0.81, 0.022, 0.03, 0.14, 1.1],
      ],
      8,
      0.7,
      0.12
    )
  }
  for (const y of [0.25, 0.71]) f.rod(0xa39c86, [-0.62, y, 0.14], [0.62, y, 0.14], 0.024, 8, 0.12)
  f.path(
    0xa39c86,
    [
      [0.62, 0.25, 0.14],
      [0.76, 0.25, 0.14],
      [0.76, 0.02, 0.14],
    ],
    0.02,
    0.12
  )
  f.rod(hot, [0.68, 0.25, 0.14], [0.68, 0.25, 0.2], 0.03, 8, 0.3)
}

/** Lagged mains under the ceiling, flow above return. */
function mains(f: Forms) {
  for (const [y, tint] of [
    [3.38, hot],
    [2.86, cold],
  ]) {
    const z = 0.31
    f.rod(cladding, [-7.95, y, z], [7.95, y, z], 0.165, 12, 0.16)
    for (let i = 0; i < 16; i++) {
      const x = -7.5 + i
      f.rod(0xa3a498, [x - 0.018, y, z], [x + 0.018, y, z], 0.17, 12, 0.24)
      if (i % 2) continue
      f.rod(iron, [x + 0.48, y, z], [x + 0.52, y, z], 0.174, 12, 0.2)
      f.box(iron, x + 0.5, y - 0.02, 0.1, 0.05, 0.06, 0.2)
    }
    for (const x of [-5, -1, 3, 7]) {
      f.rod(tint, [x - 0.16, y, z], [x + 0.16, y, z], 0.1685, 12, 0.24)
    }
    for (const s of [-1, 1]) f.rod(iron, [s * 7.86, y, z], [s * 7.96, y, z], 0.215, 12, 0.1)
    for (const x of [-3, 1, 5]) f.box(tint, x, y, z + 0.168, 0.86, 0.225, 0.012, 0.15)
  }
}

/** One district's tap: flow, return, a wheel on each and a gauge. */
function riser(f: Forms, wide: boolean) {
  const z = 0.17,
    r = wide ? 0.075 : 0.05
  for (const [x, tint, y] of [
    [-0.17, hot, 3.3],
    [0.17, cold, 2.78],
  ]) {
    f.path(
      tint,
      [
        [x, y, 0.3],
        [x, y - 0.24, z],
        [x, 0.06, z],
      ],
      r,
      0.3
    )
    for (const h of [0.42, 1.02, 2.5]) f.rod(iron, [x, h - 0.02, z], [x, h + 0.02, z], r + 0.012, 10, 0.3)
    f.rod(iron, [x, 0.05, z], [x, 0.09, z], r + 0.05, 12, 0.3)
  }
  valve(f, -0.17, 1.42, z, hot, wide ? 0.15 : 0.11)
  valve(f, 0.17, 1, z, cold, 0.09)
  gauge(f, -0.17, 1.82, z + 0.075)
  f.rod(iron, [0.17, 1.82, z + 0.06], [0.17, 1.82, z + 0.1], 0.062, 14, 0.3)
  f.box(iron, 0, 2.18, 0.262, 0.92, 0.232, 0.02, 0.2)
}

function schematic(f: Forms, decals: Batch, screens: Batch) {
  const w = 6.2,
    h = 1.45,
    y = 1.86
  f.box(0x11171b, 0, y, 0.1, w + 0.16, h + 0.16, 0.1, 0.12)
  for (const s of [-1, 1]) {
    f.rod(
      0x8d9291,
      [s * (w / 2 + 0.07), y - h / 2 - 0.07, 0.15],
      [s * (w / 2 + 0.07), y + h / 2 + 0.07, 0.15],
      0.018,
      6,
      0.5
    )
    f.rod(
      0x8d9291,
      [-w / 2 - 0.07, y + s * (h / 2 + 0.07), 0.15],
      [w / 2 + 0.07, y + s * (h / 2 + 0.07), 0.15],
      0.018,
      6,
      0.5
    )
  }
  screens.panel(0, y, 0.156, w, h, board)
  // Rules on the left, and a clock nobody has wound since the lunch break.
  f.box(walnut, -4.6, 1.9, 0.07, 0.72, 0.99, 0.05)
  decals.panel(-4.6, 1.9, 0.098, 0.64, 0.907, print(printed.rules))
  f.rod(iron, [4.6, 2.05, 0.05], [4.6, 2.05, 0.115], 0.25, 28, 0.35, 0.235)
  decals.panel(4.6, 2.05, 0.118, 0.43, 0.43, print(printed.clock))
}

function displays(office: T.Group, screens: Batch) {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 896
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const paint = new T.MeshBasicMaterial({ map, vertexColors: true })
  screens.emit(office, paint, 'Schema rețelei')
  let shown: Water | undefined
  return (water: Water) => {
    if (water === shown) return
    shown = water
    drawScreens(c.getContext('2d')!, water)
    map.needsUpdate = true
    paint.color.setScalar(water === 'sealed' ? 0.8 : 1.5)
  }
}

export function dispatchRoom(office: T.Group, room: Batch, glow: Batch, paper: T.MeshLambertMaterial) {
  const fittings = new Fittings(),
    decals = new Batch(),
    screens = new Batch()
  const all = [room, glow, decals, screens]
  const stand = (x: number, z: number, yaw: number, id?: string) => {
    for (const g of all) g.frame(x, z, yaw)
    fittings.stand(x, z, yaw, id)
  }
  const model = (draw: (f: Forms) => void) => {
    const shape = new Forms()
    draw(shape)
    return shape
  }
  const set = model(deskSet),
    screen = model((f) => {
      terminal(f, 0, desktop, 0xc3b28d)
      keyboard(f, -0.02, desktop, 0.075, 0xb3a27e)
    }),
    seat = model((f) => chair(f, 0, 0, 0x43615c)),
    couch = model(sofa),
    pipes = model(mains),
    tap = model((f) => riser(f, false)),
    poolTap = model((f) => riser(f, true)),
    heater = model(radiator)
  workDesks.forEach(({ x, z }, n) => {
    // Every screen faces the middle of the room.
    const yaw = z > 26 ? Math.PI : 0,
      id = 'afi:desk:' + z
    stand(x, z, yaw, id)
    for (const g of [room, decals]) g.beginProp('bench', id)
    for (const g of [glow, screens]) g.beginProp('bench', id, 'hide')
    room.pool(0, 0, 4.7, 2.4)
    fittings.add(set)
    for (const u of [-0.62, 0.55]) fittings.add(screen, u)
    fittings.add(seat, -0.02, 0.36, [0.2, 0, -0.14][n])
    desk(room, glow, fittings.add(), decals, screens, n)
    for (const g of all) g.endProp()
  })
  for (const side of [-1, 1]) {
    const yaw = side > 0 ? Math.PI : 0,
      id = 'afi:sofa:' + side
    stand(21, 26 + side * 5.09, yaw, id)
    for (const g of [room, decals]) g.beginProp('bench', id)
    room.pool(0, 0, 9.3, 4.2)
    room.box(0, 0.19, -0.02, 5.5, 0.1, 1.2, 0x4a2c20, true)
    fittings.add(couch)
    leftBehind(fittings.add(), decals, side)
    for (const g of [room, decals]) g.endProp()
    stand(25, side > 0 ? 38.79 : 15.23, yaw)
    panelling(room, glow, 16, 8)
    fittings.add(pipes)
    for (const x of [-3, 1, 5]) {
      decals.panel(x, 3.38, 0.486, 0.82, 0.205, print(printed.supply))
      decals.panel(x, 2.86, 0.486, 0.82, 0.205, print(printed.back))
    }
    if (side < 0) schematic(fittings.add(), decals, screens)
    else
      districts.forEach((_, i) => {
        const x = -6 + i * 2
        fittings.add(i === 6 ? poolTap : tap, x)
        decals.panel(x, 2.18, 0.274, 0.88, 0.205, print(printed.names[i]))
        screens.panel(x - 0.17, 1.82, 0.271, 0.186, 0.186, onScreen(pressure(i)))
        screens.panel(x + 0.17, 1.82, 0.272, 0.09, 0.09, lamp(i))
      })
  }
  // Either side of the lift. The washing is on the radiators out of habit.
  for (const [z, length, dry] of [
    [19.55, 8.8, 0xd8d2bd],
    [33.45, 10.6, 0x9c3b34],
  ]) {
    stand(17.04, z, Math.PI / 2)
    panelling(room, glow, length, Math.round(length / 2))
    for (const x of [-1.06, 1.06]) fittings.add(heater, x)
    towel(fittings.add(), 0.91, 0.83, 0.14, 0.5, 0.42, dry)
  }
  stand(0, 0, 0)
  const { material: enamel } = fittings.emit(office, 'Mobilier dispecerat')
  const notes = paper.clone()
  decals.emit(office, notes, 'Hârtii dispecerat')
  const show = displays(office, screens)
  return (live: boolean, supply?: WaterSupply) => {
    show(live ? (supply ?? 'city') : 'sealed')
    for (const m of [enamel, notes]) m.color.setScalar(live ? 0.94 : 0.52)
  }
}

/** The network as it was presented for approval. Under glass, so nobody asks. */
function cityModel(front: Batch, f: Forms, decals: Batch, glass: Batch) {
  const deck = 0.62,
    rng = random(1989)
  front.box(0, 0.05, 0, 2.7, 0.1, 3.7, black)
  front.box(0, 0.33, 0, 2.9, 0.48, 3.9, 0x4e3022)
  for (let i = 0; i < 27; i++)
    for (const s of [-1, 1]) front.box(-1.43 + i * 0.11, 0.33, s * 1.965, 0.062, 0.47, 0.04, i % 4 ? oak : walnut)
  for (let i = 0; i < 36; i++)
    for (const s of [-1, 1]) front.box(s * 1.465, 0.33, -1.925 + i * 0.11, 0.04, 0.47, 0.062, i % 4 ? oak : walnut)
  front.box(0, 0.593, 0, 3, 0.05, 4, 0x3a251d)
  sheet(decals, 0, deck, 0, 2.82, 3.82, print(printed.ground))
  for (const s of [-1, 1]) {
    // A finish over 1 is lit from within.
    f.box(0xffb865, s * 1.44, deck + 0.004, 0, 0.022, 0.014, 3.88, 2.4)
    f.box(0xffb865, 0, deck + 0.004, s * 1.94, 2.9, 0.014, 0.022, 2.4)
    for (const u of [-1, 1])
      f.rod(brass, [s * 1.475, deck, u * 1.975], [s * 1.475, 0.985, u * 1.975], 0.013, 8, 0.6)
    f.rod(brass, [s * 1.475, 0.985, -1.975], [s * 1.475, 0.985, 1.975], 0.013, 6, 0.6)
    f.rod(brass, [-1.475, 0.985, s * 1.975], [1.475, 0.985, s * 1.975], 0.013, 6, 0.6)
    glass.quad(
      [-1.47, deck, s * 1.975],
      [1.47, deck, s * 1.975],
      [1.47, 0.98, s * 1.975],
      [-1.47, 0.98, s * 1.975],
      0x9fc4cc
    )
    glass.quad(
      [s * 1.475, deck, -1.97],
      [s * 1.475, deck, 1.97],
      [s * 1.475, 0.98, 1.97],
      [s * 1.475, 0.98, -1.97],
      0x9fc4cc
    )
  }
  glass.quad([-1.47, 0.99, 1.97], [1.47, 0.99, 1.97], [1.47, 0.99, -1.97], [-1.47, 0.99, -1.97], 0x9fc4cc)
  const y = deck + 0.03
  const pipe = (points: [number, number][], r: number, c: number, finish: number) =>
    f.path(
      c,
      points.map(([x, z]): P => [x, y, z]),
      r,
      finish
    )
  // One main runs the length of the city, and it is not going to Scara B.
  pipe(
    [
      [-0.95, -1.25],
      [-0.95, -0.2],
      [0.1, 0.35],
      [0.1, 1.2],
      [0.42, 1.2],
    ],
    0.026,
    0xff4a22,
    2
  )
  pipe(
    [
      [-0.87, -1.25],
      [-0.87, -0.25],
      [0.18, 0.3],
      [0.18, 1.12],
      [0.42, 1.12],
    ],
    0.014,
    0x3d9bff,
    1.6
  )
  const branches: [number, number, number, number][] = [
    [-0.95, -0.75, -1.25, -0.75],
    [-0.87, -0.95, 0.95, -0.95],
    [-0.4, 0.05, 1.15, -0.25],
    [0.1, 0.75, -1.15, 0.75],
    [-0.62, -0.03, -0.62, 1.45],
  ]
  for (const [a, b, c, d] of branches) {
    pipe(
      [
        [a, b],
        [c, d],
      ],
      0.009,
      0x8c5a4c,
      0.2
    )
    f.rod(
      0xd9c08d,
      [a + (c - a) * 0.15, y, b + (d - b) * 0.15],
      [a + (c - a) * 0.15, y + 0.03, b + (d - b) * 0.15],
      0.022,
      8,
      0.5
    )
  }
  const clear = (x: number, z: number) => {
    const near = (a: number, b: number, c: number, d: number, m: number) => {
      const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)))
      return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < m
    }
    return !(
      near(-0.91, -1.6, -0.91, -0.2, 0.17) ||
      near(-0.91, -0.2, 0.14, 0.33, 0.16) ||
      near(0.14, 0.33, 0.14, 1.2, 0.15) ||
      branches.some(([a, b, c, d]) => near(a, b, c, d, 0.09)) ||
      near(-1.4, 0.42, 1.4, -0.62, 0.1) ||
      (Math.abs(x - 0.8) < 0.5 && Math.abs(z - 1.2) < 0.42) ||
      (Math.abs(x - 0.85) < 0.36 && Math.abs(z + 1.45) < 0.34) ||
      (Math.abs(x + 0.95) < 0.42 && z < -1.2) ||
      (Math.abs(x + 1.05) < 0.24 && Math.abs(z - 1.35) < 0.24) ||
      (x < -0.38 && z > 1.3) ||
      (x > 0.3 && z > 1.4)
    )
  }
  const tones = [0xd9cdb2, 0xc4b697, 0xb8b4a8, 0xe2d8c3, 0xa99a83]
  for (let i = -6; i <= 6; i++)
    for (let j = -9; j <= 9; j++) {
      const x = i * 0.2 + (rng() - 0.5) * 0.05,
        z = j * 0.2 + (rng() - 0.5) * 0.05,
        tall = 0.05 + rng() ** 2 * 0.17,
        long = rng() > 0.5
      const c = tones[Math.floor(rng() * 5)]
      if (!clear(x, z)) continue
      f.box(c, x, deck + tall / 2, z, long ? 0.14 : 0.07, tall, long ? 0.065 : 0.13, 0.04)
      const u = long ? 0.06 : 0.025,
        v = long ? 0.0225 : 0.055,
        roof = deck + tall + 0.003
      f.panel(0x6d6154, [
        [x - u, roof, z + v],
        [x + u, roof, z + v],
        [x + u, roof, z - v],
        [x - u, roof, z - v],
      ])
    }
  // Two cooling towers and their stacks.
  for (const [x, z] of [
    [-1.12, -1.58],
    [-0.8, -1.62],
  ])
    f.loft(
      0xd5cdbd,
      x,
      [
        [deck, 0.12, 0.12, z, 0.7],
        [deck + 0.09, 0.085, 0.085, z, 0.9],
        [deck + 0.18, 0.076, 0.076, z],
        [deck + 0.24, 0.088, 0.088, z, 1.1],
      ],
      16,
      1,
      0.05
    )
  for (let i = 0; i < 6; i++)
    f.rod(
      i % 2 ? cream : hot,
      [-0.62, deck + i * 0.055, -1.5],
      [-0.62, deck + (i + 1) * 0.055, -1.5],
      0.022,
      10,
      0.1
    )
  f.box(0xb0a48f, -0.95, deck + 0.05, -1.32, 0.3, 0.1, 0.12, 0.05)
  // The House, to the only scale it accepts.
  for (const [w, h, d] of [
    [0.6, 0.09, 0.5],
    [0.46, 0.16, 0.36],
    [0.3, 0.24, 0.22],
    [0.14, 0.29, 0.12],
  ])
    f.box(0xf0e4c6, 0.85, deck + h / 2, -1.45, w, h, d, 0.1)
  // The protocol pool: heated, tiled and labelled "strategic reserve".
  f.box(0xf4ead2, 0.82, deck + 0.02, 1.2, 0.8, 0.04, 0.6, 0.1)
  f.box(0x2fe0d8, 0.78, deck + 0.043, 1.2, 0.56, 0.008, 0.34, 2)
  for (const s of [-1, 0, 1]) f.box(0xd8573a, 1.13, deck + 0.052, 1.2 + s * 0.16, 0.1, 0.016, 0.045)
  f.box(0xf4ead2, 0.45, deck + 0.075, 1.2, 0.12, 0.008, 0.04)
  f.rod(iron, [0.41, deck + 0.03, 1.2], [0.41, deck + 0.075, 1.2], 0.008, 6)
  // Scara B: a cleared plot, a pin and a tag.
  f.rod(hot, [-1.05, deck, 1.35], [-1.05, deck + 0.13, 1.35], 0.005, 6, 0.3)
  f.ball(hot, -1.05, deck + 0.14, 1.35, 0.02, 0.02, 0.02, 10, 0.5)
  f.box(0x15191c, 0, 0.37, 1.993, 1.62, 0.33, 0.012, 0.2)
  decals.panel(0, 0.37, 2, 1.56, 0.29, print(printed.placard))
  const l = -1.499
  f.box(0x15191c, l + 0.005, 0.37, 0, 0.012, 0.33, 1.62, 0.2)
  decals.quad(
    [l - 0.001, 0.225, -0.78],
    [l - 0.001, 0.225, 0.78],
    [l - 0.001, 0.515, 0.78],
    [l - 0.001, 0.515, -0.78],
    0xffffff,
    print(printed.placard)
  )
}

/** Back to back, so that both queues can see they are not first. */
function waitingBench(front: Batch, fittings: Fittings, decals: Batch) {
  const w = 5.9,
    f = fittings.add()
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      front.box(0, 0.455 - 0.004 * i, s * (0.235 + i * 0.105), w, 0.032, 0.088, i % 2 ? oak : walnut, true)
    for (let i = 0; i < 4; i++) {
      const y = 0.6 + i * 0.12,
        z = s * (0.165 - i * 0.024)
      front.box(0, y, z, w, 0.098, 0.028, i % 2 ? walnut : oak, true)
    }
  }
  front.box(0, 1.055, 0, w, 0.05, 0.2, walnut, true)
  const frame = new Forms()
  frame.rod(iron, [0, 0, 0.012], [0, 1.03, 0.012], 0.024, 8, 0.12)
  frame.path(
    iron,
    [
      [0, 0.62, 0.13],
      [0, 0.44, 0.17],
      [0, 0.42, 0.7],
      [0, 0.2, 0.62],
      [0, 0.02, 0.7],
    ],
    0.022,
    0.12
  )
  frame.path(
    iron,
    [
      [0, 0.76, 0.12],
      [0, 0.72, 0.5],
      [0, 0.62, 0.66],
      [0, 0.43, 0.66],
    ],
    0.018,
    0.12
  )
  pad(frame, oak, [0, 0.745, 0.36], [0.07, 0.032, 0.42], 0.05)
  frame.rod(brass, [0, 0, 0.7], [0, 0.02, 0.7], 0.05, 10, 0.5)
  for (const x of [-2.85, -0.98, 0.98, 2.85]) for (const yaw of [0, Math.PI]) fittings.add(frame, x, 0, yaw)
  for (const s of [-1, 1]) {
    front.frame(22, 36, s > 0 ? 0 : Math.PI)
    decals.frame(22, 36, s > 0 ? 0 : Math.PI)
    f.box(brass, 0, 1.135, s * 0.012, 1.3, 0.12, 0.02, 0.4)
    decals.panel(0, 1.135, 0.024, 1.26, 0.105, print(printed.wait))
  }
  // Somebody has gone to ask at the window. They will be back.
  kettle(f, 1.9, 0.472, -0.42)
  pad(f, 0xd9e2d6, [1.45, 0.5, -0.42], [0.42, 0.055, 0.3], 0)
  pad(f, 0x3f8f92, [1.45, 0.548, -0.42], [0.4, 0.045, 0.28], 0)
  duck(f, 1.45, 0.57, -0.42)
}

export function lobbyFittings(campus: T.Group, front: Batch, paper: T.MeshLambertMaterial) {
  const fittings = new Fittings(),
    decals = new Batch(),
    glass = new Batch()
  const all = [front, decals, glass]
  for (const [id, x, z] of [
    ['afi:storage', 24, 19],
    ['afi:bench', 22, 36],
  ] as const) {
    const plinth = id === 'afi:storage'
    for (const g of all) g.frame(x, z).beginProp(plinth ? 'cabinet' : 'bench', id)
    front.pool(0, 0, plinth ? 5.2 : 8.6, plinth ? 6.1 : 3.8)
    fittings.stand(x, z, 0, id)
    if (plinth) cityModel(front, fittings.add(), decals, glass)
    else waitingBench(front, fittings, decals)
    for (const g of all) g.endProp()
  }
  front.frame()
  fittings.emit(campus, 'Macheta termoficării')
  decals.emit(campus, paper, 'Etichete AFI')
  glass.emit(
    campus,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.13,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
    }),
    'Vitrina machetei'
  )
}

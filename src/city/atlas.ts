import { evidencePhoto } from '../render/protocol.ts'
import { atlasInk } from '../render/ink.ts'
import { CanvasTexture, SRGBColorSpace } from 'three'

export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

type Context = CanvasRenderingContext2D
export type Tile = [number, number, number, number]
export const facade = (i: number): Tile => [(i % 4) * 1024, Math.floor(i / 4) * 1024, 1024, 1024]
export const shop = (i: number): Tile => [(i % 8) * 512, 3072 + Math.floor(i / 8) * 256, 512, 256]
export const neon = (i: number): Tile => [1536 + i * 128, 3584, 128, 512]
export const foliage = (i: number): Tile => [512 * i, 3584, 512, 512]
export const bark: Tile = [3840, 3584, 56, 256]
export const service = (i: number): Tile => [3896, 3584 + i * 128, 200, 128]
export const grate: Tile = [3584, 3968, 128, 128]
export const workshop: Tile = [3712, 3968, 240, 128]
export const grass: Tile = [3584, 3584, 256, 256]
export const broadcaster: Tile = [3584, 3840, 512, 122]
export const blank: Tile = [4032, 4032, 32, 32]
export const banner: Tile = [2560, 3584, 1024, 144]
export const flag: Tile = [2560, 3744, 240, 336]
export const metro: Tile = [2816, 3744, 256, 256]
export const notice: Tile = [3088, 3744, 224, 336]
export const bistro: Tile = [3328, 3744, 256, 256]

function texture(size: number, height = size) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = height
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return { map, g: atlasInk(canvas) }
}

function inside(g: Context, [x, y, w, h]: Tile, draw: () => void) {
  g.save()
  g.translate(x, y)
  g.beginPath()
  g.rect(0, 0, w, h)
  g.clip()
  draw()
  g.restore()
}

function fill(g: Context, color: string | CanvasGradient, x: number, y: number, w: number, h: number) {
  g.fillStyle = color
  g.fillRect(x, y, w, h)
}
function gradient(g: Context, y: number, h: number, top: string, bottom: string) {
  const grad = g.createLinearGradient(0, y, 0, y + h)
  grad.addColorStop(0, top)
  grad.addColorStop(1, bottom)
  return grad
}
function label(
  g: Context,
  text: string,
  color: string,
  x: number,
  y: number,
  size: number,
  width: number,
  font = 'Arial, sans-serif'
) {
  g.font = '900 ' + size + 'px ' + font
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = color
  g.fillText(text, x, y, width)
}
function poly(g: Context, color: string, pts: number[]) {
  g.fillStyle = color
  g.beginPath()
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
  g.closePath()
  g.fill()
}
function star(g: Context, x: number, y: number, r: number, color: string) {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? r * 0.42 : r
    pts.push(x + Math.sin((i * Math.PI) / 5) * radius, y - Math.cos((i * Math.PI) / 5) * radius)
  }
  poly(g, color, pts)
}

// Distinct modes of disrepair. A blown-out pane has no glass reflection. A
// boarded one gets strips of salvaged timber, nail heads and an offset shadow.
export function brokenWindow(
  g: Context,
  rnd: () => number,
  x: number,
  y: number,
  w: number,
  h: number,
  boarded = false
) {
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  g.translate(x, y)
  const inset = 2 + rnd() * 3
  const pts: number[] = []
  for (let i = 0; i < 5; i++) pts.push((i * w) / 4, inset + rnd() * h * 0.21)
  for (let i = 0; i < 5; i++) pts.push(w - inset - rnd() * w * 0.18, (i * h) / 4)
  for (let i = 4; i >= 0; i--) pts.push((i * w) / 4, h - inset - rnd() * h * 0.25)
  for (let i = 4; i >= 0; i--) pts.push(inset + rnd() * w * 0.17, (i * h) / 4)
  g.save()
  g.translate(-1, -1.7)
  poly(g, '#c7d7d4be', pts)
  g.restore()
  poly(g, '#0e1114', pts)
  for (let j = 0; j < 4; j++) {
    const u = rnd() * w
    poly(g, '#95a7a5a4', [u, h, u + 4, h - 12 * rnd(), u + 11, h])
  }
  if (boarded) {
    for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++) {
      g.save()
      g.translate(w / 2, h / 2 + i * h * 0.13 - h * 0.2)
      g.rotate((rnd() - 0.5) * 1.25)
      const bh = h * (0.08 + rnd() * 0.09)
      fill(g, '#070909cf', -w, 3, w * 2, bh + 2)
      fill(g, rnd() > 0.5 ? '#77644c' : '#8c7862', -w, 0, w * 2, bh)
      fill(g, '#cca773', -w, 0, w * 2, 1.3)
      for (let j = 0; j < 9; j++) fill(g, '#3b261b66', -w * 0.6 + rnd() * w, rnd() * bh, rnd() * w * 0.37, 0.7)
      for (const sign of [-1, 1]) fill(g, '#262127', sign * w * 0.41, bh * 0.4, 2, 2)
      g.restore()
    }
  }
  g.restore()
}

function seep(g: Context, rnd: () => number, x: number, y: number, w: number, h: number) {
  g.save()
  g.translate(x, y)
  for (let i = 0; i < 47; i++) {
    const width = 1 + rnd() * w * 0.31
    const xx = rnd() * (w - width)
    const length = h * (0.15 + 0.85 * rnd() ** 2)
    fill(g, gradient(g, 0, length, '#211d1888', '#20190e00'), xx, 0, width, length)
    if (i % 5 === 0) fill(g, '#9b5b2688', xx, 0, 0.8, length)
  }
  g.restore()
}

// A ragged plaster edge exposes a course of brickwork under the render.
function spall(g: Context, rnd: () => number, x: number, y: number, w: number, h: number) {
  const pts: number[] = []
  for (let j = 0; j < 18; j++) {
    const a = (2 * Math.PI * j) / 18,
      r = 0.61 + rnd() * 0.28
    pts.push(x + Math.cos(a) * w * r, y + Math.sin(a) * h * r)
  }
  g.save()
  g.translate(2, 2)
  poly(g, '#d7c5a5', pts)
  g.translate(-2, -2)
  poly(g, '#382f29', pts)
  g.clip()
  for (let row = 0; row < Math.ceil((h * 2) / 6); row++) {
    for (let col = 0; col < Math.ceil(w / 8) + 1; col++) {
      fill(g, rnd() > 0.6 ? '#71503a' : '#874534', x - w - 8 * (row % 2) + col * 16, y - h + row * 6, 15, 5)
    }
  }
  g.restore()
}

function tornPaper(g: Context, rnd: () => number, w: number, h: number) {
  for (let i = 0; i < 62; i++) {
    const x = rnd() * w
    fill(g, rnd() > 0.46 ? '#3d231743' : '#f1dea239', x, 0, rnd() * 6, h * rnd())
  }
  for (let i = 0; i < 180; i++) {
    const x = rnd() * w
    const y = rnd() * h
    fill(g, rnd() > 0.36 ? '#22160b61' : '#fff3ca85', x, y, 1 + rnd() * 5, 1 + rnd() * 3)
  }
  g.save()
  g.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 24; i++) {
    const x = rnd() * w
    poly(g, '#000', [x, h, x + rnd() * 14 - 7, h - h * (0.012 + rnd() ** 4 * 0.22), x + rnd() * 12, h])
  }
  g.restore()
}

// Six storeys per tile. The physical geometry selects whole floors by UV.
function paintBlock(g: Context, i: number) {
  const rnd = random(18333 + i)
  const age = random(9042 + i)
  const stone = [
    '#c3c0ae',
    '#bfc2b8',
    '#a1816f',
    '#c9b9a2',
    '#b8b2a1',
    '#a3aea6',
    '#897e78',
    '#747e7d',
    '#a08b77',
    '#777873',
    '#414a49',
    '#4a5053',
  ][i]
  const classic = i < 4,
    office = i >= 10,
    social = i >= 4 && i < 8
  const bays = office ? 9 : classic ? 5 : 6
  const w = 1024 / bays,
    h = 1024 / 6
  fill(g, stone, 0, 0, 1024, 1024)
  // Patched render, rain streaks and the shadows of recessed bays.
  for (let n = 0; n < 6800; n++) {
    fill(g, rnd() < 0.5 ? '#1c0c2208' : '#fff1c90a', rnd() * 1024, rnd() * 1024, 2 + rnd() * 12, 2 + rnd() * 60)
  }
  for (let b = 0; b < bays; b++) {
    g.save()
    g.translate(b * w, 0)
    const inset = (social && (b === 1 || b === 4)) || (i === 8 && b === 0)
    if (inset) fill(g, '#10171483', 0, 0, w, 1024)
    if (classic) {
      fill(g, '#2b183339', 0, 0, 24, 1024)
      fill(g, '#fff0d6aa', 1, 0, 6, 1024)
      fill(g, stone, 7, 0, 9, 1024)
    }
    for (let f = 0; f < 6; f++) {
      g.save()
      g.translate(0, f * h)
      if (!office) {
        fill(g, rnd() < 0.5 ? '#d9ac7233' : '#39294620', 0, 0, w, h)
        fill(g, '#2a193839', 0, 0, w, 2)
        fill(g, '#20133537', 0, 0, 2, h)
        if (classic) for (let j = 0; j < 5; j++) fill(g, '#33213550', 0, (j * h) / 5, w, 1)
      }
      const ww = w * (office ? 0.94 : inset ? 0.89 : classic ? 0.48 : 0.7)
      const wh = office ? h * 0.82 : classic ? 107 : 89
      const x = (w - ww) / 2,
        y = office ? 9 : 32
      fill(g, '#171110c7', x - 5, y - 4, ww + 10, wh + 12)
      fill(g, '#b8b9af', x - 2, y - 2, ww + 4, wh + 4)
      const lit = rnd() < (office ? 0.08 : 0.14)
      const tint = rnd() < 0.18 ? '#a4f5ff' : rnd() < 0.46 ? '#ffb077' : '#ffe4aa'
      const glass = lit
        ? gradient(g, y, wh, '#8a554a', tint)
        : gradient(g, y, wh, '#121619', rnd() < 0.4 ? '#6a6661' : '#3a4d52')
      fill(g, glass, x, y, ww, wh)
      if (lit) {
        // Ceiling strip lights, side curtains and interior shadows.
        fill(g, '#fffae5', x + ww * 0.17, y + 11, ww * 0.6, 5)
        fill(g, '#53244377', x, y, ww * rnd() * 0.52, wh)
        fill(g, '#54304166', x + ww * 0.76, y, ww * 0.24, wh)
        if (rnd() < 0.5) fill(g, '#3c203266', x, y + wh * 0.69, ww * 0.4, wh * 0.31)
      }
      if (rnd() < 0.17) {
        const slats = 4 + Math.floor(rnd() * 10)
        for (let j = 0; j < slats; j++) fill(g, '#575959', x, y + j * 6, ww, 5)
      }
      fill(g, '#161918da', x, y, ww, 7)
      fill(g, '#1b1a16c2', x, y, 7, wh)
      const frame = office ? '#211e2c' : rnd() < 0.5 ? '#38313c' : '#d6cbbd'
      const panes = classic ? 2 : inset ? 4 : 3
      if (!office) {
        for (let j = 1; j < panes; j++) fill(g, frame, x + (ww * j) / panes, y, 4, wh)
        fill(g, frame, x, y + wh * 0.28, ww, 3)
        fill(g, '#dbdec979', x - 8, y + wh + 3, ww + 16, 5)
        fill(g, gradient(g, y + wh + 8, 16, '#120918a8', '#170f2300'), x - 8, y + wh + 8, ww + 16, 16)
      }
      if (classic) {
        fill(g, '#5432407b', x - 17, y - 17, ww + 34, 13)
        fill(g, '#ffead5', x - 18, y - 21, ww + 36, 7)
        if (i !== 2) poly(g, '#fff1d4ae', [x - 20, y - 21, w / 2, y - 34, x + ww + 20, y - 21])
        if (i === 3) {
          g.beginPath()
          g.arc(w / 2, y + 23, ww / 2, Math.PI, 2 * Math.PI)
          g.fillStyle = glass
          g.fill()
          g.strokeStyle = '#79574c'
          g.lineWidth = 6
          g.stroke()
        }
      }
      if (inset) {
        fill(g, '#989688', 0, h - 42, w, 42)
        fill(g, '#39303b', 0, h - 48, w, 7)
        for (let j = 0; j < 10; j++) fill(g, '#35232c', (w * j) / 10, h - 43, 3, 38)
        if (rnd() < 0.5) {
          for (let j = 0; j < 3; j++)
            fill(g, ['#ab574e', '#e7d8b0', '#58768a'][j], 20 + j * 35, h - 51, 30, rnd() * 25 + 18)
        }
      } else if (!office && i !== 3 && rnd() < 0.29) {
        const ax = w - 42,
          ay = y + wh + 11
        fill(g, '#181322a8', ax + 4, ay + 4, 41, 28)
        fill(g, '#afac9d', ax, ay, 40, 26)
        g.beginPath()
        g.arc(ax + 14, ay + 13, 10, 0, 7)
        g.fillStyle = '#4f4951'
        g.fill()
        for (let j = 0; j < 6; j++) fill(g, '#998e7a', ax + 4, ay + 4 + j * 3, 20, 1)
        fill(g, '#cd664e', ax + 29, ay + 4, 9, 4)
      }
      if (!lit && age() < (social ? 0.38 : 0.25)) {
        const col = Math.floor(age() * panes)
        const from = office ? 0 : (col * ww) / panes
        brokenWindow(g, age, x + from + 3, y + 3, (office ? ww : ww / panes) - 5, wh - 6, !office && age() < 0.26)
        if (age() < 0.3) {
          g.save()
          g.translate(x + ww * 0.5, y + 15)
          g.rotate(Math.PI)
          seep(g, age, -ww * 0.46, 0, ww * 0.92, h * 0.54)
          g.restore()
        }
      }
      if (age() < 0.42) seep(g, age, x, y + wh + 5, ww, h * 0.34)
      if (!office && age() < 0.31)
        spall(
          g,
          age,
          age() < 0.5 ? x * 0.51 : x + ww + (w - x - ww) * 0.53,
          y + age() * wh,
          12 + age() * 16,
          15 + age() * 40
        )
      fill(g, gradient(g, 0, 25, '#120a2169', '#1d162000'), 0, 0, w, 25)
      g.restore()
    }
    g.restore()
  }
}

const stores = [
  ['FARMACIE', '#1d574d', '#8cffdf'],
  ['PÂINE CALDĂ', '#803135', '#ffe496'],
  ['APĂ POTABILĂ', '#285155', '#b6edf1'],
  ['NON STOP', '#c43827', '#fffbdd'],
  ['ELECTRO', '#182f55', '#85d7ff'],
  ['CANTINĂ', '#383127', '#ffbf78'],
  ['AMANET', '#6f3030', '#ffd958'],
  ['CARTEA', '#253239', '#fbf7da'],
  ['CAFEA • CEAI', '#452925', '#ffb789'],
  ['BIROU DE TAXE', '#212641', '#d0d5ed'],
  ['FRIZERIE', '#4d3025', '#ffad77'],
  ['COVRIGI', '#962a21', '#ffdf86'],
  ['PIESE AUTO', '#293d43', '#c8dacf'],
  ['RAȚII', '#6d3224', '#ffd5ab'],
  ['ALIMENTARA', '#5b3038', '#ffb793'],
  ['POȘTA', '#253e66', '#fff0b2'],
]
export function spill(i: number) {
  return stores[i][2]
}

function paintShop(g: Context, i: number) {
  const rnd = random(1222 + i)
  const [name, panel, light] = stores[i]
  const cafe = [2, 5, 8, 10].includes(i),
    closed = [3, 5, 6, 9, 12, 15].includes(i)
  const bakery = [1, 2, 11].includes(i)
  const door = [2, 0, 4, 3, 1][i % 5]
  const age = random(19890 + i)
  fill(g, '#211d2b', 0, 0, 512, 256)
  fill(g, gradient(g, 71, 185, '#2c1e34', cafe || bakery ? '#fe9157' : '#59687d'), 8, 71, 496, 185)
  for (let x = 0; x < 5; x++) {
    const sx = x * 96 + 14
    if (x === door) {
      fill(g, '#1a1b37a0', sx, 85, 96, 171)
      fill(g, panel, sx + 13, 141, 72, 26)
      label(g, closed ? 'ÎNCHIS' : i % 4 === 0 ? 'EVACUAT' : 'DESCHIS', light, sx + 49, 156, 14, 62)
      fill(g, '#e5be98', sx + 77, 176, 4, 26)
      fill(g, '#3e3348', sx, 239, 96, 17)
    } else if (closed) {
      fill(g, gradient(g, 106, 122, '#776575', '#302738'), sx, 102, 96, 135)
      for (let j = 0; j < 17; j++) {
        fill(g, '#201934', sx, 104 + j * 8, 96, 2)
        fill(g, '#bda68f66', sx, 106 + j * 8, 96, 1)
      }
      if (x === 3 || x === 1) {
        fill(g, '#c7ae91', sx + 22, 126, 53, 74)
        star(g, sx + 48, 147, 15, '#92273b')
        label(g, 'SIGILAT', '#631a27', sx + 48, 177, 14, 50)
      }
    } else if (cafe || bakery) {
      fill(g, '#412338', sx + 49, 88, 2, 35)
      g.beginPath()
      g.arc(sx + 50, 124, 11, 0, Math.PI * 2)
      g.shadowColor = '#ffb663'
      g.shadowBlur = 21
      g.fillStyle = '#fff3ba'
      g.fill()
      g.shadowBlur = 0
      if (bakery) {
        for (let j = 0; j < 3; j++) {
          const y = 172 + 21 * j
          fill(g, '#442131', sx, y, 96, 6)
          for (let n = 0; n < 4; n++) {
            g.beginPath()
            g.ellipse(sx + 15 + n * 22, y - 6, 10, 6, -0.2, 0, 7)
            g.fillStyle = j === 1 ? '#ffa336' : '#ffda82'
            g.fill()
          }
        }
      } else {
        fill(g, '#34172c', sx + 10, 195, 86, 8)
        fill(g, '#35152c', sx + 44, 197, 8, 37)
        for (let n = 0; n < 7; n++) {
          const x = sx + 14 + n * 10
          const height = 8 + rnd() * 18
          fill(g, '#502634', x, 195, 7, -height)
          fill(g, '#522334', x + 2, 195 - height, 3, -6)
          fill(g, '#ffb47e', x, 188, 7, -4)
        }
        fill(g, '#311626', sx, 209, 28, 20)
        fill(g, '#311626', sx + 71, 209, 24, 20)
      }
    } else {
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = 154 + shelf * 31
        fill(g, '#382431', sx, sy, 96, 7)
        for (let item = 0; item < 7; item++) {
          const color = ['#ffd4a6', '#402a30', '#9e444d', '#e59b6d', '#8895a4'][Math.floor(rnd() * 5)]
          const xx = sx + 13 * item
          fill(g, color, xx, sy, 11, -9 - rnd() * 17)
          fill(g, '#fff3df70', xx, sy - 6, 10, -3)
        }
      }
      fill(g, '#34244063', sx, 106, 96, 120)
      if (x === 1 && i === 0) {
        fill(g, '#40ffae', sx + 39, 121, 21, 68)
        fill(g, '#40ffae', sx + 15, 145, 69, 21)
      }
    }
    fill(g, '#252132', sx, 78, 8, 178)
    fill(g, '#8f7877', sx + 8, 78, 2, 178)
    if (!closed && !cafe && !bakery) fill(g, light, sx + 17, 91, 69, 4)
    poly(g, '#ffb3cb24', [sx + 10, 78, sx + 96, 78, sx + 96, 123, sx + 10, 179])
    if (!closed && (i % 4 === 0 || age() < 0.6)) {
      if (x !== door) brokenWindow(g, age, sx + 8, 105, 86, 121, age() < 0.63)
      else if (i !== 0) {
        fill(g, '#25160e', sx + 6, 127, 82, 51)
        label(g, 'EVACUAT', '#fccc75', sx + 46, 151, 14, 71)
      }
    }
    if (age() < 0.65) seep(g, age, sx + 4, 73, 93, 42)
    fill(g, '#1f1629', sx, 105, 96, 5)
    if (x !== door) fill(g, '#241c2a', sx, 227, 96, 29)
  }
  fill(g, panel, 4, 5, 504, 64)
  g.shadowColor = light
  g.shadowBlur = closed ? 0 : 12
  const letter = cafe ? 'Georgia, serif' : 'Arial, sans-serif'
  label(g, name, light, 256, 39, closed ? 37 : 49, bakery ? 357 : 440, letter)
  if (bakery) for (const x of [51, 461]) star(g, x, 38, 21, light)
  if (i % 2 === 0) fill(g, light, 9, 66, 494, 3)
  g.shadowBlur = 0
  for (let j = 0; j < 14; j++) fill(g, '#0f0b1824', 0, j * 5, 512, 1)
  if (i === 2 || i === 5 || i === 6 || i === 12 || i === 15) {
    g.save()
    g.translate(251, 187)
    g.rotate((age() - 0.5) * 0.24)
    fill(g, '#1f180fcc', -157, -25, 314, 51)
    label(
      g,
      ['FĂRĂ APĂ', 'CARTELĂ OBLIGATORIE', 'NE-AȚI MINȚIT', 'AJUTOR!', 'OAMENII AU PLECAT'][
        [2, 5, 6, 12, 15].indexOf(i)
      ],
      '#cebfa0',
      0,
      1,
      29,
      301
    )
    g.restore()
  }
  fill(g, gradient(g, 204, 52, '#120e0a02', '#171912c9'), 0, 204, 512, 52)
}

// Each tile is one fork, rooted at the middle of its lower edge. Keeping the
// fine growth in this cutout gives the silhouette hundreds of irregular twigs.
function paintTree(g: Context, i: number) {
  const rnd = random(83807 + 7883 * i)
  const palette =
    i === 1
      ? ['#4c5133', '#6e7137', '#8a8b48', '#aba354', '#c4b96c']
      : ['#593d27', '#794b2a', '#9c6132', '#b57a39', '#c99553']
  const wood = ['#463930', '#534635', '#352f29']
  function limb(x: number, y: number, u: number, v: number, width: number, end: number) {
    const d = Math.hypot(u - x, v - y) || 1
    const a = (v - y) / d,
      b = (x - u) / d
    poly(g, wood[Math.floor(rnd() * 3)], [
      x - a * width,
      y - b * width,
      x + a * width,
      y + b * width,
      u + a * end,
      v + b * end,
      u - a * end,
      v - b * end,
    ])
  }
  function tuft(x: number, y: number, light: number) {
    // Mottled clumps sit at the ends of small branches. Leave holes between
    // them and the larger limbs so sky and façades remain visible through them.
    const count = i === 2 ? 3 : 14 + rnd() * 26
    for (let n = 0; n < count; n++) {
      const t = rnd() * Math.PI * 2
      const r = Math.sqrt(rnd()) * (15 + rnd() * 14)
      const u = x + Math.sin(t) * r,
        v = y + Math.cos(t) * r * 0.79
      const size = 2.3 + rnd() * 5.6
      const ink = Math.min(4, Math.max(0, Math.floor(light + (y - v) * 0.1 + rnd() * 2.2)))
      g.beginPath()
      g.ellipse(u, v, size, size * (0.37 + rnd() * 0.41), t * 0.34 + rnd() * 2.4, 0, Math.PI * 2)
      g.fillStyle = palette[ink]
      g.fill()
    }
  }
  function twig(x: number, y: number, a: number, length: number, n: number) {
    const t = a + (rnd() - 0.5) * 0.51
    const u = x + Math.sin(t) * length,
      v = y - Math.cos(t) * length
    if (u < 29 || u > 483 || v < 29 || v > 481) return
    limb(x, y, u, v, 0.94 + n * 0.63, 0.68 + n * 0.43)
    if (!n) {
      if (rnd() < (i === 2 ? 0.07 : 0.76)) tuft(u, v, 0.1 + rnd() + (452 - v) * 0.003)
      return
    }
    const sign = rnd() < 0.5 ? -1 : 1
    twig(u, v, t * 0.83 + sign * 0.26, length * (0.59 + rnd() * 0.32), n - 1)
    twig(u, v, t * 0.86 - sign * (0.47 + rnd() * 0.54), length * (0.5 + rnd() * 0.42), n - 1)
    if (rnd() < 0.54) twig(u, v, t * 0.81 + sign * 1.04, length * 0.66, n - 1)
  }

  const bend = 230 + rnd() * 52
  limb(256, 511, bend, 416, 10, 7.8)
  for (let n = 0; n < 6; n++) {
    const f = n / 5 - 0.5
    const side = Math.sign(f)
    const x0 = bend + (rnd() - 0.5) * 6,
      y0 = 419
    const x1 = 250 + f * (97 + rnd() * 144) + rnd() * 39,
      y1 = 245 + Math.abs(f) * 128 + rnd() * 64
    const x2 = 256 + f * 357 + (rnd() - 0.5) * 47,
      y2 = 138 + Math.abs(f) * 159 + rnd() * 39
    const midX = (x0 + x1) * 0.5 + (rnd() - 0.5) * 53
    const midY = (y0 + y1) * 0.5 + (rnd() - 0.5) * 25
    limb(x0, y0, midX, midY, 5.3, 4.24)
    limb(midX, midY, x1, y1, 4.47, 3.8)
    if (n % 2 === 0) twig(midX, midY, side * (0.95 + 0.47 * rnd()), 27 + rnd() * 23, 2)
    limb(x1, y1, x2, y2, 4.2, 2.4)
    for (let j = 0; j < 5; j++) {
      const t = j / 5
      const u = x1 * (1 - t) + x2 * t,
        v = y1 * (1 - t) + y2 * t
      twig(u, v, f + (j % 2 ? 1 : -1) * (0.33 + rnd() * 0.91), 27 + rnd() * 24, 2)
    }
    twig(x2, y2, f + 0.07, 34 + rnd() * 24, 3)
    twig(x1, y1, side * (1.12 + rnd() * 0.73), 32 + rnd() * 37, 3)
  }
}

function paintBark(g: Context) {
  const rnd = random(71623)
  fill(g, '#6a5a48', 0, 0, 56, 256)
  for (let n = 0; n < 460; n++) {
    const x = rnd() * 56,
      y = rnd() * 302 - 30,
      w = 0.8 + rnd() * 3
    const h = 3 + Math.pow(rnd(), 2) * 67
    poly(g, ['#17170f84', '#2b1f1888', '#bbac8c68', '#4e453bbf'][n % 4], [
      x,
      y,
      x + w,
      y + h * 0.38,
      x + 3 + w,
      y + h * 0.72,
      x + 3,
      y + h,
      x - 1,
      y + h * 0.55,
    ])
  }
}

function paintService(g: Context, shutter: boolean) {
  const age = random(shutter ? 937 : 5164)
  fill(g, gradient(g, 0, 128, '#716f61', '#9e9380'), 0, 0, 200, 128)
  fill(g, '#504c43', 0, 96, 200, 32)
  fill(g, '#655347', 0, 93, 200, 3)
  if (shutter) {
    fill(g, '#302e2a', 21, 20, 157, 108)
    fill(g, gradient(g, 29, 100, '#3e4240', '#66695f'), 27, 26, 145, 102)
    for (let y = 32; y < 128; y += 4) fill(g, '#33312d', 27, y, 145, 1.3)
    fill(g, '#282826', 18, 18, 162, 9)
    for (const x of [18, 170])
      for (let n = 0; n < 4; n++)
        poly(g, '#cca54d', [x, 96 + n * 8, x + 9, 92 + n * 8, x + 9, 96 + n * 8, x, 100 + n * 8])
    fill(g, '#752f22', 76, 59, 48, 13)
    label(g, 'OPRIREA INTERZISĂ', '#eddab9', 100, 66, 8, 43)
  } else {
    fill(g, '#282727', 10, 40, 47, 88)
    fill(g, '#545648', 14, 45, 38, 78)
    fill(g, '#b8b39e', 43, 77, 2, 11)
    fill(g, '#a04c3a', 23, 60, 21, 9)
    fill(g, '#433a30', 8, 38, 51, 6)
    for (const x of [76, 135]) {
      fill(g, '#252621', x - 3, 26, 55, 49)
      brokenWindow(g, age, x, 30, 49, 41, x === 135)
      for (let j = 0; j < 5; j++) fill(g, '#37362e', x + 6 + j * 9, 27, 1.2, 47)
      fill(g, '#504c43', x - 4, 73, 57, 3)
      seep(g, age, x, 76, 45, 32)
    }
  }
  for (const x of [4, 193]) fill(g, '#40352a', x, 0, 2.5, 128)
  fill(g, '#262421', 0, 4, 200, 3)
  fill(g, gradient(g, 103, 25, '#28190900', '#211c18b3'), 0, 103, 200, 25)
  seep(g, age, 0, 7, 200, 41)
}

export function paintAtlas(size: number) {
  const { g, map } = texture(size)
  g.scale(size / 4096, size / 4096)
  for (let i = 0; i < 12; i++) inside(g, facade(i), () => paintBlock(g, i))
  for (let i = 0; i < 16; i++) inside(g, shop(i), () => paintShop(g, i))
  for (let i = 0; i < 3; i++) inside(g, foliage(i), () => paintTree(g, i))
  inside(g, bark, () => paintBark(g))
  inside(g, grate, () => {
    fill(g, '#262420', 0, 0, 128, 128)
    g.translate(64, 64)
    g.strokeStyle = '#69635b'
    for (let i = 0; i < 36; i++) {
      g.rotate(Math.PI / 18)
      fill(g, '#605e54', -2, 26, 4, 36)
    }
    for (let i = 0; i < 4; i++) {
      g.lineWidth = i === 3 ? 4 : 2.4
      g.beginPath()
      g.arc(0, 0, 26 + i * 11, 0, Math.PI * 2)
      g.stroke()
    }
  })
  inside(g, workshop, () => {
    const age = random(4918)
    fill(g, gradient(g, 0, 128, '#888479', '#a49984'), 0, 0, 240, 128)
    fill(g, '#534f46', 0, 95, 240, 33)
    for (let i = 0; i < 5; i++) {
      const u = 15 + i * 43
      fill(g, '#403e36', u - 4, 17, 45, 57)
      brokenWindow(g, age, u, 20, 36, 49, i === 1 || i === 2)
      fill(g, '#49463d', u - 5, 43, 43, 2)
      seep(g, age, u, 76, 45, 38)
    }
    fill(g, '#34302b', 8, 9, 224, 3)
    fill(g, '#6b685d', 7, 70, 226, 5)
    fill(g, gradient(g, 99, 29, '#251d1300', '#141414b7'), 0, 99, 240, 29)
    spall(g, age, 22, 92, 24, 21)
    seep(g, age, 0, 0, 240, 31)
  })
  for (let i = 0; i < 2; i++) inside(g, service(i), () => paintService(g, i === 0))
  for (let i = 0; i < 8; i++)
    inside(g, neon(i), () => {
      const word = ['HOTEL', 'BAR', 'CINEMA', 'AMANET', 'DANS', 'TAXE', 'BUCUREȘTI', 'LUX'][i]
      const color = ['#ff4a85', '#ff825c', '#ffc978', '#ff628c', '#59edfa', '#f23846', '#ff439b', '#a098ff'][i]
      fill(g, '#241529', 0, 0, 128, 512)
      g.shadowColor = color
      g.shadowBlur = 17
      g.strokeStyle = color
      g.lineWidth = 5
      g.strokeRect(10, 10, 108, 492)
      for (let l = 0; l < word.length; l++) {
        const y = 24 + (464 * (l + 0.5)) / word.length
        label(g, word[l], color, 64, y, Math.min(84, 442 / word.length), 86)
        label(g, word[l], '#ffefd9', 64, y - 1, Math.min(78, 423 / word.length), 83)
      }
    })
  inside(g, banner, () => {
    fill(g, '#990c2c', 0, 0, 1024, 144)
    fill(g, '#ffba6b', 0, 8, 1024, 4)
    fill(g, '#ffba6b', 0, 132, 1024, 4)
    star(g, 70, 72, 48, '#ffd37f')
    star(g, 954, 72, 48, '#ffd37f')
    label(g, 'TRĂIASCĂ AUSTERITATEA!', '#fff0c7', 512, 76, 63, 746)
    tornPaper(g, random(4756), 1024, 144)
  })
  inside(g, flag, () => {
    fill(g, gradient(g, 0, 336, '#e82032', '#690721'), 0, 0, 240, 336)
    star(g, 120, 132, 89, '#ffce67')
    label(g, 'R.S.R.', '#ffcf80', 120, 263, 35, 185)
    for (let x = 0; x < 240; x += 4) fill(g, `rgba(18,12,10,${0.16 + 0.14 * Math.sin(x * 0.17)})`, x, 0, 4, 336)
    tornPaper(g, random(879), 240, 336)
  })
  inside(g, metro, () => {
    fill(g, '#10244a', 0, 0, 256, 256)
    label(g, 'M', '#edfaed', 128, 140, 230, 216)
  })
  inside(g, notice, () => {
    fill(g, '#ddcda0', 0, 0, 224, 336)
    star(g, 112, 82, 54, '#960c2c')
    label(g, 'DECRET', '#301a26', 112, 160, 40, 210)
    label(g, 'Nr.  404 / 2036', '#301a26', 112, 193, 21, 200)
    for (let i = 0; i < 9; i++) fill(g, '#5d4b44', 20, 223 + i * 9, i % 3 === 2 ? 156 : 180, 4)
  })
  inside(g, bistro, () => {
    fill(g, '#761835', 0, 0, 256, 256)
    label(g, '24', '#ffe9bb', 128, 104, 158, 202)
    label(g, 'ORE', '#ffac60', 128, 201, 49, 195)
  })
  inside(g, grass, () => {
    const rnd = random(11989)
    fill(g, '#5a5a33', 0, 0, 256, 256)
    for (let i = 0; i < 8200; i++) {
      const shade = rnd()
      const col = shade > 0.92 ? '#a8965c' : shade > 0.38 ? '#8c8149' : '#434c28'
      fill(g, col, rnd() * 256, rnd() * 256, 2, 4)
    }
  })
  inside(g, broadcaster, () => {
    fill(g, '#262b2c', 0, 0, 512, 122)
    fill(g, '#a02c22', 7, 7, 109, 108)
    star(g, 61, 61, 43, '#f4dda9')
    label(g, 'TELEVIZIUNEA ROMÂNĂ', '#c4c0af', 301, 28, 21, 363)
    label(g, 'STUDIOUL  1', '#f4e3ba', 305, 79, 56, 349)
    seep(g, random(6569), 0, 0, 512, 64)
  })
  fill(g, 'white', 3968, 3968, 128, 128)
  return map
}

// A three-ink portrait of the fictional president on every state TV panel.
export function screenMap() {
  const { g, map } = texture(1024, 512)
  const dark = '#25162e',
    light = '#ffdb99',
    red = '#b61237'
  function redraw(state: number) {
    const base = !state
      ? red
      : state === 1
        ? '#43246f'
        : state === 3
          ? '#914125'
          : state === 4
            ? '#153753'
            : '#06605f'
    fill(g, base, 0, 0, 1024, 512)
    for (let i = 0; i < 16; i++) {
      const t = (i * Math.PI) / 8
      poly(g, state ? '#ffb28d26' : '#ed382d', [
        190,
        265,
        190 + 900 * Math.sin(t),
        265 + 900 * Math.cos(t),
        190 + 900 * Math.sin(t + 0.2),
        265 + 900 * Math.cos(t + 0.2),
      ])
    }
    if (!state) {
      poly(g, dark, [0, 440, 87, 390, 125, 350, 261, 319, 299, 358, 392, 409, 473, 512, 0, 512])
      poly(g, light, [119, 342, 229, 387, 266, 327, 293, 358, 248, 512, 196, 512])
      poly(g, red, [190, 400, 221, 388, 245, 406, 228, 430, 247, 512, 208, 512, 212, 431])
      poly(
        g,
        dark,
        [
          120, 356, 113, 279, 87, 261, 61, 190, 74, 105, 117, 56, 233, 33, 298, 62, 322, 131, 301, 210, 319, 225,
          297, 272, 279, 336, 237, 381, 195, 379,
        ]
      )
      poly(
        g,
        light,
        [
          106, 192, 122, 114, 198, 93, 274, 102, 295, 148, 281, 198, 298, 185, 294, 227, 277, 247, 272, 307, 238,
          347, 198, 350, 147, 296, 130, 238, 112, 251, 94, 195,
        ]
      )
      poly(
        g,
        '#e95d3d',
        [
          124, 160, 185, 116, 227, 115, 193, 159, 186, 218, 210, 246, 165, 273, 208, 325, 235, 348, 198, 350, 142,
          309, 124, 243, 111, 254, 94, 195, 120, 207,
        ]
      )
      poly(g, dark, [97, 171, 126, 121, 201, 88, 247, 94, 316, 63, 249, 114, 196, 108, 146, 136, 122, 200])
      poly(g, dark, [135, 186, 159, 166, 218, 178, 207, 204, 174, 193, 147, 200])
      poly(g, dark, [231, 178, 263, 162, 282, 169, 275, 185, 239, 193])
      poly(g, dark, [228, 184, 257, 237, 219, 251, 202, 242, 238, 231])
      poly(g, dark, [175, 285, 211, 266, 260, 268, 266, 279, 210, 279])
      poly(g, dark, [193, 295, 240, 289, 222, 302])
      fill(g, light, 164, 183, 15, 5)
      fill(g, light, 246, 176, 12, 4)
      star(g, 317, 419, 14, light)
    } else if (state === 4) {
      fill(g, '#091523', 46, 58, 287, 391)
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 5; i++) {
          const f = (i * 17 + j * 3) % 11
          fill(g, f < 2 ? '#253348' : f > 7 ? '#d47738' : '#ffce72', 60 + i * 54, 80 + j * 51, 43, 33)
          fill(g, '#091523', 75 + i * 54, 80 + j * 51, 3, 33)
        }
      poly(g, '#e23940', [195, 267, 219, 237, 251, 245, 275, 225, 262, 252, 239, 268, 220, 257])
    } else if (state === 1) {
      evidencePhoto(g)
      fill(g, '#e33332', 51, 72, 152, 42)
      label(g, 'ÎN DIRECT', '#fff4da', 126, 96, 27, 128)
    } else {
      star(g, 196, 242, 176, dark)
      label(g, state === 3 ? '98' : 'B', '#fff4da', 196, 263, 146, 199)
    }
    fill(g, dark, 385, 58, 597, 55)
    label(
      g,
      [
        'MINISTERUL NORMEI DIGITALE',
        'CANAL 0   /   BAZINUL DE PROTOCOL',
        'REPARTIZARE   /   TOATE CARTIERELE',
        'TIPOGRAFIA CLANDESTINĂ   /   NR. 01',
        'CINEMA POPULAR   /   ANEXA ZERO',
      ][state],
      light,
      683,
      89,
      25,
      558
    )
    label(g, ['APĂ', 'BAZINUL', 'S-A DAT', 'PÂINE.', 'NU ERA'][state], '#fff0d6', 677, 201, 134, 600)
    label(g, ['CALDĂ', 'LOR.', 'APĂ!', 'CURENT.', 'GOL.'][state], '#fff0d6', 677, 326, 132, 600)
    label(
      g,
      ['PLAN ÎNDEPLINIT 100%', 'FACTURA NOASTRĂ.', '38 °C   /   BUCUREȘTI', 'LIBERTATE.', 'ERAM TOȚI ACASĂ'][
        state
      ],
      light,
      677,
      440,
      42,
      523
    )
    const rng = random(1967)
    for (let j = 0; j < 512; j += 4) fill(g, '#150f0e70', 0, j, 1024, 1)
    for (let x = 0; x < 1024; x += 64) {
      for (let y = 0; y < 512; y += 64) {
        fill(g, '#21181099', x, y, 64, 1)
        fill(g, '#241510a9', x, y, 1, 64)
        const level = rng()
        if (level < 0.024) fill(g, '#121518e1', x, y, 64, 64)
        else fill(g, level < 0.17 ? '#171a1a51' : '#ffb38309', x, y, 64, 64)
      }
    }
    for (let i = 0; i < 6200; i++)
      fill(g, rng() < 0.72 ? '#1c150f68' : '#ffefdbb2', rng() * 1024, rng() * 512, 1 + rng() * 4, 1)
    for (const x of [115, 566, 893]) seep(g, rng, x, 0, 54, 149)
    map.needsUpdate = true
  }
  redraw(0)
  return { map, redraw }
}

export function penumbra() {
  const { g, map } = texture(128)
  const soft = g.createRadialGradient(64, 64, 0, 64, 64, 63)
  soft.addColorStop(0, '#ffffff9a')
  soft.addColorStop(0.52, '#ffffff4a')
  soft.addColorStop(1, '#ffffff00')
  fill(g, soft, 0, 0, 128, 128)
  return map
}

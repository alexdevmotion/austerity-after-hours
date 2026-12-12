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
  return { map, g: canvas.getContext('2d')! }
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

// Six storeys per tile. The physical geometry selects whole floors by UV.
function paintBlock(g: Context, i: number) {
  const rnd = random(18333 + i)
  const stone = [
    '#e1c4aa',
    '#c6b8a4',
    '#b57768',
    '#ffe4bd',
    '#bfaa95',
    '#d2bdaf',
    '#9d7173',
    '#777f8a',
    '#b59589',
    '#777079',
    '#403948',
    '#575163',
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
    if (inset) fill(g, '#130e246b', 0, 0, w, 1024)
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
      fill(g, '#231a2da8', x - 5, y - 4, ww + 10, wh + 12)
      fill(g, '#ded3c7', x - 2, y - 2, ww + 4, wh + 4)
      const lit = rnd() < (office ? 0.23 : 0.34)
      const tint = rnd() < 0.18 ? '#a4f5ff' : rnd() < 0.46 ? '#ffb077' : '#ffe4aa'
      const glass = lit
        ? gradient(g, y, wh, '#8a554a', tint)
        : gradient(g, y, wh, '#1b1a2c', rnd() < 0.4 ? '#865569' : '#3e465f')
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
        for (let j = 0; j < slats; j++) fill(g, '#625364', x, y + j * 6, ww, 5)
      }
      fill(g, '#16182ac0', x, y, ww, 7)
      fill(g, '#21172ca0', x, y, 7, wh)
      const frame = office ? '#211e2c' : rnd() < 0.5 ? '#38313c' : '#d6cbbd'
      const panes = classic ? 2 : inset ? 4 : 3
      if (!office) {
        for (let j = 1; j < panes; j++) fill(g, frame, x + (ww * j) / panes, y, 4, wh)
        fill(g, frame, x, y + wh * 0.28, ww, 3)
        fill(g, '#ffffff79', x - 8, y + wh + 3, ww + 16, 5)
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
        fill(g, '#bda79c', 0, h - 42, w, 42)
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
        fill(g, '#e5d6c5', ax, ay, 40, 26)
        g.beginPath()
        g.arc(ax + 14, ay + 13, 10, 0, 7)
        g.fillStyle = '#4f4951'
        g.fill()
        for (let j = 0; j < 6; j++) fill(g, '#c2b9ae', ax + 4, ay + 4 + j * 3, 20, 1)
        fill(g, '#cd664e', ax + 29, ay + 4, 9, 4)
      }
      fill(g, gradient(g, 0, 25, '#120a2169', '#1d162000'), 0, 0, w, 25)
      g.restore()
    }
    g.restore()
  }
}

const stores = [
  ['FARMACIE', '#0b514a', '#81ffd0'],
  ['PÂINE CALDĂ', '#803135', '#ffe496'],
  ['GOGOAȘA', '#542035', '#ff84aa'],
  ['NON STOP', '#c43827', '#fffbdd'],
  ['ELECTRO', '#182f55', '#85d7ff'],
  ['BAR CENTRAL', '#24162d', '#ff618b'],
  ['AMANET', '#6f3030', '#ffd958'],
  ['CARTEA', '#253239', '#fbf7da'],
  ['CAFENEA', '#4b201f', '#ffb789'],
  ['BIROU DE TAXE', '#212641', '#d0d5ed'],
  ['FRIZERIE', '#4d2d49', '#ffa1d6'],
  ['COVRIGI', '#962a21', '#ffdf86'],
  ['PIESE AUTO', '#203959', '#e3f7ff'],
  ['LOTTO', '#3d2952', '#efaaff'],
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
    closed = [6, 9, 12, 15].includes(i)
  const bakery = [1, 2, 11].includes(i)
  const door = [2, 0, 4, 3, 1][i % 5]
  fill(g, '#211d2b', 0, 0, 512, 256)
  fill(g, gradient(g, 71, 185, '#2c1e34', cafe || bakery ? '#fe9157' : '#59687d'), 8, 71, 496, 185)
  for (let x = 0; x < 5; x++) {
    const sx = x * 96 + 14
    if (x === door) {
      fill(g, '#1a1b37a0', sx, 85, 96, 171)
      fill(g, panel, sx + 13, 141, 72, 26)
      label(g, closed ? 'ÎNCHIS' : 'DESCHIS', light, sx + 49, 156, 14, 62)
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
}

function paintTree(g: Context, i: number) {
  const rnd = random(1070 + i)
  const palette = [
    ['#42283d', '#764146', '#ad5843', '#df763e', '#f9aa4d'],
    ['#252237', '#373646', '#514948', '#777044', '#c3a552'],
    ['#402130', '#752c38', '#ab3436', '#e24636', '#fb8043'],
  ][i]
  for (let k = 0; k < 26; k++) {
    const x = rnd() * 400 + 60,
      y = 52 + rnd() * 265
    poly(g, '#362335', [245, 481, x, y, 270, 481])
  }
  // Many small, angular leaf clusters keep the skyline ragged at street level.
  for (let b = 0; b < 90; b++) {
    const a = rnd() * Math.PI * 2,
      r = Math.sqrt(rnd())
    const cx = 256 + Math.sin(a) * r * 190,
      cy = 241 + Math.cos(a) * r * 178
    const l = Math.min(3, Math.max(0, Math.floor((cy * -0.6 - cx * 0.27) / 95 + 3.6 + rnd())))
    for (let k = 0; k < 130; k++) {
      const t = rnd() * Math.PI * 2,
        d = Math.sqrt(rnd()) * 51
      const x = cx + Math.sin(t) * d,
        y = cy + Math.cos(t) * d
      const col = palette[Math.max(0, Math.min(4, Math.floor(l + (cy - y) / 38 + rnd() * 1.8)))]
      const s = 3 + rnd() * 8
      poly(g, col, [x - s, y, x + 2, y - s * 0.85, x + s, y + 2, x - 3, y + s])
    }
  }
}

export function paintAtlas() {
  const { g, map } = texture(4096)
  for (let i = 0; i < 12; i++) inside(g, facade(i), () => paintBlock(g, i))
  for (let i = 0; i < 16; i++) inside(g, shop(i), () => paintShop(g, i))
  for (let i = 0; i < 3; i++) inside(g, foliage(i), () => paintTree(g, i))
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
  })
  inside(g, flag, () => {
    fill(g, gradient(g, 0, 336, '#e82032', '#690721'), 0, 0, 240, 336)
    star(g, 120, 132, 89, '#ffce67')
    label(g, 'R.S.R.', '#ffcf80', 120, 263, 35, 185)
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
    fill(g, '#34373b', 0, 0, 256, 256)
    for (let i = 0; i < 8200; i++) {
      const col = rnd() > 0.34 ? '#53533b' : '#222d34'
      fill(g, col, rnd() * 256, rnd() * 256, 2, 4)
    }
  })
  inside(g, broadcaster, () => {
    fill(g, '#2f1e36', 0, 0, 512, 122)
    star(g, 58, 61, 43, '#ff493b')
    label(g, 'STUDIOUL  1', '#fbebbf', 300, 65, 53, 370)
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
    const base = !state ? red : state === 1 ? '#43246f' : '#06605f'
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
    } else {
      star(g, 196, 242, 176, dark)
      label(g, state === 1 ? 'REC' : 'B', '#fff4da', 196, 263, state === 1 ? 76 : 146, 199)
      if (state === 1) {
        g.beginPath()
        g.arc(198, 174, 17, 0, 7)
        g.fillStyle = '#ff303c'
        g.fill()
      }
    }
    fill(g, dark, 385, 58, 597, 55)
    label(
      g,
      [
        'MINISTERUL DE-ACCELERĂRII NAȚIONALE',
        'RECORDER   /   TRANSMISIE ÎN DIRECT',
        'BUCUREȘTI   /   SEMNAL RESTABILIT',
      ][state],
      light,
      683,
      89,
      25,
      558
    )
    label(g, ['ORDINE.', 'IATĂ', 'CASA E'][state], '#fff0d6', 677, 201, 134, 600)
    label(g, ['TĂCERE.', 'DOVADA.', 'LIBERĂ.'][state], '#fff0d6', 677, 326, 132, 600)
    label(g, ['GEORGE GEORGESCU', 'NICIUN SECRET DE STAT', 'BUILDERS HOUSE'][state], light, 677, 440, 42, 523)
    for (let j = 0; j < 512; j += 4) fill(g, '#18092640', 0, j, 1024, 1)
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

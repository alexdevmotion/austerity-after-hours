import { pictureGrid } from './furniture.ts'
import { grainAt } from './mason.ts'
import { canvas } from './paint.ts'

type Pen = CanvasRenderingContext2D
const { PI, sin, cos, floor } = Math
const serif = 'Georgia, "Times New Roman", serif'
const sans = '"Barlow Condensed", "Arial Narrow", sans-serif'

/** Craquelure and brown varnish. */
function varnish(c: Pen, w: number, h: number, seed: number) {
  c.save()
  c.globalCompositeOperation = 'multiply'
  const g = c.createRadialGradient(w * 0.5, h * 0.38, w * 0.12, w * 0.5, h * 0.5, h * 0.74)
  g.addColorStop(0, '#fff')
  g.addColorStop(1, '#4a3420')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.strokeStyle = 'rgba(30,18,8,.2)'
  c.lineWidth = 0.6
  for (let i = 0; i < 60; i++) {
    let x = grainAt(i, seed, 1) * w,
      y = grainAt(seed, i, 2) * h
    c.beginPath()
    c.moveTo(x, y)
    for (let k = 0; k < 4; k++) c.lineTo((x += (grainAt(i, k, seed) - 0.5) * 22), (y += 9 * grainAt(k, i, seed)))
    c.stroke()
  }
  c.restore()
}
type Sitter = {
  coat: string
  trim: string
  collar: 'ruff' | 'lace' | 'stock' | 'tie' | 'fur'
  hat?: 'crown' | 'tricorn' | 'topper' | 'porter' | 'boyar'
  hair: string
  back: string
}
/** One man, painted once a century. */
const sitters: Sitter[] = [
  { coat: '#4b1114', trim: '#b08a3e', collar: 'fur', hat: 'boyar', hair: '#17100c', back: '#20180f' },
  { coat: '#151313', trim: '#8a7a55', collar: 'ruff', hair: '#17100c', back: '#1c1b12' },
  { coat: '#2b2436', trim: '#a68a4a', collar: 'lace', hair: '#201611', back: '#191410' },
  { coat: '#3b1a16', trim: '#c4a052', collar: 'lace', hat: 'tricorn', hair: '#c9c2b2', back: '#1a1c1a' },
  { coat: '#17202c', trim: '#a08040', collar: 'stock', hair: '#1a110d', back: '#221c12' },
  { coat: '#121212', trim: '#5a5040', collar: 'stock', hat: 'topper', hair: '#17100c', back: '#262018' },
  { coat: '#2a2d22', trim: '#b89b52', collar: 'stock', hair: '#17100c', back: '#1c1a14' },
  { coat: '#161616', trim: '#3a3a3a', collar: 'tie', hair: '#120d0a', back: '#2b2722' },
  { coat: '#4e1518', trim: '#c9a544', collar: 'tie', hat: 'porter', hair: '#17100c', back: '#33302a' },
  { coat: '#5a1013', trim: '#caa24a', collar: 'fur', hat: 'crown', hair: '#17100c', back: '#1b1209' },
]
function portrait(c: Pen, w: number, h: number, s: Sitter, seed: number) {
  const back = c.createLinearGradient(0, 0, w, h)
  back.addColorStop(0, s.back)
  back.addColorStop(0.5, '#3a2c1b')
  back.addColorStop(1, '#0c0805')
  c.fillStyle = back
  c.fillRect(0, 0, w, h)
  const x = w * 0.5,
    y = h * 0.37,
    r = w * 0.155
  // Shoulders.
  c.fillStyle = s.coat
  c.beginPath()
  c.moveTo(w * 0.06, h)
  c.bezierCurveTo(w * 0.1, h * 0.66, w * 0.3, h * 0.62, x - r * 0.7, h * 0.55)
  c.lineTo(x + r * 0.7, h * 0.55)
  c.bezierCurveTo(w * 0.7, h * 0.62, w * 0.9, h * 0.66, w * 0.94, h)
  c.fill()
  const fold = c.createLinearGradient(0, 0, w, 0)
  fold.addColorStop(0, 'rgba(0,0,0,.55)')
  fold.addColorStop(0.42, 'rgba(255,220,160,.13)')
  fold.addColorStop(1, 'rgba(0,0,0,.72)')
  c.fillStyle = fold
  c.fill()
  c.strokeStyle = s.trim
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(x - 4, h * 0.62)
  c.lineTo(x - 7, h)
  c.stroke()
  c.fillStyle = s.trim
  for (let i = 0; i < 5; i++) {
    c.beginPath()
    c.arc(x + 6, h * (0.68 + i * 0.075), 3.4, 0, PI * 2)
    c.fill()
  }
  // Hair behind, neck, long pale face.
  c.fillStyle = s.hair
  c.beginPath()
  c.ellipse(x, y - r * 0.12, r * 1.08, r * 1.36, 0, 0, PI * 2)
  c.fill()
  if (s.collar === 'lace' || s.hair === '#c9c2b2') {
    c.beginPath()
    c.ellipse(x, y + r * 0.8, r * 1.32, r * 1.25, 0, 0, PI * 2)
    c.fill()
  }
  c.fillStyle = '#a08870'
  c.fillRect(x - r * 0.42, y + r * 0.9, r * 0.84, r * 1.2)
  const skin = c.createRadialGradient(x - r * 0.4, y - r * 0.2, r * 0.1, x, y + r * 0.1, r * 1.5)
  skin.addColorStop(0, '#eadfc8')
  skin.addColorStop(0.6, '#c3ac8e')
  skin.addColorStop(1, '#4c3826')
  c.fillStyle = skin
  c.beginPath()
  c.moveTo(x - r * 0.86, y - r * 0.45)
  c.bezierCurveTo(x - r * 0.95, y + r * 0.6, x - r * 0.45, y + r * 1.4, x, y + r * 1.45)
  c.bezierCurveTo(x + r * 0.45, y + r * 1.4, x + r * 0.95, y + r * 0.6, x + r * 0.86, y - r * 0.45)
  c.bezierCurveTo(x + r * 0.8, y - r * 1.15, x - r * 0.8, y - r * 1.15, x - r * 0.86, y - r * 0.45)
  c.fill()
  // The widow's peak runs in the family of one.
  if (s.hair !== '#c9c2b2') {
    c.fillStyle = s.hair
    c.beginPath()
    c.moveTo(x - r * 0.98, y - r * 0.2)
    c.quadraticCurveTo(x - r * 0.75, y - r * 0.86, x, y - r * 0.5)
    c.quadraticCurveTo(x + r * 0.75, y - r * 0.86, x + r * 0.98, y - r * 0.2)
    c.quadraticCurveTo(x + r * 1.1, y - r * 1.5, x, y - r * 1.52)
    c.quadraticCurveTo(x - r * 1.1, y - r * 1.5, x - r * 0.98, y - r * 0.2)
    c.fill()
  }
  for (const k of [-1, 1]) {
    const ex = x + k * r * 0.4,
      ey = y + r * 0.08
    c.fillStyle = 'rgba(60,34,24,.5)'
    c.beginPath()
    c.ellipse(ex, ey, r * 0.3, r * 0.2, 0, 0, PI * 2)
    c.fill()
    c.fillStyle = '#e3d9c6'
    c.beginPath()
    c.ellipse(ex, ey + 1, r * 0.17, r * 0.085, 0, 0, PI * 2)
    c.fill()
    c.fillStyle = '#2a0f0a'
    c.beginPath()
    c.arc(ex + r * 0.03, ey + 1, r * 0.08, 0, PI * 2)
    c.fill()
    c.strokeStyle = '#1a100b'
    c.lineWidth = r * 0.09
    c.beginPath()
    c.moveTo(ex - k * r * 0.2, ey - r * 0.21)
    c.quadraticCurveTo(ex + k * r * 0.08, ey - r * 0.4, ex + k * r * 0.3, ey - r * 0.27)
    c.stroke()
  }
  c.strokeStyle = 'rgba(70,40,26,.75)'
  c.lineWidth = r * 0.07
  c.beginPath()
  c.moveTo(x - r * 0.04, y + r * 0.08)
  c.lineTo(x - r * 0.12, y + r * 0.6)
  c.lineTo(x + r * 0.1, y + r * 0.64)
  c.stroke()
  c.strokeStyle = '#6a2a24'
  c.beginPath()
  c.moveTo(x - r * 0.28, y + r * 0.92)
  c.quadraticCurveTo(x, y + r * 0.86, x + r * 0.3, y + r * 0.9)
  c.stroke()
  // Dress of the period.
  c.fillStyle = '#d9d0bb'
  if (s.collar === 'ruff')
    for (let i = 0; i < 17; i++) {
      const a = (PI * i) / 16
      c.beginPath()
      c.arc(x - cos(a) * r * 1.5, h * 0.545 + sin(a) * r * 0.5, r * 0.3, 0, PI * 2)
      c.fillStyle = i & 1 ? '#d9d0bb' : '#a89d86'
      c.fill()
    }
  else if (s.collar === 'fur') {
    for (let i = 0; i < 90; i++) {
      const a = PI * grainAt(i, seed, 4)
      c.fillStyle = `hsl(28 28% ${12 + 22 * grainAt(i, 3, seed)}%)`
      c.beginPath()
      c.ellipse(x - cos(a) * r * 1.9, h * 0.56 + sin(a) * r * 0.9, 9, 5, a, 0, PI * 2)
      c.fill()
    }
  } else {
    c.beginPath()
    c.moveTo(x - r * 0.62, h * 0.52)
    c.lineTo(x + r * 0.62, h * 0.52)
    c.lineTo(x + r * 0.2, h * (s.collar === 'lace' ? 0.7 : 0.63))
    c.lineTo(x - r * 0.2, h * (s.collar === 'lace' ? 0.7 : 0.63))
    c.fill()
    if (s.collar === 'tie') {
      c.fillStyle = '#231a1a'
      c.fillRect(x - 5, h * 0.555, 10, h * 0.2)
    }
  }
  const top = y - r * 1.1
  if (s.hat === 'crown') {
    c.fillStyle = '#c49a3f'
    c.beginPath()
    c.moveTo(x - r * 0.95, top + r * 0.3)
    for (let i = 0; i < 5; i++) {
      c.lineTo(x - r * 0.95 + r * 0.38 * (i + 0.5), top - r * 0.62)
      c.lineTo(x - r * 0.95 + r * 0.38 * (i + 1), top - r * 0.05)
    }
    c.lineTo(x + r * 0.95, top + r * 0.3)
    c.fill()
  } else if (s.hat) {
    c.fillStyle = s.hat === 'porter' ? '#5a1518' : s.hat === 'boyar' ? '#3a2114' : '#0e0c0b'
    c.beginPath()
    if (s.hat === 'tricorn') {
      c.moveTo(x - r * 1.7, top + r * 0.05)
      c.quadraticCurveTo(x, top - r * 1.6, x + r * 1.7, top + r * 0.05)
      c.quadraticCurveTo(x, top + r * 0.5, x - r * 1.7, top + r * 0.05)
    } else {
      const tall = s.hat === 'topper' ? 1.7 : s.hat === 'boyar' ? 1.4 : 0.72
      c.rect(x - r * 0.92, top - r * tall + r * 0.2, r * 1.84, r * tall)
      if (s.hat === 'topper') c.rect(x - r * 1.35, top + r * 0.08, r * 2.7, r * 0.15)
    }
    c.fill()
    if (s.hat === 'porter') {
      c.fillStyle = '#caa24a'
      c.fillRect(x - r * 0.92, top - r * 0.02, r * 1.84, r * 0.16)
      c.fillStyle = '#0c0a0a'
      c.beginPath()
      c.ellipse(x, top + r * 0.26, r * 0.95, r * 0.2, 0, 0, PI)
      c.fill()
    }
  }
  varnish(c, w, h, seed)
}
function landscape(c: Pen, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#30404c')
  g.addColorStop(0.46, '#b98f58')
  g.addColorStop(0.5, '#3b4030')
  g.addColorStop(1, '#0f120b')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  for (let k = 0; k < 4; k++) {
    c.fillStyle = ['#4a5560', '#36413f', '#232c22', '#131a10'][k]
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w; x += 6)
      c.lineTo(x, h * (0.42 + k * 0.11) - 46 * grainAt(x * 0.018 * (k + 1), k * 5, 1))
    c.lineTo(w, h)
    c.fill()
  }
  c.fillStyle = '#0d0b0a'
  for (const [x, t] of [
    [0.6, 70],
    [0.66, 50],
    [0.54, 44],
    [0.72, 32],
  ]) {
    c.fillRect(w * x, h * 0.44 - t, 11, t)
    c.beginPath()
    c.moveTo(w * x - 3, h * 0.44 - t)
    c.lineTo(w * x + 5.5, h * 0.44 - t - 26)
    c.lineTo(w * x + 14, h * 0.44 - t)
    c.fill()
  }
  varnish(c, w, h, 5)
}
function director(c: Pen, w: number, h: number) {
  // An official photograph, retouched until nobody is left in it.
  c.fillStyle = '#7f96a6'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#4a4238'
  c.beginPath()
  c.moveTo(w * 0.05, h)
  c.quadraticCurveTo(w * 0.12, h * 0.66, w * 0.4, h * 0.6)
  c.lineTo(w * 0.6, h * 0.6)
  c.quadraticCurveTo(w * 0.88, h * 0.66, w * 0.95, h)
  c.fill()
  c.fillStyle = '#e8e4da'
  c.beginPath()
  c.moveTo(w * 0.38, h * 0.6)
  c.lineTo(w * 0.62, h * 0.6)
  c.lineTo(w * 0.5, h * 0.82)
  c.fill()
  c.fillStyle = '#7a1c1a'
  c.fillRect(w * 0.47, h * 0.63, w * 0.06, h * 0.24)
  c.fillStyle = '#d6a785'
  c.beginPath()
  c.ellipse(w / 2, h * 0.4, w * 0.185, h * 0.2, 0, 0, PI * 2)
  c.fill()
  c.fillStyle = '#3a2f28'
  c.beginPath()
  c.ellipse(w / 2, h * 0.27, w * 0.19, h * 0.09, 0, PI, 0)
  c.fill()
  c.fillStyle = '#2a211c'
  for (const s of [-1, 1]) c.fillRect(w * (0.5 + s * 0.075) - 9, h * 0.375, 18, 5)
  c.fillRect(w * 0.43, h * 0.5, w * 0.14, 4)
  c.fillStyle = '#e9e4d6'
  c.fillRect(0, h * 0.9, w, h * 0.1)
  c.fillStyle = '#222'
  c.textAlign = 'center'
  c.font = `700 19px ${sans}`
  c.fillText('Tov. dir. I. PÂRVULESCU', w / 2, h * 0.966)
}
function notice(c: Pen, w: number, h: number, head: string, lines: string[], ink: string, paper = '#ddd6c0') {
  c.fillStyle = paper
  c.fillRect(0, 0, w, h)
  c.fillStyle = ink
  c.fillRect(0, 0, w, h * 0.24)
  c.textAlign = 'center'
  c.fillStyle = paper
  c.font = `900 46px ${sans}`
  c.fillText(head, w / 2, h * 0.165, w - 20)
  c.fillStyle = '#1e1b17'
  c.font = `700 27px ${sans}`
  lines.forEach((l, i) => c.fillText(l, w / 2, h * 0.36 + i * 34, w - 24))
}
/** Ancestors, a view of the property, the director and house rules. */
export const pictureAtlas = () => {
  const { columns, rows } = pictureGrid
  const w = 256,
    h = 334
  return canvas(columns * w, rows * h, (c) => {
    const cell = (n: number, draw: () => void) => {
      c.save()
      c.translate((n % columns) * w, floor(n / columns) * h)
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      draw()
      c.restore()
    }
    sitters.forEach((s, i) => cell(i, () => portrait(c, w, h, s, i + 2)))
    cell(10, () => landscape(c, w, h))
    cell(11, () => portrait(c, w, h, { ...sitters[4], coat: '#3d2a14', hat: 'boyar' }, 14))
    cell(12, () => director(c, w, h))
    cell(13, () =>
      notice(
        c,
        w,
        h,
        'P.S.I.',
        ['Lumânările se sting', 'la plecare.', 'Oaspeții de asemenea.', '', 'Resp.: C. Dracula'],
        '#9a1f17'
      )
    )
    cell(14, () =>
      notice(
        c,
        w,
        h,
        'OCT 1989',
        [
          'L  M  M  J  V  S  D',
          '2   3   4   5   6   7   8',
          '9  10  11  12  13  14  15',
          '16  17  18  19  20  21  22',
          '23  24  25  26  27  28  29',
          '30  31',
        ],
        '#23356b'
      )
    )
    cell(15, () =>
      notice(
        c,
        w,
        h,
        'LINIȘTE',
        ['între orele 22 și 6', '', 'ECONOMISIȚI', 'ENERGIA!', 'Un bec stins', 'e un bec prieten.'],
        '#2c5a3a'
      )
    )
  })
}
/** Oriental carpet, bought in 1711 and paid off in 1934. */
export const carpet = () =>
  canvas(512, 768, (c, w, h) => {
    c.fillStyle = '#4c1013'
    c.fillRect(0, 0, w, h)
    const border = (inset: number, wide: number, a: string, b: string) => {
      c.fillStyle = a
      c.fillRect(inset, inset, w - inset * 2, h - inset * 2)
      c.fillStyle = b
      const step = 22
      for (let x = inset; x < w - inset; x += step)
        for (const y of [inset + wide / 2, h - inset - wide / 2]) {
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + step / 2, y - wide * 0.32)
          c.lineTo(x + step, y)
          c.lineTo(x + step / 2, y + wide * 0.32)
          c.fill()
        }
      for (let y = inset; y < h - inset; y += step)
        for (const x of [inset + wide / 2, w - inset - wide / 2]) {
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + wide * 0.32, y + step / 2)
          c.lineTo(x, y + step)
          c.lineTo(x - wide * 0.32, y + step / 2)
          c.fill()
        }
    }
    border(14, 28, '#1b1f33', '#9a7a42')
    border(42, 46, '#6a1a18', '#26304a')
    border(88, 16, '#a5854e', '#3b0f10')
    c.fillStyle = '#4f1114'
    c.fillRect(104, 104, w - 208, h - 208)
    for (let y = 128; y < h - 110; y += 40)
      for (let x = 124; x < w - 104; x += 40) {
        c.fillStyle = grainAt(x, y, 3) > 0.5 ? '#8d6a3a' : '#22304a'
        c.beginPath()
        c.arc(x + ((y / 40) & 1) * 20, y, 7, 0, PI * 2)
        c.fill()
      }
    for (const [r, tone] of [
      [130, '#1c2236'],
      [108, '#9a7a42'],
      [96, '#5f1517'],
      [58, '#223048'],
      [30, '#b08d50'],
    ] as const) {
      c.fillStyle = tone
      c.beginPath()
      for (let i = 0; i <= 64; i++) {
        const a = (PI * 2 * i) / 64,
          q = r * (1 + 0.1 * cos(a * 8))
        c.lineTo(w / 2 + cos(a) * q * 0.86, h / 2 + sin(a) * q * 1.3)
      }
      c.fill()
    }
    // Warp and wear.
    c.globalAlpha = 0.16
    for (let y = 0; y < h; y += 2) {
      c.fillStyle = y & 2 ? '#000' : '#c9a878'
      c.fillRect(0, y, w, 1)
    }
    c.globalAlpha = 1
    c.fillStyle = '#b7a37a'
    for (let x = 0; x < w; x += 5) {
      c.fillRect(x, 0, 2, 9)
      c.fillRect(x, h - 9, 2, 9)
    }
  })
/** Silk wallpaper: pomegranates in an ogee lattice, tone on tone. Tinted
 * by the room. */
export const damask = () =>
  canvas(
    256,
    384,
    (c, w, h) => {
      const ground = '#8d8476',
        silk = '#b5a98c'
      c.fillStyle = ground
      c.fillRect(0, 0, w, h)
      const leaf = (len: number, wide: number, angle: number) => {
        c.save()
        c.rotate(angle)
        c.beginPath()
        c.moveTo(0, 0)
        c.bezierCurveTo(-wide, -len * 0.35, -wide * 0.7, -len * 0.75, 0, -len)
        c.bezierCurveTo(wide * 0.7, -len * 0.75, wide, -len * 0.35, 0, 0)
        c.fill()
        c.restore()
      }
      const motif = (x: number, y: number) => {
        c.save()
        c.translate(x, y)
        c.strokeStyle = c.fillStyle = silk
        // The lattice: two stems that part and meet again.
        for (const s of [-1, 1]) {
          c.lineWidth = 7
          c.beginPath()
          c.moveTo(0, h / 2)
          c.bezierCurveTo(s * 20, h * 0.36, s * 128, h * 0.2, s * 128, 0)
          c.bezierCurveTo(s * 128, -h * 0.2, s * 20, -h * 0.36, 0, -h / 2)
          c.stroke()
          for (const [t, a] of [
            [0.18, 1.9],
            [-0.1, 0.9],
            [-0.26, 0.5],
          ]) {
            c.save()
            c.translate(s * (118 - 190 * t * t), h * t)
            leaf(34, 10, -s * a)
            c.restore()
          }
        }
        c.translate(0, 52)
        for (const [len, wide, a] of [
          [58, 13, 1.45],
          [74, 15, 1.02],
          [92, 17, 0.56],
        ])
          for (const s of [-1, 1]) leaf(len, wide, s * a)
        leaf(122, 25, 0)
        for (const s of [-1, 1]) {
          leaf(40, 9, s * 2.3)
          leaf(30, 8, s * 2.8)
        }
        c.fillStyle = ground
        for (let i = 0; i < 4; i++) {
          c.beginPath()
          c.ellipse(0, -34 - i * 17, 9 - i * 1.6, 5, 0, 0, PI * 2)
          c.fill()
        }
        c.restore()
      }
      for (const [x, y] of [
        [w / 2, h / 4],
        [w / 2, (h * 5) / 4],
        [0, (h * 3) / 4],
        [w, (h * 3) / 4],
        [0, -h / 4],
        [w, -h / 4],
      ])
        motif(x, y)
      // Weft.
      c.globalAlpha = 0.1
      c.fillStyle = '#000'
      for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1)
    },
    true
  )
export const tiles = () =>
  canvas(
    256,
    256,
    (c, w) => {
      c.fillStyle = '#5a5850'
      c.fillRect(0, 0, w, w)
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const k = grainAt(i * 3, j * 5, 2)
          c.fillStyle = `hsl(48 ${10 + 8 * k}% ${66 + 14 * k}%)`
          c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60)
        }
    },
    true
  )
/** Four shelves of spines. */
export const spines = () =>
  canvas(
    1024,
    512,
    (c, w, h) => {
      c.fillStyle = '#080504'
      c.fillRect(0, 0, w, h)
      for (let row = 0; row < 4; row++) {
        let x = 0,
          i = 0
        while (x < w) {
          const k = grainAt(i * 1.3, row * 7, 1),
            q = grainAt(row * 3, i * 2.7, 4)
          const wide = 14 + 26 * k,
            tall = 128 * (0.7 + 0.29 * q),
            y = (row + 1) * 128 - tall
          const hue = [22, 28, 34, 140, 8, 214, 42][floor(grainAt(i * 1.7, i * 0.9, row * 3) * 6.99)]
          c.fillStyle = `hsl(${hue} ${14 + 22 * q}% ${13 + 19 * k}%)`
          c.fillRect(x, y, wide - 1.5, tall)
          const g = c.createLinearGradient(x, 0, x + wide, 0)
          g.addColorStop(0, 'rgba(0,0,0,.55)')
          g.addColorStop(0.35, 'rgba(255,225,170,.16)')
          g.addColorStop(1, 'rgba(0,0,0,.6)')
          c.fillStyle = g
          c.fillRect(x, y, wide - 1.5, tall)
          c.fillStyle = 'rgba(196,158,84,.8)'
          for (const t of [0.12, 0.17, 0.72]) if (q > 0.25) c.fillRect(x + 2, y + tall * t, wide - 5, 1.8)
          if (k > 0.45) c.fillRect(x + wide * 0.24, y + tall * 0.27, wide * 0.5, tall * 0.17)
          x += wide
          i++
        }
      }
    },
    true
  )
/** The County Museum's cards, in the order of `plaques`. */
const cards = [
  [
    'VLAD ȚEPEȘ',
    '1431–1476',
    'Erou al luptei antiotomane.',
    'Legenda „Dracula” este o',
    'defăimare imperialistă.',
  ],
  ['ARMURĂ', 'sec. XV', 'A nu se încerca.', 'A nu se întreba', 'de mănușa stângă.'],
  ['ORDINUL DRAGONULUI', '1431', 'De aici „Dracul”, iar fiul,', '„Drăculea”. Fără legătură', 'cu liliecii.'],
  ['CRONICĂ SĂSEASCĂ', '1463', 'Conține calomnii la adresa', 'voievodului.', 'Nu se împrumută.'],
  ['MORMÂNTUL VOIEVODULUI', 'sec. XV', 'Gol.', 'Exponatul se află', 'în restaurare.'],
] as const
export const museumCards = () =>
  canvas(512, 346 * cards.length, (c, w) => {
    cards.forEach(([title, year, ...lines], i) => {
      const y = i * 346
      c.fillStyle = '#d9cfb4'
      c.fillRect(0, y, w, 346)
      c.strokeStyle = '#6d1f1c'
      c.lineWidth = 5
      c.strokeRect(14, y + 14, w - 28, 318)
      c.fillStyle = '#6d1f1c'
      c.textAlign = 'center'
      c.font = `800 52px ${sans}`
      c.fillText(title, w / 2, y + 76, w - 60)
      c.fillStyle = '#2b241b'
      c.font = `700 32px ${sans}`
      c.fillText(year, w / 2, y + 116)
      c.font = `35px ${serif}`
      lines.forEach((l, k) => c.fillText(l, w / 2, y + 172 + k * 46, w - 56))
      c.font = `600 21px ${sans}`
      c.globalAlpha = 0.7
      c.fillText('MUZEUL JUDEȚEAN BISTRIȚA-NĂSĂUD', w / 2, y + 312)
      c.globalAlpha = 1
    })
  })
export const ledgerPage = () =>
  canvas(256, 320, (c, w, h) => {
    c.fillStyle = '#d6c9a6'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(70,84,120,.5)'
    for (let y = 36; y < h - 10; y += 15) {
      c.beginPath()
      c.moveTo(12, y)
      c.lineTo(w - 10, y)
      c.stroke()
    }
    c.strokeStyle = 'rgba(150,40,30,.6)'
    for (const x of [64, 186]) {
      c.beginPath()
      c.moveTo(x, 12)
      c.lineTo(x, h - 10)
      c.stroke()
    }
    c.strokeStyle = '#1c2447'
    c.lineWidth = 1.5
    for (let i = 0; i < 13; i++) {
      let x = 72
      const y = 32 + i * 15
      c.beginPath()
      c.moveTo(x, y)
      while (x < 176) c.lineTo((x += 2.5), y - 7 * grainAt(x * 0.7, i * 3, 2))
      c.stroke()
    }
  })
export const deskPlate = () =>
  canvas(512, 128, (c, w, h) => {
    c.fillStyle = '#1a1c22'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = c.fillStyle = '#c8a95c'
    c.lineWidth = 5
    c.strokeRect(9, 9, w - 18, h - 18)
    c.textAlign = 'center'
    c.font = `700 62px ${sans}`
    c.fillText('PORTAR DE SERVICIU', w / 2, 84, w - 44)
  })
export const stencil = () =>
  canvas(512, 266, (c, w, h) => {
    c.fillStyle = '#4c3d2c'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#17110b'
    for (let y = 0; y < h; y += 66) c.fillRect(0, y, w, 3)
    c.fillStyle = '#d8cdb4'
    c.textAlign = 'center'
    c.font = `900 104px ${sans}`
    c.fillText('LADA 1431', w / 2, 122)
    c.font = `700 40px ${sans}`
    c.fillText('PROTOCOL · A NU SE DESCHIDE', w / 2, 198)
    c.font = `italic 30px ${serif}`
    c.fillText('grupa 0, Rh pozitiv', w / 2, 240)
  })

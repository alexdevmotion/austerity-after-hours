import * as T from 'three'
import { grainAt } from './mason.ts'

type Pen = CanvasRenderingContext2D
const { PI, sin, cos, floor } = Math
/** A picture drawn once and kept. */
export function canvas(w: number, h: number, draw: (c: Pen, w: number, h: number) => void, repeat = false) {
  const node = document.createElement('canvas')
  node.width = w
  node.height = h
  draw(node.getContext('2d')!, w, h)
  const t = new T.CanvasTexture(node)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
const serif = 'Georgia, "Times New Roman", serif'
const sans = '"Barlow Condensed", "Arial Narrow", sans-serif'
const text = (c: Pen, s: string, x: number, y: number, size: number, style = '', family = serif) => {
  c.font = `${style} ${size}px ${family}`
  c.fillText(s, x, y)
}
/** Dirt and wear over a finished picture. */
function age(c: Pen, w: number, h: number, amount: number, seed = 1) {
  c.save()
  c.globalCompositeOperation = 'multiply'
  for (let i = 0; i < 420; i++) {
    const x = grainAt(i * 1.7, seed, 3) * w,
      y = grainAt(seed, i * 2.3, 8) * h,
      r = (0.02 + 0.16 * grainAt(i, i * 0.7, seed) ** 3) * w
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(66,48,28,${0.11 * amount})`)
    g.addColorStop(1, 'rgba(66,48,28,0)')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  c.restore()
}

/** Leaded lights, one repeat to every 56 cm. The lit ones carry their own
 * unevenness: old glass, a candle behind it, the lead lines black. */
export const leaded = (lit: boolean) =>
  canvas(
    256,
    256,
    (c, w) => {
      c.fillStyle = lit ? '#120803' : '#05070a'
      c.fillRect(0, 0, w, w)
      const n = 4,
        s = w / n,
        gap = lit ? 5 : 3
      for (let j = -1; j <= n * 2; j++)
        for (let i = -1; i <= n; i++) {
          const x = i * s + ((j & 1) * s) / 2 + s / 2,
            y = (j * s) / 2
          const k = grainAt(((i + n) % n) * 3 + 1, (j + n * 2) % (n * 2), lit ? 2 : 6)
          c.beginPath()
          c.moveTo(x, y - s / 2 + gap)
          c.lineTo(x + s / 2 - gap, y)
          c.lineTo(x, y + s / 2 - gap)
          c.lineTo(x - s / 2 + gap, y)
          c.closePath()
          c.fillStyle = lit
            ? `hsl(${24 + 11 * k} ${82 - 14 * k}% ${17 + 33 * k * k}%)`
            : `hsl(${206 + 18 * k} 26% ${8 + 13 * k * k}%)`
          c.fill()
        }
    },
    true
  )
/** What shows through the open door: a lamp, a stair, somebody's shadow. */
export const threshold = () =>
  canvas(256, 384, (c, w, h) => {
    const g = c.createRadialGradient(w * 0.55, h * 0.36, 4, w * 0.5, h * 0.5, h * 0.62)
    g.addColorStop(0, '#ffcf83')
    g.addColorStop(0.16, '#d98434')
    g.addColorStop(0.55, '#5c2810')
    g.addColorStop(1, '#160804')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(12,5,2,.72)'
    // Paving that runs in, a farther arch and the foot of the stair.
    for (let i = 0; i < 7; i++) c.fillRect(0, h * (0.8 + 0.03 * i ** 1.25), w, 1.5)
    c.fillRect(0, 0, w * 0.13, h)
    c.fillRect(w * 0.87, 0, w * 0.13, h)
    for (let i = 0; i < 9; i++) c.fillRect(w * (0.62 + i * 0.026), h * (0.76 - i * 0.026), w * 0.3, 3)
    c.beginPath()
    c.ellipse(w * 0.33, h * 0.5, 9, 12, 0, 0, PI * 2)
    c.fill()
    c.beginPath()
    c.moveTo(w * 0.33 - 9, h * 0.53)
    c.lineTo(w * 0.33 + 9, h * 0.53)
    c.lineTo(w * 0.33 + 27, h * 0.8)
    c.lineTo(w * 0.33 - 27, h * 0.8)
    c.fill()
  })
/** Chapel glass: a quatrefoil over a tall figureless pattern. */
export const stained = () =>
  canvas(256, 1024, (c, w, h) => {
    c.fillStyle = '#0a0708'
    c.fillRect(0, 0, w, h)
    const hues = ['#7d1719', '#17356e', '#a8701c', '#1c5a3a', '#531f59']
    const cell = 32
    for (let y = 0; y < h; y += cell)
      for (let x = 0; x < w; x += cell) {
        const k = grainAt(x * 0.13, y * 0.09, 3),
          mid = Math.abs(x + cell / 2 - w / 2) / (w / 2)
        c.fillStyle = mid > 0.72 ? '#8c2a1c' : hues[floor(k * 4.99)]
        c.globalAlpha = 0.75 + 0.25 * grainAt(x, y, 8)
        c.beginPath()
        if ((x + y) & 32) c.roundRect(x + 2, y + 2, cell - 4, cell - 4, 12)
        else c.rect(x + 2, y + 2, cell - 4, cell - 4)
        c.fill()
      }
    c.globalAlpha = 1
    for (const y of [190, 520, 850]) {
      c.fillStyle = '#0a0708'
      c.beginPath()
      c.arc(w / 2, y, 88, 0, PI * 2)
      c.fill()
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i & 1 ? '#c08a2a' : '#8d1b1f'
        c.beginPath()
        c.arc(w / 2 + cos((i * PI) / 4) * 47, y + sin((i * PI) / 4) * 47, 25, 0, PI * 2)
        c.fill()
      }
      c.fillStyle = '#dcb55c'
      c.beginPath()
      c.arc(w / 2, y, 20, 0, PI * 2)
      c.fill()
    }
  })
export const dial = () =>
  canvas(512, 512, (c, w) => {
    const r = w / 2
    c.translate(r, r)
    c.fillStyle = '#c9b98f'
    c.beginPath()
    c.arc(0, 0, r, 0, PI * 2)
    c.fill()
    const g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r)
    g.addColorStop(0, 'rgba(255,240,196,.5)')
    g.addColorStop(1, 'rgba(94,62,26,.62)')
    c.fillStyle = g
    c.fill()
    c.strokeStyle = '#1b130c'
    c.lineWidth = 10
    c.beginPath()
    c.arc(0, 0, r - 8, 0, PI * 2)
    c.stroke()
    c.lineWidth = 3
    for (const k of [0.93, 0.62]) {
      c.beginPath()
      c.arc(0, 0, r * k - 6, 0, PI * 2)
      c.stroke()
    }
    c.fillStyle = '#1b130c'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const marks = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    marks.forEach((m, i) => {
      c.save()
      c.rotate((i * PI) / 6)
      c.translate(0, -r * 0.755)
      text(c, m, 0, 0, 62, 'bold')
      c.restore()
    })
    for (let i = 0; i < 60; i++) {
      c.save()
      c.rotate((i * PI) / 30)
      c.fillRect(-2, -r * 0.93, i % 5 ? 3 : 7, 16)
      c.restore()
    }
    for (let i = 0; i < 12; i++) {
      c.save()
      c.rotate((i * PI) / 6)
      c.beginPath()
      c.moveTo(0, -r * 0.34)
      c.lineTo(9, 0)
      c.lineTo(-9, 0)
      c.fill()
      c.restore()
    }
    c.setTransform(1, 0, 0, 1, 0, 0)
    age(c, w, w, 1.3, 4)
  })
/** The old arms, with the tourist office's enamel plate screwed to them. */
export const crest = () =>
  canvas(384, 504, (c, w, h) => {
    c.fillStyle = '#6d6659'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#5a1214'
    c.beginPath()
    c.moveTo(50, 34)
    c.lineTo(w - 50, 34)
    c.lineTo(w - 50, 190)
    c.quadraticCurveTo(w - 60, 308, w / 2, 350)
    c.quadraticCurveTo(60, 308, 50, 190)
    c.fill()
    c.lineWidth = 11
    c.strokeStyle = '#b08d46'
    c.stroke()
    // A dragon biting its tail: the order that gave the family its name.
    c.strokeStyle = '#c9a75c'
    c.lineWidth = 19
    c.lineCap = 'round'
    c.beginPath()
    c.arc(w / 2, 176, 72, -0.35, PI * 1.72)
    c.stroke()
    c.fillStyle = '#c9a75c'
    for (let i = 0; i < 13; i++) {
      const a = 0.1 + i * 0.39
      c.beginPath()
      c.moveTo(w / 2 + cos(a) * 76, 176 + sin(a) * 76)
      c.lineTo(w / 2 + cos(a + 0.13) * 99, 176 + sin(a + 0.13) * 99)
      c.lineTo(w / 2 + cos(a + 0.24) * 76, 176 + sin(a + 0.24) * 76)
      c.fill()
    }
    c.beginPath()
    c.ellipse(w / 2 + 68, 142, 31, 19, 0.7, 0, PI * 2)
    c.fill()
    for (const s of [-1, 1]) {
      c.beginPath()
      c.moveTo(w / 2, 170)
      c.quadraticCurveTo(w / 2 + s * 18, 118, w / 2 + s * 52, 126)
      c.quadraticCurveTo(w / 2 + s * 34, 146, w / 2 + s * 40, 168)
      c.quadraticCurveTo(w / 2 + s * 20, 160, w / 2, 190)
      c.fill()
    }
    c.fillStyle = '#e6e1cf'
    c.beginPath()
    c.roundRect(28, 366, w - 56, 116, 12)
    c.fill()
    c.strokeStyle = '#23356b'
    c.lineWidth = 6
    c.stroke()
    c.fillStyle = '#23356b'
    c.textAlign = 'center'
    text(c, 'O.J.T. BISTRIȚA-NĂSĂUD', w / 2, 410, 29, 'bold', sans)
    text(c, 'HOTEL · CATEGORIA II  ★ ★', w / 2, 458, 30, 'bold', sans)
    age(c, w, h, 1.2, 9)
  })
export const barSign = () =>
  canvas(1024, 84, (c, w, h) => {
    c.fillStyle = '#c9c4b2'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#8d2a1d'
    c.textAlign = 'center'
    text(c, 'BAR DE ZI  ·  ÎNCHIS PENTRU INVENTAR DIN 1986', w / 2, 60, 52, 'bold', sans)
    age(c, w, h, 1, 2)
  })
const prices = [
  ['Cameră single, cu priveliște', '47 lei'],
  ['Cameră dublă, cu ecou', '71 lei'],
  ['Sicriu (numai turiști străini)', '9 $'],
  ['Pat suplimentar în turn', '18 lei'],
  ['Mic dejun: ou, pâine, ceai', '12 lei'],
  ['Cină în Sala Mare', 'la cerere'],
  ['Trezire la prima oră', 'nu se face'],
] as const
export const tariff = () =>
  canvas(1024, 800, (c, w, h) => {
    c.fillStyle = '#d8d2bd'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#23356b'
    c.fillRect(0, 0, w, 128)
    c.fillStyle = '#ece6d2'
    c.textAlign = 'center'
    text(c, 'HOTEL CASTEL DRACULA', w / 2, 62, 58, 'bold', sans)
    text(c, 'TARIFE · SEZONUL 1989 · I.T.H. BISTRIȚA', w / 2, 108, 34, '', sans)
    c.fillStyle = '#22201b'
    prices.forEach(([what, cost], i) => {
      const y = 200 + i * 66
      c.textAlign = 'left'
      text(c, what, 56, y, 45, '', sans)
      c.textAlign = 'right'
      text(c, cost, w - 56, y, 45, 'bold', sans)
      c.fillRect(56, y + 16, w - 112, 1.5)
    })
    c.textAlign = 'center'
    c.fillStyle = '#8d2a1d'
    text(c, 'USTUROIUL ȘI OGLINZILE SE LASĂ LA RECEPȚIE', w / 2, 700, 43, 'bold', sans)
    c.fillStyle = '#22201b'
    text(c, 'După ora 24 conducerea nu răspunde de oaspeți.', w / 2, 754, 36, 'italic')
    age(c, w, h, 1.4, 5)
  })
export const fare = () =>
  canvas(512, 376, (c, w, h) => {
    c.fillStyle = '#20302a'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#b89a56'
    c.lineWidth = 5
    c.strokeRect(13, 13, w - 26, h - 26)
    c.textAlign = 'center'
    c.fillStyle = '#d9c48a'
    text(c, 'TRĂSURA CONTELUI', w / 2, 88, 62, 'bold', sans)
    c.fillStyle = '#d8d6c8'
    text(c, 'tur panoramic · 15 lei', w / 2, 146, 41, 'italic')
    c.fillStyle = '#c9574a'
    text(c, 'CAII SUNT LA REVIZIE', w / 2, 232, 57, 'bold', sans)
    c.fillStyle = '#d8d6c8'
    text(c, 'din 14 martie 1962', w / 2, 282, 36, 'italic')
    text(c, 'O.J.T.', w / 2, 332, 34, 'bold', sans)
    age(c, w, h, 2, 9)
  })
/** Concrete poured in the third quarter, to a plan target. */
export const concrete = () =>
  canvas(
    512,
    512,
    (c, w) => {
      c.fillStyle = '#6d6b66'
      c.fillRect(0, 0, w, w)
      for (let i = 0; i < 9000; i++) {
        const k = grainAt(i * 0.7, i * 1.9, 4)
        c.fillStyle = `rgba(${k > 0.5 ? '196,190,176' : '30,30,32'},${0.05 + 0.12 * grainAt(i, 7, 2)})`
        c.fillRect(grainAt(i, 3, 1) * w, grainAt(5, i, 1) * w, 1 + 3 * k, 1 + 2 * k)
      }
      // Marks of the boards it was cast in, and what has run down since.
      for (let i = 0; i < 8; i++) {
        c.fillStyle = `rgba(20,20,22,${0.1 + 0.12 * grainAt(i, 2, 8)})`
        c.fillRect(0, i * 64, w, 2)
        c.fillStyle = `rgba(210,204,190,${0.05 * grainAt(i, 6, 8)})`
        c.fillRect(0, i * 64 + 2, w, 62)
      }
      for (let i = 0; i < 26; i++) {
        const x = grainAt(i, 11, 5) * w,
          y = grainAt(i, 13, 5) * w,
          long = 60 + 190 * grainAt(i, 17, 5)
        const g = c.createLinearGradient(0, y, 0, y + long)
        const rust = i % 4 === 0
        g.addColorStop(0, rust ? 'rgba(120,62,26,.3)' : 'rgba(18,20,18,.26)')
        g.addColorStop(1, 'rgba(18,20,18,0)')
        c.fillStyle = g
        for (const dy of [0, -w]) c.fillRect(x, y + dy, 3 + 13 * grainAt(i, 19, 5), long)
      }
    },
    true
  )
const sign = 'HOTEL CASTEL DRACULA'
/** Letters that still light, and the tubes of the ones that do not. What
 * is left says exactly what the village has always said. */
const dead = new Set([9, 10, 11, 17, 18, 19])
export function neonSign() {
  const w = 2048,
    h = 224
  const letters = (c: Pen, lit: boolean) => {
    c.font = `700 208px ${sans}`
    c.textBaseline = 'middle'
    c.lineJoin = c.lineCap = 'round'
    const step = w / sign.length
    c.textAlign = 'center'
    ;[...sign].forEach((letter, i) => {
      const x = step * (i + 0.5),
        y = h / 2 + 10
      const off = dead.has(i)
      if (lit) {
        if (off) return
        c.strokeStyle = '#ff2a1c'
        c.shadowColor = '#ff1408'
        c.shadowBlur = 26
        c.lineWidth = 11
        c.strokeText(letter, x, y)
        c.shadowBlur = 0
        c.strokeStyle = '#ffd7bd'
        c.lineWidth = 4
        c.strokeText(letter, x, y)
      } else {
        c.strokeStyle = off ? '#8b7672' : '#94443a'
        c.lineWidth = 9
        c.strokeText(letter, x, y)
      }
    })
  }
  return {
    tube: canvas(w, h, (c) => letters(c, false)),
    glow: canvas(w, h, (c) => {
      c.fillStyle = '#000'
      c.fillRect(0, 0, w, h)
      letters(c, true)
    }),
  }
}

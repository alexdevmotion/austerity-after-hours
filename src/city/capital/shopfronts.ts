import type { Tile } from '../atlas.ts'
import { Batch, surface, type Vec } from '../batch.ts'

const shops = ['bread', 'records', 'grocer', 'books'] as const
export type Front = (typeof shops)[number]
export const poster = { bread: 39, records: 41, grocer: 42, books: 40 } as const
const enamel = ['#a53f2b', '#a8432a', '#1d5070', '#29595c']
const cream = '#fff2ca'

// The hotel's roof letters occupy the top 64 pixels of stamp 47. Keep
// its clear gutter and the white swatch at lower right free at every mip.
const tile = (x: number, y: number, w: number, h: number): Tile => [
  (1792 + x) * 2,
  ((1280 + y) * 8) / 3,
  w * 2,
  (h * 8) / 3,
]
const badge = (i: number) => tile(4 + i * 63, 77, 59, 59)
export const vitrine = (shop: Exclude<Front, 'books'>) => tile(3 + 85 * shops.indexOf(shop), 142, 80, 65)
export const address = (i: number) => tile(4 + 65 * i, 215, 61, 23)

export function paintFronts(c: CanvasRenderingContext2D) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function oval(x: number, y: number, w: number, h: number, color: string, angle = 0) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    c.fill()
  }
  shops.forEach((name, i) => {
    const ink = enamel[i]
    c.save()
    c.translate(4 + i * 63, 77)
    box(0, 0, 59, 59, ink)
    c.strokeStyle = cream
    c.lineWidth = 1.6
    c.strokeRect(4, 4, 51, 51)
    if (name === 'bread') {
      box(28, 18, 3, 33, cream)
      for (let j = 0; j < 4; j++)
        for (const s of [-1, 1]) oval(29.5 + s * 7, 21 + j * 6, 7.3, 2.4, cream, s * -0.61)
      oval(29.5, 15, 2.7, 6, cream)
    } else if (name === 'records') {
      oval(29.5, 29.5, 21, 21, '#2c282b')
      oval(29.5, 29.5, 15.5, 15.5, '#524444')
      oval(29.5, 29.5, 14, 14, '#2c282b')
      oval(25, 36, 7, 5, cream, -0.3)
      box(29, 15, 3, 21, cream)
      oval(35, 21, 8.2, 3.8, cream, 0.71)
    } else if (name === 'grocer') {
      oval(29.5, 29.5, 23, 23, cream)
      oval(29.5, 29.5, 20, 20, '#b73128')
      c.font = '900 43px "Barlow Condensed",sans-serif'
      c.fillStyle = cream
      c.fillText('A', 29.5, 29)
    } else {
      for (const s of [-1, 1]) {
        c.save()
        c.translate(29.5, 0)
        c.scale(s, 1)
        c.fillStyle = cream
        c.beginPath()
        c.moveTo(1, 21)
        c.quadraticCurveTo(8, 14, 18, 14)
        c.lineTo(18, 39)
        c.quadraticCurveTo(8, 39, 1, 44)
        c.fill()
        c.restore()
      }
    }
    c.restore()
    if (name === 'books') return
    c.save()
    c.translate(3 + 85 * i, 142)
    box(0, 0, 80, 65, '#523d36')
    box(2, 2, 76, 55, '#8e6650')
    box(11, 3, 58, 1.8, '#ffdea2')
    for (let row = 0; row < 2; row++) {
      const y = 30 + row * 24
      box(2, y, 76, 4, '#352823')
      box(2, y, 76, 1, '#e1ac6c')
      if (name === 'bread') {
        // Nearly empty slatted bread bins, with the few loaves at one end.
        box(6, y - 9, 68, 9, '#432f23')
        for (let j = 0; j < 3 - row; j++) {
          const x = 17 + j * 18 + row * 36
          oval(x, y - 8, 8, 4, '#f3c77a', -0.2)
          for (const n of [-1, 0, 1]) oval(x + n * 4, y - 8 - n, 1, 2.4, '#a96436', -0.56)
        }
        for (const v of [3, 6]) box(5, y - v, 70, 2, '#c38f57')
        for (const x of [6, 37, 71]) box(x, y - 9, 3, 9, '#e1ac6c')
      } else if (name === 'records') {
        for (let j = 0; j < 3; j++) {
          const x = 7 + 22 * j
          box(x, y - 18, 18, 18, ['#d89452', '#527276', '#d3c7a6'][(j + row) % 3])
          oval(x + 10, y - 9, 8, 8, '#211d24')
          oval(x + 10, y - 9, 3, 3, row ? '#c95437' : '#dfbb66')
        }
      } else {
        for (let j = 0; j < 7; j++) {
          if ((j + row) % 6 === 1) continue
          const x = 5 + j * 10
          box(x, y - 13, 7, 13, row ? '#667448' : '#a54c30')
          box(x, y - 14, 7, 2, '#e2af62')
          box(x, y - 10, 7, 5, '#dec590')
          box(x + 1, y - 11, 1, 10, '#fff1c98a')
        }
      }
    }
    for (const x of [4, 39, 75]) box(x, 3, 1.6, 55, '#c5b086')
    box(0, 57, 80, 8, '#594634')
    c.fillStyle = '#cee2db2b'
    c.beginPath()
    c.moveTo(37, 0)
    c.lineTo(59, 0)
    c.lineTo(40, 58)
    c.lineTo(18, 58)
    c.fill()
    c.restore()
  })
  for (let i = 0; i < 3; i++) {
    const u = 4 + 65 * i
    box(u, 215, 61, 23, '#20425a')
    c.strokeStyle = cream
    c.lineWidth = 0.85
    c.strokeRect(u + 2, 217, 57, 19)
    c.fillStyle = cream
    c.font = '800 16px "Barlow Condensed",sans-serif'
    c.fillText('SCARA ' + ['A', 'B', 'C'][i], u + 30.5, 226.5, 52)
  }
}

// Projecting enamel boxes read along the street, where the fascia is
// almost edge-on. They are unlit, carried on rails above the pavement.
export function bladeSigns(g: Batch, shop: Front, w: number, z: number, near: boolean) {
  const i = shops.indexOf(shop)
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 2.05)
    if (near) {
      for (const h of [3.99, 4.26]) g.box(x, h, z + 3.61, 0.12, 0.099, 0.46, 0x373636, true)
      g.box(x, 4.16, z + 4.58, 0.22, 1.68, 1.68, 0x734d33, true)
    } else g.strut([x, 4.14, z + 3.46], [x, 4.14, z + 3.85], 0.081, 0x373636)
    for (const f of [-1, 1]) {
      const p = (u: number, v: number): Vec => [x + f * 0.124, 4.16 + v * 0.81, z + 4.58 - f * u * 0.81]
      g.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), 0xffffff, badge(i))
    }
  }
}

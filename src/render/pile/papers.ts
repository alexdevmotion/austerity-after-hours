import * as T from 'three'

type Ink = CanvasRenderingContext2D
const pages = new Map<string, T.Texture>()

function sepia(c: Ink, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#cdb890')
  g.addColorStop(1, '#8d7650')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
}
/** Head, shoulders and, for a lady, the hair. Read from two metres away. */
function bust(c: Ink, x: number, y: number, s: number, coat: string, hair: string, veil = false) {
  if (veil) {
    c.fillStyle = 'rgba(244,236,214,.85)'
    c.beginPath()
    c.moveTo(x - 30 * s, y + 70 * s)
    c.quadraticCurveTo(x - 34 * s, y - 34 * s, x, y - 36 * s)
    c.quadraticCurveTo(x + 34 * s, y - 34 * s, x + 30 * s, y + 70 * s)
    c.fill()
  }
  c.fillStyle = coat
  c.beginPath()
  c.moveTo(x - 46 * s, y + 96 * s)
  c.quadraticCurveTo(x - 44 * s, y + 36 * s, x - 12 * s, y + 28 * s)
  c.lineTo(x + 12 * s, y + 28 * s)
  c.quadraticCurveTo(x + 44 * s, y + 36 * s, x + 46 * s, y + 96 * s)
  c.fill()
  c.fillStyle = '#d9c39c'
  c.fillRect(x - 8 * s, y + 14 * s, 16 * s, 20 * s)
  c.fillStyle = hair
  c.beginPath()
  c.ellipse(x, y - 6 * s, 22 * s, 25 * s, 0, 0, 7)
  c.fill()
  c.fillStyle = '#e2cda6'
  c.beginPath()
  c.ellipse(x, y + 1 * s, 16.5 * s, 21 * s, 0, 0, 7)
  c.fill()
  c.fillStyle = '#5a452c'
  for (const k of [-1, 1]) c.fillRect(x + k * 7 * s - 2.4 * s, y - 3 * s, 4.8 * s, 2 * s)
  c.fillRect(x - 5 * s, y + 11 * s, 10 * s, 1.6 * s)
}
function calendar(c: Ink) {
  c.fillStyle = '#efe5cb'
  c.fillRect(0, 0, 384, 550)
  const sky = c.createLinearGradient(0, 0, 0, 220)
  sky.addColorStop(0, '#5f86a4')
  sky.addColorStop(1, '#d9c9a0')
  c.fillStyle = sky
  c.fillRect(16, 16, 352, 206)
  for (const [y, tone, k] of [
    [150, '#8fa1a6', 9],
    [178, '#5e7a68', 7],
    [204, '#3c5a42', 5],
  ] as const) {
    c.fillStyle = tone
    c.beginPath()
    c.moveTo(16, 222)
    for (let x = 0; x <= 352; x += 8)
      c.lineTo(16 + x, y - 34 * Math.abs(Math.sin(x / (k * 7.3) + k)) - 10 * Math.sin(x / 21))
    c.lineTo(368, 222)
    c.fill()
  }
  c.fillStyle = '#a5281e'
  c.font = '800 46px Arial, sans-serif'
  c.textAlign = 'center'
  c.fillText('1989', 192, 272)
  c.fillStyle = '#2d2a26'
  c.font = '700 24px Arial, sans-serif'
  c.fillText('DECEMBRIE', 192, 302)
  c.font = '700 21px Arial, sans-serif'
  'LMMJVSD'.split('').forEach((d, i) => c.fillText(d, 48 + i * 48, 336))
  // The first of December 1989 was a Friday.
  for (let day = 1; day <= 31; day++) {
    const i = day + 3,
      x = 48 + (i % 7) * 48,
      y = 372 + Math.floor(i / 7) * 36
    c.fillStyle = i % 7 === 6 ? '#a5281e' : '#2d2a26'
    c.fillText(String(day), x, y)
    if (day >= 31) continue
    c.strokeStyle = 'rgba(38,60,120,.75)'
    c.lineWidth = 2.4
    c.beginPath()
    c.moveTo(x - 13, y + 3)
    c.lineTo(x + 13, y - 17)
    c.stroke()
  }
  c.strokeStyle = '#b8231c'
  c.lineWidth = 4
  c.beginPath()
  c.ellipse(48 + 6 * 48, 365 + 4 * 36, 21, 18, 0.2, 0, 6.6)
  c.stroke()
}
const draw: Record<string, [w: number, h: number, (c: Ink) => void]> = {
  calendar: [384, 550, calendar],
  nunta: [
    240,
    320,
    (c) => {
      sepia(c, 240, 320)
      bust(c, 88, 130, 1.25, '#3a2f22', '#33261a')
      bust(c, 156, 142, 1.18, '#efe6cd', '#4a3420', true)
    },
  ],
  mama: [
    200,
    260,
    (c) => {
      sepia(c, 200, 260)
      bust(c, 100, 112, 1.45, '#5d4a3a', '#3f2c1c')
    },
  ],
  unu: [
    340,
    260,
    (c) => {
      const g = c.createLinearGradient(0, 0, 0, 260)
      g.addColorStop(0, '#88a7b4')
      g.addColorStop(1, '#d8c69a')
      c.fillStyle = g
      c.fillRect(0, 0, 340, 260)
      c.fillStyle = '#46604a'
      c.beginPath()
      c.moveTo(0, 260)
      for (let x = 0; x <= 340; x += 10) c.lineTo(x, 150 + 26 * Math.sin(x / 47) + 8 * Math.sin(x / 13))
      c.lineTo(340, 260)
      c.fill()
      c.fillStyle = '#e9dfc6'
      c.fillRect(150, 118, 58, 60)
      c.fillStyle = '#5a3826'
      c.beginPath()
      c.moveTo(138, 122)
      c.lineTo(179, 74)
      c.lineTo(220, 122)
      c.fill()
    },
  ],
  doi: [
    200,
    280,
    (c) => {
      sepia(c, 200, 280)
      bust(c, 100, 132, 1.3, '#29394f', '#2a1d12')
    },
  ],
  trei: [
    260,
    200,
    (c) => {
      sepia(c, 260, 200)
      for (const [x, k] of [
        [62, 0.86],
        [130, 0.95],
        [198, 0.84],
      ])
        bust(c, x, 104, k, x > 100 && x < 150 ? '#4c3a2c' : '#6d5a44', '#38291b')
    },
  ],
}
/** Family photographs and the calendar, drawn once. */
export function printed(kind: string) {
  let t = pages.get(kind)
  if (t) return t
  const [w, h, ink] = draw[kind]
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  ink(c.getContext('2d')!)
  t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  pages.set(kind, t)
  return t
}

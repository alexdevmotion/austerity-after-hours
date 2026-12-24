import * as T from 'three'
import { atlasInk } from '../../ink.ts'
import type { Flat } from './yard.ts'
import { chance } from './yard.ts'

type Pen = CanvasRenderingContext2D
type Rect = readonly [x: number, y: number, w: number, h: number]
const W = 2048,
  H = 1536
/** Everything painted, chalked, printed or pinned up aboard. */
const plots = {
  forbidden: [0, 0, 512, 320],
  name: [512, 0, 1024, 144],
  port: [512, 144, 512, 96],
  oldName: [1024, 144, 512, 96],
  chalk: [0, 320, 512, 384],
  log: [512, 256, 384, 512],
  chart: [896, 256, 640, 448],
  telegraph: [1536, 0, 512, 512],
  gauge: [1536, 512, 256, 256],
  compass: [1792, 512, 256, 256],
  maker: [896, 704, 384, 192],
  calendar: [1280, 704, 256, 320],
  postcard: [1536, 768, 256, 176],
  pinup: [1792, 768, 256, 320],
  danger: [1536, 944, 256, 144],
  watch: [512, 768, 384, 320],
  tins: [896, 896, 384, 192],
  drip: [1280, 1024, 256, 256],
  scale: [1984, 1088, 64, 448],
  sand: [1024, 1088, 256, 256],
  poem: [512, 1088, 512, 256],
  spray0: [0, 704, 512, 224],
  spray1: [0, 928, 512, 224],
  spray2: [0, 1152, 512, 192],
  spray3: [0, 1344, 512, 192],
  spray4: [512, 1344, 512, 192],
  spray5: [1024, 1344, 512, 192],
  spray6: [1536, 1088, 448, 224],
  spray7: [1536, 1312, 448, 224],
  board: [1280, 1280, 256, 64],
} as const satisfies Record<string, Rect>
export type Picture = keyof typeof plots
/** Texture corners, counter-clockwise from the lower left. */
export function plot(name: Picture, flip = false): readonly Flat[] {
  const [x, y, w, h] = plots[name]
  const a = (x + 1.5) / W,
    b = (x + w - 1.5) / W,
    t = 1 - (y + 1.5) / H,
    u = 1 - (y + h - 1.5) / H
  const [l, r] = flip ? [b, a] : [a, b]
  return [
    [l, u],
    [r, u],
    [r, t],
    [l, t],
  ]
}
export const shape = (name: Picture) => plots[name][2] / plots[name][3]

/** Flakes and scratches, so that no sign looks printed last week. */
function age(c: Pen, w: number, h: number, seed: number, amount: number) {
  c.save()
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < amount; i++) {
    const x = chance(i, seed, 1) * w,
      y = chance(i, seed, 2) * h,
      r = 1 + 9 * chance(i, seed, 3) ** 3
    c.fillStyle = `rgba(0,0,0,${0.35 + 0.6 * chance(i, seed, 4)})`
    c.beginPath()
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2,
        d = r * (0.5 + chance(i, k, seed))
      c.lineTo(x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d)
    }
    c.fill()
  }
  c.restore()
}
/** A line written by hand, with a brush, a spray can or a piece of chalk. */
function hand(c: Pen, text: string, x: number, y: number, size: number, colour: string, tilt = 0, soft = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  c.fillStyle = colour
  c.font = `700 ${size}px "Caveat Brush","Segoe Print","Comic Sans MS","Chalkboard SE",cursive`
  c.textBaseline = 'middle'
  if (soft) {
    c.shadowColor = colour
    c.shadowBlur = soft
  }
  let at = 0
  for (const [i, l] of [...text].entries()) {
    c.save()
    c.translate(at, (chance(i, size, x) - 0.5) * size * 0.12)
    c.rotate((chance(i, y, 3) - 0.5) * 0.13)
    c.fillText(l, 0, 0)
    c.restore()
    at += c.measureText(l).width * 0.96
  }
  c.restore()
  return at
}
function heart(c: Pen, x: number, y: number, s: number, colour: string, width: number) {
  c.strokeStyle = colour
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y + s * 0.8)
  c.bezierCurveTo(x - s * 1.5, y - s * 0.2, x - s * 0.7, y - s * 1.1, x, y - s * 0.3)
  c.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.5, y - s * 0.2, x, y + s * 0.8)
  c.stroke()
}
type Draw = (c: Pen, w: number, h: number) => void
const sprays: [string, string, string][] = [
  ['Doina + Mihai', '#e8e2cf', 'Costinești ’84'],
  ['FIZICA IAȘI', '#e9d15c', 'an III, 1987'],
  ['Mircea a fost aici', '#d7e4e4', 'și a plecat'],
  ['STEAUA 7 MAI', '#d2392c', '2–0'],
  ['Seria ’76', '#e8e2cf', 'Politehnica'],
  ['Te iubesc, Ană!', '#f0e8d4', '1981'],
  ['Phoenix', '#e8b23c', '’77'],
  ['TOTUȘI, MAREA', '#dfe7ea', ''],
]
const art: Record<Picture, Draw> = {
  forbidden(c, w, h) {
    c.fillStyle = '#e8dfc8'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#a5281d'
    c.lineWidth = 16
    c.strokeRect(14, 14, w - 28, h - 28)
    c.fillStyle = '#a5281d'
    c.textAlign = 'center'
    c.font = '900 88px "Barlow Condensed","Arial Narrow",sans-serif'
    c.fillText('ACCESUL', w / 2, 116, w - 70)
    c.fillText('INTERZIS', w / 2, 204, w - 70)
    c.fillStyle = '#25282c'
    c.font = '700 30px "Barlow Condensed","Arial Narrow",sans-serif'
    c.fillText('PERICOL DE PRĂBUȘIRE', w / 2, 248, w - 80)
    c.fillText('CĂPITĂNIA PORTULUI CONSTANȚA', w / 2, 284, w - 80)
    age(c, w, h, 3, 90)
  },
  name(c, w, h) {
    c.fillStyle = '#e6d7b4'
    c.textAlign = 'center'
    c.font = '900 128px "Barlow Condensed","Arial Narrow",sans-serif'
    c.fillText('E. EVANGELIA', w / 2, h * 0.84, w - 40)
    age(c, w, h, 7, 260)
  },
  port(c, w, h) {
    c.fillStyle = '#dccda9'
    c.textAlign = 'center'
    c.font = '800 78px "Barlow Condensed","Arial Narrow",sans-serif'
    c.fillText('ΠΕΙΡΑΙΕΥΣ', w / 2, h * 0.8, w - 20)
    age(c, w, h, 12, 130)
  },
  // The name she was launched with still shows as weld beads.
  oldName(c, w, h) {
    c.strokeStyle = 'rgba(30,16,10,.75)'
    c.lineWidth = 3
    c.textAlign = 'center'
    c.font = '800 66px "Barlow Condensed","Arial Narrow",sans-serif'
    c.strokeText('EMPIRE STRENGTH', w / 2, h * 0.76, w - 20)
  },
  chalk(c, w) {
    hand(c, 'Relu + Mioara', 40, 76, 66, 'rgba(235,232,220,.92)', -0.05)
    hand(c, '1974', 180, 146, 58, 'rgba(235,232,220,.9)', -0.02)
    heart(c, w * 0.8, 130, 44, 'rgba(235,232,220,.85)', 6)
    hand(c, 'Relu + Sanda', 60, 256, 64, 'rgba(240,226,190,.92)', 0.03)
    hand(c, '1977', 190, 326, 56, 'rgba(240,226,190,.9)', 0.02)
    c.strokeStyle = 'rgba(235,232,220,.8)'
    c.lineWidth = 7
    c.beginPath()
    c.moveTo(40, 86)
    c.lineTo(w * 0.72, 60)
    c.stroke()
  },
  log(c, w, h) {
    c.fillStyle = '#d6c59c'
    c.fillRect(0, 0, w, h)
    const g = c.createRadialGradient(w * 0.7, h * 0.8, 20, w * 0.6, h * 0.6, h * 0.8)
    g.addColorStop(0, 'rgba(120,82,40,.55)')
    g.addColorStop(0.5, 'rgba(140,100,55,.12)')
    g.addColorStop(1, 'rgba(90,60,30,.5)')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(60,80,110,.35)'
    c.lineWidth = 1.4
    for (let y = 92; y < h - 20; y += 27) {
      c.beginPath()
      c.moveTo(14, y)
      c.lineTo(w - 14, y)
      c.stroke()
    }
    c.strokeStyle = 'rgba(150,40,30,.5)'
    for (const x of [70, 118]) {
      c.beginPath()
      c.moveTo(x, 56)
      c.lineTo(x, h - 14)
      c.stroke()
    }
    c.fillStyle = '#2a2f45'
    c.font = 'italic 700 26px Georgia,"Times New Roman",serif'
    c.fillText('15 Οκτωβρίου 1968', 96, 44)
    c.font = 'italic 21px Georgia,"Times New Roman",serif'
    const lines = [
      ['20.00', 'Άνεμος νότιος. Ορατότης καλή.'],
      ['22.30', 'Φώτα στην ξηρά.'],
      ['23.10', 'Ο πλοίαρχος λέγει ότι'],
      ['', 'είναι η Κωνστάντζα.'],
      ['23.40', 'Δεν είναι η Κωνστάντζα.'],
    ]
    lines.forEach(([t, s], i) => {
      c.fillText(t, 16, 112 + i * 54, 52)
      c.fillText(s, 126, 112 + i * 54, w - 140)
    })
  },
  chart(c, w, h) {
    c.fillStyle = '#d9ceab'
    c.fillRect(0, 0, w, h)
    // The coast from Constanța to Mangalia, land on the left.
    c.fillStyle = '#c7a86d'
    c.beginPath()
    c.moveTo(0, 0)
    const shore = (y: number) => w * (0.42 + 0.05 * Math.sin(y * 0.021) - 0.05 * Math.sin(y * 0.008 + 1))
    for (let y = 0; y <= h; y += 6) c.lineTo(shore(y) + 4 * chance(y), y)
    c.lineTo(0, h)
    c.fill()
    c.strokeStyle = 'rgba(40,60,90,.35)'
    for (let k = 1; k < 5; k++) {
      c.beginPath()
      for (let y = 0; y <= h; y += 8) c.lineTo(shore(y) + k * 42 + 9 * Math.sin(y * 0.03 + k), y)
      c.stroke()
    }
    c.fillStyle = 'rgba(40,50,80,.7)'
    c.font = '13px Georgia,serif'
    for (let i = 0; i < 70; i++) {
      const y = chance(i, 1) * h,
        x = shore(y) + 16 + chance(i, 2) * (w - shore(y) - 30)
      c.fillText(String(Math.round(2 + (x - shore(y)) / 11)), x, y)
    }
    c.fillStyle = '#2b2a30'
    c.font = 'italic 700 23px Georgia,serif'
    for (const [name, y] of [
      ['CONSTANȚA', 60],
      ['Eforie', 172],
      ['Tuzla', 226],
      ['Costinești', 290],
      ['Mangalia', 408],
    ] as const) {
      c.fillText(name, 40, y)
      c.beginPath()
      c.arc(shore(y) - 7, y - 6, 4, 0, 7)
      c.fill()
    }
    // The course, laid with a steady hand to the wrong lights.
    c.strokeStyle = '#8e2018'
    c.lineWidth = 3
    c.setLineDash([11, 7])
    c.beginPath()
    c.moveTo(w - 16, h - 24)
    c.lineTo(w * 0.74, h * 0.78)
    c.lineTo(shore(290) + 12, 286)
    c.stroke()
    c.setLineDash([])
    c.beginPath()
    c.arc(shore(290) + 10, 285, 13, 0, 7)
    c.stroke()
    c.fillStyle = '#8e2018'
    c.fillText('?', shore(290) + 28, 280)
    c.fillStyle = 'rgba(96,58,26,.3)'
    for (const [x, y, r] of [
      [w * 0.8, 90, 52],
      [w * 0.62, 330, 34],
    ]) {
      c.beginPath()
      c.arc(x, y, r, 0, 7)
      c.arc(x, y, r - 5, 0, 7, true)
      c.fill()
    }
  },
  telegraph(c, w) {
    const r = w / 2
    c.translate(r, r)
    c.fillStyle = '#e2d6b2'
    c.beginPath()
    c.arc(0, 0, r - 4, 0, 7)
    c.fill()
    const orders = ['STOP', 'SLOW', 'HALF', 'FULL', 'FINISHED', 'FULL', 'HALF', 'SLOW']
    c.textAlign = 'center'
    orders.forEach((name, i) => {
      c.save()
      c.rotate((i / 8) * Math.PI * 2)
      c.strokeStyle = '#1c1b1a'
      c.lineWidth = 4
      c.beginPath()
      c.rotate(Math.PI / 8)
      c.moveTo(0, -64)
      c.lineTo(0, -r + 8)
      c.stroke()
      c.rotate(-Math.PI / 8)
      c.fillStyle = i > 4 ? '#8c1f18' : '#1c1b1a'
      c.font = '800 34px "Barlow Condensed","Arial Narrow",sans-serif'
      c.fillText(name, 0, -r + 62, 118)
      c.restore()
    })
    c.fillStyle = '#1c1b1a'
    c.font = '700 21px "Barlow Condensed",sans-serif'
    c.fillText('AHEAD', 0, -42)
    c.fillText('ASTERN', 0, 56)
    c.setTransform(1, 0, 0, 1, 0, 0)
  },
  gauge(c, w) {
    const r = w / 2
    c.fillStyle = '#d8ceb0'
    c.beginPath()
    c.arc(r, r, r - 3, 0, 7)
    c.fill()
    c.strokeStyle = c.fillStyle = '#1d1c1a'
    c.textAlign = 'center'
    c.font = '700 25px "Barlow Condensed",sans-serif'
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (0.75 + 0.15 * i)
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(r + Math.cos(a) * (r - 14), r + Math.sin(a) * (r - 14))
      c.lineTo(r + Math.cos(a) * (r - 34), r + Math.sin(a) * (r - 34))
      c.stroke()
      if (i % 2 === 0) c.fillText(String(i * 20), r + Math.cos(a) * (r - 54), r + 9 + Math.sin(a) * (r - 54))
    }
    c.lineWidth = 6
    c.beginPath()
    c.moveTo(r, r)
    c.lineTo(r - 62, r + 62)
    c.stroke()
    c.font = '700 17px "Barlow Condensed",sans-serif'
    c.fillText('LB / SQ IN', r, r + 60)
  },
  compass(c, w) {
    const r = w / 2
    c.fillStyle = '#ded7c0'
    c.beginPath()
    c.arc(r, r, r - 3, 0, 7)
    c.fill()
    c.fillStyle = '#17181c'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '800 34px Georgia,serif'
    ;['N', 'E', 'S', 'W'].forEach((l, i) => {
      const a = (i * Math.PI) / 2
      c.fillText(l, r + Math.sin(a) * (r - 28), r - Math.cos(a) * (r - 28))
    })
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        far = i % 4 === 0 ? r - 48 : i % 2 === 0 ? r - 62 : r - 78
      c.beginPath()
      c.moveTo(r + Math.sin(a) * far, r - Math.cos(a) * far)
      c.lineTo(r + Math.sin(a + 0.3) * 17, r - Math.cos(a + 0.3) * 17)
      c.lineTo(r, r)
      c.fill()
    }
  },
  maker(c, w, h) {
    const g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#a37b38')
    g.addColorStop(0.5, '#cfae66')
    g.addColorStop(1, '#7d5c28')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.strokeStyle = c.fillStyle = '#2c2010'
    c.lineWidth = 5
    c.strokeRect(9, 9, w - 18, h - 18)
    c.textAlign = 'center'
    c.font = '800 37px Georgia,serif'
    c.fillText('HARLAND & WOLFF', w / 2, 62, w - 40)
    c.font = '700 27px Georgia,serif'
    c.fillText('LIMITED · BELFAST', w / 2, 102, w - 50)
    c.fillText('1942', w / 2, 146)
  },
  calendar(c, w, h) {
    c.fillStyle = '#ddd4bd'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#5f8ba0'
    c.fillRect(12, 12, w - 24, 122)
    c.fillStyle = '#e9e4d2'
    c.beginPath()
    c.moveTo(20, 128)
    c.lineTo(90, 62)
    c.lineTo(130, 96)
    c.lineTo(176, 44)
    c.lineTo(236, 128)
    c.fill()
    c.fillStyle = '#24282e'
    c.textAlign = 'center'
    c.font = '700 26px Georgia,serif'
    c.fillText('ΟΚΤΩΒΡΙΟΣ 1968', w / 2, 164, w - 20)
    c.font = '600 19px Georgia,serif'
    for (let d = 1; d <= 31; d++) {
      const i = d
      const x = 32 + (i % 7) * 32,
        y = 194 + Math.floor(i / 7) * 26
      c.fillStyle = i % 7 === 6 ? '#a02a20' : '#24282e'
      c.fillText(String(d), x, y)
      if (d < 15) {
        c.strokeStyle = 'rgba(160,42,32,.7)'
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(x - 11, y - 14)
        c.lineTo(x + 11, y + 2)
        c.stroke()
      }
    }
  },
  postcard(c, w, h) {
    c.fillStyle = '#e8e0cc'
    c.fillRect(0, 0, w, h)
    const g = c.createLinearGradient(0, 8, 0, h - 8)
    g.addColorStop(0, '#6fa6c4')
    g.addColorStop(0.55, '#d9c9a4')
    g.addColorStop(0.56, '#2c6b88')
    g.addColorStop(1, '#194b66')
    c.fillStyle = g
    c.fillRect(8, 8, w - 16, h - 16)
    c.fillStyle = '#e6dcc4'
    for (let i = 0; i < 26; i++) {
      const x = 14 + i * 9,
        k = 12 + 34 * chance(i, 5)
      c.fillRect(x, 96 - k, 8, k)
    }
    c.fillStyle = '#fff'
    c.font = 'italic 700 22px Georgia,serif'
    c.fillText('Πειραιάς', 16, h - 18)
  },
  pinup(c, w, h) {
    c.fillStyle = '#d8cdb3'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#9c3b2b'
    c.fillRect(10, 10, w - 20, h - 20)
    c.fillStyle = '#e8c98c'
    c.beginPath()
    c.arc(w * 0.66, h * 0.3, 44, 0, 7)
    c.fill()
    c.fillStyle = '#23405a'
    c.fillRect(10, h * 0.56, w - 20, h * 0.27)
    c.fillStyle = '#f0e6cf'
    c.beginPath()
    c.moveTo(60, h * 0.6)
    c.lineTo(196, h * 0.6)
    c.lineTo(178, h * 0.68)
    c.lineTo(82, h * 0.68)
    c.fill()
    c.fillRect(120, h * 0.42, 22, h * 0.18)
    c.fillStyle = '#f0e6cf'
    c.textAlign = 'center'
    c.font = '900 33px "Barlow Condensed",sans-serif'
    c.fillText('HELLENIC LINES', w / 2, h - 28, w - 36)
  },
  danger(c, w, h) {
    c.fillStyle = '#c9a227'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#1b1a18'
    c.textAlign = 'center'
    c.font = '900 46px "Barlow Condensed",sans-serif'
    c.fillText('DANGER', w / 2, 58)
    c.font = '700 24px "Barlow Condensed",sans-serif'
    c.fillText('NH₃ · AMMONIA', w / 2, 92)
    c.fillText('220 VOLTS', w / 2, 122)
    age(c, w, h, 20, 60)
  },
  watch(c, w, h) {
    c.fillStyle = '#d4c8a8'
    c.fillRect(0, 0, w, h)
    c.fillStyle = c.strokeStyle = '#33302c'
    c.lineWidth = 2
    c.font = '700 24px Georgia,serif'
    c.fillText('ΒΑΡΔΙΕΣ  ·  WATCHES', 22, 40)
    c.font = '18px Georgia,serif'
    ;[
      '00–04  Νίκος',
      '04–08  Σπύρος',
      '08–12  Γιάννης',
      '12–16  Νίκος',
      '16–20  Σπύρος',
      '20–24  Ο πλοίαρχος',
    ].forEach((t, i) => {
      c.fillText(t, 26, 82 + i * 38)
      c.strokeRect(18, 58 + i * 38, w - 36, 38)
    })
  },
  tins(c, w, h) {
    for (const [i, [body, band, name]] of [
      ['#a8231c', '#e6c65c', 'CAFÉ'],
      ['#2c5a3a', '#e8e0c8', 'ΕΛΙΕΣ'],
      ['#c7bfa9', '#28538a', 'MILK'],
    ].entries()) {
      const x = i * 128
      c.fillStyle = body
      c.fillRect(x, 0, 128, h)
      c.fillStyle = band
      c.fillRect(x, 58, 128, 76)
      c.fillStyle = body
      c.textAlign = 'center'
      c.font = '900 40px "Barlow Condensed",sans-serif'
      c.fillText(name, x + 64, 111, 110)
    }
    age(c, w, h, 31, 40)
  },
  drip(c, w, h) {
    const g = c.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(10,7,5,.75)')
    g.addColorStop(0.6, 'rgba(14,9,6,.42)')
    g.addColorStop(1, 'rgba(14,9,6,0)')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  },
  scale(c, w, h) {
    c.fillStyle = '#d9cfb4'
    c.textAlign = 'center'
    c.font = '800 34px "Barlow Condensed",sans-serif'
    for (let i = 0; i < 12; i++) c.fillText(String(26 - i * 2), w / 2, 30 + i * 37)
    age(c, w, h, 41, 60)
  },
  sand(c, w, h) {
    for (let i = 0; i < 1900; i++) {
      const a = chance(i, 1) * 6.283,
        r = Math.sqrt(chance(i, 2)) * chance(i, 3) ** 0.35 * w * 0.5
      const v = 150 + 70 * chance(i, 4)
      c.fillStyle = `rgba(${v},${v * 0.84},${v * 0.6},${0.5 * (1 - r / (w * 0.5)) + 0.12})`
      c.beginPath()
      c.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 1 + 5 * chance(i, 5), 0, 7)
      c.fill()
    }
  },
  poem(c) {
    hand(c, 'Nu vă certați cu marea.', 24, 60, 50, 'rgba(238,232,212,.92)', -0.02)
    hand(c, 'Are dreptate', 90, 130, 50, 'rgba(238,232,212,.9)', 0.01)
    hand(c, 'și timp.', 200, 200, 50, 'rgba(238,232,212,.9)', 0.02)
  },
  ...(Object.fromEntries(
    sprays.map(([big, colour, small], i) => [
      'spray' + i,
      (c: Pen, w: number, h: number) => {
        const fits = Math.min(104, (w * 1.62) / big.length)
        hand(c, big, 22, h * (small ? 0.38 : 0.5), fits, colour, (chance(i, 9) - 0.6) * 0.08, 7)
        if (small) hand(c, small, w * (0.2 + 0.25 * chance(i, 2)), h * 0.76, fits * 0.6, colour, 0.02, 5)
        if (i === 0 || i === 5) heart(c, w * 0.88, h * 0.62, 26, colour, 7)
        // Paint runs from wherever the can stopped.
        c.strokeStyle = colour
        for (let k = 0; k < 6; k++) {
          const x = 30 + chance(i, k, 6) * (w * 0.7),
            y = h * 0.45
          c.globalAlpha = 0.6
          c.lineWidth = 2.5
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x, y + 20 + 50 * chance(k, i, 8))
          c.stroke()
        }
        c.globalAlpha = 1
        age(c, w, h, 50 + i, 46)
      },
    ])
  ) as Record<`spray${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7}`, Draw>),
  board(c, w, h) {
    // The backgammon game nobody finished.
    c.fillStyle = '#6b3a1c'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 12; i++) {
      for (const top of [0, 1]) {
        c.fillStyle = (i + top) % 2 ? '#d9b678' : '#2c1a10'
        const x = 6 + i * 20.4
        c.beginPath()
        c.moveTo(x, top ? 4 : h - 4)
        c.lineTo(x + 19, top ? 4 : h - 4)
        c.lineTo(x + 9.5, top ? 28 : h - 28)
        c.fill()
      }
    }
  },
}
let sheet: T.Texture | undefined
export function atlas() {
  if (sheet) return sheet
  if (typeof document === 'undefined') return (sheet = new T.Texture())
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = atlasInk(canvas)
  for (const [name, [x, y, w, h]] of Object.entries(plots)) {
    // Each picture is drawn on its own sheet: ageing rubs out what is there.
    const own = document.createElement('canvas')
    own.width = w
    own.height = h
    const pen = atlasInk(own)
    pen.lineCap = 'round'
    art[name as Picture](pen, w, h)
    c.drawImage(own, x, y)
  }
  sheet = new T.CanvasTexture(canvas)
  sheet.colorSpace = T.SRGBColorSpace
  sheet.anisotropy = 8
  return sheet
}

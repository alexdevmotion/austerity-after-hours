import { atlasInk } from '../render/ink.ts'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { random, type Tile } from './atlas.ts'

// Batch uses a 4096-unit square UV grid. Both cabinets share this half-height sheet.
const tile = (x: number, y: number, w: number, h: number): Tile => [x * 2, y * 4, w * 2, h * 4]
export const ink = {
  produce: tile(0, 0, 1024, 176),
  office: tile(1024, 0, 1024, 176),
  online: tile(0, 176, 448, 254),
  hours: tile(0, 430, 448, 210),
  file: tile(448, 176, 368, 464),
  ration: tile(816, 176, 368, 464),
  label: tile(1184, 176, 380, 240),
  sample: tile(1564, 176, 484, 240),
  ticket: tile(1184, 416, 264, 224),
  bon: tile(1448, 416, 344, 224),
  dial: tile(1792, 416, 256, 224),
  pause: tile(0, 640, 738, 256),
  closed: tile(738, 640, 738, 256),
  clip: tile(1476, 640, 300, 372),
  scale: tile(1776, 640, 272, 254),
  stamp: tile(0, 896, 738, 128),
  dossiers: tile(1776, 894, 252, 98),
  sales: tile(738, 896, 738, 128),
}

export function printQueueSheet() {
  const panel = document.createElement('canvas')
  panel.width = 2048
  panel.height = 1024
  const g = atlasInk(panel)
  const randomUnit = random(198912)
  const blue = '#123d71',
    white = '#fff4da',
    red = '#b3251b',
    green = '#134a40'
  const pale = '#f2d89e',
    type = '#222126',
    yellow = '#fcca42'
  const bold = '"Barlow Condensed", "Arial Narrow", sans-serif'
  const serif = '"Times New Roman",serif'
  const mono = '"Courier New",monospace'
  function block(x: number, y: number, w: number, h: number, color: string) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function dot(x: number, y: number, radius: number, fill: string) {
    g.fillStyle = fill
    g.beginPath()
    g.arc(x, y, radius, 0, Math.PI * 2)
    g.fill()
  }
  function word(text: string, x: number, y: number, size: number, max: number, color: string, font = bold) {
    g.font = '900 ' + size + 'px ' + font
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillStyle = color
    g.fillText(text, x, y, max)
  }
  function card([u, v, w, h]: Tile, bg: string, trim?: string) {
    g.setTransform(1, 0, 0, 1, u / 2, v / 4)
    block(0, 0, w / 2, h / 4, bg)
    if (trim) {
      g.strokeStyle = trim
      g.lineWidth = 5
      g.strokeRect(10, 10, w / 2 - 20, h / 4 - 20)
    }
  }
  function fruit(x: number, y: number, r: number) {
    dot(x, y, r, '#d64317')
    dot(x - r * 0.07, y - r * 0.08, r * 0.9, '#f68619')
    dot(x - r * 0.38, y - r * 0.36, r * 0.22, '#ffc24a')
    g.fillStyle = green
    g.beginPath()
    g.ellipse(x + r * 0.34, y - r, r * 0.52, r * 0.19, -0.5, 0, 2 * Math.PI)
    g.fill()
  }
  block(0, 0, 2048, 1024, '#ffffff')
  card(ink.produce, pale, red)
  for (const x of [98, 926]) {
    dot(x, 88, 63, green)
    dot(x, 88, 56, white)
    fruit(x - 15, 96, 27)
    fruit(x + 15, 92, 24)
    fruit(x - 2, 65, 20)
    for (let i = 0; i < 3; i++) block(x - 39 + i * 4, 100 + i * 10, 78 - i * 8, 7, green)
  }
  word('A P R O Z A R', 517, 96, 148, 650, '#955036')
  word('A P R O Z A R', 512, 90, 148, 650, red)

  card(ink.office, blue, '#689fc6')
  for (const [i, color] of ['#285dd2', yellow, '#ee3828'].entries()) block(32 + i * 34, 32, 34, 112, color)
  word('GHIȘEUL UNIC', 512, 83, 136, 672, white)
  block(870, 25, 128, 126, '#126882')
  word('06', 934, 89, 107, 108, white)

  card(ink.online, '#174981', white)
  word('ONLINE', 224, 75, 110, 388, white)
  block(30, 133, 388, 5, '#a9dbfa')
  word('ETAJUL 2', 185, 190, 80, 276, white)
  block(355, 167, 16, 59, yellow)
  g.fillStyle = yellow
  g.beginPath()
  g.moveTo(330, 185)
  g.lineTo(363, 148)
  g.lineTo(396, 185)
  g.fill()

  card(ink.hours, white, blue)
  word('PROGRAM CU PUBLICUL', 224, 54, 46, 393, blue)
  word('09⁰⁰ – 09⁰⁵', 224, 133, 86, 392, red)
  card(ink.file, '#f0e2bc', type)
  word('ACTE NECESARE', 184, 50, 42, 314, type)
  block(24, 86, 320, 4, type)
  word('DOSAR', 184, 151, 110, 322, blue)
  word('CU ȘINĂ', 184, 247, 96, 321, blue)
  word('ORIGINAL', 184, 332, 61, 321, type)
  word('+ 2 COPII', 184, 402, 63, 317, red)
  card(ink.ration, pale, green)
  word('PORTOCALE', 184, 59, 72, 315, red)
  fruit(184, 198, 83)
  word('CÂTE UNA', 184, 325, 67, 315, green)
  word('DE FAMILIE', 184, 400, 68, 313, green)

  card(ink.label, '#bf9052', '#493524')
  word('I.L.F.  BUZĂU', 190, 62, 58, 337, '#472f22', serif)
  word('MERE', 190, 137, 88, 317, '#783124', serif)
  word('CAL. I  •  18 kg', 190, 201, 34, 315, '#412719', mono)
  card(ink.sample, '#ffe4ae', red)
  word('NU SE VINDE', 242, 84, 83, 431, red)
  block(30, 144, 424, 4, red)
  word('MODEL DE PREZENTARE', 242, 184, 49, 430, type)
  card(ink.ticket, white)
  word('GHIȘEUL  UNIC', 132, 26, 26, 222, type, mono)
  word('090', 132, 103, 116, 227, type, mono)
  for (let i = 0; i < 46; i++) block(20 + i * 5, 173, 1 + Math.floor(randomUnit() * 4), 35, type)
  card(ink.bon, '#f1f0dc', blue)
  word('BON DE', 172, 65, 74, 289, blue)
  word('ORDINE', 172, 150, 79, 295, blue)
  card(ink.dial, '#312425')
  for (let i = 0; i < 7; i++) {
    block(46, 29 + i * 23, 164, 3, '#607f6f')
    block(60, 33 + i * 23, 24 + randomUnit() * 95, 4, '#6dd3ae')
  }
  word('EROARE', 128, 102, 52, 248, '#f9d55f', mono)
  card(ink.pause, '#a21714', white)
  word('PAUZĂ DE MASĂ', 369, 119, 133, 662, white)
  card(ink.closed, '#ba201e', white)
  word('REVENIȚI IERI', 369, 123, 130, 659, white)
  card(ink.clip, '#e8d4a9')
  word('CERERE', 150, 44, 44, 245, type, mono)
  for (let i = 0; i < 11; i++) {
    block(23, 91 + i * 21, 64 + randomUnit() * 160, 4, '#6a6661')
    block(23, 101 + i * 21, 254, 1, '#895f46')
  }
  g.translate(165, 259)
  g.rotate(-0.2)
  g.strokeStyle = red
  g.lineWidth = 7
  g.strokeRect(-106, -37, 212, 74)
  word('RESPINS', 0, 2, 48, 202, red, mono)

  card(ink.scale, green)
  dot(136, 127, 121, '#b39463')
  dot(136, 127, 113, '#eadcbe')
  for (let i = -25; i <= 25; i++) {
    g.save()
    g.translate(136, 127)
    g.rotate(i * 0.091)
    block(-1.5, -103, 3, i % 5 ? 7 : 16, '#201e18')
    g.restore()
  }
  g.save()
  g.translate(136, 127)
  g.rotate(-0.44)
  block(-3, -95, 6, 117, red)
  g.restore()
  dot(136, 127, 9, type)
  word('10 kg', 136, 181, 27, 128, type, serif)
  card(ink.stamp, '#e2bf7f', '#9d3425')
  word('CERTIFICATE DE EXISTENȚĂ', 369, 65, 72, 683, '#85261f')
  card(ink.dossiers, '#fff0b7', red)
  word('DOSARE', 126, 32, 44, 219, red)
  word('CU ȘINĂ', 126, 69, 42, 206, red)
  card(ink.sales, green, '#dab060')
  word('LEGUME  •  FRUCTE', 369, 66, 85, 695, white)

  // Oxidation, tiny gouges and rain streaks anchor the type to the metal.
  g.resetTransform()
  for (let i = 0; i < 25000; i++) {
    const x = randomUnit() * panel.width,
      y = randomUnit() * panel.height
    if (x > 1980 && y > 960) continue
    block(x, y, 0.3 + randomUnit() * 3, 0.3 + randomUnit() * 2, i % 3 ? '#130b0930' : '#fffac83c')
    if (i % 72 === 0) block(x, y, 1 + randomUnit() * 6, randomUnit() * 48, '#28130912')
  }
  const texture = new CanvasTexture(panel)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

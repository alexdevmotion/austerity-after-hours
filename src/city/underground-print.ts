import { atlasInk } from '../render/ink.ts'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { random, type Tile } from './atlas.ts'

// The five concessions share one 2K sheet. Reserve the bottom right corner
// as unprinted white for Batch's default untextured faces.
const piece = (x: number, y: number, w: number, h: number): Tile => [x * 2, y * 4, w * 2, h * 4]
const strip = (i: number) => piece((i % 3) * 680, Math.floor(i / 3) * 144, 680, 144)
const tag = (i: number) => piece((i % 6) * 340, 288, 340, 104)
export const ink = {
  press: strip(0),
  power: strip(1),
  video: strip(2),
  taxi: strip(3),
  rally: strip(4),
  vcr: piece(1360, 144, 340, 144),
  crossing: piece(1700, 144, 340, 144),
  copies: tag(0),
  lights: tag(1),
  tapes: tag(2),
  idle: tag(3),
  busy: tag(4),
  timing: tag(5),
  decree: piece(0, 392, 240, 304),
  paper: piece(240, 392, 240, 304),
  film: piece(480, 392, 240, 304),
  test: piece(720, 392, 288, 224),
  pirate: piece(1008, 392, 288, 224),
  meter: piece(1296, 392, 224, 224),
  phone: piece(1520, 392, 224, 224),
  timer: piece(1744, 392, 224, 224),
  draw: piece(1968, 392, 80, 74),
  number: piece(1968, 466, 80, 74),
  stair: piece(1968, 540, 80, 76),
  ball: (i: number) => piece(1660 + i * 50, 970, 50, 50),
  voucher: piece(1810, 970, 156, 50),
  stripe: piece(720, 616, 440, 80),
  checks: piece(1160, 616, 440, 80),
  lace: piece(1600, 616, 440, 80),
  tape: (i: number) => piece((i % 4) * 320, 696 + Math.floor(i / 4) * 76, 320, 76),
  route: piece(1280, 696, 380, 320),
  fares: piece(1660, 696, 380, 274),
  readings: piece(0, 848, 420, 176),
  club: piece(420, 848, 420, 176),
  raceNo: piece(840, 848, 440, 176),
}

const ebony = '#16161d',
  stock = '#efdfb1',
  honey = '#ffbd1f',
  coral = '#cb2924',
  claret = '#901818'
const aqua = '#56ffed',
  lilac = '#ab76ff',
  pink = '#ff397f',
  blue = '#074383',
  green = '#155a4a'

export function concessionSheet(labels: string[]) {
  const panel = document.createElement('canvas')
  panel.width = 2048
  panel.height = 1024
  const g = atlasInk(panel)
  const rng = random(890505)
  const mono = '"Courier New",monospace',
    head = '"Barlow Condensed","Arial Narrow",sans-serif',
    book = 'Georgia,serif'
  function block(x: number, y: number, w: number, h: number, fill: string) {
    g.fillStyle = fill
    g.fillRect(x, y, w, h)
  }
  function dot(x: number, y: number, r: number, fill: string) {
    g.fillStyle = fill
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  function shape(fill: string, ...p: number[]) {
    g.fillStyle = fill
    g.beginPath()
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1])
    g.closePath()
    g.fill()
  }
  function word(s: string, x: number, y: number, z: number, max: number, fill: string, font = head) {
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.font = '900 ' + z + 'px ' + font
    g.fillStyle = fill
    g.fillText(s, x, y, max)
  }
  function card([u, v, w, h]: Tile, fill: string, border?: string) {
    g.restore()
    g.save()
    g.translate(u / 2, v / 4)
    g.beginPath()
    g.rect(0, 0, w / 2, h / 4)
    g.clip()
    block(0, 0, w / 2, h / 4, fill)
    if (border) {
      g.strokeStyle = border
      g.lineWidth = 5
      g.strokeRect(8, 8, w / 2 - 16, h / 4 - 16)
    }
  }
  function checker(x: number, y: number, cols: number, rows: number, d: number, fill: string) {
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) if ((i + j) % 2 === 0) block(x + d * i, y + d * j, d + 0.3, d + 0.3, fill)
  }
  block(0, 0, panel.width, panel.height, '#fff')
  g.save()
  card(ink.press, claret, stock)
  for (const x of [70, 610]) {
    dot(x, 72, 48, stock)
    dot(x, 72, 43, claret)
    // The fountain pen is mightier than the censor.
    shape(stock, x, 34, x + 25, 86, x + 13, 94, x - 13, 94, x - 25, 86)
    block(x - 14, 97, 28, 5, stock)
    block(x - 2, 33, 4, 36, claret)
    dot(x, 73, 6, claret)
  }
  word('TIPOGRAFIA', 340, 75, 124, 413, stock, book)
  card(ink.power, honey, ebony)
  shape(ebony, 84, 20, 147, 122, 21, 122)
  shape(honey, 85, 44, 106, 44, 86, 76, 108, 76, 67, 113, 80, 85, 61, 85)
  word('ELECTRICA', 391, 69, 137, 436, ebony)
  for (let i = 0; i < 3; i++) block(626, 30 + i * 32, 22, 18, ebony)
  card(ink.video, '#211634')
  for (let j = 0; j < 2; j++) {
    for (const [i, c] of [aqua, lilac, pink].entries()) {
      const x = j * 566 + i * 25
      shape(c, x + 39, 9, x + 58, 9, x - 2, 134, x - 22, 134)
    }
  }
  g.transform(1, 0, -0.18, 1, 13, 0)
  word('VIDEO', 227, 82, 134, 234, '#9b286e')
  word('CLUB', 463, 82, 134, 193, '#603b93')
  word('VIDEO', 223, 73, 134, 234, aqua)
  word('CLUB', 459, 73, 134, 193, pink)
  card(ink.taxi, honey, ebony)
  checker(17, 21, 2, 4, 26, ebony)
  checker(610, 21, 2, 4, 26, ebony)
  word('TAXI', 172, 70, 133, 173, ebony)
  block(270, 21, 327, 102, ebony)
  word('COLECTIV', 435, 70, 102, 304, honey)
  card(ink.rally, '#ffefe1', coral)
  checker(10, 9, 4, 5, 25, ebony)
  shape(coral, 578, 7, 675, 7, 675, 139, 513, 139)
  shape(ebony, 555, 7, 567, 7, 502, 139, 490, 139)
  word('RALIUL', 247, 72, 126, 244, ebony)
  word('R.S.R.', 440, 73, 85, 135, coral)
  word('89', 612, 78, 118, 92, '#ffefe1')
  card(ink.vcr, ebony)
  word('▶  PLAY   22:00', 170, 42, 38, 302, aqua, mono)
  for (let i = 0; i < 16; i++)
    block(19 + i * 19, 113 - (i % 6) * 8, 13, 12 + (i % 6) * 8, i % 6 === 5 ? pink : aqua)
  card(ink.crossing, claret, stock)
  word('START', 170, 67, 122, 249, stock)
  for (const [tile, label, base, fill] of [
    [ink.copies, 'ADEVĂRUL LA KIL', stock, claret],
    [ink.lights, 'SIGURANȚA STATULUI', ebony, honey],
    [ink.tapes, 'DUBLAT ÎN SUFRAGERIE', blue, stock],
    [ink.idle, 'LIBER', green, '#a2ffb3'],
    [ink.busy, 'OCUPAT', claret, '#ffd991'],
    [ink.timing, '19.89', ebony, '#ff5b27'],
  ] as const) {
    card(tile, base, fill)
    word(label, 170, 51, 84, 301, fill, tile === ink.timing ? mono : head)
  }
  card(ink.decree, stock, claret)
  word('DECLARAȚI', 120, 40, 52, 194, claret)
  block(69, 78, 102, 69, '#fff6dc')
  for (let i = 0; i < 4; i++) block(75, 85 + i * 9, 68 + rng() * 17, 3, ebony)
  block(53, 123, 136, 18, ebony)
  shape(ebony, 65, 136, 175, 136, 206, 191, 34, 191)
  for (let i = 0; i < 3; i++) for (let j = -4; j <= 4; j++) dot(120 + j * (11 + 2 * i), 149 + i * 11, 4, stock)
  block(76, 179, 87, 5, stock)
  word('MAȘINA', 120, 220, 53, 196, ebony)
  word('DE SCRIS', 120, 263, 55, 196, claret)
  card(ink.paper, '#dec697')
  word('SCÎNTEIUȚA', 120, 30, 38, 212, claret, book)
  block(12, 48, 216, 3, ebony)
  word('TIRAJ DEPĂȘIT DIN NOU', 120, 67, 27, 215, ebony)
  for (let j = 0; j < 28; j++)
    for (let k = 0; k < 3; k++) {
      if (j < 13 && k === 1) continue
      block(13 + 74 * k, 90 + 7 * j, 50 + 13 * rng(), 2.8, '#513d30')
    }
  block(88, 90, 64, 80, claret)
  word('5', 120, 127, 81, 62, stock, book)
  card(ink.film, '#141534')
  for (let j = 0; j < 14; j++) shape(j % 2 ? '#5e3a72' : '#2c2049', 116, 158, -180 + 45 * j, 0, -135 + 45 * j, 0)
  dot(128, 133, 82, '#ff8255')
  for (let i = 0; i < 6; i++) block(34, 150 + i * 9, 186, i + 1, '#3b1b38')
  for (let i = 0; i < 11; i++) block(i * 22, 143 + 64 * rng(), 24, 94, ebony)
  dot(130, 100, 35, ebony)
  shape(ebony, 106, 105, 154, 105, 190, 224, 69, 221)
  shape(aqua, 100, 103, 158, 97, 153, 107, 105, 112)
  shape(pink, 153, 97, 225, 55, 203, 89)
  word('NINJA', 120, 42, 72, 183, stock)
  word('ÎN DRUMUL', 120, 224, 42, 203, aqua)
  word('TABEREI', 120, 269, 64, 199, pink)
  for (const [j, tile] of [ink.test, ink.pirate].entries()) {
    card(tile, ebony)
    for (const [i, c] of [stock, honey, '#36cec0', '#58b34f', '#9f4ad8', coral, blue].entries())
      block(4 + 40 * i, 12, 40, 164, c)
    block(5, 174, 278, 36, ebony)
    if (j) {
      dot(144, 98, 77, ebony)
      word('LIBER', 144, 82, 49, 135, stock)
      word('TV', 144, 133, 61, 126, aqua)
    } else {
      block(26, 79, 236, 64, ebony)
      word('PAUZĂ', 144, 105, 61, 192, stock)
    }
    word(j ? '▶  COPIE  08' : 'TV • BUCUREȘTI', 144, 193, 23, 248, stock, mono)
    for (let i = 0; i < 220; i += 4) block(0, i, 288, 2, '#0c0b266a')
  }
  for (const [j, tile] of [ink.meter, ink.phone, ink.timer].entries()) {
    card(tile, ebony)
    dot(112, 112, 106, j === 1 ? '#ddcfa9' : stock)
    dot(112, 112, 100, ebony)
    dot(112, 112, 97, j === 1 ? '#625349' : stock)
    if (j === 1) {
      for (let i = 0; i < 10; i++) {
        const a = i * 0.49 - 1
        const x = 112 + 76 * Math.cos(a),
          y = 112 - 76 * Math.sin(a)
        dot(x, y, 16, ebony)
        word(String(i), x, y, 24, 23, stock)
      }
      dot(112, 112, 44, stock)
      word('973', 112, 111, 34, 70, claret)
      continue
    }
    for (let i = 0; i < 60; i++) {
      if (!j && i > 10 && i < 50) continue
      g.save()
      g.translate(112, 112)
      g.rotate((i * Math.PI) / 30)
      block(-2, -95, 4, i % 5 ? 7 : 16, !j && i > 6 && i <= 10 ? coral : ebony)
      g.restore()
      if (i % 5 === 0)
        word(
          String(j ? i || 60 : ((i + 10) % 60) * 20),
          112 + 64 * Math.sin((i * Math.PI) / 30),
          112 - 64 * Math.cos((i * Math.PI) / 30),
          j ? 20 : 16,
          32,
          ebony
        )
    }
    word(j ? 'R.S.R.' : 'V', 112, 140, j ? 21 : 61, j ? 75 : 82, claret, book)
    dot(112, 112, 7, ebony)
  }
  for (const [tile, label, c] of [
    [ink.draw, '6/49', green],
    [ink.number, '98', claret],
    [ink.stair, '7', blue],
  ] as const) {
    card(tile, c, stock)
    word(label, 40, 37, 48, 53, stock, mono)
  }
  card(ink.stripe, honey)
  for (let i = 0; i < 7; i++) shape(ebony, i * 74 - 35, 0, i * 74, 0, i * 74 + 57, 80, i * 74 + 22, 80)
  card(ink.checks, stock)
  checker(0, 0, 22, 4, 20, ebony)
  card(ink.lace, stock)
  g.clearRect(0, 0, 440, 80)
  for (let i = 0; i < 10; i++) {
    const x = 22 + 44 * i
    dot(x, 38, 22, stock)
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4
      g.clearRect(x + 14 * Math.cos(a) - 3, 35 + 14 * Math.sin(a), 6, 6)
    }
  }
  block(0, 0, 440, 29, stock)
  for (let i = 0; i < 8; i++) {
    const c = [claret, green, blue, '#543466'][i % 4]
    card(ink.tape(i), stock)
    block(0, 0, 73, 76, c)
    word('0' + (i + 1), 35, 38, 53, 51, stock, mono)
    word(labels[i]?.toLocaleUpperCase('ro-RO') ?? 'STRICT SECRET', 192, 35, 48, 220, ebony)
    block(76, 68, 235, 4, c)
  }
  card(ink.route, '#e1c995', green)
  word('BUCUREȘTI', 190, 35, 49, 301, green)
  for (let i = 0; i < 10; i++) {
    block(30 + 34 * i, 65, 4, 219, '#b4976f')
    block(23, 74 + 23 * i, 335, 4, '#b4976f')
  }
  shape('#40919f', 20, 181, 154, 207, 350, 112, 350, 130, 154, 226, 20, 192)
  for (const [i, c] of [claret, green, blue].entries()) {
    const x = 47 + 42 * i,
      y = 83 + 65 * i
    const points = [
      [x, 249 - i * 25],
      [x, y],
      [247 - 29 * i, y],
      [247 - 29 * i, y + 42],
      [338, y + 42],
    ]
    g.strokeStyle = c
    g.lineWidth = 8
    g.beginPath()
    for (const [u, v] of points) g.lineTo(u, v)
    g.stroke()
    for (const [u, v] of points) {
      dot(u, v, 10, c)
      dot(u, v, 5, stock)
    }
  }
  card(ink.fares, stock, ebony)
  word('TARIF UNIC', 190, 53, 72, 302, ebony)
  block(28, 92, 324, 5, ebony)
  word('DEPINDE', 190, 153, 101, 328, claret)
  word('UNDE MERGEȚI', 190, 225, 53, 317, ebony)
  for (const [i, n] of [19, 8, 9].entries()) {
    card(ink.ball(i), stock)
    word(String(n), 25, 25, 42, 38, ebony)
  }
  card(ink.voucher, stock)
  word('BON  •  GPL', 78, 24, 36, 137, claret)
  card(ink.readings, ebony, honey)
  word('PROGRAM LUMINĂ', 210, 44, 55, 355, honey)
  word('22⁰⁰ – 22⁰⁵', 210, 119, 78, 364, stock, mono)
  card(ink.club, '#191932', pink)
  word('VIDEO', 210, 50, 78, 357, aqua)
  word('DE ÎNCHIRIAT', 210, 119, 62, 372, stock)
  card(ink.raceNo, '#fff1c8', coral)
  for (const [i, c] of [blue, honey, coral].entries()) block(20 + i * 30, 22, 30, 132, c)
  word('AUTOMOBIL CLUB', 270, 41, 38, 265, ebony)
  word('89', 266, 108, 108, 207, coral, mono)
  g.restore()

  for (let i = 0; i < 18500; i++) {
    const x = rng() * 2048,
      y = rng() * 1024
    if ((x > 1970 && y > 965) || (x > 1590 && y > 610 && y < 706)) continue
    block(x, y, 1 + rng() * 3, 0.6 + rng() * 1.7, i % 3 ? '#1f0e1736' : '#fffec942')
    if (i % 49 === 0) block(x, y, 0.5 + rng() * 1.6, 6 + rng() * 40, '#351e1733')
  }
  const map = new CanvasTexture(panel)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

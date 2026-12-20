import { CanvasTexture, SRGBColorSpace } from 'three'

const black = '#090f19',
  white = '#f6edd6',
  blue = '#143bca',
  acid = '#ebfd33',
  red = '#ef3526',
  mint = '#79e7ce'

/** One sheet of original station idents, test patterns and programme cards.
 * The video signal, raster and sync errors are generated on the glass. */
export function channelArt(blockOnly = false) {
  const sheet = document.createElement('canvas')
  sheet.width = 2048
  sheet.height = 3 * 384
  const p = sheet.getContext('2d')!
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    p.fillStyle = c
    p.fillRect(x, y, w, h)
  }
  const dot = (x: number, y: number, r: number, c: string) => {
    p.beginPath()
    p.arc(x, y, r, 0, Math.PI * 2)
    p.fillStyle = c
    p.fill()
  }
  const path = (c: string, ...v: number[]) => {
    p.beginPath()
    for (let i = 0; i < v.length; i += 2) p.lineTo(v[i], v[i + 1])
    p.closePath()
    p.fillStyle = c
    p.fill()
  }
  const line = (s: string, x: number, y: number, size: number, width: number, color = white, condensed = true) => {
    p.fillStyle = color
    p.font = condensed
      ? '900 ' + size + 'px "Barlow Condensed","Arial Narrow",sans-serif'
      : '800 ' + size + 'px Barlow,Arial,sans-serif'
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.fillText(s, x, y, width)
  }
  function card(n: number, c: string) {
    if (n) p.restore()
    p.save()
    p.setTransform(1, 0, 0, 1, (n % 4) * 512, Math.floor(n / 4) * 384)
    p.beginPath()
    p.rect(0, 0, 512, 384)
    p.clip()
    rect(0, 0, 512, 384, c)
  }
  function halftone(c: string, x0: number, step: number) {
    for (let y = 4; y < 384; y += step)
      for (let x = x0; x < 512; x += step) {
        const t = (x - x0) / (512 - x0)
        dot(x + (Math.floor(y / step) % 2) * step * 0.5, y, step * (0.076 + 0.28 * t), c)
      }
  }
  function bolt(x: number, y: number, k: number, c: string) {
    p.save()
    p.translate(x, y)
    p.scale(k, k)
    path(c, 9, -104, 71, -104, 6, -14, 62, -21, -68, 112, -25, 19, -64, 28)
    p.restore()
  }
  function seal(x: number, y: number, r: number) {
    dot(x, y, r, red)
    dot(x, y, r * 0.92, white)
    dot(x, y, r * 0.86, red)
    p.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        d = r * (i % 2 ? 0.28 : 0.65)
      p.lineTo(x + d * Math.cos(a), y + d * Math.sin(a))
    }
    p.fillStyle = white
    p.fill()
  }
  function liveTag(x: number, y: number) {
    rect(x, y, 120, 31, red)
    dot(x + 15, y + 15, 6, white)
    line('ÎN DIRECT', x + 70, y + 14, 21, 81, white, false)
  }
  card(0, blue)
  halftone('#040d6e', 0, 10)
  p.save()
  p.translate(183, 195)
  for (let i = 0; i < 30; i++) {
    p.rotate(Math.PI / 15)
    path('#f5fe641d', 0, 0, -12, -397, 15, -399)
  }
  p.restore()
  path(black, 0, 251, 516, 141, 516, 304, 0, 335)
  bolt(368, 186, 1.48, black)
  bolt(357, 182, 1.48, acid)
  p.save()
  p.translate(212, 197)
  p.rotate(-0.083)
  line('CANAL', -7, 13, 139, 297, black)
  line('CANAL', -13, 3, 139, 297, white)
  line('0', 195, -2, 183, 150, black)
  line('0', 188, -9, 183, 150, white)
  p.restore()
  line('TELEVIZIUNEA   •   DE   STAT', 221, 314, 20, 381, white, false)
  card(1, acid)
  halftone('#9fb035', -4, 9)
  path(blue, 356, 0, 512, 0, 512, 384, 242, 384, 343, 186, 281, 206)
  rect(48, 52, 289, 34, black)
  line('CANAL 0   /   BULETIN SPECIAL', 192, 68, 21, 262, white, false)
  liveTag(342, 54)
  p.save()
  p.translate(256, 195)
  p.rotate(-0.055)
  rect(-210, -95, 409, 91, white)
  rect(-215, -4, 434, 105, black)
  line('APĂ CALDĂ', -7, -56, 89, 380, black)
  line('100%', 0, 39, 109, 410, acid)
  p.restore()
  rect(44, 309, 421, 31, red)
  line('PLAN ÎNDEPLINIT   /   20 DEC. 2039', 254, 324, 20, 396, white, false)
  card(2, red)
  halftone('#851a1f', 0, 10)
  path(black, 0, 0, 119, 0, 272, 384, 0, 384)
  bolt(363, 190, 1.78, mint)
  p.save()
  p.translate(255, 195)
  p.rotate(-0.055)
  rect(-207, -102, 406, 91, black)
  line('S-A DAT', 2, -60, 105, 380, mint)
  rect(-224, -9, 443, 111, white)
  line('APĂ!', 0, 37, 97, 406, black)
  p.restore()
  line(
    blockOnly ? '60 °C   /   DOAR LA SCARA B' : '38 °C   /   ÎN TOT BUCUREȘTIUL',
    255,
    326,
    22,
    395,
    white,
    false
  )
  liveTag(195, 41)
  card(3, '#21222d')
  for (let i = 0; i < 12; i++) {
    rect(0, i * 32, 512, 1, '#eee9d9a1')
    rect(64 + i * 32, 0, 1, 384, '#eee9d9a1')
  }
  dot(256, 192, 160, white)
  dot(256, 192, 152, black)
  const bars = [white, '#ffec35', '#45ecf1', '#6bff55', '#d537ed', red, blue, black]
  p.save()
  p.beginPath()
  p.arc(256, 192, 151, 0, Math.PI * 2)
  p.clip()
  for (const [i, c] of bars.entries()) {
    rect(104 + 38 * i, 94, 38, 86, c)
    rect(104 + 38 * i, 231, 38, 42, 'hsl(208 4% ' + (92 - i * 12) + '%)')
    for (let j = 0; j < 20; j++) rect(104 + 38 * i + j * (i + 1), 276, 1 + i * 0.36, 35, white)
  }
  p.restore()
  line('BUCUREȘTI', 256, 203, 32, 231, white, false)
  rect(242, 57, 28, 21, red)
  card(4, black)
  for (let r = 165; r >= 70; r -= 18) {
    dot(256, 176, r, '#46837d')
    dot(256, 176, r - 3, black)
  }
  for (let k = 0; k < 11; k++) {
    const h = 35 + ((k * 37) % 95)
    rect(33 + k * 42, 319 - h, 39, h, '#4e8d85')
    for (let j = 0; j < 3; j++)
      for (let y = 9; y < h - 5; y += 11) rect(39 + k * 42 + j * 10, 320 - y, 5, 7, black)
  }
  rect(0, 314, 512, 70, black)
  rect(251, 77, 10, 242, mint)
  path(mint, 208, 316, 252, 131, 259, 131, 301, 316)
  seal(256, 106, 65)
  line('REȚEAUA   NAȚIONALĂ', 256, 335, 22, 362, white, false)
  card(5, '#eddabe')
  halftone('#4c221e30', 2, 9)
  seal(256, 98, 63)
  line('DUȘURI', 256, 201, 101, 408, black)
  rect(45, 253, 422, 81, '#b82e26')
  line('LA NORMĂ', 257, 286, 80, 386)
  card(6, black)
  for (let j = 0; j < 60; j++) {
    const a = (j * Math.PI) / 30,
      r = j % 5 ? 2.1 : 5
    dot(256 + Math.sin(a) * 146, 182 - Math.cos(a) * 146, r, white)
  }
  for (const [a, w, h] of [
    [4.39, 12, 80],
    [4.817, 8, 121],
    [1.046, 4, 126],
  ]) {
    p.save()
    p.translate(256, 182)
    p.rotate(a)
    rect(-w / 2, -h, w, h + 12, w === 4 ? red : white)
    p.restore()
  }
  dot(256, 182, 10, red)
  line('20 46', 256, 250, 42, 140, white, false)
  card(7, blue)
  halftone('#070b7f', 0, 9)
  line('VĂ RUGĂM', 256, 80, 43, 370, white, false)
  rect(24, 125, 464, 121, black)
  line('AȘTEPTAȚI', 256, 179, 103, 432, acid)
  line('DIN  1989', 256, 298, 48, 294, white, false)
  const credits = [
    ['PRODUCĂTOR', 'CONTRIBUABILUL'],
    ['FINANȚARE', 'TOT TU'],
    ['CENZURĂ', 'POST VACANT'],
    blockOnly ? ['SCARA A', 'ÎN AȘTEPTARE'] : ['PROGRAM', 'NON-STOP*'],
  ]
  for (const [i, [what, who]] of credits.entries()) {
    card(i + 8, black)
    line(what, 256, 108, 33, 352, white, false)
    rect(160, 148, 192, 5, red)
    line(who, 256, 207, 80, 414, i === 2 ? acid : white)
    const footer = blockOnly ? 'PRIMUL LOC LA COADĂ' : '* PÂNĂ LA ORA 16'
    line(i === 3 ? footer : 'CANAL   0    /    GENERIC', 256, 301, 20, 331, mint, false)
  }
  p.restore()
  const map = new CanvasTexture(sheet)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

/** Printed frequency scales sit beneath the knobs. */
export function fascia() {
  const sheet = document.createElement('canvas')
  sheet.width = 256
  sheet.height = 768
  const p = sheet.getContext('2d')!
  const g = p.createLinearGradient(0, 0, 256, 0)
  g.addColorStop(0, '#262522')
  g.addColorStop(0.4, '#403e39')
  g.addColorStop(1, '#1c2021')
  p.fillStyle = g
  p.fillRect(0, 0, 256, 768)
  for (let i = 0; i < 768; i++) {
    p.fillStyle = i % 2 ? '#ffffff07' : '#0002'
    p.fillRect(0, i, 256, 1)
  }
  p.textAlign = 'center'
  p.fillStyle = white
  p.font = 'italic 900 39px "Barlow Condensed",sans-serif'
  p.fillText('ELECTRON', 128, 46)
  p.font = '800 16px Barlow,sans-serif'
  p.fillText('C O L O R    •    0 1', 128, 70)
  for (let i = 0; i < 23; i++) {
    p.fillStyle = i % 2 ? '#101012' : '#090b0e'
    p.fillRect(18, 88 + i * 9, 220, 6)
    p.fillStyle = '#777269'
    p.fillRect(18, 94 + i * 9, 220, 1)
  }
  p.fillStyle = white
  p.fillText('V H F    /    U H F', 128, 336)
  p.font = '800 19px Barlow,sans-serif'
  for (let i = 0; i < 61; i++) {
    const a = ((i - 30) * Math.PI) / 39
    p.save()
    p.translate(128, 470)
    p.rotate(a)
    p.fillRect(-1.5, -93, i % 5 ? 2 : 4, i % 5 ? 6 : 15)
    if (i % 5 === 0) {
      p.translate(0, -104)
      p.rotate(-a)
      p.fillText(String(i / 5 + 1), 0, 6)
    }
    p.restore()
  }
  p.font = '800 18px Barlow,sans-serif'
  p.fillText('VOL', 70, 663)
  p.fillText('LUM', 187, 663)
  p.fillStyle = '#08090b'
  p.fillRect(20, 680, 216, 65)
  const tex = new CanvasTexture(sheet)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

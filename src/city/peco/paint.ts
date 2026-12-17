import { atlasInk } from '../../render/ink.ts'
import * as T from 'three'
import { random, type Tile } from '../atlas.ts'
import type { Batch, Tint } from '../batch.ts'
import type { glints } from '../glints.ts'

export const cream = 0xffe6ae,
  ivory = 0xf3e7d2,
  orange = 0xea451c,
  red = 0xbd2e22
export const ink = 0x24262a,
  steel = 0x838787,
  lead = 0x45484b,
  blue = 0x235380,
  yellow = 0xffaf27

/** Only the shell and its shadows need physical fixtures. The instruments
 * and lettering have their own culling ranges. */
export type Paint = {
  shell: Batch
  details: Batch
  print: Batch
  bulbs: ReturnType<typeof glints>
}

// A single, hand-drawn enamel and paper atlas for all scales, from
// the roundabout mast down to the strip of punched coupons at the till.
function tile(x: number, y: number, w: number, h: number): Tile {
  return [x * 4, y * 4, w * 4, h * 4]
}
export const art = {
  logo: tile(0, 0, 384, 288),
  peco: tile(384, 0, 640, 154),
  petrol: tile(384, 154, 320, 100),
  oil: tile(704, 154, 320, 100),
  grade: tile(384, 254, 320, 88),
  diesel: tile(704, 254, 320, 88),
  letter: (n: number) => tile(384 + n * 160, 342, 160, 160),
  dial: tile(0, 288, 384, 296),
  door: tile(384, 502, 320, 80),
  noSmoking: tile(704, 502, 320, 80),
  instructions: tile(0, 584, 188, 304),
  wheel: (red: boolean) => tile(red ? 224 : 189, 588, 35, 27),
  cashier: tile(260, 584, 412, 100),
  price: tile(260, 684, 412, 94),
  coupon: tile(260, 778, 412, 116),
  calendar: tile(672, 584, 196, 228),
  sign: tile(868, 584, 156, 228),
  motor: tile(672, 812, 352, 82),
  can: tile(0, 888, 128, 136),
  parts: tile(128, 894, 172, 130),
  spare: tile(300, 894, 230, 130),
  entry: tile(530, 894, 250, 130),
  exit: tile(780, 894, 244, 130),
}

export function plate(
  g: Batch,
  decal: Tile,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  tint: Tint = 0xffffff
) {
  g.panel(x, y, z, w, h, decal, tint)
}

function atlas() {
  const page = document.createElement('canvas')
  page.width = page.height = 1024
  const p = atlasInk(page)
  const rand = random(19891217)
  const paper = '#ffefce',
    enamel = '#fff8e4',
    navy = '#144780',
    ruby = '#c21810',
    black = '#221e19'
  const font = '"Barlow Condensed",sans-serif'
  function fill(color: string, x: number, y: number, w: number, h: number) {
    p.fillStyle = color
    p.fillRect(x, y, w, h)
  }
  function text(title: string, x: number, y: number, w: number, h: number, color = black, slant = false) {
    p.save()
    p.translate(x, y)
    if (slant) p.transform(1, 0, -0.13, 1, 0, 0)
    p.font = '900 ' + h + 'px ' + font
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.fillStyle = color
    p.fillText(title, 0, -h * 0.025, w)
    p.restore()
  }
  function card(place: Tile, bg: string | null, draw: (w: number, h: number) => void) {
    const [x, y, w, h] = place.map((n) => n / 4)
    p.save()
    p.translate(x, y)
    p.beginPath()
    p.rect(0, 0, w, h)
    p.clip()
    if (bg) fill(bg, 0, 0, w, h)
    draw(w, h)
    p.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < (w * h) / 50; i++) {
      fill(rand() > 0.36 ? '#311d0e18' : '#fff9c224', rand() * w, rand() * h, rand() * 4 + 0.4, 1 + rand())
    }
    p.restore()
  }
  function label(place: Tile, title: string, fg = navy, bg = enamel, italic = false) {
    card(place, bg, (w, h) => {
      text(title, w / 2, h / 2, w * 0.91, h * 1.03, fg, italic)
    })
  }
  card(art.logo, null, (w, h) => {
    const x = w / 2,
      y = h / 2
    p.translate(x, y)
    p.beginPath()
    for (let i = 0; i < 24; i++) {
      const t = (i * Math.PI) / 12,
        r = i % 2 ? 89 : 137
      p.lineTo(r * Math.cos(t), r * Math.sin(t))
    }
    p.fillStyle = '#eb2e19'
    p.fill()
    for (const [radius, colour] of [
      [97, '#ffb425'],
      [78, '#f3290e'],
    ] as const) {
      p.fillStyle = colour
      p.beginPath()
      p.arc(0, 0, radius, 0, Math.PI * 2)
      p.fill()
    }
    p.beginPath()
    p.moveTo(-182, 0)
    p.lineTo(0, -69)
    p.lineTo(182, 0)
    p.lineTo(0, 69)
    p.closePath()
    p.strokeStyle = paper
    p.lineWidth = 4
    p.stroke()
    p.fillStyle = navy
    p.fill()
    text('PECO', 0, 0, 201, 83, enamel, true)
  })
  label(art.peco, 'P E C O', navy, enamel, true)
  label(art.petrol, 'BENZINE', ruby)
  label(art.oil, 'ULEIURI', ruby)
  label(art.grade, 'C.O.  90', black)
  label(art.diesel, 'MOTORINĂ', black)
  for (let i = 0; i < 4; i++) label(art.letter(i), 'PECO'[i], navy, enamel, true)
  // The repeated zero after 9 lets each roller turn through its carry
  // without wrapping through an unrelated part of the sheet.
  for (const fractional of [false, true]) {
    const [x, y, w, h] = art.wheel(fractional)
    for (let i = 0; i < 11; i++)
      card([x, y + i * h, w, h], paper, (width, height) => {
        const dial = p.createLinearGradient(0, 0, 0, height)
        dial.addColorStop(0, '#a48e74')
        dial.addColorStop(0.4, '#ffffe8')
        dial.addColorStop(1, '#b4a08c')
        p.fillStyle = dial
        p.fillRect(0, 0, width, height)
        p.save()
        p.scale(1.38, 1)
        text('' + (i % 10), width / (2 * 1.38), height / 2, 18, 26, fractional ? ruby : black)
        p.restore()
      })
  }
  card(art.dial, paper, (w, h) => {
    fill('#312f2d', 9, 9, w - 18, h - 18)
    fill('#758c82', 18, 18, w - 36, h - 36)
    fill(black, 20, 20, w - 40, h - 40)
    for (let i = 0; i < 2; i++) {
      const y = 34 + i * 86
      text(i ? 'LITRI' : 'LEI', 71, y + 29, 80, 40, enamel)
      for (let j = 0; j < 5; j++) {
        const x = 127 + j * 44
        const dial = p.createLinearGradient(x, y, x, y + 61)
        dial.addColorStop(0, '#846e56')
        dial.addColorStop(0.4, '#ffffe8')
        dial.addColorStop(1, '#b4a08c')
        p.fillStyle = dial
        p.fillRect(x, y, 40, 61)
        text('0', x + 20, y + 31, 34, 58, j >= 3 ? ruby : black)
      }
      fill(enamel, 256, y + 59, 5, 7)
      fill('#dfd4b8', 32, y + 71, 320, 2)
    }
    text('LEI / LITRU', 116, 232, 153, 29, paper)
    text('9,00', 274, 232, 120, 51, paper)
    for (const x of [6, w - 6]) for (const y of [6, h - 6]) fill('#5b5248', x - 2, y - 2, 4, 4)
  })
  label(art.door, 'ACCES PERSONAL', paper, navy)
  label(art.noSmoking, 'FUMATUL INTERZIS', enamel, ruby)
  label(art.cashier, 'C A S A', paper, navy)
  label(art.motor, 'OPRIȚI MOTORUL', ruby)
  label(art.price, 'BENZINĂ    9 LEI / L', navy)
  card(art.instructions, paper, (w, h) => {
    p.strokeStyle = ruby
    p.lineWidth = 4
    p.strokeRect(7, 7, w - 14, h - 14)
    text('A V I Z', w / 2, 43, w - 36, 53, ruby)
    fill(ruby, 22, 78, w - 44, 3)
    const lines = ['LA ALIMENTARE', 'PREZENTAȚI', 'BONUL', 'ȘI ACTELE', 'MAȘINII']
    lines.forEach((s, i) => text(s, w / 2, 104 + i * 40, w - 38, i === 2 ? 44 : 31, i === 2 ? ruby : black))
  })
  card(art.coupon, '#c7cead', (w, h) => {
    p.strokeStyle = navy
    p.lineWidth = 3
    p.strokeRect(6, 5, w - 12, h - 10)
    text('P E C O', 81, 34, 129, 42, navy, true)
    text('BON DE BENZINĂ', 182, 78, 214, 24, navy)
    text('SERIA B  740816', 223, 35, 131, 19, ruby)
    fill(navy, 298, 8, 2, h - 16)
    text('10 l', 351, 54, 93, 61, navy)
    for (let j = 0; j < h; j += 10) fill('#fdddb0', 48, j, 4, 4)
  })
  card(art.calendar, enamel, (w) => {
    fill(ruby, 0, 0, w, 41)
    text('DECEMBRIE', w / 2, 21, w - 19, 32, enamel)
    text('1989', w / 2, 61, 133, 33, black)
    for (let day = 1; day <= 31; day++) {
      const n = day + 3
      text('' + day, 21 + (n % 7) * 25, 96 + Math.floor(n / 7) * 27, 23, 21, n % 7 === 6 ? ruby : black)
    }
  })
  card(art.sign, navy, (w, h) => {
    p.strokeStyle = enamel
    p.lineWidth = 6
    p.strokeRect(8, 8, w - 16, h - 16)
    text('P', w / 2, h / 2, w * 0.8, 196, enamel)
  })
  card(art.can, navy, (w) => {
    fill('#ffbe3d', 0, 59, w, 52)
    text('PECO', w / 2, 29, w - 13, 45, paper, true)
    text('M 20', w / 2, 85, w - 23, 39, black)
  })
  card(art.parts, '#dd822a', (w) => {
    text('DACIA', w / 2, 36, w - 19, 51, black)
    text('1 3 0 0', w / 2, 87, w - 25, 35, black)
  })
  label(art.spare, 'PIESE AUTO', ruby)
  label(art.entry, 'INTRARE', enamel, navy)
  label(art.exit, 'IEȘIRE', enamel, navy)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function enamelMaterial() {
  return new T.MeshBasicMaterial({
    vertexColors: true,
    map: typeof document === 'undefined' ? null : atlas(),
    alphaTest: 0.39,
    alphaToCoverage: true,
  })
}

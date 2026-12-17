import { random, type Tile } from '../../../city/atlas.ts'
import { atlasInk } from '../../ink.ts'
import { art, width, height } from './art.ts'

export const cream = '#fff2ce',
  coal = '#202a30',
  paper = '#ecd6a5',
  blue = '#135171',
  sea = '#326659'
export const ruby = '#b62f21',
  sky = '#6eabb6',
  gold = '#ffb444'
export type Press = ReturnType<typeof press>

export function press() {
  const page = document.createElement('canvas')
  page.width = width
  page.height = height
  const p = atlasInk(page),
    rng = random(19890713)
  type Color = string | CanvasGradient
  function rect(color: Color, x: number, y: number, w: number, h: number) {
    p.fillStyle = color
    p.fillRect(x, y, w, h)
  }
  function gradient(y: number, h: number, ...colors: string[]) {
    const fade = p.createLinearGradient(0, y, 0, y + h)
    colors.forEach((c, i) => fade.addColorStop(i / (colors.length - 1), c))
    return fade
  }
  function circle(x: number, y: number, r: number, color: Color) {
    p.beginPath()
    p.arc(x, y, r, 0, Math.PI * 2)
    p.fillStyle = color
    p.fill()
  }
  function poly(color: Color, ...v: number[]) {
    p.beginPath()
    p.moveTo(v[0], v[1])
    for (let i = 2; i < v.length; i += 2) p.lineTo(v[i], v[i + 1])
    p.closePath()
    p.fillStyle = color
    p.fill()
  }
  function line(color: Color, thick: number, ...v: number[]) {
    p.beginPath()
    p.moveTo(v[0], v[1])
    for (let i = 2; i < v.length; i += 2) p.lineTo(v[i], v[i + 1])
    p.strokeStyle = color
    p.lineWidth = thick
    p.stroke()
  }
  function label(msg: string, x: number, y: number, w: number, h: number, color: string, face = '900') {
    p.save()
    p.translate(x, y)
    p.fillStyle = color
    p.font = face + ' ' + h + 'px "Barlow Condensed","Arial Narrow",sans-serif'
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    const size = p.measureText(msg)
    const middle = (size.actualBoundingBoxAscent - size.actualBoundingBoxDescent) * 0.5
    p.fillText(msg, 0, middle, w)
    p.restore()
  }
  function tile(t: Tile, bg: string, draw: (w: number, h: number) => void) {
    const x = (t[0] * width) / 4096 - 1,
      y = (t[1] * height) / 4096 - 1,
      w = (t[2] * width) / 4096 + 2,
      h = (t[3] * height) / 4096 + 2
    p.save()
    p.translate(x, y)
    p.beginPath()
    p.rect(0, 0, w, h)
    p.clip()
    if (bg) rect(bg, 0, 0, w, h)
    draw(w, h)
    p.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < (w * h) / 42; i++)
      rect(i % 4 ? '#36231c17' : '#fff3c938', rng() * w, rng() * h, 1.8 * rng() + 0.4, 1.1 * rng() + 0.3)
    p.restore()
  }
  return { page, p, rng, tile, rect, circle, poly, line, label, gradient }
}

export function enamel(q: Press) {
  const { p, tile, label, rect, line, circle, poly, rng, gradient } = q
  const title: [Tile, string, string, string, string?][] = [
    [art.control, 'AUTOMOBIL CLUBUL ROMÂN', blue, cream, 'A.C.R.'],
    [art.vidraru, 'HIDROCENTRALA VIDRARU', sea, cream, 'ϟ'],
    [art.chalet, 'CABANA  BÎLEA LAC', '#523627', cream, '▲'],
    [art.rescue, 'SALVAMONT', ruby, cream, '✚'],
    [art.cableLow, 'BÎLEA CASCADĂ', ruby, cream, '↗'],
    [art.cableHigh, 'BÎLEA LAC', ruby, cream, '↘'],
    [art.mechanic, 'ATELIER MECANIC', blue, cream, '⚙'],
    [art.village, 'CÎRȚIȘOARA', cream, coal],
    [art.hotel, 'HOTEL  BÎLEA CASCADĂ', '#79412f', cream],
    [art.road, 'TRANSFĂGĂRĂȘAN', blue, cream, '7 C'],
    [art.food, 'BUFET • CABANA BÎLEA', sea, cream],
    [art.tickets, 'TELECABINĂ  •  BILETE', blue, cream],
    [art.villageShop, 'MAGAZIN MIXT', ruby, cream, 'COOP'],
    [art.bakery, 'PÎINE • LAPTE', blue, cream],
    [art.works, 'GOSPODĂRIE COMUNALĂ', sea, cream],
    [art.post, 'POȘTĂ • TELEFON', gold, coal, 'P.T.T.R.'],
  ]
  const plates: [Tile, string, string, string][] = [
    [art.time, 'DESCHIS', blue, cream],
    [art.voltage, 'PERICOL DE MOARTE', gold, coal],
    [art.aid, 'TRUSĂ SALVAMONT', ruby, cream],
    [art.dispatch, 'DISPECERAT', sea, cream],
    [art.kitchen, 'MÎNCĂRURI CALDE', ruby, cream],
    [art.kitchenDoor, 'BUCĂTĂRIE', '#583627', cream],
    [art.water, 'APĂ POTABILĂ', blue, cream],
    [art.hike, 'TRASEE TURISTICE', sea, cream],
    [art.departure, 'PLECĂRI', blue, cream],
    [art.station, 'BILET  •  5 LEI', cream, coal],
    [art.guard, 'PUNCT DE CONTROL', blue, cream],
    [art.noSmoking, 'FUMATUL INTERZIS', cream, ruby],
    [art.repair, 'DEPANARE  A.C.R.', blue, cream],
    [art.farm, 'FÎN • LEMNE', '#643d2a', cream],
    [art.produce, 'COLECTARE LAPTE', cream, sea],
    [art.lodge, 'CAZARE • MASĂ', cream, '#583627'],
    [art.cabin(0), 'BÎLEA  •  1', ruby, cream],
    [art.cabin(1), 'BÎLEA  •  2', ruby, cream],
    [art.speed, 'CIRCULAȚI ÎNCET', ruby, cream],
    [art.operator, 'SALA DE COMANDĂ', sea, cream],
    [art.start, 'START  •  A.C.R.', blue, cream],
    [art.finish, 'SOSIRE  •  A.C.R.', blue, cream],
    [art.roadHigh, 'BÎLEA LAC  →', blue, cream],
    [art.roadLow, 'TELECABINĂ  →', blue, cream],
    [art.loaf, 'PÎINE • 4 LEI', cream, ruby],
    [art.postcard, 'VEDERE CU TIMBRU • 2 LEI', gold, coal],
  ]
  for (const [id, words, bg, fg, mark] of [...title, ...plates])
    tile(id, bg, (w, h) => {
      const pad = w === 256 ? 5 : 7
      p.lineWidth = w === 256 ? 1.8 : 2.55
      p.strokeStyle = fg
      p.strokeRect(pad, pad, w - 2 * pad, h - 2 * pad)
      if (mark) {
        if (mark === '✚') {
          circle(53, 48, 33, cream)
          rect(ruby, 46, 24, 14, 48)
          rect(ruby, 29, 41, 48, 14)
        } else if (mark === '▲') {
          circle(53, 48, 31, '#eef5da')
          poly('#485646', 24, 64, 42, 38, 47, 45, 57, 27, 83, 64)
          poly(cream, 43, 51, 57, 27, 70, 49, 60, 44, 55, 50, 53, 43)
        } else {
          circle(53, 48, 33, fg)
          circle(53, 48, 29, bg)
          label(mark, 53, 48, 56, mark.length > 2 ? 25 : 44, fg)
        }
      }
      const offset = mark ? 81 : 0
      const size = w === 256 ? 36 : words.length > 18 ? 55 : 64
      label(words, (w + offset) * 0.5, h * 0.503, w - offset - 34, size, fg)
      // Burnished enamel, two screw heads and small edge chips.
      rect(gradient(0, h, '#ffffff21', '#ffffff00', '#2715111c'), 0, 0, w, h)
      for (const x of [pad + 4, w - pad - 4]) {
        circle(x, h * 0.5, 2.4, '#312e2999')
        line('#f8ebbb99', 0.95, x - 1, h * 0.5, x + 1, h * 0.5 - 1)
      }
      for (let i = 0; i < 38; i++)
        rect('#40291e45', rng() * w, rng() > 0.5 ? rng() * 4 : h - rng() * 5, 1 + rng() * 4, 0.8 + rng())
    })
}

export function posters(q: Press) {
  const { p, rect, label, poly, circle, line, tile, gradient } = q
  const ridge = (top: number, color: string) => {
    poly(
      color,
      0,
      top + 59,
      37,
      top + 18,
      51,
      top + 30,
      83,
      top - 5,
      106,
      top + 11,
      137,
      top - 28,
      169,
      top + 22,
      194,
      top - 12,
      203,
      top - 9,
      235,
      top + 42,
      256,
      top + 19,
      256,
      392,
      0,
      392
    )
    poly(cream, 108, top + 10, 137, top - 28, 157, top + 3, 141, top - 3, 135, top - 11, 123, top + 8, 124, top)
    poly(cream, 181, top + 5, 194, top - 12, 203, top - 9, 219, top + 20, 202, top + 3, 201, top + 9, 196, top - 1)
  }
  tile(art.rally, cream, () => {
    rect(gradient(0, 384, '#ef6534', gold, cream), 6, 6, 244, 372)
    circle(179, 149, 51, '#ffee99')
    ridge(152, '#767852')
    ridge(194, sea)
    poly(coal, 0, 283, 131, 207, 160, 197, 174, 197, 132, 215, 256, 287, 256, 384, 0, 384)
    poly(cream, 0, 278, 123, 209, 102, 226, 0, 302)
    poly(gold, 191, 280, 201, 279, 256, 319, 256, 337)
    for (const x of [48, 176]) {
      circle(x, 304, 21, coal)
      circle(x, 304, 12, paper)
      circle(x, 304, 6, coal)
    }
    poly(ruby, 19, 270, 53, 250, 86, 216, 167, 213, 187, 249, 221, 259, 215, 305, 170, 306, 33, 299)
    poly(cream, 66, 249, 91, 222, 160, 219, 176, 248)
    poly(blue, 75, 246, 94, 226, 155, 223, 164, 244)
    poly(blue, 35, 264, 75, 255, 177, 254, 214, 264, 205, 272, 52, 272)
    rect(coal, 55, 278, 137, 17)
    for (const x of [63, 78, 163, 178]) circle(x, 286, 6.6, cream)
    rect(cream, 95, 291, 50, 10)
    label('89 • AG • 7', 120, 296, 42, 8, coal)
    label('RALIUL', 128, 42, 217, 58, coal)
    label('FĂGĂRAȘULUI', 128, 90, 225, 38, coal)
    line(cream, 2, 13, 327, 243, 327)
    label('A.C.R.   •   EDIȚIA ’89', 128, 349, 224, 29, cream)
  })
  tile(art.ski, '#8eb7bf', () => {
    rect(gradient(0, 320, '#24577b', '#7fb3b9', '#dce9c7'), 0, 0, 256, 384)
    circle(174, 123, 58, '#fcdf88')
    ridge(171, '#27616c')
    ridge(211, '#123b4a')
    poly(cream, 0, 277, 109, 245, 256, 193, 256, 384, 0, 384)
    poly('#50828d', 0, 363, 142, 278, 169, 286, 256, 242, 256, 384, 0, 384)
    line(coal, 4, 0, 106, 256, 21)
    line(coal, 1.5, 0, 112, 256, 27)
    line(coal, 6, 90, 78, 99, 124)
    poly(ruby, 52, 126, 126, 113, 151, 134, 148, 193, 72, 211, 52, 189)
    poly(coal, 57, 135, 124, 122, 126, 155, 58, 169)
    poly(blue, 130, 124, 145, 138, 143, 161, 130, 153)
    for (let i = 0; i < 3; i++) line(gold, 2, 74 + 16 * i, 131 - 3 * i, 75 + 16 * i, 168 - 3 * i)
    line(cream, 4, 54, 173, 128, 159, 147, 167)
    line(cream, 5, 50, 125, 124, 112, 153, 132)
    label('BÎLEA', 128, 316, 219, 63, coal)
    label('MUNȚII FĂGĂRAȘ', 128, 362, 193, 21, cream)
  })
  tile(art.schedule, cream, (w, h) => {
    rect(blue, 8, 8, w - 16, 65)
    label('TELECABINĂ', w / 2, 31, w - 34, 34, cream)
    label('BÎLEA CASCADĂ  •  BÎLEA LAC', w / 2, 59, w - 33, 16, cream)
    label('CURSE ZILNICE', w / 2, 99, w - 36, 24, blue)
    for (let j = 0; j < 5; j++) line(sea, 1.3, 17, 125 + 29 * j, w - 17, 125 + 29 * j)
    for (const x of [17, w - 17, 168]) line(sea, 1.3, x, 125, x, 241)
    for (const [i, t] of ['O CĂLĂTORIE', 'Urcare', 'Coborîre', 'Salvamont'].entries()) {
      label(t, 91, 140 + i * 29, 137, i ? 19 : 16, coal)
      label(['TARIF', '5 lei', '5 lei', 'serviciu'][i], 203, 140 + i * 29, 59, 18, i ? ruby : coal)
    }
    label('PĂSTRAȚI BILETUL', 128, 266, 206, 23, ruby)
    label('PÎNĂ LA COBORÎRE', 128, 289, 206, 17, coal)
  })
  tile(art.menu, '#2d443a', (w, h) => {
    p.strokeStyle = paper
    p.lineWidth = 2.4
    p.strokeRect(7, 7, w - 14, h - 14)
    label('A Z I', 128, 48, 183, 45, cream, 'italic 700')
    line(paper, 2, 24, 79, 232, 79)
    for (const [j, t] of ['Ciorbă de fasole', 'Ceai de afine'].entries()) {
      label(t, 97, 121 + j * 58, 146, 26, cream, 'italic 700')
      label(j ? '3 lei' : '7 lei', 202, 121 + j * 58, 51, 26, paper, 'italic 700')
      line('#ecd6a543', 1, 27, 150 + j * 58, 228, 150 + j * 58)
    }
    p.beginPath()
    p.arc(164, 275, 16, -Math.PI * 0.67, Math.PI * 0.71)
    p.strokeStyle = paper
    p.lineWidth = 4
    p.stroke()
    line(paper, 3, 95, 256, 104, 298, 151, 298, 161, 256, 95, 256)
    line(paper, 4, 79, 304, 179, 304)
    for (const x of [114, 133, 147]) line('#ffebc596', 3, x, 248, x - 4, 240, x + 2, 230, x - 1, 223)
    label('Poftă bună!', 128, 343, w - 42, 28, cream, 'italic 700')
  })
}

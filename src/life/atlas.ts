import { inPass } from '../carpati.ts'
import { terraceAt } from '../carpati/district.ts'
import { nearestPass, passAt, passLength, terraces } from '../carpati/terrain.ts'
import type { Point } from '../world.ts'
import type { Rect } from '../outer-labels.ts'

/** These are fold-outs on the tourist map, separate from a travel order.
 * Choosing a sheet never changes the booked destination or the GPS. */
export const sheets = [
  {
    title: 'București',
    x: 0,
    z: 0,
    zoom: 1.65,
    path: 'M6 57H67 M10 53V31H23V53 M28 53V24H46V53 M33 24V14H41V24 M37 14V4 M51 53V31H64V53 M15 38H18 M15 45H18 M34 32H40 M34 39H40 M34 46H40 M56 38H59 M56 45H59',
  },
  {
    title: 'Făgăraș',
    x: -1450,
    z: -1530,
    zoom: 1.88,
    path: 'M4 54 28 11 53 54 M38 29 49 15 69 54 M7 54H65 M17 33 25 29 30 34 36 26 M45 21 51 27 55 25 M49 53V42L57 36 65 42V53',
  },
  {
    title: 'Costinești',
    x: 961,
    z: 939,
    zoom: 6.32,
    path: 'M34 10V36L27 43 20 8 34 16 48 8 41 43 34 36 M34 36V49 M9 51 Q14 46 21 51 T34 51 T47 51 T60 51 M9 59 Q14 54 21 59 T34 59 T47 59 T60 59 M52 34H68 M60 26V42 M54 28 66 40 M66 28 54 40',
  },
  {
    title: 'Bârgău',
    x: 868,
    z: -868,
    zoom: 4.6,
    path: 'M4 56 20 30 30 42 M26 56V22L31 14 36 22V56 M36 34H50 M50 56V26L55 17 60 26V56 M29 28H33 M53 32H57 M41 56V46Q43 41 45 46V56 M4 58H67',
  },
]
export const sheetAreas: Rect[] = sheets.map((_, i) => ({ x: 245, y: 930 + 99 * i, w: 191, h: 48 }))
const inset = { x: 1096, y: 218, w: 226, h: 139 }
export const inserts = [...sheetAreas, inset]
export function sheetAt(u: number, v: number) {
  const x = u * 1440,
    y = v * 1440
  const i = inserts.findIndex((q) => Math.abs(x - q.x) <= q.w && Math.abs(y - q.y) <= q.h)
  return i === sheets.length ? 1 : i
}

const profile = Array.from({ length: 244 }, (_, i) => passAt((i * passLength) / 243))
export function drawInserts(c: CanvasRenderingContext2D, p: Point) {
  const cream = '#f7e7c7',
    accent = '#e6b959',
    ink = '#0b262d',
    cyan = '#8fe1cf'
  function title(
    s: string,
    x: number,
    y: number,
    size: number,
    color = cream,
    width = 420,
    align: CanvasTextAlign = 'left'
  ) {
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = 'middle'
    c.font = '800 ' + size + 'px "Barlow Condensed", sans-serif'
    c.fillText(s, x, y, width)
  }
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = '#a5c1b288'
  c.lineWidth = 2
  title('DETALIU', 54, 842, 30, accent)
  title('Z    /    ZOOM', 435, 842, 25, cream, 170, 'right')
  sheetAreas.forEach(({ x, y, w, h }, i) => {
    const sheet = sheets[i]
    c.fillStyle = '#061d2477'
    c.fillRect(x - w, y - h + 2, w * 2, h * 2 - 4)
    c.fillStyle = '#a5c1b288'
    c.fillRect(x - w, y - h + 1, w * 2, 2)
    c.save()
    c.translate(x - w + 13, y - 29)
    c.scale(0.86, 0.86)
    c.strokeStyle = cyan
    c.lineWidth = 3.55
    c.stroke(new Path2D(sheet.path))
    c.restore()
    title(sheet.title.toLocaleUpperCase('ro'), x - w + 100, y, 33, cream, 222)
    title('＋', x + w - 34, y, 34, cyan, 36, 'center')
  })
  c.fillStyle = '#a5c1b288'
  c.fillRect(54, 1276, 382, 2)
  const l = inset.x - inset.w + 4,
    top = inset.y - inset.h
  const width = 2 * inset.w - 8,
    low = top + 211
  const along = (s: number) => l + (width * s) / passLength
  const level = (y: number) => low - y * 0.493
  title('TRANSFĂGĂRĂȘAN', l, top, 36, cream, 282)
  title('10,84 KM', l + width, top, 30, accent, 145, 'right')
  c.fillStyle = '#abc8ba77'
  for (let i = 0; i < 4; i++) c.fillRect(l, low - 44 * i, width, 1.3)
  c.beginPath()
  c.moveTo(l, low)
  for (const point of profile) c.lineTo(along(point.s), level(point.y))
  c.lineTo(l + width, low)
  c.lineTo(l, low)
  const tint = c.createLinearGradient(0, top + 54, 0, low)
  tint.addColorStop(0, '#83ba9bb8')
  tint.addColorStop(1, '#6299923b')
  c.fillStyle = tint
  c.fill()
  c.strokeStyle = cyan
  c.lineWidth = 3.3
  c.stroke()
  for (const [t, name] of [
    [terraces.dam, 'VIDRARU'],
    [terraces.summit, 'BÂLEA'],
    [terraces.falls, 'CASCADĂ'],
  ] as const) {
    const x = along(t.s),
      y = level(t.y)
    c.beginPath()
    c.arc(x, y, 7, 0, Math.PI * 2)
    c.strokeStyle = ink
    c.fillStyle = accent
    c.stroke()
    c.fill()
    title(name, x, y - 28, 26, cream, 115, 'center')
  }
  if (inPass(p)) {
    const terrace = terraceAt(p.x, p.z)
    const here = terrace ? terraces[terrace] : nearestPass(p.x, p.z)
    const x = along(here.s),
      y = level(here.y)
    c.fillStyle = '#ff7257'
    c.fillRect(x - 2, y, 4, low + 13 - y)
    c.beginPath()
    c.arc(x, y, 9, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = ink
    c.stroke()
  }
  for (let i = 0; i <= 10; i++) {
    const x = along(i * 1000)
    c.fillStyle = '#aae2d8'
    c.fillRect(x - 1, low + 3, 2, i % 2 === 0 ? 10 : 5)
    if (i % 2 === 0) title(String(i), x, low + 33, 23, cream, 35, 'center')
  }
  c.restore()
}

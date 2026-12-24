import type { MeshBasicMaterial, MeshLambertMaterial } from 'three'
import { registration } from '../../plates.ts'
import { strokes } from './emblems/letters.ts'

export type Tile = [x: number, y: number, w: number, h: number]
export type Stamp = [tile: Tile, paint: (g: CanvasRenderingContext2D) => void]

/** The city, vehicle close-ups and Garage share the same atlas. Only keep
 * the original tiles we overprint. The scene decides the year, so going
 * back to a running campaign or viewing the Garage restores its plates. */
export function outingTransfers(
  material: MeshLambertMaterial | MeshBasicMaterial,
  g: CanvasRenderingContext2D,
  stamps: Stamp[]
) {
  const map = material.map
  if (!map) return
  let originals: ImageData[] | undefined
  let period = false
  material.onBeforeRender = (_, scene) => {
    const outing = !!scene.userData.vehicles1989
    if (period === outing) return
    period = outing
    originals ??= stamps.map(([tile]) => g.getImageData(...tile))
    for (let i = 0; i < stamps.length; i++) {
      const [[x, y, w, h], paint] = stamps[i]
      if (!outing) {
        g.putImageData(originals[i], x, y)
        continue
      }
      g.save()
      g.translate(x, y)
      g.scale(w / 512, h / 128)
      g.beginPath()
      g.rect(0, 0, 512, 128)
      g.clip()
      paint(g)
      g.restore()
    }
    map.needsUpdate = true
  }
}

/** The number a car carried in 1989. */
export const enamelPlate = (style: number, tile: Tile): Stamp => [
  tile,
  (g) => paintPlate(g, registration(style, false, true)),
]

type Seal = { seal: 'county' | 'inspection' | 'pair' }
type Item = string | Seal
type Issue = {
  items: Item[]
  /** Dark plates carry pale characters. */
  dark?: boolean
  /** Blue band with the tricolour, 1992 to 2007. The stars came with the Union. */
  band?: boolean
  narrow?: number
  tint?: string
}
/** Who issued a number, read from the number itself:
 *   1-B-54577   Romania 1966 to 1992: class, county, serial
 *   B 130 APA   Romania since 1992
 *   MAI 0719    Ministry of the Interior
 *   HH-KE 602 (D), S 80.743 (A), KRB 1255 (PL), я 2107 ОД (SU), IBM 6-01 (DDR), AHC 04-38 (CS), ZD-49-79 (H) */
export function issue(number: string): Issue & { country: string } {
  const at = (re: RegExp) => number.match(re)?.slice(1)
  let m = at(/^(\d{1,2})-([A-Z]{1,2})-(\d+)$/)
  if (m) return { country: 'RO', items: [m[0], '-', m[1], { seal: 'county' }, m[2]], tint: '#f1ebd8' }
  m = at(/^(MAI) (\d+)$/)
  if (m) return { country: 'RO', items: [m[0], { seal: 'county' }, m[1]] }
  m = at(/^([A-Z]{1,2}) (\d{2,3}) ([A-Z]{3})$/)
  if (m) return { country: 'RO', band: true, items: [m[0], { seal: 'inspection' }, m[1], ' ', m[2]] }
  m = at(/^([A-Z]{1,3})-([A-Z]{1,2} \d+)$/)
  if (m) return { country: 'D', items: [m[0], { seal: 'pair' }, m[1]] }
  if (at(/^([A-Z]{1,2}) \d+\.\d{3}$/)) return { country: 'A', dark: true, items: [number] }
  if (at(/^([A-Z]{3}) \d{4}$/)) return { country: 'PL', dark: true, items: [number] }
  if (at(/^([а-я]) \d{4} [А-Я]{2}$/)) return { country: 'SU', items: [number] }
  if (at(/^([A-Z]{3}) \d-\d\d$/)) return { country: 'DDR', items: [number], narrow: 0.74 }
  if (at(/^([A-Z]{3}) \d\d-\d\d$/)) return { country: 'CS', items: [number], narrow: 0.78 }
  return { country: 'H', items: [number], narrow: 0.8 }
}

// Millimetres. The tile covers a plate of 520 by 112.
const W = 520,
  H = 112,
  cap = 76,
  pen = 10.6
const widthOf = (item: Item, wide: number) =>
  typeof item !== 'string'
    ? 30
    : item === ' '
      ? 16
      : strokes(item, { h: cap, weight: pen, wide, gap: 0.11, n: 6 }).width

/** One pressed aluminium plate on a tile of 512 by 128: raised characters and
 * rim, screws that rust, and the dirt its road throws up. */
export function paintPlate(g: CanvasRenderingContext2D, number: string, clean = false) {
  const { items, dark, band, narrow = 0.84, tint = '#f0efe8' } = issue(number)
  let seed = 7
  for (const c of number) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  g.save()
  g.scale(512 / W, 128 / H)
  const face = g.createLinearGradient(0, 0, 0, H)
  for (const [t, c] of dark
    ? ([
        [0, '#2c2e31'],
        [0.5, '#16181a'],
        [1, '#1d1c1a'],
      ] as const)
    : ([
        [0, '#fffdf3'],
        [0.45, tint],
        [1, '#d9d2bf'],
      ] as const))
    face.addColorStop(t, c)
  g.fillStyle = face
  g.fillRect(0, 0, W, H)

  const ink = dark ? '#eceae0' : '#15171a'
  /** Pressed metal catches light on its upper left flank and falls into shade opposite. */
  const raise = (draw: () => void, width: number) => {
    for (const [dx, dy, w, color] of [
      [1.7, 2.1, width + 1.6, 'rgba(22,20,15,.5)'],
      [-1.3, -1.6, width + 1, dark ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.95)'],
      [0, 0, width, ink],
      [-0.9, -1.2, width * 0.42, dark ? 'rgba(255,255,255,.6)' : 'rgba(148,158,170,.34)'],
    ] as const) {
      g.save()
      g.translate(dx, dy)
      g.lineWidth = w
      g.strokeStyle = color
      draw()
      g.restore()
    }
  }
  const box = (d: number, r: number) => {
    g.beginPath()
    g.moveTo(d + r, d)
    g.arcTo(W - d, d, W - d, H - d, r)
    g.arcTo(W - d, H - d, d, H - d, r)
    g.arcTo(d, H - d, d, d, r)
    g.arcTo(d, d, W - d, d, r)
    g.closePath()
    g.stroke()
  }
  if (band) {
    g.fillStyle = '#17389a'
    g.fillRect(5, 5, 42, H - 10)
    ;['#1b2f86', '#f2c62f', '#c32127'].forEach((c, i) => {
      g.fillStyle = c
      g.fillRect(12 + i * 9.4, 18, 9.4, 21)
    })
    g.strokeStyle = 'rgba(255,255,255,.75)'
    g.lineWidth = 1
    g.strokeRect(12, 18, 28.2, 21)
  }
  raise(() => box(5, 9), 3.4)

  g.lineJoin = 'round'
  g.lineCap = 'butt'
  const line = (text: string, x: number, y: number, h: number, weight: number, wide: number) => {
    const { lines } = strokes(text, { h, weight, wide, gap: 0.11, n: 6 })
    g.beginPath()
    for (const loop of lines) loop.forEach(([u, v], i) => (i ? g.lineTo(x + u, y - v) : g.moveTo(x + u, y - v)))
    g.stroke()
  }
  if (band) {
    g.strokeStyle = '#f6f6f2'
    g.lineWidth = 3.6
    line('RO', 26, 82, 24, 3.6, 0.8)
  }
  const left = band ? 62 : 34,
    room = W - 34 - left,
    gap = 11
  const spans = (wide: number) => items.map((item) => widthOf(item, wide))
  const total = (wide: number) => spans(wide).reduce((a, b) => a + b, 0) + gap * (items.length - 1)
  let wide = narrow
  while (total(wide) > room && wide > 0.4) wide -= 0.02
  let x = left + (room - total(wide)) / 2
  items.forEach((item, i) => {
    const w = spans(wide)[i],
      mid = x + w / 2
    if (typeof item === 'string') {
      if (item !== ' ') raise(() => line(item, mid, H / 2, cap, pen, wide), pen)
    } else stick(g, item.seal, mid)
    x += w + gap
  })

  // Slotted screws at both ends, and what the winter does to them.
  for (const [sx, sy] of band
    ? [
        [56, 15],
        [56, H - 15],
        [W - 14, 15],
        [W - 14, H - 15],
      ]
    : [
        [19, H / 2],
        [W - 19, H / 2],
      ]) {
    if (!clean) {
      const run = g.createLinearGradient(0, sy, 0, H)
      run.addColorStop(0, 'rgba(112,58,22,.62)')
      run.addColorStop(1, 'rgba(112,58,22,0)')
      g.fillStyle = run
      g.fillRect(sx - 3 - rand() * 2, sy, 5 + rand() * 4, H - sy)
    }
    const r = band ? 4.6 : 6.4
    for (const [d, c] of [
      [1.4, 'rgba(20,16,10,.55)'],
      [0, clean ? '#a9adaf' : '#857a68'],
    ] as const) {
      g.fillStyle = c
      g.beginPath()
      g.arc(sx + d * 0.7, sy + d, r, 0, Math.PI * 2)
      g.fill()
    }
    const a = rand() * 3
    g.strokeStyle = 'rgba(20,16,10,.8)'
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(sx - Math.cos(a) * r * 0.8, sy - Math.sin(a) * r * 0.8)
    g.lineTo(sx + Math.cos(a) * r * 0.8, sy + Math.sin(a) * r * 0.8)
    g.stroke()
  }
  if (!clean) {
    const spray = g.createLinearGradient(0, H, 0, H * 0.3)
    spray.addColorStop(0, dark ? 'rgba(150,132,104,.5)' : 'rgba(96,76,50,.5)')
    spray.addColorStop(1, 'rgba(96,76,50,0)')
    g.fillStyle = spray
    g.fillRect(0, 0, W, H)
    for (let i = 0; i < 150; i++) {
      g.fillStyle = i % 3 ? 'rgba(78,60,38,.34)' : 'rgba(40,30,20,.42)'
      const s = 0.8 + rand() ** 3 * 4
      g.fillRect(rand() * W, H - rand() ** 1.8 * H, s, s * (0.6 + rand() * 0.6))
    }
  }
  g.restore()
}

/** The county's stamp, the yellow inspection disc, or the two German seals around their dash. */
function stick(g: CanvasRenderingContext2D, seal: Seal['seal'], x: number) {
  const disc = (y: number, r: number, fill: string, rim: string) => {
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fillStyle = fill
    g.fill()
    g.strokeStyle = rim
    g.lineWidth = 1.6
    g.stroke()
    g.beginPath()
    g.arc(x, y, r * 0.45, 0, Math.PI * 2)
    g.fillStyle = rim
    g.fill()
  }
  if (seal === 'county') disc(H / 2, 9, '#c9c4b4', '#5b5a52')
  else if (seal === 'inspection') disc(H / 2, 13, '#e8c840', '#6d6a4a')
  else {
    g.fillStyle = '#15171a'
    g.fillRect(x - 12, H / 2 - 5, 24, 10)
    disc(27, 12, '#e2b33a', '#4d4a38')
    disc(H - 27, 12, '#d5d6d2', '#4c5d86')
  }
}

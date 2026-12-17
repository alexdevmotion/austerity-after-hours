import { atlasInk } from '../ink.ts'
import * as T from 'three'
import { Batch, type Vec } from '../../city/batch.ts'
import { random, type Tile } from '../../city/atlas.ts'

const carpets = {
  scoarta: [8, 8, 4080, 1988],
  traversa: [8, 2014, 4080, 1010],
  stergar: [8, 3040, 2732, 1040],
  broderie: [2756, 3040, 1324, 1040],
} as const
const wine = '#972938',
  saffron = '#f7b655',
  flax = '#f8e6bf',
  indigo = '#1f3145',
  ink = '#291820',
  jade = '#489582'
let woven: T.MeshLambertMaterial | undefined
const petals = [
  '    111    ',
  '    121    ',
  ' 11 121 11 ',
  ' 121111121 ',
  '   12321   ',
  '11112321111',
  '22233333222',
  '11112321111',
  '   12321   ',
  ' 121111121 ',
  ' 11 121 11 ',
  '    121    ',
  '    111    ',
]

/** A small counted-stitch loom shared by the kitchen, the prispă and the
 * apartment. Use the same yarns on the front and at the folded edges. */
function loom() {
  if (woven) return woven
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1536
  const c = atlasInk(canvas),
    rng = random(8904)
  const rect = (x: number, y: number, w: number, h: number, shade: string) => {
    c.fillStyle = shade
    c.fillRect(x, y, w, h)
  }
  function flower(x: number, y: number, r: number, palette: string[]) {
    for (let i = 0; i < petals.length; i++) {
      const row = petals[i]
      for (let j = 0; j < row.length; j++) {
        const d = Number(row[j])
        if (d > 0) rect(x + (j - 5.5) * r, y + (i - 6.5) * r, r + 0.4, r + 0.3, palette[d - 1])
      }
    }
  }
  function medallion(x: number, y: number, scale: number, r: number, color: string) {
    for (let i = -r + 1; i < r; i++) {
      const n = r - Math.abs(i)
      rect(x - scale * (n - 0.5), y + scale * (i - 0.5), scale * (n * 2 - 1) + 0.26, scale + 0.45, color)
    }
  }
  function trimming(x: number, y: number, w: number, palette: string[]) {
    rect(x, y - 2, w, 38, palette[0])
    rect(x, y + 3, w, 2, palette[2])
    rect(x, y + 28, w, 2, palette[2])
    const n = Math.floor(w / 31)
    for (let i = 0; i < n; i++) {
      const u = x + (w * (i + 0.5)) / n
      medallion(u, y + 16, 3, 4, palette[1])
      medallion(u, y + 16, 2.4, 2, palette[2])
    }
  }
  function rug(cy: number, size: number, base: string, inset: string, inner: string) {
    rect(0, cy - size, 1536, 2 * size, base)
    for (const s of [-1, 1]) {
      const x = 768 + s * (768 - size * 0.087)
      const y = cy + s * (size - size * 0.137)
      rect(0, cy + s * (size - 12), 1536, 3, flax)
      trimming(16, y - 16, 1504, [ink, saffron, wine])
      c.save()
      c.translate(x, cy)
      c.rotate(Math.PI * 0.5)
      trimming(-size * 0.824, -16, size * 1.648, [wine, flax, indigo])
      c.restore()
    }
    const rayon = size - 2 * size * 0.137
    rect(54, cy - rayon, 1428, rayon * 2, inset)
    const n = size > 200 ? 3 : 6
    for (let i = 0; i < n; i++) {
      const x = 54 + ((i + 0.5) * 1428) / n
      const step = rayon / (n === 3 ? 19.9 : 19.2)
      medallion(x, cy, step, 18, inner)
      medallion(x, cy, step, 17, base)
      medallion(x, cy, step, 15, flax)
      medallion(x, cy, step, 14, indigo)
      medallion(x, cy, step, 12, i % 2 ? wine : jade)
      medallion(x, cy, step, 10, ink)
      flower(x, cy, step * 0.938, [flax, saffron, wine])
      for (const s of [-1, 1])
        for (const u of [-1, 1]) {
          const xx = x + u * step * 10.86,
            yy = cy + s * step * 11.75
          flower(xx, yy, step * 0.552, [i % 2 ? jade : wine, flax, saffron])
        }
    }
  }
  rug(376, 376, wine, ink, saffron)
  rug(946, 193, indigo, wine, jade)
  rect(0, 1139, 1536, 397, flax)
  for (const s of [-1, 1]) {
    c.save()
    c.translate(514 + s * 346, 1332)
    c.rotate(Math.PI / 2)
    for (const x of [-96, -81, 54, 68, 95])
      rect(-185, x, 370, x === -81 || x === 68 ? 8 : 3, x === 68 || x === -96 ? ink : wine)
    trimming(-180, -62, 360, [wine, flax, ink])
    for (let i = 0; i < 7; i++) flower(-154 + 51 * i, 14, 4.27, [wine, ink, saffron])
    c.restore()
  }
  for (const y of [1159, 1507]) for (let i = 0; i < 10; i++) medallion(244 + i * 60, y, 3, 4, wine)
  flower(516, 1334, 13, [wine, ink, saffron])
  for (const s of [-1, 1]) flower(516 + s * 151, 1334, 8.75, [wine, ink, saffron])
  rect(1031, 1139, 505, 397, wine)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) {
      const x = 1086 + i * 98,
        y = 1194 + j * 94
      medallion(x, y, 4.53, 11, flax)
      medallion(x, y, 4.53, 10, (i + j) % 2 ? indigo : wine)
      flower(x, y, 4.18, [flax, saffron, jade])
    }
  for (let i = 0; i < 1536; i += 2) {
    rect(0, i, 1536, 1, i % 4 ? '#12081628' : '#ffffff21')
    rect(i, 0, 0.4 + rng(), 1536, i % 4 ? '#ffffff1d' : '#140f1923')
  }
  for (let i = 0; i < 24000; i++)
    rect(rng() * 1536, rng() * 1536, 1 + rng() * 6, 0.91, i % 2 ? '#ffffff23' : '#15081b2a')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  woven = new T.MeshLambertMaterial({ map, side: T.DoubleSide })
  return woven
}
type Pattern = keyof typeof carpets
export class Cloth extends Batch {
  private pattern(name: Pattern) {
    return [...carpets[name]] as Tile
  }
  cover(name: Pattern, x: number, y: number, z: number, w: number, d: number) {
    const l = x - w * 0.5,
      r = x + w * 0.5,
      b = z - d * 0.5,
      f = z + d * 0.5
    this.quad([l, y, f], [r, y, f], [r, y, b], [l, y, b], 0xffffff, this.pattern(name))
  }
  hang(name: Pattern, x: number, y: number, z: number, w: number, h: number) {
    this.panel(x, y, z, w, h, this.pattern(name))
  }
  drape(x: number, y: number, z: number, width: number, depth: number, drop: number) {
    this.cover('stergar', x, y, z, width, depth)
    const edge = (u: number, v: number, t: number): Vec => [
      x + u * width * 0.5 + u * 0.026 + u * v * 0.01,
      y - t,
      z + v * depth * 0.5,
    ]
    for (const s of [-1, 1]) {
      const tile = this.pattern('stergar')
      tile[2] *= 0.284
      this.quad(edge(s, -1, drop), edge(s, -1, 0), edge(s, 1, 0), edge(s, 1, drop), 0xffffff, tile)
    }
  }
  furnish(root: T.Object3D) {
    if (this.count) this.emit(root, loom(), 'Țesături')
  }
}

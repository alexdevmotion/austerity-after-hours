import * as T from 'three'
import { Forms, type P } from '../forms.ts'
import { regalia } from './vlad-cloth.ts'

const { sin, cos, PI, abs, max } = Math
const { smoothstep: smooth, lerp } = T.MathUtils
/** Polish below one, metal above. */
export const shine = { velvet: 0.02, hide: 0.45, pearl: 0.86, gem: 0.96, gold: 1.5 } as const
export const tone = { gold: 0xd09a3c, dark: 0x8a6022, pearl: 0xe9dfcd, ruby: 0x7a0a12, velvet: 0x5e0a12 } as const

const bead = new T.IcosahedronGeometry(1, 0)
/** A round bead for twenty triangles. */
export function pearl(
  f: Forms,
  x: number,
  y: number,
  z: number,
  r: number,
  colour: number = tone.pearl,
  polish: number = shine.pearl
) {
  beads.get(f)?.push([x, y, z, r, colour, polish]) ?? beads.set(f, [[x, y, z, r, colour, polish]])
}
const beads = new WeakMap<Forms, number[][]>()
/** The finished surface, with its beads. */
export function cast(f: Forms) {
  const g = f.geometry(),
    list = beads.get(f)
  if (!list) return g
  const from = bead.getAttribute('position')
  const count = g.getAttribute('position').count,
    n = from.count
  const grow = (name: string, size: number, fill: (b: number[], i: number, out: number[]) => void) => {
    const old = g.getAttribute(name).array,
      out: number[] = []
    for (const b of list) for (let i = 0; i < n; i++) fill(b, i, out)
    const all = new Float32Array(old.length + out.length)
    all.set(old)
    all.set(out, old.length)
    g.setAttribute(name, new T.BufferAttribute(all, size))
  }
  const colour = new T.Color()
  grow('position', 3, (b, i, out) =>
    out.push(b[0] + from.getX(i) * b[3], b[1] + from.getY(i) * b[3], b[2] + from.getZ(i) * b[3])
  )
  grow('normal', 3, (_, i, out) => out.push(from.getX(i), from.getY(i), from.getZ(i)))
  grow('color', 3, (b, _, out) => {
    colour.setHex(b[4])
    out.push(colour.r, colour.g, colour.b)
  })
  grow('finish', 1, (b, _, out) => out.push(b[5]))
  const index = Array.from(g.index!.array)
  list.forEach((_, b) => {
    for (let i = 0; i < n; i++) index.push(count + b * n + i)
  })
  g.setIndex(index)
  return g
}

/** The red velvet cap of the Ambras portrait: four rows of pearls, a gold star
 * with a ruby, five more pearls and a heron's plume. In the head's frame. */
export function pearlCap(weave: T.Texture) {
  const f = new Forms()
  const deep = 1.19
  const at = (a: number, r: number, y: number): P => [r * sin(a), y - 0.009 * cos(a), r * deep * cos(a) - 0.003]
  // The crown, gathered into the band and slouching back a little.
  const full = (t: number) =>
    max(
      0.0015,
      0.0905 + 0.021 * sin(PI * Math.min(1, 0.3 + 0.7 * t)) * (1 - t) - 0.09 * smooth(t, 0.42, 1.02) ** 1.8
    )
  const high = (t: number) => 0.112 + 0.098 * sin((t * PI) / 2)
  f.patch(
    tone.velvet,
    48,
    9,
    (i, j) => {
      const a = (i / 48) * PI * 2,
        t = j / 9
      const [x, y, z] = at(a, full(t) * (1 + 0.035 * cos(a * 14 + 2 * t) * (1 - t) ** 0.7), high(t))
      return [x, y, z - 0.012 * t * t]
    },
    shine.velvet,
    (i, j) => 0.72 + 0.4 * (0.5 + 0.5 * cos((i / 48) * PI * 28 + (2 * j) / 9)) * (1 - j / 12)
  )
  // The band under the pearls.
  f.patch(
    0x3a070c,
    48,
    2,
    (i, j) => at((i / 48) * PI * 2, 0.0895 + 0.0012 * sin((j * PI) / 2), 0.079 + 0.0185 * j),
    shine.velvet
  )
  const rows = 4,
    around = 58
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < around; i++) {
      const a = ((i + (j & 1) * 0.5) / around) * PI * 2
      // Nothing where the star sits.
      if (abs(Math.atan2(sin(a), cos(a))) < (j === 1 || j === 2 ? 0.3 : 0.22)) continue
      const [x, y, z] = at(a, 0.0925, 0.0835 + j * 0.0097)
      pearl(f, x, y, z, 0.00495)
    }
  // Eight rays, a ruby the size of a hazelnut, and the brooch above it.
  const y = 0.093,
    z = 0.0925 * deep - 0.0015
  /** Just clear of the cap over the brow. */
  const lean = (h: number) => {
    const t = h > 0.112 ? (Math.asin(Math.min(1, (h - 0.112) / 0.098)) * 2) / PI : 0
    return max(z + 0.005, full(t) * deep * 1.036 - 0.003 - 0.012 * t * t + 0.0015)
  }
  const star: P[] = []
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2,
      r = i & 1 ? 0.0125 : i % 4 ? 0.027 : 0.035
    star.push([r * sin(a), y + r * cos(a), lean(y + r * cos(a))])
  }
  for (let i = 0; i < 16; i++) f.panel(tone.gold, [[0, y, z + 0.0145], star[i], star[(i + 1) % 16]], shine.gold)
  f.ball(tone.dark, 0, y, z + 0.0125, 0.0098, 0.0098, 0.005, 14, shine.gold)
  f.ball(tone.ruby, 0, y, z + 0.0155, 0.0084, 0.0084, 0.0062, 12, shine.gem)
  for (let i = 0; i < 5; i++) {
    const a = (i / 4 - 0.5) * 2.1
    const h = y + 0.047 + 0.0135 * cos(a)
    pearl(f, 0.0175 * sin(a), h, lean(h) + 0.0025, 0.0058)
  }
  f.ball(tone.gold, 0, y + 0.047, lean(y + 0.047) + 0.001, 0.0092, 0.0105, 0.005, 12, shine.gold)
  f.ball(tone.ruby, 0, y + 0.047, lean(y + 0.047) + 0.0045, 0.0046, 0.0055, 0.0038, 10, shine.gem)
  // The plume: long grey barbs, straight at the socket and falling back.
  for (let i = 0; i < 34; i++) {
    const q = Math.sin(i * 12.9898) * 43758.5453,
      k = q - Math.floor(q)
    const fan = (i / 33 - 0.5) * 2,
      tall = lerp(0.16, 0.225, k) * (1 - 0.28 * abs(fan))
    const path = (s: number): P => [
      0.005 * fan + 0.045 * fan * s ** 1.6,
      y + 0.055 + tall * s - 0.05 * s ** 3,
      lean(y + 0.062) - 0.001 + 0.012 * s - (0.03 + 0.085 * k) * s ** 2.4,
    ]
    f.patch(
      i % 5 ? 0xb9b4aa : 0x6b665f,
      1,
      7,
      (side, j) => {
        const s = j / 7,
          p = path(s)
        const w = 0.0027 * sin(PI * Math.min(1, 0.22 + 0.76 * s))
        return [p[0] + (side * 2 - 1) * w, p[1], p[2] + 0.4 * w * (side * 2 - 1) * fan]
      },
      0.1,
      (_, j) => 0.7 + 0.05 * j
    )
  }
  const mesh = new T.Mesh(cast(f), regalia(weave))
  mesh.name = 'Tichia cu perle'
  return mesh
}

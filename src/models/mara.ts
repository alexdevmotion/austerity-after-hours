import * as T from 'three'
import { Locks, scalp } from './locks.ts'

const { degToRad: rad, smoothstep: smooth, lerp } = T.MathUtils

/** The edge of the baked hair on one side of Mara's head, measured on the
 * model: degrees round from her face, degrees above the middle of the skull,
 * and metres from it. The line climbs over the ear and drops to the nape. */
const hairline = [
  [0, 25, 0.1046],
  [10, 24, 0.1037],
  [20, 20, 0.1018],
  [30, 14, 0.0966],
  [40, 5, 0.091],
  [46, -4, 0.0862],
  [54, -19, 0.0866],
  [64, -25, 0.0846],
  [73, -23, 0.0822],
  [79, -8, 0.0768],
  [94, -7, 0.0765],
  [101, -32, 0.0834],
  [112, -40, 0.0852],
  [168, -44, 0.0893],
]
const aim = (round: number, above: number, out = new T.Vector3()) =>
  out.set(
    Math.sin(rad(round)) * Math.cos(rad(above)),
    Math.sin(rad(above)),
    Math.cos(rad(round)) * Math.cos(rad(above))
  )
const edge = (round: number) => {
  const i = Math.max(
    1,
    hairline.findIndex(([a]) => a >= round)
  )
  const [a, b] = [hairline[i - 1], hairline[i]]
  const t = (round - a[0]) / (b[0] - a[0])
  return { above: lerp(a[1], b[1], t), r: lerp(a[2], b[2], t) }
}

/** Combed locks over Mara's tied-back hair. They start as fine points on the
 * skin, so the hard edge of the baked cap reads as a hairline, and a few
 * strands have worked loose since the bottling shift. */
export function tiedHair(body: T.SkinnedMesh, weave: T.Texture) {
  const centre = new T.Vector3(0, 0.056, -0.002)
  const radius = scalp(body, centre, -0.097)
  const locks = new Locks(centre)
  let seed = 2436
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tie = aim(180, 17)
  const tint = new T.Color()
  const chestnut = new T.Color(0x63301f),
    copper = new T.Color(0x8b4a2e)
  const pointed = (s: number) => Math.min(1, 0.07 + s / 0.42) ** 0.85 * Math.sqrt(Math.max(0.004, 1 - s ** 3))
  const comb = (round: number, side: number, back: number, half: number, lift: number) => {
    const { above, r } = edge(round)
    const from = aim(side * round, above + 2.5 - 6.5 * rand())
    const angle = from.angleTo(tie)
    const start = back ? (rad(back) * (0.7 + 0.6 * rand())) / angle : 0
    // The baked ponytail takes over around the tie.
    const end = Math.min(1 - rad(27) / angle, start + (0.42 + 0.4 * rand()) * (1 - start))
    if (end - start < 0.12) return
    const drift = 0.045 * (rand() - 0.5)
    const along = 8
    let ground = r
    const path = Array.from({ length: along + 1 }, (_, j) => {
      const s = j / along,
        t = lerp(start, end, s)
      const p = from
        .clone()
        .multiplyScalar(Math.sin((1 - t) * angle) / Math.sin(angle))
        .addScaledVector(tie, Math.sin(t * angle) / Math.sin(angle))
      p.y += drift * Math.sin(Math.PI * s)
      p.normalize()
      ground = radius(p) || ground
      const height = lift * Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.88)) - 0.0024 * smooth(s, 0.7, 1)
      return p.multiplyScalar(lerp(r, ground, back ? 1 : smooth(s, 0, 0.3)) + height)
    })
    tint.copy(chestnut).lerp(copper, 0.3 + 0.45 * rand())
    const root = back ? 0.7 : 1
    locks.add({ path, half, taper: pointed, tint, shade: 0.9 + 0.2 * rand(), root, phase: rand() * 1.6 })
  }
  for (const side of [-1, 1]) {
    // Deeper rows first, then the fringe that covers the edge.
    for (let i = 0; i < 40; i++) comb(1 + 76 * rand(), side, 9 + 40 * rand(), 0.0032 + 0.0016 * rand(), 0.0012)
    for (let i = 0; i < 46; i++) comb(76 * ((i + 1.6 * rand()) / 47), side, 0, 0.0019 + 0.0015 * rand(), 0.0011)
    for (let i = 0; i < 9; i++) comb(78 + (17 * (i + rand())) / 9, side, 0, 0.0022 + 0.0012 * rand(), 0.0012)
    for (let i = 0; i < 20; i++) comb(100 + (52 * (i + rand())) / 20, side, 0, 0.0024 + 0.0014 * rand(), 0.0011)
    // Flyaways catch the light above the crown.
    for (let i = 0; i < 7; i++) comb(4 + 60 * rand(), side, 5 + 50 * rand(), 0.0005, 0.0024 + 0.002 * rand())
    // Loose strands curl in front of the ear, clear of the cheek.
    for (let i = 0; i < 3; i++) {
      const round = 55 + 5 * i + 3 * rand(),
        length = (side > 0 ? 30 : 23) - 5 * i + 5 * rand(),
        curl = (side > 0 ? 5.5 : 4) * (0.7 + 0.5 * rand())
      const { above } = edge(round)
      const path = Array.from({ length: 11 }, (_, j) => {
        const s = j / 10,
          down = above + 15 - (length + 15) * s
        // The jaw falls away from the skull's centre as the strand drops.
        const skin = 0.0815 + 0.0000085 * Math.max(0, 4 - down) ** 2.05 + 0.0026 * smooth(s, 0, 0.3)
        const sweep = curl * Math.sin(Math.PI * 1.25 * s) - 7 * s ** 3
        return aim(side * (round - sweep), down).multiplyScalar(skin + 0.004 * s * s)
      })
      tint.copy(chestnut).lerp(copper, 0.4 + 0.4 * rand())
      locks.add({
        path,
        half: 0.0016 + 0.0008 * rand(),
        taper: pointed,
        tint,
        shade: 1,
        root: 0.9,
        phase: rand() * 1.6,
      })
    }
  }
  // Across the street the baked cap is enough.
  return new T.LOD().addLevel(locks.build('Mara · hair', weave).mesh, 0).addLevel(new T.Object3D(), 21, 0.14)
}

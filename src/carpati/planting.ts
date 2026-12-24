import type { Plant, Species } from '../render/flora/index.ts'
import type { Box } from '../world.ts'
import { arch, nearestPass, passAt, passDepth, passLength, terraces, trailStop, tunnel } from './terrain.ts'
import { bedrock, hash, noise, padDistance, viaducts } from './terrain/field.ts'
import { smooth } from './terrain/shore.ts'

/** Where everything on the slopes of the Transfăgărășan stands. The same rules
 * place what is drawn and what a car can hit, so neither knows of the other. */

export const stops = Object.values(terraces).map((t) => ({ ...t, cos: Math.cos(t.yaw), sin: Math.sin(t.yaw) }))
export function free(x: number, z: number, r: number) {
  if (passDepth(x, z) > -r - 2) return false
  if (x > -1467 && x < -1413 && z > -1003 && z < -953) return false
  if (Math.abs(x + 1064) < 29 && Math.abs(z + 2149) < 70) return false
  if (x > -1154 && x < -1067 && z < -2208 && z > -2238) return false
  if (x > -1154 && x < -1064 && Math.abs((x + 1064) * 0.85 - z - 2157) < 14) return false
  if (x > -1160 && x < -1028 && z > -2270 && z < -2170 && x + 1064 > -48 + 0.61 * (z + 2194)) return false
  if (Math.abs(x - trailStop.x) < 19 && z < -1765 && z > -1828) return false
  const t = (-(x + 1240) * 420 + (z + 2214) * 322) / (420 ** 2 + 322 ** 2)
  if (t > -0.04 && t < 1.04 && Math.abs((x + 1240) * 322 + (z + 2214) * 420) < (r + 7) * 529.22) return false
  for (const p of stops)
    if (Math.abs(x - p.x) < 166 && Math.abs(z - p.z) < 166 && padDistance(x, z, p) < r + 3.4) return false
  return true
}

/** Beech and maple climb to about 120 metres, spruce and fir go on alone. */
function species(y: number, pick: number): Species {
  const high = smooth(48, 128, y + 26 * (pick - 0.5))
  const broad: Species[] = ['beech', 'beech', 'beech', 'maple', 'birch', 'beech', 'oak', 'maple', 'birch']
  if (pick * 1.02 < 0.74 * (1 - high)) return broad[Math.floor(pick * 977) % broad.length]
  return (pick * 613) % 1 < 0.3 ? 'fir' : 'spruce'
}
const unit = (a: number, b: number) => 0.5 + 0.5 * hash(a, b)

const tree = (kind: Species, x: number, y: number, z: number, height: number, i: number, j: number): Plant => {
  // The season has only begun to turn, birch and maple first.
  const early = kind === 'maple' || kind === 'birch' || kind === 'dogwood' ? 0.2 : 0
  const turn = Math.max(0, 0.13 + early + 0.42 * noise(x * 0.021, z * 0.021) + 0.24 * hash(i + 9, j - 41))
  return { species: kind, x, y, z, height, yaw: Math.PI * hash(j, i * 3), turn: Math.min(0.85, turn) }
}

/** The forest and the scree are sown on one grid, with one thing in each spot. */
export const rows = 229
const pitch = 8.15,
  origin = 614
const spot = (i: number, j: number) => ({
  x: -origin - (i + hash(i, j) * 0.464) * pitch,
  z: -origin - (j + hash(j, i + 77) * 0.457) * pitch,
})
/** A tree, a rock as ten numbers (position, scale, yaw, tint and the x and z of
 * the ground's normal) or nothing. */
export function grove(i: number, j: number): Plant | number[] | undefined {
  const { x, z } = spot(i, j)
  const grow = hash(i + 44, j + 123),
    place = hash(j, i * 31 + 301)
  const density = noise(x * 0.014, z * 0.014) * 0.77 + noise(x * 0.043, z * 0.053) * 0.33
  if (!free(x, z, 2.7)) return
  const p = nearestPass(x, z)
  const d = p.distance
  if (d < 12.5 || (p.s > tunnel.start - 8 && p.s < tunnel.end + 8 && d < 26)) return
  const y = bedrock(x, z, p)
  const incline = (y > 25 || d > 17) && (grow > -0.32 || y > 95)
  const dx = incline ? (bedrock(x + 3.1, z, p) - y) / 3.1 : 0,
    dz = incline ? (bedrock(x, z + 3.1, p) - y) / 3.1 : 0
  const steep = smooth(0.62, 1.35, Math.abs(dx) + Math.abs(dz))
  const f = (1 - smooth(108, 196, y + 22 * grow + 9 * density)) * (1 - steep)
  if (f > 0.008 && grow < 0.34 + 1.32 * density + 0.63 * f - 1.11 * (1 - f) && y > 1 && d > 13) {
    const height = (12.9 + 6.9 * place + 2.6 * hash(i + 55, j + 1)) * (0.42 + 0.58 * f)
    if (d > height * 0.25 + 9.6) {
      return tree(species(y, unit(i + 753, j - 78)), x, y - 0.12, z, height, i, j)
    }
  }
  if (y > 4 && grow > 0.76 - 0.17 * smooth(110, 262, y) + density * 0.49 - 0.13 * steep) {
    // Large blocks roll to the foot of a cliff. Only small stones find a ledge.
    if (steep > 0.55 && place > -0.3) return
    const mountain = smooth(103, 248, y)
    const cap = (0.45 + 0.53 * place) ** 2
    let size = (0.92 + cap * (1.48 + 3.1 * mountain)) * (0.92 - 0.34 * density)
    if (d < 25) size *= 0.41
    size = Math.min(size, (d - 10) * 0.397)
    if (size < 0.71 || (size > 1.3 && !free(x, z, size * 1.72))) return
    const wide = size * (1.32 + 0.51 * hash(j, i)),
      h = size * (0.62 + 0.27 * mountain + 0.33 * grow)
    const yaw = Math.atan2(dx, dz) + hash(i, j + 21) * 0.87
    return [x, y - h * (0.12 + steep * 0.2), z, wide, h, size * 0.92, yaw, hash(i + 222, j - 310), -dx, -dz]
  }
}

/** Shrubs and saplings behind the ditch. Too soft to stop anything. */
export function* hedge(plants: Plant[]) {
  // The hedge of the forest: hazel, dogwood, bramble and young spruce in
  // drifts behind the ditch, with openings that leave the slope in view.
  let row = 0
  for (let s = 231; s < passLength - 225; s += 2.3) {
    if (++row % 400 === 0) yield
    if (s > tunnel.start - 62 && s < tunnel.end + 62) continue
    if ([arch, ...viaducts].some((t) => s > t.start - 14 && s < t.end + 14)) continue
    for (const side of [-1, 1]) {
      const k = Math.round(s * 10)
      const drift = noise(s * 0.034, side * 5 + 40) + 0.45 * hash(k, side * 13)
      const r = 11.2 + 8.5 * unit(k, 75 * side)
      const p = passAt(s + hash(k, side * 13) * 1.1, side * r)
      if (!free(p.x, p.z, 0.7)) continue
      const near = nearestPass(p.x, p.z)
      const y = bedrock(p.x, p.z, near)
      const lift = (y - p.y) / (r - 8.7)
      if (near.distance < r - 0.3 || Math.abs(lift) > 1.1) continue
      const low = 1 - smooth(92, 176, y + 12 * hash(k, 5))
      const pick = unit(k, side * 811)
      if (drift < 0.02 + 0.85 * (1 - low)) continue
      const [kind, tall]: [Species, number] =
        low < 0.35 || pick > 0.88
          ? ['spruce', 2.2 + 3.4 * unit(k, 17)]
          : pick < 0.3
            ? ['hazel', 2.2 + 1.7 * unit(k, 17)]
            : pick < 0.5
              ? ['dogwood', 1.3 + 1.1 * unit(k, 17)]
              : pick < 0.72
                ? ['bramble', 0.7 + 0.5 * unit(k, 17)]
                : ['fern', 0.7 + 0.45 * unit(k, 17)]
      if (r < 10.6 + tall * 0.42) continue
      plants.push(tree(kind, p.x, y - 0.06, p.z, tall, k, side))
    }
  }
}

let edge: Plant[] | undefined
/** Young trees crowd to the light of the road wherever the forest reaches it. */
export function youngTrees(): readonly Plant[] {
  if (edge) return edge
  edge = []
  for (let s = 233; s < passLength - 230; s += 4.4) {
    if (s > tunnel.start - 70 && s < tunnel.end + 70) continue
    if ([arch, ...viaducts].some((t) => s > t.start - 22 && s < t.end + 22)) continue
    for (const side of [-1, 1]) {
      const k = Math.round(s * 10),
        lot = unit(k, side * 37)
      if (noise(s * 0.013, side * 6 + 11) + 0.35 * hash(k, side * 29) < -0.12) continue
      const height = 5 + 8.5 * unit(k, side * 53)
      const r = 11.4 + height * 0.26 + 13 * lot
      const p = passAt(s + 1.6 * hash(k, side * 43), side * r)
      if (!free(p.x, p.z, 2.4)) continue
      const near = nearestPass(p.x, p.z)
      const y = bedrock(p.x, p.z, near)
      if (near.distance < r - 0.6 || Math.abs(y - p.y) > (r - 8.7) * 0.95) continue
      if (unit(k, side * 61) < smooth(72, 150, y)) continue
      edge.push(tree(species(y, unit(k, side * 67)), p.x, y - 0.12, p.z, height, k, side))
    }
  }
  return edge
}

export interface Crag {
  variant: number
  x: number
  y: number
  z: number
  size: number
  height: number
  yaw: number
  /** Downhill lean, towards the road. */
  pitch: number
}
const spans = [tunnel, arch, ...viaducts]
let ribs: Crag[] | undefined
/** Rock ribs along the cuts of the road, always behind the ditch. */
export function crags(): readonly Crag[] {
  if (ribs) return ribs
  const found: Crag[] = []
  for (let s = 240; s < passLength - 240; s += 4.7) {
    if (spans.some((t) => s > t.start - 34 && s < t.end + 34)) continue
    for (const side of [-1, 1]) {
      const seed = hash(Math.round(s * 10), side * 71)
      const run = 0.5 + 0.5 * noise(s * 0.021, side * 9)
      // No cut is deep enough to make up for this. Spare the survey.
      if (seed * 0.35 + run + 0.35 < 0.62) continue
      const p = passAt(s, side * 12)
      const near = passAt(s, side * 13),
        back = passAt(s, side * 21)
      const y0 = bedrock(near.x, near.z, nearestPass(near.x, near.z)),
        y1 = bedrock(back.x, back.z, nearestPass(back.x, back.z))
      const cut = (y1 - y0) / 8
      // Only where the hill is cut, in runs with grass between them.
      if (cut < 0.42 || seed * 0.35 + run + 0.35 * smooth(0.5, 1.4, cut) < 0.62) continue
      const size =
        (1.5 + 2.4 * smooth(0.4, 1.5, cut)) * (0.72 + 0.4 * (0.5 + 0.5 * hash(Math.round(s * 7), side + 3)))
      const off = 11.1 + size * 0.96 + 1.6 * (0.5 + 0.5 * hash(Math.round(s * 5), side + 9))
      const c = passAt(s, side * off)
      if (!free(c.x, c.z, size * 1.15) || nearestPass(c.x, c.z).distance < off - 0.4) continue
      const y = bedrock(c.x, c.z, nearestPass(c.x, c.z))
      found.push({
        variant: Math.floor((0.5 + 0.5 * seed) * 2.999),
        x: c.x,
        y: y - size * 0.1,
        z: c.z,
        size,
        height: size * (0.85 + 0.45 * smooth(0.5, 1.6, cut) + 0.16 * seed),
        yaw: p.yaw + Math.PI / 2 + seed * 0.7,
        pitch: 0.16 * seed,
      })
    }
  }
  return (ribs = found)
}

/** Wide enough for anything that leaves the road at speed. */
const reach = 27
/** What a car can run into beside the road: trunks and outcrops. Deeper in,
 * the forest stays open. */
export function hazards(): Box[] {
  const list: Box[] = []
  const trunk = (p: Plant) => {
    const w = Math.max(0.36, p.height * 0.035)
    list.push({ x: p.x, z: p.z, w, d: w, height: 4.6, kind: 'tree', yaw: p.yaw % 1.57 })
  }
  const near = new Set<number>()
  const wide = Math.ceil(reach / pitch) + 1
  for (let s = 220; s < passLength - 220; s += pitch) {
    const p = passAt(s)
    const i = Math.round((-p.x - origin) / pitch),
      j = Math.round((-p.z - origin) / pitch)
    for (let u = -wide; u <= wide; u++)
      for (let v = -wide; v <= wide; v++)
        if (i + u >= 0 && j + v >= 0 && i + u < rows && j + v < rows) near.add((i + u) * rows + j + v)
  }
  for (const id of near) {
    const i = Math.floor(id / rows),
      j = id % rows
    const { x, z } = spot(i, j)
    if (nearestPass(x, z).distance > reach) continue
    const p = grove(i, j)
    if (!p) continue
    if (!Array.isArray(p)) trunk(p)
    else if (p[3] > 1.1 && p[4] > 0.7)
      list.push({ x, z, w: p[3] * 1.3, d: p[5] * 1.3, height: p[4], kind: 'rock', yaw: p[6] })
  }
  for (const p of youngTrees()) if (nearestPass(p.x, p.z).distance < reach) trunk(p)
  for (const c of crags())
    list.push({ x: c.x, z: c.z, w: c.size * 1.62, d: c.size * 1.5, height: c.height, kind: 'rock', yaw: c.yaw })
  return list
}

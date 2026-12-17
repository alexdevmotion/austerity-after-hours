import * as T from 'three'
import { shoreDepth, trackDistance } from '../fringe.ts'
import { roadEdge } from '../outer.ts'
import { marsh } from '../render/marsh.ts'
import type { Box } from '../world.ts'
import { blank, flag, foliage, notice, random } from './atlas.ts'
import { Batch, surface, type Vec } from './batch.ts'
import { tree } from './street.ts'
import { estuary } from './estuary.ts'
import { beltwayScene } from './beltway.ts'
import { riverZ } from './riverPath.ts'

type Random = () => number

// Summer houses salvaged from the garden plots. Only the house itself
// blocks the lane. The garden trees join the same prop field as in town.
function cottage(g: Batch, rng: Random, x: number, z: number, angle: number) {
  const w = 3.2 + 1.4 * rng(),
    d = 2 + rng(),
    h = 2.85 + rng() * 0.62,
    ridge = h + 1.5 + rng() * 0.71
  const paint = [0xe9cf9e, 0x9ca9a5, 0xe7d1b3, 0x9eb7c3][Math.floor(rng() * 4)]
  const roof = [0xa15a3b, 0x567064, 0x664c48][Math.floor(rng() * 3)]
  const timber = rng() < 0.5 ? 0x4f5244 : 0x56342a
  const chalk = 0xcac1ab
  g.frame(x, z, angle)
  g.solid(0, 0, 2 * w, 2 * d, ridge)
  g.pool(0, 0, 4.1 * w, 4.6 * d)
  g.box(0, h / 2, 0, w * 2, h, d * 2, paint)
  g.surface = surface.brick
  g.box(0, 0.28, 0, w * 2 + 0.04, 0.56, d * 2 + 0.04, 0x784c38)
  g.box(w * 0.61, ridge - 0.28, -0.5, 0.61, 2.34, 0.56, 0x9c6a49)
  g.box(w * 0.61, ridge + 0.85, -0.5, 0.76, 0.2, 0.72, 0x402e28)
  for (const sign of [-1, 1]) {
    const end = sign * w,
      lip = sign * (d + 0.42),
      peak: Vec = [end, ridge, 0]
    g.surface = surface.render
    g.quad([end, h, -sign * d], [end, h, sign * d], peak, peak, paint)
    g.box(end, h + 0.56, 0, 0.11, 0.58, 0.85, timber)
    g.box(end, h + 0.56, 0, 0.13, 0.46, 0.73, 0x24262d)
    g.surface = surface.metal
    const cap = w + 0.39
    g.quad([-cap, h - 0.2, lip], [cap, h - 0.2, lip], [cap, ridge, 0], [-cap, ridge, 0], roof)
    for (let u = -cap; u <= cap; u += 0.54) g.strut([u, h - 0.19, lip], [u, ridge + 0.02, 0], 0.03, timber)
    g.box(0, h - 0.21, lip, cap * 2, 0.17, 0.12, 0x4c4239)
    g.box(sign * w * 0.81, (h - 0.21) / 2, sign * (d + 0.06), 0.103, h - 0.21, 0.103, 0x6a695d)
    g.surface = surface.render
    g.box(0, h - 0.21, sign * d, w * 2, 0.24, 0.37, timber)
    for (const q of [-1, 1]) {
      const u = q * w * 0.54,
        v = (d + 0.02) * sign
      g.box(u, 1.69, v, 1.57, 1.54, 0.1, chalk)
      g.box(u, 1.67, v + sign * 0.055, 1.33, 1.31, 0.05, 0x252229)
      const lit = rng() < 0.46
      if (lit) g.surface = surface.light
      g.panel(u, 1.67, v + sign * 0.082, 1.19, 1.21, blank, lit ? 0xd78142 : 0x425453)
      g.surface = surface.render
      g.box(u, 1.67, v + sign * 0.096, 0.072, 1.26, 0.074, timber)
      g.box(u, 1.87, v + sign * 0.096, 1.31, 0.087, 0.076, timber)
      g.box(u, 0.92, v, 1.72, 0.09, 0.35, 0x867869)
      if (!lit && rng() < 0.64)
        for (const dy of [1.32, 1.68])
          g.strut([u - 0.82, dy, v + sign * 0.17], [u + 0.82, dy + 0.39, v + sign * 0.17], 0.084, 0x674433)
    }
  }
  g.box(0, ridge, 0, w * 2 + 0.85, 0.16, 0.17, timber)
  g.box(0, 1.2, d + 0.031, 1.3, 2.4, 0.11, chalk)
  g.box(0, 1.14, d + 0.07, 1.11, 2.28, 0.11, timber)
  for (let u = -0.37; u < 0.5; u += 0.185) g.box(u, 1.14, d + 0.134, 0.01, 2.24, 0.02, 0x312922)
  g.box(0.39, 1.03, d + 0.17, 0.17, 0.06, 0.08, 0xbc9b59)
  g.panel(0, 1.51, d + 0.152, 0.33, 0.49, notice)
  if (rng() < 0.38) g.panel(-0.88 * w, 1.87, -d - 0.03, -0.68, 0.95, flag)
  // VHF aerial on a chimney bracket.
  const mast = -0.59 * w
  g.strut([mast, ridge, 0], [mast, ridge + 1.86, 0], 0.021, 0x27201f)
  g.strut([mast - 0.63, ridge + 1.82, 0], [mast + 0.63, ridge + 1.82, 0], 0.023, 0x312e32)
  for (let i = -3; i <= 3; i++)
    g.strut([mast + i * 0.2, ridge + 1.82, -0.4], [mast + i * 0.2, ridge + 1.82, 0.4], 0.012, 0x4b4442)
}

// Rooted sprays of bramble, with the branch ends of the same autumn
// foliage as the trees. The lowest leaves overlap the dry meadow.
function scrub(g: Batch, rng: Random, x: number, z: number) {
  const radius = 0.56 + rng() * 1.34
  const ink = [0xd1936b, 0xc19356, 0xcc6c47, 0x93944f, 0x9ea345][Math.floor(rng() * 5)]
  g.frame(x, z)
  g.pool(0, 0.35, radius * 4.3, radius * 3.6, 0x15141a)
  g.surface = surface.canvas
  for (let i = 0; i < 8; i++) {
    const u = Math.sin(i * 2.59),
      v = Math.cos(i * 2.59)
    const r = radius * (0.12 + i * 0.092)
    const h = (0.61 + rng() * 0.49) * radius * (1.16 - i * 0.085)
    const tile = foliage(+(i % 3 === 0))
    tile[3] = 421
    g.frame(x + r * u, z + r * v, 2.4 * i + rng())
    const w = radius * (0.41 + rng() * 0.42)
    g.quad([-w, -h * 0.21, 0], [w, -h * 0.21, 0], [w + 0.28, h, r * 0.53], [-w + 0.12, h, r * 0.53], ink, tile)
  }
  g.surface = surface.render
}

// Low, loose twigs and flakes of shingle washed up parallel to the bank.
function wrack(g: Batch, rng: Random, x: number, z: number) {
  const dx = shoreDepth(x + 0.5, z) - shoreDepth(x - 0.5, z)
  const dz = shoreDepth(x, z + 0.5) - shoreDepth(x, z - 0.5)
  g.frame(x, z, Math.atan2(dx, dz))
  g.pool(0, 0, 3.8, 1.56, 0x3a3021)
  for (let k = 0; k < 8; k++) {
    const u = rng() * 2.9 - 1.45,
      v = rng() * 0.66 - 0.33
    const h = 0.025 + rng() * 0.078
    const color = [0xb68e53, 0x7d603c, 0x806059, 0x564f3c, 0x332c27][k % 5]
    if (k < 4)
      g.strut([u, h * 0.39, v], [u + 0.25 + rng() * 1.09, h * 0.66, v + 0.33 - rng() * 0.67], h * 0.39, color)
    else {
      const tip: Vec = [u, h, v]
      const ring: Vec[] = [
        [u - h, 0.009, v + h],
        [u + h * 2, 0.011, v + h],
        [u + h, 0.008, v - h],
        [u - 2 * h, 0.006, v - h],
      ]
      for (let j = 0; j < 4; j++) g.quad(ring[j], ring[(j + 1) % 4], tip, tip, color, blank, 1 - 0.16 * j)
    }
  }
}

export function createOutskirts(
  scene: T.Scene,
  material: T.Material,
  horizon: T.Material,
  contacts: Batch,
  solids: Box[],
  overhangs?: T.Box3[]
) {
  const parcels: T.Mesh[] = []
  const homes: { x: number; z: number }[] = []
  const trees: { x: number; z: number }[] = []
  const plots: number[] = []
  const clear = (x: number, z: number) => !(Math.abs(x) < 99 && z < -408)
  const near = (a: { x: number; z: number }[], x: number, z: number, r: number) =>
    a.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r)
  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2
    const tangent = Math.round(Math.cos(angle)),
      normal = Math.round(Math.sin(angle))
    for (let block = -5; block < 5; block++) {
      const rng = random(19911208 + side * 837 + block * 23)
      const g = new Batch(contacts, solids)
      const left = block * 100
      // The land is generated in narrow strips, each with its own seed.
      // Assign the diagonal seams to one side to avoid planting twice.
      function land(u: number, m: number) {
        const x = u * tangent - m * normal,
          z = -m * tangent - u * normal
        if (Math.abs(u) > m || !clear(x, z) || roadEdge(x, z) < 3.9) return null
        if (Math.abs(x) > 403 && Math.abs(x) < 423 && Math.abs(z - riverZ(x)) < 20.5) return null
        const depth = shoreDepth(x, z)
        return { x, z, depth, track: trackDistance(x, z, depth) }
      }
      if (rng() < [0.23, 0.54, 0.88, 0.34][side]) {
        for (let i = 0; i < 5; i++) {
          const spot = land(left + 17 + 66 * rng(), 421 + rng() * 18)
          if (!spot || spot.track < 10 || spot.depth > -9) continue
          if (near(homes, spot.x, spot.z, 18) || near(trees, spot.x, spot.z, 7)) continue
          cottage(g, rng, spot.x, spot.z, angle + (0.5 - rng()) * 0.37)
          homes.push(spot)
          break
        }
      }
      for (let j = 0; j < 13; j++) {
        const u = left + 100 * rng(),
          m = 420 + rng() * 56
        const n = 1 + Math.floor(rng() * 6)
        for (let i = 0; i < n; i++) {
          const spot = land(u + (rng() - 0.5) * 16, m + (rng() - 0.5) * 14)
          if (!spot || spot.track < 4.9 || spot.depth > -2.4) continue
          const { x, z } = spot
          if (near(homes, x, z, 7) || near(trees, x, z, 3.8)) continue
          tree(g, rng, x, z, true)
          trees.push(spot)
        }
      }
      for (let i = 0; i < 162; i++) {
        const m = 414 + rng() * 66
        const spot = land(left + 100 * rng(), m)
        if (!spot) continue
        const { x, z, depth, track } = spot
        if (Math.abs(depth + 0.56) < 1.86) wrack(g, rng, x, z)
        else if (depth < -1.16 && track > 4.25 && rng() < 0.28 && !near(homes, x, z, 5.69)) {
          scrub(g, rng, x, z)
        }
      }
      for (let j = 0; j < 1510; j++) {
        const m = 409.1 + rng() * 86
        const spot = land(left + 100 * rng(), m)
        if (!spot || spot.depth > 5 || spot.track < 2.8 + Math.max(0, 424 - m) * 0.25) continue
        const { x, z, depth } = spot
        const reeds = depth > -4.7
        const stand = Math.sin(0.114 * x + 0.13 * z) + 0.61 * Math.sin(0.28 * x - 0.4 * z)
        if ((!reeds && rng() > 0.67 + 0.28 * stand) || (reeds && stand < -1.23)) continue
        if (near(homes, x, z, 5.9)) continue
        const height = reeds ? 0.8 + rng() * 0.87 + stand * 0.16 : 0.25 + rng() * 0.46
        const count = reeds ? 3 : 2
        for (let k = 0; k < count; k++)
          plots.push(x + (rng() - 0.5) * 2, z + (rng() - 0.5) * 2, height * (0.76 + rng() * 0.46), rng() * 6.28)
      }
      if (g.count) parcels.push(g.emit(scene, material, 'Grădini ' + side + ' / ' + block))
    }
  }
  const beyond = estuary(scene, material, horizon, parcels, solids, overhangs)
  const beltway = beltwayScene(scene, material, contacts, solids, plots, beyond.vents, overhangs)
  const reeds = marsh(scene, plots, beyond.vents)
  return (time: number, camera?: T.Camera, dusk = 0, hour?: number, showSeconds?: number) => {
    if (!camera) return
    beyond.update(time, camera, showSeconds === undefined)
    beltway(time, camera, dusk, hour, showSeconds)
    reeds(time, camera, dusk)
    const reach = scene.fog instanceof T.Fog ? scene.fog.far : 278
    for (const mesh of parcels) {
      const { center, radius } = mesh.geometry.boundingSphere!
      const dx = center.x - camera.position.x,
        dz = center.z - camera.position.z
      // Estuary meshes use a thinner bank of fog than the gardens.
      const range = mesh.material === material ? reach : reach / 0.82
      mesh.visible = showSeconds === undefined && dx * dx + dz * dz < (range + radius) ** 2
    }
  }
}

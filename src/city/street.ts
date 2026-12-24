import { Batch, surface, type Vec } from './batch.ts'
import { banner, bark, blank, foliage, grate, metro, notice, random, type Tile } from './atlas.ts'
import { distance, kiosks, sites } from '../world.ts'
import { lamps as streetLamps } from '../obstacles.ts'

const iron = 0x353b3a
const protectedAreas = [...kiosks, ...Object.values(sites)]
// A branch has two crossed, tapered strips. The thin outer forks are painted
// on an inclined cutout rooted in the branch tip, never above the trunk.
function fork(g: Batch, a: Vec, b: Vec, r: number, end: number, tint: number) {
  const offset = (p: Vec, x: number, z: number): Vec => [p[0] + x, p[1], p[2] + z]
  g.quad(offset(a, -r, 0), offset(a, r, 0), offset(b, end, 0), offset(b, -end, 0), tint, bark)
  g.quad(offset(a, 0, -r), offset(a, 0, r), offset(b, 0, end), offset(b, 0, -end), tint, bark)
}
export function tree(g: Batch, rng: () => number, x: number, z: number, wild = false) {
  // Six district samples per tree keep adjoining streets and colliders fixed.
  // Extra variation comes from a local seed so changing branch counts is safe.
  const size = 4.7 + rng() * 4
  const species = Math.floor(rng() * 3)
  const angle = rng() * 3.14
  const spread = rng(),
    bend = rng() - 0.5,
    split = rng()
  const rnd = random((x * 347 + z * 193) | 0)
  // December: only a few plane trees still hold last summer's leaves.
  const bare = rnd() < 0.93
  const h = 2.9 + size * 0.29
  g.frame(x, z)
  if (!wild)
    g.quad([-0.62, 0.021, 0.62], [0.62, 0.021, 0.62], [0.62, 0.021, -0.62], [-0.62, 0.021, -0.62], 0xc6b39a, grate)
  g.beginProp('tree')
  g.pool(0.38, 1.08, size * (bare ? 0.46 : 0.74), size * (bare ? 0.63 : 0.9))
  g.pool(0, 0, 2.67, 2.67)
  g.solid(0, 0, 0.32, 0.32, h, 'tree')
  const crotch: Vec = [bend * 0.33, 2.08 + split * 0.83, rnd() * 0.28 - 0.14]
  const tip: Vec = [bend * 0.83, h - 0.64, rnd() * 0.54 - 0.27]
  const ring = (center: Vec, r: number): Vec[] =>
    Array.from({ length: 6 }, (_, j) => {
      const a = angle + (j * Math.PI) / 3
      return [center[0] + Math.cos(a) * r, center[1], center[2] + Math.sin(a) * r]
    })
  const foot = ring([0, 0.021, 0], 0.25)
  const trunk = ring([bend * 0.09, 0.54, 0.02], 0.169)
  const splitRing = ring(crotch, 0.126)
  const barkTint = [0xbbaea2, 0xf4eee2, 0xdebea5][species]
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6
    const light = 0.76 + rnd() * 0.31
    g.quad(foot[j], foot[i], trunk[i], trunk[j], barkTint, bark, light)
    g.quad(trunk[j], trunk[i], splitRing[i], splitRing[j], barkTint, bark, light)
    if (i % 2 === 0) {
      const root: Vec = [foot[i][0] * 1.56, 0.024, foot[i][2] * 1.56]
      g.quad(foot[i], foot[j], root, root, barkTint, bark)
    }
  }
  fork(g, crotch, tip, 0.126, 0.069, barkTint)
  const n = 4 + Math.floor(split * 3)
  for (let j = 0; j <= n; j++) {
    const a = angle + j * 2.39 + rnd() * 0.32
    const u = Math.cos(a),
      v = Math.sin(a)
    const high = j === n
    const section = high ? 1 : ((0.13 + rnd() * 0.66) * j) / n
    const origin: Vec = [
      crotch[0] + (tip[0] - crotch[0]) * section,
      crotch[1] + (tip[1] - crotch[1]) * section,
      crotch[2] + (tip[2] - crotch[2]) * section,
    ]
    const reach = high ? 0.18 : size * (0.082 + 0.102 * rnd())
    const splay = (rnd() - 0.5) * 0.51
    const joint: Vec = [
      origin[0] + u * reach * 0.55 - v * splay,
      origin[1] + 0.22 + rnd() * 0.57,
      origin[2] + v * reach * 0.52 + u * splay,
    ]
    const end: Vec = [origin[0] + u * reach, joint[1] + 0.28 + rnd() * 0.58, origin[2] + v * reach]
    fork(g, origin, joint, high ? 0.068 : 0.084, 0.055, barkTint)
    fork(g, joint, end, 0.06, 0.034, barkTint)
    if (!high && rnd() < 0.135) continue // snapped limb
    const twig = bare || (!high && rnd() < 0.5) ? 2 : 0
    const tint = species === 2 ? 0xc4ae92 : 0xc8c1b2
    const height = size * (high ? 0.38 : 0.34 + 0.2 * rnd())
    const width = height * (0.47 + 0.13 * spread)
    const lean = high ? 0.3 : height * (0.13 + 0.27 * rnd())
    const flip = rnd() < 0.5 ? -1 : 1
    const light = 0.68 + 0.34 * rnd()
    // Leave out the trunk painted below the first fork, 424 rows down. The rust
    // coloured spray keeps a little of it, for the leaves hanging beside it.
    const [x0, y0, w0] = foliage(twig)
    const h0 = twig ? 424 : 470
    // Every card of a spray crosses the others on one shared stem. A card seen
    // edge-on is then hidden in the middle of a full one. On a stem of its own
    // it is a dark spike sticking out of the crown.
    const cards = twig === 2 ? 2 : 3
    for (let i = 0; i < cards; i++) {
      const turn = a + (i * Math.PI) / cards,
        p = Math.cos(turn) * width,
        q = Math.sin(turn) * width
      const at = (side: number, top: number): Vec => {
        const t = (424 - h0 * (1 - top)) / 424
        return [
          end[0] + u * lean * t + p * side,
          end[1] - 0.03 + height * (i ? 0.78 : 0.83) * t,
          end[2] + v * lean * t + q * side,
        ]
      }
      const tile: Tile = flip * (i % 2 ? -1 : 1) < 0 ? [x0 + w0 - 5, y0, 10 - w0, h0] : [x0, y0, w0, h0]
      g.quad(at(-1, 0), at(1, 0), at(1, 1), at(-1, 1), tint, tile, light)
    }
  }
  g.endProp()
}

export function bench(g: Batch, x: number, z: number, angle: number) {
  g.frame(x, z, angle)
  g.beginProp('bench')
  g.pool(0, 0, 3.6, 1.74)
  g.solid(0, 0, 2.14, 0.6, 1.04, 'wood')
  for (const sign of [-1, 1]) {
    g.box(0.82 * sign, 0.25, 0, 0.09, 0.5, 0.47, iron)
    g.box(0.82 * sign, 0.69, -0.24, 0.08, 0.68, 0.07, iron)
  }
  g.box(0, 0.5, 0, 2.14, 0.09, 0.59, 0xad7554)
  g.box(0, 0.84, -0.235, 2.14, 0.27, 0.075, 0xa36551)
  g.endProp()
}

function stop(g: Batch, x: number, z: number, angle: number) {
  g.frame(x, z, angle)
  g.beginProp('shelter')
  g.pool(0, 0, 6.8, 3.75)
  g.solid(0, 0, 3.8, 0.46, 0.54, 'wood')
  g.solid(0, -0.56, 4.12, 0.14, 2.8, 'glass')
  g.panel(0, 1.28, -0.58, 4, 2.52, blank, 0x354548)
  g.box(0, 2.8, 0, 4.5, 0.21, 1.55, iron, true)
  g.box(0, 2.64, 0, 4.46, 0.06, 1.52, 0xffdeb3, true)
  for (const side of [-1, 1]) g.box(side * 2, 1.4, -0.57, 0.12, 2.8, 0.14, iron)
  g.panel(1.33, 1.42, -0.52, 1.06, 1.68, notice)
  g.panel(-1.33, 1.76, -0.52, 1.04, 1.04, metro)
  g.box(0, 0.48, 0, 3.8, 0.11, 0.45, 0x965c57)
  for (const u of [-1.4, 1.4]) g.box(u, 0.24, 0, 0.17, 0.48, 0.42, iron)
  g.endProp()
}

export function verge(g: Batch, rng: () => number, x: number, z: number) {
  for (let side = 0; side < 4; side++) {
    const yaw = (side * Math.PI) / 2
    const px = x + Math.sin(yaw) * 41.24,
      pz = z + Math.cos(yaw) * 41.24
    for (const step of [-26, -11, 12, 26]) {
      const along = step + rng() * 4 - 2
      const u = px + Math.cos(yaw) * along,
        v = pz - Math.sin(yaw) * along
      if (
        (Math.abs(u + 300) < 11 && v > 174 && v < 245) ||
        (Math.abs(u + 275) < 17 && v > 187 && v < 212) ||
        protectedAreas.some((p) => distance(p, { x: u, z: v }) < 5)
      )
        continue
      if (step === -11 && Math.abs(v - 100) < 10 && Math.abs(x) % 200 === 50) stop(g, u, v, yaw)
      else if (rng() < 0.61) tree(g, rng, u, v)
      else if (rng() < 0.43) bench(g, u, v, yaw + Math.PI)
      else if (rng() < 0.52) {
        g.frame(u, v)
        g.beginProp('bin')
        g.pool(0, 0, 1.71, 1.71)
        g.solid(0, 0, 0.68, 0.62, 1.18, 'metal')
        g.box(0, 0.56, 0, 0.64, 1.12, 0.58, 0x354051)
        g.box(0, 1.14, 0, 0.68, 0.09, 0.62, 0x69556e)
        g.box(0, 0.87, 0, 0.65, 0.06, 0.6, 0xd38167)
        g.endProp()
      }
    }
  }
}

// The insulators sit a few centimetres off the centre of their support.
// Match in world metres so the wires share the actual streetlight indices.
const anchor = (x: number, z: number) => Math.round(x) + ',' + Math.round(z)
const supports = new Map(streetLamps.map(([x, z], i) => [anchor(x, z), i]))
export function lampAnchor(x: number, z: number) {
  const index = supports.get(anchor(x, z))
  if (index === undefined) throw Error('Missing cable support at ' + x + ', ' + z)
  return index
}

export function trolley(g: Batch) {
  g.frame()
  const braces = (x: number) => [lampAnchor(x, 92), lampAnchor(x, 108)]
  for (let i = -12; i < 12; i++) {
    const x = ((i + 0.5) * 100) / 3
    g.suspend(braces(x))
    g.strut([x, 6.42, 92], [x, 6.42, 108], 0.024, iron)
    g.endProp()
    if (i === 11) continue
    const length = 100 / 3
    g.suspend([...braces(x), ...braces(x + length)])
    for (const z of [98, 102]) {
      g.strut([x, 6.42, z], [x + length / 2, 6.18, z], 0.027, iron)
      g.strut([x + length / 2, 6.18, z], [x + length, 6.42, z], 0.027, iron)
    }
    g.endProp()
  }
  for (let k = -4; k <= 4; k++)
    for (let j = -4; j < 4; j++) {
      const x = k * 100,
        z = 50 + j * 100
      g.frame(x, z)
      for (const side of [-1, 1]) {
        const u = side * 7.94
        for (let span = -1; span <= 0; span++) {
          const a = (span * 100) / 3,
            b = ((span + 1) * 100) / 3,
            m = (a + b) / 2
          g.suspend([lampAnchor(x + u, z + a), lampAnchor(x + u, z + b)])
          g.strut([u, 5.85, a], [u, 5.19, m], 0.023, iron)
          g.strut([u, 5.19, m], [u, 5.85, b], 0.023, iron)
          g.endProp()
        }
      }
      if ((j * 2 - k) % 5 === 0) {
        g.suspend([lampAnchor(x - 8, z), lampAnchor(x + 8, z)])
        g.strut([-8, 6.4, 0], [8, 6.4, 0], 0.033, iron)
        g.strut([-8, 5.18, 0], [8, 5.18, 0], 0.033, iron)
        g.surface = surface.fabric
        // Hang one print on each side of the cables. Any closer and the two
        // slogans trade places through the depth buffer down the boulevard.
        // The rear one mirrors the picture instead of the corners, so that the
        // wind bends both cloths alike and they never cross.
        const [x0, y0, w0, h0] = banner
        g.panel(0, 5.79, 0.07, 9.6, 1.27, banner)
        g.panel(0, 5.79, -0.07, 9.6, 1.27, [x0 + w0 - 5, y0, 10 - w0, h0])
        g.surface = surface.render
        g.endProp()
      }
    }
}

type Signal = { offset: number; phase: number; active: number }
export function trafficLights(g: Batch, lamps: Batch) {
  const groups: Signal[] = []
  for (let x = -400; x <= 400; x += 100)
    for (let z = -400; z <= 400; z += 100) {
      for (let side = 0; side < 4; side++) {
        const yaw = (side * Math.PI) / 2
        g.frame(x, z, yaw)
        lamps.frame(x, z, yaw)
        const id = g.beginProp('signal')
        lamps.beginProp('signal', id, 'hide')
        g.solid(8.42, 8.56, 0.16, 0.16, 5.52, 'metal')
        g.box(8.42, 2.76, 8.56, 0.13, 5.52, 0.13, iron)
        g.box(6.82, 5.45, 8.56, 3.31, 0.12, 0.13, iron)
        g.box(5.5, 4.79, 8.56, 0.53, 1.43, 0.45, 0x191724, true)
        groups.push({ offset: lamps.count, phase: (x + z) * 0.03 + (side % 2) * 10, active: -1 })
        for (let j = 0; j < 3; j++) {
          const h = 5.21 - j * 0.42
          lamps.panel(5.5, h, 8.794, 0.3, 0.3, blank)
        }
        lamps.endProp()
        g.endProp()
      }
    }
  return groups
}

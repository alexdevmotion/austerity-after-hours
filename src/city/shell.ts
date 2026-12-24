import { blank, facade, flag, random } from './atlas'
import { Batch, surface, type Vec } from './batch'

const iron = 0x392c22
const grit = [0x786855, 0xa59986, 0x776f64, 0x504539]
const interiors = [0x7f7257, 0x4e6766, 0x755043, 0x717266, 0x57534f]
const quarter = Math.PI / 2

// A bay has been torn away across adjoining façades. Build the inside of the
// rooms and the fractured slab edges in real space, leaving the skyline open.
export function exposedCorner(
  g: Batch,
  x: number,
  z: number,
  yaw: number,
  width: number,
  depth: number,
  style: number,
  floors: number
) {
  const rnd = random((x * 4831 + z * 181) | 0)
  const radius = Math.min(width, depth) * (0.39 + 0.08 * rnd())
  const rear = -radius
  const top = 4 + 3.2 * floors
  const center = 1 + Math.floor(rnd() * (floors - 1))
  const ash = 0x242929
  const corner = (face: number) => g.frame(x, z, yaw + quarter * face)
  const intact = (face: number, span: number) => {
    corner(face)
    const w = span - radius
    const u = (face ? 1 : -1) * (radius + w / 2)
    g.surface = surface.front
    for (let i = 0; i < floors; i += 6) {
      const count = Math.min(6, floors - i)
      const tile = facade(style)
      if (face) tile[0] += (1024 * radius) / span
      tile[2] *= w / span
      tile[3] *= count / 6
      g.panel(u, 4 + 3.2 * (i + count / 2), 0, w, 3.2 * count, tile, face ? 0xbcc6be : 0xdfdccf)
    }
    const edge = (face ? 1 : -1) * (radius + 0.27)
    g.surface = surface.brick
    g.box(edge, (top + 4) / 2, 0, 0.58, top - 4, 0.24, 0xb6b8aa)
    g.surface = surface.render
    for (let i = 0; i < floors; i++) {
      const y = 4 + i * 3.2
      const extension = 0.3 + 1.6 * rnd()
      const a = edge + (face ? -1 : 1) * 0.22
      const b = a + (face ? -1 : 1) * extension
      const c = y + 1.4 + rnd() * 1.7
      g.surface = surface.brick
      g.quad([a, y, 0.09], [b, y, 0.09], [b + (a - b) * 0.47, c, 0.09], [a, y + 3.2, 0.09], 0x989685)
      g.surface = surface.render
      if (rnd() < 0.48) {
        // Disconnected balcony with rusted railings.
        const s = u + (face ? -1 : 1) * w * 0.17
        g.box(s, y + 0.04, 0.65, 4.1, 0.21, 1.35, 0x9a9280, true)
        g.box(s, y + 1.04, 1.3, 4, 0.055, 0.05, iron)
        for (let k = 0; k < 8; k++) g.box(s - 1.94 + k * 0.55, y + 0.55, 1.3, 0.037, 1, 0.05, iron)
        if (rnd() < 0.45) g.panel(s + 0.84, y + 0.42, 1.34, 1.45, 1.4, flag, 0xd3cda9)
      }
    }
    g.box(u, top + 0.15, 0, w, 0.58, 0.7, 0x958576, true)
    g.box(u, top + 0.52, 0, w, 0.16, 0.31, 0xb7b09d)
  }
  intact(0, width)
  intact(1, depth)
  corner(0)
  // Two intact roof wings behind the missing corner.
  g.box(-(width + radius) / 2, top + 0.18, -depth / 2, width - radius, 0.42, depth, 0x514f48)
  g.box(rear / 2, top + 0.18, -(depth + radius) / 2, radius, 0.42, depth - radius, 0x5e5952)

  for (let i = 0; i <= floors; i++) {
    const y = 4 + i * 3.2
    const blast = Math.exp(-((i - center) ** 2) * 0.48)
    if (i < floors) {
      const wall = interiors[Math.floor(rnd() * interiors.length)]
      g.box(rear - 0.105, y + 1.6, rear / 2, 0.21, 3.22, radius, wall)
      g.box(rear / 2, y + 1.6, rear - 0.105, radius, 3.22, 0.21, interiors[(i + 2) % interiors.length])
      g.panel(rear * 0.61, y + 1.28, rear + 0.012, 1.35, 2.38, blank, 0x13181a)
      g.box(rear * 0.61, y + 2.49, rear + 0.12, 1.59, 0.18, 0.24, ash)
      g.box(rear * 0.61 + 1.83, y + 1.54, rear + 0.12, 0.09, 3, 0.12, iron)
      g.box(rear * 0.41, y + 0.37, rear * 0.18, 0.22, 0.52, 0.21, 0x817563)
      if (i % 3 === 0) {
        g.box(rear + 0.86, y + 1.07, rear * 0.43, 1.71, 2.04, 0.63, 0x3e3027)
        g.box(rear + 0.86, y + 1.05, rear * 0.43 + 0.34, 1.5, 1.82, 0.16, 0x543d2e)
      }
      if (rnd() < 0.42) {
        g.box(rear * 0.44, y + 2.9, rear * 0.45, 0.09, 0.63, 0.08, 0x241d1c)
        g.box(rear * 0.44, y + 2.56, rear * 0.45, 0.44, 0.17, 0.42, 0x847560)
      }
    }
    const d = i === 0 ? 0.34 : Math.min(radius * 0.92, (0.14 + 0.52 * blast + 0.23 * rnd()) * radius)
    const rim: Vec[] = []
    for (let j = 0; j <= 7; j++) {
      const a = (j * quarter) / 7
      const dist = Math.min(radius - 0.19, d * (0.86 + 0.25 * rnd()))
      rim.push([-dist * Math.cos(a), y + (rnd() - 0.55) * 0.32, -dist * Math.sin(a)])
    }
    rim.unshift([rear, y, 0])
    rim.push([0, y, rear])
    // Keep the ground-floor slab behind the shop signs, which hang in the plane of the wall.
    if (i === 0)
      for (const p of rim) {
        p[0] = Math.min(p[0], -0.08)
        p[2] = Math.min(p[2], -0.08)
      }
    const lower = ([px, py, pz]: Vec): Vec => [px, py - 0.33, pz]
    for (let j = 0; j < rim.length - 1; j++) {
      const a = rim[j],
        b = rim[j + 1]
      const origin: Vec = [rear, y, rear]
      g.quad(a, b, origin, origin, grit[Math.floor(rnd() * 4)])
      g.quad(lower(b), lower(a), lower(origin), lower(origin), 0x2a2923)
      g.quad(a, lower(a), lower(b), b, grit[(j + i) % 4])
      if (j === 0 || j === rim.length - 2 || rnd() < 0.17) continue
      const lean = rnd() * 0.98 + 0.07
      const end: Vec = [a[0] + lean * 0.84, a[1] - 0.14 - rnd() * 0.65, a[2] + lean]
      g.strut([a[0], a[1] - 0.15, a[2]], end, 0.025, iron)
      if (rnd() < 0.38) g.strut(end, [end[0] + 0.31, end[1] - 0.41, end[2] + 0.16], 0.021, iron)
    }
    if (i > 0 && rnd() < 0.74) {
      // A hanging strip of floor and twisted steel ties punctuate the gap.
      const k = 1 + Math.floor(rnd() * 4)
      const a = rim[k],
        b = rim[k + 2]
      const low: Vec = [a[0] + 0.4, a[1] - 1 - rnd() * 1.8, a[2] + 0.7]
      g.quad(a, b, [b[0] + 0.7, low[1] + 0.91, b[2] + 0.9], low, 0x615d53)
      g.strut(a, low, 0.057, 0x362b24)
      g.strut(low, [low[0] + 0.11, low[1] - 0.61, low[2] + 0.36], 0.024, iron)
    }
  }
  for (const [u, v] of [
    [rear, 0],
    [0, rear],
    [rear, rear],
  ]) {
    g.box(u, top / 2 + 2, v, 0.34, top - 3.1, 0.39, 0x908679)
    for (let j = 0; j < 5; j++) {
      const dx = (rnd() - 0.5) * 0.33,
        dz = (rnd() - 0.5) * 0.33
      const h = top + 1.48 + rnd() * 2.38
      const end: Vec = [u + dx * 4, h, v + dz * 3]
      g.strut([u + dx, top + 0.2, v + dz], end, 0.032, iron)
      g.strut(end, [end[0] + dx * 4, h + 0.54, end[2] + dz * 4], 0.032, iron)
    }
  }
  // Utility cable still hanging from its anchors.
  let previous: Vec = [rear, top, 0]
  for (let i = 1; i <= 12; i++) {
    const t = i / 12
    const next: Vec = [rear * (1 - t), top - 4 * t * (1 - t) * 5.4 - t * 3.1, rear * t]
    g.strut(previous, next, 0.042, 0x251e19)
    previous = next
  }
  g.surface = surface.render
}

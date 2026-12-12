import { Batch } from './batch'
import { banner, blank, foliage, metro, notice } from './atlas'
import { distance, kiosks, sites } from '../world'

const iron = 0x332a40
const protectedAreas = [...kiosks, ...Object.values(sites)]
const shade = [0x9b8395, 0xbc9b95, 0xffc882]
export function tree(g: Batch, rng: () => number, x: number, z: number) {
  const size = 4.7 + rng() * 4
  const leaf = foliage(Math.floor(rng() * 3))
  const angle = rng() * 3.14
  const h = 2.9 + size * 0.29
  g.frame(x, z)
  g.pool(0.38, 1.08, size * 0.77, size * 0.94)
  g.pool(0, 0, 2.67, 2.67)
  g.box(0, 0.07, 0, 1.18, 0.16, 1.18, 0x4b3546)
  g.box(0, h / 2, 0, 0.28, h, 0.28, 0x452a39)
  for (let j = 0; j < 3; j++) {
    g.frame(x, z, angle + (j * Math.PI) / 3)
    g.panel(0, 2.26 + size * 0.51 + rng() * 0.65, 0.04, size, size, leaf, shade[(j + 1) % 3])
  }
}

export function bench(g: Batch, x: number, z: number, angle: number) {
  g.frame(x, z, angle)
  g.pool(0, 0, 3.6, 1.74)
  for (const sign of [-1, 1]) {
    g.box(0.82 * sign, 0.25, 0, 0.09, 0.5, 0.47, iron)
    g.box(0.82 * sign, 0.69, -0.24, 0.08, 0.68, 0.07, iron)
  }
  g.box(0, 0.5, 0, 2.14, 0.09, 0.59, 0xad7554)
  g.box(0, 0.84, -0.235, 2.14, 0.27, 0.075, 0xa36551)
}

function stop(g: Batch, x: number, z: number, angle: number) {
  g.frame(x, z, angle)
  g.pool(0, 0, 6.8, 3.75)
  g.box(0, 2.8, 0, 4.5, 0.21, 1.55, iron, true)
  g.box(0, 2.64, 0, 4.46, 0.06, 1.52, 0xffdeb3, true)
  for (const side of [-1, 1]) g.box(side * 2, 1.4, -0.57, 0.12, 2.8, 0.14, iron)
  g.panel(1.33, 1.42, -0.52, 1.06, 1.68, notice)
  g.panel(-1.33, 1.76, -0.52, 1.04, 1.04, metro)
  g.box(0, 0.48, 0, 3.8, 0.11, 0.45, 0x965c57)
  for (const u of [-1.4, 1.4]) g.box(u, 0.24, 0, 0.17, 0.48, 0.42, iron)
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
        g.pool(0, 0, 1.71, 1.71)
        g.box(0, 0.56, 0, 0.64, 1.12, 0.58, 0x354051)
        g.box(0, 1.14, 0, 0.68, 0.09, 0.62, 0x69556e)
        g.box(0, 0.87, 0, 0.65, 0.06, 0.6, 0xd38167)
      }
    }
  }
}

export function trolley(g: Batch) {
  g.frame()
  for (let i = -12; i < 12; i++) {
    const x = ((i + 0.5) * 100) / 3
    g.strut([x, 6.42, 92], [x, 6.42, 108], 0.024, iron)
    for (const z of [98, 102]) {
      const length = 100 / 3
      if (i !== 11) {
        g.strut([x, 6.42, z], [x + length / 2, 6.18, z], 0.027, iron)
        g.strut([x + length / 2, 6.18, z], [x + length, 6.42, z], 0.027, iron)
      }
    }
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
          g.strut([u, 5.85, a], [u, 5.19, m], 0.023, iron)
          g.strut([u, 5.19, m], [u, 5.85, b], 0.023, iron)
        }
      }
      if ((j * 2 - k) % 5 === 0) {
        g.strut([-8, 6.4, 0], [8, 6.4, 0], 0.033, iron)
        g.strut([-8, 5.18, 0], [8, 5.18, 0], 0.033, iron)
        g.panel(0, 5.79, 0, 9.6, 1.27, banner)
        g.panel(0, 5.79, -0.025, -9.6, 1.27, banner)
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
        g.box(8.42, 2.76, 8.56, 0.13, 5.52, 0.13, iron)
        g.box(6.82, 5.45, 8.56, 3.31, 0.12, 0.13, iron)
        g.box(5.5, 4.79, 8.56, 0.53, 1.43, 0.45, 0x191724, true)
        groups.push({ offset: lamps.count, phase: (x + z) * 0.03 + (side % 2) * 10, active: -1 })
        for (let j = 0; j < 3; j++) {
          const h = 5.21 - j * 0.42
          lamps.panel(5.5, h, 8.794, 0.3, 0.3, blank)
        }
      }
    }
  return groups
}

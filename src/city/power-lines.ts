import type { Pose } from '../world.ts'
import { Batch, surface, type Vec } from './batch.ts'

const metal = 0x383432

export function insulators(g: Batch) {
  g.box(0, 6.86, 0, 0.172, 0.12, 1.46, metal)
  for (const z of [-0.51, 0.51]) {
    g.box(0, 7.012, z, 0.16, 0.256, 0.16, 0xb6b1a3)
    g.box(0, 7.116, z, 0.227, 0.072, 0.227, 0x27343a)
  }
}

export type WirePost = { p: Pose; id: string }

// Each pair of service wires belongs to both pole assemblies. Skip
// exceptional gaps across the square where a support was omitted.
export function connection(g: Batch, a: WirePost | undefined, b: WirePost) {
  if (!a) return
  const dx = b.p.x - a.p.x,
    dz = b.p.z - a.p.z
  const length = Math.hypot(dx, dz)
  if (length > 100 || length < 1) return
  g.frame(0, 0)
  g.beginProp('pole', a.id, 'wire', [b.id])
  g.surface = surface.cable
  for (const z of [-0.51, 0.51]) {
    const x0 = a.p.x + (z * dz) / length,
      z0 = a.p.z - (z * dx) / length
    const drop = Math.min(1.02, length * (z > 0 ? 0.011 : 0.013))
    const pt = (t: number): Vec => [x0 + dx * t, 7.13 - 4 * drop * t * (1 - t), z0 + dz * t]
    for (let i = 0; i < 6; i++) g.strut(pt(i / 6), pt((i + 1) / 6), 0.024, metal)
  }
  g.endProp()
  g.surface = surface.canvas
}

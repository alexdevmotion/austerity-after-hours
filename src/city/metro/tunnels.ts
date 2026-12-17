import * as T from 'three'
import { Batch, type Vec } from '../batch.ts'
import { trainRail as rail } from './train-layout.ts'
import { finish, iron, trackCenter as axis } from './palette.ts'

// Each bore is made of six-metre lining sections. Their centres are on
// multiples of six on both approaches, including the 360 m travel wrap.
const gauge = 1.435
const step = 6

function track(g: Batch, x: number) {
  g.frame(x, 0)
  g.surface = finish.tunnel
  g.box(0, rail - 0.423, 0, 5.64, 0.21, step, 0x423e35)
  // Faces below the ballast and behind the clips are never visible.
  for (let i = 0; i < 9; i++) {
    const z = step * ((i + 0.5) / 9 - 0.5)
    const y = rail - 0.158
    const length = 1.285
    g.quad([-length, y, z - 0.12], [length, y, z - 0.12], [length, y, z + 0.12], [-length, y, z + 0.12], 0x665c50)
    for (const s of [-1, 1]) {
      const v = z + s * 0.12
      g.quad([-length, y, v], [length, y, v], [length, rail - 0.35, v], [-length, rail - 0.35, v], 0x483e33)
      const u = (s * gauge) / 2,
        a = u - 0.146,
        b = u + 0.146
      const top = rail - 0.139
      g.quad([a, top, z - 0.086], [b, top, z - 0.086], [b, top, z + 0.086], [a, top, z + 0.086], 0x38332e)
      for (const depth of [z - 0.086, z + 0.086])
        g.quad([a, y, depth], [b, y, depth], [b, top, depth], [a, top, depth], 0x302a26)
    }
  }
  g.surface = finish.metal
  for (const s of [-1, 1]) {
    const u = (s * gauge) / 2
    g.box(u, rail - 0.097, 0, 0.063, 0.151, step, 0x814733)
    g.box(u, rail - 0.142, 0, 0.137, 0.04, step, iron)
    g.box(u, rail - 0.028, 0, 0.079, 0.056, step, 0xbeb9a8)
  }
  const u = Math.sign(x) * 1.482
  g.box(u, rail + 0.127, 0, 0.176, 0.108, step, 0x94452f)
  g.box(u, rail + 0.065, 0, 0.129, 0.054, step, 0x7d6a53)
  for (const v of [-1.5, 1.5]) g.box(u, rail - 0.121, v, 0.191, 0.325, 0.174, iron)
}

const profile = [
  [-2.85, -1.62],
  [-2.85, 1.52],
  [-2.56, 2.57],
  [-1.95, 3.396],
  [-1.09, 3.96],
  [0, 4.145],
  [1.09, 3.96],
  [1.95, 3.396],
  [2.56, 2.57],
  [2.85, 1.52],
  [2.85, -1.62],
]
function tunnel(g: Batch, x: number) {
  g.frame(x, 0)
  const pt = (i: number, z: number, r = 1): Vec => [profile[i][0] * r, profile[i][1] * r, z]
  g.surface = finish.tunnel
  for (let i = 0; i < profile.length - 1; i++) {
    g.quad(pt(i, -3), pt(i + 1, -3), pt(i + 1, 3), pt(i, 3), 0x726454)
    g.quad(pt(i, -0.084, 0.984), pt(i + 1, -0.084, 0.984), pt(i + 1, 0.084, 0.984), pt(i, 0.084, 0.984), 0x312c29)
  }
  g.surface = finish.metal
  for (const s of [-1, 1]) {
    g.box(s * 2.519, -0.598, 0, 0.598, 0.246, step, 0x706150)
    for (const h of [-0.242, 0.39, 1.262]) g.box(s * 2.74, h, 0, 0.117, 0.088, step, 0x483a30)
    for (const z of [-1.2, 1.8]) g.box(s * 2.727, 0.203, z, 0.179, 2.334, 0.119, 0x59544c)
  }
  g.box(2.656, 1.945, 0, 0.279, 0.257, 1.68, 0x342e2b, true)
  g.surface = finish.light
  g.box(2.494, 1.936, 0, 0.072, 0.113, 1.418, 0xffdb94, true)
  g.surface = finish.metal
  g.box(0, 3.941, 0, 0.42, 0.167, step, 0x3e3a34, true)
}

// A camera may be at either end of the platform, or inside any coach.
// Fill the neighbourhood and its full fog range with room to spare.
function repeat(
  scene: T.Group,
  material: T.Material,
  draw: (g: Batch, x: number) => void,
  name: string,
  bore: boolean
) {
  const g = new Batch()
  for (const s of [-1, 1]) draw(g, axis * s)
  const { geometry } = g.emit(new T.Group(), material, name)
  const half = 23
  const mesh = new T.InstancedMesh(geometry, material, 2 * half + 1)
  mesh.name = name
  const transform = new T.Matrix4()
  scene.add(mesh)
  let previous = Infinity,
    window = 0
  return (distance: number, local: boolean) => {
    const at = Math.round(distance / step),
      reach = local ? 14 : half
    if (at === previous && window === reach) return
    const reset = window !== reach
    previous = at
    window = reach
    // Keep every vertex near the camera. The two sides of the wrap
    // then have identical matrices and precisely coincident pixels.
    mesh.position.z = at * step
    if (!bore && !reset) return
    let count = 0
    for (let i = -reach; i <= reach; i++) {
      if (!bore || Math.abs(i + at) * step >= 60)
        mesh.setMatrixAt(count++, transform.makeTranslation(0, 0, i * step))
    }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }
}

export function runningLines(root: T.Group, material: T.Material) {
  const bed = repeat(root, material, track, 'Metrou / cale', false)
  const tubes = repeat(root, material, tunnel, 'Metrou / inele', true)
  return (distance: number, local: boolean) => {
    bed(distance, local)
    tubes(distance, local)
  }
}

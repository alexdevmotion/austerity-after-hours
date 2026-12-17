import * as T from 'three'
import { Batch, surface, type Vec } from './batch.ts'
import type { District } from './beltway.ts'

const tau = 2 * Math.PI
const gold = 0xe7a43a,
  ivory = 0xffe6c6,
  black = 0x291e24
type Section = [x: number, y: number, depth: number, thickness: number]

// Sweep an oval along a carved piece. Hooves, muzzle and ears taper to
// points, while the foreleg and neck turn through the angle of the joint.
function carving(g: Batch, ink: number, z: number, rings: Section[], n = 8) {
  const ring = (j: number): Vec[] => {
    const [x, y, d, r] = rings[j]
    const before = rings[Math.max(0, j - 1)],
      after = rings[Math.min(j + 1, rings.length - 1)]
    const pitch = Math.atan2(after[1] - before[1], after[0] - before[0])
    return Array.from({ length: n }, (_, i) => {
      const h = Math.sin((tau * i) / n) * r
      return [x - Math.sin(pitch) * h, y + Math.cos(pitch) * h, z + d * Math.cos((tau * i) / n)]
    })
  }
  let a = ring(0)
  for (let j = 1; j < rings.length; j++) {
    const b = ring(j)
    for (let i = 0; i < n; i++)
      g.quad(a[i], a[(i + 1) % n], b[(i + 1) % n], b[i], ink, undefined, 1 + 0.11 * Math.sin((tau * i) / n))
    a = b
  }
}

function horse(pale: boolean) {
  const g = new Batch()
  const coat = pale ? ivory : 0x9d5531,
    mane = pale ? 0xad714b : 0x372533
  const saddle = pale ? 0xc33829 : 0x256b76
  g.surface = surface.canvas
  g.box(0, 3.04, 0, 0.082, 5.49, 0.082, gold)
  for (const height of [1.32, 2.77, 4.76]) g.box(0, height, 0, 0.14, 0.07, 0.14, saddle)
  carving(
    g,
    coat,
    0,
    [
      [-1.14, 2, 0, 0],
      [-0.96, 2.04, 0.292, 0.36],
      [-0.68, 2.06, 0.39, 0.45],
      [-0.04, 2, 0.341, 0.41],
      [0.57, 2.07, 0.364, 0.417],
      [0.89, 2.16, 0.27, 0.39],
      [1.01, 2.25, 0, 0],
    ],
    10
  )
  carving(g, coat, 0, [
    [0.54, 2, 0.26, 0.38],
    [0.81, 2.41, 0.277, 0.413],
    [0.86, 2.77, 0.198, 0.341],
    [1.08, 3.03, 0.187, 0.227],
    [1.23, 3.06, 0, 0],
  ])
  carving(g, coat, 0, [
    [0.92, 2.94, 0, 0],
    [1.08, 3, 0.214, 0.241],
    [1.32, 2.92, 0.17, 0.219],
    [1.52, 2.79, 0.154, 0.14],
    [1.61, 2.72, 0.126, 0.112],
    [1.67, 2.72, 0, 0],
  ])
  carving(g, mane, 0, [
    [-0.86, 2.23, 0.093, 0.132],
    [-1.27, 2.21, 0.154, 0.146],
    [-1.53, 1.92, 0.132, 0.16],
    [-1.73, 1.81, 0.061, 0.099],
    [-1.86, 1.89, 0, 0],
  ])
  carving(g, mane, 0, [
    [0.95, 3.18, 0.093, 0.092],
    [0.711, 3.071, 0.223, 0.118],
    [0.51, 2.72, 0.19, 0.149],
    [0.329, 2.48, 0.152, 0.113],
    [0.27, 2.27, 0, 0],
  ])
  for (const s of [-1, 1]) {
    const z = 0.224 * s
    const stride = s * (pale ? 0.12 : -0.109)
    carving(g, coat, z, [
      [0.62, 2.14, 0.128, 0.16],
      [0.73, 1.89, 0.121, 0.149],
      [1.13 + stride, 1.784, 0.093, 0.12],
      [1.32 + stride, 1.644, 0.087, 0.09],
      [1.227 + stride, 1.262, 0.065, 0.073],
    ])
    carving(g, coat, z, [
      [-0.764, 2.094, 0.139, 0.223],
      [-0.696, 1.77, 0.132, 0.145],
      [-0.923 + stride, 1.552, 0.086, 0.093],
      [-1.256 + stride, 1.212, 0.064, 0.073],
    ])
    carving(g, black, z, [
      [1.25 + stride, 1.329, 0.082, 0.09],
      [1.23 + stride, 1.217, 0.088, 0.103],
      [1.331 + stride, 1.15, 0.06, 0.098],
      [1.371 + stride, 1.152, 0, 0],
    ])
    carving(g, black, z, [
      [-1.22 + stride, 1.256, 0.079, 0.082],
      [-1.29 + stride, 1.179, 0.093, 0.11],
      [-1.32 + stride, 1.112, 0.065, 0.092],
      [-1.33 + stride, 1.08, 0, 0],
    ])
    carving(
      g,
      coat,
      s * 0.12,
      [
        [1.04, 3.12, 0.069, 0.089],
        [1.035, 3.231, 0.043, 0.066],
        [0.96, 3.38, 0, 0],
      ],
      5
    )
    carving(
      g,
      black,
      s * 0.194,
      [
        [1.165, 3.028, 0, 0],
        [1.209, 3.017, 0.032, 0.047],
        [1.247, 3.006, 0, 0],
      ],
      6
    )
    const p = (x: number, y: number, d: number): Vec => [x, y, s * d]
    g.strut(p(1.054, 3.189, 0.109), p(1.284, 2.779, 0.193), 0.026, saddle)
    g.strut(p(1.49, 2.977, 0.117), p(1.397, 2.692, 0.137), 0.026, saddle)
    g.strut(p(0.21, 2.459, 0.296), p(1.371, 2.659, 0.16), 0.017, black)
    g.strut(p(0.23, 2.463, 0.298), p(1.29, 2.971, 0.179), 0.014, gold)
    g.quad(p(-0.586, 2.304, 0.329), p(0.44, 2.32, 0.316), p(0.35, 2.029, 0.385), p(-0.426, 1.971, 0.399), saddle)
    g.quad(p(-0.426, 1.971, 0.399), p(0.35, 2.029, 0.385), p(-0.021, 1.762, 0.368), p(-0.021, 1.762, 0.368), gold)
    g.strut(p(-0.18, 2.238, 0.389), p(-0.18, 1.729, 0.391), 0.036, black)
    g.box(-0.182, 1.721, 0.408 * s, 0.213, 0.041, 0.107, gold)
  }
  carving(g, saddle, 0, [
    [-0.61, 2.48, 0.29, 0.12],
    [-0.31, 2.37, 0.412, 0.089],
    [0.14, 2.37, 0.381, 0.094],
    [0.44, 2.481, 0.214, 0.091],
  ])
  return g
}

// Two carved figures serve the entire carousel. The crank leads the
// next pair by half a turn, independently of the turntable rotation.
export function carouselHorses({ scene, material, update }: District, x: number, z: number) {
  const group = new T.Group()
  group.name = 'Carusel / călușei'
  group.position.set(x, 0, z)
  scene.add(group)
  const rows = [0, 1].map((i) => {
    const source = horse(i === 0).emit(new T.Group(), material, 'Căluș')
    const row = new T.InstancedMesh(source.geometry, material, 6)
    row.name = 'Carusel / ' + (i === 0 ? 'alb' : 'roib')
    row.castShadow = row.receiveShadow = true
    row.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 10.57)
    const pose = new T.Object3D()
    for (let k = 0; k < 6; k++) {
      const a = (tau * (2 * k + i)) / 12
      pose.position.set(Math.sin(a) * 7.53, 0, Math.cos(a) * 7.53)
      pose.rotation.y = a
      pose.updateMatrix()
      row.setMatrixAt(k, pose.matrix)
    }
    group.add(row)
    return row
  })
  update.push((time, camera, _dusk, _hour, showSeconds) => {
    group.visible = showSeconds === undefined && Math.hypot(camera.position.x - x, camera.position.z - z) < 222
    if (!group.visible) return
    group.rotation.y = time * 0.48
    rows[0].position.y = 0.238 * Math.cos(time * 2.42)
    rows[1].position.y = -rows[0].position.y
  })
}

import * as T from 'three'
import { Batch, surface, type Vec } from '../../city/batch.ts'
import { lathe } from '../../city/litoral/shape.ts'
import { oarlock, rowGrip, type RowPose } from '../../models/water-sports.ts'
import type { Simulation } from '../../simulation.ts'
import { swell } from '../../litoral/waters.ts'
import { atlasInk } from '../ink.ts'
import { clamp, type Pose } from '../../world.ts'

const white = 0xeedeb1,
  seaBlue = 0x25698d,
  teal = 0x1b8a90,
  oak = 0xb87845,
  rope = 0xd6bb8a,
  ink = 0x142737
const seat = 0.3

export function boatFrame(g: Simulation) {
  const s = g.life.aquatics
  return afloat(g.hero, s, s.phase, s.effort, s.steer)
}
/** A skiff riding the swell, with the nod of the stroke. */
export function afloat(a: Pose, s: { time: number; sea: boolean }, phase = 0, effort = 0, steer = 0) {
  const { x, z } = a,
    yaw = a.yaw + Math.PI
  const c = Math.cos(yaw),
    d = Math.sin(yaw)
  const h = (dx: number, dz: number) => swell(x + dx * c + dz * d, z - dx * d + dz * c, s.time, s.sea)
  const bow = h(0, 1.71),
    stern = h(0, -1.69),
    left = h(-0.686, 0),
    right = h(0.686, 0)
  const beat = Math.sin(phase * Math.PI * 2) * effort
  const y = seat + (bow + stern + left + right) * 0.25 + 0.009 * beat
  const rotation = new T.Euler(
    (stern - bow) * 0.294 + 0.012 * beat,
    yaw,
    (right - left) * 0.72 + 0.053 * steer,
    'YXZ'
  )
  return { x, y, z, rotation }
}

const hull = (z: number, level: number, side: number): Vec => {
  const u = Math.abs((z + 0.215) / 2.49)
  const width = (0.788 - 0.759 * u ** 2.51) * (0.551 + 0.449 * Math.sqrt(level))
  const top = 0.114 + (0.103 + 0.047 * Math.sign(z)) * u ** 3
  return [side * width, -0.52 + 0.38 * u ** 3 + level * (top + 0.52 - 0.38 * u ** 3), z]
}
const edge = (z: number, side: number) => hull(z, 1, side)
function skiff(g: Batch) {
  // Port and starboard meet in the stem. The stern closes on a broad
  // transom. Six courses of lapstrake planking run the length of the hull.
  const steps = 25
  const ends = (i: number) => (i * 4.087) / steps - 1.812
  g.surface = surface.wood
  g.box(0, 0.202, 2.26, 0.089, 0.2, 0.05, teal, true)
  g.box(0, 0.305, 2.26, 0.099, 0.037, 0.059, 0x443020, true)
  const pine = [0x69402c, 0x875438, 0x97633f, 0x9c6235, 0xb07645, 0xc17a44]
  g.surface = surface.wood
  for (const s of [-1, 1]) {
    for (let i = 0; i < steps; i++) {
      const z = ends(i),
        next = ends(i + 1)
      for (let j = 0; j < 6; j++) {
        const p = hull(z, j / 6, s),
          q = hull(next, j / 6, s)
        const b = hull(next, (j + 1) / 6, s),
          a = hull(z, (j + 1) / 6, s)
        const inner = ([x, y, z]: Vec): Vec => [x - s * 0.034, y + 0.006, z]
        g.quad(p, q, b, a, [0x302b2a, 0x643323, 0x863e2a, 0x184b66, seaBlue, white][j])
        g.quad(inner(p), inner(q), inner(b), inner(a), pine[j])
        g.strut(p, q, 0.009, j === 5 ? teal : 0x43251c)
        if (i % 3 === 2) g.strut(inner(p), inner(a), 0.024, 0x69391e)
      }
      const u = edge(z, s),
        v = edge(next, s)
      g.strut(u, v, 0.039, 0x432c24)
      g.strut([u[0], u[1] + 0.029, z], [v[0], v[1] + 0.029, next], 0.032, teal)
      if (z < -1.51 || z > 1.45) g.quad([0, u[1], z], u, v, [0, v[1], next], i % 2 ? 0xa86642 : 0xad6e46)
      if (s === 1) g.quad(hull(z, 0, -1), hull(z, 0, 1), hull(next, 0, 1), hull(next, 0, -1), 0x6a462f)
    }
  }
  for (const i of [0, steps]) {
    const z = ends(i)
    for (let j = 0; j < 6; j++)
      g.quad(
        hull(z, j / 6, -1),
        hull(z, j / 6, 1),
        hull(z, (j + 1) / 6, 1),
        hull(z, (j + 1) / 6, -1),
        j < 4 ? seaBlue : oak
      )
  }
  // Lay a level footwell, then lift and narrow its boards against the
  // planks where the keel rises into the forward locker.
  function floor(i: number) {
    const z = ends(i)
    const bottom = hull(z, 0, 1)[1]
    const y = Math.max(-0.416, bottom + 0.044)
    const line = (6 * (y - 0.025 - bottom)) / (edge(z, 1)[1] - bottom)
    const level = Math.floor(line)
    const lo = hull(z, level / 6, 1)[0],
      hi = hull(z, (level + 1) / 6, 1)[0]
    const width = Math.min(0.53, lo + (hi - lo) * (line - level) - 0.041)
    return (board: number, side: number, sink = 0): Vec => [((board + side * 0.478) * width) / 3.5, y - sink, z]
  }
  for (let step = 2; step < 20; step++) {
    const a = floor(step),
      b = floor(step + 1)
    for (let i = -3; i <= 3; i++) {
      g.quad(a(i, -1), b(i, -1), b(i, 1), a(i, 1), i % 2 ? 0x875234 : 0x985e3f)
      for (const s of [-1, 1]) g.quad(a(i, s), b(i, s), b(i, s, 0.025), a(i, s, 0.025), 0x533321)
    }
  }
  // The triangular wooden bulkheads keep the dry locker separate from
  // the footwell. Their inside faces are visible from the bow camera.
  for (const d of [ends(2), ends(20)]) {
    for (let i = 0; i < 6; i++)
      g.quad(
        hull(d, i / 6, 1),
        hull(d, i / 6, -1),
        hull(d, (i + 1) / 6, -1),
        hull(d, (i + 1) / 6, 1),
        i % 2 ? 0x7d4a2d : 0x865131
      )
  }
  for (const z of [-1.141, 0, 1.09]) {
    const w = Math.min(Math.abs(edge(z + 0.146, -1)[0]), Math.abs(edge(z - 0.146, 1)[0])) * 2
    g.box(0, -0.045, z, w, 0.09, 0.323, 0x915132, true)
    for (let i = -1; i <= 1; i++) g.box(0, 0.002, z + i * 0.106, w, 0.011, 0.1, i ? 0xb9844d : 0xc38d5f)
    for (const s of [-1, 1]) {
      g.box(0.394 * s, -0.244, z, 0.06, 0.346, 0.229, 0x6f402a)
      for (const d of [-1, 1])
        lathe(
          g,
          (w / 2 - 0.117) * s,
          z + 0.117 * d,
          [
            [0.004, 0.016],
            [0.012, 0.013],
            [0.012, 0],
          ],
          ink,
          8
        )
    }
  }
  g.box(0, -0.405, -0.697, 0.852, 0.049, 0.309, 0x755742)
  g.box(0, -0.334, -0.855, 0.852, 0.129, 0.041, 0x77402c)
  g.surface = surface.metal
  for (const s of [-1, 1] as const) {
    const l = oarlock(s)
    g.box(l.x, 0.112, l.z, 0.213, 0.049, 0.19, ink)
    g.box(l.x, 0.13, l.z, 0.032, 0.066, 0.042, 0x899190)
    for (const k of [-1, 1]) g.box(l.x, l.y + 0.006, l.z + 0.037 * k, 0.028, 0.057, 0.014, 0x909491)
    g.box(l.x, 0.133, l.z, 0.029, 0.012, 0.098, 0xbda381)
    for (const z of [-1.44, 0.835]) {
      const [x, y] = edge(z, s)
      g.box(x, y + 0.094, z, 0.039, 0.096, 0.051, z < 0 ? white : ink)
      g.box(x, y + 0.138, z, 0.073, 0.035, 0.189, ink)
    }
  }
  // A worn canvas float, the painter coiled on the bow, and a bailer.
  g.surface = surface.canvas
  for (let i = 0; i < 40; i++) {
    const p = (j: number, k: number): Vec => {
      const u = (j * Math.PI) / 20,
        v = (k * Math.PI) / 5
      const r = 0.262 + 0.059 * Math.cos(v)
      return [r * Math.sin(u), 0.051 + 0.043 * Math.sin(v), -1.228 + r * Math.cos(u)]
    }
    for (let k = 0; k < 10; k++)
      g.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), (i + 2) % 10 < 4 ? white : 0xd54d1d)
  }
  // The bow camera looks straight down the painter, close enough to
  // resolve the round section and light rolling along a twisted strand.
  g.surface = surface.canvas
  function loop(i: number, j: number): Vec {
    const theta = i * 0.137
    const radius = 0.019 + 0.00432 * theta
    const phase = (j * Math.PI) / 4
    const cord = 0.0129 + 0.00094 * Math.sin(74 * radius + theta * 6.7 + phase * 3)
    const r = radius + cord * Math.cos(phase)
    const z = 1.782 + r * Math.sin(theta)
    return [r * Math.cos(theta) - 0.032, edge(z, 1)[1] + 0.016 + cord * Math.sin(phase), z]
  }
  const colours = [0xc9a471, 0xd5b282, rope, 0xcfa975]
  for (let i = 0; i < 233; i++)
    for (let j = 0; j < 8; j++) {
      const colour = colours[Math.floor((i * 0.419 + 3 * j) % 4)]
      g.quad(loop(i, j), loop(i, j + 1), loop(i + 1, j + 1), loop(i + 1, j), colour)
    }
  g.surface = surface.metal
  lathe(
    g,
    0.267,
    0.56,
    [
      [-0.416, 0],
      [-0.409, 0.098],
      [-0.222, 0.137],
      [-0.198, 0.149],
      [-0.194, 0.126],
      [-0.396, 0.09],
      [-0.396, 0],
    ],
    0xb5b18f,
    13
  )
}
function blade(material: T.Material, parent: T.Group) {
  const g = new Batch()
  g.surface = surface.wood
  lathe(
    g,
    0,
    0,
    [
      [-1.661, 0.012],
      [-1.361, 0.027],
      [-0.066, 0.026],
      [0.073, 0.022],
      [0.482, 0.025],
      [0.511, 0.019],
      [0.654, 0.019],
      [0.666, 0.013],
      [0.666, 0],
    ],
    0xe3b470,
    12
  )
  g.surface = surface.canvas
  lathe(
    g,
    0,
    0,
    [
      [-0.091, 0.028],
      [0.076, 0.028],
      [0.076, 0],
    ],
    0x303a3e,
    12
  )
  g.surface = surface.wood
  const widths = [
    [-1.891, 0.066],
    [-1.876, 0.088],
    [-1.749, 0.092],
    [-1.691, 0.089],
    [-1.627, 0.082],
    [-1.41, 0.054],
    [-1.302, 0.023],
  ]
  for (let i = 0; i < widths.length - 1; i++) {
    const [y, a] = widths[i],
      [q, b] = widths[i + 1]
    const c = [seaBlue, seaBlue, white, teal, 0xc99454, 0xe3b470][i]
    for (const k of [-1, 1]) {
      g.quad([-a, y, 0.013 * k], [a, y, 0.013 * k], [b, q, 0.013 * k], [-b, q, 0.013 * k], c)
      g.quad([k * a, y, 0.013], [b * k, q, 0.013], [b * k, q, -0.013], [a * k, y, -0.013], 0x835529)
    }
  }
  return g.emit(parent, material, 'Ramă cu manșon')
}
function plate(fleet: T.Group, side: number, map: T.Texture) {
  const face = new T.Mesh(new T.PlaneGeometry(0.536, 0.122), new T.MeshStandardMaterial({ map, roughness: 0.7 }))
  face.position.set(0.713 * side, 0.026, 0.754)
  face.rotation.y = side * (Math.PI / 2 - 0.216)
  face.rotateX(-0.248)
  fleet.add(face)
}

/** One wooden skiff with its lettering and a pair of sculls. */
export function skiffModel(
  parent: T.Object3D,
  material: T.Material,
  name: string,
  letters: string,
  paint = '#175073'
) {
  const root = new T.Group()
  root.name = name
  parent.add(root)
  const g = new Batch()
  skiff(g)
  g.emit(root, material, 'Barcă de lemn')
  const board = document.createElement('canvas')
  board.width = 512
  board.height = 112
  const ctx = atlasInk(board)
  ctx.fillStyle = paint
  ctx.fillRect(0, 0, 512, 112)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#f9ebce'
  ctx.font = '900 95px Barlow, sans-serif'
  ctx.fillText(letters, 256, 88, 465)
  const pennant = new T.CanvasTexture(board)
  pennant.colorSpace = T.SRGBColorSpace
  for (const s of [-1, 1]) plate(root, s, pennant)
  const crossbar = new T.Matrix4(),
    x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3()
  const handles = [-1, 1].map(() => blade(material, root))
  const row = (row: RowPose) => {
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        l = oarlock(s),
        p = rowGrip(s, row),
        handle = handles[i]
      handle.position.set(l.x, l.y, l.z)
      y.set(p.x - l.x, p.y - l.y, p.z - l.z).normalize()
      z.set(0, 1, 0).cross(y).normalize()
      x.crossVectors(y, z).normalize()
      handle.quaternion.setFromRotationMatrix(crossbar.makeBasis(x, y, z))
      const recovery = clamp(Math.sin(((row.phase - 0.45) / 0.55) * Math.PI) * 1.32, 0, 1)
      handle.rotateY(-s * (0.22 + 1.09 * recovery))
    }
  }
  return { root, row }
}
export function rowingBoat(parent: T.Object3D, material: T.Material) {
  const { root, row } = skiffModel(parent, material, 'Baza nautică · B.T.T. 14', 'B.T.T.   14')
  return (game: Simulation) => {
    const w = game.life.aquatics
    root.visible = !!(w.boat && w.region)
    if (!root.visible) return
    const frame = boatFrame(game)
    root.position.set(frame.x, frame.y, frame.z)
    root.rotation.copy(frame.rotation)
    row(w.row)
  }
}

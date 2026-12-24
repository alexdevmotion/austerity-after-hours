import type * as T from 'three'
import { cartSize, horseStride, type Cart } from '../../borgo/carter.ts'
import { craft } from '../../borgo/folk.ts'
import { FarmRig, random, smooth, tau, type Joint, type P } from '../../models/farm/rig.ts'
import { makePerson } from '../../models/people.ts'
import type { Simulation } from '../../simulation.ts'
import { sitOnRoad } from '../carpati/grade.ts'
import { horse } from './horse.ts'

const plank = [0x8a6a44, 0x7b5c3a, 0x967550, 0x6f5335],
  green = 0x3f5f4a,
  iron = 0x3a3a38,
  rubber = 0x1e1e1e,
  red = 0xb8201a
const wheel = 0.31

/** Six flat faces between two lots of four corners. */
function hull(f: FarmRig, a: readonly P[], b: readonly P[], colour: number, gloss = 0.03) {
  const face = (p: P, q: P, r: P, s: P) =>
    f.patch(
      (u, v) =>
        [0, 1, 2].map(
          (i) => (p[i] * (1 - u) + q[i] * u) * (1 - v) + (s[i] * (1 - u) + r[i] * u) * v
        ) as unknown as P,
      colour,
      1,
      1,
      gloss,
      false
    )
  for (let i = 0; i < 4; i++) face(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i])
  face(a[0], a[1], a[2], a[3])
  face(b[3], b[2], b[1], b[0])
}
function beam(
  f: FarmRig,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  colour: number,
  gloss = 0.03
) {
  const at = (dz: number): P[] => [
    [x - w / 2, y - h / 2, z + dz],
    [x + w / 2, y - h / 2, z + dz],
    [x + w / 2, y + h / 2, z + dz],
    [x - w / 2, y + h / 2, z + dz],
  ]
  hull(f, at(-d / 2), at(d / 2), colour, gloss)
}

/** The cart rides on a scrapped car axle, like every other one by 1989.
 * The horse stands ahead of it on −Z; the origin is the middle of both. */
function rig(load: Cart['route']['load'], seed: number) {
  const f = new FarmRig(),
    rng = random(seed * 4421 + 17)
  const frame = f.joint('Căruță', [0, 0, 0])
  const front = -0.35,
    back = 2.9,
    mid = (front + back) / 2
  f.skin = frame
  for (let i = 0; i < 5; i++) beam(f, -0.44 + i * 0.22, 0.62, mid, 0.21, 0.045, back - front, plank[i % 4])
  for (const z of [0.35, 2.1]) beam(f, 0, 0.5, z, 1.2, 0.09, 0.12, plank[1])
  beam(f, 0, 0.53, mid, 0.12, 0.1, back - front, plank[3])
  for (const s of [-1, 1]) {
    // Three flared boards a side, the middle one painted.
    for (let i = 0; i < 3; i++) {
      const y = 0.68 + i * 0.2,
        x = s * (0.58 + i * 0.075)
      const board = (z: number): P[] => [
        [x, y - 0.09, z],
        [x + s * 0.035, y - 0.09, z],
        [x + s * 0.1, y + 0.09, z],
        [x + s * 0.065, y + 0.09, z],
      ]
      hull(f, board(front - 0.05), board(back + 0.05), i === 1 ? green : plank[(i + 2) % 4])
    }
    for (const z of [front + 0.2, mid, back - 0.2])
      f.tube(
        [
          [s * 0.56, 0.5, z],
          [s * 0.84, 1.28, z],
        ],
        0.03,
        plank[3]
      )
    // Shafts, traces and the reins.
    f.tube(
      [
        [s * 0.4, 0.55, front],
        [s * 0.42, 0.7, front - 0.7],
        [s * 0.37, 0.98, front - 1.9],
        [s * 0.34, 1.06, front - 2.35],
      ],
      0.036,
      plank[0],
      0.028
    )
    f.tube(
      [
        [s * 0.08, 1.3, 0.1],
        [s * 0.16, 1.42, -0.8],
        [s * 0.15, 1.5, -1.6],
        [s * 0.09, 1.43, -2.72],
      ],
      0.008,
      0x2c1f17,
      0.008,
      4
    )
    f.oval([s * 0.66, 0.78, back + 0.09], [0.045, 0.045, 0.02], red, 10, 0.9)
  }
  for (const z of [front, back])
    for (let i = 0; i < 3; i++)
      beam(f, 0, 0.7 + i * 0.19, z, 1.18 + i * 0.13, 0.16, 0.035, i === 1 ? green : plank[i])
  beam(f, 0, 0.55, back + 0.08, 0.5, 0.12, 0.012, 0xd9b53a, 0.2)
  beam(f, 0, 1.06, 0.14, 1.36, 0.05, 0.34, plank[2])
  for (const s of [-1, 1]) beam(f, s * 0.62, 0.86, 0.14, 0.05, 0.38, 0.3, plank[3])

  const axles: Joint[] = []
  for (const z of [0.35, 2.1]) {
    const axle = f.joint('Osie ' + z, [0, wheel, z], frame)
    axles.push(axle)
    f.skin = axle
    f.tube(
      [
        [-0.72, wheel, z],
        [0.72, wheel, z],
      ],
      0.035,
      iron
    )
    for (const s of [-1, 1]) {
      const x = s * 0.74
      const ring = (r: number, u: number): ((k: number) => P) => {
        return (k) => [x + s * u, wheel + Math.sin(k * tau) * r, z + Math.cos(k * tau) * r]
      }
      const profile: [number, number, number, number][] = [
        [0.0, 0.05, 0xb9b4a2, 0.3],
        [0.05, 0.075, 0xb9b4a2, 0.3],
        [0.1, 0.045, 0xa7a290, 0.2],
        [0.17, 0.05, 0xb9b4a2, 0.2],
        [0.19, 0.06, rubber, 0.05],
        [0.28, 0.075, rubber, 0.05],
        [wheel, 0.045, rubber, 0.03],
        [wheel, -0.055, rubber, 0.03],
        [0.27, -0.08, rubber, 0.05],
        [0.0, -0.06, iron, 0.05],
      ]
      for (let i = 1; i < profile.length; i++) {
        const [r0, u0] = profile[i - 1],
          [r1, u1, colour, gloss] = profile[i]
        const a = ring(r0, u0),
          b = ring(r1, u1)
        f.patch(
          (u, v) => {
            const p = a(u),
              q = b(u)
            return [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v, p[2] + (q[2] - p[2]) * v]
          },
          (p, u) => (colour !== rubber && Math.floor(u * 10) % 2 ? 0x8f8a79 : colour),
          20,
          1,
          gloss
        )
      }
    }
  }

  f.skin = frame
  if (load === 'hay') {
    const heap = (u: number, v: number): P => {
      const a = u * tau,
        w = Math.sin(Math.PI * smooth(v, 0, 1) * 0.94 + 0.09)
      const r = 1 + 0.07 * Math.sin(a * 5 + v * 21) + 0.05 * Math.sin(a * 11 - v * 33)
      const y = Math.sin(a)
      return [
        Math.cos(a) * (0.74 + 0.4 * Math.max(0, y + 0.3)) * w * r,
        1.15 + (y > 0 ? 0.95 : 0.45) * y * w * r,
        0.55 + 2.5 * v,
      ]
    }
    f.patch(heap, (p, u, v) => (Math.sin(u * 61 + v * 47) > 0.1 ? 0x8f7a45 : 0x7d6938), 30, 22, 0.01)
    for (let i = 0; i < 900; i++) {
      const u = rng() * 0.62 - 0.06,
        v = 0.04 + 0.92 * rng()
      const p = heap(u, v)
      const nx = Math.cos(u * tau),
        ny = Math.sin(u * tau)
      const a = rng() * tau,
        l = 0.1 + 0.16 * rng()
      const dx = Math.cos(a) * l * 0.5,
        dz = Math.sin(a) * l
      f.tuft(
        [p[0] + nx * 0.01, p[1] + ny * 0.02, p[2]],
        [p[0] + nx * 0.012 + 0.014, p[1] + ny * 0.02 + 0.012, p[2] + 0.012],
        [p[0] + dx + nx * 0.07, p[1] - Math.abs(dx) * 0.5 + ny * 0.06 - 0.03, p[2] + dz],
        rng() > 0.4 ? 0xa58f58 : 0x7f6b3a,
        [nx, ny, 0]
      )
    }
    // The pole that ties the load down.
    f.tube(
      [
        [0, 1.86, 0.35],
        [0.02, 2.06, 1.7],
        [0, 1.84, 3.25],
      ],
      0.032,
      plank[0]
    )
  } else {
    // A long six-sided crate, straw under it and rope across the lid.
    const outline: [number, number][] = [
      [-0.17, 0.62],
      [-0.33, 1.12],
      [-0.2, 2.72],
      [0.2, 2.72],
      [0.33, 1.12],
      [0.17, 0.62],
    ]
    const wood = 0x4c2f1f
    for (const [low, high, grow, colour] of [
      [1.08, 1.4, 0, wood],
      [1.4, 1.45, 0.035, 0x5b3a27],
      [1.45, 1.49, -0.03, wood],
    ] as const)
      for (let i = 0; i < 6; i++) {
        const point = (k: number, y: number): P => {
          const [x, z] = outline[k % 6]
          return [x + Math.sign(x) * grow, y, z + (z < 1 ? -grow : z > 2 ? grow : 0)]
        }
        f.patch(
          (u, v) => {
            const p = point(i, low + (high - low) * v),
              q = point(i + 1, low + (high - low) * v)
            return [p[0] + (q[0] - p[0]) * u, p[1], p[2] + (q[2] - p[2]) * u]
          },
          colour,
          1,
          1,
          0.4,
          false
        )
        const c: P = [0, high, 1.6]
        f.patch(
          (u, v) => {
            const p = point(i, high),
              q = point(i + 1, high)
            return [0, 1, 2].map((k) => (p[k] + (q[k] - p[k]) * u) * (1 - v) + c[k] * v) as unknown as P
          },
          colour,
          1,
          1,
          0.4,
          false
        )
      }
    for (const z of [1.0, 2.2]) {
      const r = z < 1.5 ? 0.38 : 0.31
      f.tube(
        [
          [-0.8, 1.1, z],
          [-r, 1.43, z],
          [0, 1.515, z],
          [r, 1.43, z],
          [0.8, 1.1, z],
        ],
        0.014,
        0xb59a6a
      )
    }
    beam(f, 0, 0.98, 1.6, 1.26, 0.05, 2.5, 0x7d6938)
    for (let i = 0; i < 700; i++) {
      const x = (rng() - 0.5) * 1.16,
        z = 0.5 + 2.3 * rng(),
        a = rng() * tau,
        l = 0.12 + 0.14 * rng()
      f.tuft(
        [x, 0.98 + 0.08 * rng(), z],
        [x + 0.015, 1.0, z + 0.015],
        [x + Math.cos(a) * l, 1.06 + 0.1 * rng(), z + Math.sin(a) * l],
        0x94803f,
        [0, 1, 0]
      )
    }
  }
  const walk = horse(f, frame, -1.62, seed)
  const root = f.finish(load === 'hay' ? 'Căruță cu fîn' : 'Căruță cu ladă', cartSize.w, cartSize.d + 0.4)
  return { root, axles, walk }
}

/** Both carts and the men who drive them, each made on first sight. */
export function carts(root: T.Group) {
  const seen = new Map<Cart, ReturnType<typeof rig> & { man: ReturnType<typeof makePerson>; pace: number }>()
  return (g: Simulation, eye: T.Vector3) => {
    g.life.residents.carter.carts.forEach((c, i) => {
      let v = seen.get(c)
      const range = Math.hypot(c.x - eye.x, c.z - eye.z)
      const shown = !!c.body?.active && range < 170
      if (!v) {
        if (!shown) return
        const parts = rig(c.route.load, i + 3)
        const man = makePerson('citizen', i ? 31 : 6, 'farmer')
        man.root.name = craft.carter
        man.root.position.set(0, 0.62, 0.02)
        man.root.rotation.y = 0
        parts.root.add(man.root)
        root.add(parts.root)
        seen.set(c, (v = { ...parts, man, pace: 0 }))
      }
      v.root.visible = shown
      if (!shown) return
      sitOnRoad(v.root, { x: c.x, z: c.z, yaw: c.yaw, ...cartSize }, 0.012)
      v.pace += (smooth(c.speed, 0.05, 0.9) - v.pace) * 0.08
      v.walk(c.travelled / horseStride, v.pace, g.time)
      for (const axle of v.axles) axle.rotation.x = -c.travelled / wheel
      if (range < 60) v.man.animate(g.time + i * 3, 0, false, false, 0, { audience: true })
    })
  }
}

import * as T from 'three'
import { inside } from '../../../carpati/places.ts'
import { elevation, trailStop } from '../../../carpati/terrain.ts'
import { random } from '../../../city/atlas.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { lathe, turn } from '../../../city/litoral/shape.ts'
import type { Simulation } from '../../../simulation.ts'
import { vapour } from '../../life/vapour.ts'
import { art } from './art.ts'
import { cup } from './comforts.ts'
import { blue, bone, dark, iron, red } from './fixtures.ts'
import { bake, halo, lanterns } from './lamps.ts'
import type { Lot } from './lots.ts'

const ground = elevation(trailStop.x, trailStop.z)
const ring = inside(trailStop, -1.78, -3.68, Math.PI)
const seat = inside(trailStop, -3.307, -2.899, -1.915)
const brass = 0xb78338,
  nickel = 0xbfb8a4

function frame(g: Batch, p: typeof trailStop) {
  return g.frame(p.x, p.z, p.yaw)
}

/** Uneven windbreak stones around a flat slab, with a stony ring left
 * behind once the rescue team has accompanied both walkers home. */
function clearing(lot: Lot) {
  lot(
    'Poteca / vatră',
    ring,
    ground,
    (g, f) => {
      const rnd = random(57)
      function rock(x: number, z: number, r: number, h: number, tint: number) {
        const points: Vec[] = [],
          top: Vec[] = []
        const peak: Vec = [x, h, z]
        for (let j = 0; j < 7; j++) {
          const a = (turn * (j + rnd() * 0.266)) / 7
          const dx = r * Math.sin(a) * (0.8 + rnd() * 0.26),
            dz = r * Math.cos(a) * (0.76 + rnd() * 0.21)
          const size = 0.43 + rnd() * 0.365
          points.push([x + dx, -0.056, z + dz])
          top.push([x + dx * size + 0.06 * r, h * (0.56 + 0.404 * rnd()), z + dz * size])
        }
        for (let j = 0; j < 7; j++) {
          const i = (j + 1) % 7
          g.quad(points[j], points[i], top[i], top[j], tint, undefined, 0.62 + 0.29 * rnd())
          g.quad(top[j], top[i], peak, peak, tint)
        }
        g.pool(x, z, r * 3.4, r * 3.12)
      }
      g.surface = surface.render
      lathe(
        g,
        0,
        0,
        [
          [-0.073, 0.519],
          [0.057, 0.513],
          [0.128, 0.304],
          [0.128, 0],
        ],
        0x625e52
      )
      for (let i = 0; i < 13; i++) {
        const a = (i * turn) / 13
        rock(
          0.532 * Math.sin(a),
          0.521 * Math.cos(a),
          0.164 + 0.079 * rnd(),
          0.132 + 0.126 * rnd(),
          [0x978672, 0x676863, 0x656055, 0x918b77][i % 4]
        )
      }
      g.pool(0, 0, 1.947, 1.784)
      g.solid(0, 0, 1.136, 1.118, 0.22)
      f.surface = surface.canvas
      for (let i = 0; i < 49; i++) {
        const a = (i * turn) / 49,
          r = 0.861 + 1.11 * rnd()
        const x = r * Math.cos(a),
          z = r * Math.sin(a)
        const w = 0.061 + 0.127 * rnd(),
          h = 0.089 + 0.134 * rnd()
        for (const d of [a, a + 1.57]) {
          const u = Math.cos(d) * w,
            v = Math.sin(d) * w
          f.quad(
            [x - u, -0.004, z - v],
            [x + u, -0.004, z + v],
            [x + u - 0.047, h, z + v],
            [x - u - 0.047, h, z - v],
            0xf4dd9d,
            art.foliage
          )
        }
      }
      // A sawn spruce, propped clear of the damp earth at both ends.
      frame(g, seat)
      frame(f, seat)
      for (const x of [-0.853, 0.76]) rock(x, 0, 0.319, 0.194, 0x766c61)
      g.surface = surface.wood
      const radial = (x: number, k: number, r: number): Vec => [
        x,
        0.275 + r * Math.cos((k * turn) / 12),
        r * Math.sin((k * turn) / 12),
      ]
      for (let i = 0; i < 12; i++) {
        g.quad(
          radial(-1.165, i, 0.218),
          radial(-1.165, i + 1, 0.218),
          radial(1.165, i + 1, 0.218),
          radial(1.165, i, 0.218),
          i % 3 ? 0x624837 : 0x49372b
        )
        for (const s of [-1, 1]) {
          const x = 1.165 * s,
            cap = radial(x, 0, 0)
          g.quad(radial(x, i, 0.22), radial(x, i + 1, 0.22), cap, cap, 0xc48e56)
          for (const h of [0.082, 0.16]) {
            f.quad(
              radial(x + s * 0.002, i, h),
              radial(x + s * 0.002, i + 1, h),
              radial(x + s * 0.002, i + 1, h + 0.015),
              radial(x + s * 0.002, i, h + 0.015),
              0x926031
            )
          }
        }
      }
      g.pool(0, 0, 2.994, 1.476)
      g.solid(0, 0, 2.315, 0.517, 0.479, 'wood')
      // Small outcrop to rest the other framed knapsack on. Both supports
      // stay clear of the main trail and of the two actors' marks.
      frame(g, trailStop)
      rock(0.658, 3.019, 0.518, 0.318, 0x917d69)
      rock(1.144, 3.151, 0.321, 0.206, 0x675e51)
      g.solid(0.751, 3.064, 0.989, 0.692, 0.223)
    },
    47,
    141
  )
}

function bedroll(g: Batch, y: number, colour: number) {
  const p = (u: number, k: number, r: number): Vec => [
    u,
    y + r * Math.cos((k * turn) / 12),
    -0.028 + r * Math.sin((k * turn) / 12),
  ]
  g.surface = surface.canvas
  for (let i = 0; i < 12; i++) {
    const s = i + 1
    g.quad(p(-0.39, i, 0.136), p(-0.39, s, 0.136), p(0.39, s, 0.136), p(0.39, i, 0.136), colour)
    for (const a of [-1, 1]) {
      const x = 0.39 * a
      g.quad(p(x, i, 0.136), p(x, s, 0.136), p(x, s, 0), p(x, s, 0), colour)
      g.strut(p(x * 1.013, i, 0.126 - i * 0.007), p(x * 1.013, s, 0.126 - s * 0.007), 0.006, 0xd3c499)
      const u = 0.162 * a
      g.quad(p(u - 0.021, i, 0.139), p(u - 0.021, s, 0.139), p(u + 0.021, s, 0.139), p(u + 0.021, i, 0.139), dark)
    }
  }
}

function pack(g: Batch, x: number, z: number, y: number, turn: number, colour: number, blanket: number) {
  frame(g, inside(trailStop, x, -z, turn))
  g.surface = surface.canvas
  function pouch(w: number, d: number, u: number, v: number, h: number, lift: number, tint: number) {
    const top = y + lift + h,
      low = y + lift
    const edge = (k: number, r: number, b: number): Vec => {
      const a = k * Math.PI * 0.25
      return [
        u + w * r * Math.max(-1, Math.min(1, Math.cos(a) * 1.269)),
        b,
        v + d * r * Math.max(-1, Math.min(1, Math.sin(a) * 1.27)),
      ]
    }
    for (let i = 0; i < 8; i++) {
      const k = i + 1,
        cap: Vec = [u, top, v]
      g.quad(edge(i, 0.86, low), edge(i, 1, top - 0.09), edge(k, 1, top - 0.09), edge(k, 0.86, low), tint)
      g.quad(edge(i, 1, top - 0.09), edge(i, 0.895, top), edge(k, 0.895, top), edge(k, 1, top - 0.09), tint)
      g.quad(edge(i, 0.895, top), cap, cap, edge(k, 0.895, top), tint)
    }
  }
  // Aluminium frame and lash points show around the sewn canvas pockets.
  pouch(0.235, 0.163, 0, 0, 0.617, 0.041, colour)
  pouch(0.131, 0.067, 0, 0.175, 0.237, 0.108, colour)
  for (const s of [-1, 1]) {
    const u = s * 0.173
    g.strut([u, y + 0.021, -0.177], [u, y + 0.768, -0.212], 0.019, nickel)
    g.strut([u, y + 0.035, -0.193], [u, y + 0.035, 0.093], 0.016, nickel)
    pouch(0.084, 0.114, s * 0.234, 0.027, 0.337, 0.064, colour)
    g.box(s * 0.238, y + 0.321, 0.147, 0.044, 0.127, 0.014, 0x65472f)
    g.box(u, y + 0.397, 0.155, 0.05, 0.488, 0.018, 0x593b2b)
    g.box(u, y + 0.382, 0.172, 0.058, 0.044, 0.018, brass)
    g.box(u, y + 0.382, 0.185, 0.032, 0.02, 0.01, dark)
  }
  g.box(0, y + 0.706, -0.205, 0.365, 0.039, 0.037, nickel)
  g.box(0, y + 0.533, 0.169, 0.305, 0.167, 0.033, colour, true)
  g.box(0, y + 0.253, 0.243, 0.253, 0.061, 0.025, 0x574735)
  g.panel(0, y + 0.515, 0.188, 0.129, 0.086, art.ensign)
  for (const s of [-1, 1]) {
    g.strut([s * 0.099, y + 0.655, -0.177], [s * 0.066, y + 0.74, -0.191], 0.014, 0x71442d)
    g.strut([s * 0.195, y + 0.42, -0.106], [s * 0.24, y + 0.28, -0.183], 0.013, 0x573921)
    g.strut([s * 0.24, y + 0.28, -0.183], [s * 0.194, y + 0.036, -0.119], 0.013, 0x573921)
  }
  g.box(0, y + 0.741, -0.191, 0.148, 0.029, 0.035, 0x65402c, true)
  bedroll(g, y + 0.765, blanket)
}

function thermos(g: Batch, x: number, z: number) {
  g.surface = surface.canvas
  lathe(
    g,
    x,
    z,
    [
      [0.492, 0.071],
      [0.53, 0.095],
      [0.838, 0.094],
      [0.879, 0.052],
    ],
    0xb2382a,
    14
  )
  const p = (i: number, h: number): Vec => [
    x + 0.097 * Math.sin((i * turn) / 16),
    h,
    z + 0.097 * Math.cos((i * turn) / 16),
  ]
  const [u, v, w, d] = art.flask
  for (let i = 0; i < 16; i++)
    g.quad(p(i, 0.537), p(i + 1, 0.537), p(i + 1, 0.826), p(i, 0.826), 0xffffff, [
      u + ((i % 4) * (w - 5)) / 4,
      v,
      (w - 5) / 4 + 5,
      d,
    ])
  lathe(
    g,
    x,
    z,
    [
      [0.49, 0.082],
      [0.509, 0.097],
      [0.539, 0.097],
    ],
    nickel,
    14
  )
  lathe(
    g,
    x,
    z,
    [
      [0.826, 0.097],
      [0.842, 0.097],
      [0.879, 0.061],
      [0.88, 0.059],
    ],
    nickel,
    14
  )
  lathe(
    g,
    x,
    z,
    [
      [0.868, 0.055],
      [0.871, 0.074],
      [0.938, 0.067],
      [0.941, 0],
    ],
    0x772821,
    14
  )
  g.strut([x + 0.081, 0.799, z], [x + 0.146, 0.782, z], 0.015, dark)
  g.strut([x + 0.146, 0.782, z], [x + 0.146, 0.597, z], 0.016, dark)
  g.strut([x + 0.146, 0.597, z], [x + 0.08, 0.58, z], 0.015, dark)
}

function logSeat(g: Batch) {
  frame(g, seat)
  // The map follows the sawn log. Keep the four folded leaves joined by
  // cancelling the sampling margin at each internal edge of the atlas.
  const [u, v, w, d] = art.route
  const p = (i: number, x: number): Vec => [x, 0.498 - i * i * 0.021 + (x > 0.84 ? 0.016 : 0), i * 0.088]
  for (let i = -2; i < 2; i++)
    for (const x of [0.637, 0.841]) {
      const right = x + 0.204
      g.quad(p(i + 1, x), p(i + 1, right), p(i, right), p(i, x), bone, [
        u + (x > 0.84 ? (w - 5) / 2 : 0),
        v + ((i + 2) * (d - 5)) / 4,
        (w - 5) / 2 + 5,
        (d - 5) / 4 + 5,
      ])
    }
  lathe(
    g,
    0.871,
    0,
    [
      [0.519, 0.064],
      [0.54, 0.064],
      [0.542, 0],
    ],
    dark,
    12
  )
  lathe(
    g,
    0.871,
    0,
    [
      [0.543, 0.052],
      [0.543, 0],
    ],
    bone,
    12
  )
  g.strut([0.871, 0.546, 0], [0.895, 0.546, -0.034], 0.008, red)
  g.strut([0.871, 0.546, 0], [0.847, 0.546, 0.034], 0.008, iron)
  thermos(g, 0.411, 0)
  cup(g, 0.113, 0.491, 0, bone)
  cup(g, -0.127, 0.491, -0.026, blue)
  const at = (x: number, k: number, r: number): Vec => [
    x,
    0.275 + r * Math.cos((Math.PI * k) / 9),
    r * Math.sin((Math.PI * k) / 9),
  ]
  g.surface = surface.textile
  for (let i = -4; i < 5; i++) {
    g.quad(
      at(-1.093, i, 0.231),
      at(-1.093, i + 1, 0.231),
      at(-0.334, i + 1, 0.231),
      at(-0.334, i, 0.231),
      0xb73228
    )
    for (const x of [-1.017, -0.445]) {
      g.quad(at(x, i, 0.234), at(x, i + 1, 0.234), at(x + 0.058, i + 1, 0.234), at(x + 0.058, i, 0.234), bone)
    }
  }
}

/** Brass pressure stove with three folding legs, windscreen and enamel pot. */
function primus(g: Batch) {
  frame(g, ring)
  g.surface = surface.canvas
  lathe(
    g,
    0,
    0,
    [
      [0.163, 0.09],
      [0.188, 0.141],
      [0.256, 0.135],
      [0.287, 0.092],
      [0.311, 0.038],
      [0.311, 0],
    ],
    brass,
    16
  )
  lathe(
    g,
    0,
    0,
    [
      [0.191, 0.142],
      [0.202, 0.142],
    ],
    0xdeb461,
    16
  )
  lathe(
    g,
    0,
    0,
    [
      [0.305, 0.03],
      [0.343, 0.029],
      [0.365, 0.069],
      [0.387, 0.07],
    ],
    dark
  )
  lathe(
    g,
    0.068,
    0.054,
    [
      [0.27, 0.022],
      [0.291, 0.032],
      [0.311, 0.027],
      [0.313, 0],
    ],
    0xdab65e,
    8
  )
  g.strut([-0.052, 0.234, 0.118], [-0.117, 0.236, 0.227], 0.019, brass)
  g.strut([-0.117, 0.236, 0.227], [-0.129, 0.237, 0.241], 0.032, dark)
  for (let j = 0; j < 3; j++) {
    const angle = (j * turn) / 3 + 0.517
    const p = (h: number, r: number): Vec => [r * Math.sin(angle), h, r * Math.cos(angle)]
    g.strut(p(0.131, 0.205), p(0.211, 0.149), 0.015, brass)
    g.strut(p(0.189, 0.15), p(0.436, 0.15), 0.012, iron)
    g.strut(p(0.436, 0.15), p(0.446, 0.069), 0.012, iron)
  }
  lathe(
    g,
    0,
    0,
    [
      [0.443, 0],
      [0.447, 0.127],
      [0.491, 0.168],
      [0.622, 0.171],
      [0.649, 0.16],
    ],
    0xb62e1e,
    16
  )
  lathe(
    g,
    0,
    0,
    [
      [0.593, 0.171],
      [0.607, 0.173],
    ],
    bone,
    16
  )
  lathe(
    g,
    0,
    0,
    [
      [0.629, 0.177],
      [0.656, 0.18],
      [0.662, 0.123],
      [0.664, 0],
    ],
    0x383d39,
    16
  )
  lathe(
    g,
    0.021,
    0,
    [
      [0.656, 0.144],
      [0.676, 0.136],
      [0.701, 0.046],
      [0.704, 0],
    ],
    0xc24022,
    16
  )
  lathe(
    g,
    0.021,
    0,
    [
      [0.696, 0.021],
      [0.724, 0.033],
      [0.741, 0],
    ],
    dark,
    8
  )
  for (const d of [-1, 1]) {
    const x = d * 0.174
    g.strut([x, 0.562, 0], [x, 0.728, 0.078], 0.009, iron)
    g.strut([x, 0.728, 0.078], [x * 0.418, 0.776, 0.091], 0.008, iron)
    g.box(x, 0.562, 0, 0.036, 0.049, 0.043, dark)
  }
  g.box(0, 0.776, 0.091, 0.157, 0.034, 0.034, 0x8c4c26, true)
  halo(g, 0, 0.401, 0, 1.728, 1.259)
}

export function camp(lot: Lot, parent: T.Group, material: T.Material) {
  clearing(lot)
  const g = new Batch(),
    flame = new Batch()
  primus(g)
  logSeat(g)
  const at = inside(seat, -0.705, 0)
  pack(g, at.x - trailStop.x, at.z - trailStop.z, 0.429, 2.017, 0x3c6561, 0xd7832b)
  pack(g, 0.658, 3.019, 0.223, -2.873, 0x94502d, 0x536242)
  const gear = g.emit(parent, material, 'Poteca / bagaje')
  gear.position.y = ground
  bake(gear.geometry, lanterns([g]))
  flame.surface = surface.light
  lathe(
    flame,
    0,
    0,
    [
      [0, 0.047],
      [0.019, 0.069],
      [0.037, 0.053],
    ],
    0x4ab6fb,
    13
  )
  for (let i = 0; i < 11; i++) {
    const x = 0.058 * Math.sin((i * turn) / 11),
      z = 0.058 * Math.cos((i * turn) / 11)
    flame.strut([x, 0.013, z], [x * 1.143, 0.053 + 0.015 * Math.cos(i * 4.78), z * 1.143], 0.008, 0x9fe5ff)
  }
  const jet = flame.emit(parent, material, 'Poteca / Primus')
  jet.castShadow = false
  jet.position.set(ring.x, ground + 0.383, ring.z)
  const steam = vapour(parent, [
    {
      source: [ring.x + 0.11, ground + 0.667, ring.z],
      wind: [-0.51, 0.795, -0.103],
      size: 0.233,
      colour: 0xe9e6d9,
      alpha: 0.36,
      seconds: 1.824,
      count: 13,
    },
  ])
  return (game: Simulation, eye: T.Vector3) => {
    const d = jet.position.distanceToSquared(eye)
    const occupied = game.pocket?.book?.salvage !== 3
    gear.visible = occupied && d < 81 ** 2
    jet.visible = occupied && d < 32 ** 2
    if (jet.visible) jet.scale.y = 0.891 + 0.115 * Math.sin(game.time * 21.3) + 0.096 * Math.sin(game.time * 43.1)
    steam(game.time, occupied && d < 63 ** 2)
  }
}

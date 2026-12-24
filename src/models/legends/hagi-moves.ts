import * as T from 'three'
import { shoePitch } from '../summer/canvas.ts'
import type { Choreography } from './kit.ts'

const { clamp, smoothstep: smooth, lerp } = T.MathUtils
const tau = Math.PI * 2

/** Where a man stands and what his hands and boots are doing, in metres and
 * radians. He faces +Z and his left is +X. Boots and gloves are placed, the
 * rest of him follows, so a planted boot stays planted. */
export const enum C {
  /** Hips off their standing place. */
  hx,
  hy,
  hz,
  yaw,
  pitch,
  roll,
  /** Chest against hips. */
  bend,
  twist,
  tilt,
  nod,
  look,
  cock,
  /** Left then right: x y z of the palm, reach of the fingers. */
  hlx,
  hly,
  hlz,
  hrx,
  hry,
  hrz,
  /** Left then right: x y z of the ankle over the grass, toe down, toe out. */
  flx,
  fly,
  flz,
  flp,
  flt,
  frx,
  fry,
  frz,
  frp,
  frt,
  /** How far the elbows are held away from the ribs. */
  wide,
  count,
}
export type Figure = Float32Array
export const figure = (): Figure => new Float32Array(C.count)
type Keys = Partial<Record<keyof typeof names, [time: number, value: number][]>>
const names = {
  hx: C.hx,
  hy: C.hy,
  hz: C.hz,
  yaw: C.yaw,
  pitch: C.pitch,
  roll: C.roll,
  bend: C.bend,
  twist: C.twist,
  tilt: C.tilt,
  nod: C.nod,
  look: C.look,
  cock: C.cock,
  hlx: C.hlx,
  hly: C.hly,
  hlz: C.hlz,
  hrx: C.hrx,
  hry: C.hry,
  hrz: C.hrz,
  flx: C.flx,
  fly: C.fly,
  flz: C.flz,
  flp: C.flp,
  flt: C.flt,
  frx: C.frx,
  fry: C.fry,
  frz: C.frz,
  frp: C.frp,
  frt: C.frt,
  wide: C.wide,
} as const

/** Arms by his sides, boots a hip's width apart. */
const rest: [C, number][] = [
  [C.hlx, 0.27],
  [C.hly, 0.84],
  [C.hlz, 0.1],
  [C.hrx, -0.27],
  [C.hry, 0.84],
  [C.hrz, 0.1],
  [C.flx, 0.13],
  [C.frx, -0.13],
  [C.flt, 0.16],
  [C.frt, -0.16],
  [C.hy, -0.015],
]
export function standing(out: Figure) {
  out.fill(0)
  for (const [i, v] of rest) out[i] = v
  return out
}
/** A dope sheet. Channels ease through their keys without overshooting, and
 * channels that are left out keep the standing value. */
function sheet(keys: Keys) {
  const tracks = Object.entries(keys).map(([name, list]) => {
    const n = list!.length
    const t = new Float32Array(n),
      v = new Float32Array(n),
      m = new Float32Array(n)
    list!.forEach(([a, b], i) => {
      t[i] = a
      v[i] = b
    })
    for (let i = 1; i < n - 1; i++) {
      const a = (v[i] - v[i - 1]) / (t[i] - t[i - 1]),
        b = (v[i + 1] - v[i]) / (t[i + 1] - t[i])
      // Harmonic mean: flat at every extreme, so planted boots do not drift.
      m[i] = a * b <= 0 ? 0 : (2 * a * b) / (a + b)
    }
    return { channel: names[name as keyof typeof names], t, v, m }
  })
  return (out: Figure, time: number) => {
    for (const { channel, t, v, m } of tracks) {
      const n = t.length
      if (time <= t[0]) {
        out[channel] = v[0]
        continue
      }
      if (time >= t[n - 1]) {
        out[channel] = v[n - 1]
        continue
      }
      let i = 1
      while (time > t[i]) i++
      const d = t[i] - t[i - 1],
        u = (time - t[i - 1]) / d
      const a = u * u * (3 - 2 * u)
      out[channel] = v[i - 1] * (1 - a) + v[i] * a + d * u * (1 - u) * (m[i - 1] * (1 - u) - m[i] * u)
    }
    return out
  }
}
/** Blend towards another figure. Boots included: use it only while they are
 * close together or in the air. */
export function blend(out: Figure, to: Figure, u: number) {
  if (u <= 0) return out
  for (let i = 0; i < out.length; i++) out[i] += (to[i] - out[i]) * u
  return out
}
const pairs: [number, number][] = [
  [C.hlx, C.hrx],
  [C.hly, C.hry],
  [C.hlz, C.hrz],
  [C.flx, C.frx],
  [C.fly, C.fry],
  [C.flz, C.frz],
  [C.flp, C.frp],
  [C.flt, C.frt],
]
const odd = [C.hx, C.yaw, C.roll, C.twist, C.tilt, C.look, C.cock, C.hlx, C.hrx, C.flx, C.frx, C.flt, C.frt]
/** The same move for a man who uses the other foot. */
export function mirror(out: Figure) {
  for (const [a, b] of pairs) {
    const v = out[a]
    out[a] = out[b]
    out[b] = v
  }
  for (const i of odd) out[i] = -out[i]
  return out
}

// --- Striking a dead ball ------------------------------------------------

/** Left-footed, ball at the origin, shot along +Z. Two strides from the
 * right, the right boot beside the ball, the left one through it at 0. */
const swing = sheet({
  // Hips travel on a slant and stop over the standing leg.
  hx: [
    [-0.78, -1.5],
    [-0.6, -1.38],
    [-0.42, -1.04],
    [-0.24, -0.66],
    [-0.1, -0.4],
    [0, -0.27],
    [0.1, -0.2],
    [0.24, -0.15],
    [0.46, -0.12],
    [0.8, -0.1],
    [1.1, -0.1],
  ],
  hz: [
    [-0.78, -2.42],
    [-0.6, -2.25],
    [-0.42, -1.7],
    [-0.24, -0.98],
    [-0.1, -0.43],
    [0, -0.13],
    [0.1, 0.05],
    [0.24, 0.2],
    [0.46, 0.4],
    [0.8, 0.56],
    [1.1, 0.58],
  ],
  hy: [
    [-0.78, -0.03],
    [-0.6, -0.09],
    [-0.42, -0.07],
    [-0.3, -0.045],
    [-0.1, -0.12],
    [0, -0.095],
    [0.12, -0.03],
    [0.24, -0.01],
    [0.46, -0.075],
    [0.8, -0.03],
    [1.1, -0.02],
  ],
  yaw: [
    [-0.78, 0.42],
    [-0.42, 0.55],
    [-0.24, 0.72],
    [-0.1, 0.78],
    [0, 0.22],
    [0.12, -0.24],
    [0.26, -0.36],
    [0.6, -0.12],
    [1.1, 0],
  ],
  pitch: [
    [-0.78, 0.05],
    [-0.55, 0.16],
    [-0.3, 0.14],
    [-0.1, -0.12],
    [0, -0.1],
    [0.12, -0.13],
    [0.26, -0.06],
    [0.6, 0.02],
    [1.1, 0],
  ],
  // He falls away over the standing leg, which is his right.
  roll: [
    [-0.78, 0],
    [-0.3, 0.03],
    [-0.1, 0.24],
    [0, 0.3],
    [0.12, 0.26],
    [0.26, 0.12],
    [0.6, 0],
    [1.1, 0],
  ],
  bend: [
    [-0.78, 0.06],
    [-0.5, 0.12],
    [-0.24, -0.02],
    [-0.1, -0.16],
    [0, 0.2],
    [0.12, 0.36],
    [0.26, 0.24],
    [0.6, 0.08],
    [1.1, 0.03],
  ],
  twist: [
    [-0.78, 0],
    [-0.5, 0.16],
    [-0.3, -0.2],
    [-0.1, -0.46],
    [0, 0.02],
    [0.12, 0.44],
    [0.26, 0.46],
    [0.6, 0.12],
    [1.1, 0],
  ],
  tilt: [
    [-0.78, 0],
    [-0.1, -0.1],
    [0, -0.14],
    [0.2, -0.05],
    [0.6, 0],
  ],
  // Eyes on the ball until it has gone, then after it.
  nod: [
    [-0.78, 0.2],
    [-0.4, 0.24],
    [-0.1, 0.42],
    [0.03, 0.5],
    [0.16, 0.24],
    [0.34, -0.06],
    [0.8, -0.02],
  ],
  look: [
    [-0.78, 0],
    [-0.4, -0.1],
    [-0.1, -0.28],
    [0, -0.2],
    [0.2, 0.06],
    [0.6, 0],
  ],
  // Right arm wide and forward against the leg, left arm thrown back.
  hrx: [
    [-0.78, -1.78],
    [-0.6, -1.7],
    [-0.42, -1.42],
    [-0.24, -1.26],
    [-0.1, -1.12],
    [0, -0.86],
    [0.12, -0.42],
    [0.26, -0.3],
    [0.5, -0.42],
    [0.8, -0.42],
    [1.1, -0.38],
  ],
  hry: [
    [-0.78, 0.92],
    [-0.6, 1.02],
    [-0.42, 0.98],
    [-0.24, 1.24],
    [-0.1, 1.48],
    [0, 1.28],
    [0.12, 1.12],
    [0.26, 1.14],
    [0.5, 0.96],
    [1.1, 0.88],
  ],
  hrz: [
    [-0.78, -2.25],
    [-0.6, -1.92],
    [-0.42, -1.66],
    [-0.24, -1.02],
    [-0.1, -0.46],
    [0, -0.04],
    [0.12, 0.36],
    [0.26, 0.5],
    [0.5, 0.56],
    [0.8, 0.7],
    [1.1, 0.7],
  ],
  hlx: [
    [-0.78, -1.22],
    [-0.6, -1.08],
    [-0.42, -0.8],
    [-0.24, -0.26],
    [-0.1, 0.12],
    [0, 0.32],
    [0.12, 0.42],
    [0.26, 0.34],
    [0.5, 0.18],
    [1.1, 0.18],
  ],
  hly: [
    [-0.78, 0.9],
    [-0.6, 0.98],
    [-0.42, 1.0],
    [-0.24, 1.06],
    [-0.1, 1.1],
    [0, 1.06],
    [0.12, 1.12],
    [0.26, 1.08],
    [0.5, 0.92],
    [1.1, 0.87],
  ],
  hlz: [
    [-0.78, -2.3],
    [-0.6, -2.3],
    [-0.42, -1.5],
    [-0.24, -0.86],
    [-0.1, -0.56],
    [0, -0.48],
    [0.12, -0.36],
    [0.26, -0.08],
    [0.5, 0.32],
    [0.8, 0.62],
    [1.1, 0.66],
  ],
  // Right boot: push off, one long stride, planted beside the ball.
  frx: [
    [-0.78, -1.62],
    [-0.5, -1.62],
    [-0.3, -0.86],
    [-0.13, -0.31],
    [0.34, -0.31],
    [0.5, -0.31],
  ],
  frz: [
    [-0.78, -2.3],
    [-0.5, -2.3],
    [-0.3, -1.02],
    [-0.13, 0.0],
    [0.34, 0.0],
    [0.5, 0.02],
  ],
  fry: [
    [-0.78, 0],
    [-0.52, 0.02],
    [-0.42, 0.2],
    [-0.3, 0.17],
    [-0.2, 0.09],
    [-0.13, 0],
    [0.34, 0],
    [0.5, 0],
  ],
  frp: [
    [-0.78, 0],
    [-0.52, 0.45],
    [-0.42, 0.7],
    [-0.28, -0.05],
    [-0.2, -0.3],
    [-0.12, 0],
    [0.16, 0],
    [0.26, 0.2],
    [0.4, 0],
    [1.1, 0],
  ],
  frt: [
    [-0.78, 0.36],
    [-0.42, 0.42],
    [-0.13, -0.05],
    [1.1, -0.12],
  ],
  // Left boot: a short first step, then all the way round.
  flx: [
    [-0.78, -1.4],
    [-0.72, -1.4],
    [-0.58, -1.08],
    [-0.45, -0.77],
    [-0.29, -0.77],
    [-0.2, -0.36],
    [-0.1, 0.1],
    [-0.035, 0.12],
    [0, 0.03],
    [0.06, -0.1],
    [0.14, -0.26],
    [0.24, -0.27],
    [0.4, -0.04],
    [0.54, 0.08],
    [1.1, 0.08],
  ],
  flz: [
    [-0.78, -2.5],
    [-0.72, -2.5],
    [-0.58, -1.95],
    [-0.45, -1.32],
    [-0.29, -1.32],
    [-0.2, -1.05],
    [-0.1, -0.86],
    [-0.035, -0.5],
    [0, -0.17],
    [0.06, 0.33],
    [0.14, 0.72],
    [0.24, 0.84],
    [0.4, 0.72],
    [0.54, 0.66],
    [1.1, 0.66],
  ],
  fly: [
    [-0.78, 0],
    [-0.72, 0],
    [-0.58, 0.13],
    [-0.45, 0],
    [-0.29, 0.02],
    [-0.2, 0.34],
    [-0.1, 0.55],
    [-0.035, 0.2],
    [0, 0.055],
    [0.06, 0.24],
    [0.14, 0.68],
    [0.24, 0.82],
    [0.4, 0.3],
    [0.54, 0],
    [1.1, 0],
  ],
  flp: [
    [-0.78, 0],
    [-0.72, 0.15],
    [-0.58, 0.25],
    [-0.47, -0.2],
    [-0.4, 0],
    [-0.29, 0.5],
    [-0.2, 1.1],
    [-0.1, 1.25],
    [-0.03, 0.9],
    [0, 0.62],
    [0.06, 0.42],
    [0.14, 0.1],
    [0.24, 0.02],
    [0.42, -0.2],
    [0.54, 0],
    [1.1, 0],
  ],
  flt: [
    [-0.78, 0.6],
    [-0.45, 0.66],
    [-0.29, 0.62],
    [-0.1, 0.72],
    [0, 0.5],
    [0.12, 0.1],
    [0.3, 0],
    [0.54, 0.2],
    [1.1, 0.16],
  ],
  wide: [
    [-0.78, 0.1],
    [-0.24, 0.7],
    [0.12, 0.6],
    [0.5, 0.25],
    [1.1, 0.1],
  ],
})
/** `t` from the strike. `foot` 1 for a left-footer, −1 for the right. */
export function strikeBall(out: Figure, t: number, foot: 1 | -1) {
  standing(out)
  swing(out, t)
  return foot === 1 ? out : mirror(out)
}
/** Where he stood before and where he ends up, for the walk in between. */
export const markAt = { x: 1.5, z: -2.42 } as const
export const endAt = { x: 0.1, z: 0.58 } as const

// --- Waiting, talking, celebrating ---------------------------------------

/** Weight from one leg to the other, and a breath you can see in the cold. */
export function idle(out: Figure, t: number, seed = 0) {
  standing(out)
  const a = Math.sin(t * 0.83 + seed),
    b = Math.sin(t * 1.9 + seed * 2.1)
  out[C.hx] += 0.026 * a
  out[C.hy] -= 0.008 * a * a
  out[C.roll] = -0.03 * a
  out[C.tilt] = 0.045 * a
  out[C.bend] = 0.03 + 0.012 * b
  out[C.look] = 0.22 * Math.sin(t * 0.47 + seed * 3)
  out[C.nod] = 0.02 * b
  out[C.hlz] += 0.03 * b
  out[C.hrz] -= 0.03 * b
  return out
}
/** Hands on hips, chin up, measuring the wall. */
export function measure(out: Figure, t: number) {
  idle(out, t, 1.4)
  out[C.hlx] = 0.225
  out[C.hrx] = -0.225
  out[C.hly] = out[C.hry] = 1.03
  out[C.hlz] = out[C.hrz] = 0.03
  out[C.wide] = 1
  out[C.nod] = -0.05 + 0.03 * Math.sin(t * 1.7)
  out[C.flx] = 0.17
  out[C.frx] = -0.17
  return out
}
/** He draws the flight in the air with his left hand while he talks. */
export function lecture(out: Figure, t: number, speaking: number) {
  idle(out, t, 0.3)
  const s = speaking
  const beat = Math.sin(t * 5.1),
    slow = Math.sin(t * 1.31),
    arc = smooth(Math.sin(t * 0.77), 0.1, 0.9)
  out[C.hlx] = lerp(0.24, 0.3 + 0.16 * arc - 0.09 * slow, s)
  out[C.hly] = lerp(0.86, 1.1 + 0.17 * arc + 0.05 * beat, s)
  out[C.hlz] = lerp(0.12, 0.38 - 0.06 * arc + 0.03 * slow, s)
  out[C.hrx] = lerp(-0.23, -0.21 - 0.05 * slow, s * 0.8)
  out[C.hry] = lerp(0.9, 1.08 + 0.05 * Math.sin(t * 5.1 + 1.2), s * 0.8)
  out[C.hrz] = lerp(0.1, 0.31 + 0.04 * beat, s * 0.8)
  out[C.wide] = 0.35 * s
  out[C.twist] = 0.1 * slow * s
  out[C.nod] += (0.035 * beat - 0.03) * s
  out[C.look] = 0.12 * slow
  out[C.cock] = 0.06 * Math.sin(t * 0.9) * s
  return out
}
const jumping = (t: number, up: number) => {
  const v = up,
    u = t < 0 ? 0 : t % ((2 * v) / 9.81 + 0.34)
  return Math.max(0, v * u - 4.905 * u * u)
}
/** Both fists up and off the ground, then arms out to the terrace. */
export function rejoice(out: Figure, t: number, seed = 0) {
  standing(out)
  const u = smooth(t, 0, 0.22)
  const y = t < 1.7 ? jumping(t - 0.16, 2.35 - 0.3 * (seed % 1)) : 0
  const crouch = y ? 0 : 0.07 * u * (0.5 + 0.5 * Math.cos(t * 9))
  const open = smooth(t, 1.5, 2.05)
  const shake = Math.sin(t * 13 + seed)
  out[C.hy] = -crouch - 0.01 + y
  out[C.hlx] = lerp(0.27, lerp(0.3, 0.72, open), u)
  out[C.hrx] = lerp(-0.27, lerp(-0.26, -0.72, open), u)
  out[C.hly] = lerp(0.84, lerp(2.0 + 0.05 * shake, 1.56 + 0.04 * shake, open) + y, u)
  out[C.hry] = lerp(0.84, lerp(2.04 - 0.05 * shake, 1.58 - 0.04 * shake, open) + y, u)
  out[C.hlz] = out[C.hrz] = lerp(0.1, lerp(0.12, 0.05, open), u)
  out[C.fly] = y
  out[C.fry] = y * 0.9
  const tuck = clamp(y * 3, 0, 1)
  out[C.flz] = -0.18 * tuck
  out[C.frz] = 0.05 * tuck
  out[C.flp] = 0.75 * tuck
  out[C.frp] = 0.55 * tuck
  out[C.bend] = -0.14 * u - 0.07 * open
  out[C.nod] = -0.3 * u
  out[C.wide] = 0.5
  out[C.yaw] = 0.18 * Math.sin(t * 1.4) * open
  return out
}
/** Hands to the head, then a slow turn away. */
export function lament(out: Figure, t: number, seed = 0) {
  idle(out, t, seed)
  const u = smooth(t, 0.05, 0.55) * (1 - smooth(t, 2.6, 3.4))
  out[C.hlx] = lerp(out[C.hlx], 0.13, u)
  out[C.hrx] = lerp(out[C.hrx], -0.13, u)
  out[C.hly] = lerp(out[C.hly], 1.71, u)
  out[C.hry] = lerp(out[C.hry], 1.71, u)
  out[C.hlz] = lerp(out[C.hlz], 0.03, u)
  out[C.hrz] = lerp(out[C.hrz], 0.03, u)
  out[C.wide] = lerp(out[C.wide], 0.9, u)
  out[C.bend] = lerp(0.03, -0.12, u)
  out[C.nod] = lerp(0, 0.24 * smooth(t, 0.9, 1.6) - 0.12, u)
  out[C.hy] -= 0.03 * u
  return out
}
/** Slow, sincere applause over the head. */
export function applaud(out: Figure, t: number, seed = 0) {
  idle(out, t, seed)
  const c = Math.abs(Math.sin(t * 7.2 + seed))
  out[C.hlx] = 0.035 + 0.13 * c
  out[C.hrx] = -0.035 - 0.13 * c
  out[C.hly] = 1.33 + 0.05 * c
  out[C.hry] = 1.31 + 0.05 * c
  out[C.hlz] = out[C.hrz] = 0.33
  out[C.wide] = 0.6
  out[C.nod] = 0.04 * Math.sin(t * 3.6)
  return out
}

// --- Keeping the ball up -------------------------------------------------

/** One touch after the other: x, height, z of the contact, and who has it. */
type Touch = { x: number; y: number; z: number; by: 'left' | 'right' | 'thigh' | 'head' }
const touches: readonly Touch[] = [
  { x: 0.1, y: 0.4, z: 0.42, by: 'left' },
  { x: 0.08, y: 0.43, z: 0.43, by: 'left' },
  { x: -0.11, y: 0.38, z: 0.4, by: 'right' },
  { x: 0.11, y: 0.42, z: 0.44, by: 'left' },
  { x: 0.12, y: 0.92, z: 0.34, by: 'thigh' },
  { x: 0.1, y: 0.38, z: 0.43, by: 'left' },
  { x: -0.1, y: 0.4, z: 0.42, by: 'right' },
  { x: 0.09, y: 0.41, z: 0.42, by: 'left' },
]
const beatTime = 0.58
/** The ball between two touches, on a true parabola. */
export function juggled(t: number, out: { x: number; y: number; z: number }) {
  const n = Math.floor(t / beatTime),
    u = t / beatTime - n
  const a = touches[((n % touches.length) + touches.length) % touches.length],
    b = touches[(((n + 1) % touches.length) + touches.length) % touches.length]
  const s = u * beatTime
  const v = (b.y - a.y) / beatTime + 4.905 * beatTime
  out.x = lerp(a.x, b.x, u)
  out.y = a.y + v * s - 4.905 * s * s
  out.z = lerp(a.z, b.z, u)
  return out
}
const spare = { x: 0, y: 0, z: 0 }
export function juggle(out: Figure, t: number) {
  standing(out)
  const n = Math.floor(t / beatTime + 0.5)
  const near = (t / beatTime + 0.5 - n - 0.5) * beatTime
  const touch = touches[((n % touches.length) + touches.length) % touches.length]
  // Up to meet it, a flick, and back to the grass before the next one.
  const w = smooth(near, -0.23, -0.02) * (1 - smooth(near, 0.03, 0.25))
  const flick = 0.05 * Math.sin(clamp(near / 0.12, -1, 1) * Math.PI * 0.5)
  juggled(t, spare)
  const left = touch.by !== 'right'
  const side = left ? 1 : -1
  out[C.hx] = -0.075 * side * w
  out[C.hy] = -0.045 + 0.02 * w
  out[C.roll] = 0.05 * side * w
  out[C.bend] = 0.13 - 0.05 * w
  out[C.nod] = 0.34 - 0.2 * smooth(spare.y, 0.5, 1.2)
  out[C.look] = 0.12 * side * w
  const x = left ? C.flx : C.frx,
    y = left ? C.fly : C.fry,
    z = left ? C.flz : C.frz,
    p = left ? C.flp : C.frp
  if (touch.by === 'thigh') {
    out[x] += (0.13 - out[x]) * w
    out[y] = 0.38 * w
    out[z] = 0.16 * w
    out[p] = 0.45 * w
  } else {
    // The instep is a hand's breadth in front of the ankle and below the ball.
    out[x] += (touch.x - out[x]) * w
    out[y] = (touch.y - 0.3 + flick) * w
    out[z] = (touch.z - 0.17) * w
    out[p] = 0.22 * w
  }
  const sway = Math.sin((t / beatTime) * Math.PI)
  out[C.hlx] = 0.47 + 0.04 * sway
  out[C.hrx] = -0.47 + 0.04 * sway
  out[C.hly] = 1.05 - 0.09 * side * w
  out[C.hry] = 1.05 + 0.09 * side * w
  out[C.hlz] = 0.16 - 0.1 * side * w
  out[C.hrz] = 0.16 + 0.1 * side * w
  out[C.wide] = 0.5
  return out
}

// --- The wall ------------------------------------------------------------

/** Shoulder to shoulder, hands where they matter. `jump` is height, `since`
 * seconds from the first bend of the knees and negative before it. */
export function guard(out: Figure, t: number, seed: number, jump: number, since: number, hit = 0) {
  standing(out)
  const b = Math.sin(t * 1.7 + seed * 1.9)
  const bend = since > 0 ? smooth(since, 0, 0.12) * (jump > 0 || since > 0.35 ? 0 : 1) : 0
  const land = since > 0.6 ? Math.exp(-(since - 0.6) * 7) : 0
  out[C.hy] = -0.035 - 0.12 * bend - 0.09 * land + jump
  out[C.bend] = 0.1 + 0.02 * b + 0.12 * bend
  out[C.hx] = 0.012 * b
  out[C.hlx] = 0.035
  out[C.hrx] = -0.035
  out[C.hly] = 0.84 + jump
  out[C.hry] = 0.86 + jump
  out[C.hlz] = 0.19
  out[C.hrz] = 0.17
  out[C.flx] = 0.1
  out[C.frx] = -0.1
  const air = clamp(jump * 5, 0, 1)
  out[C.fly] = jump
  out[C.fry] = jump
  out[C.flp] = out[C.frp] = 0.55 * air
  out[C.flz] = -0.07 * air
  out[C.frz] = -0.05 * air
  // Chins tucked and faces turned a little from what is coming.
  out[C.nod] = 0.09 + 0.12 * air + 0.3 * hit
  out[C.look] = (seed % 2 ? 0.16 : -0.14) * (0.4 + 0.6 * air) + 0.05 * Math.sin(t * 0.6 + seed)
  out[C.tilt] = 0.03 * b
  out[C.pitch] = -0.12 * hit
  return out
}

// --- In goal -------------------------------------------------------------

/** Points of the simulation in the keeper's own frame: he faces +Z, his left
 * is +X, and the root stays under his planted feet. */
export interface Stretch {
  mode: string
  time: number
  hand: { x: number; y: number; z: number }
  /** Middle of the boots. */
  foot: { x: number; y: number; z: number }
  /** Side he goes to in his own frame. */
  lean: number
  sunk: boolean
  rooted: boolean
  /** Boots on the grass, from a stepper. */
  steps: Steps
}
const axis = new T.Vector3()
export function keep(out: Figure, k: Stretch, t: number) {
  standing(out)
  const { hand: h, foot: f, mode } = k
  const st = k.steps
  if (mode === 'set' || mode === 'watch' || mode === 'run' || (k.rooted && mode !== 'down')) {
    // On his toes, elbows out, gloves alive.
    const deep = mode === 'watch' ? 1 : mode === 'run' ? 0.15 : 0.6
    const hop = Math.sin(t * 6.4)
    out[C.hx] = f.x
    out[C.hz] = f.z - 0.05
    out[C.hy] = -0.1 - 0.13 * deep + 0.013 * hop
    out[C.bend] = 0.2 + 0.18 * deep
    out[C.pitch] = 0.1 * deep
    out[C.nod] = -0.2 - 0.12 * deep
    const gap = mode === 'run' ? 0.36 : 0.3 + 0.03 * Math.sin(t * 2.1)
    for (const [i, s] of [
      [C.hlx, 1],
      [C.hrx, -1],
    ]) {
      out[i] = h.x + s * gap
      out[i + 1] = h.y + 0.03 * hop * s
      out[i + 2] = h.z
    }
    out[C.wide] = 0.85
    walk(out, st, 0.24)
    return out
  }
  if (mode === 'block' || mode === 'hold') {
    // Body behind the ball, down on one knee for a low one.
    const low = 1 - smooth(h.y, 0.25, 1.05),
      high = smooth(h.y, 1.45, 2.2)
    const own = mode === 'hold' ? smooth(k.time, 0.05, 0.5) : 0
    out[C.hx] = f.x
    out[C.hz] = f.z - 0.02 - 0.05 * low
    out[C.hy] = lerp(-0.12 - 0.42 * low, -0.05, high)
    out[C.bend] = lerp(0.24 + 0.62 * low, -0.04, high)
    out[C.pitch] = 0.2 * low
    out[C.nod] = 0.12 * low - 0.3 * high
    const gx = lerp(h.x, f.x, own * 0.75),
      gy = lerp(h.y, 1.12, own),
      gz = lerp(h.z, f.z + 0.28, own)
    out[C.hlx] = gx + 0.1
    out[C.hrx] = gx - 0.1
    out[C.hly] = gy + 0.03 * own
    out[C.hry] = gy - 0.03 * own
    out[C.hlz] = out[C.hrz] = gz
    out[C.wide] = 0.45
    walk(out, st, 0.2)
    return out
  }
  if (k.sunk && mode === 'down') {
    // On his knees on his own line, head down.
    const u = smooth(k.time, 0, 0.7)
    out[C.hx] = f.x
    out[C.hz] = f.z
    out[C.hy] = lerp(-0.1, -0.52, u)
    out[C.pitch] = 0.12 * u
    out[C.bend] = 0.45 * u
    out[C.nod] = 0.4 * u
    out[C.hlx] = f.x + 0.2
    out[C.hrx] = f.x - 0.2
    out[C.hly] = out[C.hry] = lerp(0.9, 0.42, u)
    out[C.hlz] = out[C.hrz] = f.z + 0.3
    out[C.flx] = f.x + 0.15
    out[C.frx] = f.x - 0.15
    out[C.flz] = out[C.frz] = f.z - 0.42 * u
    out[C.fly] = out[C.fry] = 0.03 * u
    out[C.flp] = out[C.frp] = 1.0 * u
    return out
  }
  // Full stretch. The line from boots to gloves is his spine.
  const s = k.lean || 1
  axis.set(h.x - f.x, h.y - f.y, h.z - f.z)
  const across = Math.abs(axis.x),
    d = axis.length() || 1
  axis.divideScalar(d)
  const rise = mode === 'up' ? smooth(k.time, 0.1, 0.95) : 0
  const flat = smooth(across, 0.25, 1.35) * (1 - rise)
  const angle = Math.atan2(axis.x, Math.max(0.02, axis.y)) * flat
  // Shoulders sit an arm's length behind the gloves, hips a trunk below them.
  const arm = lerp(0.42, 0.62, flat)
  const trunk = 0.5
  const hipsUp = lerp(0.78, 0.93, smooth(d, 1.5, 2.15))
  const along = Math.max(0.12, Math.min(d - arm - trunk, hipsUp))
  const hx = lerp(f.x + (h.x - f.x) * 0.3, f.x + axis.x * along, flat)
  const hy = lerp(Math.min(0.93, h.y + 0.15), Math.max(0.17, f.y + axis.y * along), flat)
  const down = mode === 'down' || mode === 'fall' ? smooth(0.6 - h.y, 0, 0.42) : 0
  out[C.hx] = hx
  out[C.hy] = hy - 0.95
  out[C.hz] = f.z - 0.04 + (h.z - f.z) * 0.25
  // Rolled over on to his side, chest still to the ball.
  out[C.roll] = -angle
  out[C.yaw] = 0.12 * s * flat
  out[C.pitch] = 0.1 * (1 - flat)
  out[C.tilt] = -0.18 * s * flat * (1 - down)
  out[C.bend] = 0.08 + 0.12 * down
  out[C.cock] = 0.3 * s * flat
  out[C.nod] = -0.12
  // Top hand furthest, the other a ball's width under it.
  const lead = s > 0 ? C.hlx : C.hrx,
    trail = s > 0 ? C.hrx : C.hlx
  const px = -axis.y * s,
    py = axis.x * s
  const gap = lerp(0.17, 0.12, flat)
  out[lead] = h.x - px * gap * 0.2
  out[lead + 1] = Math.max(0.06, h.y - py * gap * 0.2)
  out[lead + 2] = h.z
  out[trail] = h.x + px * gap - axis.x * 0.1
  out[trail + 1] = Math.max(0.07, h.y + py * gap - axis.y * 0.08)
  out[trail + 2] = h.z + 0.02
  out[C.wide] = 0.2
  // The leg he pushed from trails straight, the upper one is drawn up.
  const near = s > 0 ? C.flx : C.frx,
    far = s > 0 ? C.frx : C.flx
  const loose = flat * (1 - down * 0.4)
  out[near] = f.x + 0.05 * s
  out[near + 1] = Math.max(0, f.y - 0.02)
  out[near + 2] = f.z - 0.05 * loose
  out[near + 3] = 1.0 * smooth(f.y, 0.02, 0.2) + 0.5 * flat
  out[near + 4] = 0.15 * s
  out[far] = lerp(f.x - 0.26 * s, hx - axis.x * 0.5 - px * 0.3, loose)
  out[far + 1] = Math.max(0, lerp(0, hy - axis.y * 0.5 + 0.2 + py * 0.1, loose))
  out[far + 2] = f.z - 0.02 + 0.22 * loose
  out[far + 3] = 0.8 * loose
  out[far + 4] = -0.15 * s
  if (rise > 0) {
    // Hands under him, a knee, and up.
    const mid = Math.sin(Math.PI * rise)
    out[C.hy] = lerp(hy, 0.93, rise * rise) - 0.95
    out[C.bend] += 0.5 * mid
    out[lead + 1] = Math.max(0.05, lerp(0.05, 0.95, rise * rise))
    walk(out, st, 0.24, rise)
  }
  return out
}

// --- Footsteps -----------------------------------------------------------

/** Two boots that stay where they are until the body has left them behind.
 * Positions in the same frame as the figure's root. */
export class Steps {
  /** x, height, z for left and right. */
  readonly at = [
    { x: 0.13, y: 0, z: 0 },
    { x: -0.13, y: 0, z: 0 },
  ]
  private readonly from = [
    { x: 0, z: 0 },
    { x: 0, z: 0 },
  ]
  private readonly to = [
    { x: 0, z: 0 },
    { x: 0, z: 0 },
  ]
  private phase = 1
  private foot = 0
  private lastX = NaN
  private lastZ = NaN
  /** Body over (x, z), boots `spread` apart. */
  update(x: number, z: number, spread: number, dt: number) {
    const jump = !(Math.hypot(x - this.lastX, z - this.lastZ) < 0.9)
    const vx = dt > 0 && !jump ? (x - this.lastX) / dt : 0,
      vz = dt > 0 && !jump ? (z - this.lastZ) / dt : 0
    this.lastX = x
    this.lastZ = z
    const speed = Math.hypot(vx, vz)
    if (jump) {
      for (const [i, s] of [
        [0, 1],
        [1, -1],
      ]) {
        this.at[i].x = x + s * spread
        this.at[i].z = z
        this.at[i].y = 0
      }
      this.phase = 1
      return this
    }
    if (this.phase >= 1) {
      let worst = 0.09,
        pick = -1
      for (const [i, s] of [
        [0, 1],
        [1, -1],
      ]) {
        const d = Math.hypot(this.at[i].x - x - s * spread, this.at[i].z - z)
        if (d > worst) {
          worst = d
          pick = i
        }
      }
      if (pick >= 0) {
        const s = pick ? -1 : 1
        this.foot = pick
        this.from[pick].x = this.at[pick].x
        this.from[pick].z = this.at[pick].z
        // Land ahead of the body, where it will be by then.
        const lead = 0.26
        this.to[pick].x = x + s * spread + clamp(vx * lead, -0.5, 0.5)
        this.to[pick].z = z + clamp(vz * lead, -0.5, 0.5)
        this.phase = 0
      }
    }
    if (this.phase < 1) {
      this.phase = Math.min(1, this.phase + dt * (4.6 + speed * 0.7))
      const u = smooth(this.phase, 0, 1),
        i = this.foot
      this.at[i].x = lerp(this.from[i].x, this.to[i].x, u)
      this.at[i].z = lerp(this.from[i].z, this.to[i].z, u)
      this.at[i].y = Math.sin(this.phase * Math.PI) * (0.05 + Math.min(0.1, speed * 0.03))
    }
    return this
  }
}
/** Put a figure's boots where the steps are. */
export function walk(out: Figure, s: Steps, toe: number, u = 1) {
  for (const [c, i, side] of [
    [C.flx, 0, 1],
    [C.frx, 1, -1],
  ]) {
    const a = s.at[i]
    out[c] = lerp(out[c], a.x, u)
    out[c + 1] = lerp(out[c + 1], a.y, u)
    out[c + 2] = lerp(out[c + 2], a.z, u)
    out[c + 3] = lerp(out[c + 3], a.y * 2.5, u)
    out[c + 4] = lerp(out[c + 4], side * toe, u)
  }
  return out
}

// --- The puppet ----------------------------------------------------------

const euler = new T.Euler(),
  turn = new T.Quaternion(),
  basis = new T.Matrix4()
const fingers = new T.Vector3(),
  palm = new T.Vector3(),
  thumb = new T.Vector3(),
  elbow = new T.Vector3()
const x = new T.Vector3(1, 0, 0),
  y = new T.Vector3(0, 1, 0),
  z = new T.Vector3(0, 0, 1)
/** Ankle above the sole of a boot. */
const ankle = 0.103

/** Turn a figure into a choreography for one actor. The figure may change
 * between frames, the function never has to. `grip` turns both palms to
 * face each other, for a keeper or a man holding a ball. */
export function perform(f: Figure, grip = 0.25): Choreography {
  return ({ actor, limbs, solver, bone }) => {
    const { position, scale } = actor
    position.set(-f[C.hx], f[C.hy], -f[C.hz])
    const hips = bone('Hips').quaternion
    hips.premultiply(turn.setFromAxisAngle(x, f[C.pitch]))
    hips.premultiply(turn.setFromAxisAngle(z, f[C.roll]))
    hips.premultiply(turn.setFromAxisAngle(y, f[C.yaw]))
    const spine = bone('Spine'),
      chest = bone('Spine2'),
      neck = bone('Neck'),
      head = bone('Head')
    spine.rotateX(f[C.bend] * 0.55)
    chest.rotateX(f[C.bend] * 0.45)
    spine.rotateY(f[C.twist] * 0.45)
    chest.rotateY(f[C.twist] * 0.55)
    spine.rotateZ(f[C.tilt] * 0.5)
    chest.rotateZ(f[C.tilt] * 0.5)
    neck.rotateX(f[C.nod] * 0.35)
    head.rotateX(f[C.nod] * 0.65)
    neck.rotateY(f[C.look] * 0.35)
    head.rotateY(f[C.look] * 0.65)
    head.rotateZ(f[C.cock])
    const place = (px: number, py: number, pz: number) =>
      solver.point.set((px + position.x) / scale.x, (py - position.y) / scale.y, (pz + position.z) / scale.z)
    const c = Math.cos(f[C.yaw]),
      s = Math.sin(f[C.yaw])
    for (let i = 0; i < 2; i++) {
      const sign = i ? -1 : 1
      const k = i ? C.frx : C.flx
      const pitch = f[k + 3],
        out = f[k + 4]
      // Rolling on to the toe lifts the ankle around the ball of the foot.
      const roll = f[k + 1] < 0.04 ? Math.max(0, Math.sin(pitch)) * 0.13 : 0
      place(f[k], f[k + 1] + ankle * scale.y + roll, f[k + 2])
      solver.pole.set(sign * 0.16 + Math.sin(out) * 0.7 + s * 0.35, 0.1, 0.4 + c * 0.6)
      solver.pole.applyAxisAngle(z, f[C.roll] * 0.8)
      solver.foot.setFromEuler(euler.set(shoePitch + pitch, out, Math.PI, 'YXZ'))
      if (Math.abs(f[C.roll]) > 0.5) solver.foot.premultiply(turn.setFromAxisAngle(z, f[C.roll] * 0.75))
      solver.solve(limbs[i].leg, 1, true)
      const h = i ? C.hrx : C.hlx
      // Fingers run on from the forearm; estimate it from the shoulder side.
      const wide = f[C.wide]
      elbow.set(sign * (0.55 + 0.6 * wide), -0.75 + 0.45 * wide, -0.75 + 0.35 * wide).applyAxisAngle(y, f[C.yaw])
      elbow.applyAxisAngle(z, f[C.roll])
      place(f[h], f[h + 1], f[h + 2])
      solver.pole.copy(elbow)
      solver.solve(limbs[i].arm, 1, false)
      if (grip > 0.5) {
        // Gloves open towards the ball, thumbs together.
        fingers.set(f[h] - f[C.hx], f[h + 1] - f[C.hy] - 1.38, f[h + 2] - f[C.hz]).normalize()
        fingers.addScaledVector(y, 0.35).normalize()
        palm
          .set(0, 0, sign)
          .addScaledVector(fingers, -fingers.z * sign)
          .normalize()
        thumb.crossVectors(palm, fingers)
        solver.foot.setFromRotationMatrix(basis.makeBasis(palm, fingers, thumb))
        place(f[h], f[h + 1], f[h + 2])
        solver.point.addScaledVector(fingers, -0.08)
        solver.pole.copy(elbow)
        solver.solve(limbs[i].arm, 1, true)
      }
    }
  }
}

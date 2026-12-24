import type { Move } from '../../legends/nadia/elements.ts'
import { change, stance, type Arm, type Change, type Key, type Plan, type Pose, type V } from './nadia-pose.ts'

/** The landing mat, seen from the top of the beam. */
export const ground = -1.11

/** An arm that ends this far out, up and ahead of its shoulder, in metres. */
export function hand(out: number, up: number, ahead: number): Partial<Arm> {
  const n = Math.hypot(out, up, ahead)
  return { d: [out / n, up / n, ahead / n], x: Math.min(0.99, n / 0.512), w: 0 }
}
const on = (f: number, l = 0, h = 0): { w: 1; p: V } => ({ w: 1, p: [f, l, h] })
const free = (d: V, x = 0.985, toe = 1) => ({ w: 0, d, x, toe })

const side: Partial<Arm> = { d: [1, 0.05, 0.12], x: 0.982, w: 0, t: 0 }
const high: Partial<Arm> = { d: [0.2, 1, 0.08], x: 0.992, w: 0, t: 0 }
const rounded: Partial<Arm> = { d: [0.16, 1, 0.3], x: 0.84, w: 0, t: 0.5 }

/** On the mat, facing the beam or away from it. */
export const relaxed: Pose = change(stance, {
  f: 0,
  u: 1.055,
  g: ground,
  bend: -1,
  nod: 0,
  arms: { d: [0.2, -1, 0.05], x: 0.93, w: 0 },
  ll: { ...on(0.06, 0.1, ground), q: 14 },
  rl: { ...on(0.02, -0.1, ground), q: -16 },
})
const chalked = hand(-0.165, -0.27, 0.3)

const wait: Key[] = [
  { at: 0, to: {} },
  { at: 0.5, to: { la: chalked, ra: { ...chalked }, nod: 16, bend: 5 } },
  { at: 0.8, to: { la: hand(-0.165, -0.24, 0.31), ra: hand(-0.165, -0.3, 0.29) } },
  { at: 1.1, to: { la: hand(-0.165, -0.3, 0.29), ra: hand(-0.165, -0.24, 0.31) } },
  { at: 1.4, to: { la: hand(-0.165, -0.24, 0.31), ra: hand(-0.165, -0.3, 0.29) } },
  { at: 1.7, to: { la: chalked, ra: chalked } },
  { at: 2.3, to: { arms: { d: [0.3, -1, 0.05], x: 0.95 }, nod: 0, bend: -2, l: 0.02, u: 1.066 } },
  { at: 3, to: { arms: { d: [0.22, -1, 0.1], x: 0.93 }, nod: 4, l: -0.015 } },
  { at: 4.4, to: { l: 0.02, nod: -4, turn: 8 } },
  { at: 5.6, to: { arms: { d: [0.2, -1, 0.05], x: 0.93 }, l: 0, nod: 0, turn: 0, u: 1.055, bend: -1 } },
]

const urcare: Key[] = [
  { at: -1.15, to: {} },
  { at: -0.92, to: { f: 0.1, ll: { p: [0.22, 0.09, ground + 0.07], heel: 20 }, arms: { d: [0.25, -0.8, 0.45] } } },
  { at: -0.72, to: { f: 0.2, u: 1.0, pitch: 12, ll: { ...on(0.44, 0.09, ground), heel: 0 }, nod: 12 } },
  { at: -0.56, to: { f: 0.3, rl: { p: [0.26, -0.09, ground + 0.06], heel: 24 }, arms: hand(-0.1, -0.05, 0.42) } },
  {
    at: -0.4,
    to: {
      f: 0.33,
      u: 0.93,
      pitch: 26,
      rl: { ...on(0.44, -0.09, ground), heel: 0 },
      la: { ...on(1.12, 0.036), q: -12 },
      ra: { ...on(1.12, -0.036), q: 12 },
      nod: -4,
    },
  },
  { at: -0.17, to: { f: 0.24, u: 0.7, pitch: 40, legs: { heel: 26 }, bend: 6 } },
  { at: 0.04, to: { f: 0.45, u: 1.06, pitch: 44, legs: { heel: 55 }, bend: -2 } },
  { at: 0.16, to: { f: 0.6, u: 1.3, pitch: 58, legs: free([0.06, -1, 0.05]), bend: 8 } },
  { at: 0.4, to: { f: 0.78, g: 0, u: 0.56, pitch: 72, legs: free([0.1, -0.5, 0.95], 0.58), bend: 26 } },
  {
    at: 0.6,
    to: {
      f: 0.79,
      u: 0.42,
      pitch: 50,
      bend: 34,
      ll: { ...on(1.02, 0, 0), heel: 24, q: 8 },
      rl: { ...on(0.8, 0, 0), heel: 40, q: -10 },
    },
  },
  { at: 0.76, to: { f: 0.82, u: 0.46, pitch: 38, nod: -12, arms: { ...hand(0.08, -0.2, 0.42) } } },
  {
    at: 1.05,
    to: {
      f: 0.9,
      u: 0.86,
      pitch: 14,
      bend: 6,
      arms: { d: [0.4, 0.05, 0.9], x: 0.94 },
      ll: { heel: 4 },
      rl: { heel: 24 },
    },
  },
  { at: 1.24, to: { f: 1.0, u: 1.04, pitch: 2, bend: -4, arms: { d: [0.3, 1, 0.3], x: 0.97 }, nod: -6 } },
  { at: 1.36, to: { f: 1.12, ll: { p: [1.24, 0.03, 0.05], heel: 24 } } },
  {
    at: 1.5,
    to: {
      f: 1.24,
      ll: { ...on(1.46), heel: 0, q: 10 },
      rl: { p: [0.8, 0, 0], heel: 34 },
      arms: { d: [0.8, 0.6, 0.2] },
    },
  },
  { at: 1.62, to: { f: 1.31, rl: { p: [1.02, -0.05, 0.03], heel: 40 } } },
  {
    at: 1.75,
    to: { f: 1.346, u: 1.066, pitch: 0, bend: -3, nod: -2, rl: { ...on(1.24), heel: 0, q: -16 }, arms: side },
  },
]

/** On tiptoe along the beam. The free foot dips below the edge as it passes. */
const wave = (up: number): Change => ({ la: { d: [1, up, 0.14] }, ra: { d: [1, -up, 0.14] } })
const mers: Key[] = [
  { at: -0.45, to: {} },
  {
    at: -0.24,
    to: { f: 0.07, u: 1.12, ll: { heel: 30 }, rl: { p: [-0.02, -0.085, 0], heel: 50, q: -8 }, nod: 5 },
  },
  { at: -0.12, to: { f: 0.15, u: 1.12, rl: { p: [0.18, -0.1, -0.07], heel: 62 }, ...wave(0.12) } },
  { at: 0, to: { f: 0.29, u: 1.128, ll: { heel: 40 }, rl: { ...on(0.42), heel: 36, q: -8 } } },
  { at: [0.1, 0.12], to: { f: 0.41, u: 1.135, ll: { p: [0.13, 0, 0], heel: 58 } } },
  { at: [-0.13, 0.94], to: { f: 0.52, u: 1.12, ll: { p: [0.52, 0.1, -0.07], heel: 62 }, ...wave(-0.1) } },
  { at: [0, 1], to: { f: 0.65, u: 1.128, ll: { ...on(0.78), heel: 36, q: 8 }, rl: { heel: 40 } } },
  { at: [0.1, 1.12], to: { f: 0.77, u: 1.135, rl: { p: [0.44, 0, 0], heel: 58 } } },
  { at: [-0.13, 1.94], to: { f: 0.87, u: 1.12, rl: { p: [0.86, -0.1, -0.07], heel: 62 }, ...wave(0.12) } },
  { at: [0, 2], to: { f: 1.0, u: 1.128, rl: { ...on(1.14), heel: 36, q: -14 }, ll: { heel: 42 } } },
  { at: [0.2, 2], to: { f: 1.12, u: 1.12, ll: { p: [1.12, 0.09, -0.05], heel: 56 }, ...wave(0.02) } },
  { at: [0.37, 2], to: { f: 1.21, u: 1.09, ll: { ...on(1.36), heel: 14, q: 10 }, rl: { heel: 14, q: -16 } } },
  { at: [0.55, 2], to: { f: 1.246, u: 1.066, nod: -2, legs: { heel: 0 }, arms: side } },
]

const cumpana: Key[] = [
  { at: -0.35, to: {} },
  { at: -0.1, to: { f: 0.03, u: 1.06, pitch: 4, arms: high, rl: { heel: 34 }, nod: -6 } },
  { at: 0.06, to: { f: 0.04, u: 1.062, pitch: 10, rl: { p: [-0.13, 0, 0.01], heel: 52 } } },
  { at: 0.24, to: { f: 0.045, pitch: 22, bend: -12, rl: free([0.05, -0.86, -0.5]) } },
  {
    at: [0.1, 1.1],
    to: {
      f: 0.06,
      u: 1.012,
      pitch: 68,
      roll: -5,
      bend: -34,
      nod: -34,
      rl: free([0.07, -0.6, -0.8], 0.996),
      la: { d: [1, 0.24, -0.1], x: 0.985 },
      ra: { d: [0.16, 1, 0.42], x: 0.985 },
    },
  },
  { at: [0, 1.9], to: { pitch: 73, bend: -36, rl: free([0.07, -0.56, -0.83], 0.998) } },
  { at: [0, 3], to: { pitch: 71, bend: -36 } },
  {
    at: [0.42, 3],
    to: {
      f: 0.03,
      u: 1.066,
      pitch: 20,
      roll: 0,
      bend: -10,
      nod: -10,
      rl: free([0.05, -0.9, -0.42]),
      arms: { d: [1, 0.3, 0.1] },
    },
  },
  { at: [0.62, 3], to: { f: 0.015, pitch: 6, rl: { ...on(-0.115, 0, 0.012), heel: 50 }, bend: -4 } },
  { at: [0.8, 3], to: { f: 0, u: 1.066, pitch: 1, rl: { ...on(-0.11), heel: 20 }, arms: side } },
  { at: [1.05, 3], to: { f: -0.004, u: 1.066, pitch: 0, bend: -3, nod: -2, rl: { heel: 0 } } },
]

const saritura: Key[] = [
  { at: -0.95, to: {} },
  {
    at: -0.72,
    to: {
      f: 0.1,
      u: 1.06,
      ll: { heel: 26 },
      rl: { p: [0.12, -0.08, 0.03], heel: 52 },
      arms: { d: [1, 0.35, 0.2] },
    },
  },
  {
    at: -0.48,
    to: {
      f: 0.31,
      u: 1.03,
      rl: { ...on(0.46), heel: 6, q: -10 },
      ll: { p: [0.11, 0, 0], heel: 48 },
      pitch: 4,
      nod: 2,
    },
  },
  {
    at: -0.24,
    to: {
      f: 0.42,
      u: 0.89,
      pitch: 9,
      bend: 6,
      ll: { p: [0.22, 0.07, 0.05], heel: 62 },
      rl: { heel: 0 },
      arms: { d: [0.55, -0.8, -0.25] },
    },
  },
  {
    at: -0.1,
    to: { f: 0.5, u: 0.97, ll: free([0.03, -0.75, 0.55]), rl: { heel: 26 }, arms: { d: [0.8, -0.3, 0.45] } },
  },
  {
    at: 0.01,
    fly: true,
    to: {
      f: 0.6,
      u: 1.13,
      pitch: 4,
      bend: -6,
      ll: free([0.03, -0.3, 0.95], 0.996),
      rl: { heel: 56 },
      la: { d: [0.9, 0.35, 0.4], x: 0.98 },
      ra: { d: [0.75, 0.7, 0.3], x: 0.98 },
    },
  },
  { at: 0.1, to: { f: 0.678, u: 1.27, rl: free([0.03, -0.75, -0.66], 0.99), nod: -8 } },
  {
    at: 0.25,
    to: {
      f: 0.81,
      u: 1.34,
      pitch: 6,
      bend: -14,
      ll: free([0.02, 0.02, 1], 1),
      rl: free([0.02, -0.22, -1], 1),
      la: { d: [1, 0.3, 0.1] },
      ra: { d: [0.35, 1, 0.3] },
    },
  },
  {
    at: 0.42,
    to: { f: 0.955, u: 1.2, pitch: 5, ll: free([0.02, -0.72, 0.62], 0.985), rl: free([0.02, -0.4, -0.92], 0.99) },
  },
  {
    at: 0.52,
    to: {
      f: 1.04,
      u: 1.08,
      ll: { ...on(1.16), heel: 34, q: 8 },
      rl: free([0.02, -0.6, -0.78]),
      arms: { d: [1, 0.4, 0.15] },
    },
  },
  {
    at: 0.7,
    to: {
      f: 1.1,
      u: 0.92,
      pitch: 12,
      bend: 4,
      ll: { heel: 0 },
      rl: free([0.03, -0.72, -0.66], 0.95),
      arms: { d: [1, 0.05, 0.3] },
    },
  },
  {
    at: 0.92,
    to: {
      f: 1.1,
      u: 1.0,
      pitch: 6,
      bend: -4,
      rl: { ...on(0.9, -0.03, 0.05), heel: 60 },
      arms: { d: [0.7, 0.75, 0.2] },
    },
  },
  { at: 1.12, to: { f: 1.06, u: 1.045, pitch: 1, rl: { ...on(0.94), heel: 26, q: -16 } } },
  {
    at: 1.45,
    to: { f: 1.046, u: 1.066, pitch: 0, bend: -3, nod: -2, legs: { heel: 0 }, ll: { q: 10 }, arms: side },
  },
]

const intoarcere: Key[] = [
  { at: -0.5, to: {} },
  { at: -0.24, to: { u: 1.0, arms: { d: [0.8, -0.5, 0.35] }, pitch: 2 } },
  { at: 0, to: { u: 1.135, legs: { heel: 48 }, arms: high, bend: -6, yaw: -4, turn: 0 } },
  { at: 0.17, to: { yaw: -48, turn: 44, ll: { q: -36 }, rl: { q: -62 } } },
  { at: 0.36, to: { yaw: -134, turn: -30, ll: { q: -118 }, rl: { q: -146 } } },
  { at: 0.55, to: { yaw: -180, turn: 0, ll: { q: -164 }, rl: { q: -190 }, u: 1.135, legs: { heel: 48 } } },
  { at: 0.86, to: { legs: { heel: 6 }, u: 1.066, arms: { d: [0.7, 0.7, 0.2] }, bend: -3 } },
  { at: 1.35, to: { legs: { heel: 0 }, u: 1.066, arms: side } },
]

const roata: Key[] = [
  { at: -0.95, to: {} },
  { at: -0.62, to: { f: 0.03, u: 1.06, arms: high, rl: { heel: 20 }, ll: free([0.03, -0.86, 0.5]), bend: -8 } },
  { at: -0.34, to: { f: 0.2, u: 0.99, pitch: 14, ll: { ...on(0.47), heel: 0, q: 4 }, rl: { heel: 46 }, nod: 4 } },
  {
    at: -0.12,
    to: {
      f: 0.41,
      u: 0.9,
      pitch: 74,
      yaw: -10,
      roll: -8,
      bend: 2,
      rl: free([0.04, -0.9, -0.42]),
      arms: { d: [0.14, 1, 0.2], x: 0.992 },
    },
  },
  {
    at: 0.02,
    to: {
      f: 0.51,
      u: 0.84,
      yaw: -50,
      roll: -72,
      pitch: 62,
      nod: -14,
      la: { ...on(0.77), q: 62 },
      rl: free([0.35, -0.88, -0.3], 0.995),
      ll: { heel: 26 },
    },
  },
  {
    at: 0.2,
    to: {
      f: 0.68,
      u: 0.87,
      yaw: -84,
      roll: -134,
      pitch: 10,
      bend: 0,
      ll: free([0.5, -0.85, 0.05]),
      rl: free([0.95, -0.42, 0], 0.998),
      ra: { ...on(1.03), q: 90 },
      la: { q: 80 },
    },
  },
  {
    at: 0.5,
    to: {
      f: 0.9,
      u: 0.955,
      yaw: -90,
      roll: -180,
      pitch: 0,
      nod: -22,
      legs: free([0.95, -0.5, 0], 1),
      la: { q: 90 },
    },
  },
]

const val: Key[] = [
  { at: -0.4, to: {} },
  {
    at: 0,
    to: { u: 0.86, f: -0.02, legs: { heel: 26 }, pitch: 22, bend: 30, nod: 22, arms: { d: [0.25, -0.8, 0.6] } },
  },
  {
    at: 0.32,
    to: { u: 0.89, f: 0.05, pitch: -8, bend: 16, nod: 24, arms: { d: [0.45, -0.95, -0.2] }, legs: { heel: 36 } },
  },
  {
    at: 0.62,
    to: { u: 1.0, f: 0.07, pitch: -16, bend: -22, nod: -16, arms: { d: [0.75, 0.05, -0.65] }, legs: { heel: 44 } },
  },
  {
    at: 0.95,
    to: { u: 1.11, f: 0.01, pitch: -2, bend: -14, nod: -12, arms: { d: [0.3, 1, -0.05] }, legs: { heel: 48 } },
  },
  { at: 1.25, to: { u: 1.08, bend: -6, nod: -4, arms: { d: [0.8, 0.6, 0.15] }, legs: { heel: 24 } } },
  { at: 1.7, to: { f: -0.004, u: 1.066, pitch: 0, bend: -3, nod: -2, arms: side, legs: { heel: 0 } } },
]

const pirueta: Key[] = [
  { at: -0.6, to: {} },
  {
    at: -0.3,
    to: {
      u: 0.96,
      f: 0.01,
      pitch: 3,
      la: { d: [1, 0, 0.1] },
      ra: { d: [0.25, -0.05, 1], x: 0.86, t: 0 },
      rl: { heel: 20 },
      twist: 8,
    },
  },
  {
    at: -0.05,
    to: {
      f: 0.09,
      u: 1.08,
      pitch: 0,
      ll: { heel: 40 },
      rl: { p: [-0.09, -0.02, 0.03], heel: 60 },
      twist: 0,
      yaw: -8,
      turn: 8,
    },
  },
  {
    at: 0.12,
    to: {
      f: 0.11,
      u: 1.14,
      yaw: -64,
      turn: 50,
      ll: { heel: 52, q: -44 },
      rl: free([0.42, -0.72, 0.5], 0.7),
      arms: rounded,
      bend: -4,
    },
  },
  { at: 0.3, to: { yaw: -156, turn: -20, ll: { q: -136 }, rl: free([0.46, -0.66, 0.56], 0.64) } },
  { at: 0.48, to: { yaw: -246, turn: 46, ll: { q: -226 } } },
  { at: 0.66, to: { yaw: -324, turn: 14, ll: { q: -306 } } },
  { at: 0.84, to: { yaw: -360, turn: 0, u: 1.14, ll: { q: -346, heel: 50 }, rl: free([0.36, -0.8, 0.4], 0.74) } },
  {
    at: 1.1,
    to: {
      f: 0.05,
      u: 1.08,
      arms: { d: [0.7, 0.8, 0.25], x: 0.95 },
      rl: { ...on(-0.1, -0.02, 0.02), heel: 54 },
      ll: { heel: 30, q: -350 },
    },
  },
  { at: 1.3, to: { f: 0.01, u: 1.066, rl: { ...on(-0.11), heel: 24, q: -16 }, ll: { heel: 8 } } },
  { at: 1.85, to: { f: -0.004, bend: -3, nod: -2, legs: { heel: 0 }, arms: side } },
]

const snap: V = [0.03, -0.96, 0.3]
const flic: Key[] = [
  { at: -1.05, to: {} },
  { at: -0.72, to: { f: 0.04, u: 1.07, arms: high, rl: { heel: 24 }, ll: free([0.03, -0.84, 0.54]), bend: -8 } },
  { at: -0.4, to: { f: 0.28, u: 1.0, pitch: 12, ll: { ...on(0.55), heel: 0, q: 4 }, rl: { heel: 50 } } },
  {
    at: -0.15,
    to: {
      f: 0.52,
      u: 0.9,
      pitch: 70,
      yaw: -10,
      roll: -8,
      bend: 2,
      rl: free([0.04, -0.9, -0.42]),
      arms: { d: [0.14, 1, 0.2], x: 0.992 },
    },
  },
  {
    at: 0,
    to: {
      f: 0.64,
      u: 0.85,
      yaw: -50,
      roll: -72,
      pitch: 62,
      nod: -14,
      la: { ...on(0.9), q: 62 },
      rl: free([0.25, -0.9, -0.3], 0.995),
      ll: { heel: 30 },
    },
  },
  {
    at: 0.13,
    to: {
      f: 0.84,
      u: 0.88,
      yaw: -88,
      roll: -138,
      pitch: 8,
      ll: free([0.3, -0.92, 0.05]),
      rl: free([0.5, -0.86, 0], 0.998),
      ra: { ...on(1.15), q: 110 },
      la: { q: 96 },
    },
  },
  {
    at: 0.27,
    to: {
      f: 1.04,
      u: 0.96,
      yaw: -228,
      roll: 0,
      pitch: 178,
      legs: free([0.03, -1, 0.02], 1),
      la: { q: 130 },
      ra: { q: 150 },
    },
  },
  {
    at: 0.4,
    to: {
      f: 1.24,
      u: 0.98,
      yaw: -186,
      pitch: 118,
      bend: 20,
      legs: free(snap, 0.98),
      arms: { ...high, w: 0 },
      nod: 10,
    },
  },
  {
    at: 0.55,
    to: {
      f: 1.56,
      u: 0.9,
      yaw: -180,
      pitch: 34,
      bend: 18,
      ll: { ...on(1.78, 0.035), heel: 24, q: -180 },
      rl: { ...on(1.78, -0.035), heel: 24, q: -180 },
      arms: { d: [0.3, 0.7, 0.6] },
    },
  },
  {
    at: [-0.42, 2],
    to: {
      f: 1.76,
      u: 0.85,
      pitch: 2,
      bend: 8,
      nod: -4,
      legs: { heel: 0 },
      arms: { d: [0.25, -0.5, 0.85], x: 0.97 },
    },
  },
  {
    at: [-0.2, 2],
    to: {
      f: 2.04,
      u: 0.97,
      pitch: -28,
      bend: -14,
      nod: -24,
      legs: { heel: 48 },
      arms: { d: [0.16, 0.95, 0.35], x: 0.98 },
    },
  },
  {
    at: [-0.1, 2],
    to: {
      f: 2.2,
      u: 1.0,
      pitch: -74,
      bend: -34,
      nod: -34,
      legs: free([0.02, -1, -0.18], 1),
      arms: { d: [0.12, 1, -0.08], x: 0.99 },
    },
  },
  {
    at: [0, 2],
    to: {
      f: 2.4,
      u: 0.9,
      pitch: -128,
      bend: -38,
      la: { ...on(2.68, -0.035), q: -180 },
      ra: { ...on(2.68, 0.035), q: -180 },
      legs: free([0.02, -1, -0.24], 1),
    },
  },
  { at: [0.12, 2], to: { f: 2.64, u: 0.95, pitch: -184, bend: -20, legs: free([0.02, -1, -0.02], 1), nod: -20 } },
  {
    at: [0.25, 2],
    to: { f: 2.9, u: 1.0, pitch: -252, bend: 16, legs: free(snap, 0.98), nod: 6, arms: { ...high, w: 0 } },
  },
  {
    at: [0.38, 2],
    to: {
      f: 3.2,
      u: 0.93,
      pitch: -322,
      bend: 16,
      ll: { ...on(3.4, 0.035), heel: 26, q: -180 },
      rl: { ...on(3.4, -0.035), heel: 26, q: -180 },
      arms: { d: [0.3, 0.75, 0.6] },
    },
  },
  { at: [0.56, 2], to: { f: 3.36, u: 0.95, pitch: -354, bend: 4, legs: { heel: 4 }, arms: { d: [0.3, 0.2, 1] } } },
  { at: [-0.4, 4], to: { f: 3.4, u: 0.96, pitch: -360, bend: 2, nod: 0, arms: { d: [0.3, -0.7, 0.5] } } },
  {
    at: [-0.24, 4],
    to: { f: 3.42, u: 0.88, pitch: -352, bend: 6, legs: { heel: 2 }, arms: { d: [0.28, -0.95, -0.1] } },
  },
]

const together: Change = { ll: { ...on(0, 0.035), heel: 2, q: 0 }, rl: { ...on(0, -0.035), heel: 2, q: 0 } }
const tuck: V = [0.1, 0.25, 1]
const saltoFlight: Key[] = [
  {
    at: -0.24,
    to: {
      f: -0.02,
      u: 0.88,
      pitch: 8,
      bend: 6,
      nod: 0,
      turn: 0,
      arms: { d: [0.28, -0.95, -0.1], x: 0.965, w: 0 },
      ...together,
    },
  },
  { at: -0.1, to: { f: -0.05, u: 0.93, pitch: 4, bend: 0, legs: { heel: 14 }, arms: { d: [0.3, 0.1, 1] } } },
  {
    at: 0,
    fly: true,
    to: {
      f: -0.12,
      u: 1.14,
      pitch: -6,
      bend: -8,
      nod: -10,
      legs: { heel: 58 },
      arms: { d: [0.16, 1, 0.14], x: 0.98 },
    },
  },
  { at: 0.1, to: { pitch: -28, bend: 0, legs: free([0.03, -0.98, 0.2]), arms: { d: [0.2, 0.9, 0.5] } } },
  { at: 0.24, to: { pitch: -92, bend: 28, nod: 12, legs: free(tuck, 0.52), arms: hand(-0.03, -0.25, 0.2) } },
  { at: 0.4, to: { pitch: -182, bend: 36, nod: 16, legs: free(tuck, 0.46) } },
  { at: 0.56, to: { pitch: -268, bend: 30, legs: free([0.1, 0.05, 1], 0.54), nod: 6 } },
  {
    at: 0.7,
    to: { pitch: -322, bend: 10, legs: free([0.06, -0.8, 0.6], 0.88), arms: { d: [0.6, 0.1, 0.8], x: 0.95 } },
  },
  {
    at: 0.88,
    to: {
      f: -1.93,
      g: ground,
      u: 1.0,
      pitch: -352,
      bend: 6,
      nod: 6,
      ll: { ...on(-1.95, 0.1, ground), heel: 0, q: 14 },
      rl: { ...on(-1.95, -0.1, ground), heel: 0, q: -14 },
      arms: { d: [0.7, 0.2, 0.7] },
    },
  },
]
/** From a standstill, when the flic-flac before it never happened. */
const saltoAlone: Key[] = [
  { at: -1, to: {} },
  { at: -0.8, to: { f: 0, rl: { p: [-0.06, -0.05, 0.03], heel: 30 }, arms: { d: [0.8, 0.6, 0.3] } } },
  {
    at: -0.62,
    to: {
      u: 1.066,
      f: -0.02,
      rl: { ...on(0, -0.035), heel: 4, q: 0 },
      ll: { p: [0.05, 0.05, 0.02], heel: 20, q: 0 },
      arms: high,
    },
  },
  { at: -0.46, to: { ...together, u: 1.03, arms: { d: [0.4, 0.4, 0.9] } } },
  ...saltoFlight,
]

/** Hurdle, half turn over the hands, both feet to the mat facing the beam. */
const rondat: Key[] = [
  { at: -1.5, to: {} },
  {
    at: -1.32,
    to: {
      f: 0.2,
      pitch: 5,
      rl: { p: [0.24, -0.09, 0.06], heel: 40 },
      ll: { heel: 32 },
      la: { d: [0.6, -0.5, 0.6] },
      ra: { d: [0.6, -0.6, -0.5] },
      u: 1.03,
    },
  },
  { at: -1.16, to: { f: 0.46, u: 1.01, rl: { ...on(0.6), heel: 8, q: -6 }, ll: { p: [0.13, 0, 0], heel: 60 } } },
  {
    at: -1.0,
    to: {
      f: 0.72,
      u: 1.04,
      ll: { p: [0.64, 0.09, 0.12], heel: 56 },
      rl: { heel: 34 },
      la: { d: [0.6, -0.6, -0.5] },
      ra: { d: [0.6, -0.5, 0.6] },
    },
  },
  {
    at: -0.86,
    to: {
      f: 0.96,
      u: 1.0,
      ll: { ...on(1.08), heel: 8, q: 6 },
      rl: { p: [0.63, 0, 0.01], heel: 62 },
      arms: { d: [0.6, -0.4, 0.7] },
    },
  },
  {
    at: -0.72,
    fly: true,
    to: { f: 1.12, u: 1.08, ll: { heel: 52 }, rl: free([0.03, -0.45, 0.9], 0.72), arms: { d: [0.25, 0.8, 0.6] } },
  },
  {
    at: -0.5,
    to: { f: 1.4, u: 1.07, ll: { ...on(1.55), heel: 24, q: 4 }, rl: free([0.03, -0.75, 0.6], 0.86), arms: high },
  },
  {
    at: -0.3,
    to: {
      f: 1.56,
      u: 0.98,
      pitch: 14,
      ll: { p: [1.72, 0, 0], heel: 0 },
      rl: { ...on(1.42, 0, 0), heel: 50 },
      bend: -4,
    },
  },
  {
    at: -0.13,
    to: {
      f: 1.7,
      u: 0.89,
      pitch: 72,
      yaw: -10,
      roll: -8,
      rl: free([0.04, -0.9, -0.42]),
      arms: { d: [0.14, 1, 0.2], x: 0.992 },
    },
  },
  {
    at: 0,
    to: {
      f: 1.82,
      u: 0.85,
      yaw: -50,
      roll: -72,
      pitch: 62,
      nod: -14,
      la: { ...on(2.1), q: 62 },
      rl: free([0.25, -0.9, -0.3], 0.995),
      ll: { heel: 32 },
    },
  },
  {
    at: 0.12,
    to: {
      f: 2.02,
      u: 0.89,
      yaw: -88,
      roll: -138,
      pitch: 8,
      ll: free([0.3, -0.92, 0.05]),
      rl: free([0.5, -0.86, 0], 0.998),
      ra: { ...on(2.35), q: 110 },
      la: { q: 96 },
    },
  },
  {
    at: 0.26,
    to: {
      f: 2.26,
      u: 0.97,
      yaw: -228,
      roll: 0,
      pitch: 178,
      legs: free([0.03, -1, 0.02], 1),
      la: { q: 130 },
      ra: { q: 150 },
    },
  },
  {
    at: 0.38,
    fly: true,
    to: {
      f: 2.5,
      u: 1.02,
      yaw: -188,
      pitch: 142,
      bend: 6,
      legs: free([0.02, -1, 0.1], 0.99),
      arms: { ...high, w: 0 },
      nod: 4,
    },
  },
  {
    at: 0.62,
    to: { yaw: -180, pitch: 76, bend: 22, legs: free([0.03, -0.75, 0.66], 0.985), arms: { d: [0.3, 0.6, 0.9] } },
  },
  { at: 0.88, to: { pitch: 18, bend: 10, legs: free([0.06, -0.95, 0.3], 0.98), arms: { d: [0.6, 0.3, 0.8] } } },
  {
    at: 1.12,
    to: {
      f: 4.04,
      g: ground,
      u: 1.0,
      pitch: 4,
      bend: 6,
      nod: 6,
      ll: { ...on(4.1, -0.1, ground), heel: 0, q: -166 },
      rl: { ...on(4.1, 0.1, ground), heel: 0, q: -194 },
      arms: { d: [0.7, 0.2, 0.7] },
    },
  },
]

const drept: Key[] = [
  { at: -1.9, to: {} },
  {
    at: -1.7,
    to: {
      f: 0.18,
      pitch: 5,
      rl: { p: [0.2, -0.09, 0.05], heel: 40 },
      ll: { heel: 30 },
      la: { d: [0.6, -0.5, 0.6] },
      ra: { d: [0.6, -0.6, -0.5] },
      u: 1.04,
    },
  },
  { at: -1.52, to: { f: 0.44, u: 1.02, rl: { ...on(0.58), heel: 8, q: -6 }, ll: { p: [0.13, 0, 0], heel: 58 } } },
  {
    at: -1.36,
    to: {
      f: 0.7,
      u: 1.045,
      ll: { p: [0.62, 0.09, 0.1], heel: 54 },
      rl: { heel: 32 },
      la: { d: [0.6, -0.6, -0.5] },
      ra: { d: [0.6, -0.5, 0.6] },
    },
  },
  {
    at: -1.21,
    to: { f: 0.98, u: 1.02, ll: { ...on(1.12), heel: 8, q: 6 }, rl: { p: [0.61, 0, 0.01], heel: 60 } },
  },
  {
    at: -1.05,
    to: {
      f: 1.26,
      u: 1.045,
      rl: { p: [1.2, -0.09, 0.12], heel: 54 },
      ll: { heel: 34 },
      la: { d: [0.6, -0.5, 0.6] },
      ra: { d: [0.6, -0.6, -0.5] },
    },
  },
  {
    at: -0.9,
    to: { f: 1.56, u: 1.02, rl: { ...on(1.72), heel: 8, q: -6 }, ll: { p: [1.15, 0, 0.01], heel: 62 } },
  },
  {
    at: -0.75,
    to: {
      f: 1.86,
      u: 1.045,
      ll: { p: [1.8, 0.09, 0.12], heel: 54 },
      rl: { heel: 34 },
      la: { d: [0.6, -0.6, -0.5] },
      ra: { d: [0.6, -0.5, 0.6] },
    },
  },
  {
    at: -0.6,
    to: {
      f: 2.14,
      u: 1.0,
      ll: { ...on(2.3), heel: 6, q: 6 },
      rl: { p: [1.75, 0, 0.01], heel: 62 },
      arms: { d: [0.6, -0.8, -0.3] },
    },
  },
  {
    at: -0.42,
    fly: true,
    to: { f: 2.5, u: 1.08, ll: { heel: 52 }, rl: free([0.03, -0.6, 0.8], 0.78), arms: { d: [0.6, -0.8, -0.4] } },
  },
  {
    at: -0.18,
    to: {
      f: 3.04,
      u: 1.0,
      pitch: -4,
      ll: { ...on(3.18, 0.03), heel: 20, q: 4 },
      rl: { ...on(3.18, -0.03), heel: 20, q: -4 },
      arms: { d: [0.4, -0.6, 0.6] },
    },
  },
  { at: -0.09, to: { f: 3.12, u: 0.9, pitch: 2, legs: { heel: 6 }, arms: { d: [0.35, 0.1, 1] } } },
  {
    at: 0,
    fly: true,
    to: { f: 3.2, u: 1.15, pitch: 2, bend: -8, legs: { heel: 58 }, arms: { d: [0.2, 1, 0.2], x: 0.985 }, nod: -8 },
  },
  { at: 0.16, to: { pitch: -2, bend: -16, legs: free([0.03, -1, -0.12], 1), arms: { d: [0.3, 1, 0] } } },
  {
    at: 0.38,
    to: { pitch: 4, bend: 14, legs: free([0.85, -0.28, 0.75], 0.998), arms: { d: [0.55, 0.15, 0.95] }, nod: 4 },
  },
  { at: 0.6, to: { pitch: 2, bend: 0, legs: free([0.08, -1, 0.12], 0.99), arms: { d: [0.5, 0.95, 0.3] } } },
  {
    at: 0.86,
    to: {
      f: 4.3,
      g: ground,
      u: 1.0,
      pitch: 6,
      bend: 6,
      nod: 6,
      ll: { ...on(4.35, 0.1, ground), heel: 0, q: 14 },
      rl: { ...on(4.35, -0.1, ground), heel: 0, q: -14 },
      arms: { d: [0.7, 0.2, 0.7] },
    },
  },
]

/** Knees soak up the drop. */
export const landed: Pose = change(relaxed, {
  f: 0,
  u: 1.0,
  pitch: 6,
  bend: 6,
  nod: 6,
  ll: { ...on(0, 0.1, ground), q: 14 },
  rl: { ...on(0, -0.1, ground), q: -14 },
  arms: { d: [0.7, 0.2, 0.7], x: 0.965 },
})
const land: Key[] = [
  { at: 0, to: {} },
  { at: 0.13, to: { u: 0.78, f: -0.03, pitch: 26, bend: 12, arms: { d: [0.5, 0.1, 1] } } },
  { at: 0.3, to: { u: 0.74, pitch: 24 } },
  { at: 0.85, to: { u: 0.96, f: 0, pitch: 6, bend: 0, nod: -2, arms: { d: [0.6, 0.35, 0.8] } } },
  { at: 1.25, to: { u: 1.055, pitch: 0, bend: -6, nod: -10, arms: { d: [0.4, 0.9, 0.3], x: 0.98 } } },
  { at: 2.1, to: { arms: high, bend: -10 } },
]
/** Down on the seat, hands behind, and a look round for witnesses. */
const sat: Key[] = [
  { at: 0, to: {} },
  { at: 0.14, to: { u: 0.7, f: -0.08, pitch: 20, bend: 14, arms: { d: [0.5, 0.2, 1] } } },
  { at: 0.4, to: { u: 0.32, f: -0.36, pitch: -14, bend: 26, legs: { heel: -8 }, arms: { d: [0.6, -0.4, 0.4] } } },
  {
    at: 0.55,
    to: {
      u: 0.17,
      f: -0.44,
      pitch: -26,
      bend: 24,
      legs: { heel: -20 },
      la: { ...on(-0.78, 0.26, ground), q: 150 },
      ra: { ...on(-0.78, -0.26, ground), q: -150 },
      nod: 18,
    },
  },
  { at: 1.1, to: { pitch: -20, turn: 0, nod: 4 } },
  { at: 1.5, to: { turn: 38, nod: -8 } },
  { at: 2.1, to: { turn: 30 } },
]
const satSalute: Key[] = [
  { at: 0, to: {} },
  { at: 0.35, to: { turn: 0, f: -0.3, u: 0.26, pitch: 14, bend: 28, arms: { d: [0.3, -0.3, 1], w: 0, x: 0.95 } } },
  { at: 0.7, to: { f: -0.06, u: 0.66, pitch: 30, bend: 16, legs: { heel: 10 } } },
  { at: 1.05, to: { f: 0, u: 1.03, pitch: 4, bend: 0, legs: { heel: 0 }, arms: { d: [0.5, 0.2, 0.8] } } },
  { at: 1.35, to: { u: 1.055, pitch: 0, bend: -9, nod: -9, arms: high } },
  { at: 2.3, to: {} },
  { at: 2.8, to: { bend: 2, nod: 8, arms: { d: [0.22, -1, 0.1], x: 0.93 } } },
]
const salute: Key[] = [
  { at: 0, to: {} },
  {
    at: 0.5,
    to: {
      ll: { p: [0, 0.05, ground], q: 10 },
      rl: { p: [0, -0.05, ground], q: -10 },
      u: 1.07,
      bend: -13,
      nod: -11,
      arms: { d: [0.32, 1, -0.04], x: 0.99 },
    },
  },
  { at: 1.0, to: { twist: 26, turn: 16 } },
  { at: 1.7, to: { twist: -22, turn: -14 } },
  { at: 2.2, to: { twist: 0, turn: 0, bend: -6, arms: { d: [0.8, 0.5, 0.1] } } },
  { at: 2.8, to: { u: 1.055, bend: -1, nod: -4, arms: { d: [0.2, -1, 0.06], x: 0.93 } } },
]

/** Down with his back to the hall, he hops round to face it first. */
const turned = (foot: number, l: number, q: number, h = 0) => ({ w: 1 as const, p: [foot, l, ground + h] as V, q })
const aboutFace: Key[] = [
  { at: 0, to: {} },
  { at: 0.18, to: { u: 0.97, arms: { d: [0.8, 0.2, 0.5] } } },
  {
    at: 0.34,
    to: {
      u: 1.13,
      yaw: -70,
      turn: -34,
      ll: { ...turned(0.05, 0.06, -60, 0.05), heel: 40 },
      rl: { ...turned(-0.05, -0.06, -80, 0.05), heel: 40 },
      arms: { d: [0.6, 0.7, 0.4] },
    },
  },
  {
    at: 0.52,
    to: {
      u: 1.0,
      yaw: -168,
      turn: -8,
      ll: { ...turned(0, -0.06, -168), heel: 0 },
      rl: { ...turned(0, 0.06, -192), heel: 0 },
      arms: { d: [0.6, 0.6, 0.5] },
    },
  },
  {
    at: 0.86,
    to: {
      u: 1.07,
      yaw: -180,
      turn: 0,
      bend: -13,
      nod: -11,
      ll: { p: [0, -0.05, ground], q: -170 },
      rl: { p: [0, 0.05, ground], q: -190 },
      arms: { d: [0.32, 1, -0.04], x: 0.99 },
    },
  },
  { at: 1.25, to: { twist: 26, turn: 16 } },
  { at: 1.85, to: { twist: -22, turn: -14 } },
  { at: 2.3, to: { twist: 0, turn: 0, bend: -6, arms: { d: [0.8, 0.5, 0.1] } } },
  { at: 2.9, to: { u: 1.055, bend: -1, nod: -4, arms: { d: [0.2, -1, 0.06], x: 0.93 } } },
]

/** Off to the right of the beam. Both feet find the mat, then the seat does.
 * He is back on his feet and beside the place he starts from after `walk` metres. */
export function fall(walk: number): Plan {
  const n = Math.max(1, Math.ceil(Math.abs(walk) / 0.55))
  const keys: Key[] = [
    { at: 0, to: {} },
    {
      at: 0.16,
      to: {
        l: -0.13,
        u: 1.03,
        roll: 16,
        side: 14,
        la: { d: [0.8, 0.9, 0.2] },
        ra: { d: [1, -0.2, 0.3] },
        rl: free([0.75, -0.75, 0.15]),
        nod: 10,
      },
    },
    {
      at: 0.3,
      fly: true,
      to: {
        l: -0.27,
        u: 0.96,
        roll: 20,
        side: 6,
        ll: free([0.02, -1, 0.1], 0.95),
        rl: free([0.5, -0.95, 0.2], 0.93),
        arms: { d: [0.75, 0.8, 0.4] },
      },
    },
    {
      at: 0.66,
      to: {
        l: -0.6,
        g: ground,
        u: 0.98,
        roll: 6,
        side: 0,
        ll: { ...on(0.08, -0.5, ground), q: -6, heel: 8 },
        rl: { ...on(-0.05, -0.74, ground), q: -24, heel: 8 },
        arms: { d: [0.8, 0.3, 0.6] },
        nod: 14,
      },
    },
    {
      at: 0.84,
      to: { l: -0.68, u: 0.62, pitch: 26, bend: 20, roll: 4, legs: { heel: 14 }, arms: { d: [0.6, -0.2, 0.9] } },
    },
    {
      at: 1.06,
      to: {
        l: -0.86,
        f: -0.2,
        u: 0.24,
        pitch: -10,
        bend: 26,
        roll: 6,
        legs: { heel: -4 },
        ra: { ...on(-0.5, -1.1, ground), q: -140 },
        la: { d: [0.4, 0.1, 0.9], x: 0.9 },
        nod: 6,
      },
    },
    { at: 1.18, to: { u: 0.17, pitch: -18, la: hand(-0.1, -0.12, 0.38) } },
    { at: 1.55, to: { nod: -6, turn: 24, la: hand(-0.02, -0.28, 0.33) } },
    {
      at: 1.75,
      to: {
        f: -0.1,
        l: -0.74,
        u: 0.4,
        pitch: 28,
        bend: 26,
        nod: 4,
        turn: 0,
        legs: { heel: 16 },
        ra: { ...hand(0.05, -0.25, 0.36) },
        la: hand(0.05, -0.25, 0.36),
      },
    },
    {
      at: 2.0,
      to: {
        f: 0.02,
        l: -0.64,
        u: 0.88,
        pitch: 12,
        bend: 8,
        roll: 0,
        legs: { heel: 4 },
        arms: { d: [0.35, -0.9, 0.25], x: 0.9 },
      },
    },
  ]
  const facing = 88
  for (let i = 1; i <= n; i++) {
    const at = 2 + ((i - 0.15) / n) * 0.62,
      f = (walk * i) / n
    const left = i % 2 === 1
    keys.push({
      at,
      to: {
        f: f - 0.03,
        l: -0.68,
        u: 1.066,
        pitch: 2,
        yaw: (facing * i) / n,
        bend: -1,
        nod: 6,
        [left ? 'll' : 'rl']: { ...on(f + (left ? -0.1 : 0.1), -0.55, ground), q: (facing * i) / n, heel: 0 },
        arms: { d: [0.22, -1, 0.15], x: 0.93 },
      },
    })
  }
  keys.push({
    at: 2.75,
    to: {
      f: walk,
      l: -0.7,
      u: 1.055,
      yaw: facing,
      pitch: 0,
      ll: { ...on(walk - 0.1, -0.55, ground), q: 78, heel: 0 },
      rl: { ...on(walk + 0.1, -0.55, ground), q: 100, heel: 0 },
    },
  })
  return { keys }
}

const beside: Pose = change(relaxed, {
  f: 0,
  l: -0.7,
  yaw: 88,
  nod: 6,
  arms: { d: [0.22, -1, 0.15], x: 0.93 },
  ll: { ...on(-0.1, -0.55, ground), q: 78 },
  rl: { ...on(0.1, -0.55, ground), q: 100 },
})
/** Up through a front support and a straddle. `cross` puts the other foot ahead. */
export function climb(cross: boolean): Plan {
  const [ahead, behind] = [0.11, -0.11]
  const l = cross ? behind : ahead,
    r = cross ? ahead : behind
  const keys: Key[] = [
    { at: 0.25, to: {} },
    {
      at: 0.5,
      to: { l: -0.58, u: 0.98, pitch: 14, la: { ...on(-0.2, 0.02), q: 96 }, ra: { ...on(0.2, 0.02), q: 84 } },
    },
    { at: 0.68, to: { l: -0.6, u: 0.78, pitch: 16, legs: { heel: 20 }, nod: 0 } },
    { at: 0.84, to: { l: -0.46, u: 1.12, pitch: 10, legs: { heel: 56 }, nod: -6 } },
    { at: 1.06, to: { l: -0.19, g: 0, u: 0.2, pitch: 14, legs: free([0.04, -1, -0.1], 0.98), bend: -4 } },
    {
      at: 1.3,
      to: {
        l: -0.13,
        u: 0.24,
        pitch: 34,
        yaw: 60,
        rl: free([0.75, -0.55, -0.35], 0.93),
        ra: { ...on(0.22, 0.02), q: 60 },
      },
    },
    {
      at: 1.56,
      to: {
        l: 0,
        f: -0.06,
        u: 0.16,
        pitch: 12,
        yaw: 4,
        legs: free([0.42, -0.95, 0.1], 0.94),
        la: { ...on(0.24, 0.03), q: 4 },
        ra: { ...on(0.24, -0.03), q: -4 },
        bend: 4,
      },
    },
    { at: 1.82, to: { f: -0.02, u: 0.42, pitch: 58, legs: free([0.5, -0.85, -0.5], 0.8), bend: 10, yaw: 0 } },
    {
      at: 2.02,
      to: {
        f: -0.06,
        u: 0.42,
        pitch: 50,
        bend: 26,
        ll: { ...on(l), heel: 30, q: cross ? 16 : 10 },
        rl: { ...on(r), heel: 34, q: cross ? -10 : -16 },
      },
    },
    { at: 2.18, to: { u: 0.5, pitch: 34, arms: { ...hand(0.1, -0.2, 0.4) }, nod: -4 } },
    {
      at: 2.46,
      to: { f: -0.01, u: 0.93, pitch: 10, bend: 2, legs: { heel: 6 }, arms: { d: [0.8, 0.1, 0.5], x: 0.96 } },
    },
    { at: 2.7, to: { f: -0.004, u: 1.066, pitch: 0, bend: -3, nod: -2, legs: { heel: 0 }, arms: side } },
  ]
  return { keys, from: beside }
}

const settle = (from: Pose, keys: Key[]) => keys.reduce((pose, k) => change(pose, k.to), from)
const stand: Key[] = [{ at: 0, to: {} }]
export type Variant = 'aboutFace' | 'saltoAlone' | 'sat' | 'satSalute'
export const plans: Record<Exclude<Move, 'fall' | 'climb'> | Variant, Plan> = {
  wait: { keys: wait, from: relaxed },
  stand: { keys: stand },
  urcare: { keys: urcare, from: relaxed },
  mers: { keys: mers },
  cumpana: { keys: cumpana },
  saritura: { keys: saritura },
  intoarcere: { keys: intoarcere },
  roata: { keys: roata, about: { at: 0.5, travel: 1.8 } },
  val: { keys: val },
  pirueta: { keys: pirueta },
  flic: { keys: flic },
  salto: { keys: saltoFlight },
  saltoAlone: { keys: saltoAlone },
  rondat: { keys: rondat },
  drept: { keys: drept },
  land: { keys: land, from: landed },
  sat: { keys: sat, from: landed },
  salute: { keys: salute, from: settle(landed, land) },
  aboutFace: { keys: aboutFace, from: settle(landed, land) },
  satSalute: { keys: satSalute, from: settle(landed, sat) },
}

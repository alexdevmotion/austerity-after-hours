import { Euler, MathUtils, Quaternion } from 'three'

/** Offsets are left, up, forward. A limb direction is outward, up, forward,
 * so the same numbers mirror for the other side. Angles are degrees. */
export type V = readonly [number, number, number]
export interface Arm {
  /** From the shoulder, in the frame of the chest, and how straight the arm is. */
  d: V
  x: number
  /** Roll of the elbow about the arm. */
  t: number
  /** 1 rests the palm at `p`: forward, left and above the beam. */
  w: number
  p: V
  /** Heading of the fingers on the beam, and how far the wrist is cocked. */
  q: number
  k: number
}
export interface Leg {
  d: V
  x: number
  /** Pointed toes while the leg is free. */
  toe: number
  /** 1 stands on the ball of the foot at `p`. */
  w: number
  p: V
  heel: number
  q: number
  /** Turnout of the knee. */
  o: number
}
export interface Pose {
  /** Centre of the body: forward, up from `g`, left. */
  f: number
  u: number
  l: number
  /** Height of whatever is underneath, from the top of the beam. */
  g: number
  yaw: number
  roll: number
  /** Positive bows forwards, and tumbles forwards. */
  pitch: number
  bend: number
  side: number
  twist: number
  nod: number
  turn: number
  la: Arm
  ra: Arm
  ll: Leg
  rl: Leg
}
type Part<K> = { [P in keyof K]?: K[P] extends V | number ? K[P] : Part<K[P]> }
export type Change = Part<Pose> & { arms?: Partial<Arm>; legs?: Partial<Leg> }
/** Seconds, or seconds and beats. */
export type When = number | readonly [seconds: number, beats: number]
export interface Key {
  at: When
  to: Change
  /** The body is thrown from this key to the next one that places it: gravity
   * draws the arc, and poses struck in the air ride along. */
  fly?: boolean
}

const arm: Arm = { d: [0.16, -1, 0.06], x: 0.95, t: 0, w: 0, p: [0, 0, 0], q: 0, k: 0 }
const leg: Leg = { d: [0.03, -1, 0], x: 0.99, toe: 0.6, w: 1, p: [0, 0, 0], heel: 0, q: 0, o: 12 }
export const upright = 1.07
/** One foot in front of the other: where every element begins and ends. */
export const stance: Pose = {
  f: -0.004,
  u: 1.066,
  l: 0,
  g: 0,
  yaw: 0,
  roll: 0,
  pitch: 0,
  bend: -3,
  side: 0,
  twist: 0,
  nod: -2,
  turn: 0,
  la: { ...arm, d: [1, 0.05, 0.12], x: 0.965, t: 0 },
  ra: { ...arm, d: [1, 0.05, 0.12], x: 0.965, t: 0 },
  ll: { ...leg, p: [0.11, 0, 0], q: 10 },
  rl: { ...leg, p: [-0.11, 0, 0], q: -16 },
}

export function change(pose: Pose, to: Change): Pose {
  const { arms, legs, la, ra, ll, rl, ...rest } = to
  return {
    ...pose,
    ...(rest as Partial<Pose>),
    la: { ...pose.la, ...arms, ...(la as Partial<Arm>) },
    ra: { ...pose.ra, ...arms, ...(ra as Partial<Arm>) },
    ll: { ...pose.ll, ...legs, ...(ll as Partial<Leg>) },
    rl: { ...pose.rl, ...legs, ...(rl as Partial<Leg>) },
  }
}

/** Channel numbers of the flat pose. */
export const ch = {
  f: 0,
  y: 1,
  l: 2,
  /** Orientation of the body, a quaternion over left, up, forward. */
  q: 3,
  bend: 7,
  side: 8,
  twist: 9,
  nod: 10,
  turn: 11,
  arm: [12, 23],
  leg: [34, 46],
  /** Within an arm: direction 0–2, then these. */
  ax: 3,
  at: 4,
  aw: 5,
  ap: 6,
  aq: 9,
  ak: 10,
  /** Within a leg, likewise. */
  lx: 3,
  toe: 4,
  lw: 5,
  lp: 6,
  heel: 9,
  lq: 10,
  lo: 11,
} as const
export const channels = 58
const rad = MathUtils.DEG2RAD
const euler = new Euler(),
  spin = new Quaternion()

/** `size` scales Ilie's heights to a shorter body on the same beam. */
export function flatten(p: Pose, size: number, out = new Float32Array(channels)) {
  out[ch.f] = p.f
  out[ch.y] = p.g + p.u * size
  out[ch.l] = p.l
  spin.setFromEuler(euler.set(p.pitch * rad, p.yaw * rad, p.roll * rad, 'YZX')).toArray(out, ch.q)
  ;[p.bend, p.side, p.twist, p.nod, p.turn].forEach((a, i) => (out[ch.bend + i] = a * rad))
  ;[p.la, p.ra].forEach((a, i) => out.set([...a.d, a.x, a.t * rad, a.w, ...a.p, a.q * rad, a.k * rad], ch.arm[i]))
  ;[p.ll, p.rl].forEach((a, i) =>
    out.set([...a.d, a.x, a.toe, a.w, ...a.p, a.heel * rad, a.q * rad, a.o * rad], ch.leg[i])
  )
  return out
}

const sided = [
  ch.l,
  ch.q + 1,
  ch.q + 2,
  ch.side,
  ch.twist,
  ch.turn,
  ...ch.arm.flatMap((a) => [a + ch.ap + 1, a + ch.aq]),
  ...ch.leg.flatMap((a) => [a + ch.lp + 1, a + ch.lq]),
]
const along = [ch.f, ...ch.arm.map((a) => a + ch.ap), ...ch.leg.map((a) => a + ch.lp)]
const across = [ch.l, ...ch.arm.map((a) => a + ch.ap + 1), ...ch.leg.map((a) => a + ch.lp + 1)]
const headings = [...ch.arm.map((a) => a + ch.aq), ...ch.leg.map((a) => a + ch.lq)]

/** The same movement led by the other side of the body. */
export function mirror(c: Float32Array) {
  for (const [a, b] of [ch.arm, ch.leg])
    for (let i = 0; i < b - a; i++) {
      const v = c[a + i]
      c[a + i] = c[b + i]
      c[b + i] = v
    }
  for (const i of sided) c[i] = -c[i]
}
/** Turn the whole stage by half a turn and move it along the beam. */
export function reframe(c: Float32Array, shift: number, flip: boolean) {
  for (const i of along) c[i] = (flip ? -c[i] : c[i]) + shift
  if (!flip) return
  for (const i of across) c[i] = -c[i]
  for (const i of headings) c[i] += Math.PI
  // A half turn about the vertical, from the left.
  const [x, y, z, w] = c.subarray(ch.q, ch.q + 4)
  c.set([z, w, -x, -y], ch.q)
}
/** What a movement looks like played backwards by its mirror image: the way
 * out of a cartwheel, given the way in. */
function reversed(c: Float32Array, travel: number) {
  const r = c.slice()
  mirror(r)
  reframe(r, travel, true)
  return r
}

export interface Track {
  times: number[]
  /** Values and slopes, a row of channels per key. */
  values: Float32Array[]
  slopes: { in: Float32Array; out: Float32Array }[]
  /** From leaving the ground to meeting it again. */
  flights: [from: number, to: number][]
}
export interface Plan {
  keys: readonly Key[]
  from?: Pose
  /** Play the keys out again, mirrored and in reverse, about this moment. */
  about?: { at: number; travel: number }
}
const gravity = 9.81

/** Cubic curves that never swing past a key, so a planted foot stays planted.
 * Thrown stretches follow gravity, and the push before and the give after
 * them pick up its speed. */
export function compile({ keys, from = stance, about }: Plan, beat: number, size: number): Track {
  let pose = from
  const times: number[] = [],
    values: Float32Array[] = [],
    thrown: boolean[] = [],
    placed: boolean[] = []
  for (const k of keys) {
    pose = change(pose, k.to)
    times.push(typeof k.at === 'number' ? k.at : k.at[0] + k.at[1] * beat)
    values.push(flatten(pose, size))
    thrown.push(!!k.fly)
    placed.push(k.to.f !== undefined || k.to.u !== undefined || k.to.g !== undefined)
  }
  // A limb on its way to the beam already knows its mark.
  for (const limb of [...ch.arm, ...ch.leg])
    for (let i = values.length - 2; i >= 0; i--)
      if (!values[i][limb + ch.aw] && values[i + 1][limb + ch.aw])
        for (let k = ch.ap; k <= ch.lq; k++)
          if (limb >= ch.leg[0] || k < ch.ak) values[i][limb + k] = values[i + 1][limb + k]
  if (about)
    for (let i = values.length - 1; i >= 0; i--) {
      if (times[i] >= about.at - 1e-3) continue
      times.push(2 * about.at - times[i])
      const back = reversed(values[i], about.travel),
        before = values[values.length - 1]
      for (const h of headings) back[h] -= 2 * Math.PI * Math.round((back[h] - before[h]) / (2 * Math.PI))
      values.push(back)
      thrown.push(false)
      placed.push(true)
    }
  const n = values.length
  for (let i = 1; i < n; i++) {
    let dot = 0
    for (let k = 0; k < 4; k++) dot += values[i][ch.q + k] * values[i - 1][ch.q + k]
    if (dot < 0) for (let k = 0; k < 4; k++) values[i][ch.q + k] *= -1
  }
  const slopes = values.map(() => ({ in: new Float32Array(channels), out: new Float32Array(channels) }))
  for (let c = 0; c < channels; c++) {
    const step = (i: number) => (values[i + 1][c] - values[i][c]) / Math.max(1e-4, times[i + 1] - times[i])
    const turning = c >= ch.q && c < ch.q + 4
    for (let i = 1; i < n - 1; i++) {
      const a = step(i - 1),
        b = step(i)
      const h0 = times[i] - times[i - 1],
        h1 = times[i + 1] - times[i]
      let m = 0
      if (turning) m = Math.abs(a) < 1e-5 || Math.abs(b) < 1e-5 ? 0 : (a * h1 + b * h0) / (h0 + h1)
      else if (a * b > 0) m = (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b)
      slopes[i].in[c] = slopes[i].out[c] = m
    }
  }
  const flights: Track['flights'] = []
  thrown.forEach((fly, i) => {
    if (!fly || i + 1 >= n) return
    const to = Math.max(i + 1, placed.indexOf(true, i + 1))
    const span = times[to] - times[i]
    flights.push([times[i], times[to]])
    const drift = (values[to][ch.f] - values[i][ch.f]) / span
    const push = (values[to][ch.y] - values[i][ch.y]) / span + (gravity * span) / 2
    for (let k = i; k <= to; k++) {
      const t = times[k] - times[i]
      if (k > i && k < to) {
        values[k][ch.f] = values[i][ch.f] + drift * t
        values[k][ch.y] = values[i][ch.y] + (push - (gravity * t) / 2) * t
      }
      slopes[k].in[ch.f] = slopes[k].out[ch.f] = drift
      slopes[k].in[ch.y] = slopes[k].out[ch.y] = push - gravity * t
    }
    slopes[to].out[ch.f] *= 0.7
    slopes[to].out[ch.y] *= 0.7
  })
  return { times, values, slopes, flights }
}
export function sample({ times, values, slopes }: Track, t: number, out: Float32Array) {
  const n = times.length
  if (t <= times[0] || n === 1) return void out.set(values[0])
  if (t >= times[n - 1]) return void out.set(values[n - 1])
  let i = 1
  while (times[i] < t) i++
  const h = times[i] - times[i - 1],
    x = (t - times[i - 1]) / h
  const a = values[i - 1],
    b = values[i],
    m = slopes[i - 1].out,
    k = slopes[i].in
  const x2 = x * x,
    x3 = x2 * x
  const h00 = 2 * x3 - 3 * x2 + 1,
    h10 = (x3 - 2 * x2 + x) * h,
    h01 = 3 * x2 - 2 * x3,
    h11 = (x3 - x2) * h
  for (let c = 0; c < channels; c++) out[c] = h00 * a[c] + h10 * m[c] + h01 * b[c] + h11 * k[c]
}

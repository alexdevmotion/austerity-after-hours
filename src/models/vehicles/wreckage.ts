import { hitLimit, type Hit, type Wounds } from '../../dynamics/contract.ts'
import { vehicles } from '../../fleet.ts'
import { sizeOf } from './bodies/card.ts'
import { cardOf } from './bodies/roster.ts'
import { clamp, profile, smooth } from './profiles.ts'

export type BodySize = {
  w: number
  d: number
  height: number
  windshield?: number
  wheelbase?: number
  /** Measured bodies also know their front axle, the foot of the windscreen
   * along the car, and the heights of lamps and window sills. */
  axle?: number
  dash?: number
  lamp?: number
  belt?: number
}
export type Kind = 'dacia' | 'traffic' | 'van' | 'tram'

/** Hard points of a body in car space, enough to say what a blow reaches. */
export type Frame = {
  half: number
  wide: number
  height: number
  /** The passenger cell holds between these two bulkheads. */
  dash: number
  shelf: number
  /** Hub positions along the car. */
  front: number
  rear: number
  /** Heights of the bumpers, lamps and window sills. */
  bumper: number
  lamp: number
  belt: number
  /** Long bonnet that can fold, as opposed to a cab over the axle. */
  bonnet: boolean
}
const frames = new WeakMap<object, Map<Kind, Frame>>()
const stock = {}
/** One frame per body, so it can also stand for the body in a cache. */
export function frameOf(kind: Kind, size?: BodySize): Frame {
  const key = size ?? stock
  let kinds = frames.get(key)
  if (!kinds) frames.set(key, (kinds = new Map()))
  let frame = kinds.get(kind)
  if (!frame) kinds.set(kind, (frame = measure(kind, size)))
  return frame
}
function measure(kind: Kind, size?: BodySize): Frame {
  const bus = kind === 'tram',
    van = kind === 'van'
  const half = size ? size.d / 2 : bus ? 6.78 : van ? 2.49 : 2.17
  const wide = size ? size.w / 2 : bus ? 1.26 : van ? 1.02 : 0.84
  const height = size?.height ?? (bus ? 3.2 : van ? 2.43 : 1.45)
  // Lorries, trams and the ministry van seat the driver over the bumper.
  const flat = bus || (van && !size) || half > 2.8 || (size?.dash ?? 0) + half < 0.75
  const span = size?.wheelbase ?? (bus ? 7.4 : van && !size ? 3.18 : 2.52)
  const front = size?.axle ?? (half > 2.8 ? 1.4 - half : -span / 2)
  return {
    half,
    wide,
    height,
    dash: flat ? 0.85 - half : (size?.dash ?? -0.41 * half),
    shelf: flat ? half - 0.9 : 0.45 * half,
    front,
    rear: front + span,
    bumper: flat ? 0.55 : height > 1.7 ? 0.52 : 0.4,
    lamp: size?.lamp ?? (flat ? 0.78 : height > 1.7 ? 0.8 : 0.61),
    belt: size?.belt ?? (flat ? 1.35 : height > 1.7 ? 1.08 : 0.84),
    bonnet: !flat,
  }
}

/** The frame of a car on the road, from its physics identity. */
const known = new Map<number, Frame>()
export function bodyFrame(kind: string, style: number): Frame {
  if (kind === 'van' || kind === 'tram') return frameOf(kind)
  let f = known.get(style)
  if (!f) {
    const boxy = vehicles[style].heavy || style === 15,
      card = cardOf(style)
    f = card
      ? frameOf('dacia', sizeOf(card))
      : boxy
        ? frameOf('van', vehicles[style])
        : frameOf('dacia', profile(style).vintage ? undefined : vehicles[style])
    known.set(style, f)
  }
  return f
}

/** A hit prepared for thousands of vertices. */
type Blow = Hit & {
  /** Inverse reach along the panel and up it, and the length that crumples. */
  across: number
  up: number
  depth: number
  fold: number
  tent: number
  seed: number
  /** Side of the car that was hit, so that mirrored blows crease alike. */
  hand: number
}

/** Old saves and cars out of sight only know the four totals. Give them the
 * crash that most likely did it, a little off centre towards the worse side. */
function likely(d: Wounds, f: Frame): Hit[] {
  const hits: Hit[] = []
  const soft = f.half > 6 ? 0.62 : f.bonnet ? 1 : 0.82
  const lean = d.right > d.left ? 1 : -1
  for (const [loss, end] of [
    [d.front, -1],
    [d.rear, 1],
  ]) {
    if (loss <= 0) continue
    const crush = soft * (0.09 + 0.4 * loss) * Math.min(1, loss * 6)
    const y = f.bumper + 0.14
    hits.push({
      x: lean * 0.16 * f.wide,
      y,
      z: end * f.half,
      dx: 0,
      dz: -end,
      crush,
      radius: 0.5 + f.wide * 1.4 * loss,
      scrape: 0,
    })
    if (loss > 0.42)
      hits.push({
        x: -lean * 0.55 * f.wide,
        y,
        z: end * f.half,
        dx: 0,
        dz: -end,
        crush: crush * 0.5,
        radius: 0.34,
        scrape: 0.2,
      })
  }
  for (const [loss, side] of [
    [d.left, -1],
    [d.right, 1],
  ]) {
    if (loss <= 0) continue
    const z = Math.max(-0.42, Math.min(0.42, (d.rear - d.front) * 0.9)) * f.half - 0.08
    hits.push({
      x: side * f.wide,
      y: f.belt * 0.73,
      z,
      dx: -side,
      dz: 0,
      crush: soft * (0.05 + 0.29 * loss) * Math.min(1, loss * 6),
      radius: 0.56 + 0.5 * loss,
      scrape: 0.35,
    })
  }
  return hits
}

/** Worst first, so the result never depends on the order of the blows. */
export function blowsOf(d: Wounds, f: Frame): Blow[] {
  if (!(d.front > 0 || d.rear > 0 || d.left > 0 || d.right > 0 || d.hits?.length)) return []
  const hits = d.hits?.length ? d.hits.slice(0, hitLimit) : likely(d, f)
  const blows: Blow[] = []
  for (const h of hits) {
    if (!(h.crush > 0.001) && !(h.scrape > 0)) continue
    const along = h.dz * h.dz,
      size = Math.hypot(h.dx, h.dz) || 1
    // The metal shortens up to the firewall or the rear bulkhead. A blow on
    // the flank is spent before it reaches the middle of the car.
    const end = h.dz > 0 ? f.dash - h.z : h.z - f.shelf
    const depth = Math.max(
      0.42,
      along * Math.max(0.5, end) + (1 - along) * 0.94 * Math.min(f.wide, Math.abs(h.x) || f.wide)
    )
    const crush = Math.min(h.crush, 0.62 * depth)
    const reach = Math.max(h.radius, crush * 0.85, 0.16)
    const tall = Math.max(0.34, reach * 0.86) * (1 - h.scrape) + Math.max(0.13, reach * 0.24) * h.scrape
    blows.push({
      ...h,
      dx: h.dx / size,
      dz: h.dz / size,
      crush,
      across: 1 / (reach * (1 + 0.5 * h.scrape)),
      up: 1 / tall,
      depth,
      fold: Math.min(0.055, crush * 0.24) * (1 - 0.7 * h.scrape),
      tent: f.bonnet
        ? along * Math.min(0.24, 0.5 * Math.sqrt(crush * depth * 0.5)) * smooth((crush - 0.05) / 0.16)
        : 0,
      hand: (h.x || h.dx) < 0 ? -1 : 1,
      seed: Math.abs(Math.sin(Math.abs(h.x) * 12.9898 + h.z * 78.233 + crush * 37.719)) * 7,
    })
  }
  return blows.sort((a, b) => b.crush - a.crush || a.x - b.x || a.z - b.z || a.seed - b.seed)
}

/** Sharp-edged wave between -1 and 1. Sheet metal creases, it does not ripple. */
const crease = (v: number) => 4 * Math.abs(v - Math.floor(v) - 0.5) - 1

/** Written by `bend`. A plain record keeps the inner loop free of garbage. */
export const bent = { x: 0, y: 0, z: 0, push: 0, dent: 0, rub: 0 }

/** One spatial field moves every panel and everything bolted to it, so joints
 * stay closed on any mesh of the same car. Returns whether the point moved. */
export function bend(blows: readonly Blow[], f: Frame, x: number, y: number, z: number) {
  let ox = 0,
    oy = 0,
    oz = 0,
    spent = 0,
    whole = 1,
    rub = 0
  for (let i = 0; i < blows.length; i++) {
    const b = blows[i]
    const px = x - b.x,
      py = y - b.y,
      pz = z - b.z
    const t = px * b.dx + pz * b.dz
    if (t >= b.depth) continue
    const l = px * b.dz - pz * b.dx
    const across = l * b.across,
      up = py * b.up
    const u = across * across + up * up
    if (u >= 3.6) continue
    const core = u < 1 ? (1 - u) * (1 - u) * (1 + 2 * u) : 0
    const skirt = 1 - u / 3.6
    const reach = 0.84 * core + 0.16 * skirt * skirt
    // Hubs back up the arches, and the cell takes over behind the crumple zone.
    const side = b.dx * b.dx
    let brace = 1
    if (side > 0.2 && y < 0.8) {
      const hub = z < 0 ? z - f.front : z - f.rear
      if (hub * hub < 0.17) brace = 1 - 0.55 * side * (1 - (hub * hub) / 0.17) * smooth((0.8 - y) / 0.2)
    }
    const left = t <= 0 ? 1 : 1 - t / b.depth
    const push = b.crush * reach * left * brace * (1 - Math.min(1, spent / 0.46))
    if (push > 0.0004) {
      spent += push
      ox += b.dx * push
      oz += b.dz * push
      // Folds stand out of the skin: up on the bonnet, sideways on a wing.
      const strength = Math.min(1, push / (0.4 * b.crush + 0.02))
      const wx = x / f.wide,
        wy = (y - 0.5) / 0.42
      const nx = wx * wx * wx,
        ny = Math.max(-0.4, Math.min(1, wy * wy * wy)) * (y > f.belt + 0.12 ? 0.35 : 1)
      const ring = t * 3.1 * (1 - side) + side * Math.sqrt(u) * 1.7,
        v = l * b.hand
      const wave =
        0.58 * crease(ring + 0.62 * v + 0.21 * crease(v * 1.3 + b.seed * 3) + b.seed) +
        0.42 * crease(v * 2.3 - t * 1.7 + py * 1.1 + b.seed * 5)
      const amount = b.fold * strength * wave * smooth(left * 4)
      ox += nx * amount
      oy += ny * amount
      oz -= b.dz * (1 - Math.abs(nx)) * (1 - Math.abs(ny)) * amount * 0.4
      if (b.tent && t > 0 && y > 0.6) {
        // The lid cannot shorten. It breaks across the middle and stands up.
        const lid =
          smooth((y - 0.62) / 0.16) * (1 - smooth((y - f.belt - 0.12) / 0.16)) * (1 - 0.72 * wx * wx * wx * wx)
        const a = left + 0.13 * v + 0.03 * crease(v * 1.7 + b.seed)
        const peak = a < 0.56 ? a / 0.56 : (1 - a) / 0.44
        if (peak > 0) oy += b.tent * lid * peak * Math.min(1, reach * 1.35)
      }
      whole *= Math.exp(-(push + Math.abs(amount) * 0.8) / 0.115)
    }
    // Only what stands proud of the scraped plane touches the wall.
    if (u < 1) {
      const proud = 1 - smooth((t - 0.35 * b.crush - 0.02) / 0.07)
      if (proud > 0) {
        const rough = b.scrape + (1 - b.scrape) * 0.42 * Math.min(1, b.crush / 0.16)
        rub = Math.max(rub, rough * proud * Math.min(1, 1.6 * (1 - u)))
      }
    }
  }
  bent.x = x + ox
  bent.y = y + oy
  bent.z = z + oz
  bent.push = spent
  bent.dent = 1 - whole
  bent.rub = rub
  return spent > 0 || rub > 0
}

type Bumper = {
  /** 0 firm, 1 hanging with its free end on the road. */
  loose: number
  /** The free end: -1 left, 1 right. */
  side: number
  gone: boolean
}
/** 0 whole, 1 starred, 2 crazed all over, 3 out of its frame. */
type Pane = 0 | 1 | 2 | 3

/** What the same blows have done to the parts. The body, the lights on the
 * road, the leaks, the sounds and the HUD all read this one account. */
export type Condition = {
  /** Front left, front right, rear left, rear right: 1 shines, 0 is out. */
  lamps: [number, number, number, number]
  /** Left and right mirror still on the door. */
  mirrors: [boolean, boolean]
  /** Radians the lids stand open. */
  bonnet: number
  boot: number
  bumpers: [Bumper, Bumper]
  grille: boolean
  windscreen: Pane
  rearWindow: Pane
  windows: [Pane, Pane]
  /** Radians ajar: front left, front right, rear left, rear right. */
  doors: [number, number, number, number]
  /** Front left, front right, rear left, rear right. */
  wheels: { bent: number; flat: boolean }[]
  /** Rates of loss, 0 to 1. */
  coolant: number
  oil: number
  exhaust: number
}

const push = (blows: readonly Blow[], f: Frame, x: number, y: number, z: number) =>
  bend(blows, f, x, y, z) ? bent.push : 0

export function conditionOf(blows: readonly Blow[], f: Frame): Condition {
  const at = (x: number, y: number, z: number) => push(blows, f, x, y, z)
  const { half, wide, belt } = f
  const lamp = (side: number, end: number) => {
    const p = at(side * 0.7 * wide, f.lamp, end * (half - 0.07))
    return 1 - clamp((p - 0.045) / 0.045)
  }
  const nose = Math.max(at(-0.6 * wide, f.lamp, -half), at(0, f.lamp, -half), at(0.6 * wide, f.lamp, -half))
  const tail = Math.max(at(-0.6 * wide, f.lamp, half), at(0, f.lamp, half), at(0.6 * wide, f.lamp, half))
  const bumper = (end: number): Bumper => {
    const l = at(-0.7 * wide, f.bumper, end * half),
      r = at(0.7 * wide, f.bumper, end * half)
    const worst = Math.max(l, r, at(0, f.bumper, end * half) * 0.9)
    return { loose: smooth((worst - 0.07) / 0.16), side: r > l ? 1 : -1, gone: worst > 0.385 }
  }
  // A blow that lands on the glass itself counts more than a bent frame.
  const windscreen = Math.max(nose * (f.bonnet ? 0.92 : 1.45), 2.6 * at(0, belt + 0.25, f.dash + 0.16))
  const pane = (side: number): Pane => {
    const p = Math.max(at(side * wide, belt + 0.07, -0.32), at(side * wide, belt + 0.07, 0.24))
    return p > 0.085 ? 3 : p > 0.05 ? 2 : 0
  }
  const door = (side: number, z: number, start: number) => {
    const p = at(side * wide, 0.62, z)
    const ajar = p > 0.13 && p < 0.34 ? 0.09 + 0.5 * (p - 0.13) : nose > 0.44 ? 0.06 : 0
    // The next door or a jammed pillar keeps it from swinging further.
    return at(side * wide, 0.62, start) > 0.3 ? 0 : ajar
  }
  const mirror = (side: number) => {
    const z = f.dash + 0.18
    if (at(side * (wide + 0.08), belt + 0.09, z) > 0.045) return false
    return !blows.some((b) => b.dx * side < -0.6 && b.scrape > 0.45 && Math.abs(b.z - z) * b.across < 0.85)
  }
  const wheel = (side: number, z: number) => {
    const p = at(side * wide, 0.42, z)
    return { bent: smooth((p - 0.025) / 0.12), flat: p > 0.15 }
  }
  const radiator = at(0, f.lamp - 0.08, 0.22 - half)
  const latch = Math.max(
    at(0, belt, 0.1 - half),
    at(0.3 * wide, belt, 0.1 - half),
    at(-0.3 * wide, belt, 0.1 - half)
  )
  const lid = Math.max(
    at(0, belt, half - 0.1),
    at(0.4 * wide, belt, half - 0.1),
    at(-0.4 * wide, belt, half - 0.1)
  )
  return {
    lamps: [lamp(-1, -1), lamp(1, -1), lamp(-1, 1), lamp(1, 1)],
    mirrors: [mirror(-1), mirror(1)],
    // Popped on its safety catch, or thrown right open in a wreck.
    bonnet: !f.bonnet || latch < 0.07 ? 0 : latch < 0.37 ? 0.045 + 0.42 * (latch - 0.07) : 0.86,
    boot: !f.bonnet || lid < 0.06 ? 0 : 0.08 + 1.35 * Math.min(0.36, lid - 0.06),
    bumpers: [bumper(-1), bumper(1)],
    grille: nose < 0.27,
    windscreen: windscreen > 0.37 ? 3 : windscreen > 0.25 ? 2 : windscreen > 0.15 ? 1 : 0,
    rearWindow: tail > 0.27 ? 3 : tail > 0.2 ? 2 : 0,
    windows: [pane(-1), pane(1)],
    doors: [door(-1, 0.22, f.dash), door(1, 0.22, f.dash), door(-1, 0.98, 0.3), door(1, 0.98, 0.3)],
    wheels: [wheel(-1, f.front), wheel(1, f.front), wheel(-1, f.rear), wheel(1, f.rear)],
    coolant: clamp((radiator - 0.09) / 0.22),
    oil: clamp((Math.max(at(0, 0.3, f.front - 0.2), 0.62 * nose) - 0.12) / 0.2),
    exhaust: clamp((at(0.45 * wide, 0.34, half - 0.05) - 0.06) / 0.16),
  }
}

type Account = { mark: Float64Array; frame: Frame; blows: Blow[]; condition?: Condition }
/** One per body worn. A car keeps its stand-in on until the measured body is there. */
const accounts = new WeakMap<object, Account[]>()
export const markSize = 4 + 8 * hitLimit
/** Compare and store the numbers, since a car's record is edited in place. */
export function changed(mark: Float64Array, d: Wounds) {
  let fresh = false,
    k = 0
  const put = (v: number) => {
    if (mark[k] !== v) {
      mark[k] = v
      fresh = true
    }
    k++
  }
  put(d.front)
  put(d.rear)
  put(d.left)
  put(d.right)
  const n = d.hits ? Math.min(d.hits.length, hitLimit) : 0
  for (let i = 0; i < n; i++) {
    const h = d.hits![i]
    put(h.x)
    put(h.y)
    put(h.z)
    put(h.dx)
    put(h.dz)
    put(h.crush)
    put(h.radius)
    put(h.scrape)
  }
  while (k < markSize) put(0)
  return fresh
}
function account(d: Wounds, frame: Frame) {
  let list = accounts.get(d)
  if (!list) accounts.set(d, (list = []))
  let a = list.find((a) => a.frame === frame)
  if (!a) list.push((a = { mark: new Float64Array(markSize), frame, blows: [] }))
  if (changed(a.mark, d)) {
    a.blows = blowsOf(d, frame)
    a.condition = undefined
  }
  return a
}
/** Prepared blows of one car, worked out again only after another crash. */
export const blowsFor = (d: Wounds, f: Frame) => account(d, f).blows
/** Undefined for a car without a scratch. */
export function conditionFor(d: Wounds, f: Frame) {
  const a = account(d, f)
  return a.blows.length ? (a.condition ??= conditionOf(a.blows, f)) : undefined
}

type Wreck = { kind: string; style: number; damage: Wounds }
export const wreckOf = (car: Wreck) => conditionFor(car.damage, bodyFrame(car.kind, car.style))
const shining: Condition['lamps'] = [1, 1, 1, 1]
/** Front left, front right, rear left, rear right, 0 to 1. */
export const lampsOf = (car: Wreck) => wreckOf(car)?.lamps ?? shining

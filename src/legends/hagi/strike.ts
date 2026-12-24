import { clamp } from '../../world.ts'
import { advance, Ball } from './ball.ts'

/** How the boot meets the ball. `bend` −1 curls it to the kicker's left and
 * +1 to his right. `loft` +1 brushes up the back so that it climbs and
 * dips, −1 drives through the middle and keeps it low and fast. */
export interface Shape {
  bend: number
  loft: number
}
export interface Launch {
  /** Direction from the ball: 0 is straight at the goal line, + to +X. */
  yaw: number
  pitch: number
  speed: number
}
export type Target = { x: number; y: number }
export const fullBend = 64
const fullLoft = 46
const dt = 1 / 60

/** Boot speed a clean strike asks for. Bend and dip cost pace. */
export function pace(shape: Shape, distance: number) {
  const { bend, loft } = shape
  return 26.4 - 1.9 * Math.abs(bend) - 2.9 * Math.max(0, loft) + 2.6 * Math.max(0, -loft) + (distance - 20) * 0.4
}
export function strike(b: Ball, l: Launch, shape: Shape, seam = 0) {
  const flat = Math.cos(l.pitch) * l.speed
  b.vx = Math.sin(l.yaw) * flat
  b.vz = Math.cos(l.yaw) * flat
  b.vy = Math.sin(l.pitch) * l.speed
  const share = l.speed / 26
  b.wy = -shape.bend * fullBend * share
  const roll = (shape.loft > 0 ? fullLoft : 9) * shape.loft * share
  b.wx = Math.cos(l.yaw) * roll
  b.wz = -Math.sin(l.yaw) * roll
  b.seam = seam
  b.rolling = false
}

const probe = new Ball()
/** Where a launch crosses the goal line, or how far short it dies. A lob has
 * to arrive on the full, so there the first bounce is already short. */
export function crossing(
  from: Ball,
  l: Launch,
  shape: Shape,
  out: Target & { t: number; z: number },
  full = false
) {
  probe.copy(from)
  probe.frame = false
  strike(probe, l, shape)
  for (let i = 1; i <= 270; i++) {
    const x = probe.x,
      y = probe.y,
      z = probe.z
    advance(probe, dt)
    if (probe.z >= 0) {
      const u = -z / (probe.z - z || 1)
      out.x = x + (probe.x - x) * u
      out.y = y + (probe.y - y) * u
      out.t = (i - 1 + u) * dt
      out.z = 0
      return out
    }
    if ((full && i > 9 && probe.hits.length) || (probe.rolling && probe.speed < 1.5)) break
  }
  out.x = probe.x
  out.y = 0
  out.z = probe.z
  out.t = 4.5
  return out
}
const landing = { x: 0, y: 0, z: 0, t: 0 }

/** Find the kick that passes through `target` on the goal line, starting
 * from the last answer. The low road of the two, never above 26°. */
export function solve(from: Ball, target: Target, shape: Shape, last?: Launch, tries = 7): Launch {
  const d = Math.hypot(target.x - from.x, from.z)
  const speed = pace(shape, d)
  const l = last ?? { yaw: 0, pitch: 0, speed }
  if (!last) {
    l.yaw = Math.atan2(target.x - from.x, -from.z)
    l.pitch = 0.2
  }
  l.speed = speed
  // Metres of height for a radian of pitch, learnt from the last two tries:
  // a dipping ball near the top of its range answers far less than d.
  let gain = d,
    wasPitch = 0,
    wasY = 0
  for (let i = 0; i < tries; i++) {
    const at = crossing(from, l, shape, landing)
    const dx = target.x - at.x,
      dy = at.z < 0 ? target.y + 0.3 * -at.z : target.y - at.y
    if (Math.abs(dx) + Math.abs(dy) < 0.012) break
    l.yaw = clamp(l.yaw + (dx * Math.cos(l.yaw)) / d, -1.4, 1.4)
    const turn = l.pitch - wasPitch
    if (i && Math.abs(turn) > 1e-4 && at.z === 0) gain = clamp((at.y - wasY) / turn, 0.3 * d, 1.3 * d)
    wasPitch = l.pitch
    wasY = at.y
    l.pitch = clamp(l.pitch + dy / gain, 0.018, 0.46)
  }
  // Driven at the foot of the goal it stays on the grass, under any wall
  // that jumps.
  const skim = clamp((-shape.loft - 0.35) / 0.4, 0, 1) * clamp((0.7 - target.y) / 0.3, 0, 1)
  l.pitch += (0.012 - l.pitch) * skim
  return l
}

/** The lob keeps its angle and finds its pace instead. */
export const lobPitch = (loft: number) => 0.6 + 0.09 * loft
export function solveLob(from: Ball, target: Target, shape: Shape, last?: Launch, tries = 8): Launch {
  const d = Math.hypot(target.x - from.x, from.z)
  const l = last ?? { yaw: Math.atan2(target.x - from.x, -from.z), pitch: 0, speed: 25 }
  l.pitch = lobPitch(shape.loft)
  for (let i = 0; i < tries; i++) {
    const at = crossing(from, l, shape, landing, true)
    const dx = target.x - at.x
    // Falling steeply, a metre of height is a metre and a half of range.
    const short = at.z < 0 ? -at.z + 1.5 : clamp((target.y - at.y) * 1.3, -9, 9)
    if (at.z === 0 && Math.abs(dx) + Math.abs(short) < 0.02) break
    l.yaw = clamp(l.yaw + (dx * Math.cos(l.yaw)) / d, -1.4, 1.4)
    l.speed = clamp(l.speed + short * 0.3, 16, 34)
  }
  return l
}

/** The meter climbs to the top and falls again while the key is held. */
export const meterTime = 1.18
export const meter = (held: number) => {
  const t = (held / meterTime) % 2
  return t > 1 ? 2 - t : t
}
/** Where on the meter a clean strike sits. */
export const sweet = 0.76
/** Turn the released meter into the kick that is actually hit. Soft drops
 * short and hard climbs over; outside the band the boot also pulls it. */
export function release(
  planned: Launch,
  power: number,
  band: number,
  dice: number
): { launch: Launch; clean: boolean } {
  const off = power - sweet
  const clean = Math.abs(off) <= band
  const l = { ...planned }
  if (clean) return { launch: l, clean }
  if (off < 0) {
    const weak = clamp((-off - band) / (sweet - band), 0, 1)
    l.speed *= 1 - 0.52 * weak ** 1.15
  } else {
    const wild = clamp((off - band) / (1 - sweet - band), 0, 1)
    l.speed *= 1 + 0.1 * wild
    l.pitch += 0.014 + 0.085 * wild
  }
  l.yaw += (dice - 0.5) * 0.05 * clamp(Math.abs(off) * 4, 0.2, 1)
  return { launch: l, clean }
}

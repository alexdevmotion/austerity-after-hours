import { halfChannel, riverZ, channelWidth } from './city/riverPath.ts'
import { perimeterLimit, shoreDepth } from './fringe.ts'
import { deckEdge, inPass, insidePass } from './carpati.ts'
import { passDepth } from './carpati/terrain.ts'
import { borgoDeck } from './borgo/terrain.ts'
import { clamp, distance, type Point, type Pose } from './world.ts'
import type { Actor, Physics } from './physics.ts'

/** The river between its quays, where the railing is higher than a jump. */
const walled = (x: number, z: number) => z >= 311 && z <= 389 && Math.abs(x) <= 400

/** Distances in plan view. A bridge is dry all the way to the outside of its
 * parapet. The same 75 m openings and 25 m decks are drawn by riverScene. */
export function waterDepth(x: number, z: number) {
  if (x < -395 && z < -395) {
    const bank = inPass({ x, z }) ? passDepth(x, z) : shoreDepth(x, z)
    return Math.min(bank, deckEdge(x, z))
  }
  if (x > 395 && z < -395) return Math.min(shoreDepth(x, z), borgoDeck(x, z))
  const edge = Math.max(Math.abs(x), Math.abs(z))
  const shore = edge > 398 ? shoreDepth(x, z) : -64
  if (!walled(x, z)) return shore
  const toBridge = channelWidth / 2 - Math.abs(x - 100 * (Math.floor(x / 100) + 0.5))
  return Math.max(shore, Math.min(toBridge, halfChannel - Math.abs(z - riverZ(x))))
}

/** Reject spawning in the water, but never turn its surface into a fixture. */
export function drySite(p: Point, w: number, d: number, yaw: number, round: boolean) {
  const radius = (round ? w : Math.hypot(w, d)) * 0.5
  if (Math.max(Math.abs(p.x), Math.abs(p.z)) + radius < 405 && Math.abs(p.z - 350) > 24 + radius) return true
  const depth = waterDepth(p.x, p.z)
  if (round) return depth <= -radius
  if (depth > 0) return false
  if (depth < -radius * 1.7) return true
  const c = Math.cos(yaw) * 0.5,
    s = Math.sin(yaw) * 0.5
  for (const x of [-w, w])
    for (const z of [-d, d]) {
      if (waterDepth(p.x + c * x + s * z, p.z - s * x + c * z) > 0) return false
    }
  return true
}

export type WaterEvent = { actor: Actor; at: Point; speed: number; type: 'enter' | 'rescue' }
type Track = { shore?: Pose; wet: number; deep: number; cooldown: number }
// Crossing the channel takes 41 s at a stroll. Anyone in it for longer is shut in.
const patience = 45
const outOfDepth = 2.1
const canWade = (limit: number, depth: number) => limit <= 412 || depth <= 7.2
const immersion = (a: Actor, depth: number) => clamp(depth / (a.motor ? 4.7 : 2.1), 0, 1)

/** No collision wall. Shallows take kinetic energy, then a submerged
 * engine stalls. The tow returns the same vehicle, damage and occupants. */
export class Water {
  /** The coastal boat and swimming controller owns exactly one body.
   * Other occupants, dropped cargo and cars still use the tow service. */
  bather?: Actor
  private tracks = new WeakMap<Actor, Track>()
  readonly events: WaterEvent[] = []
  reset() {
    this.bather = undefined
    this.tracks = new WeakMap()
    this.events.length = 0
  }

  /** An autosave can catch a crossing midstream. Only resume a ford if the
   * newly loaded riverbank furniture still leaves room for the character. */
  resume(a: Actor, space: Physics) {
    if (a.floor !== 0) return false
    const depth = waterDepth(a.x, a.z)
    if (depth <= 0) return false
    if (
      a.person &&
      canWade(Math.max(Math.abs(a.x), Math.abs(a.z)), depth) &&
      space.clear(a, a.w, a.d, a.yaw, a.round, 0, a)
    ) {
      a.immersion = immersion(a, depth)
    } else {
      a.place(this.land(a, space))
    }
    return true
  }
  /** Help a wader out at the next step. False on dry land. */
  leave(a: Actor) {
    const t = this.tracks.get(a)
    if (!t?.wet) return false
    t.deep = outOfDepth
    return true
  }
  private land(a: Actor, space: Physics, shore?: Pose) {
    const source = shore && distance(shore, a) < 36 ? shore : a
    const yaw = source === a ? Math.atan2(a.x, a.z) : Math.atan2(a.x - source.x, a.z - source.z)
    const free = (p: Pose) => waterDepth(p.x, p.z) < -(a.d * 0.5 + 0.45) && space.canSpawn(a, p)
    // Keep the tow on the side it went in, turning the nose back uphill.
    for (let i = 0; i < 34; i++) {
      const n = i ? i * 4 : 1
      for (let j = 0; j < n; j++) {
        const theta = yaw + ((j % 2 ? 1 : -1) * Math.ceil(j * 0.5) * Math.PI * 2) / n
        const p = { x: source.x - Math.sin(theta) * i, z: source.z - Math.cos(theta) * i, yaw }
        if (free(p)) return p
      }
    }
    // A corrupt pose or unusual crowd cannot strand a character off-map.
    const x = clamp(Math.round(a.x / 100) * 100, -400, 400)
    const z = clamp(Math.round(a.z / 100) * 100, -400, 400)
    for (let i = 0; i <= 80; i++) {
      const p = {
        x: x + (i % 2 === 0 ? 2.36 : -2.36),
        z: z + Math.ceil(i * 0.5) * (z > 0 ? -1 : 1),
        yaw: z > 0 ? 0 : Math.PI,
      }
      if (free(p)) return p
    }
    return { x, z, yaw }
  }

  step(a: Actor, space: Physics, dt: number) {
    if (a === this.bather) {
      this.tracks.delete(a)
      return
    }
    if (!a.active || a.floor !== 0 || a.kind === 'tram') return
    const { x, z } = a
    const limit = Math.max(Math.abs(x), Math.abs(z))
    if (limit < 393 && Math.abs(z - 350) > 34) {
      if (a.immersion || this.tracks.has(a)) {
        this.tracks.delete(a)
        a.immersion = 0
      }
      return
    }
    const depth = waterDepth(x, z)
    let t = this.tracks.get(a)
    if (!t) {
      t = { wet: 0, deep: 0, cooldown: 0 }
      this.tracks.set(a, t)
    }
    t.cooldown = Math.max(0, t.cooldown - dt)
    if (depth <= 0) {
      if (depth < -(a.d * 0.5 + 0.6) && (!t.shore || distance(t.shore, a) > 0.65)) t.shore = { x, z, yaw: a.yaw }
      a.immersion = Math.max(0, a.immersion - dt * 4)
      t.deep = t.wet = 0
      return
    }
    const submersion = immersion(a, depth)
    if (!t.wet && !t.cooldown && a.speed > 0.95) {
      this.events.push({ actor: a, at: { x, z }, speed: Math.max(4, a.speed), type: 'enter' })
      t.cooldown = 0.84
    }
    t.wet += dt
    a.immersion = Math.min(submersion, a.immersion + dt * 2.35)
    const v = a.velocity
    const drag = a.motor ? 1.65 + 9.1 * submersion : a.person ? 1 + 14 * submersion : 4
    const k = Math.exp(-dt * drag)
    a.body.setLinearVelocity({ x: v.x * k, y: v.y * k })
    if (a.dead) return
    if (a.motor) a.body.setAngularVelocity(a.body.getAngularVelocity() * k)
    // On foot the interior channel is fordable, but reeds at the district
    // boundary give way to a deeper, open reservoir.
    const stuck = a.person
      ? !canWade(limit, depth) || (t.wet > patience && walled(x, z))
      : depth > (a.motor ? 2.15 : 1.55)
    // Only a call for help starts out of depth.
    t.deep = stuck || t.deep >= outOfDepth ? t.deep + dt : 0
    if (
      (limit <= perimeterLimit || insidePass(a)) &&
      depth < 20 &&
      t.deep < outOfDepth &&
      (a.person || t.wet < 6.5)
    )
      return
    if (a.prop) {
      a.active = false
    } else {
      const p = this.land(a, space, t.shore)
      a.place(p)
      if (a.person) {
        a.lift = a.drop = a.down = a.fallen = 0
        a.fall = undefined
      }
      this.events.push({ actor: a, at: { x, z }, speed: 0, type: 'rescue' })
    }
    this.tracks.delete(a)
  }
}

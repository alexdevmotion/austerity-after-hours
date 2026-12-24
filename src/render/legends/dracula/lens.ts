import * as T from 'three'
import type { Night, SceneName } from '../../../legends/dracula/night.ts'
import { airy, extent, footing, heightAt, pieces, type Room, type RoomId } from '../../../legends/dracula/plan.ts'
import { zoneOf } from './rooms.ts'

const { sin, cos, max, min, exp } = Math
const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }
const tall = new Map<RoomId, { x0: number; x1: number; z0: number; z1: number; top: number }[]>()
for (const p of pieces) {
  if (p.kind === 'flight' || p.kind === 'curtain' || p.kind === 'sheet') continue
  const e = extent(p),
    list = tall.get(p.room) ?? []
  list.push({ x0: p.x - e.x, x1: p.x + e.x, z0: p.z - e.z, z1: p.z + e.z, top: p.h })
  tall.set(p.room, list)
}
const bump = (id: RoomId, x: number, y: number, z: number, floor: number) =>
  tall
    .get(id)
    ?.some((b) => y < floor + b.top + 0.1 && x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1)
/** The great hall is one volume with a deck and a flight of stairs in it. */
function hall(x: number, y: number, z: number) {
  if (x < 0.14 || x > 15.7 || z < -12.86 || z > 12.86) return undefined
  if (y < 0.16 || y > 9.6) return false
  if ((x < 3.2 || (x < 4.6 && z < -9.25)) && y > 4.5 && y < 5.36) return false
  if (z < -9.45 && x > 4.4 && x < 13.6 && y < (5.2 * (13.6 - x)) / 9.2 + 0.2 && y > (5.2 * (13.6 - x)) / 9.2 - 5)
    return false
  return !(y < 4.6 ? bump('hall', x, y, z, 0) : bump('gallery', x, y, z, 5.2))
}
/** Whether the camera may hang here, and in which room that is. */
function space(r: Room, x: number, y: number, z: number): Room | undefined {
  if (zoneOf[r.id] === 'hall') {
    const clear = hall(x, y, z)
    if (clear !== undefined) return clear ? r : undefined
  }
  const next = airy(r, x, z)
  if (!next) return
  const floor = heightAt(next, x, z)
  if (y < floor + 0.16 || y > floor + next.h - (next.h > 4 ? 0.5 : 0.24)) return
  return bump(next.id, x, y, z, floor) ? undefined : next
}

/** Eye, target and vertical field of view, moving from the first to the
 * second over the length of the cut. */
type Cut = {
  at: number
  eye: number[]
  look: number[]
  fov: number
  eye2?: number[]
  look2?: number[]
  fov2?: number
  focus?: number
}
const shots: Partial<Record<SceneName, readonly Cut[]>> = {
  arrival: [
    { at: 0, eye: [3.4, 1.05, 3.5], look: [-6, 1.7, 4.75], fov: 34, eye2: [3.1, 1.1, 3.9], fov2: 31 },
    {
      at: 3.4,
      eye: [5.9, 1.72, 9.15],
      look: [1.3, 1.42, 10.05],
      fov: 33,
      eye2: [5.6, 1.7, 9.2],
      fov2: 31,
      focus: -1,
    },
    {
      at: 6.5,
      eye: [3.85, 1.84, 8.7],
      look: [1.62, 1.55, 9.86],
      fov: 33,
      eye2: [3.7, 1.8, 8.85],
      fov2: 31,
      focus: -1,
    },
  ],
  blackout: [
    { at: 0, eye: [13.9, 2.2, 9.6], look: [3, 2.7, -1.5], fov: 54, eye2: [13.5, 2.25, 9.3] },
    { at: 2.9, eye: [2.9, 1.5, 8.7], look: [5.2, 1.5, 9.75], fov: 36, eye2: [3.1, 1.5, 8.8], focus: -1 },
    { at: 5.2, eye: [6.6, 1.5, 7.4], look: [8.6, 4.4, -11.4], fov: 46, look2: [6.4, 5.6, -11.6] },
  ],
  midnight: [
    { at: 0, eye: [11.6, 0.95, 5.2], look: [4.6, 1.75, 9.4], fov: 40, eye2: [9.6, 1.05, 6.4], fov2: 36 },
    {
      at: 4.6,
      eye: [6.5, 1.66, 9.02],
      look: [4.6, 1.58, 9.42],
      fov: 30,
      eye2: [6.2, 1.66, 9.1],
      fov2: 27,
      focus: -1,
    },
    // From behind the counter: his back, and the moon he leaves by.
    { at: 8.2, eye: [1.7, 1.72, 10.9], look: [8, 2.7, 5.9], fov: 46, look2: [9, 5.6, 3.4], fov2: 52 },
  ],
  dawn: [{ at: 0, eye: [3.6, 2.7, 5.6], look: [16, 3.9, -0.6], fov: 54, eye2: [4.6, 2.3, 4.9], fov2: 50 }],
  finale: [
    { at: 0, eye: [14.3, 2.5, -7.4], look: [6.4, 1.9, 2.8], fov: 52, eye2: [13.4, 2.1, -6], fov2: 48 },
    {
      at: 4.6,
      eye: [8.5, 1.6, 0.3],
      look: [5.4, 1.52, 1.42],
      fov: 32,
      eye2: [8.1, 1.6, 0.5],
      fov2: 28,
      focus: -1,
    },
    { at: 10, eye: [9.4, 1.55, 7.6], look: [7.9, 1.42, 2.4], fov: 40, eye2: [9, 1.55, 7.1], fov2: 36 },
  ],
}

/** The camera behind Ilie's shoulder, and the cuts of each scene. */
export function lens() {
  const eye = new T.Vector3(),
    look = new T.Vector3(),
    aim = new T.Vector3()
  let boom = 2.4,
    field = 58,
    height = 1.5,
    last = ''
  const wide = (cam: T.PerspectiveCamera, fov: number) =>
    // Hold the width of the frame on a tall screen.
    cam.aspect < 1.2
      ? min(96, 2 * T.MathUtils.RAD2DEG * Math.atan((Math.tan((fov * Math.PI) / 360) * 1.2) / cam.aspect))
      : fov
  function set(cam: T.PerspectiveCamera, fov: number, focus = 0) {
    cam.fov = wide(cam, fov)
    cam.near = 0.06
    cam.far = 90
    cam.focus = focus
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  return {
    boom: () => boom,
    /** True on the first frame of a cut. */
    frame(n: Night, cam: T.PerspectiveCamera, dt: number, time: number): boolean {
      const s = n.scene
      const { hero, count } = n
      let cut = ''
      const breathe = calm.matches ? 0 : 1
      if (s?.name === 'caught') {
        cut = 'caught'
        // Through Ilie's eyes, against the wall behind him, then the cape.
        const t = T.MathUtils.smootherstep(s.time, 0.9, s.length)
        const ax = -sin(count.yaw),
          az = -cos(count.yaw)
        const y = footing(count) + 1.5
        let reach = 0.8
        for (let d = 0.8; d <= 1.95 && space(count.room, count.x + ax * d, y, count.z + az * d); d += 0.1)
          reach = d - 0.12
        reach = max(0.55, reach - 0.75 * t * breathe)
        eye.set(count.x + ax * reach, y - 0.06 + 0.08 * t, count.z + az * reach)
        look.set(count.x, y + 0.06, count.z)
        field = 56
      } else if (s && shots[s.name]) {
        const list = shots[s.name]!
        let i = list.length - 1
        while (list[i].at > s.time) i--
        const c = list[i],
          end = list[i + 1]?.at ?? s.length
        const t = T.MathUtils.smootherstep(s.time, c.at - 0.6, end + 0.6)
        cut = s.name + i
        eye.fromArray(c.eye)
        look.fromArray(c.look)
        if (c.eye2) eye.lerp(aim.fromArray(c.eye2), t)
        if (c.look2) look.lerp(aim.fromArray(c.look2), t)
        field = c.fov + ((c.fov2 ?? c.fov) - c.fov) * t
        cam.position.copy(eye)
        cam.lookAt(look)
        set(cam, field, c.focus ?? 0)
        const fresh = cut !== last
        last = cut
        return fresh
      } else if (n.hidden) {
        cut = 'hidden'
        const { out, eye: high } = n.hidden
        eye.set(
          hero.x - sin(out) * 0.35,
          footing(hero) + high + 0.006 * breathe * sin(time * 1.9),
          hero.z - cos(out) * 0.35
        )
        look.set(eye.x - sin(n.yaw) * cos(n.pitch), eye.y - sin(n.pitch), eye.z - cos(n.yaw) * cos(n.pitch))
        cam.position.copy(eye)
        cam.lookAt(look)
        set(cam, 54)
        const fresh = cut !== last
        last = cut
        return fresh
      }
      if (cut) {
        cam.position.copy(eye)
        cam.lookAt(look)
        set(cam, field, -1)
        const fresh = cut !== last
        last = cut
        return fresh
      }
      const fresh = last !== 'walk'
      last = 'walk'
      const running = hero.speed > 3.3 ? 1 : 0
      const k = fresh ? 1 : 1 - exp(-dt * 7)
      const floor = footing(hero)
      height += (1.56 - 0.5 * hero.crouch - height) * k
      field += (58 + 5 * running * breathe - field) * (fresh ? 1 : 1 - exp(-dt * 4))
      const fx = -sin(n.yaw),
        fz = -cos(n.yaw)
      const pitch = n.pitch
      // First step out to the shoulder, then back along the line of sight.
      let room = hero.room,
        x = hero.x,
        z = hero.z
      const y = floor + height
      const rx = -fz,
        rz = fx
      const side = 0.46
      let out = 0
      for (let s = 0.1; s <= side + 0.18; s += 0.09) {
        const next = space(room, x + rx * s, y, z + rz * s)
        if (!next) break
        out = max(0, min(side, s - 0.14))
        if (s <= side) room = next
      }
      x += rx * out
      z += rz * out
      const want = (n.act ? 2 : 2.55) + 0.3 * running - 0.35 * hero.crouch
      let reach = 0
      let r = room
      for (let s = 0.12; s <= want + 0.24; s += 0.12) {
        const next = space(r, x - fx * cos(pitch) * s, y + sin(pitch) * s, z - fz * cos(pitch) * s)
        if (!next) break
        r = next
        reach = min(want, max(0, s - 0.2))
      }
      boom = reach < boom || fresh ? reach : boom + (reach - boom) * (1 - exp(-dt * 3.4))
      const bob = breathe * min(1, hero.speed / 3) * 0.012
      eye.set(
        x - fx * cos(pitch) * boom,
        y + sin(pitch) * boom + bob * sin(time * (running ? 15 : 9)) + 0.004 * breathe * sin(time * 1.3),
        z - fz * cos(pitch) * boom
      )
      // Close quarters push the view over his head instead of into it.
      if (boom < 0.9) eye.y += 0.24 * (1 - boom / 0.9)
      look.set(eye.x + fx * cos(pitch), eye.y - sin(pitch), eye.z + fz * cos(pitch))
      cam.position.copy(eye)
      cam.lookAt(look)
      set(cam, field)
      return fresh
    },
    /** A still for the pages: the desk, or a table at the inn. */
    still(cam: T.PerspectiveCamera, from: readonly number[], to: readonly number[], fov: number) {
      last = 'still'
      cam.position.fromArray(from)
      cam.lookAt(look.fromArray(to))
      set(cam, fov)
    },
  }
}

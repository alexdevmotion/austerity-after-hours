import * as T from 'three'
import {
  hearth,
  oathAt,
  rampart,
  standable,
  stores,
  tents,
  type Memory,
  type MemoryScene,
} from '../../../legends/dracula/memory.ts'
import { wellFor, type Night, type SceneName } from '../../../legends/dracula/night.ts'
import {
  airy,
  extent,
  footing,
  heightAt,
  house,
  pieces,
  portrait,
  slab,
  type Room,
  type RoomId,
} from '../../../legends/dracula/plan.ts'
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
const posts = pieces.filter((p) => p.kind === 'column').map((p) => p.z)
/** The great hall is one volume with a deck and a flight of stairs in it. */
function hall(x: number, y: number, z: number, court = false) {
  if (x < 0.14 || x > 15.7 || z < -12.86 || z > 12.86) return undefined
  if (y < 0.16 || y > 9.6) return false
  if ((x < 3.2 || (x < 4.6 && z < -9.25)) && y > 4.5 && y < 5.36) return false
  if (z < -9.45 && x > 4.4 && x < 13.6 && y < (5.2 * (13.6 - x)) / 9.2 + 0.2 && y > (5.2 * (13.6 - x)) / 9.2 - 5)
    return false
  // In 1462 there is a table, a hearth and the posts of the gallery.
  if (court)
    return (
      !(x < 1.1 && Math.abs(z + 1) < 2) && !(Math.abs(x - 3.1) < 0.44 && posts.some((p) => Math.abs(z - p) < 0.44))
    )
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
const recall: Cut[] = [{ at: 0, eye: [], look: [], fov: 44, fov2: 36 }]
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
  // Whole, with the wall behind him where his shadow goes first, and held:
  // nothing that happens to him may be lost in a cut.
  midnight: [
    { at: 0, eye: [5.5, 1.28, 6.9], look: [5.2, 1.3, 11], fov: 40, eye2: [5.4, 1.22, 7.5], fov2: 38 },
    // At his elbow, low: the coat comes apart against the moon he leaves by.
    { at: 8.6, eye: [3.75, 1.05, 11.6], look: [6.3, 2.05, 10], fov: 50, look2: [8.2, 3.1, 8], fov2: 56 },
  ],
  wake: [
    {
      at: 0,
      eye: [2.62, 6.86, 12.3],
      look: [0.55, 6.62, 9.7],
      fov: 44,
      eye2: [2.56, 6.84, 12.05],
      fov2: 41,
    },
    {
      at: 4.4,
      eye: [1.72, 6.86, 10.85],
      look: [0.8, 6.8, 9.5],
      fov: 34,
      eye2: [1.66, 6.86, 10.78],
      fov2: 31,
      focus: -1,
    },
  ],
  dawn: [{ at: 0, eye: [3.6, 2.7, 5.6], look: [16, 3.9, -0.6], fov: 54, eye2: [4.6, 2.3, 4.9], fov2: 50 }],
  finale: [
    // The well, in the yard, at six in the morning.
    { at: 0, eye: [2.1, 1.5, 3], look: [0.2, 1.05, 0.4], fov: 38, eye2: [1.9, 1.46, 2.7] },
    { at: wellFor, eye: [8, 1.25, 4.7], look: [5.4, 1.26, 1.4], fov: 42, eye2: [7.8, 1.2, 4.4], fov2: 39 },
    {
      at: 13.6,
      eye: [8.1, 1.62, 0.6],
      look: [5.4, 1.56, 1.4],
      fov: 32,
      eye2: [7.9, 1.62, 0.7],
      fov2: 29,
      focus: -1,
    },
    // Over Ilie's shoulder, and over the samovar.
    { at: 17.6, eye: [13.15, 2.1, 5.45], look: [7.4, 1.4, 2.2], fov: 35, eye2: [13, 2.1, 5.4], fov2: 32 },
  ],
}

/** The same for the memory. The camp and the wall are shot in the frame of
 * the camp, the oath in that of the house and the well in its own. */
const past: Partial<Record<MemoryScene, readonly Cut[]>> = {
  open: [
    { at: 0, eye: [-15, 8.6, 31], look: [1, 2.2, -8], fov: 46, eye2: [-12, 7.6, 29.5] },
    {
      at: 3.4,
      eye: [1.5, 0.95, 20.2],
      look: [-0.05, 1.12, 22.6],
      fov: 36,
      eye2: [1.3, 0.92, 20.6],
      fov2: 33,
      focus: -1,
    },
  ],
  raid: [
    { at: 0, eye: [3.4, 1.7, 14.6], look: [-4, 3, -8], fov: 46, eye2: [2.6, 1.6, 13.8] },
    { at: 3.7, eye: [4.6, 1.5, 2.4], look: [0, 2.7, -11], fov: 42, eye2: [4.2, 1.45, 1.6], fov2: 39 },
  ],
  talk: [
    { at: 0, eye: [-3, 13.4, -43.1], look: [0.5, 11, -36], fov: 52, eye2: [-2.6, 13.2, -42.7] },
    {
      at: 4.4,
      eye: [2.5, 12.78, -40.5],
      look: [-0.3, 12.5, -39.62],
      fov: 34,
      eye2: [2.35, 12.76, -40.45],
      fov2: 31,
      focus: -1,
    },
    {
      at: 9.7,
      eye: [-1.05, 12.8, -40.55],
      look: [0.85, 12.42, -39.55],
      fov: 40,
      eye2: [-0.98, 12.8, -40.52],
      fov2: 37,
    },
  ],
  oath: [
    { at: 0, eye: [9.2, 2.25, 8.8], look: [9.2, 1.5, -2.7], fov: 40, eye2: [9.2, 1.95, 7.2], fov2: 36 },
    { at: oathAt, eye: [8.58, 1.06, 0.62], look: [9.2, 1.46, -2.7], fov: 41, eye2: [8.66, 1.05, 0.4], fov2: 38 },
    {
      at: 10.4,
      eye: [9.86, 1.62, -1.1],
      look: [9.2, 1.68, -2.7],
      fov: 32,
      eye2: [9.78, 1.62, -1.2],
      fov2: 29,
      focus: -1,
    },
    { at: 14.1, eye: [7.7, 2.5, -5.6], look: [9.5, 1.3, 2.4], fov: 48, eye2: [7.9, 2.35, -5.2], fov2: 46 },
  ],
  // Locked off, so that five centuries pass between two frames.
  well: [{ at: 0, eye: [2.1, 1.5, 3], look: [0.2, 1.05, 0.4], fov: 38 }],
}
/** Whether the camera may hang here on the field: not inside a tent, a hay
 * mound or the smoke of the one fire. */
function clear(m: Memory, x: number, y: number, z: number) {
  if (m.act === 'wall') return Math.abs(x) < 9.4 && z > -1.35 && z < 0.95
  if (Math.abs(x) > 27 || Math.abs(z) > 30) return false
  for (const t of tents) {
    const d = Math.hypot(x - t.x, z - t.z)
    if (d < t.r + 0.25 && y < 1.9 + (t.h - 1.7) * (1 - d / (t.r + 0.25))) return false
  }
  if (y < 2.4 && Math.hypot(x - stores[0].x, z - stores[0].z) < 1.9) return false
  if (y < 1.7 && Math.hypot(x - hearth.x, z - hearth.z) < 0.9) return false
  return y > 1.75 || standable('camp', x, z, 0.12) || Math.abs(x) > 24 || Math.abs(z) > 23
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
  let depth = 90
  function set(cam: T.PerspectiveCamera, fov: number, focus = 0) {
    cam.fov = wide(cam, fov)
    cam.near = 0.06
    cam.far = depth
    cam.focus = focus
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  /** One of the listed cuts. True on its first frame. */
  function cutTo(cam: T.PerspectiveCamera, list: readonly Cut[], name: string, time: number, length: number) {
    let i = list.length - 1
    while (list[i].at > time) i--
    const c = list[i],
      end = list[i + 1]?.at ?? length
    const t = T.MathUtils.smootherstep(time, c.at - 0.6, end + 0.6)
    eye.fromArray(c.eye)
    look.fromArray(c.look)
    if (c.eye2) eye.lerp(aim.fromArray(c.eye2), t)
    if (c.look2) look.lerp(aim.fromArray(c.look2), t)
    field = c.fov + ((c.fov2 ?? c.fov) - c.fov) * t
    cam.position.copy(eye)
    cam.lookAt(look)
    set(cam, field, c.focus ?? 0)
    const fresh = name + i !== last
    last = name + i
    return fresh
  }
  return {
    boom: () => boom,
    /** True on the first frame of a cut. */
    frame(n: Night, cam: T.PerspectiveCamera, dt: number, time: number): boolean {
      depth = 90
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
        return cutTo(cam, shots[s.name]!, s.name, s.time, s.length)
      } else if (s?.name === 'recall') {
        // Into the frame, or down on to the stone.
        const { room, x, z } = hero.room.id === 'crypt' ? slab : portrait
        const y = heightAt(house(room), x, z)
        const stone = room === 'crypt'
        recall[0].eye = stone ? [x + 1.75, y + 2.1, z + 1.1] : [2.5, y + 1.66, z + 0.35]
        recall[0].look = stone ? [x, y + 1.25, z] : [0, y + 1.72, z]
        recall[0].eye2 = stone ? [x + 0.62, y + 2.45, z + 0.12] : [0.86, y + 1.78, z]
        recall[0].look2 = stone ? [x, y + 1.25, z] : [0, y + 1.8, z]
        return cutTo(cam, recall, 'recall', s.time, s.length)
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
    /** 1462: its cuts, and the view over the voivode's shoulder. */
    relive(m: Memory, cam: T.PerspectiveCamera, dt: number, time: number): boolean {
      const { scene: s, hero, act } = m
      depth = act === 'hall' ? 90 : 230
      const list = s && past[s.name]
      if (list) return cutTo(cam, list, 'past ' + s.name, s.time, s.length)
      const breathe = calm.matches ? 0 : 1
      const name = 'past ' + act
      const fresh = last !== name
      last = name
      const k = fresh ? 1 : 1 - exp(-dt * 7)
      const running = hero.speed > 3.3 ? 1 : 0
      height += (1.68 - 0.56 * hero.crouch - height) * k
      field += (58 + 5 * running * breathe - field) * (fresh ? 1 : 1 - exp(-dt * 4))
      const off = act === 'wall' ? rampart : { x: 0, y: 0, z: 0 }
      const open = (x: number, y: number, z: number) =>
        act === 'hall' ? !!hall(x, y, z, true) : clear(m, x, y, z)
      const fx = -sin(m.yaw),
        fz = -cos(m.yaw)
      const { pitch } = m
      let out = 0
      for (let d = 0.1; d <= 0.68; d += 0.09) {
        if (!open(hero.x - fz * d, height, hero.z + fx * d)) break
        out = max(0, min(0.5, d - 0.14))
      }
      const x = hero.x - fz * out,
        z = hero.z + fx * out
      const want = 2.75 + 0.3 * running - 0.2 * hero.crouch
      let reach = 0
      for (let d = 0.12; d <= want + 0.24; d += 0.12) {
        const y = height + sin(pitch) * d
        if (y < 0.2 || !open(x - fx * cos(pitch) * d, y, z - fz * cos(pitch) * d)) break
        reach = min(want, max(0, d - 0.2))
      }
      boom = reach < boom || fresh ? reach : boom + (reach - boom) * (1 - exp(-dt * 3.4))
      const bob = breathe * min(1, hero.speed / 3) * 0.012
      eye.set(
        x - fx * cos(pitch) * boom + off.x,
        height + sin(pitch) * boom + bob * sin(time * (running ? 15 : 9)) + off.y,
        z - fz * cos(pitch) * boom + off.z
      )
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
      depth = 90
      cam.position.fromArray(from)
      cam.lookAt(look.fromArray(to))
      set(cam, fov)
    },
  }
}

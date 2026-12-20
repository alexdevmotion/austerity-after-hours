import * as T from 'three'
import { shoreGuests } from '../../litoral/pitches.ts'
import { makePerson, type PersonAction } from '../../models/people.ts'
import { postcard, type HolidayPose } from '../../models/summer/postcard.ts'
import type { Beach } from '../../litoral/beach.ts'

type Guest = HolidayPose & {
  index: number
  center: T.Vector3
  action: PersonAction
  pair: number
  offset: number
  moving: boolean
  close: boolean
  distance: number
}
type Strip = { guests: Guest[]; batch?: ReturnType<typeof postcard> }
type Model = { actor: ReturnType<typeof makePerson>; guest?: Guest }

export function sunbathers(scene: T.Scene) {
  const strips = new Map<number, Strip>()
  const casts = new Map<number, Model>()
  const group = new T.Group()
  group.name = 'Pe nisip • Costinești'
  shoreGuests.forEach(({ home: p, seed, i, partner, towel }, index) => {
    const pair = Math.floor(i / 2)
    const key = Math.floor((p.z - 891) / 64)
    const strip = strips.get(key) ?? { guests: [] as Guest[] }
    const action: PersonAction = partner ? { gaze: { x: partner.x, y: 1.55, z: partner.z } } : { towel: true }
    strip.guests.push({
      p,
      index,
      seed,
      action,
      towel,
      pair,
      offset: towel ? (p.x * 0.37 + p.z * 0.51) % 7 : (i % 2) * 0.5,
      center: new T.Vector3(p.x, towel ? 0.375 : 0.86, p.z),
      distance: 0,
      at: 0,
      phase: 0,
      greet: false,
      far: false,
      moving: false,
      close: false,
    })
    strips.set(key, strip)
  })
  const frustum = new T.Frustum(),
    projection = new T.Matrix4(),
    sphere = new T.Sphere()
  const nearby: Guest[] = []
  const used = new Set<number>()
  let tick = 0
  return function show(cam: T.PerspectiveCamera, time: number, beach: Beach) {
    const eye = cam.position
    if (eye.x < 950 || eye.x > 1188 || eye.z < 589 || eye.z > 1212) {
      group.removeFromParent()
      return
    }
    ++tick
    const cut = !group.parent
    if (cut) scene.add(group)
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    const detail = T.MathUtils.clamp(cam.projectionMatrix.elements[5] * 6.51, 8.6, 18.3)
    nearby.length = 0
    used.clear()
    for (const strip of strips.values()) {
      for (const g of strip.guests) {
        const guest = beach.guests[g.index]
        const a = guest.body
        g.moving = guest.moving || (beach.talking?.body === a && !!a)
        if (a?.active) sphere.center.set(a.x, a.lift + a.height * 0.5, a.z)
        else sphere.center.copy(g.center)
        sphere.radius = g.towel || g.moving ? 1.27 : 1.04
        const d2 = eye.distanceToSquared(sphere.center)
        g.far = !guest.hidden && d2 < (g.towel ? 84 : 96) ** 2 && frustum.intersectsSphere(sphere)
        if (!g.far) {
          g.close = false
          continue
        }
        g.distance = Math.sqrt(d2)
        if (g.towel) g.at = time + g.offset
        else {
          // One person has the floor, then the listener answers. Every few
          // turns someone gestures over a shoulder towards the sea.
          const turn = time / (7.07 + ((g.pair * 7) % 11) * 0.234) + g.pair * 0.279 + g.offset
          g.at = time + g.pair * 0.849 + g.offset * 6.28
          const part = (turn % 1) * 2
          g.phase = part < 1 ? part : 0
          g.greet = (Math.floor(turn) + g.pair + 2 * g.offset) % 4 === 1
        }
        if (g.moving || g.distance < detail + (g.close ? 1.65 : 0)) nearby.push(g)
        else g.close = false
      }
    }
    nearby.sort((a, b) => a.distance - b.distance)
    for (const g of nearby) {
      // Two displaced people may share a costume. Never draw one of
      // them back at the old blanket while the other uses that costume.
      let key = g.seed
      if (g.moving) while (used.has(key)) key += 32
      g.close = g.moving || (used.size < 7 && !used.has(key))
      if (!g.close) continue
      used.add(key)
      g.far = false
      let m = casts.get(key)
      if (!m) {
        m = { actor: makePerson('citizen', g.seed, 'turist') }
        casts.set(key, m)
      }
      const { root, animate } = m.actor
      const changed = cut || m.guest !== g || !root.parent
      m.guest = g
      root.name = g.towel ? 'La soare' : 'La povești'
      if (!root.parent) group.add(root)
      const guest = beach.guests[g.index]
      const a = guest.body?.active ? guest.body : undefined
      const towel = g.towel && guest.rise < 1 && !a?.fall && !a?.down
      const talking = !!a && beach.talking?.body === a
      const speaking = talking || (!g.moving && g.phase > 0)
      const action = g.action
      action.towel = towel
      action.towelRise = guest.rise
      action.task = speaking && !towel ? (g.greet ? 'greet' : 'chat') : undefined
      action.taskPhase = talking ? undefined : speaking ? g.phase : undefined
      action.speaking = talking || (speaking && g.phase > 0.074 && g.phase < 0.92)
      action.down = a?.down
      action.immersion = a?.immersion
      action.forward = a?.longitudinal
      if (talking) action.gaze = { x: eye.x, y: eye.y, z: eye.z }
      else if (action.gaze) {
        const partner = shoreGuests[g.index].partner
        if (!partner) action.gaze = undefined
        else {
          action.gaze.x = partner.x
          action.gaze.y = 1.55
          action.gaze.z = partner.z
        }
      }
      const lift = a ? a.lift - a.sink : 0
      const y = 0.012 + (towel ? 0.035 * (1 - guest.rise) : 0)
      root.position.set(a?.x ?? g.p.x, y + lift, a?.z ?? g.p.z)
      const yaw = a ? a.yaw + (towel ? Math.PI : 0) : g.p.yaw
      root.rotation.set(0, yaw, a?.fall?.roll ?? 0, 'YXZ')
      if (changed || g.moving || !towel || g.distance < 8 || (tick + g.seed) % 3 === 0)
        animate(g.at, a?.speed ?? 0, false, false, a?.reaction ?? 0, action)
    }
    // A hidden group still traverses every finger bone when Three updates
    // world matrices. Park the spare skeletons outside the scene graph.
    for (const [seed, m] of casts) if (!used.has(seed)) m.actor.root.removeFromParent()
    for (const strip of strips.values()) {
      if (!strip.batch) {
        if (!strip.guests.some((g) => g.far)) continue
        strip.batch = postcard(strip.guests)
        group.add(strip.batch.root)
      }
      strip.batch.update()
    }
  }
}

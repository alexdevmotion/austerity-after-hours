import * as T from 'three'
import { beachTowels, holidayFriends, holidayTowels } from '../../city/litoral/beach.ts'
import { makePerson, type PersonAction } from '../../models/people.ts'
import { postcard, type HolidayPose } from '../../models/summer/postcard.ts'
import type { Pose } from '../../world.ts'

// The first three pairs and the nearest towels share an uninterrupted view
// from the obelisk. In particular keep different hats and colours opposite
// one another. The rest of the coast repeats these visitors in other groups.
const friends = [0, 19, 3, 14, 13, 12, 30, 16, 20, 0, 14, 7, 15, 14, 1, 30, 26, 5, 1, 14, 0, 1, 18, 25]
const blankets = [4, 5, 6, 28, 7, 25, 15, 24, 23, 3, 7, 25, 15, 24, 18, 2]
const regulars = [29, 27, 6, 13, 26, 12, 2, 12, 19, 25, 20, 3, 0, 5, 18, 1]

type Guest = HolidayPose & {
  center: T.Vector3
  action: PersonAction
  pair: number
  offset: number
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
  function book(p: Pose, seed: number, i: number, partner?: Pose) {
    const pair = Math.floor(i / 2)
    const towel = !partner
    // Some look out to sea, others face the promenade. Turn the guest
    // around the centre of the cloth without moving any of the props.
    if (towel && (i * 3 + seed) % 7 >= 5) p = { ...p, yaw: p.yaw + Math.PI }
    const key = Math.floor((p.z - 891) / 64)
    const strip = strips.get(key) ?? { guests: [] as Guest[] }
    const action: PersonAction = partner ? { gaze: { x: partner.x, y: 1.55, z: partner.z } } : { towel: true }
    strip.guests.push({
      p,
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
      close: false,
    })
    strips.set(key, strip)
  }
  holidayFriends.forEach((p, i) => book(p, friends[i % friends.length], i, holidayFriends[i ^ 1]))
  holidayTowels.forEach((p, i) => book(p, blankets[i % blankets.length], i))
  beachTowels.forEach((p, i) => {
    // The ball pitches at every fourth parasol stay open as before.
    if (i % 4 !== 2) book(p, regulars[(i + Math.floor(i / 7)) % regulars.length], i)
  })
  const frustum = new T.Frustum(),
    projection = new T.Matrix4(),
    sphere = new T.Sphere()
  const nearby: Guest[] = []
  const used = new Set<number>()
  let tick = 0
  return function show(cam: T.PerspectiveCamera, time: number) {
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
        sphere.center.copy(g.center)
        sphere.radius = g.towel ? 1.18 : 1.04
        const d2 = eye.distanceToSquared(sphere.center)
        g.far = d2 < (g.towel ? 84 : 96) ** 2 && frustum.intersectsSphere(sphere)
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
        if (g.distance < detail + (g.close ? 1.65 : 0)) nearby.push(g)
        else g.close = false
      }
    }
    nearby.sort((a, b) => a.distance - b.distance)
    for (const g of nearby) {
      g.close = used.size < 7 && !used.has(g.seed)
      if (!g.close) continue
      used.add(g.seed)
      g.far = false
      let m = casts.get(g.seed)
      if (!m) {
        m = { actor: makePerson('citizen', g.seed, 'turist') }
        casts.set(g.seed, m)
      }
      const { root, animate } = m.actor
      const changed = cut || m.guest !== g || !root.parent
      m.guest = g
      root.name = g.towel ? 'La soare' : 'La povești'
      if (!root.parent) group.add(root)
      root.position.set(g.p.x, g.towel ? 0.047 : 0.012, g.p.z)
      root.rotation.y = g.p.yaw
      if (!g.towel) {
        const speaking = g.phase > 0
        g.action.task = speaking ? (g.greet ? 'greet' : 'chat') : undefined
        g.action.taskPhase = speaking ? g.phase : undefined
        g.action.speaking = g.phase > 0.074 && g.phase < 0.92
      }
      if (changed || !g.towel || g.distance < 8 || (tick + g.seed) % 3 === 0)
        animate(g.at, 0, false, false, 0, g.action)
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

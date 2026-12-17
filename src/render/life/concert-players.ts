import * as T from 'three'
import { beat, finale, type Concert } from '../../life/concert.ts'
import { makePerson } from '../../models/people.ts'
import { random } from '../../city/atlas.ts'
import { deck } from './concert-set.ts'
import { accordion, beater, clarinet, contra, drum, fiddle, tambal, type Hands } from './concert-instruments.ts'

const pi = Math.PI
const up = new T.Vector3(0, 1, 0)

/** Instruments are measured from the player's feet, facing +Z. Fit the
 * wrists to those targets while keeping each performer's arm lengths and
 * the clavicle motion in their own animation. */
function reach(root: T.Group) {
  const actor = root.children[0]
  const bones = (side: string) => ['Arm', 'ForeArm', 'Hand'].map((part) => actor.getObjectByName(side + part)!)
  const arms = [bones('Right'), bones('Left')]
  const skull = actor.getObjectByName('Head')!
  const start = new T.Vector3(),
    aim = new T.Vector3(),
    bend = new T.Vector3(),
    elbow = new T.Vector3()
  const direction = new T.Vector3(),
    frame = new T.Quaternion(),
    turn = new T.Quaternion(),
    q = new T.Quaternion()
  const head = new T.Vector3()
  function origin(joint: T.Object3D) {
    frame.identity()
    start.copy(joint.position)
    for (let b = joint.parent!; b !== actor; b = b.parent!) {
      start.applyQuaternion(b.quaternion).add(b.position)
      frame.premultiply(b.quaternion)
    }
    frame.normalize()
  }
  function align(joint: T.Object3D, axis: T.Vector3) {
    // A held frame can reuse a previous IK result when the animation
    // mixer skips an unchanged track. Keep unit rotations in both frames.
    q.copy(frame).multiply(joint.quaternion).normalize()
    direction.copy(up).applyQuaternion(q)
    q.premultiply(turn.setFromUnitVectors(direction, axis)).normalize()
    joint.quaternion.copy(frame).invert().multiply(q).normalize()
    frame.copy(q)
  }
  const hand: Hands = (side, x, y, z) => {
    const [upper, lower, palm] = arms[side === 1 ? 1 : 0]
    origin(upper)
    aim.set(x, y, z).divide(actor.scale).sub(start)
    const a = lower.position.length(),
      b = palm.position.length() + 0.076
    const d = T.MathUtils.clamp(aim.length(), Math.abs(a - b) + 0.004, a + b - 0.002)
    const mid = (a * a - b * b + d * d) / (2 * d)
    aim.normalize()
    bend.set(0.93 * side, -0.86, -0.79)
    bend.addScaledVector(aim, -bend.dot(aim)).normalize()
    elbow
      .copy(aim)
      .multiplyScalar(mid)
      .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - mid * mid)))
    aim.multiplyScalar(d).sub(elbow).normalize()
    align(upper, elbow.normalize())
    align(lower, aim)
    align(palm, aim)
  }
  return {
    hand,
    neck() {
      origin(skull)
      return head.copy(start).multiply(actor.scale)
    },
  }
}

const soloists = new WeakMap<T.Group, ReturnType<typeof reach>>()
export function soloist(hero: T.Group, show: Concert) {
  let arms = soloists.get(hero)
  if (!arms) {
    arms = reach(hero)
    soloists.set(hero, arms)
  }
  for (const s of [-1, 1]) {
    const m = beater(show, s)
    arms.hand(s, m.x, m.y, m.z)
  }
}

const players = [
  ['Florica / acordeon', -2.13, -2.61, 8, accordion],
  ['Sorin / vioară', 2.11, -2.67, 18, fiddle],
  ['Gelu / clarinet', -4.18, -3.48, 20, clarinet],
  ['Dinu / contrabas', 4.16, -3.62, 21, contra],
  ['Cati / tobă', -1.042, -4.83, 10, drum],
] as const

// These people never walk. Their soft contact shadows can be drawn together
// in the crowd and are already painted onto the rug under the musicians.
function takeShadow(person: T.Group) {
  const shadow = person.children.find((node) => node instanceof T.Mesh && node.geometry instanceof T.PlaneGeometry)
  if (!(shadow instanceof T.Mesh)) return
  person.remove(shadow)
  return shadow
}

export function orchestra(stage: T.Group) {
  const root = new T.Group()
  root.name = 'Orchestra I.T.B.'
  stage.add(root)
  const front = new T.Group()
  front.position.set(0, deck + 0.019, -2.39)
  root.add(front)
  const play = tambal(front)
  const band = players.map(([name, x, z, seed, instrument], i) => {
    const spot = new T.Group()
    spot.name = name
    spot.position.set(x, deck + 0.02 + (instrument === drum ? 0.323 : 0), z)
    root.add(spot)
    const musician = makePerson('citizen', seed)
    if (instrument !== drum) takeShadow(musician.root)
    musician.root.rotation.y = pi
    spot.add(musician.root)
    const pose = reach(musician.root),
      action = instrument(spot)
    return (t: number, playing: boolean) => {
      spot.rotation.y = -x * 0.052 + Math.sin(2.37 * t + i) * 0.047
      const phase = t + seed * 0.035
      musician.animate(phase, 0, false, false, 0)
      const beatNod = Math.cos((phase * 2 * pi) / beat)
      musician.root.rotation.z = 0.017 * Math.sin(phase * 3.1)
      musician.root.position.y = playing ? 0.006 + 0.006 * beatNod : 0
      action(t, pose.neck(), pose.hand)
    }
  })
  let frame = 0
  return (range: number, time: number, show?: Concert) => {
    const was = root.visible
    root.visible = range < 64
    if (!root.visible) return
    play(show)
    const playback = show ? time : time * 0.38
    for (let i = 0; i < band.length; i++) {
      if (!show && was && range >= 18 && (frame + i) % 4) continue
      band[i](playback, !!show)
    }
    frame++
  }
}

export function crowd(stage: T.Group) {
  const root = new T.Group()
  root.name = 'Public'
  const rnd = random(1026)
  stage.add(root)
  const size = 18
  let shadows: T.InstancedMesh | undefined
  const audience = Array.from({ length: size }, (_, i) => {
    const row = Math.floor(i / 6)
    const side = i % 2 ? 1 : -1
    const x = side * (0.83 + Math.floor((i % 6) / 2) * 1.62 + rnd() * 0.51)
    const z = 1.65 + row * 1.63 + rnd() * 0.68
    const member = makePerson('citizen', 33 + i)
    member.root.position.set(x, 0.023, z)
    member.root.rotation.y = Math.atan2(x, 3 + z) + 0.17 * (rnd() - 0.5)
    member.root.name = 'Spectator ' + (i + 1)
    const shadow = takeShadow(member.root)
    if (shadow) {
      if (!shadows) {
        shadows = new T.InstancedMesh(shadow.geometry, shadow.material, size)
        shadows.name = 'Umbre în public'
        shadows.count = 0
        root.add(shadows)
      }
      member.root.updateMatrix()
      shadow.updateMatrix()
      shadows.setMatrixAt(shadows.count++, shadow.matrix.premultiply(member.root.matrix))
    }
    member.root.traverse((node) => {
      if (node instanceof T.Mesh) node.castShadow = false
      if (node instanceof T.LOD && node.levels.length > 1) node.levels[1].distance = 0
    })
    root.add(member.root)
    return member
  })
  let frame = 0
  return (show?: Concert) => {
    const fresh = !root.visible || frame === 0
    root.visible = !!show
    if (!show) return
    const t = show.time
    const last = Math.max(...show.struck)
    const lively = (show.streak >= 4 && t - last < 1.38) || t > finale - 0.35
    for (let i = 0; i < audience.length; i++) {
      if (!fresh && (frame + i) % 3) continue
      const actor = audience[i]
      const cheer = (lively && i % 4 !== 0) || i % 6 === 1
      actor.animate(t + i * 1.32, 0, false, false, 0, { task: cheer ? 'cheer' : undefined })
    }
    frame++
  }
}

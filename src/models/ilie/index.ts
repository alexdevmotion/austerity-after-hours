import * as T from 'three'
import { curls } from './curls.ts'
import { scarf } from './scarf.ts'

export { ribbing } from './scarf.ts'

type Moment = {
  time: number
  /** Metres per second along the direction Ilie faces. */
  pace: number
  /** The courier's own jacket, on foot and dry. */
  scarf: boolean
  /** The backpack is on, so the scarf lies over it. */
  pack: boolean
  hat: boolean
  /** Sheltered from the street wind. */
  indoors: boolean
}

/** A steady breeze down the boulevard with slow gusts, in m/s. Everything
 * that moves with it reads the same clock, so photos and replays agree. */
export function streetWind(time: number, out: T.Vector3) {
  const gust = 0.5 + 0.32 * Math.sin(time * 0.43) + 0.18 * Math.sin(time * 1.27 + 1.9)
  const veer = 0.38 * Math.sin(time * 0.19 + 0.7)
  const force = 1.5 + 3.1 * gust * gust
  return out.set(Math.cos(veer) * force, 0, Math.sin(veer) * force - 0.4)
}

/** Everything that makes the in-game Ilie the man on the poster. */
export function likeness(root: T.Object3D, body: T.SkinnedMesh, weave: T.Texture) {
  const head = body.skeleton.bones.find((b) => b.name === 'Head')!
  const hair = curls(body, weave)
  head.add(hair.mesh)
  const wool = scarf(body)
  root.add(wool.mesh)
  const wind = new T.Vector3(),
    turn = new T.Quaternion()
  return (now: Moment) => {
    if (now.indoors) wind.set(0, 0, 0)
    else streetWind(now.time, wind)
    hair.cover(now.hat)
    wool.mesh.visible = now.scarf
    if (now.scarf) wool.update(now.time, root, wind, now.pack)
    const yaw = root.rotation.y
    wind.x += Math.sin(yaw) * now.pace
    wind.z += Math.cos(yaw) * now.pace
    const lift = Math.min(0.011, 0.0015 * wind.length())
    head.getWorldQuaternion(turn).invert()
    hair.sway
      .copy(wind)
      .normalize()
      .multiplyScalar(lift * (0.7 + 0.45 * Math.sin(now.time * 5.3) * Math.cos(now.time * 2.1)))
      .applyQuaternion(turn)
  }
}

/** Give the baked moustache and brows the poster's weight. Runs once on the
 * loaded mesh. Expressions are relative targets, so they still apply. */
export function groom(body: T.SkinnedMesh) {
  const { position, uv1 } = body.geometry.attributes
  const { bones, boneInverses } = body.skeleton
  const skull = boneInverses[bones.findIndex((b) => b.name === 'Head')]
  const back = skull.clone().invert()
  const v = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const part = uv1.getX(i)
    if (part < 0.075 || part >= 0.149) continue
    v.fromBufferAttribute(position, i).applyMatrix4(skull)
    const x = Math.abs(v.x)
    if (v.y < 0.006 && v.y > -0.045 && v.z > 0.081) {
      const u = Math.min(1, x / 0.034)
      const wider = 0.0085 * u * u
      v.x += Math.sign(v.x) * wider
      v.y = -0.0195 + (v.y + 0.0195) * (1.2 - 0.25 * u) - 0.0028 * Math.sin(u * 2.7) + 0.0068 * u ** 4
      v.z += 0.0024 * (1 - u) - 0.62 * wider
    } else if (v.z > 0.06 && v.y > 0.04 && v.y < 0.067 && x < 0.063) {
      v.y = 0.0535 + (v.y - 0.0535) * 1.32
      v.z += 0.0008
    } else continue
    v.applyMatrix4(back)
    position.setXYZ(i, v.x, v.y, v.z)
  }
}

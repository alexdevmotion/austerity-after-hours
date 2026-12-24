import * as T from 'three'
import { listed, wreckHull, wreckSide } from './hulls.ts'
import { gullRig } from './gull-rig.ts'

const tau = Math.PI * 2
const { sin, cos } = Math
const { smoothstep, clamp } = T.MathUtils

// The loose flight holds a stagger along the shore. In the easterly
// circuit a single gull skims the swell beyond the regatta's outer limit.
const flight = [
  { x: 1119, z: 865, rx: 36, rz: 89, period: 43, phase: 2.79, height: 11 },
  { x: 1145, z: 727, rx: 23, rz: 53, period: -26, phase: 0.63, height: 13 },
  { x: 903, z: 907, rx: 31.7, rz: 22.9, period: 19, phase: 1.04, height: 10 },
  { x: 1258, z: 775, rx: 32, rz: 53, period: 28, phase: -1.12, height: 10 },
]
const paths = [
  { track: 0, lane: 0, lag: 0, lift: 0 },
  { track: 0, lane: 3.8, lag: 0.44, lift: 1.1 },
  { track: 0, lane: -4.7, lag: 0.58, lift: -0.64 },
  { track: 0, lane: 6.6, lag: 1.14, lift: 2.2 },
  { track: 1, lane: 0, lag: 0, lift: 0 },
  { track: 2, lane: 0, lag: 0, lift: 0 },
  { track: 3, lane: 0, lag: 0, lift: 0 },
]
export const flyers = paths.length

export function gullPosition(out: T.Vector3, i: number, t: number) {
  const { track, lane, lag, lift } = paths[i]
  const { x, z, rx, rz, period, phase, height } = flight[track]
  const q = ((t - lag) * tau) / period + phase
  // Slow along the long sides, steepen the bank around the ends.
  const a = q + ((0.36 * (rx - rz)) / (rx + rz)) * sin(2 * q)
  const span = lane + 0.94 * sin(t * 0.51 + 1.83 * i)
  const y =
    track === 3
      ? height - 8.75 * Math.exp(8 * (cos(a) - 1))
      : height + 1.41 * sin(2 * a + 0.41 * i) + 0.6 * sin(0.63 * t + 2 * i)
  return out.set(x + (rx + span) * cos(a), y + lift, z + (rz + span) * sin(a))
}

// The shoreward after rail stays visible from a low seat in a boat.
// Sample between the same two ribs and fade before the rail's detail LOD.
const rail = [0.146, 0.332].map((t) => {
  const p = wreckSide(3, 1, 4),
    q = wreckSide(4, 1, 4)
  const [u, h, v] = listed([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + 1.23, p[2] + (q[2] - p[2]) * t])
  return new T.Vector3(
    wreckHull.x + u * wreckHull.c + v * wreckHull.s,
    h,
    wreckHull.z - u * wreckHull.s + v * wreckHull.c
  )
})

export function coastalGulls(scene: T.Scene) {
  const { mesh, pose } = gullRig(flyers + rail.length)
  scene.add(mesh)
  const body = new T.Object3D()
  const sphere = new T.Sphere(body.position, 0.63)
  const frustum = new T.Frustum(),
    vp = new T.Matrix4()
  const behind = new T.Vector3(),
    ahead = new T.Vector3()
  return (camera: T.PerspectiveCamera, time: number, dusk: number) => {
    const eye = camera.position
    mesh.visible = false
    mesh.count = 0
    if (eye.x < 687 || eye.x > 1480 || eye.z < 481 || eye.z > 1151 || dusk >= 0.98) return
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (let i = 0; i < flyers + rail.length; i++) {
      const p = body.position
      if (i < flyers) gullPosition(p, i, time)
      else p.copy(rail[i - flyers])
      if (!frustum.intersectsSphere(sphere)) continue
      const range = eye.distanceTo(p)
      const haze = i < flyers ? smoothstep(range, 117, 181) : smoothstep(range, 94, 134)
      const scale = (1 - haze) * (1 - smoothstep(dusk, 0.76, 0.98))
      if (scale < 0.02) continue
      const n = mesh.count++
      if (i < flyers) {
        const dt = 0.09
        gullPosition(behind, i, time - dt)
        gullPosition(ahead, i, time + dt)
        const dx = (ahead.x - behind.x) / (2 * dt),
          dz = (ahead.z - behind.z) / (2 * dt)
        const ax = (ahead.x + behind.x - 2 * p.x) / (dt * dt),
          az = (ahead.z + behind.z - 2 * p.z) / (dt * dt)
        const speed = Math.hypot(dx, dz)
        const bank = clamp(Math.atan2(dz * ax - dx * az, 9.81 * speed), -0.57, 0.57)
        const climb = Math.atan2(ahead.y - behind.y, 2 * dt * speed)
        // Brief, asynchronous bursts of three or four strokes. Add
        // lift on the climb out and let the hand trail the upper arm.
        const effort = Math.max(
          smoothstep(sin(time * (0.88 + 0.037 * i) + 2.5 * i), 0.71, 0.98),
          smoothstep(climb, 0.17, 0.35)
        )
        const beat = tau * time * (3.28 + 0.061 * i) + 1.46 * i
        const rise = effort * cos(beat)
        p.y -= 0.036 * rise
        body.rotation.set(0.024 + climb - 0.038 * rise, Math.atan2(-dx, -dz), bank, 'YXZ')
        pose.setXYZW(
          n,
          0.71 * rise + 0.043 * sin(time + i),
          effort * (0.46 * cos(beat - 1.37) - 0.044) - 0.16 * rise,
          effort * 0.165 * (1 - sin(beat)),
          0.1 * sin(time * 1.4 + i)
        )
      } else {
        const look = Math.tanh(2.4 * sin(time * (0.74 + 0.08 * i) + i))
        p.y += 0.112 * scale
        body.rotation.set(0.069, 1.42 + 0.4 * (i - flyers), 0, 'YXZ')
        pose.setXYZW(n, 0, 0, -1, 0.78 * look)
      }
      body.scale.setScalar(scale)
      body.updateMatrix()
      mesh.setMatrixAt(n, body.matrix)
    }
    if (!mesh.count) return
    mesh.visible = true
    mesh.instanceMatrix.needsUpdate = pose.needsUpdate = true
  }
}

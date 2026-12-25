import * as T from 'three'
import type { DishId } from '../../pile/goods.ts'
import type { Scene } from '../../pile/scenes.ts'
import { chairs, heart } from './plan.ts'

type P = readonly [number, number, number]
/** A camera move in the metres of the plot. `focus` is what stays sharp. */
export type Shot = {
  since: number
  until: number
  eye: P
  to?: P
  at: P
  then?: P
  fov: number
  focus?: P
  rack?: P
  /** Hands held the camera. */
  sway?: number
}
const { smoothstep: ease, lerp } = T.MathUtils
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3()

const v = (p: T.Vector3): P => [p.x, p.y, p.z]
/** Low over the cloth: his hands and the dish, then whoever has something to
 * say about it, across the same dish. */
export function dishShots(id: DishId, voice: P): Shot[] {
  const h = heart(id)
  const [x, y, z] = v(h)
  if (id === 'brad')
    return [
      {
        since: 0,
        until: 1.7,
        eye: [4.5, 1.25, -18.35],
        to: [4.4, 1.3, -18.4],
        at: [x + 0.2, 1.05, z],
        fov: 48,
        focus: [x, y, z],
      },
      {
        since: 1.7,
        until: 9,
        eye: [3.5, 0.92, -18.72],
        to: [3.62, 1.05, -18.6],
        at: [x, 1.12, z],
        then: [x, 1.35, z],
        fov: 44,
        focus: [x + 0.2, 1.1, z + 0.2],
      },
    ]
  if (id === 'lumina')
    return [
      {
        since: 0,
        until: 1.7,
        eye: [4.2, 1.35, -18.4],
        to: [4, 1.35, -18.5],
        at: [x, 1.15, z],
        fov: 42,
        focus: [x, y, z],
      },
      {
        since: 1.7,
        until: 9,
        eye: [3.35, 1.18, -18.86],
        to: [3.5, 1.24, -18.7],
        at: [x, 1.12, z],
        then: [x, 1.25, z],
        fov: 38,
        focus: [x + 0.2, 1.1, z + 0.2],
      },
    ]
  if (id === 'muzica')
    return [
      {
        since: 0,
        until: 1.7,
        eye: [6.25, 1.42, -18.0],
        to: [6.35, 1.36, -18.15],
        at: [x, y + 0.02, z],
        fov: 40,
        focus: [x, y, z],
      },
      {
        since: 1.7,
        until: 9,
        eye: [6.52, 1.2, -18.68],
        to: [6.6, 1.18, -18.75],
        at: [x, y, z],
        fov: 34,
        focus: [x, y, z],
      },
    ]
  const near = 0.62
  const s = x > 5.3 ? -1 : 1
  a.set(...voice).sub(h)
  const far = a.length()
  a.normalize()
  // Back from the dish, on the line to the face behind it, a little aside:
  // on the side where no glass stands in the way.
  const side = id === 'boeuf' ? 0 : 0.22
  b.copy(h).addScaledVector(a, -0.62)
  c.copy(h).lerp(new T.Vector3(...voice), Math.min(0.5, 0.42 / far + 0.12))
  return [
    {
      since: 0,
      until: 1.7,
      eye: [x + s * 0.3, y + 0.34, z + near],
      to: [x + s * 0.26, y + 0.27, z + near - 0.06],
      at: [x, y + 0.1, z - 0.14],
      fov: 44,
      focus: [x, y, z],
    },
    // The bread stands behind the second bottle from there, so it is seen from the day bed.
    id === 'paine'
      ? {
          since: 1.7,
          until: 9,
          eye: [4.1, 1.12, -16.66],
          to: [4.13, 1.07, -16.7],
          at: [5, 0.87, -17.12],
          fov: 42,
          focus: [x, y, z],
          rack: voice,
        }
      : {
          since: 1.7,
          until: 9,
          eye: [b.x, y + 0.24, b.z + side],
          to: [b.x + 0.05, y + 0.2, b.z + side * 0.9],
          at: [c.x, y + 0.1, c.z],
          fov: 42,
          focus: [x, y, z],
          rack: voice,
        },
  ]
}

/** Somebody at the table, from the air above it. Nobody's head is ever there. */
export function portrait(seat: number, i: number, high: number): Omit<Shot, 'since' | 'until'> {
  const s = chairs[seat]
  const side = i % 2 ? 1 : -1
  const face: P = [s.x - Math.sin(s.yaw) * 0.04, high, s.z - Math.cos(s.yaw) * 0.04]
  if (seat === 8 || seat === 9) {
    const ahead = seat === 8 ? 1 : -1
    const eye: P = [s.x + ahead * 1.42, high + 0.02, -17.1 + side * 0.36]
    return {
      eye,
      to: [eye[0] - ahead * 0.14, eye[1] - 0.02, eye[2]],
      at: [face[0], high - 0.07, face[2]],
      fov: 36,
      focus: face,
    }
  }
  const across = s.z > -17 ? -1 : 1
  const x = T.MathUtils.clamp(s.x + side * 0.62, 3.7, 6.2)
  const eye: P = [x, high + 0.04, -17.1 + across * 0.33]
  return {
    eye,
    to: [x - side * 0.1, high + 0.02, eye[2] - across * 0.05],
    at: [face[0], high - 0.08, face[2]],
    fov: 38,
    focus: face,
  }
}

/** The evening, cut by hand. Captions decide who is in the frame. */
export function eveningShots(scene: Scene, seatOf: (who: string) => number | undefined): Shot[] {
  const shots: Shot[] = [
    {
      since: 0,
      until: 4.7,
      eye: [3.15, 1.5, -18.1],
      to: [3.3, 1.5, -18.25],
      at: [5.35, 1.22, -20.6],
      fov: 46,
      focus: [4.95, 1.4, -20],
      sway: 1,
    },
    {
      since: 4.7,
      until: 9.4,
      eye: [6.78, 1.62, -15.82],
      to: [6.6, 1.55, -15.84],
      at: [4.55, 0.98, -18.3],
      fov: 56,
      focus: [4.8, 1.2, -18.8],
      sway: 1,
    },
    {
      since: 9.4,
      until: 14,
      eye: [2.35, 1.42, -16.55],
      to: [2.5, 1.34, -16.65],
      at: [5.6, 0.98, -17.5],
      fov: 52,
      focus: [4.6, 1.1, -17.2],
      sway: 1,
    },
  ]
  const wide: Omit<Shot, 'since' | 'until'>[] = [
    {
      eye: [4.95, 1.72, -20.05],
      to: [4.95, 1.62, -19.75],
      at: [4.95, 0.86, -17.0],
      fov: 50,
      focus: [4.95, 1, -17.1],
    },
    { eye: [2.3, 1.5, -17.75], to: [2.45, 1.4, -17.6], at: [5.4, 0.9, -17], fov: 48, focus: [4.9, 1, -17.1] },
  ]
  let i = 0
  for (const say of scene.captions) {
    if (say.from < 14 || say.from >= 46 || !say.who) continue
    const seat = seatOf(say.who)
    const until = say.to + 0.12
    if (seat === undefined) shots.push({ since: say.from, until, ...wide[i % 2] })
    else if (seat < 0)
      shots.push({
        since: say.from,
        until,
        eye: [4.6, 1.42, -17.35],
        to: [4.4, 1.44, -17.4],
        at: [2.85, 1.5, -17.95],
        fov: 36,
        focus: [2.85, 1.6, -17.95],
      })
    else {
      // The first two and the fifth open on the whole table.
      const open = i === 0 || i === 4 ? Math.min(1.5, (until - say.from) * 0.4) : 0
      if (open) shots.push({ since: say.from, until: say.from + open, ...wide[i ? 1 : 0] })
      shots.push({ since: say.from + open, until, ...portrait(seat, i, 1.2) })
    }
    i++
  }
  const anica = seatOf('anica') ?? 1
  const [x, , z] = [chairs[anica].x, 0, chairs[anica].z]
  shots.push(
    {
      since: 46,
      until: 52,
      eye: [6.55, 1.5, -15.85],
      to: [6.35, 1.46, -15.9],
      at: [4.5, 1.02, -18.4],
      fov: 54,
      focus: [5.6, 1.1, -17.9],
      sway: 1,
    },
    {
      since: 52,
      until: 54.6,
      eye: [4.72, 1.02, -17.42],
      to: [4.66, 1.04, -17.36],
      at: [4.28, 1.0, -17.08],
      fov: 40,
      focus: [4.28, 1.02, -17.08],
    },
    {
      since: 54.6,
      until: 58.5,
      eye: [x + 0.5, 1.16, -17.36],
      to: [x + 0.42, 1.17, -17.3],
      at: [x, 1.13, z],
      fov: 38,
      focus: [x, 1.2, z],
    },
    { since: 58.5, until: 62, ...wide[0], eye: [4.95, 1.62, -19.7], to: [4.95, 1.5, -19.2] },
    {
      since: 62,
      until: 64.6,
      eye: [2.35, 1.35, -17.5],
      to: [2.5, 1.35, -17.45],
      at: [5.2, 1.22, -17.05],
      fov: 48,
      focus: [4.7, 1.3, -17.1],
      sway: 1,
    },
    // Down the middle, where ten glasses meet; then back the other way.
    {
      since: 64.6,
      until: 67,
      eye: [3.68, 1.2, -17.12],
      to: [3.76, 1.24, -17.1],
      at: [5.3, 1.38, -17.08],
      fov: 58,
      focus: [4.75, 1.43, -17.1],
      sway: 1,
    },
    {
      since: 67,
      until: 69.1,
      eye: [6.24, 1.3, -17.06],
      to: [6.16, 1.32, -17.08],
      at: [4.5, 1.44, -17.1],
      fov: 56,
      focus: [5.0, 1.5, -17.5],
      sway: 1,
    },
    {
      since: 69.1,
      until: 72,
      eye: [6.9, 1.62, -16.2],
      to: [6.75, 1.58, -16.2],
      at: [4.3, 1.25, -17.6],
      fov: 54,
      focus: [5, 1.4, -17.4],
      sway: 1,
    },
    // The balcony has metres of its own: the rail at z = 0, the city beyond it.
    {
      since: 72,
      until: 75.4,
      eye: [0.46, 1.84, 2.3],
      to: [0.4, 1.9, 1.5],
      at: [-0.35, 2.15, -8],
      fov: 58,
      focus: [0, 1.6, -0.9],
      sway: 1,
    },
    {
      since: 75.4,
      until: 79,
      eye: [1.5, 1.3, 0.16],
      to: [1.46, 1.32, 0.1],
      at: [0.7, 4.6, -5.8],
      fov: 54,
      focus: [1.37, 1.87, -0.8],
      rack: [0.2, 8, -10],
      sway: 0.6,
    },
    {
      since: 79,
      until: 82,
      eye: [-0.95, 1.36, -1.75],
      to: [-0.75, 1.4, -1.65],
      at: [0.05, 1.5, 0.45],
      fov: 50,
      focus: [0, 1.55, 0.45],
      sway: 1,
    },
    { since: 82, until: 88, eye: [2.36, 1.5, -17.06], at: [6.2, 1.06, -17.1], fov: 47, focus: [4.9, 1.2, -17.1] },
    {
      since: 88,
      until: 92,
      eye: [3.5, 1.06, -17.5],
      to: [3.62, 1.02, -17.46],
      at: [5.6, 0.9, -17.05],
      fov: 44,
      focus: [4.28, 0.95, -17.08],
      rack: [6.9, 1.2, -17.1],
    },
    {
      since: 92,
      until: 99,
      eye: [4.95, 1.46, -20.6],
      to: [4.95, 1.52, -22.0],
      at: [4.95, 1.02, -17.1],
      fov: 40,
      focus: [4.95, 1, -17.1],
    }
  )
  return shots
}

const eye = new T.Vector3(),
  at = new T.Vector3(),
  sharp = new T.Vector3()
/** Point the camera. Returns the shot, so that a cut can be noticed. */
export function film(shots: Shot[], t: number, plot: T.Object3D, camera: T.PerspectiveCamera, calm: boolean) {
  const shot = shots.find((s) => t >= s.since && t < s.until) ?? shots[shots.length - 1]
  const long = Math.min(shot.until, shot.since + 9) - shot.since
  const k = T.MathUtils.clamp((t - shot.since) / long, 0, 1)
  const glide = calm ? 0 : k * (0.6 + 0.4 * ease(k, 0, 1))
  eye.set(...shot.eye)
  if (shot.to) eye.lerp(a.set(...shot.to), glide)
  at.set(...shot.at)
  if (shot.then) at.lerp(a.set(...shot.then), glide)
  sharp.set(...(shot.focus ?? shot.at))
  if (shot.rack) sharp.lerp(a.set(...shot.rack), ease(t - shot.since, 0.9, 1.5))
  if (!calm) {
    // Nobody on this film has a tripod except for the photograph.
    const s = (shot.sway ?? 0.45) * 0.006
    eye.x += s * Math.sin(t * 1.13) + s * 0.5 * Math.sin(t * 2.7)
    eye.y += s * Math.sin(t * 1.47 + 1)
    at.x += s * 1.4 * Math.sin(t * 0.83 + 2)
    at.y += s * Math.sin(t * 1.21)
  }
  // A tall screen keeps the width of the frame, not its height.
  const wide = Math.tan((shot.fov * Math.PI) / 360) * Math.max(1, lerp(1, 1.62 / camera.aspect, 0.8))
  camera.fov = (Math.atan(wide) * 360) / Math.PI
  camera.focus = Math.max(0.12, eye.distanceTo(sharp))
  plot.localToWorld(eye)
  plot.localToWorld(at)
  camera.position.copy(eye)
  camera.up.set(0, 1, 0)
  camera.lookAt(at)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return shot
}

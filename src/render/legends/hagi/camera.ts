import * as T from 'three'
import type { Round } from '../../../legends/hagi/round.ts'
import { roadBlur } from '../../comfort.ts'
import { goal } from './layout.ts'
import { aside, from, type Kick } from './players.ts'

const { clamp, damp, lerp, smoothstep: smooth, degToRad, radToDeg } = T.MathUtils
/** The start of his run-up. */
const started = { x: -1.5, z: -2.42 } as const
/** Vertical field of view that keeps `half` degrees either side in frame. */
const fit = (fov: number, half: number, aspect: number) =>
  clamp(Math.max(fov, radToDeg(2 * Math.atan(Math.tan(degToRad(half)) / aspect))), 10, 78)

/** A match director with one rule: every kick is seen from behind the ball
 * first. Cuts happen on a change of `cut`, everything else glides. */
export function director() {
  const eye = new T.Vector3(),
    at = new T.Vector3()
  const toEye = new T.Vector3(),
    toAt = new T.Vector3()
  const own = { x: 0, z: 0, yaw: 0 }
  let fov = 44,
    toFov = 44
  let cut = '',
    last = ''
  let age = 0
  const put = (v: T.Vector3, k: Kick, left: number, y: number, ahead: number) => {
    const p = from(k, left, ahead)
    v.set(goal.x + p.x, y, goal.z + p.z)
  }
  const world = (v: T.Vector3, x: number, y: number, z: number) => v.set(goal.x + x, y, goal.z + z)
  return {
    /** Seconds since the last cut. */
    get age() {
      return age
    },
    get cut() {
      return cut
    },
    reset() {
      last = cut = ''
    },
    update(r: Round, cam: T.PerspectiveCamera, dt: number) {
      const a = r.attempt
      const lob = r.mode === 'lob'
      const calm = !roadBlur.enabled
      const s = r.spot
      // Between the ball and the middle of the goal, leaning towards the mark.
      own.x = s.x
      own.z = s.z
      const centre = Math.atan2(-s.x, -s.z)
      own.yaw = centre + (r.planned.yaw - centre) * 0.3
      const b = a.shown.ball
      const { aspect } = cam
      const tall = aspect < 0.9
      let soft = 5
      const mine = r.kicker === 'ilie'
      const flight = a.clock
      switch (r.phase) {
        case 'meet': {
          cut = 'meet'
          // The two of them, the lamps and the drizzle behind.
          const u = Math.min(1, r.clock / 6)
          const man = lob ? aside.hagi : started
          put(toEye, own, man.x + 1.25 - 0.25 * u, 1.5, man.z + 2.35 - 0.2 * u)
          put(toAt, own, man.x + (tall ? 0.05 : 0.28), tall ? 1.22 : 1.44, man.z)
          toFov = fit(30, tall ? 10.4 : 11, aspect)
          break
        }
        case 'demo':
        case 'guest':
        case 'aim':
        case 'run':
        case 'after': {
          const demo = r.phase === 'demo'
          const guest = r.kicker === 'hagi' && !demo
          const settled = a.verdict ? flight - a.settled : -1
          if (settled > (a.verdict?.outcome === 'goal' ? 0.62 : 0.95) && r.phase === 'after') {
            // The man himself, from the side he has just shot at.
            cut = 'man' + r.ilie.length + r.hagi.length
            const side = mine ? 1 : -1
            const u = Math.min(1, age / 2)
            put(toEye, own, side * (1.25 - 0.2 * u), 1.18 + 0.12 * u, 5.4 - 0.35 * u)
            put(toAt, own, side * -0.25, 1.52, 0.6)
            toFov = fit(37, 13, aspect)
            break
          }
          if (guest) {
            // Television: high on the touchline, panning with the ball.
            cut = 'tv' + r.hagi.length
            const left = own.x > 0 ? -1 : 1
            world(toEye, own.x + left * 13, 4.4, own.z - 3.5)
            const u = smooth(flight, 0.02, 0.75)
            world(
              toAt,
              lerp(own.x * 0.72 + left * 0.6, b.x * 0.75, u),
              lerp(1.35, 1.5, u),
              lerp(own.z * 0.76, -2.4, u)
            )
            toFov = fit(lerp(38, 30, u), lerp(20, 13, u), aspect)
            soft = 7
            break
          }
          // Behind the ball, low enough to feel the wall.
          cut = (demo ? 'demo' : 'aim') + r.kick + r.ilie.length
          const back = lob ? 5.6 : 5.0
          const u = smooth(flight, 0.03, 0.62)
          const charge = r.charging && !calm ? Math.min(1, r.held * 1.6) : 0
          const side = mine ? -1 : 1
          // Past the kicker's shoulder while he is still on one leg. With
          // reduced motion the camera waits further out instead.
          const lean = side * (calm ? 1.25 : lerp(0.55, 1.42, u))
          const ahead = calm ? 0 : lob ? 2 : 4.3
          put(toEye, own, lean, (lob ? 1.95 : 1.62) + (calm ? 0 : 0.42 * u), -back + 0.55 * charge + ahead * u)
          const goalAhead = Math.hypot(s.x, s.z)
          const mark = from(own, 0, goalAhead * 0.8)
          const wide = clamp(b.x, -5, 5)
          world(
            toAt,
            lerp(mark.x, lob ? b.x : lerp(mark.x, wide, 0.75), u),
            lerp(lob ? -1.5 : 0.84, lob ? clamp(b.y * 0.8, 1, 9) : clamp(b.y, 0.6, 2.6) * 0.4 + 0.72, u),
            lerp(mark.z, Math.min(1, lerp(mark.z, b.z, lob ? 0.9 : 0.4)), u)
          )
          toFov =
            fit(lob ? lerp(34, 23, u) : lerp(41, 27, u), lerp(lob ? 13 : 17, lob ? 9 : 11, u), aspect) -
            2.5 * charge
          soft = flight > 0 ? 6.5 : 4.5
          break
        }
        case 'replay': {
          const goalSide = Math.sign(b.x || 1)
          const inNet = calm || r.ilie.length % 2 === 0
          if (lob) {
            // From behind the net: the keeper runs back, looks up and knows.
            cut = 'over' + r.ilie.length
            world(toEye, goalSide * -2.1, 1.25, 4.6)
            const u = smooth(b.z, -19, -1)
            world(toAt, lerp(0.4, b.x, 0.3 + 0.5 * u), 1.3 + Math.min(4.2, b.y * 0.42), -4 + 1.5 * u)
            toFov = fit(lerp(50, 58, u), 19, aspect)
            soft = 5
          } else if (inNet) {
            // On the grass in the back of the net, looking out.
            cut = 'net' + r.ilie.length
            world(toEye, goalSide * -1.15, 0.5, 1.62)
            const u = smooth(flight, 0, 0.7)
            world(
              toAt,
              lerp(own.x * 0.55, b.x, 0.25 + 0.6 * u),
              lerp(1.3, Math.max(0.7, b.y), 0.35 + 0.5 * u),
              Math.min(-1.4, b.z)
            )
            toFov = fit(lerp(34, 62, smooth(b.z, -12, -0.5)), 17, aspect)
            soft = 9
          } else {
            // On the ball's shoulder all the way.
            cut = 'chase' + r.ilie.length
            const v = Math.hypot(a.ball.vx, a.ball.vz) || 1
            const dx = flight > 0 ? a.ball.vx / v : Math.sin(own.yaw),
              dz = flight > 0 ? a.ball.vz / v : Math.cos(own.yaw)
            const gap = lerp(2.4, 3.4, smooth(flight, 0, 0.6))
            world(
              toEye,
              b.x - dx * gap - dz * 0.5,
              Math.max(0.34, b.y * 0.75 + 0.42),
              Math.min(0.2, b.z - dz * gap)
            )
            world(toAt, b.x + dx * 4, b.y * 0.7 + 0.42, b.z + dz * 4)
            toFov = fit(44, 17, aspect)
            soft = 10
          }
          break
        }
        case 'done': {
          cut = 'done'
          const u = smooth(r.clock, 0, 3)
          put(toEye, own, -4.6 - u, lerp(1.7, 3.6, u), -5.4 - 1.6 * u)
          put(toAt, own, 0.3, lerp(1.5, 2.6, u), 4)
          toFov = fit(46, 20, aspect)
          soft = 3
          break
        }
      }
      if (cut !== last) {
        last = cut
        age = 0
        eye.copy(toEye)
        at.copy(toAt)
        fov = toFov
      } else {
        age += dt
        eye.set(damp(eye.x, toEye.x, soft, dt), damp(eye.y, toEye.y, soft, dt), damp(eye.z, toEye.z, soft, dt))
        const quick = soft * 1.7
        at.set(damp(at.x, toAt.x, quick, dt), damp(at.y, toAt.y, quick, dt), damp(at.z, toAt.z, quick, dt))
        fov = damp(fov, toFov, soft, dt)
      }
      cam.position.copy(eye)
      if (!calm && r.phase !== 'replay') {
        // A man with a heavy camera, breathing.
        const t = r.time
        cam.position.x += 0.012 * Math.sin(t * 0.9)
        cam.position.y += 0.009 * Math.sin(t * 1.37)
      }
      if (Math.abs(cam.fov - fov) > 0.01) {
        cam.fov = fov
        cam.updateProjectionMatrix()
      }
      // Portraits get a lens, play stays sharp from the ball to the net.
      cam.focus = cut.startsWith('man') || cut === 'meet' ? eye.distanceTo(at) : 0
      cam.up.set(0, 1, 0)
      cam.lookAt(at)
      cam.updateMatrixWorld()
      return at
    },
  }
}

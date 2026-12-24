import * as T from 'three'
import type { Nadia } from '../../../legends/nadia/index.ts'
import { flights } from '../../../legends/nadia/elements.ts'
import { apparatus, beam, hall } from '../../../legends/nadia/places.ts'
import { confusion } from '../../../legends/nadia/routine.ts'
import type { Rig } from '../../../models/legends/nadia-rig.ts'
import { boardPlace } from './prints.ts'

const { clamp, smoothstep: smooth, lerp } = T.MathUtils
const { judges } = apparatus
const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

interface Shot {
  eye: T.Vector3
  at: T.Vector3
  /** Vertical lens at 16:9, in degrees. */
  lens: number
  /** Half the width that has to stay in frame, in metres at the subject. */
  room: number
}
const shot = (): Shot => ({ eye: new T.Vector3(), at: new T.Vector3(), lens: 34, room: 1.7 })

/** Looks down the hall with the windows on the right, so a lean to the right
 * on the screen is a lean to the right on the keys. One long lens follows the
 * beam, a low one waits beside the mat for the dismount. */
export function director() {
  const now = shot(),
    want = shot()
  let started: unknown
  let since = 0
  let cut = ''
  const body = new T.Vector3()

  function aim(n: Nadia, rig: Rig, frame: { s: number; d: number }, clock: number): string {
    const run = n.run!
    const { eye, at } = want
    const c = rig.centre
    // The body in the hall: forward along its own stretch of beam, then left.
    body.set(beam.x + frame.s + frame.d * c.z, beam.top + c.y, beam.z - frame.d * c.x)
    const step = run.score.steps[run.index]
    const last = run.score.steps[run.score.steps.length - 1]
    const landing = beam.x + last.s1
    const drift = still ? 0 : 1
    want.lens = 33
    want.room = 1.65
    switch (run.phase) {
      case 'ready': {
        const u = drift * smooth(run.since, 0, 6)
        eye.set(beam.x + 2.9 - 0.9 * u, 1.66 + 0.1 * u, beam.z + 2.35 - 0.2 * u)
        at.set(beam.x - 2.7, 1.42, beam.z - 0.35)
        want.lens = 31
        want.room = 1.9
        return 'ready'
      }
      case 'marking': {
        const t = run.since
        if (run.baffled && t >= confusion.from && t < confusion.to) {
          // The desk, against the light, while three people count to four digits.
          const u = drift * smooth(t, confusion.from, confusion.to)
          eye.set(judges.x + 1.3 - 0.6 * u, 1.42, judges.z + 3.1 - 0.3 * u)
          at.set(judges.x + 0.05, 0.9, judges.z - 0.6)
          want.lens = 33
          want.room = 2.15
          return 'desk'
        }
        if (t > 0.35 && t < (run.baffled ? confusion.from : 3.3)) {
          const u = drift * smooth(t, 0.3, 3.6)
          eye.set(boardPlace.x + 8.6 - 0.9 * u, 3.1 + 0.35 * u, boardPlace.z + 2.3 - 0.5 * u)
          at.set(boardPlace.x, boardPlace.y - 0.35, boardPlace.z)
          want.lens = 33
          want.room = 3.5
          return 'board'
        }
        eye.set(landing + 3.9, 1.72, beam.z + 1.9)
        at.set(landing - 0.4, 1.28, beam.z - 0.75)
        want.lens = 33
        want.room = 1.9
        return t < 0.4 ? 'salute' : 'after'
      }
      case 'flight':
      case 'hold':
      case 'salute':
      case 'done': {
        const u =
          run.phase === 'flight'
            ? 0
            : run.phase === 'hold'
              ? smooth(run.since, 0, 2.1) * 0.4
              : 0.4 + 0.6 * smooth(run.since, 0, 2.4)
        // Low, from beyond the mat, with the whole flight against the windows.
        eye.set(landing + 3.7 + 0.35 * drift * u, 0.72 + 0.85 * u, beam.z + 3.1 - 0.7 * drift * u)
        at.set(
          lerp(body.x, landing, 0.45),
          Math.max(0.85, body.y * 0.84 + 0.05),
          beam.z * 0.6 + body.z * 0.4 - 0.1 - 0.25 * u
        )
        want.lens = lerp(39, 35, u)
        want.room = 1.9
        return 'landing'
      }
    }
    // Along the beam. Quiet elements pull the camera in, travel lets it out.
    const going = run.phase === 'perform' ? run.clock : 0
    const near = Math.max(0, step ? 1 - Math.abs((step.cues[0].at + step.to) / 2 - going) / 2.4 : 0)
    const calm = step && (step.id === 'cumpana' || step.id === 'pirueta' || step.id === 'val') ? near : 0
    const leaving = step && flights[step.id] ? smooth(run.clock, step.from + 0.2, step.cues[0].at) : 0
    const x = clamp(body.x, beam.x - 3.6, beam.x + 3)
    const low =
      run.phase === 'fall'
        ? smooth(run.since, 0.1, 0.8)
        : run.phase === 'climb'
          ? 1 - smooth(run.since, 0.8, 2)
          : 0
    const swing = drift * 0.35 * Math.sin(clock * 0.21)
    eye.set(
      x + 5.9 - 0.8 * calm + leaving * 0.9,
      2.12 - 0.42 * calm - 0.5 * low - 0.6 * leaving,
      beam.z + 3.75 + swing + 0.35 * calm
    )
    at.set(x + 0.18, lerp(2.02, 1.35, low), beam.z - 0.12)
    want.lens = 31 - 2 * calm + 3 * leaving
    want.room = lerp(1.7, 1.45, calm)
    return 'beam'
  }

  return function direct(
    n: Nadia,
    rig: Rig,
    frame: { s: number; d: number },
    camera: T.PerspectiveCamera,
    dt: number,
    clock: number
  ) {
    const scene = aim(n, rig, frame, clock)
    const fresh = started !== n.run
    started = n.run
    since = fresh ? 0 : since + dt
    const hard =
      fresh || (scene !== cut && (scene === 'board' || scene === 'desk' || cut === 'board' || cut === 'desk'))
    // Leaving the beam is the one long glide of the piece.
    const pace = scene === 'landing' ? 5.5 : scene === 'beam' && cut === 'ready' ? 1.6 : 3.4
    cut = scene
    const k = hard ? 1 : 1 - Math.exp(-dt * pace)
    now.eye.lerp(want.eye, k)
    now.at.lerp(want.at, hard ? 1 : 1 - Math.exp(-dt * pace * 1.5))
    now.lens = lerp(now.lens, want.lens, k)
    now.room = lerp(now.room, want.room, k)
    const w = hall.w / 2 - 0.8,
      d = hall.d / 2 - 0.9
    camera.position.set(
      clamp(now.eye.x, hall.x - w, hall.x + w),
      now.eye.y,
      clamp(now.eye.z, hall.z - d, hall.z + d)
    )
    camera.up.set(0, 1, 0)
    camera.lookAt(now.at)
    const far = camera.position.distanceTo(now.at)
    const tall = Math.tan((now.lens * Math.PI) / 360)
    // Narrow screens open the lens until the gymnast's arms fit.
    const wide = now.room / far / Math.max(0.3, camera.aspect)
    camera.fov = Math.min(74, (Math.atan(Math.max(tall, wide)) * 360) / Math.PI)
    camera.focus = far
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
}

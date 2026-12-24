import * as T from 'three'
import type { Hagi } from '../../../legends/hagi/index.ts'
import { runUp } from '../../../legends/hagi/attempt.ts'
import type { Round } from '../../../legends/hagi/round.ts'
import { goalkeeper, hagi, wallMen, youngsters } from '../../../models/legends/hagi-kit.ts'
import {
  applaud,
  blend,
  C,
  endAt,
  figure,
  guard,
  idle,
  juggle,
  juggled,
  keep,
  lament,
  lecture,
  markAt,
  measure,
  mirror,
  perform,
  rejoice,
  Steps,
  strikeBall,
  type Figure,
  type Stretch,
} from '../../../models/legends/hagi-moves.ts'
import { speechAt } from '../../../models/expressions.ts'
import { makePerson } from '../../../models/people.ts'
import { hagiStations } from '../../../legends/hagi/places.ts'
import type { Performer } from '../view.ts'
import { goal } from './layout.ts'

const { clamp, damp, smoothstep: smooth } = T.MathUtils

/** The frame of a kick: the ball, and the way it is going. */
export interface Kick {
  x: number
  z: number
  /** Direction of the shot, 0 along +Z and positive towards +X. */
  yaw: number
}
/** A point given from the ball (left, ahead) in goal coordinates. */
export const from = (k: Kick, left: number, ahead: number) => {
  const c = Math.cos(k.yaw),
    s = Math.sin(k.yaw)
  return { x: k.x + left * c + ahead * s, z: k.z - left * s + ahead * c }
}
/** Where the other man stands and watches. */
export const aside = { hagi: { x: -3.2, z: 1.5 }, ilie: { x: 3.05, z: 0.6 } } as const
const feet = [C.flx, C.fly, C.flz, C.flp, C.flt, C.frx, C.fry, C.frz, C.frp, C.frt] as const
const across = [C.hx, C.hlx, C.hrx, C.flx, C.frx] as const
const along = [C.hz, C.hlz, C.hrz, C.flz, C.frz] as const
function shift(out: Figure, x: number, z: number) {
  for (const c of across) out[c] += x
  for (const c of along) out[c] += z
  return out
}
/** Turn a whole figure about its root. */
function face(out: Figure, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  for (let i = 0; i < across.length; i++) {
    const x = out[across[i]],
      z = out[along[i]]
    out[across[i]] = x * c + z * s
    out[along[i]] = z * c - x * s
  }
  out[C.yaw] += yaw
  out[C.flt] += yaw
  out[C.frt] += yaw
  return out
}

/** One man who can take the kick, watch it and live with the result. */
class Striker {
  readonly pose = figure()
  readonly choreography = perform(this.pose)
  private readonly other = figure()
  private calm = 1
  private mood = 0
  private since = 0
  /** At the ball. */
  kick(r: Round, foot: 1 | -1, t: number, dt: number) {
    const a = r.attempt
    const going = r.phase === 'run' || a.clock > -runUp + 1e-4
    this.calm = damp(this.calm, going || r.charging ? 0 : 1, going ? 22 : 7, dt)
    const clock = going ? a.clock : -0.78
    strikeBall(this.pose, clock, foot)
    if (this.calm > 0.002) {
      // Hands on hips until he means it. The boots do not move.
      const side = foot === 1 ? 1 : -1
      if (r.phase === 'meet') face(lecture(this.other, t, 1), 0.42)
      else measure(this.other, t)
      shift(this.other, -markAt.x * side, markAt.z)
      if (r.phase !== 'meet') {
        this.other[C.yaw] = this.pose[C.yaw]
        for (const c of feet) this.other[c] = this.pose[c]
      }
      blend(this.pose, this.other, this.calm)
    }
    if (r.charging) {
      const u = Math.min(1, r.held * 2.4)
      this.pose[C.hy] -= 0.05 * u
      this.pose[C.bend] += 0.12 * u
      this.pose[C.hz] += 0.08 * u + 0.012 * Math.sin(t * 9) * u
    }
    if (clock <= 0.55) {
      this.mood = 0
      this.since = 0
      return this.pose
    }
    const v = a.verdict
    if (v && r.phase !== 'replay') this.since += dt
    idle(this.other, t, 0.7)
    if (r.phase === 'done' && r.mode === 'round') {
      // The night belongs to whoever won it, not to the last man to score.
      if (r.won === (foot === -1)) rejoice(this.other, r.clock)
      else applaud(this.other, t)
    } else if (v && this.since > 0) {
      if (v.outcome === 'goal') rejoice(this.other, this.since)
      else lament(this.other, this.since - 0.1, 1)
    }
    if (foot === -1) mirror(this.other)
    shift(this.other, -endAt.x * foot, endAt.z)
    this.mood = smooth(clock, 0.55, 1.05)
    return blend(this.pose, this.other, this.mood)
  }
  /** Beside the ball. */
  watch(r: Round, k: Kick, spot: { x: number; z: number }, t: number, dt: number) {
    const v = r.attempt.verdict
    this.since = v && r.phase !== 'replay' ? this.since + dt : 0
    const last = r.phase === 'done' && r.mode === 'round'
    if (last && r.won === spot.x > 0) rejoice(this.pose, r.clock)
    else if (last || (v && v.outcome === 'goal' && this.since > 0.25)) applaud(this.pose, t)
    else if (r.phase === 'meet' && spot.x < 0) return shift(face(lecture(this.pose, t, 1), 0.42), spot.x, spot.z)
    else measure(this.pose, t)
    // Eyes follow the ball without the shoulders joining in.
    const b = r.attempt.shown.ball
    const at = from(k, spot.x, spot.z)
    const to = Math.atan2(b.x - at.x, b.z - at.z) - k.yaw
    const turn = clamp(Math.atan2(Math.sin(to), Math.cos(to)), -1.5, 1.5)
    const body = clamp(turn * 0.45, -0.7, 0.7) + (spot.x < 0 ? 0.12 : -0.12)
    face(this.pose, body)
    this.pose[C.look] = clamp(turn - body, -0.8, 0.8)
    return shift(this.pose, spot.x, spot.z)
  }
}

const faces = new WeakMap<Performer, number[][]>()
/** Mouth and smile, on top of the blinking the rig does by itself. */
function express(p: Performer, t: number, speaking: boolean, smile: number) {
  let list = faces.get(p)
  if (!list) {
    list = []
    p.root.traverse((o) => {
      const face = (o as T.SkinnedMesh).morphTargetInfluences
      if (face?.length === 6) list!.push(face)
    })
    faces.set(p, list)
  }
  for (const face of list) {
    face[1] = speaking ? 0.8 * speechAt(t, 3) : 0.03
    face[5] = smile + (speaking ? 0.12 * Math.sin(t * 1.8) : 0)
  }
}

function plant(p: Performer, x: number, z: number, yaw: number) {
  p.root.position.set(goal.x + x, 0.022, goal.z + z)
  p.root.rotation.y = yaw + Math.PI
}

/** Everybody on the grass except Ilie, who is the game's own hero. */
export function players(root: T.Object3D) {
  const group = new T.Group()
  group.name = 'Echipele'
  root.add(group)
  const cast: Performer[] = []
  let star: Performer, keeper: Performer, boy: Performer
  const wall: { p: Performer; pose: Figure; move: ReturnType<typeof perform> }[] = []
  const kids: Performer[] = []
  const add = (p: Performer) => {
    p.root.visible = false
    group.add(p.root)
    cast.push(p)
    return p
  }
  function* construction() {
    star = add(makePerson('citizen', 10, undefined, hagi))
    yield
    keeper = add(makePerson('citizen', 1, undefined, goalkeeper))
    yield
    for (const [i, kit] of wallMen.entries()) {
      const pose = figure()
      wall.push({ p: add(makePerson('citizen', 40 + i, undefined, kit)), pose, move: perform(pose) })
      yield
    }
    for (const [i, kit] of youngsters.entries()) {
      const p = add(makePerson('citizen', 60 + i, undefined, kit))
      if (i === 4) boy = p
      else kids.push(p)
      yield
    }
  }
  const work = construction()
  let ready = false
  const ilie = new Striker(),
    number10 = new Striker()
  const free = figure(),
    freeMove = perform(free),
    boyPose = figure(),
    boyMove = perform(boyPose)
  const steps = new Steps()
  const guardPose = figure(),
    guardMove = perform(guardPose, 1)
  const stretch: Stretch = {
    mode: 'set',
    time: 0,
    hand: { x: 0, y: 1, z: 0.3 },
    foot: { x: 0, y: 0, z: 0 },
    lean: 0,
    sunk: false,
    rooted: false,
    steps,
  }
  const kick: Kick = { x: 0, z: -20, yaw: 0 }
  /** Rises when he is spoken to, and he traps the ball for the occasion. */
  let chat = 0,
    since = 0,
    smiling = 0.4
  const ball = { x: 0, y: 0, z: 0 }
  const show = (p: Performer | undefined, on: boolean) => {
    if (p && p.root.visible !== on) p.root.visible = on
  }
  const hero = { pose: { x: 0, z: 0, yaw: 0, y: 0 }, action: { choreography: ilie.choreography } }
  let last = 0
  /** Both men line up on the planned shot, and it only drifts while aiming. */
  function line(r: Round) {
    const a = r.attempt
    kick.x = r.spot.x
    kick.z = r.spot.z
    kick.yaw = a.plan && a.clock > -runUp + 1e-4 ? a.plan.launch.yaw : r.planned.yaw
    return kick
  }

  return {
    group,
    kick,
    /** Everybody the lamps can see. */
    cast,
    /** World place of the ball while he keeps it up. */
    ball,
    get ready() {
      return ready
    },
    build() {
      if (!ready) ready = !!work.next().done
      return ready
    },
    /** Ilie, for the frame about to be drawn. */
    ilie(r: Round, t: number) {
      const dt = clamp(t - last, 0, 0.1)
      last = t
      line(r)
      if (r.kicker === 'hagi') ilie.watch(r, kick, aside.ilie, t, dt)
      else ilie.kick(r, -1, t, dt)
      hero.pose.x = goal.x + kick.x
      hero.pose.z = goal.z + kick.z
      hero.pose.yaw = kick.yaw + Math.PI
      return hero
    },
    update(legend: Hagi, near: { x: number; z: number }, talking: boolean, t: number, dt: number, close: boolean) {
      if (!ready) return
      const r = legend.round
      const at = hagiStations.hagi
      for (const k of kids) show(k, close && !r)
      show(boy, !!r)
      show(keeper, !!r)
      show(star, !!r || close)
      for (let i = 0; i < wall.length; i++) show(wall[i].p, !!r && i < r.attempt.wall.men.length)
      if (!r) {
        // On his own by the penalty spot, keeping it up.
        const d = Math.hypot(near.x - at.x, near.z - at.z)
        if (!talking) since = t
        chat = talking ? 1 : damp(chat, 0, 5, dt)
        // The ledger is filmed from the north, with the terrace behind him.
        const yaw = talking ? Math.PI - 0.24 : d < 9 ? Math.atan2(near.x - at.x, near.z - at.z) : Math.PI
        star.root.position.set(at.x, 0.022, at.z)
        const turn = Math.atan2(
          Math.sin(yaw + Math.PI - star.root.rotation.y),
          Math.cos(yaw + Math.PI - star.root.rotation.y)
        )
        // The ledger opens on a cut, so he is already looking up.
        star.root.rotation.y += turn * (talking ? 1 : 1 - Math.exp(-3 * dt))
        juggle(free, t)
        juggled(t, ball)
        if (chat > 0.002) {
          lecture(guardPose, t, 1)
          blend(free, guardPose, chat)
          // Trapped beside his left boot.
          ball.x += (0.36 - ball.x) * chat
          ball.y += (0.11 - ball.y) * chat
          ball.z += (0.3 - ball.z) * chat
        }
        const c = Math.cos(star.root.rotation.y - Math.PI),
          s = Math.sin(star.root.rotation.y - Math.PI)
        const { x, z } = ball
        ball.x = at.x + x * c + z * s
        ball.z = at.z + z * c - x * s
        star.animate(t, 0, false, false, 0, { choreography: freeMove })
        express(star, t, talking && (t - since) % 9 < 4.6, 0.42 + 0.2 * chat)
        if (close)
          for (let i = 0; i < kids.length; i++) {
            const k = legend.kickabout.kids[i]
            const p = kids[i]
            p.root.position.set(2 * goal.x - (goal.x + k.x), 0.022, 228 - k.z)
            p.root.rotation.y = k.yaw
            p.animate(t + i * 1.7, k.speed, k.joy > 0.25, false)
          }
        return
      }
      const a = r.attempt
      line(r)
      if (r.kicker === 'hagi') number10.kick(r, 1, t, dt)
      else number10.watch(r, kick, aside.hagi, t, dt)
      plant(star, kick.x, kick.z, kick.yaw)
      star.animate(t, 0, false, false, 0, { choreography: number10.choreography })
      const { verdict } = a
      const happy = verdict && r.phase === 'after' ? (verdict.outcome === 'goal' ? 0.85 : 0.1) : 0.4
      const { voice } = legend
      smiling = damp(smiling, r.phase === 'done' ? 0.8 : happy, 5, dt)
      express(star, t, voice.talking && voice.who === 'Hagi', smiling)

      a.wall.men.forEach((m, i) => {
        const { p, pose, move } = wall[i]
        guard(pose, t, i, m.y, a.clock > 0 ? a.wall.jumping : -1)
        plant(p, m.x, m.z, m.yaw - Math.PI)
        p.animate(t, 0, false, false, 0, { choreography: move })
      })

      const k = a.keeper
      const { hand, foot } = a.shown
      stretch.mode = k.mode
      stretch.time = k.time
      // His own frame looks out of the goal: both axes turn round.
      stretch.hand.x = -hand.x
      stretch.hand.y = hand.y
      stretch.hand.z = -hand.z
      stretch.foot.x = -foot.x
      stretch.foot.y = foot.y
      stretch.foot.z = -foot.z
      stretch.lean = -k.lean
      stretch.sunk = k.sunk
      stretch.rooted = k.rooted
      steps.update(-foot.x, -foot.z, 0.24, dt)
      keep(guardPose, stretch, t)
      shift(guardPose, foot.x, foot.z)
      plant(keeper, foot.x, foot.z, Math.PI)
      keeper.animate(t, 0, false, false, 0, { choreography: guardMove })

      const joy = r.roar > 0.3
      if (joy) applaud(boyPose, t, 2)
      else idle(boyPose, t, 2)
      plant(boy, 6.4, 3.1, Math.PI + 0.5)
      boy.animate(t, 0, false, false, 0, { choreography: boyMove })
    },
  }
}

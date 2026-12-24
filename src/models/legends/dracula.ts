import * as T from 'three'
import { makePerson, type PersonAction } from '../people.ts'
import { capeColumns } from './cape.ts'
import { arm, hand, mix, sole, type Reach } from './dracula-pose.ts'
import type { Choreography } from './kit.ts'
import { tailor, type Suit } from './vlad-kit.ts'

const { smoothstep: smooth, clamp } = T.MathUtils
const { sin, cos, abs, exp, max, min, PI } = Math

export type CountPose = {
  speed: number
  /** Hungry, and how close to the chase. */
  hungry: boolean
  chasing: boolean
  /** 1 as he starts to bow, 0 when he has straightened up. */
  bow: number
  shield: number
  scatter: number
  /** Seconds since the cap came off. Negative while it is on. */
  bare: number
  writing: boolean
  recoil: boolean
  /** Arms out for the last lunge. */
  lunge: number
  gaze?: PersonAction['gaze']
}
const rest: [Reach, Reach] = [hand(-0.075, 1.03, -0.21, -0.8, -0.3, 0.4), hand(0.06, 1.05, -0.225, 0.8, -0.3, 0.4)]
const prowl: [Reach, Reach] = [hand(-0.33, 1.02, -0.2, -0.6, -0.4, 0.6), hand(0.045, 1.29, -0.225, 0.9, -0.2, 0.1)]
const wings: [Reach, Reach] = [hand(-0.52, 1.5, -0.42, -0.6, -0.6, 0.3), hand(0.52, 1.56, -0.4, 0.6, -0.6, 0.3)]
const wrapped: [Reach, Reach] = [hand(0.02, 1.2, -0.25, -0.8, -0.4, 0.2), hand(-0.13, 1.67, -0.3, 1, 0.25, -0.35)]
const desk: [Reach, Reach] = [hand(-0.24, 1.17, -0.4, -0.7, -0.4, 0.4), hand(0.07, 1.2, -0.45, 0.8, -0.3, 0.4)]
const courtly: [Reach, Reach] = [hand(-0.1, 1.08, 0.19, -0.8, -0.1, 0.4), hand(-0.07, 1.16, -0.2, 0.8, -0.3, 0.2)]

export const countAtRest = (): CountPose => ({
  speed: 0,
  hungry: false,
  chasing: false,
  bow: 0,
  shield: 0,
  scatter: 0,
  bare: -1,
  writing: false,
  recoil: false,
  lunge: 0,
})
export const countArms: readonly [Reach, Reach] = rest

/** How he carries himself. Arms and cloth are the suit's, so that whoever
 * moved last hands them over where they are. */
export function countMoves(suit: Suit, state: CountPose): Choreography {
  const { now, holds, looks } = suit
  const to: [Reach, Reach] = [{ ...rest[0] }, { ...rest[1] }]
  let last = 0,
    lean = 0,
    dip = 0,
    drift = 0
  return ({ actor, limbs, solver, bone, time, gait }) => {
    const dt = clamp(time - last, 0, 0.1)
    last = time
    const { speed, hungry, chasing, shield, scatter, bare, writing, recoil, lunge } = state
    const k = (rate: number) => (dt ? 1 - exp(-dt * rate) : 1)
    const breath = sin(time * 1.5)
    // One bow, down and up again, from the waist.
    const bow = sin(PI * clamp(state.bow, 0, 1))
    dip += (bow - dip) * k(14)
    lean += ((recoil ? -0.2 : chasing ? 0.2 : 0.035 * min(speed, 2.5)) - lean) * k(6)
    drift += (min(1, speed / 1.2) - drift) * k(7)
    for (const i of [0, 1] as const) {
      const base = writing ? desk[i] : hungry ? prowl[i] : rest[i]
      Object.assign(to[i], base)
      mix(to[i], wings[i], clamp((chasing ? 0.82 : 0) + lunge, 0, 1))
      mix(to[i], courtly[i], clamp(dip * 1.4, 0, 1))
      mix(to[i], wrapped[i], shield)
    }
    // Pen across the register, line by line.
    if (writing && shield < 0.1) {
      const line = (time * 0.31) % 1
      to[1].x += 0.09 * line - 0.03 + 0.006 * sin(time * 19)
      to[1].y += 0.012 * max(0, sin(time * 11)) + 0.05 * smooth(line, 0.93, 1)
      to[1].z += 0.005 * cos(time * 23)
    }
    // The cap comes off with one hand and goes to the heart.
    let doff = 0
    if (bare >= 0 && bare < 2.4 && !chasing) {
      doff = smooth(bare, 0, 0.35) * (1 - smooth(bare, 1.9, 2.4))
      const crown = hand(0.12, 1.86, -0.12, 0.9, 0.1, 0.1),
        heart = hand(-0.05, 1.32, -0.25, 0.9, -0.3, 0.2)
      mix(crown, heart, smooth(bare, 0.5, 1.15))
      mix(to[1], crown, doff)
    }
    const { lid, held } = suit
    if (lid && held) {
      lid.visible = bare < 0.42
      held.visible = bare >= 0.42 && bare < 2.2 && !chasing
    }
    for (const i of [0, 1] as const) {
      mix(now[i], to[i], k(chasing ? 11 : 8))
      now[i].turn += (0 - now[i].turn) * k(8)
      // Loose at rest, round a pen or the cap, and wide open for a lunge.
      const fist =
        i && writing ? 0.62 : i && doff > 0.3 ? 0.7 : shield > 0.5 ? 0.8 : chasing ? 0.12 : hungry ? 0.3 : 0.22
      now[i].fist += (fist - now[i].fist) * k(9)
    }
    suit.jaw += ((chasing ? 0.42 : 0) - suit.jaw) * k(7)
    suit.lids = 0

    // He does not walk so much as arrive.
    const slide = 0.02 * drift * sin(time * 2.2)
    actor.position.y = -0.012 - 0.04 * dip + 0.004 * breath - 0.05 * lean * drift
    actor.position.x = slide
    actor.position.z = 0.1 * dip - 0.05 * lean
    const spine = bone('Spine'),
      chest = bone('Spine2'),
      neck = bone('Neck'),
      head = bone('Head')
    for (const b of [spine, chest, neck, head]) b.quaternion.identity()
    bone('Hips').rotation.set(0, 0, 0)
    spine.rotateX(0.5 * dip + lean * 0.7 + 0.01 * breath)
    chest.rotateX(0.34 * dip + lean * 0.3 - 0.05 + (writing ? 0.14 : 0))
    chest.rotateY(-0.24 * shield)
    const nod = (writing ? 0.36 : 0) + 0.12 * dip - lean * (chasing ? 0.3 : 0.75) + (hungry ? 0.09 : 0.03)
    neck.rotateX(nod * 0.35 + 0.05)
    head.rotateX(nod * 0.65 - 0.03)
    const search = hungry && !chasing ? 0.42 * sin(time * 0.83) * smooth(abs(sin(time * 0.31)), 0.2, 0.6) : 0
    head.rotateY((search + 0.03 * sin(time * 0.7) + 0.16 * shield) * 0.75)
    neck.rotateY(search * 0.25)
    head.rotateZ(0.05 * sin(time * 0.43) - 0.04 * dip)

    for (const i of [0, 1] as const) {
      const s = i ? 1 : -1
      const phase = (gait.cycle + (i ? 0.5 : 0)) % 1
      // The merest shuffle under the hem.
      const step = (phase < 0.5 ? 0.5 - phase * 2 : smooth(phase, 0.5, 1) - 0.5) * 0.2 * drift
      const up = phase < 0.5 ? 0 : sin((phase - 0.5) * PI * 2) * 0.02 * drift
      sole(actor, limbs[i], solver, i, s * 0.075 + slide, up, -step + (i ? 0.04 : -0.03) - 0.05 * lean, 0.16)
      arm(actor, limbs[i], solver, now[i])
    }
    // Crowd hands are one piece: lay the palm along the forearm's reach.
    const flat = bone('RightHand')
    if (writing) flat.rotateX(0.35)

    holds[0].point.set(now[0].x - 0.02, now[0].y - 0.03, now[0].z - 0.02)
    holds[1].point.set(now[1].x + 0.02, now[1].y - 0.03, now[1].z - 0.02)
    holds[2].point.set(now[1].x + 0.14, now[1].y + 0.06, now[1].z - 0.02)
    const spread = clamp((chasing ? 1 : 0) * (1 - dip) + lunge, 0, 1)
    holds[0].weight = clamp(spread + 0.7 * shield, 0, 1)
    holds[1].weight = clamp(spread + shield + (hungry && !doff ? 0.8 : 0), 0, 1)
    holds[2].weight = shield
    suit.wind = 1.2 + 2.4 * speed
    const { uHunger } = looks
    uHunger.value += ((hungry && bare >= 0 ? 1 : 0) - uHunger.value) * k(3)
  }
}

/** The night porter of the Hotel Castel Dracula. */
export function makeCount() {
  const suit = tailor(false)
  const person = makePerson('citizen', 1431, undefined, suit.kit)
  const state = countAtRest()
  const run = countMoves(suit, state)
  return {
    ...person,
    state,
    /** World position of the eyes, for shots and glances. */
    eyes: (out: T.Vector3) => suit.head.localToWorld(out.set(0, 0.04, 0.09)),
    settle: () => suit.settle(),
    animate(time: number) {
      person.root.visible = present(person.root, state)
      if (!person.root.visible) return suit.settle()
      person.animate(time, state.speed, false, false, 0, { choreography: run, indoors: true, gaze: state.gaze })
      suit.finish(time)
    },
  }
}
/** Coming apart into bats: the coat empties upwards. */
export function present(root: T.Object3D, { scatter }: CountPose) {
  root.scale.setScalar(max(0.001, 1 - smooth(scatter, 0.12, 0.55)))
  return scatter < 0.56
}
export type CountActor = ReturnType<typeof makeCount>

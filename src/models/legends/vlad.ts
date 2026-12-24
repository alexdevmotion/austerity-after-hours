import * as T from 'three'
import { makePerson, type PersonAction } from '../people.ts'
import { countAtRest, countMoves, present } from './dracula.ts'
import { tailor, type Hat } from './vlad-kit.ts'
import { vladMoves } from './vlad-moves.ts'
import { turning } from './vlad-turn.ts'

export { turning, turnLength, type TurnFrame } from './vlad-turn.ts'

/** `court`: crimson kaftan, sable and cloak. `campaign`: mail and a dark
 * riding cloak, for 1462. */
export type VladOutfit = 'court' | 'campaign'
/** `porter` is the hotel's cap over the same curls. */
export type VladHat = Hat
export type VladHeld = 'nothing' | 'torch' | 'cup' | 'sabre'
/** `stand` also walks and runs, by `speed`. `write` is the register. The
 * others run from `phase` 0 to 1 and are held at any value in between. */
export type VladAct = 'stand' | 'write' | 'study' | 'toast' | 'oath' | 'salute' | 'kneel'
export type VladPose = {
  act: VladAct
  phase: number
  speed: number
  /** 0 upright, 1 low behind a wall. */
  crouch: number
  outfit: VladOutfit
  hat: VladHat
  held: VladHeld
  gaze?: PersonAction['gaze']
}
/** Natural length of the acts that have a beginning and an end, in seconds. */
export const actLength = { study: 5, toast: 6.5, oath: 7, salute: 4.2, kneel: 2.6 } as const

/** One man with both his wardrobes. `turn` 0 is Vlad and follows `vlad`, 1 is
 * the Count and follows `count`, and in between he changes. */
export function makeVoivode() {
  const suit = tailor(true)
  const { looks } = suit
  const person = makePerson('citizen', 1431, undefined, suit.kit)
  const { root } = person
  const vlad: VladPose = {
    act: 'stand',
    phase: 0,
    speed: 0,
    crouch: 0,
    outfit: 'court',
    hat: 'pearls',
    held: 'nothing',
  }
  const count = countAtRest()
  const asCount = countMoves(suit, count),
    asVlad = vladMoves(suit, vlad, () => man.reduced)
  const man = {
    ...person,
    vlad,
    count,
    /** The same object as `count`, under the name `makeCount` gives it. */
    state: count,
    /** 0..1. See `turning`. */
    turn: 0,
    /** Less movement, no flicker. */
    reduced: false,
    looks,
    settle: () => suit.settle(),
    /** World position of the eyes, for shots and glances. */
    eyes: (out: T.Vector3) => suit.head.localToWorld(out.set(0, 0.04, 0.09)),
    /** Where the torch burns, in the world. */
    tip: (out: T.Vector3) => suit.props.torch!.localToWorld(out.set(0, 0.36, 0)),
    animate(time: number) {
      const turn = (suit.turn = T.MathUtils.clamp(man.turn, 0, 1))
      if (turn < 1) {
        root.scale.setScalar(1)
        root.visible = true
      } else root.visible = present(root, count)
      if (!root.visible) return suit.settle()
      const f = turning(turn, man.reduced)
      looks.uDrain.value = f.drain
      looks.uCloth.value = f.cloth
      looks.uHair.value = f.hair
      looks.uPeak.value = f.hair
      looks.uLip.value = f.moustache
      looks.uShade.value = f.shadow
      looks.uWar.value = vlad.outfit === 'campaign' ? 1 : 0
      suit.hat = vlad.hat
      suit.capped = count.bare < 0.42
      suit.long = vlad.outfit === 'campaign' ? 0.56 : 0.72
      const pose = turn < 1 ? vlad : count
      person.animate(time, turn > 0 && turn < 1 ? 0 : pose.speed, false, false, 0, {
        choreography: turn < 1 ? asVlad : asCount,
        indoors: true,
        gaze: pose.gaze,
      })
      // They light up from within before anyone is hungry.
      if (turn > 0 && turn < 1) looks.uHunger.value = 0.85 * f.eyes * (1 - T.MathUtils.smoothstep(turn, 0.94, 1))
      suit.finish(time)
    },
  }
  return man
}
export type Voivode = ReturnType<typeof makeVoivode>

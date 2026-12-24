import { hand } from './nadia-moves.ts'
import { change, compile, sample, stance, type Key, type Pose } from './nadia-pose.ts'
import { Rig } from './nadia-rig.ts'

/** Seated behind the desk, both forearms on the baize. Heights from the bench. */
const seated: Pose = change(stance, {
  f: 0,
  u: 0.09,
  bend: 7,
  nod: 6,
  arms: { ...hand(-0.02, -0.26, 0.33), t: 30 },
  ll: { w: 1, p: [0.42, 0.12, -0.5], q: 6, o: 6 },
  rl: { w: 1, p: [0.42, -0.12, -0.5], q: -6, o: 6 },
})
const shrug = { ...hand(0.2, -0.14, 0.27), t: 38 }
const flat = { ...hand(-0.02, -0.26, 0.33), t: 30 }

/** What three judges do when a board with three digits meets a mark with four.
 * The first counts on his fingers, the second asks both neighbours, the third
 * reads the sheet at arm's length and then up close. */
const parts: readonly Key[][] = [
  [
    { at: 0, to: { turn: -8, nod: -8 } },
    {
      at: 0.35,
      to: {
        ra: { ...hand(-0.02, 0.02, 0.32), t: 70 },
        la: { ...hand(-0.1, -0.06, 0.33), t: 66 },
        nod: 12,
        turn: 0,
      },
    },
    { at: 0.6, to: { ra: { ...hand(-0.09, -0.02, 0.33), t: 70 } } },
    { at: 0.8, to: { ra: { ...hand(-0.02, 0.03, 0.31), t: 70 } } },
    { at: 1.0, to: { ra: { ...hand(-0.09, -0.02, 0.33), t: 70 } } },
    { at: 1.25, to: { ra: { ...hand(-0.02, 0.03, 0.31), t: 70 }, nod: 10 } },
    { at: 1.65, to: { arms: shrug, turn: 34, twist: 10, nod: -4, bend: 3 } },
    { at: 2.6, to: { arms: flat, turn: 20, nod: 4 } },
  ],
  [
    { at: 0, to: { nod: -10, turn: -4, bend: 4 } },
    { at: 0.5, to: { turn: 40, twist: 12, nod: 2, la: { ...hand(0.12, -0.12, 0.3), t: 45 } } },
    { at: 1.1, to: { turn: 40, nod: 6 } },
    { at: 1.5, to: { turn: -42, twist: -12, nod: 0, la: flat, ra: { ...hand(0.12, -0.12, 0.3), t: 45 } } },
    { at: 2.0, to: { arms: shrug, nod: -6, bend: 0 } },
    { at: 2.6, to: { turn: 0, twist: 0, nod: 2, arms: flat } },
  ],
  [
    { at: 0, to: { nod: 12 } },
    { at: 0.4, to: { arms: { ...hand(-0.05, 0.0, 0.44), t: 62 }, nod: -6, bend: -4 } },
    { at: 1.05, to: { nod: -4 } },
    { at: 1.4, to: { arms: { ...hand(-0.05, 0.1, 0.24), t: 62 }, nod: 10, bend: 12 } },
    { at: 2.0, to: { turn: 26, nod: 0 } },
    { at: 2.6, to: { arms: { ...hand(-0.04, -0.1, 0.34), t: 50 }, turn: 30, bend: 6 } },
  ],
]

export class Desk {
  private readonly tracks = parts.map((keys) => compile({ keys, from: seated }, 1, 0.93))
  private readonly rigs = parts.map(() => new Rig(0.93))
  /** Pose all three, `t` seconds after the board has settled on 1.00. */
  choreography(judge: number, t: number) {
    const rig = this.rigs[judge]
    sample(this.tracks[judge], t, rig.pose)
    return rig.choreography
  }
}

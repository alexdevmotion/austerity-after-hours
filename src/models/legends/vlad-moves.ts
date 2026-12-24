import * as T from 'three'
import { arm, hand, sole } from './dracula-pose.ts'
import type { Choreography } from './kit.ts'
import { blend, palm, type Palm, type Prop, type Suit } from './vlad-kit.ts'
import { turning } from './vlad-turn.ts'
import type { VladPose } from './vlad.ts'

const { smoothstep: smooth, smootherstep, clamp, lerp } = T.MathUtils
const { sin, cos, exp, PI, min, max, abs } = Math

type Pair = readonly [Palm, Palm]
/** What the spine does with it: folded forward, turned to his right, tipped,
 * and the same for the head. Radians. */
type Trunk = { fold: number; twist: number; tip: number; nod: number; look: number; tilt: number; low: number }
const still: Trunk = { fold: 0, twist: 0, tip: 0, nod: 0, look: 0, tilt: 0, low: 0 }
type Key = {
  at: number
  arms: Pair
  trunk?: Partial<Trunk>
  jaw?: number
  lids?: number
  prop?: Prop
  /** The cup at his lips, and the fist under his chin, wherever they are. */
  sip?: number
  chin?: number
}

// Left on the hilt, right at the belt: a man used to being looked at.
const hilt = palm(hand(-0.225, 1.115, -0.155, -0.85, -0.35, 0.55), 0.7, [-0.25, 0.25, -0.95], [0.75, -0.6, 0.1])
const buckle = palm(hand(0.125, 1.115, -0.2, 0.9, -0.35, 0.35), 0.45, [0.1, 0.75, -0.6], [-0.9, -0.1, -0.35])
const rule: Pair = [hilt, buckle]
const swing: Pair = [hilt, palm(hand(0.285, 0.965, -0.06, 0.6, -0.2, 0.9), 0.35)]
const race: Pair = [
  palm(hand(-0.25, 1.13, -0.17, -0.5, -0.5, 0.9), 0.75),
  palm(hand(0.25, 1.13, -0.17, 0.5, -0.5, 0.9), 0.75),
]
const register: Pair = [
  palm(hand(-0.24, 1.17, -0.4, -0.7, -0.4, 0.4), 0.1),
  palm(hand(0.07, 1.2, -0.45, 0.8, -0.3, 0.4), 0.62),
]
const carry: Record<Prop, Palm> = {
  torch: palm(hand(0.31, 1.33, -0.33, 0.75, -0.55, 0.3), 0.95, [0.12, 0.96, -0.25], [-0.25, 0.1, -0.96]),
  cup: palm(hand(0.16, 1.24, -0.29, 0.85, -0.45, 0.25), 0.78, [0, 1, 0], [-0.8, 0, -0.6]),
  sabre: palm(hand(0.31, 1.03, -0.24, 0.7, -0.35, 0.65), 0.95, [-0.22, 0.5, -0.84], [-0.3, -0.8, -0.45]),
}
const drop = palm(hand(0.27, 0.98, -0.02, 0.6, -0.2, 0.8), 0.95, [0.1, -0.55, -0.83], [0, -0.83, 0.55])

const acts: Record<string, readonly Key[]> = {
  // The beard he does not have, one eyebrow, and a slow look up and down.
  study: [
    { at: 0, arms: rule },
    {
      at: 0.22,
      arms: [hilt, palm(hand(0.05, 1.535, -0.225, 0.75, -0.65, 0.1), 0.72, [0.2, 0.9, 0.35], [-0.75, 0.55, -0.3])],
      trunk: { fold: 0.13, twist: -0.06, nod: 0.12, tilt: 0.1, look: 0.05 },
      lids: 0.28,
      chin: 1,
    },
    {
      at: 0.5,
      arms: [hilt, palm(hand(0.04, 1.52, -0.255, 0.75, -0.65, 0.1), 0.8, [0.2, 0.9, 0.35], [-0.75, 0.55, -0.3])],
      trunk: { fold: 0.22, twist: 0.1, nod: 0.2, tilt: -0.09, look: -0.16 },
      lids: 0.36,
      chin: 1,
    },
    {
      at: 0.76,
      arms: [hilt, palm(hand(0.055, 1.55, -0.2, 0.75, -0.65, 0.1), 0.72, [0.2, 0.9, 0.35], [-0.75, 0.55, -0.3])],
      trunk: { fold: 0.04, twist: 0.03, nod: -0.09, tilt: 0.03, look: 0.08 },
      lids: 0.12,
      chin: 1,
    },
    { at: 1, arms: rule },
  ],
  toast: [
    { at: 0, arms: rule },
    { at: 0.14, arms: [hilt, carry.cup], prop: 'cup', trunk: { nod: 0.16 } },
    {
      at: 0.32,
      arms: [hilt, palm(hand(0.21, 1.66, -0.45, 0.8, -0.6, 0.1), 0.78, [0, 1, 0], [-0.6, 0.1, -0.8])],
      prop: 'cup',
      trunk: { fold: -0.05, nod: -0.13, look: -0.06 },
      jaw: 0.25,
    },
    {
      at: 0.47,
      arms: [hilt, palm(hand(0.24, 1.7, -0.43, 0.8, -0.6, 0.1), 0.78, [0.05, 1, -0.05], [-0.6, 0.1, -0.8])],
      prop: 'cup',
      trunk: { fold: -0.07, twist: 0.08, nod: -0.15, look: 0.18 },
      jaw: 0.1,
    },
    {
      at: 0.62,
      arms: [hilt, palm(hand(0.045, 1.535, -0.262, 0.9, -0.4, -0.1), 0.78, [-0.05, 0.94, 0.35], [-0.95, 0, -0.3])],
      prop: 'cup',
      trunk: { nod: 0.02 },
      jaw: 0.3,
      lids: 0.3,
      sip: 1,
    },
    {
      at: 0.76,
      arms: [hilt, palm(hand(0.045, 1.6, -0.25, 0.9, -0.3, -0.15), 0.78, [-0.05, 0.42, 0.9], [-0.95, 0.1, 0.05])],
      prop: 'cup',
      trunk: { fold: -0.06, nod: -0.26 },
      jaw: 0.35,
      lids: 0.8,
      sip: 1,
    },
    { at: 0.9, arms: [hilt, carry.cup], prop: 'cup', trunk: { nod: 0.05 } },
    { at: 1, arms: rule, prop: 'cup' },
  ],
  // The blade upright before the face, the hilt kissed as a cross, and then
  // raised to the rafters.
  oath: [
    { at: 0, arms: rule },
    {
      at: 0.1,
      arms: [hilt, palm(hand(-0.16, 1.125, -0.21, 0.9, -0.3, 0.2), 0.95, [-0.2, -0.55, 0.8], [-0.6, -0.6, -0.5])],
      trunk: { twist: -0.2, nod: 0.12, look: -0.1 },
    },
    {
      at: 0.24,
      arms: [
        palm(hand(-0.2, 1.1, -0.13, -0.85, -0.35, 0.55), 0.5),
        palm(hand(0.03, 1.46, -0.31, 0.9, -0.4, 0.1), 0.95, [0, 1, 0.02], [-0.95, 0, -0.3]),
      ],
      prop: 'sabre',
      trunk: { nod: -0.03 },
    },
    {
      at: 0.4,
      arms: [
        palm(hand(-0.045, 1.33, -0.235, -0.9, -0.4, 0.1), 0.08, [0.1, 0.9, -0.2], [0.95, 0.15, -0.2]),
        palm(hand(0.015, 1.47, -0.262, 0.9, -0.45, 0.05), 0.95, [0, 1, 0.06], [-0.95, 0, -0.3]),
      ],
      prop: 'sabre',
      trunk: { fold: 0.03, nod: 0.24 },
      lids: 0.9,
    },
    {
      at: 0.52,
      arms: [
        palm(hand(-0.045, 1.33, -0.235, -0.9, -0.4, 0.1), 0.08, [0.1, 0.9, -0.2], [0.95, 0.15, -0.2]),
        palm(hand(0.015, 1.475, -0.27, 0.9, -0.45, 0.05), 0.95, [0, 1, 0.05], [-0.95, 0, -0.3]),
      ],
      prop: 'sabre',
      trunk: { fold: 0.03, nod: 0.2 },
      lids: 0.85,
      jaw: 0.15,
    },
    {
      at: 0.68,
      arms: [
        palm(hand(-0.05, 1.33, -0.235, -0.9, -0.4, 0.1), 0.08, [0.1, 0.9, -0.2], [0.95, 0.15, -0.2]),
        palm(hand(0.27, 1.93, -0.22, 0.9, -0.2, 0.1), 0.95, [0.04, 1, -0.04], [-0.5, 0, -0.86]),
      ],
      prop: 'sabre',
      trunk: { fold: -0.09, nod: -0.2 },
      jaw: 0.4,
    },
    {
      at: 0.82,
      arms: [
        palm(hand(-0.05, 1.33, -0.235, -0.9, -0.4, 0.1), 0.08, [0.1, 0.9, -0.2], [0.95, 0.15, -0.2]),
        palm(hand(0.27, 1.95, -0.21, 0.9, -0.2, 0.1), 0.95, [0.02, 1, -0.02], [-0.5, 0, -0.86]),
      ],
      prop: 'sabre',
      trunk: { fold: -0.1, nod: -0.22 },
      jaw: 0.1,
    },
    { at: 1, arms: [hilt, carry.sabre], prop: 'sabre' },
  ],
  salute: [
    { at: 0, arms: rule },
    {
      at: 0.17,
      arms: [hilt, palm(hand(-0.16, 1.125, -0.21, 0.9, -0.3, 0.2), 0.95, [-0.2, -0.55, 0.8], [-0.6, -0.6, -0.5])],
      trunk: { twist: -0.2, nod: 0.1, look: 0.06 },
    },
    {
      at: 0.36,
      arms: [hilt, palm(hand(0.17, 1.74, -0.36, 0.9, -0.3, 0.1), 0.95, [0.35, 0.93, -0.12], [-0.5, 0.2, -0.85])],
      prop: 'sabre',
      trunk: { fold: -0.05, twist: 0.08, nod: -0.05 },
    },
    {
      at: 0.54,
      arms: [hilt, palm(hand(0.03, 1.46, -0.3, 0.9, -0.4, 0.1), 0.95, [0, 1, 0.02], [-0.95, 0, -0.3])],
      prop: 'sabre',
    },
    {
      at: 0.68,
      arms: [hilt, palm(hand(0.03, 1.465, -0.3, 0.9, -0.4, 0.1), 0.95, [0, 1, 0.02], [-0.95, 0, -0.3])],
      prop: 'sabre',
      trunk: { nod: 0.1 },
    },
    {
      at: 0.84,
      arms: [hilt, palm(hand(0.4, 1.08, -0.2, 0.7, -0.2, 0.6), 0.95, [0.42, -0.62, -0.66], [0, -0.7, 0.7])],
      prop: 'sabre',
      trunk: { fold: 0.05, nod: 0.12 },
    },
    { at: 1, arms: [hilt, drop], prop: 'sabre' },
  ],
  // One knee, one hand on the stone.
  kneel: [
    { at: 0, arms: rule },
    {
      at: 0.5,
      arms: [
        palm(hand(-0.21, 0.98, -0.2, -0.8, -0.3, 0.5), 0.6),
        palm(hand(0.17, 0.9, -0.36, 0.8, -0.3, 0.4), 0.15),
      ],
      trunk: { fold: 0.24, nod: 0.24, low: 0.52 },
      lids: 0.3,
    },
    {
      at: 1,
      arms: [
        palm(hand(-0.17, 0.72, -0.31, -0.8, 0.1, 0.4), 0.35, [0.2, 0.6, -0.7], [0.7, -0.5, -0.5]),
        palm(hand(0.1, 0.63, -0.5, 0.8, 0.1, 0.4), 0.02, [-0.9, 0.2, -0.2], [-0.15, -0.12, -0.98]),
      ],
      trunk: { fold: 0.34, nod: 0.42, low: 1 },
      lids: 0.72,
    },
  ],
}

const clutch: Pair = [
  palm(hand(-0.02, 1.36, -0.22, -0.9, -0.5, 0.0), 0.72, [0.2, 0.85, 0.3], [0.9, 0.2, -0.25]),
  palm(hand(0.15, 1.13, -0.24, 0.9, -0.4, 0.2), 0.7),
]
const ward: Pair = [
  palm(hand(0.02, 1.42, -0.21, -0.9, -0.6, -0.1), 0.85, [0.2, 0.85, 0.3], [0.9, 0.2, -0.25]),
  palm(hand(0.24, 1.66, -0.38, 0.9, -0.4, 0.1), 0.02, [-0.85, 0.35, 0.2], [0.05, 0.95, -0.3]),
]
const wrap: Pair = [
  palm(hand(0.05, 1.2, -0.26, -0.8, -0.4, 0.2), 0.85),
  palm(hand(-0.12, 1.6, -0.29, 1, 0.25, -0.35), 0.85),
]
const spread: Pair = [
  palm(hand(-0.6, 1.44, -0.3, -0.6, -0.6, 0.3), 0.8),
  palm(hand(0.6, 1.48, -0.28, 0.6, -0.6, 0.3), 0.8),
]
const folded: Pair = [
  palm(hand(-0.075, 1.03, -0.21, -0.8, -0.3, 0.4), 0.22),
  palm(hand(0.06, 1.05, -0.225, 0.8, -0.3, 0.4), 0.22),
]
/** The struggle. He sees his shadow, is seized by it, hides in the cloak and
 * opens it as somebody else. */
const struggle: readonly Key[] = [
  { at: 0, arms: rule },
  { at: 0.12, arms: rule, trunk: { look: 0.55, twist: 0.22, nod: 0.02 } },
  { at: 0.25, arms: clutch, trunk: { fold: 0.3, look: 0.1, nod: 0.28, low: 0.1 }, jaw: 0.3, lids: 0.5 },
  { at: 0.37, arms: ward, trunk: { fold: -0.12, twist: -0.12, nod: -0.36, tilt: 0.1 }, jaw: 0.75, lids: 0.25 },
  { at: 0.49, arms: clutch, trunk: { fold: 0.42, twist: 0.1, nod: 0.44, low: 0.16 }, jaw: 0.35, lids: 1 },
  { at: 0.6, arms: wrap, trunk: { fold: 0.34, twist: -0.2, nod: 0.42, look: -0.1, low: 0.16 }, lids: 1 },
  { at: 0.72, arms: wrap, trunk: { fold: 0.2, twist: -0.22, nod: 0.3, look: 0.1, low: 0.05 }, lids: 0.7 },
  { at: 0.83, arms: spread, trunk: { fold: -0.07, nod: -0.06 }, jaw: 0.12 },
  { at: 0.9, arms: spread, trunk: { fold: -0.05, nod: 0.05 } },
  { at: 1, arms: folded },
]

const arms: [Palm, Palm] = [{ ...hilt }, { ...buckle }]
const trunk: Trunk = { ...still }
/** The pose at a point of a list of keys. */
function sample(list: readonly Key[], t: number) {
  t = clamp(t, 0, 1)
  let n = 0
  while (n < list.length - 2 && list[n + 1].at <= t) n++
  const a = list[n],
    b = list[n + 1]
  const k = smootherstep(t, a.at, b.at)
  for (const i of [0, 1] as const) blend(Object.assign(arms[i], a.arms[i]), b.arms[i], k)
  for (const key of Object.keys(still) as (keyof Trunk)[])
    trunk[key] = lerp(a.trunk?.[key] ?? 0, b.trunk?.[key] ?? 0, k)
  return {
    jaw: lerp(a.jaw ?? 0, b.jaw ?? 0, k),
    lids: lerp(a.lids ?? 0, b.lids ?? 0, k),
    sip: lerp(a.sip ?? 0, b.sip ?? 0, k),
    chin: lerp(a.chin ?? 0, b.chin ?? 0, k),
    prop: (t >= b.at - 0.02 ? b : a).prop ?? (a.prop && b.prop),
  }
}

const mouth = new T.Vector3()
const basis = new T.Matrix4(),
  thumb = new T.Vector3(),
  fingers = new T.Vector3(),
  side = new T.Vector3(),
  frame = new T.Quaternion(),
  aim = new T.Quaternion()
/** Turn a wrist so that its thumb and fingers point where the palm says. */
function wrist(actor: T.Object3D, joint: T.Object3D, p: Palm) {
  if (p.turn < 0.01) return
  // The rig faces the other way round.
  thumb.set(-p.tx, p.ty, -p.tz).normalize()
  fingers.set(-p.fx, p.fy, -p.fz)
  side.crossVectors(fingers, thumb).normalize()
  fingers.crossVectors(thumb, side)
  aim.setFromRotationMatrix(basis.makeBasis(side, fingers, thumb))
  frame.identity()
  for (let n = joint.parent!; n !== actor; n = n.parent!) frame.premultiply(n.quaternion)
  joint.quaternion.slerp(frame.invert().multiply(aim), p.turn)
}

/** How Vlad carries himself, and how he loses hold of it. `turn` is read from
 * the suit. */
export function vladMoves(suit: Suit, state: VladPose, reduced: () => boolean): Choreography {
  const { now, holds, looks } = suit
  let last = 0,
    from = state.act,
    low = 0,
    go = 0,
    run = 0
  const held: Trunk = { ...still }
  let open = 0,
    lids = 0
  return ({ actor, limbs, solver, bone, time, gait }) => {
    const dt = clamp(time - last, 0, 0.1)
    const jump = abs(time - last) > 0.5
    last = time
    const k = (rate: number) => (dt && !jump ? 1 - exp(-dt * rate) : 1)
    const change = suit.turn > 0
    const calm = reduced()
    let prop = state.held === 'nothing' ? undefined : state.held
    let found: ReturnType<typeof sample>
    const breath = sin(time * 1.35)
    const { speed } = state
    go += ((change ? 0 : smooth(speed, 0.05, 1)) - go) * k(8)
    run += ((change ? 0 : smooth(speed, 2, 3.8)) - run) * k(8)
    const beat = gait.cycle * PI * 2
    let phase = 0
    if (change) {
      found = sample(struggle, suit.turn)
      prop = undefined
      const f = turning(suit.turn, calm)
      const shake = calm ? 0 : 0.012 * f.struggle
      for (const i of [0, 1] as const) {
        arms[i].x += shake * sin(suit.turn * 173 + i * 2)
        arms[i].y += shake * sin(suit.turn * 211 + i)
      }
      // Hands go with the chest when it folds.
      const share = calm ? 0.55 : 1
      for (const a of arms) {
        a.z -= 0.34 * trunk.fold * share
        a.y -= 0.12 * abs(trunk.fold) * share + 0.45 * trunk.low * share
      }
      if (calm) for (const key of Object.keys(trunk) as (keyof Trunk)[]) trunk[key] *= 0.55
    } else if (state.act in acts) {
      phase = state.phase
      found = sample(acts[state.act], phase)
      prop =
        found.prop ?? (state.held === 'torch' || state.act === 'study' || state.act === 'kneel' ? prop : undefined)
      if (state.held === 'torch') Object.assign(arms[1], carry.torch)
    } else {
      found = { jaw: 0, lids: 0, sip: 0, chin: 0, prop }
      Object.assign(trunk, still)
      const pair = state.act === 'write' ? register : rule
      for (const i of [0, 1] as const) {
        Object.assign(arms[i], pair[i])
        if (state.act !== 'write') {
          blend(arms[i], swing[i], go * (1 - run))
          blend(arms[i], race[i], run)
        }
      }
      if (state.act === 'write') {
        const line = (time * 0.27) % 1
        arms[1].x += 0.09 * line - 0.03 + 0.005 * sin(time * 17)
        arms[1].y += 0.01 * max(0, sin(time * 10)) + 0.05 * smooth(line, 0.93, 1)
        Object.assign(trunk, { fold: 0.13, nod: 0.33 })
      } else {
        // Opposite the leading leg, and heavier than a clerk's.
        const s = sin(beat + 0.35) * go
        arms[1].z += s * lerp(0.17, 0.25, run)
        arms[1].y += (0.03 + 0.05 * run) * abs(s) + 0.012 * breath
        if (run > 0.05) {
          arms[0].z -= s * 0.25 * run
          arms[0].y += 0.05 * abs(s) * run
        }
        if (prop) blend(arms[1], carry[prop], 1)
        if (prop) {
          arms[1].y += 0.018 * s
          arms[1].z += 0.03 * s
        }
        trunk.fold = 0.02 + 0.05 * go * (1 - run) + 0.2 * run
        trunk.twist = 0.075 * s
        trunk.nod = -0.02 - 0.1 * run
        // He looks over the hall as over a field.
        trunk.look = (1 - go) * 0.26 * sin(time * 0.37) * smooth(abs(sin(time * 0.19)), 0.25, 0.6)
      }
    }
    low += (clamp(state.crouch, 0, 1) * (change ? 0 : 1) - low) * k(9)
    if (low > 0.01) {
      trunk.fold += 0.52 * low
      trunk.nod -= 0.42 * low
      for (const a of arms) {
        a.y -= 0.36 * low
        a.z -= 0.13 * low
      }
    }
    // Acts run on their own clock and must be exact; between acts, ease.
    const busy = change || state.act in acts
    const rate = busy ? (from === state.act ? 22 : 9) : 8
    from = state.act
    for (const i of [0, 1] as const) blend(now[i], arms[i], k(rate))
    for (const key of Object.keys(still) as (keyof Trunk)[]) held[key] += (trunk[key] - held[key]) * k(rate)
    open += (found.jaw - open) * k(12)
    lids += (found.lids - lids) * k(12)
    suit.jaw = open
    suit.lids = lids
    suit.prop = prop

    const knee = held.low
    // Weight over one hip when he stands, over the step when he walks.
    const sway = (1 - go) * 0.022 * (1 - knee) + 0.018 * go * cos(beat)
    const bob = go * (0.016 + 0.03 * run) * cos(beat * 2 - 0.5)
    actor.position.y = -0.014 + 0.003 * breath + bob - 0.33 * low - 0.445 * knee - 0.03 * run
    actor.position.x = sway
    actor.position.z = -0.3 * held.fold * (1 - low) * 0.5 + 0.12 * low + 0.02 * knee
    const spine = bone('Spine'),
      chest = bone('Spine2'),
      neck = bone('Neck'),
      head = bone('Head'),
      hips = bone('Hips')
    for (const b of [spine, chest, neck, head, hips]) b.quaternion.identity()
    hips.rotateZ((1 - go) * 0.03 * (1 - knee))
    hips.rotateY(-0.09 * go * sin(beat + 0.35))
    spine.rotateX(held.fold * 0.6 + 0.008 * breath)
    spine.rotateZ(-0.045 * (1 - go) * (1 - knee) + held.tip)
    chest.rotateX(held.fold * 0.4 - 0.05 + 0.012 * breath)
    chest.rotateY(-held.twist)
    neck.rotateX(held.nod * 0.4 + 0.045 - held.fold * 0.25)
    neck.rotateY(-held.look * 0.35)
    // The chin a little up. He was brought up as a hostage and it stayed.
    head.rotateX(held.nod * 0.6 + 0.015 - held.fold * 0.2)
    head.rotateY(-held.look * 0.65 + held.twist * 0.4)
    head.rotateZ(held.tilt + 0.012 * sin(time * 0.5))

    if (found.sip || found.chin) {
      head.updateWorldMatrix(true, false)
      mouth.set(0, -0.041, 0.102)
      head.localToWorld(mouth)
      actor.parent!.worldToLocal(mouth)
      const to = now[1]
      if (found.sip) {
        // The near edge of the rim on the lower lip.
        thumb.set(to.tx, to.ty, to.tz).normalize()
        side.set(0, 0, 1).addScaledVector(thumb, -thumb.z).normalize()
        mouth.addScaledVector(thumb, -0.134).addScaledVector(side, -0.082)
        mouth.x += 0.012
      } else {
        mouth.x += 0.022
        mouth.y -= 0.082
        mouth.z -= 0.03
      }
      const share = found.sip || found.chin
      to.x += (mouth.x - to.x) * share
      to.y += (mouth.y - to.y) * share
      to.z += (mouth.z - to.z) * share
    }

    // Feet: planted for most of a stride, then swung through.
    const stride = lerp(1.32, 2.5, run),
      grounded = lerp(0.62, 0.36, run),
      half = (stride * grounded) / 2
    for (const i of [0, 1] as const) {
      const s = i ? 1 : -1
      const p = (gait.cycle + (i ? 0.5 : 0) + 1) % 1
      let z: number,
        up = 0,
        heel = 0
      if (p < grounded) {
        const t = p / grounded
        z = lerp(-half, half, t)
        heel = -0.22 * (1 - smooth(t, 0, 0.16)) + 0.55 * smooth(t, 0.72, 1)
        up = 0.045 * smooth(t, 0.72, 1)
      } else {
        const t = (p - grounded) / (1 - grounded)
        z = lerp(half, -half, smootherstep(t, 0, 1))
        heel = lerp(0.55, -0.22, smooth(t, 0.1, 0.85))
        up = lerp(0.07, 0.2, run) * sin(PI * min(1, t * 0.92 + 0.08)) + 0.045 * (1 - smooth(t, 0, 0.3))
      }
      const feet = lerp(0.105, 0.06, go) + 0.03 * low
      // At rest one foot stands ahead of the other. On his knee, so do both.
      const restZ = i ? 0.075 : -0.085
      const z0 = lerp(restZ + (low ? (i ? 0.13 : -0.13) * low : 0), i ? 0.4 : -0.24, knee)
      sole(
        actor,
        limbs[i],
        solver,
        i,
        s * lerp(feet, 0.12, knee) + sway * 0.3,
        lerp(up * go, i ? 0.075 : 0, knee),
        lerp(z0, z - 0.02, go),
        lerp(0.26, 0.08, go) * (1 - knee * 0.6),
        lerp(heel * go, i ? 1.05 : 0, knee)
      )
      arm(actor, limbs[i], solver, now[i])
      wrist(actor, bone(i ? 'RightHand' : 'LeftHand'), now[i])
    }

    // The cloak: thrown back when he walks, drawn round him in the change.
    const shut = change ? smooth(suit.turn, 0.52, 0.6) * (1 - smooth(suit.turn, 0.73, 0.79)) : 0
    const wide = change ? smooth(suit.turn, 0.76, 0.82) * (1 - smooth(suit.turn, 0.92, 0.99)) : 0
    holds[0].point.set(now[0].x - 0.02, now[0].y - 0.03, now[0].z - 0.03)
    holds[1].point.set(now[1].x + 0.02, now[1].y - 0.03, now[1].z - 0.03)
    holds[2].point.set(now[1].x + 0.14, now[1].y + 0.05, now[1].z - 0.02)
    holds[0].weight = clamp(shut + wide, 0, 1)
    holds[1].weight = clamp(shut + wide, 0, 1)
    holds[2].weight = shut
    suit.wind = 0.9 + 2.1 * speed + (change && !calm ? 5 * turning(suit.turn).struggle : 0)
    looks.uHunger.value += (0 - looks.uHunger.value) * k(4)
  }
}

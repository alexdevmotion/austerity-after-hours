import { clipById, type Clip, type Ch } from '../../src/core/anim/clips'
import { fingers, grip, side } from '../../src/core/anim/clips/helpers'
import { wheelHands } from '../../src/core/anim/clips/vehicles'
import { Animator, type BakedClip } from '../../src/core/anim/evaluate'
import type { Character } from '../../src/core/human'

/** One hand supports the other wrist while the induction cuff projects a signal. */
const signal: Clip = {
  id: 'signal',
  name: 'Signal',
  category: 'Actions',
  loop: false,
  duration: 0.36,
  sample(t) {
    const kick = t / 0.36
    const bones: Record<string, Ch> = {
      Spine: [3 - 10 * kick, 0, 0],
      Spine1: [2, 4, 0],
      Head: [-3 + 5 * kick, -4, 0],
    }
    fingers(bones, 10)
    grip(bones, 'Left', false, 0.45)
    side(bones, 'UpLeg', [8, 0, 2], [5, 0, 3])
    side(bones, 'Leg', [-12, 0, 0], [-7, 0, 0])
    side(bones, 'Foot', [5, 0, 0], [4, 0, 0])
    return {
      bones,
      root: { ground: true },
      ik: {
        Right: {
          pos: [-0.09, -0.07 + 0.05 * kick, 0.572 - 0.1 * kick],
          pole: [-0.9, -0.85, -0.35],
          dir: [0, 0.16 * kick, 1],
          palm: [0, -1, 0.16 * kick],
        },
        Left: {
          pos: [-0.008, -0.15 + 0.05 * kick, 0.395 - 0.1 * kick],
          pole: [0.8, -1, -0.38],
          dir: [-0.7, 0.45, 0.65],
          palm: [0.36, 1, -0.24],
        },
      },
    }
  },
}
const driving = clipById.get('drive_car')!
const dacia: Clip = {
  ...driving,
  sample(t) {
    const s = driving.sample(t)
    s.root = { y: -0.444 }
    const hands = wheelHands([0, 0.909, 0.326], 0.147, 19, 4 * Math.sin(t * Math.PI * 0.5))
    hands.Left.space = hands.Right.space = 'floor'
    s.ik = hands
    s.feet = {
      Left: { pos: [0.178, 0.49, 0.628], pole: [0.36, 1, 0.26] },
      Right: { pos: [-0.184, 0.49, 0.689], pole: [-0.36, 1, 0.26] },
    }
    return s
  },
}

// A long, slightly unbalanced stance under the weight of the courier's load.
const waiting = clipById.get('idle')!
const pause: Clip = {
  ...waiting,
  duration: 6.4,
  sample(t) {
    const s = waiting.sample(t % 3.2)
    const a = (t * Math.PI) / 3.2
    const sway = Math.sin(a),
      lung = Math.sin(2 * a + 0.55)
    s.bones.Hips = [0, 3, -2.8 + 1.6 * sway]
    s.bones.Spine = [3 + 0.9 * lung, -1, -1.7 * sway]
    s.bones.Spine2 = [1.1 * lung, -7 + 1.4 * sway, 1.3]
    s.bones.Head = [-3.2 - 1.6 * lung, 3 + 9 * sway - 5 * Math.sin(2 * a), -1.5 * Math.cos(a)]
    side(s.bones, 'UpLeg', [2.7, 4, -1.5], [1, -1, -3.9])
    side(s.bones, 'Leg', [-7.5, 0, 0], [-4, 0, 0])
    side(s.bones, 'Arm', [-9 + 1.5 * lung, 3, 7.5], [-5 + 1.7 * sway, 5, 6.1])
    side(s.bones, 'ForeArm', [23 + sway, 0, 0], [18 - 2 * sway, 0, 0])
    fingers(s.bones, 22)
    s.root = { ground: true, x: -0.021 + 0.019 * sway }
    return s
  },
}

// The courier lands back-first on a loaded pack. Make room under the
// shoulders, keeping the pelvis and lower legs at their normal floor contact.
const fall = clipById.get('knockdown')!
const packedFall: Clip = {
  ...fall,
  sample(t) {
    const s = fall.sample(t)
    const w = Math.min(1, Math.max(0, (t - 0.37) / 0.34))
    s.bones.Spine[0] += w * 33
    s.bones.Spine1[0] -= w * 6
    s.bones.Spine2 = [-w * 10, 0, w * 3]
    s.bones.Neck[0] -= w * 12
    s.bones.Head[0] += w * 4
    s.bones.LeftArm[0] -= w * 13
    s.bones.RightArm[0] -= w * 15
    s.bones.LeftForeArm[0] += w * 9
    return s
  },
}

const runningLeap = clipById.get('jump_running')!
const leap: Clip = {
  ...runningLeap,
  id: 'leap',
  sample(t) {
    const s = runningLeap.sample(t)
    return { ...s, root: { y: -0.04 } }
  },
}

export function motions(c: Character) {
  const hero = c.params.name === 'Ilie'
  const speech = ['Alex', 'Mara', 'Nicu'].includes(c.params.name)
  const a = new Animator(c.rig!, c.face)
  const clips = [
    'idle',
    'walk',
    'run',
    'hit',
    'knockdown',
    'punch',
    'dance_groove',
    'dance_bounce',
    ...(speech ? ['talk_gestures'] : []),
    ...(hero ? ['carry_idle', 'carry_walk', 'leap', 'signal', 'drive_car'] : []),
  ]
  return clips.map((id) => {
    const clip =
      id === 'knockdown' && hero
        ? packedFall
        : id === 'idle'
          ? pause
          : id === 'drive_car'
            ? dacia
            : id === 'signal'
              ? signal
              : id === 'leap'
                ? leap
                : clipById.get(id)!
    if (!clip) throw Error(id)
    const baked: BakedClip = { name: id, loop: clip.loop, ...a.bake(clip, hero ? 28 : 20, { rootMotion: false }) }
    // The game handles horizontal translation of falling actors.
    if (id === 'knockdown') for (const f of baked.frames) f.rootPos.get(0)![2] *= 0.17
    return baked
  })
}

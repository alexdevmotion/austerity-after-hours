import * as T from 'three'
import { cape, type Cape, type Hold, capeColumns } from './cape.ts'
import { collar, porterCap } from './dracula-dress.ts'
import { hand, type Reach } from './dracula-pose.ts'
import type { Kit } from './kit.ts'
import { figure, morphs } from './vlad-body.ts'
import { pearlCap } from './vlad-cap.ts'
import { worn } from './vlad-cloth.ts'
import { crown } from './vlad-hair.ts'
import { mantle, sable, skirts, trimmings } from './vlad-robe.ts'
import { complexion, makeLooks } from './vlad-skin.ts'
import { cup, sabre, scabbard, torch } from './vlad-things.ts'

export type Prop = 'cup' | 'sabre' | 'torch'
export type Hat = 'pearls' | 'porter' | 'bare'
/** A hand: where it is, how far it is closed and, by `turn`, the way its thumb
 * and its fingers point, both in the frame of the root. */
export type Palm = Reach & {
  fist: number
  turn: number
  tx: number
  ty: number
  tz: number
  fx: number
  fy: number
  fz: number
}
export const palm = (reach: Reach, fist = 0.2, thumb?: number[], fingers: number[] = [0, 0, -1]): Palm => ({
  ...reach,
  fist,
  turn: thumb ? 1 : 0,
  tx: thumb?.[0] ?? 0,
  ty: thumb?.[1] ?? 1,
  tz: thumb?.[2] ?? 0,
  fx: fingers[0],
  fy: fingers[1],
  fz: fingers[2],
})
const keys = [
  'x',
  'y',
  'z',
  'weight',
  'px',
  'py',
  'pz',
  'fist',
  'turn',
  'tx',
  'ty',
  'tz',
  'fx',
  'fy',
  'fz',
] as const
export function blend(out: Palm, to: Palm, k: number) {
  for (const key of keys) out[key] += (to[key] - out[key]) * k
  return out
}

/** The commuter's body made over for the two men, or for the Count alone, who
 * then carries none of the voivode's things. */
export function tailor(both: boolean) {
  const looks = makeLooks()
  const vlads: T.Object3D[] = [],
    court: T.Object3D[] = [],
    campaign: T.Object3D[] = [],
    counts: T.Object3D[] = []
  const props: Partial<Record<Prop, T.Mesh>> = {}
  let near: T.SkinnedMesh, far: T.SkinnedMesh | undefined
  let head: T.Object3D, chest: T.Object3D, root: T.Object3D
  let robe: Cape | undefined, hem: ReturnType<typeof skirts> | undefined
  let plain: T.Material | T.Material[], charred: T.Material | T.Material[], singed: T.Material | undefined
  let hair: ReturnType<typeof crown>,
    pearls: T.Mesh | undefined,
    sheath: T.Object3D | undefined,
    hilt: T.Object3D | undefined
  const fallen = new T.Matrix4()
  const holds: Hold[] = [
    { column: 0, row: 6, point: new T.Vector3(), weight: 0 },
    { column: capeColumns, row: 6, point: new T.Vector3(), weight: 0 },
    { column: capeColumns, row: 2, point: new T.Vector3(), weight: 0 },
  ]
  const suit = {
    looks,
    holds,
    now: [palm(hand(-0.075, 1.03, -0.21, -0.8, -0.3, 0.4)), palm(hand(0.06, 1.05, -0.225, 0.8, -0.3, 0.4))] as [
      Palm,
      Palm,
    ],
    /** Metres a second of draught on the cloth. */
    wind: 0,
    jaw: 0,
    lids: 0,
    lid: undefined as T.Mesh | undefined,
    held: undefined as T.Mesh | undefined,
    /** What he wears and holds as Vlad. */
    hat: 'pearls' as Hat,
    prop: undefined as Prop | undefined,
    /** Whether the Count will have the hotel's cap on. */
    capped: true,
    /** Length of the skirts below the belt. */
    long: 0.72,
    turn: both ? 0 : 1,
    kit: undefined as unknown as Kit,
    get head() {
      return head
    },
    props,
    settle: () => robe?.settle(),
    /** Cloth, hair and what is visible, after the pose. */
    finish(time: number) {
      const { turn, now } = suit
      const vlad = turn < 1,
        count = turn > 0
      for (const o of vlads) o.visible = vlad
      hair.shave(!vlad)
      const war = looks.uWar.value > 0.5
      for (const o of court) o.visible = vlad && !war
      for (const o of campaign) o.visible = vlad && war
      for (const o of counts) o.visible = count
      if (pearls) pearls.visible = vlad && suit.hat === 'pearls'
      if (vlad && suit.lid && suit.held) {
        // The porter's cap stays where it is, or takes the place of the pearls.
        const kept = suit.hat === 'porter'
        suit.lid.visible = kept ? turn < 0.66 || suit.capped : count && suit.capped
        suit.lid.material = kept ? plain : charred
        suit.lid.customDepthMaterial = kept ? undefined : singed
        suit.held.visible = false
      }
      for (const name of ['cup', 'sabre', 'torch'] as const) {
        const o = props[name]
        if (o) o.visible = vlad && suit.prop === name
      }
      if (hilt) hilt.visible = suit.prop !== 'sabre'
      root.updateWorldMatrix(true, true)
      looks.uHome.value.copy(root.matrixWorld).invert()
      looks.uHang.value.copy(head.matrixWorld).invert().multiply(chest.matrixWorld).multiply(fallen)
      const face = near.morphTargetInfluences!
      face[morphs.count] = looks.uPeak.value
      face[morphs.fistLeft] = now[0].fist
      face[morphs.fistRight] = now[1].fist
      face[morphs.jaw] = suit.jaw
      // Heavy lids: neither man was ever surprised by anything.
      looks.uLids.value = Math.max(suit.lids, 0.17 - 0.09 * suit.turn, blink(time))
      if (vlad) hem?.update(time, suit.long)
      robe!.update(time, holds, suit.wind)
    },
  }
  suit.kit = {
    body: 'commuter',
    height: 1.075,
    width: 0.965,
    dress({ root: frame, actor, near: body, far: distant, weave }) {
      root = frame
      near = body
      far = distant
      near.geometry = figure(near)
      near.updateMorphTargets()
      near.material = complexion(near, weave, looks)
      if (far) {
        far.geometry = near.geometry
        far.morphTargetInfluences = near.morphTargetInfluences
        far.morphTargetDictionary = near.morphTargetDictionary
        far.material = near.material
      }
      const joint = (name: string) => actor.getObjectByName(name)!
      head = joint('Head')
      chest = joint('Spine2')
      hair = crown(near, weave, looks)
      head.add(hair.mesh)
      const lid: T.Mesh = porterCap(weave)
      lid.position.set(0, 0.094, -0.002)
      lid.rotation.set(-0.06, 0, 0.05)
      lid.scale.setScalar(1.05)
      head.add(lid)
      const held = porterCap(weave)
      held.position.set(-0.02, 0.17, 0.06)
      held.rotation.set(1.4, 0, 0.3)
      held.visible = false
      joint('RightHand').add(held)
      plain = charred = lid.material
      if (both) {
        charred = worn(lid, looks, 'count').material
        singed = lid.customDepthMaterial
        lid.material = plain
        lid.customDepthMaterial = undefined
      }
      suit.lid = lid
      suit.held = held

      root.updateWorldMatrix(true, true)
      const at = (bone: T.Object3D) => new T.Matrix4().copy(bone.matrixWorld).invert().multiply(actor.matrixWorld)
      // Everything on the shoulders is cut against the standing figure.
      const yoke = collar(weave)
      yoke.applyMatrix4(at(chest))
      chest.add(yoke)
      if (both) yoke.traverse((o) => o instanceof T.Mesh && worn(o, looks, 'count'))
      counts.push(yoke)
      if (both) voivode(joint, at, weave)
      robe = cape(root, chest, [
        { from: joint('LeftArm'), to: joint('RightArm'), radius: 0.104, sink: 0.004 },
        ...['Left', 'Right'].flatMap((s) => [
          { from: joint(s + 'Arm'), to: joint(s + 'ForeArm'), radius: 0.096 },
          { from: joint(s + 'ForeArm'), to: joint(s + 'Hand'), radius: 0.074 },
          { from: joint(s + 'UpLeg'), to: joint(s + 'Leg'), radius: both ? 0.135 : 0.105 },
          { from: joint(s + 'Leg'), to: joint(s + 'Foot'), radius: both ? 0.125 : 0.085 },
        ]),
        ...[-0.07, 0.07].map((shift) => ({ from: chest, to: joint('Hips'), radius: 0.138, shift })),
      ])
      robe.measure(1.5, 0.018)
      robe.mesh.material = mantle(looks, weave)
      robe.mesh.customDepthMaterial = behind()
      // Hair is combed for a man who stands straight.
      const spine = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'].map(joint)
      const was = spine.map((b) => b.quaternion.clone())
      for (const b of spine) b.quaternion.identity()
      root.updateWorldMatrix(true, true)
      fallen.copy(chest.matrixWorld).invert().multiply(head.matrixWorld)
      spine.forEach((b, i) => b.quaternion.copy(was[i]))
      if (!both)
        for (const u of ['uDrain', 'uCloth', 'uHair', 'uLip', 'uPeak', 'uShade'] as const) looks[u].value = 1
    },
  }
  function voivode(joint: (name: string) => T.Object3D, at: (bone: T.Object3D) => T.Matrix4, weave: T.Texture) {
    const fur = sable(looks)
    fur.applyMatrix4(at(chest))
    chest.add(fur)
    vlads.push(fur)
    pearls = worn(pearlCap(weave), looks, 'vlad')
    pearls.rotation.x = -0.07
    head.add(pearls)
    for (const war of [false, true]) {
      const trim = trimmings(near, weave, looks, war)
      near.parent!.add(trim)
      ;(war ? campaign : court).push(trim)
    }
    const legs = ['Left', 'Right'].map((s) => ['UpLeg', 'Leg', 'Foot'].map((n) => joint(s + n)))
    hem = skirts(root, near, { hips: joint('Hips'), legs }, looks, weave)
    vlads.push(hem.mesh)
    const hips = joint('Hips')
    sheath = new T.Group()
    hilt = worn(sabre(weave), looks, 'vlad')
    sheath.add(worn(scabbard(weave), looks, 'vlad'), hilt)
    hilt.rotation.z = Math.PI
    hilt.position.y = 0.085
    // On the left hip, mouth forward, the point behind his heel.
    sheath.rotation.set(0.5, 0.12, 0.1, 'ZXY')
    sheath.position.set(0.192, 0.962, 0.05)
    sheath.updateMatrix()
    sheath.applyMatrix4(at(hips))
    hips.add(sheath)
    vlads.push(sheath)
    const right = joint('RightHand')
    const upright = new T.Matrix4().makeBasis(
      new T.Vector3(-1, 0, 0),
      new T.Vector3(0, 0, 1),
      new T.Vector3(0, 1, 0)
    )
    for (const [name, make, along] of [
      ['cup', cup('gold', weave), -0.056],
      ['sabre', sabre(weave), 0],
      ['torch', torch(weave), 0.02],
    ] as const) {
      const o = worn(make, looks, 'vlad')
      o.quaternion.setFromRotationMatrix(upright)
      o.position.set(-0.031, 0.089, along)
      o.visible = false
      right.add(o)
      props[name] = o
    }
  }
  return suit
}
export type Suit = ReturnType<typeof tailor>

/** Cloth has two sides and one skin. Its shadow starts a hand behind it, so
 * that the lining is not in the shade of its own back. */
function behind() {
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  depth.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n gl_Position=projectionMatrix*(mvPosition-vec4(0.,0.,.05,0.));'
    )
  }
  depth.customProgramCacheKey = () => 'cape behind'
  return depth
}

/** Every few seconds, and never quite evenly. */
function blink(time: number) {
  const beat = time * 0.27,
    n = Math.floor(beat)
  const h = Math.sin(n * 12.9898) * 43758.5453
  const at = 0.2 + 0.6 * (h - Math.floor(h))
  const t = (beat - n - at) / 0.27 / 0.17
  return t > 0 && t < 1 ? Math.sin(t * Math.PI) ** 0.6 : 0
}

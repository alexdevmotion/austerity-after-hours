import * as T from 'three'
import { makePerson } from '../people.ts'
import { Forms, type P } from '../forms.ts'
import { fabric } from '../wardrobe.ts'
import { arm, hand, sole } from './dracula-pose.ts'
import type { Choreography } from './kit.ts'

const { sin, cos, max, PI, sqrt } = Math
const { smoothstep: smooth, clamp } = T.MathUtils
const joints = (bone: (name: string) => T.Object3D) => {
  for (const n of ['Hips', 'Spine', 'Spine2', 'Neck', 'Head']) bone(n).quaternion.identity()
}

/** A basma: printed cotton over the hair, knotted under the chin. */
function headscarf(weave: T.Texture) {
  const f = new Forms()
  const cloth = 0x64161f
  const n = 22,
    m = 9
  const shape = (i: number, j: number): P => {
    const a = (i / n - 0.5) * 2 * 2.35,
      t = j / m
    // From the hairline over the crown to the nape.
    const z = 0.062 - 0.186 * t - 0.05 * (1 - cos(a)) * (1 - t) * 0.8
    const round = sqrt(max(0.02, 1 - (max(0, 0.02 - z) / 0.148) ** 2))
    const low = smooth(Math.abs(a), 1.5, 2.35)
    return [
      sin(a) * (0.101 - 0.026 * low) * round,
      0.056 + cos(a) * (0.112 + 0.022 * low) * round + 0.006 * sin(PI * t),
      z,
    ]
  }
  f.patch(cloth, n, m, shape, -2.7, (_, j) => (j === 0 ? 0.7 : 0.92 + 0.08 * sin(j)))
  for (const s of [-1, 1])
    f.panel(
      cloth,
      [
        [0, -0.098, 0.07],
        [s * 0.055, -0.15, 0.078],
        [s * 0.03, -0.17, 0.082],
      ],
      -2.7
    )
  f.ball(cloth, 0, -0.1, 0.07, 0.017, 0.014, 0.012, 8, -2.7)
  const mesh = new T.Mesh(f.geometry(), fabric(weave))
  mesh.castShadow = true
  mesh.material.side = T.DoubleSide
  return mesh
}

/** Hermina, behind the bar of the Golden Crown since the co-op took it. */
export function hostess() {
  const person = makePerson('citizen', 1961, undefined, {
    body: 'vera',
    height: 0.97,
    width: 1.05,
    dress({ actor, weave }) {
      actor.getObjectByName('Head')!.add(headscarf(weave))
    },
  })
  const glass = new T.Mesh(
    new T.CylinderGeometry(0.036, 0.029, 0.12, 12, 1, true),
    new T.MeshStandardMaterial({
      color: 0xa9b8b6,
      roughness: 0.08,
      transparent: true,
      opacity: 0.45,
      side: T.DoubleSide,
    })
  )
  const towel = new T.Mesh(
    new T.SphereGeometry(0.05, 10, 8).scale(1, 0.7, 0.8),
    new T.MeshStandardMaterial({ color: 0xa8a294, roughness: 1 })
  )
  person.root.add(glass, towel)
  const pose: Choreography = ({ actor, limbs, solver, bone, time }) => {
    joints(bone)
    actor.position.set(0, -0.01, 0)
    const sway = sin(time * 0.7)
    bone('Spine').rotateY(0.05 * sway)
    bone('Spine2').rotateX(0.06)
    // She stops polishing to make a point.
    const talk = smooth(sin(time * 0.52), 0.35, 0.7)
    const rub = time * 5.4
    bone('Head').rotateX(0.16 * (1 - talk) - 0.03 * sin(time * 3.1) * talk)
    bone('Head').rotateY(0.1 * sin(time * 0.41))
    bone('Head').rotateZ(0.06 * talk * sin(time * 1.3))
    for (const i of [0, 1] as const) sole(actor, limbs[i], solver, i, i ? 0.09 : -0.09, 0, 0, 0.15)
    const cup = hand(-0.07, 1.19 - 0.03 * talk, -0.27, -0.8, -0.4, 0.4)
    const cloth = hand(
      0.05 + 0.02 * cos(rub) * (1 - talk) + 0.15 * talk,
      1.24 + 0.02 * sin(rub) * (1 - talk) + 0.04 * talk + 0.03 * talk * sin(time * 4.2),
      -0.27 - 0.03 * talk,
      0.8,
      -0.4,
      0.4
    )
    arm(actor, limbs[0], solver, cup)
    arm(actor, limbs[1], solver, cloth)
    glass.position.set(cup.x + 0.045, cup.y + 0.045, cup.z - 0.075)
    glass.rotation.z = -0.5
    towel.position.set(cloth.x - 0.01, cloth.y + 0.01, cloth.z - 0.08)
  }
  return {
    ...person,
    animate(time: number) {
      person.animate(time, 0, false, false, 0, { choreography: pose, indoors: true })
    },
  }
}

/** The forester, who has seen nothing, every night, for thirty years. */
export function regular() {
  const person = makePerson('citizen', 1933, undefined, { body: 'anton', height: 1.0, width: 1.02 })
  const pose: Choreography = ({ actor, limbs, solver, bone, time }) => {
    joints(bone)
    actor.position.set(0, -0.43, 0.02)
    // A slow swig every quarter of a minute.
    const t = (time % 14) / 14
    const sip = smooth(t, 0.02, 0.1) * (1 - smooth(t, 0.2, 0.3))
    bone('Spine').rotateX(0.16 - 0.12 * sip)
    bone('Spine2').rotateX(0.16 - 0.1 * sip)
    bone('Neck').rotateX(-0.06 - 0.1 * sip)
    bone('Head').rotateX(0.06 - 0.2 * sip)
    bone('Head').rotateY(-0.22 * (1 - sip) * clamp(sin(time * 0.37) * 2, -1, 1))
    for (const i of [0, 1] as const) sole(actor, limbs[i], solver, i, i ? 0.13 : -0.13, 0, -0.38, 0.12)
    arm(actor, limbs[0], solver, hand(-0.14, 0.82, -0.37, -0.9, -0.1, 0.4))
    arm(actor, limbs[1], solver, hand(0.12 - 0.05 * sip, 0.82 + 0.35 * sip, -0.36 + 0.13 * sip, 0.9, -0.3, 0.3))
  }
  return {
    ...person,
    animate(time: number) {
      person.animate(time, 0, false, false, 0, { choreography: pose, indoors: true })
    },
  }
}

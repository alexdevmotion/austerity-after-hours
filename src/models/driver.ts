import * as T from 'three'
import { Coach, tube, tau } from './vehicles/fabrication.ts'
import type { P } from './forms.ts'
import type { Wardrobe } from './unirea.ts'
import { bronze, forearm, nail, palm } from './summer/wrists.ts'
import { sleeve as walkingSleeve } from './first-person/clothing.ts'

const russet = 0x49372f,
  dark = 0x2a2524,
  seam = 0x776551,
  liner = 0x1d1c1c,
  trim = 0x706752
function leather() {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.71,
    metalness: 0.065,
  })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 cloth;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n cloth=position;')
    shader.fragmentShader =
      'varying vec3 cloth;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
      vec3 grain=floor(cloth*1550.);
      float fibre=fract(sin(dot(mod(grain,193.),vec3(.36,1.77,.311)))*1196.14);
      float crease=sin(cloth.z*422.+5.*sin(253.*cloth.x));
      diffuseColor.rgb*=.78+.39*fibre+.065*crease;
      roughnessFactor+=.39*(fibre-.5);`
      )
  }
  return m
}

// The palm cups the outward edge of a 32 mm rim. X opens away from
// the spindle, Y follows the rim and Z points back towards the driver's chest.
function grip(bare = false) {
  const f = new Coach()
  if (bare) {
    // Let the knuckles taper into the wrist at z = .076. A straight
    // glove cuff would leave a raised edge across the back of the hand.
    f.loft(
      bronze,
      0,
      [
        [-0.011, 0.011, 0.036, 0, 0.81, 0.032],
        [0.004, 0.014, 0.042, 0.002, 0.96, 0.034],
        [0.016, 0.016, 0.045, 0.002, 1, 0.032],
        [0.024, 0.024, 0.046, 0.002, 1, 0.027],
        [0.036, 0.031, 0.045, 0.001, 1, 0.021],
        [0.049, 0.034, 0.042, -0.002, 1.02, 0.019],
        [0.066, 0.033, 0.036, -0.006, 0.983, 0.021],
        [0.077, 0.031, 0.033, -0.009, 0.99, 0.022],
        [0.088, 0.029, 0.03, -0.014, 0.952, 0.024],
        [0.097, 0.02, 0.023, -0.019, 0.929, 0.026],
      ],
      24,
      0.899,
      0.1,
      true
    )
  } else
    f.loft(
      russet,
      0,
      [
        [-0.024, 0.018, 0.041, 0.076, 0.57, 0.018],
        [-0.016, 0.031, 0.042, 0.063, 0.76, 0.019],
        [-0.004, 0.034, 0.045, 0.052, 0.94, 0.02],
        [0.019, 0.034, 0.044, 0.047, 1, 0.022],
        [0.031, 0.029, 0.041, 0.042, 0.94, 0.024],
        [0.043, 0.021, 0.036, 0.031, 0.79, 0.028],
        [0.053, 0.013, 0.024, 0.021, 0.77, 0.033],
        [0.056, 0.009, 0.017, 0.007, 0.65, 0.034],
      ],
      22,
      0.88,
      0.08,
      true
    )
  // Four fingers curl around the far side, each with a raised reinforcement,
  // two flex creases and a rounded, tucked fingertip.
  for (let i = 0; i < 4; i++) {
    const y = 0.0325 - i * 0.0214,
      r = [0.0113, 0.0117, 0.0107, 0.00935][i]
    const path = new T.CatmullRomCurve3([
      new T.Vector3(0.034, y - 0.006, 0.039),
      new T.Vector3(0.039, y - 0.002, 0.014),
      new T.Vector3(0.031, y, -0.012),
      new T.Vector3(0.013, y + 0.002, -0.024),
      new T.Vector3(-0.011 + i * 0.001, y + 0.004, -0.024),
      new T.Vector3(-0.021 + i * 0.0015, y + 0.005, -0.012 + i * 0.001),
    ])
    tube(
      f,
      bare ? bronze : i === 0 ? 0x554037 : russet,
      path.getPoints(15).map((p) => p.toArray()),
      r,
      0.01,
      12
    )
    f.ball(bare ? palm : 0x513f36, 0.0367, y, 0.016, r * 0.96, r * 1.04, r * 1.37, 12)
    f.ball(bare ? palm : dark, -0.021 + i * 0.0015, y + 0.005, -0.012 + i * 0.001, r * 0.91, r, r, 9)
    if (bare) continue
    tube(
      f,
      dark,
      [
        [0.048, y - r * 0.64, 0.013],
        [0.0485, y, 0.011],
        [0.048, y + r * 0.73, 0.012],
      ],
      0.001,
      0,
      5
    )
    tube(
      f,
      trim,
      [
        [0.043, y - 0.01, 0.023],
        [0.049, y - 0.009, 0.003],
        [0.044, y - 0.008, -0.012],
      ],
      0.0006,
      0
    )
  }
  f.ball(bare ? palm : 0x422f28, 0.001, 0.017, 0.039, 0.025, 0.025, 0.027, 16)
  const thumb = new T.CatmullRomCurve3([
    new T.Vector3(0.015, 0.002, 0.059),
    new T.Vector3(-0.006, 0.019, 0.042),
    new T.Vector3(-0.021, 0.031, 0.025),
    new T.Vector3(-0.026, 0.041, 0.007),
    new T.Vector3(-0.022, 0.052, -0.007),
  ])
  tube(
    f,
    bare ? palm : 0x513c31,
    thumb.getPoints(16).map((p) => p.toArray()),
    0.014,
    0.05,
    12
  )
  f.ball(bare ? bronze : 0x49352c, -0.022, 0.052, -0.007, 0.012, 0.014, 0.013, 12)
  if (bare) {
    f.ball(nail, -0.034, 0.047, -0.002, 0.0028, 0.0068, 0.0086, 12, 0.091)
    return f.finalize()
  }
  tube(
    f,
    dark,
    [
      [-0.027, 0.023, 0.032],
      [-0.034, 0.033, 0.021],
      [-0.039, 0.042, 0.006],
      [-0.034, 0.051, -0.006],
    ],
    0.0011
  )
  tube(
    f,
    seam,
    [
      [-0.01, 0.028, 0.052],
      [-0.02, 0.04, 0.031],
      [-0.026, 0.052, 0.011],
    ],
    0.0007
  )
  const border: P[] = [
    [0.047, -0.026, 0.021],
    [0.055, -0.015, 0.043],
    [0.052, 0.011, 0.059],
    [0.042, 0.029, 0.047],
    [0.039, 0.036, 0.032],
  ]
  tube(f, dark, border, 0.0018, 0)
  for (let i = 0; i < 4; i++) {
    const y = -0.019 + i * 0.012
    tube(
      f,
      liner,
      [
        [0.047, y, 0.031],
        [0.054, y + 0.008, 0.048],
        [0.046, y + 0.005, 0.068],
      ],
      0.0011,
      0
    )
  }
  f.ball(russet, 0.022, -0.007, 0.072, 0.036, 0.037, 0.028, 16)
  return f.finalize()
}

function sleeve() {
  const f = new Coach()
  f.loft(
    0x1c2831,
    0,
    [
      [0, 0.03, 0.027, 0, 0.62],
      [0.015, 0.035, 0.032],
      [0.038, 0.035, 0.034, 0, 0.8],
      [0.042, 0.042, 0.041],
      [0.056, 0.045, 0.044],
      [0.069, 0.048, 0.045, 0, 0.78],
      [0.075, 0.052, 0.046],
      [0.097, 0.05, 0.047, 0, 0.86],
      [0.127, 0.059, 0.053],
      [0.15, 0.057, 0.051, 0, 0.68],
      [0.18, 0.061, 0.055],
      [0.21, 0.06, 0.056],
      [0.25, 0.062, 0.059],
      [0.32, 0.065, 0.061, 0, 0.67],
      [0.4, 0.064, 0.061, 0, 0.73],
    ],
    26,
    0.9
  )
  f.loft(
    dark,
    0,
    [
      [0.001, 0.032, 0.029],
      [0.004, 0.038, 0.035],
      [0.034, 0.04, 0.037],
      [0.039, 0.036, 0.034],
    ],
    20,
    0.96
  )
  for (const y of [0.006, 0.03]) {
    const line = Array.from(
      { length: 29 },
      (_, i): P => [0.039 * Math.cos((i * tau) / 28), y, 0.036 * Math.sin((i * tau) / 28)]
    )
    tube(f, seam, line, 0.00091, 0)
  }
  f.box(0x43332a, 0, 0.019, 0.036, 0.031, 0.018, 0.005)
  f.rod(trim, [0.003, 0.019, 0.037], [0.003, 0.019, 0.042], 0.005, 11)
  return f.finalize()
}
const up = new T.Vector3(0, 1, 0)
export function driverHands() {
  const hands = grip(),
    arms = sleeve(),
    mat = leather()
  const root = new T.Group()
  root.name = 'Driver / first person'
  const parts = [-1, 1].map((side) => {
    const hand = new T.Mesh(hands, mat),
      arm = new T.Mesh(arms, mat)
    hand.scale.x = side
    root.add(hand, arm)
    return { hand, arm, side }
  })
  const tilt = new T.Quaternion(),
    twist = new T.Quaternion(),
    vec = new T.Vector3(),
    elbow = new T.Vector3()
  const sideAxis = new T.Vector3(1, 0, 0),
    spinAxis = new T.Vector3(0, 0, 1)
  let summer: { hand: T.BufferGeometry; left: T.BufferGeometry; right: T.BufferGeometry } | undefined
  let anorak: T.BufferGeometry | undefined
  return {
    root,
    update(helm: T.Mesh, wardrobe?: Wardrobe) {
      if (root.parent !== helm.parent) helm.parent!.add(root)
      root.visible = true
      const bare = wardrobe === 'vacanta'
      // The driving arm starts at the end of the glove cuff. The walking
      // version overlaps the glove by 21 mm and extends past the elbow.
      if (wardrobe === 'munte')
        anorak ??= walkingSleeve('munte').rotateX(Math.PI).translate(0, -0.021, 0).scale(0.82, 0.742, 0.82)
      if (bare)
        summer ??= {
          hand: grip(true),
          left: forearm(true).rotateX(Math.PI),
          right: forearm(false).rotateX(Math.PI),
        }
      // At full lock let the wheel slide between the gloves to keep the arms
      // uncrossed. The driver's hand size stays constant across wheel diameters.
      const steer = 0.92 * Math.tanh(helm.rotation.z / 0.92)
      tilt.setFromAxisAngle(sideAxis, helm.rotation.x)
      const radius = 0.163 * helm.scale.x
      for (const { hand, arm, side } of parts) {
        hand.geometry = bare ? summer!.hand : hands
        arm.geometry = bare ? (side < 0 ? summer!.left : summer!.right) : wardrobe === 'munte' ? anorak! : arms
        const theta = 0.407 * side + steer
        hand.position
          .set(side * radius * Math.cos(theta), side * radius * Math.sin(theta), 0)
          .applyQuaternion(tilt)
          .add(helm.position)
        hand.quaternion.copy(tilt).multiply(twist.setFromAxisAngle(spinAxis, theta))
        vec.set(side * 0.022, -0.009, 0.076).applyQuaternion(hand.quaternion)
        arm.position.copy(hand.position).add(vec)
        elbow.set(side * 0.225, -0.267, 0.445).add(helm.position)
        vec.subVectors(elbow, arm.position)
        arm.scale.y = vec.length() / 0.4
        arm.quaternion.setFromUnitVectors(up, vec.normalize())
      }
    },
  }
}

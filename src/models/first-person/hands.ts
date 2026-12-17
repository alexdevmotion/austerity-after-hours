import * as T from 'three'
import { Forms, type P, type Band } from '../forms.ts'
import { bronze, nail, palm } from '../summer/wrists.ts'

const hide = 0x493733,
  edge = 0x241d21,
  wax = 0x76513b,
  thread = 0xcca178
const blue = 0x145aca,
  navy = 0x122955,
  tape = 0xf5dfb9

/** Longitudinal section of a leather finger. The bend is applied after
 * stitching so the gussets, ridges and seams all follow the same joints. */
function finger(f: Forms, id: number, r: number, grip: boolean, bare: boolean) {
  f.joint = id + 1
  const w = r * (id === 4 ? 1.12 : 1)
  const c = id === 4 ? 0x543d35 : hide
  const shape: Band[] = [
    [0, r * 0.91, w * 0.88, 0, 0.62],
    [0.007, r, w, 0, 0.78],
    [0.016, r * 1.04, w * 1.12, 0, 1.12],
    [0.024, r * 0.98, w * 1.03],
    [0.033, r * 0.89, w * 0.91, 0, 0.86],
    [0.036, r * 0.97, w],
    [0.041, r, w * 1.02],
    [0.046, r * 0.94, w * 0.94],
    [0.057, r * 0.85, w * 0.88, 0, 0.84],
    [0.059, r * 0.92, w * 0.93],
    [0.067, r * 0.89, w * 0.95],
    [0.073, r * 0.85, w * 0.91],
    [0.079, 0.66 * r, 0.66 * w],
    [0.082, 0.39 * r, 0.46 * w],
    [0.083, 0.16 * r, 0.17 * w],
  ]
  f.loft(bare ? bronze : c, 0, shape, 14, 0.86, bare ? -0.24 : 0.163)
  if (bare) {
    // The nail follows the same distal joint as the fingertip when it
    // curls over a handle or relaxes on the open supporting hand.
    f.ball(nail, 0, 0.071, w * 0.838, r * 0.566, 0.008, w * 0.153, 12, 0.14)
    return
  }
  for (const s of [-1, 1]) {
    const along = (j: number, t: number): P => {
      const [y, a, b] = shape[j]
      const z = Math.sign(t) * Math.pow(Math.sin(Math.abs(t)), 0.86)
      return [s * (a + 0.00057) * Math.pow(Math.cos(t), 0.86), y, (b + 0.00057) * z]
    }
    for (let i = 3; i < shape.length - 1; i++) {
      f.panel(edge, [along(i - 1, 0.43), along(i - 1, 0.56), along(i, 0.56), along(i, 0.43)], 0.125)
      if (i % 2 === 0)
        f.panel(wax, [along(i - 1, 0.63), along(i - 1, 0.71), along(i, 0.71), along(i, 0.63)], 0.067)
    }
    if (grip && id === 4) {
      // The thumb pad turns towards the eye on this grip. Continue the
      // folded welt along the exposed side of the leather.
      for (let i = 3; i < shape.length - 1; i++) {
        f.panel(edge, [along(i - 1, -0.83), along(i - 1, -0.72), along(i, -0.72), along(i, -0.83)], 0.12)
        if (i % 2) f.panel(wax, [along(i - 1, -0.94), along(i - 1, -0.87), along(i, -0.87), along(i, -0.94)], 0.13)
      }
    }
  }
}

export type Grip = boolean | 'signal' | 'capsule'
function bending(id: number, opened: boolean, grip: Grip) {
  const x = [-0.0364, -0.0121, 0.0129, 0.0362][id]
  const y = [0.071, 0.076, 0.073, 0.06][id]
  const length = [1, 1.07, 1, 0.858][id]
  const fan = (id - 1.27) * 0.017
  // The flattened grip lies on a slight diagonal across the palm.
  const h = 0.082 - x * 0.174
  const points: P[] =
    // The thumb and forefinger pinch the rim, leaving the red body
    // visible below the palm. Release into the regular open-hand morph.
    grip === 'capsule' && !opened && id === 4
      ? [
          [-0.027, 0.007, -0.004],
          [-0.04, 0.034, -0.021],
          [-0.044, 0.062, -0.04],
          [-0.042, 0.089, -0.052],
          [-0.039, 0.105, -0.061],
          [-0.031, 0.119, -0.055],
        ]
      : grip === 'capsule' && !opened && id === 0
        ? [
            [x, y, 0.006],
            [x - 0.005, 0.104, 0.012],
            [x - 0.004, 0.127, 0.011],
            [x, 0.144, 0.004],
            [x + 0.006, 0.143, -0.032],
          ]
        : id === 4
          ? opened
            ? [
                [-0.029, 0.009, -0.005],
                [-0.046, 0.029, -0.011],
                [-0.062, 0.043, -0.021],
                [-0.08, 0.063, -0.029],
                [-0.09, 0.088, -0.03],
              ]
            : grip
              ? [
                  [-0.026, 0.008, -0.007],
                  [-0.042, 0.027, -0.022],
                  [-0.049, 0.043, -0.035],
                  [-0.043, 0.061, -0.049],
                  [-0.026, 0.071, -0.062],
                  [-0.009, 0.081, -0.061],
                ]
              : [
                  [-0.028, 0.01, -0.003],
                  [-0.044, 0.027, -0.015],
                  [-0.053, 0.046, -0.032],
                  [-0.047, 0.063, -0.047],
                  [-0.032, 0.073, -0.059],
                  [-0.012, 0.079, -0.067],
                ]
          : grip === 'signal' && id === 0
            ? [
                [x, y, 0.006],
                [x, 0.102, 0.005],
                [x, 0.119, -0.003],
                [x, 0.131, -0.016],
                [x, 0.131, -0.035],
                [x, 0.119, -0.05],
              ]
            : grip && !opened
              ? [
                  [x, y, 0.006],
                  [x, h + 0.017, 0.004],
                  [x, h + 0.027, -0.011],
                  [x, h + 0.027, -0.027],
                  [x, h + 0.019, -0.042],
                  [x, h - 0.007, -0.048],
                  [x, h - 0.023, -0.031],
                ]
              : opened
                ? [
                    [x, y, 0.006],
                    [x + fan * 0.13, y + length * 0.028, 0.008],
                    [x + fan * 0.55, y + length * 0.064, -0.002],
                    [x + fan, y + length * 0.092, -0.025 - 0.007 * id],
                  ]
                : [
                    [x, y, 0.006],
                    [x, y + length * 0.025, 0.006],
                    [x, y + length * 0.036, -0.007],
                    [x, y + length * 0.038, -0.023],
                    [x, y + length * 0.031, -0.041],
                    [x, y + length * 0.009, -0.049],
                    [x, y - length * 0.008, -0.041],
                  ]
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const scale = 1 / 0.083
  const frames = new Map<number, T.Matrix4>()
  return (v: T.Vector3) => {
    const y = v.y
    let frame = frames.get(y)
    if (!frame) {
      const t = T.MathUtils.clamp(y * scale, 0, 1)
      const dir = curve.getTangentAt(t)
      const across = new T.Vector3(1, 0, 0).addScaledVector(dir, -dir.x).normalize()
      const dorsal = new T.Vector3().crossVectors(across, dir)
      frame = new T.Matrix4().makeBasis(across, dir, dorsal).setPosition(curve.getPointAt(t))
      frames.set(y, frame)
    }
    v.y = 0
    return v.applyMatrix4(frame)
  }
}

/** Right hand in metres. +Y follows the fingers, +Z is the back of the hand.
 * Left and right share the same rest mesh and finger morph target. */
export function courierHand(grip: Grip = false, bare = false) {
  const f = new Forms()
  f.joint = 6
  f.loft(
    bare ? bronze : hide,
    0,
    [
      bare ? [-0.03, 0.02, 0.018, 0, 0.91] : [-0.042, 0.035, 0.029, 0, 0.66],
      bare ? [-0.016, 0.031, 0.026] : [-0.018, 0.038, 0.03],
      [0, 0.038, 0.028, 0, 0.87],
      [0.016, 0.044, 0.031],
      [0.039, 0.052, 0.031, -0.002],
      [0.058, 0.053, 0.028, -0.001],
      [0.071, 0.052, 0.024, 0.001],
      [0.079, 0.051, 0.023, 0.002, 0.93, -0.001],
      [0.088, 0.049, 0.021, 0.004, 0.91, -0.002],
      [0.094, 0.046, 0.017, 0.005, 0.85, -0.002],
      [0.099, 0.041, 0.013, 0.006, 0.78, -0.003],
    ],
    36,
    0.8,
    bare ? -0.24 : 0.176
  )
  f.joint = 0
  if (bare) f.ball(bronze, 0, -0.006, 0, 0.036, 0.035, 0.03, 18, -0.21)
  // Thumb saddle, heel pad and three hand-stitched darts.
  f.loft(
    bare ? palm : 0x503931,
    -0.022,
    [
      [0.001, 0.009, 0.008, -0.019],
      [0.009, 0.019, 0.011, -0.022],
      [0.019, 0.026, 0.017, -0.022],
      [0.034, 0.026, 0.016, -0.023],
      [0.045, 0.024, 0.014, -0.023, 1, -0.002],
      [0.056, 0.021, 0.011, -0.021, 0.94, -0.007],
      [0.069, 0.013, 0.007, -0.016, 0.83, -0.011],
    ],
    18,
    0.91,
    bare ? -0.24 : 0.154
  )
  f.loft(
    bare ? palm : 0x422f2a,
    0.028,
    [
      [0.003, 0.008, 0.006, -0.021],
      [0.013, 0.018, 0.012, -0.022],
      [0.028, 0.021, 0.015, -0.021],
      [0.043, 0.021, 0.013, -0.021],
      [0.052, 0.019, 0.012, -0.019],
      [0.06, 0.01, 0.006, -0.019],
    ],
    18,
    0.92,
    bare ? -0.24 : 0.16
  )
  const crease: P[] = [
    [-0.01, 0.009, -0.032],
    [-0.006, 0.021, -0.036],
    [-0.009, 0.034, -0.037],
    [-0.018, 0.046, -0.036],
    [-0.029, 0.056, -0.032],
    [-0.04, 0.061, -0.028],
  ]
  if (bare) {
    f.path(0x99583e, crease, 0.00061)
  } else {
    f.path(0x2a211e, crease, 0.00121)
    f.path(
      0x9d6943,
      crease.map(([x, y, z]) => [x - 0.003, y, z - 0.0005]),
      0.00068
    )
    for (const y of [0.062, 0.066, 0.07]) {
      f.path(
        0x382924,
        [
          [-0.033, y, -0.021],
          [-0.019, y + 0.002, -0.023],
          [0.001, y, -0.025],
          [0.026, y - 0.005, -0.024],
          [0.044, y - 0.012, -0.018],
        ],
        0.00107
      )
    }
    for (const i of [-1, 0, 1]) {
      const at = (u: number): P => [
        i * (0.008 + 0.017 * u) - 0.003 * u,
        0.004 + (0.058 - 0.004 * i * i - 0.002 * i) * u,
        0.0292 + 0.0017 * Math.sin(Math.PI * u) - 0.0026 * u - 0.0017 * i * i,
      ]
      const path = Array.from({ length: 8 }, (_, j) => at(j / 7))
      f.path(edge, path, 0.00208, 0.1)
      f.path(
        wax,
        path.map(([x, y, z]) => [x, y, z + 0.0015]),
        0.00132,
        0.29
      )
      for (let j = 0; j < 7; j++) {
        const a = at((j + 0.17) / 7),
          b = at((j + 0.67) / 7)
        a[2] += 0.0027
        b[2] += 0.0027
        f.rod(thread, a, b, 0.00045, 5)
      }
    }
    const across = (u: number): P => {
      const d = Math.sin(u * Math.PI * 0.5)
      return [
        0.049 * d,
        0.066 - 0.009 * d * d - 0.004 * d,
        0.001 + 0.025 * Math.pow(1 - Math.pow(Math.abs(d) * 0.93, 2.5), 0.4),
      ]
    }
    const ridge = Array.from({ length: 15 }, (_, j) => across(j / 7 - 1))
    f.path(0x34221f, ridge, 0.00126, 0.164)
    f.path(
      0x5e4435,
      ridge.map(([x, y, z]) => [x, y - 0.002, z + 0.0008]),
      0.00141,
      0.18
    )
    f.loft(
      edge,
      0,
      [
        [-0.024, 0.04, 0.031],
        [-0.021, 0.042, 0.034],
        [-0.006, 0.042, 0.034],
        [0, 0.039, 0.03],
      ],
      18,
      0.84,
      0.14
    )
    f.loft(
      wax,
      0,
      [
        [-0.019, 0.0425, 0.0344],
        [-0.016, 0.0425, 0.0344],
      ],
      18,
      0.84,
      0.13
    )
    f.ball(0xa48258, 0.021, -0.011, 0.032, 0.006, 0.006, 0.0025, 10, 0.68)
  }
  ;[0.0139, 0.0142, 0.0131, 0.0118, 0.0174].forEach((radius, i) => finger(f, i, radius, !!grip, bare))
  const g = f.geometry(true)
  const bind = g.getAttribute('position')
  const ids = g.getAttribute('skinIndex')
  const v = new T.Vector3()
  function pose(open: boolean) {
    const paths = Array.from({ length: 5 }, (_, i) => bending(i, open, grip))
    const p = bind.clone()
    for (let i = 0; i < p.count; i++) {
      const index = ids.getX(i) - 1
      if (index < 0) continue
      v.fromBufferAttribute(bind, i)
      if (index === 5) {
        const line = Math.cos(((v.x + 0.0121) * Math.PI * 2) / 0.0248)
        const edge = v.x > 0 ? 0.014 : 0.006
        const rise = T.MathUtils.smoothstep(v.y, 0.067, 0.098)
        v.y += rise * (0.0028 * line - edge * Math.pow(v.x / 0.049, 2))
        v.z += rise * (line * 0.0019 + 0.001)
      } else paths[index](v)
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.setAttribute('position', p)
    g.computeVertexNormals()
    return { p, n: g.getAttribute('normal').clone() }
  }
  // The tool glove never opens. It needs no second copy of the position
  // and normal arrays or an extra morph texture on the GPU.
  const extended = grip && grip !== 'capsule' ? undefined : pose(true)
  pose(false)
  if (extended) {
    g.morphAttributes.position = [extended.p]
    g.morphAttributes.normal = [extended.n]
  }
  g.deleteAttribute('skinWeight')
  g.deleteAttribute('skinIndex')
  return g
}

/** Padded blue corner mitts keep the same cuff and chevron as the full
 * ring model. The white tape sits on the forearm, clear of the wrist bend. */
export function boxingHand() {
  const f = new Forms()
  f.loft(
    blue,
    0,
    [
      [-0.038, 0.052, 0.044, 0, 0.62],
      [-0.012, 0.056, 0.049, 0, 0.87],
      [0.012, 0.063, 0.057, 0.003],
      [0.036, 0.075, 0.068, 0.001],
      [0.075, 0.082, 0.071, -0.001, 1.08, -0.003],
      [0.107, 0.081, 0.067, -0.002, 1.13, -0.004],
      [0.133, 0.075, 0.057, -0.003, 1.07, -0.005],
      [0.152, 0.058, 0.042, -0.004, 0.96, -0.006],
      [0.163, 0.031, 0.023, -0.003, 0.92, -0.007],
      [0.166, 0.012, 0.01, -0.003, 0.78, -0.007],
    ],
    24,
    0.76,
    0.248
  )
  f.ball(navy, -0.057, 0.058, -0.04, 0.037, 0.059, 0.034, 20, 0.14)
  f.ball(blue, -0.061, 0.057, -0.039, 0.038, 0.062, 0.037, 20, 0.228)
  for (const side of [-1, 1]) {
    const welt: P[] = [
      [0.06 * side, -0.005, 0.003],
      [0.075 * side, 0.034, 0.01],
      [0.081 * side - 0.003, 0.075, 0.015],
      [0.08 * side - 0.004, 0.107, 0.015],
      [0.073 * side - 0.005, 0.134, 0.009],
      [0.057 * side - 0.006, 0.152, -0.003],
      [0.03 * side - 0.007, 0.163, -0.004],
      [-0.007, 0.166, -0.004],
    ]
    f.path(navy, welt, 0.0025, 0.23)
    f.path(
      tape,
      welt.map(([x, y, z]) => [x + 0.0012 * side, y, z + 0.002]),
      0.0011
    )
    f.path(
      tape,
      [
        [-0.004, 0.103, 0.065],
        [0.016 * side - 0.004, 0.085, 0.068],
        [0.036 * side - 0.004, 0.067, 0.065],
      ],
      0.0033
    )
    f.path(
      tape,
      [
        [-0.004, 0.084, 0.069],
        [0.011 * side - 0.004, 0.072, 0.07],
        [0.022 * side - 0.004, 0.061, 0.067],
      ],
      0.0022
    )
  }
  f.ball(navy, 0, 0.045, -0.065, 0.047, 0.012, 0.004, 12, 0.06)
  return f.geometry()
}

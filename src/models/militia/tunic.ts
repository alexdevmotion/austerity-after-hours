import * as T from 'three'
import { Forms, type P, type Band } from '../forms.ts'

const shadow = 0x293d53,
  silver = 0xd6d5cd,
  ivory = 0xe6e1d1,
  scarlet = 0x9a2539,
  blue = 0x345984
// Cross sections of the inspector's shirt in bind space. On the front,
// the pockets, leather strap and lapel use the same superellipse as the coat.
const cut: Band[] = [
  [0.065, 0.219, 0.156, -0.099, 0.69],
  [0.185, 0.19, 0.147, -0.093, 0.87],
  [0.246, 0.182, 0.145, -0.092, 0.94],
  [0.331, 0.181, 0.144, -0.094],
  [0.48, 0.203, 0.157, -0.095],
  [0.546, 0.209, 0.15, -0.103],
  [0.609, 0.212, 0.126, -0.115],
  [0.666, 0.204, 0.105, -0.121],
  [0.706, 0.147, 0.086, -0.119],
  [0.734, 0.081, 0.068, -0.112],
]

const front = (x: number, y: number, d = 0, dir = 1): P => {
  const i = cut.findIndex((b) => b[0] >= y)
  const hi = cut[i < 0 ? cut.length - 1 : i],
    lo = cut[Math.max(0, i < 0 ? cut.length - 2 : i - 1)]
  const t = (y - lo[0]) / Math.max(0.001, hi[0] - lo[0])
  const mix = (a: number, b: number) => a + (b - a) * t
  const w = mix(lo[1], hi[1]),
    r = mix(lo[2], hi[2]),
    z = mix(lo[3]!, hi[3]!)
  return [x, y, z + dir * (r * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / w, 2.5)), 0.4) + d)]
}

export function serviceDress(f: Forms, bones: T.Bone[], duty: number, winter: boolean, far: boolean, c: number) {
  const patrol = duty === 2,
    gear = patrol ? ivory : 0x69717a
  const joint = (name: string) => bones.findIndex((b) => b.name === name)
  const cloth = 0
  const shell = new T.Color(c).multiplyScalar(winter ? 0.704 : 0.827).getHex()
  f.joint = joint('Spine2')
  const cutline = cut.map(([h, w, r, z, t]): Band => [h, w, r, z, winter ? (t ?? 1) * 0.84 : t])
  if (winter) cutline[0] = [-0.013, 0.231, 0.17, -0.108, 0.73]
  f.loft(shell, 0, cutline, far ? 10 : 20, 0.8, cloth)
  const flap = (col: number, d: number, pts: [number, number][], shine = 0) => {
    f.panel(
      col,
      pts.map(([x, y]) => front(x, y, d)),
      shine
    )
  }
  const button = (x: number, y: number, r: number, d = 0.007) => {
    const [, , z] = front(x, y, d)
    f.rod(silver, [x, y, z - 0.009], [x, y, z], r, far ? 4 : 8, 0.48)
  }
  // Folded shirt and tie. The projecting lapels cross below the neck.
  f.loft(
    winter ? 0x414f60 : 0xc2cbd0,
    0,
    [
      [0.68, 0.112, 0.098, -0.111],
      [0.702, 0.105, 0.1, -0.109],
      [0.73, 0.085, 0.079, -0.108],
      [0.743, 0.084, 0.077, -0.108],
    ],
    far ? 9 : 16,
    0.91
  )
  flap(0xebeae5, 0.014, [
    [-0.072, 0.705],
    [0.072, 0.705],
    [0.042, 0.585],
    [0, 0.491],
    [-0.042, 0.585],
  ])
  flap(0x233141, 0.021, [
    [-0.015, 0.648],
    [0.015, 0.648],
    [0.023, 0.552],
    [0, 0.499],
    [-0.023, 0.552],
  ])
  f.loft(
    0x29394d,
    0,
    [
      [0.632, 0.012, 0.014, 0.015],
      [0.654, 0.021, 0.022, 0.015],
      [0.668, 0.017, 0.021, 0.013],
    ],
    far ? 5 : 9,
    0.71
  )
  for (const s of [-1, 1]) {
    const mirror = (points: [number, number][]) => points.map(([x, y]): [number, number] => [x * s, y])
    flap(
      0x9ca5ae,
      0.029,
      mirror([
        [0.007, 0.67],
        [0.054, 0.703],
        [0.06, 0.661],
        [0.03, 0.608],
      ])
    )
    flap(
      ivory,
      0.036,
      mirror([
        [0.007, 0.675],
        [0.054, 0.708],
        [0.059, 0.658],
        [0.031, 0.616],
      ])
    )
    flap(
      shadow,
      0.013,
      mirror([
        [0.096, 0.69],
        [0.128, 0.596],
        [0.088, 0.556],
        [0.002, 0.436],
        [0.032, 0.53],
      ])
    )
    flap(
      winter ? 0x4c5c6e : c,
      0.022,
      mirror([
        [0.077, 0.694],
        [0.121, 0.601],
        [0.081, 0.562],
        [0.002, 0.444],
        [0.041, 0.549],
      ]),
      cloth
    )
    const lapel = mirror([
      [0.058, 0.717],
      [0.106, 0.704],
      [0.139, 0.634],
      [0.097, 0.606],
      [0.049, 0.577],
      [0.062, 0.653],
    ])
    flap(winter ? 0x354151 : 0x647e97, 0.034, lapel, winter ? -3 : 0)
    flap(
      blue,
      0.04,
      mirror([
        [0.08, 0.693],
        [0.1, 0.691],
        [0.119, 0.642],
        [0.092, 0.623],
        [0.075, 0.636],
      ])
    )
    flap(
      scarlet,
      0.043,
      mirror([
        [0.082, 0.689],
        [0.098, 0.687],
        [0.115, 0.643],
        [0.093, 0.629],
        [0.079, 0.637],
      ])
    )
    if (!far) {
      button(s * 0.096, 0.653, 0.0046, 0.046)
      // Angled wool pocket flaps, plus a raised lip above the button.
      if (!winter) {
        const ax = s * 0.106
        flap(
          shadow,
          0.008,
          mirror([
            [0.055, 0.5],
            [0.153, 0.5],
            [0.149, 0.407],
            [0.104, 0.391],
            [0.06, 0.407],
          ])
        )
        flap(
          c,
          0.012,
          mirror([
            [0.057, 0.5],
            [0.15, 0.5],
            [0.147, 0.41],
            [0.105, 0.396],
            [0.061, 0.41],
          ])
        )
        flap(
          0x546a80,
          0.022,
          mirror([
            [0.049, 0.51],
            [0.153, 0.51],
            [0.151, 0.484],
            [0.105, 0.464],
            [0.054, 0.483],
          ])
        )
        button(ax, 0.48, 0.007, 0.026)
      }
      flap(
        shadow,
        0.011,
        mirror([
          [0.091, 0.337],
          [0.154, 0.375],
          [0.155, 0.363],
          [0.095, 0.323],
        ])
      )
    }
    f.joint = joint(s > 0 ? 'LeftShoulder' : 'RightShoulder')
    const board = (u: number, v: number, raise = 0): P => [
      s * (0.077 + 0.135 * u),
      0.743 - 0.036 * u - 0.032 * v * v - 0.006 * v + raise,
      -0.103 + 0.046 * v - 0.012 * u,
    ]
    f.patch(blue, 2, 4, (i, j) => board(i / 2, j / 2 - 1))
    f.patch(scarlet, 2, 4, (i, j) => board(0.04 + 0.46 * i, 0.43 * j - 0.86, 0.0016))
    if (!far) {
      for (let j = 0; j < 1 + (duty % 2 === 0 ? 1 : 0); j++) {
        f.patch(silver, 1, 4, (i, k) => board(0.79 - j * 0.108 + 0.05 * i, k * 0.43 - 0.86, 0.0031), 0.38)
      }
      f.ball(silver, ...board(0.117, 0, 0.002), 0.008, 0.004, 0.008, 5, 0.36)
    }
    f.joint = joint('Spine2')
  }
  if (!far) {
    for (const x of winter ? [-0.046, 0.046] : [0.006]) {
      for (const y of [0.443, 0.359, 0.278]) button(x, y, 0.009, 0.017)
    }
    f.patch(shadow, 1, 6, (i, j) => front((winter ? -0.065 : -0.013) + i * 0.003, 0.232 + j * 0.035, 0.009))
  }
  // A shaped yoke closes the seam where the moving sleeves meet the
  // shoulder blades. Its cut also gives the rear strap a continuous bed.
  const back = (x: number, y: number, d = 0): P => {
    const v = front(x, y, d, -1)
    const shoulder = T.MathUtils.smoothstep(y, 0.452, 0.61) * (1 - T.MathUtils.smoothstep(y, 0.639, 0.725))
    v[2] -= shoulder * (0.013 + 0.054 * T.MathUtils.smoothstep(Math.abs(x), 0.086, 0.171))
    return v
  }
  const cols = far ? 4 : 10
  f.patch(
    shell,
    cols,
    5,
    (i, j) => {
      const u = (i / cols) * 2 - 1,
        t = j / 5
      const x = u * (0.187 + 0.024 * Math.sin(t * Math.PI) - 0.011 * t)
      return back(x, 0.487 + 0.22 * t + 0.026 * u * u * (1 - t), 0.006)
    },
    0,
    (_, j) => 0.76 + 0.05 * j
  )
  if (!far) {
    f.patch(shadow, cols, 1, (i, j) => {
      const u = (i / cols) * 2 - 1
      return back(u * 0.187, 0.487 + 0.026 * u * u + 0.003 * j, 0.008)
    })
    f.patch(shadow, 1, 6, (i, j) => back((i - 0.5) * 0.003, 0.094 + 0.064 * j, 0.006))
  }
  if (patrol) {
    // Loop over the left shoulder and return down the back.
    const n = far ? 7 : 16
    f.patch(
      gear,
      1,
      n,
      (i, j) => {
        const t = j / n
        return front(
          0.146 - 0.291 * t + (i - 0.5) * 0.043,
          0.701 - 0.479 * t,
          0.021 + 0.039 * Math.max(0, 1 - 2.4 * t)
        )
      },
      0.15
    )
    f.patch(
      gear,
      1,
      n,
      (i, j) => {
        const t = j / n,
          x = 0.146 - 0.291 * t + (i - 0.5) * 0.043
        return back(x, 0.701 - 0.479 * t, 0.023)
      },
      0.12
    )
    f.patch(
      gear,
      1,
      6,
      (i, j) => {
        const x = 0.146 + (i - 0.5) * 0.043
        const a = front(x, 0.701, 0.06),
          b = back(x, 0.701, 0.023)
        const t = j / 6
        return [x, 0.701 + 0.036 * Math.sin(Math.PI * t), a[2] * (1 - t) + b[2] * t]
      },
      0.15
    )
    if (!far) {
      for (const k of [0.45, 0.491]) {
        const v = front(0.146 - 0.291 * k, 0.701 - 0.479 * k, 0.022)
        f.rod(silver, [v[0] - 0.022, v[1] + 0.014, v[2]], [v[0] + 0.022, v[1] - 0.014, v[2]], 0.003, 5, 0.46)
      }
    }
  }
  f.joint = joint('Spine')
  f.loft(
    gear,
    0,
    [
      [0.187, 0.201, 0.16, -0.091, 0.72],
      [0.193, 0.202, 0.16, -0.091],
      [0.246, 0.192, 0.157, -0.091],
      [0.25, 0.192, 0.155, -0.091, 0.73],
    ],
    far ? 10 : 20,
    0.78,
    0.14
  )
  f.box(silver, 0, 0.219, 0.071, 0.074, 0.054, 0.009, 0.49)
  if (!far) {
    for (const s of [-1, 1]) {
      f.box(gear, s * 0.086, 0.219, -0.247, 0.018, 0.072, 0.014, 0.15)
      f.box(0x656972, s * 0.086, 0.244, -0.255, 0.011, 0.005, 0.004, 0.15)
    }
  }
  if (!far) {
    f.box(0x4f565e, 0, 0.219, 0.077, 0.053, 0.035, 0.005, 0.23)
    f.box(gear, 0.011, 0.219, 0.081, 0.037, 0.03, 0.004, 0.22)
    for (const s of [-1, 1]) f.box(gear, s * 0.071, 0.218, 0.065, 0.016, 0.067, 0.013, 0.21)
    f.box(patrol ? 0xc0beb8 : 0x32353a, 0.124, 0.211, 0.039, 0.058, 0.081, 0.043, 0.19)
    f.box(patrol ? ivory : 0x414244, 0.124, 0.229, 0.062, 0.059, 0.034, 0.01, 0.17)
  }
  f.joint = joint('Hips')
  f.loft(
    patrol ? 0xb7b8b2 : 0x323036,
    -0.19,
    [
      [0.054, 0.024, 0.024, -0.062],
      [0.14, 0.043, 0.053, -0.053],
      [0.229, 0.042, 0.063, -0.045],
    ],
    far ? 6 : 9,
    0.7,
    0.13
  )
  if (!far)
    f.loft(
      patrol ? ivory : 0x45424a,
      -0.192,
      [
        [0.177, 0.043, 0.062, -0.045],
        [0.235, 0.046, 0.066, -0.045],
        [0.25, 0.033, 0.045, -0.045],
      ],
      8,
      0.67,
      0.16
    )
}

// Use the imported rig's blend across the waist. The shoulders and holster
// already have their own socket and stay independent of this blend.
export function fitWaist(g: T.BufferGeometry, bones: T.Bone[]) {
  const { position, skinIndex, skinWeight } = g.attributes
  const joint = (name: string) => bones.findIndex((b) => b.name === name)
  const upper = joint('Spine2'),
    mid = joint('Spine1'),
    lower = joint('Spine'),
    hip = joint('Hips')
  for (let i = 0; i < position.count; i++) {
    const b = skinIndex.getX(i)
    if (b !== upper && b !== lower) continue
    const y = position.getY(i)
    if (y >= 0.475) continue
    const [a, c, l, h] =
      y < 0.218 ? [hip, lower, 0.119, 0.218] : y < 0.32 ? [lower, mid, 0.218, 0.32] : [mid, upper, 0.32, 0.475]
    const t = Math.min(1, Math.max(0, (y - l) / (h - l)))
    skinIndex.setXY(i, a, c)
    skinWeight.setXY(i, 1 - t, t)
  }
}

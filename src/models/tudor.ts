import { MathUtils, Vector3, type SkinnedMesh, type BufferGeometry } from 'three'
import type { Forms, P } from './forms.ts'
import type { Resident } from './residents.ts'

const smooth = MathUtils.smoothstep
const copper = 0xc89255
const horn = 0x482b1b
const felt = 0x564437

/** In the skull's bind frame, before the smile and speech shapes. The
 * drooping ends of the old moustache now lift clear of the lip corners. */
export function fatherFace(v: Vector3, hair: boolean) {
  const x = Math.abs(v.x)
  if (v.y < -0.11 || v.y > 0.074 || v.z < 0.015) return
  if (hair) {
    if (v.y < 0 && v.z > 0.068 && x < 0.05) {
      const curl = smooth(x, 0.006, 0.034)
      const length = smooth(-v.y, 0.004, 0.045)
      v.y += (0.008 + 0.016 * curl) * length
      v.z += 0.0015 * curl
    } else if (v.y > 0.041 && v.z > 0.074 && x < 0.057) {
      // Lift the brow over the bridge, with one brow a little higher.
      v.y += 0.0062 - 0.009 * smooth(x, 0.014, 0.047) + 0.0012 * Math.sign(v.x)
    }
    return
  }
  const cheek =
    smooth(x, 0.017, 0.046) * (1 - smooth(x, 0.05, 0.072)) * (1 - smooth(Math.abs(v.y + 0.006), 0.006, 0.033))
  const jaw = 1 - smooth(Math.abs(v.y + 0.046), 0.012, 0.045)
  const tip = (1 - smooth(x, 0.005, 0.02)) * smooth(v.z, 0.098, 0.116) * (1 - smooth(Math.abs(v.y), 0.002, 0.016))
  v.x += Math.sign(v.x) * (0.006 * cheek + 0.008 * jaw * smooth(x, 0.021, 0.057))
  v.y += 0.005 * jaw - 0.003 * cheek - 0.003 * tip
  v.z += 0.006 * cheek + 0.002 * jaw + 0.003 * tip
}

/** A soft felt hat with a pinched crown, dropped front and turned-up back. */
function hat(f: Forms) {
  const edge = (i: number, outer: number, y: number): P => {
    const a = (i * Math.PI) / 16
    const s = Math.sin(a)
    return [
      (0.091 + 0.048 * outer) * Math.cos(a),
      0.076 + y - s * 0.004 + outer * (0.012 - 0.014 * s * s - 0.012 * s),
      (0.111 + 0.055 * outer) * s + 0.004,
    ]
  }
  for (let i = 0; i < 32; i++) {
    const a = edge(i, 1, 0),
      b = edge(i + 1, 1, 0)
    const c = edge(i, 1, -0.004),
      d = edge(i + 1, 1, -0.004)
    f.panel(felt, [edge(i, 0, 0), a, b, edge(i + 1, 0, 0)], -1, [0.72, 1, 1, 0.72])
    f.panel(0x413326, [edge(i + 1, 0, -0.004), d, c, edge(i, 0, -0.004)], -1)
    f.panel(0x866846, [a, c, d, b])
  }
  f.loft(
    felt,
    0,
    [
      [0.07, 0.092, 0.115, 0.004, 0.72],
      [0.082, 0.095, 0.118, 0.004],
      [0.119, 0.091, 0.111, 0.002],
      [0.161, 0.084, 0.106, -0.006],
      [0.181, 0.078, 0.094, -0.012],
      [0.187, 0.068, 0.086, -0.014, 1.07],
      [0.181, 0.051, 0.062, -0.017, 0.83],
      [0.168, 0.019, 0.042, -0.018, 0.59],
    ],
    28,
    1.06,
    -1
  )
  f.loft(
    0x302624,
    0,
    [
      [0.074, 0.096, 0.12, 0.004],
      [0.099, 0.095, 0.118, 0.003],
      [0.102, 0.093, 0.117, 0.003, 1.26],
    ],
    28
  )
  for (const s of [-1, 1]) {
    f.panel(
      0x3e3028,
      [
        [0.097, 0.091, -0.009],
        [0.091, 0.077, -0.007 + s * 0.037],
        [0.091, 0.104, -0.007 + s * 0.037],
      ],
      -1
    )
  }
  f.box(0x47372b, 0.097, 0.09, -0.009, 0.006, 0.024, 0.014)
}

function glasses(f: Forms) {
  for (const s of [-1, 1]) {
    const lens = (i: number): P => {
      const a = (i * Math.PI) / 9
      const x = 0.034 + 0.025 * Math.cos(a)
      return [s * x, 0.036 + 0.019 * Math.sin(a) + 0.0016 * Math.cos(a), 0.114 - 3.94 * x * x]
    }
    for (let i = 0; i < 18; i++) {
      const upper = i < 9
      f.rod(upper ? horn : copper, lens(i), lens(i + 1), upper ? 0.00152 : 0.00094, 5, upper ? 0.39 : 0.66)
    }
    f.path(
      horn,
      [
        [s * 0.057, 0.045, 0.101],
        [s * 0.065, 0.044, 0.094],
        [s * 0.077, 0.037, 0.024],
        [s * 0.079, 0.027, 0.003],
      ],
      0.00225,
      0.38
    )
    f.ball(copper, s * 0.062, 0.044, 0.098, 0.0022, 0.0031, 0.0027, 6, 0.62)
  }
  f.path(
    copper,
    [
      [-0.01, 0.043, 0.114],
      [-0.005, 0.046, 0.115],
      [0.005, 0.046, 0.115],
      [0.01, 0.043, 0.114],
    ],
    0.00157,
    0.62
  )
}

export function sundayBest(f: Forms, p: Resident, joint: (name: string) => number) {
  hat(f)
  glasses(f)
  f.joint = joint('LeftToeBase')
  shoe(f, 1)
  f.joint = joint('RightToeBase')
  shoe(f, -1)
  f.joint = joint('Spine2')
  overcoat(f)
  scarf(f, p.accent)
  f.joint = joint('Neck')
  f.loft(
    p.accent,
    0,
    [
      [-0.037, 0.102, 0.102, 0.023, 0.72],
      [-0.015, 0.112, 0.114, 0.028],
      [0.014, 0.105, 0.108, 0.025],
      [0.026, 0.096, 0.088, 0.022, 0.7],
      [0.043, 0.086, 0.076, 0.021],
      [0.049, 0.071, 0.071, 0.018],
      [0.042, 0.052, 0.052, 0.015, 0.81],
    ],
    24,
    0.92,
    -1
  )
}

/** Wool scarf with unequal ends. Lay the folds over the sloping chest,
 * letting the shorter end hide the knot under the turned collar. */
const front = (x: number, y: number) => 0.222 - 0.146 * y - 1.014 * Math.max(y, 0) ** 2 - 1.85 * x * x

function scarf(f: Forms, ruby: number) {
  const panel = (x: number, y: number, lane: number): P => [
    x,
    y,
    front(x, y) + 0.039 + 0.004 * Math.sin(lane * 6) - 0.004 * Math.cos(lane * 3.1),
  ]
  function stripe(start: number, end: number, colour: number) {
    const row = (i: number, y: number) => {
      const t = i / 8
      return panel(0.126 * y - 0.036 + 0.083 * (t - 0.5), y + 0.014 * t + 0.004 * Math.sin(4 * t), t)
    }
    for (let i = 0; i < 8; i++)
      f.panel(colour, [row(i, start), row(i + 1, start), row(i + 1, end), row(i, end)], -1, [0.95, 1, 1, 0.97])
  }
  stripe(0.175, 0.3, ruby)
  stripe(0.089, 0.175, ruby)
  stripe(0.086, 0.089, 0xe2be87)
  stripe(0.075, 0.086, ruby)
  stripe(0.067, 0.075, 0xe2be87)
  stripe(0.064, 0.067, 0xc58244)
  stripe(0.049, 0.064, ruby)
  for (let i = 0; i < 11; i++) {
    const t = i / 10
    const a = panel(-0.031 + 0.083 * (t - 0.5), 0.05 + 0.014 * t + 0.004 * Math.sin(4 * t), t)
    f.rod(
      i % 3 ? ruby : 0x79222a,
      a,
      [a[0] - 0.006 + 0.002 * Math.sin(i), a[1] - 0.024 + 0.004 * Math.sin(3.1 * i), a[2] + 0.007],
      0.0032,
      5,
      -1,
      0.0021
    )
  }
  f.loft(
    ruby,
    0,
    [
      [0.179, 0.024, 0.018, 0.184, 0.61, -0.026],
      [0.229, 0.041, 0.027, 0.149, 0.86, -0.009],
      [0.273, 0.05, 0.033, 0.115, 1, 0.014],
      [0.306, 0.071, 0.058, 0.082, 1, 0.002],
      [0.331, 0.061, 0.053, 0.057, 0.66],
    ],
    14,
    0.85,
    -1
  )
}

function overcoat(f: Forms) {
  const wool = 0x304441,
    fold = 0x45605a,
    dark = 0x182b29,
    fur = 0x42352b
  const seam = (x: number, y: number, offset = 0): P => [x, y, front(x, y) + offset]
  for (const s of [-1, 1]) {
    const lapel = (x: number, y: number, d = 0.019) => seam(x * s, y, d)
    const v = [
      lapel(0.013, -0.019, 0.002),
      lapel(0.143, 0.153, 0.026),
      lapel(0.099, 0.189, 0.022),
      lapel(0.069, 0.294, 0.014),
      lapel(0.06, 0.139, 0.021),
    ]
    f.panel(fold, [v[0], v[1], v[2], v[4]], -1, [0.68, 0.94, 1.08, 0.78])
    f.panel(fold, [v[4], v[2], v[3]], -1, [0.79, 1, 0.93])
    f.path(dark, [v[0], v[1], v[2]], 0.0024)
    f.loft(
      fur,
      s * 0.095,
      [
        [0.174, 0.012, 0.017, 0.137, 0.6, s * 0.033],
        [0.201, 0.035, 0.03, 0.123, 0.83, s * 0.019],
        [0.255, 0.043, 0.045, 0.089, 1, s * 0.016],
        [0.29, 0.043, 0.052, 0.05, 1, s * 0.013],
        [0.319, 0.04, 0.07, 0.003, 0.9],
        [0.333, 0.032, 0.059, -0.012, 0.79, -s * 0.013],
      ],
      14,
      0.85,
      -3
    )
    const ax = s * 0.159,
      bx = s * 0.087
    f.panel(
      wool,
      [seam(ax, -0.086), seam(bx, -0.16, 0.002), seam(bx, -0.124, 0.004), seam(ax, -0.05, 0.003)],
      -1,
      [0.71, 0.74, 1.1, 1.03]
    )
    f.rod(dark, seam(ax, -0.086), seam(bx, -0.16, 0.002), 0.003, 5)
  }
  // Centre overlap above the split and a narrow stitched edge.
  const row = (y: number): P[] => {
    const ease = 1 - 0.48 * smooth(-y, 0.301, 0.481)
    return [-0.032, -0.013, 0.012, 0.031].map((x) => seam(x * ease, y, 0.006 + 0.008 * smooth(-y, 0.102, 0.345)))
  }
  let prev = row(0.097)
  for (const y of [0.026, -0.027, -0.077, -0.134, -0.214, -0.298, -0.388, -0.452]) {
    const next = row(y)
    for (let i = 0; i < 3; i++)
      f.panel(0x2e413e, [prev[i], prev[i + 1], next[i + 1], next[i]], -1, [0.95, 1, 1, 0.94])
    f.rod(0x1d3430, prev[3], next[3], 0.0016, 5)
    prev = next
  }
  for (const y of [-0.021, -0.121, -0.221]) {
    for (const s of [-1, 1]) {
      const x = 0.063 * s
      const a = seam(x, y, -0.013),
        b = seam(x, y, 0.003)
      f.rod(horn, a, b, 0.0143, 12, 0.32)
      f.rod(0x865933, b, seam(x, y, 0.004), 0.0105, 10, 0.2)
      f.rod(0x43332a, [x - 0.004, y, b[2] + 0.001], [x + 0.004, y, b[2] + 0.001], 0.0018, 4)
    }
  }
  // An enamel lapel pin in the shape of the gear he used to cut.
  const x = 0.093,
    y = 0.147,
    z = front(x, y) + 0.023
  f.rod(copper, [x, y, z - 0.011], [x, y, z], 0.016, 12, 0.61)
  f.rod(0x23405c, [x, y, z], [x, y, z + 0.002], 0.0139, 12, 0.31)
  f.rod(copper, [x, y, z + 0.002], [x, y, z + 0.003], 0.0086, 10, 0.52)
  f.rod(0x23405c, [x, y, z + 0.003], [x, y, z + 0.004], 0.0041, 8, 0.23)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    f.rod(
      copper,
      [x + 0.007 * Math.cos(a), y + 0.007 * Math.sin(a), z + 0.002],
      [x + 0.011 * Math.cos(a), y + 0.011 * Math.sin(a), z + 0.002],
      0.0015,
      4,
      0.49
    )
  }
}

/** Find the two trouser panels by their knee weights. Taper only these
 * panels, leaving the socks, coat and original sole contacts untouched. */
export function pressTrousers(mesh: SkinnedMesh, g: BufferGeometry, panels: Uint32Array) {
  const { position, uv1, skinIndex } = g.attributes
  const { bones, boneInverses } = mesh.skeleton
  const knee = ['LeftLeg', 'RightLeg'].map((name) => bones.findIndex((b) => b.name === name))
  const frame = knee.map((i) => boneInverses[i])
  const back = frame.map((m) => m.clone().invert())
  const v = new Vector3()
  const leg = new Map<number, number>()
  for (let i = 0; i < position.count; i++) {
    const side = knee.indexOf(skinIndex.getX(i))
    if (side < 0 || uv1.getY(i) > 0.5) continue
    v.fromBufferAttribute(position, i).applyMatrix4(frame[side])
    if (v.y > 0.062 && v.y < 0.233) leg.set(panels[i], side)
  }
  for (let i = 0; i < position.count; i++) {
    const side = leg.get(panels[i])
    if (side === undefined) continue
    v.fromBufferAttribute(position, i).applyMatrix4(frame[side])
    const taper = 1 - 0.27 * smooth(v.y, -0.193, 0.419)
    v.x *= taper
    v.z *= taper
    v.y -= 0.029 * smooth(v.y, 0.302, 0.472)
    v.applyMatrix4(back[side])
    position.setXYZ(i, v.x, v.y, v.z)
  }
}

function shoe(f: Forms, s: number) {
  const oak = 0x452a21,
    trim = 0x74513c
  // Y runs forward and slightly down the toe bone. Leave the underside
  // open to the original outsole and wrap the vamp above that line.
  f.loft(
    oak,
    0,
    [
      [-0.093, 0.041, 0.031, 0.003, 0.57, -0.013 * s],
      [-0.037, 0.046, 0.042, 0.011, 0.73, -0.011 * s],
      [-0.013, 0.049, 0.046, 0.015, 0.86, -0.007 * s],
      [0.016, 0.057, 0.037, 0.012, 0.83, -0.003 * s],
      [0.049, 0.063, 0.029, 0.008, 1.08, 0.001 * s],
      [0.078, 0.061, 0.027, 0.009, 1.03, 0.007 * s],
      [0.105, 0.058, 0.025, 0.012, 1.1, 0.014 * s],
      [0.129, 0.048, 0.017, 0.013, 0.95, 0.017 * s],
      [0.144, 0.028, 0.011, 0.009, 0.75, 0.017 * s],
    ],
    18,
    0.77,
    0.32
  )
  for (const z of [-0.002, 0.002]) {
    const edge: P[] = []
    for (let i = 0; i <= 10; i++) {
      const a = (i * Math.PI) / 10
      edge.push([s * (0.007 + 0.062 * Math.cos(a)), 0.081 + z, 0.01 + 0.027 * Math.sin(a)])
    }
    f.path(z < 0 ? 0x3f261c : trim, edge, 0.0013, 0.31)
  }
  f.path(
    0x71472f,
    [
      [-0.05 * s, 0.028, -0.018],
      [-0.05 * s, 0.055, -0.015],
      [-0.048 * s, 0.084, -0.013],
      [-0.035 * s, 0.116, -0.006],
      [-0.014 * s, 0.135, 0],
      [0.004 * s, 0.142, 0],
      [0.033 * s, 0.143, 0],
      [0.054 * s, 0.133, -0.003],
      [0.063 * s, 0.109, -0.008],
      [0.063 * s, 0.075, -0.014],
      [0.054 * s, 0.041, -0.018],
    ],
    0.0031,
    0.28
  )
}

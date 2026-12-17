import { vehicles } from '../../fleet.ts'
import { truckPlates } from '../../plates.ts'
import { Coach, black, iron, ivory, paint, trim, tau, rubber, amber, taillight, tube } from './fabrication.ts'
import { TruckMarks } from './truck-decals.ts'

export type Style = 9 | 10

// All profiles use the same origin as the physics body. Wheelbase on a
// six-wheeler is to the centre of its tandem, not the first back axle.
export function layout(style: Style) {
  const size = vehicles[style],
    tipper = style === 9
  const front = tipper ? -2.135 : -2.46,
    rear = front + size.wheelbase
  const hub = tipper
    ? { x: 1.04, y: 0.531, front, rear: rear - 0.68, rear2: rear + 0.68 }
    : { x: 0.954, y: 0.457, front, rear }
  const hinge = size.doorZ - size.doorWidth * 0.5
  const axles = tipper ? [front, hub.rear, rear + 0.68] : [front, rear]
  return {
    size,
    tipper,
    hub,
    axles,
    hinge,
    out: tipper ? 1.17 : 1.115,
    floor: size.seatY + 0.08,
    nose: -size.d * 0.5 + 0.114,
    rear: size.d * 0.5 - 0.09,
    roof: size.seatY + 1.79,
    belt: size.seatY + 0.868,
    cabBack: size.seatZ + 0.667,
    cab: tipper ? 0xc25224 : 0x287a98,
    rail: tipper ? 0x47372d : 0x953322,
    plate: truckPlates[tipper ? 0 : 1],
    lampX: tipper ? 0.92 : 0.875,
    lampY: tipper ? 0.758 : 0.665,
  }
}
export type Layout = ReturnType<typeof layout>

// These coordinates are shared by the exterior metalwork and the live
// reflection overlay inside the left-hand-drive cab.
export function mirrorPose(l: Layout) {
  return { x: -l.out - 0.208, y: l.belt + 0.386, z: l.hinge - 0.037, w: 0.166, h: 0.321, yaw: 0.39 }
}

export class Section extends Coach {
  glass = new Coach(this.detailed)
  marks = new TruckMarks()
  bake() {
    return { steel: this.finalize(), glass: this.glass.finalize(), marks: this.marks.build() }
  }
}

// Front tyres have a single convex disc, twin rears a deep dished steel rim.
// The second casing shares one transform with the outer tyre. Negative finish
// puts a vertex on the batched traffic axle instead of the dentable body.
export function tyre(f: Coach, spec: Layout, s: number, z: number) {
  const { tipper, hub } = spec
  const front = z < 0,
    r = hub.y,
    detail = f.detailed,
    n = detail ? 28 : 14
  const width = tipper ? 0.29 : 0.255
  const center = detail ? 0 : hub.x,
    y = detail ? 0 : r,
    axle = detail ? 0 : z
  const coat = (value: number) => (detail ? value : -2 - value)
  const rim = tipper ? 0x9a9280 : 0xc2b692
  function spin(c: number, profile: number[][], finish = 0, shift = 0, segs = n) {
    f.grid(
      c,
      segs,
      profile.length - 1,
      (u, v) => {
        const [x, h] = profile[Math.round(v * (profile.length - 1))]
        return [s * (center + shift + x * width), y + r * h * Math.cos(u * tau), axle + r * h * Math.sin(u * tau)]
      },
      coat(finish)
    )
  }
  spin(rubber, [
    [-0.48, 0.46],
    [-0.5, 0.81],
    [-0.455, 0.956],
    [-0.355, 1],
    [0.355, 1],
    [0.462, 0.956],
    [0.515, 0.79],
    [0.484, 0.583],
  ])
  if (!front)
    spin(
      0x171816,
      [
        [-0.49, 0],
        [-0.48, 0.87],
        [-0.37, 0.996],
        [0.36, 0.996],
        [0.475, 0.86],
        [0.48, 0],
      ],
      0,
      -width * 1.07,
      detail ? 20 : 12
    )
  spin(
    rim,
    [
      [0.475, 0.59],
      [0.514, 0.554],
      [0.47, 0.515],
      [front ? 0.33 : -0.13, 0.46],
      [front ? 0.41 : -0.17, 0.25],
      [0.38, 0.21],
    ],
    0.14
  )
  spin(
    tipper ? iron : 0x7f2c20,
    [
      [0.36, 0.24],
      [0.48, 0.23],
      [0.53, 0.168],
      [0.591, 0.15],
      [0.59, 0],
    ],
    0.12,
    0,
    detail ? 20 : 10
  )
  const count = tipper ? 10 : 8
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count
    f.grid(
      black,
      detail ? 8 : 4,
      1,
      (u, v) => {
        const angle = a + 0.16 * Math.cos(u * tau) * v,
          rad = r * (0.385 + 0.068 * Math.sin(u * tau) * v)
        return [
          s * (center + (front ? 0.385 : -0.115) * width),
          y + rad * Math.cos(angle),
          axle + rad * Math.sin(angle),
        ]
      },
      coat(0)
    )
    if (detail) {
      const by = r * 0.259 * Math.cos(a),
        bz = r * 0.259 * Math.sin(a)
      f.rod(
        iron,
        [s * width * (front ? 0.39 : -0.16), by, bz],
        [s * width * (front ? 0.47 : -0.065), by, bz],
        0.015,
        5,
        0.3
      )
    }
  }
  if (!detail) return
  spin(
    0x7f7a6b,
    [
      [0.497, 0.574],
      [0.532, 0.585],
      [0.48, 0.61],
    ],
    0.193
  )
  spin(
    tipper ? 0x76614a : 0x9b482e,
    [
      [0.527, 0.157],
      [0.617, 0.119],
      [0.617, 0],
    ],
    0.17,
    0,
    10
  )
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      cy = r * 0.184 * Math.cos(a),
      cz = r * 0.184 * Math.sin(a)
    f.rod(0x9e9989, [s * width * 0.471, cy, cz], [s * width * 0.56, cy, cz], 0.012, 5, 0.218)
  }
  for (const h of [0.635, 0.908])
    spin(0x353330, [
      [0.489, h - 0.014],
      [0.529, h],
      [0.486, h + 0.013],
    ])
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36
    for (const dir of [-1, 1]) {
      f.grid(
        0x31312e,
        2,
        1,
        (u, v) => {
          const x = dir * (0.045 + v * 0.405)
          const angle = a + 0.067 * u + 0.05 * v
          const rad = r * (1.008 - 0.03 * v ** 6)
          return [s * x * width, rad * Math.cos(angle), rad * Math.sin(angle)]
        },
        0
      )
    }
  }
}

function fenders(f: Section, l: Layout, s: number) {
  const { hub, tipper, out, rail } = l
  const y = hub.y,
    edge = hub.y + 0.106,
    arch = hub.front
  const x = s * (out + 0.035)
  const n = f.detailed ? 21 : 10
  // Curved front mudguards wrap into the boarding steps below the door.
  f.grid(black, n, 1, (u, v) => [
    x - s * v * 0.435,
    y + edge * Math.sin(Math.PI * u),
    arch + edge * Math.cos(Math.PI * u),
  ])
  f.grid(
    l.cab,
    n,
    2,
    (u, v) => [
      x + 0.012 * s * Math.sin(v * Math.PI),
      y + (edge + 0.069 * v) * Math.sin(Math.PI * u),
      arch + (edge + 0.069 * v) * Math.cos(Math.PI * u),
    ],
    paint
  )
  f.box(0x201e1c, s * (out - 0.164), 0.379, arch + edge, 0.378, 0.405, 0.032)
  const stepZ = l.hinge + 0.178
  const stop = arch - edge - 0.013
  f.grid(
    l.cab,
    n,
    1,
    (u, v) => {
      const a = 1.623 + u * 1.52
      const h = y + (edge + 0.007) * Math.sin(a)
      return [s * (out - 0.021), h + v * (Math.max(l.floor - 0.031, h) - h), arch + (edge + 0.007) * Math.cos(a)]
    },
    paint,
    (_u, v) => 0.44 + 0.36 * v
  )
  f.box(l.cab, s * (out - 0.052), l.floor - 0.149, (stop + l.hinge) * 0.5, 0.072, 0.191, stop - l.hinge, paint)
  f.box(0x484441, s * (out - 0.145), 0.777, l.hinge - 0.091, 0.366, 0.438, 0.046, 0.16)
  for (let i = 0; i < 2; i++) {
    const h = (tipper ? 0.51 : 0.426) + i * 0.274
    f.box(iron, s * (out - 0.17), h, stepZ, 0.412, 0.068, 0.513, 0.19)
    f.box(0x9c9485, s * (out + 0.033), h, stepZ, 0.035, 0.041, 0.508, trim)
    if (f.detailed)
      for (let k = -3; k <= 3; k++)
        f.box(0x585852, s * (out - 0.14), h + 0.039, stepZ + k * 0.061, 0.33, 0.01, 0.024)
  }
  f.box(0x302a26, s * (out - 0.345), y + 0.23, stepZ, 0.108, 0.72, 0.554)
  const z1 = hub.rear - y - 0.128,
    z2 = (hub.rear2 ?? hub.rear) + y + 0.128
  const profile = [
    [z1, 0.555],
    [z1 + 0.115, 0.898],
    [z1 + 0.35, y * 2 + 0.09],
    [z2 - 0.35, y * 2 + 0.09],
    [z2 - 0.115, 0.898],
    [z2, 0.555],
  ]
  for (let i = 0; i < profile.length - 1; i++) {
    const [z, h] = profile[i],
      [z1, h1] = profile[i + 1]
    f.panel(0x342f2b, [
      [s * 0.57, h, z],
      [x, h, z],
      [x, h1, z1],
      [s * 0.57, h1, z1],
    ])
    f.panel(
      rail,
      [
        [x, h, z],
        [x, h - 0.044, z],
        [x, h1 - 0.044, z1],
        [x, h1, z1],
      ],
      paint
    )
  }
  f.box(rubber, s * 0.892, 0.391, z2, 0.614, 0.399, 0.034)
  f.marks.flat(tipper ? 'DAC' : 'R O M A N', [s * 0.892, 0.32, z2 + 0.021], 0.38, 0.082)
}

export function chassis(f: Section, l: Layout) {
  const { tipper, rail, hub, axles, size, rear, plate } = l
  const deck = tipper ? 1.214 : 1.068
  for (const z of axles) {
    f.rod(iron, [-0.955, hub.y, z], [0.955, hub.y, z], 0.081, 7)
    if (z > 0) f.ball(0x393631, 0, hub.y, z, 0.234, 0.192, 0.213, 8, 0.07)
  }
  f.rod(iron, [0, 0.68, -2], [0, hub.y, axles.at(-1)!], 0.056, 6)
  f.box(0x272623, 0, 0.79, hub.front, 0.84, 0.59, 1.385)
  for (let j = 0; j < 6; j++) f.box(rail, 0, deck - 0.202, -2.61 + j * 1.106, 1.473, 0.16, 0.127, paint)
  for (const s of [-1, 1]) {
    f.box(rail, s * 0.443, deck - 0.24, -0.05, 0.157, 0.296, size.d - 0.384, paint)
    f.box(0x201f1d, s * 0.55, deck - 0.118, 0.96, 0.141, 0.182, 5.02)
    fenders(f, l, s)
    if (!f.detailed) for (const z of axles) tyre(f, l, s, z)
    if (f.detailed)
      for (const z of axles) {
        for (let j = 0; j < 3; j++)
          f.box(0x423e37, s * 0.56, hub.y + 0.128 + j * 0.036, z, 0.097, 0.032, 0.84 + j * 0.25)
        f.rod(iron, [s * 0.612, hub.y, z], [s * 0.643, deck - 0.15, z + 0.33], 0.047, 6)
      }
    const tx = s * 0.803,
      tz = tipper ? -0.58 : -0.42
    if (s === 1) {
      f.rod(0x777368, [tx, 0.694, tz - 0.584], [tx, 0.694, tz + 0.584], 0.304, f.detailed ? 16 : 9, 0.13)
      for (const dz of [-0.384, 0.384])
        f.rod(0x363330, [tx, 0.694, tz + dz - 0.033], [tx, 0.694, tz + dz + 0.033], 0.309, 12)
      f.rod(black, [tx + 0.124, 0.942, tz], [tx + 0.124, 1.011, tz], 0.072, 8)
    } else {
      f.box(0x343633, tx, 0.718, tz, 0.571, 0.507, 1.037, 0.17)
      f.box(0x55544c, tx, 0.948, tz, 0.591, 0.085, 1.073, 0.21)
      for (const dz of [-0.396, 0.396]) {
        f.box(rail, tx - 0.29, 0.726, tz + dz, 0.036, 0.485, 0.056, 0.16)
        f.box(0x9c937d, tx - 0.313, 0.827, tz + dz, 0.039, 0.127, 0.072, 0.46)
      }
    }
    f.box(iron, s * 0.527, 0.628, rear - 0.16, 0.118, 0.645, 0.137)
    f.box(iron, s * 0.771, 0.767, rear - 0.217, 0.569, 0.14, 0.233)
    f.box(rail, s * 0.867, 0.824, rear - 0.178, 0.528, 0.116, 0.22, 0.121)
    f.bezel(black, s * 0.867, 0.774, rear - 0.139, 0.524, 0.227, 0.157, 0.034, 0.077, 2)
    for (const d of [1, -1]) {
      const x = s * (0.867 + d * 0.109)
      f.bezel(
        d === 1 ? amber : 0xe3291e,
        x,
        0.778,
        rear + 0.012,
        0.2,
        0.153,
        0.03,
        0.021,
        d === 1 ? 2.36 : taillight,
        1
      )
      if (f.detailed)
        for (let j = -1; j < 2; j++) f.box(0x521e13, x, 0.778 + 0.039 * j, rear + 0.044, 0.188, 0.005, 0.003)
    }
    f.box(0x912a1b, s * 0.886, 0.405, rear + 0.012, 0.385, 0.079, 0.023, paint)
    f.box(ivory, s * 0.904, 0.405, rear + 0.026, 0.147, 0.079, 0.008)
    if (!tipper)
      for (let j = 0; j < 2; j++) {
        f.box(rail, s * 1.075, 0.46 + j * 0.19, -0.32, 0.081, 0.068, 2.77, 0.16)
        for (const z of [-1.36, 0.67]) f.box(iron, s * 1.033, 0.755, z, 0.09, 0.476, 0.084)
      }
  }
  f.box(iron, 0, 0.403, rear - 0.075, size.w - 0.23, 0.156, 0.159, 0.18)
  f.box(iron, 0, 0.763, rear - 0.238, 1.115, 0.131, 0.309)
  f.box(black, 0, 0.776, rear - 0.065, 0.622, 0.177, 0.142)
  f.marks.flat(plate, [0, 0.778, rear + 0.016], 0.579, 0.144)
  if (tipper) {
    const z = l.cabBack + 0.085
    tube(
      f,
      0x353332,
      [
        [0.59, 0.66, -1.47],
        [0.738, 0.971, z],
        [0.738, 2.44, z],
        [0.83, 2.644, z - 0.021],
      ],
      0.068,
      0.15,
      9
    )
    f.rod(0x817467, [0.738, 1.185, z], [0.738, 2.291, z], 0.093, 10, 0.23)
  }
}

import { Coach, tube, mix } from '../../models/vehicles/fabrication.ts'
import type { P } from '../../models/forms.ts'
import { seatPitch, trainBenches, trainCabDoors } from './train-layout.ts'
import {
  housing,
  surround,
  brushed,
  nickel,
  lead,
  seal,
  cream,
  enamel,
  tobacco,
  cocoa,
  linoleum,
  fluorescent,
  loop,
  dial,
  scarlet,
} from './train-brush.ts'

const verdigris = 0x486766

/** Tufted vinyl pads sit on a ventilated painted plinth. The seat crowns,
 * along with the recessed toe space, match the seated passenger rig. */
function cushion(f: Coach, s: number, z: number, index: number) {
  const color = [tobacco, 0x96492b, 0x8c4125, 0xa1502c, 0x90472a][index % 5]
  f.loft(
    color,
    s * 1.135,
    [
      [0.355, 0.213, 0.222, z, 0.45],
      [0.382, 0.235, 0.237, z, 0.69],
      [0.425, 0.235, 0.238, z, 0.88],
      [0.448, 0.225, 0.228, z, 1.1],
      [0.46, 0.202, 0.215, z, 0.98],
      [0.454, 0.174, 0.179, z, 0.94],
    ],
    16,
    0.31,
    0.34
  )
  f.loft(
    color,
    s * 1.342,
    [
      [0.43, 0.044, 0.211, z, 0.57],
      [0.499, 0.062, 0.236, z, 0.83],
      [0.588, 0.073, 0.237, z, 1.04, s * 0.011],
      [0.806, 0.058, 0.235, z, 0.96, s * 0.024],
      [0.853, 0.052, 0.23, z, 1.12, s * 0.025],
      [0.875, 0.032, 0.214, z, 0.95, s * 0.025],
    ],
    14,
    0.41,
    0.29
  )
  for (const a of [-1, 1]) {
    const u = z + a * 0.198
    tube(
      f,
      cocoa,
      [
        [s * 1.32, 0.851, u],
        [s * 1.304, 0.79, u],
        [s * 1.28, 0.586, u],
        [s * 1.284, 0.496, u],
      ],
      0.004,
      0.2,
      4
    )
  }
  f.rod(0xbe7653, [s * 0.902, 0.431, z - 0.194], [s * 0.902, 0.431, z + 0.194], 0.004, 4, 0.27)
  for (const a of [-1, 1]) f.ball(cocoa, s * 1.287, 0.63, z + 0.136 * a, 0.007, 0.012, 0.012, 5, 0.25)
}

function screen(f: Coach, g: Coach, s: number, z: number) {
  // Curved bench-end guards are outside the 1.4 metre door opening.
  const x = s * 0.834
  f.box(0x696052, s * 1.113, 0.272, z, 0.466, 0.316, 0.044, 0.21)
  f.box(0xad9776, s * 1.113, 0.393, z, 0.417, 0.314, 0.048, 0.29)
  f.box(enamel, s * 1.13, 0.442, z, 0.449, 0.266, 0.052, 0.22)
  f.box(lead, s * 1.137, 0.586, z, 0.502, 0.037, 0.053, 0.18)
  tube(
    f,
    nickel,
    [
      [s * 1.371, 0.62, z],
      [s * 1.06, 0.62, z],
      [s * 0.88, 0.602, z],
      [x, 0.547, z],
      [x, 0.445, z],
    ],
    0.022,
    0.78,
    9
  )
  f.rod(0xadb7b6, [x, 0.052, z], [x, 1.98, z], 0.019, 9, 0.78)
  for (const y of [0.046, 1.96]) f.rod(brushed, [x, y - 0.025, z], [x, y + 0.025, z], 0.033, 8, 0.64)
  for (const y of [0.627, 1.177]) f.rod(nickel, [x, y, z], [s * 1.37, y, z], 0.016, 7, 0.68)
  f.box(lead, s * 1.365, 0.891, z, 0.016, 0.564, 0.022, 0.13)
  g.panel(
    0x99a59a,
    [
      [s * 0.852, 0.633, z],
      [s * 0.852, 1.16, z],
      [s * 1.36, 1.16, z],
      [s * 1.36, 0.633, z],
    ],
    0.78
  )
  for (const y of [0.738, 0.77]) f.box(0xdac99f, s * 1.103, y, z, 0.497, 0.009, 0.009, 0.22)
  f.box(lead, s * 1.368, 1.18, z, 0.117, 0.037, 0.043, 0.19)
  tube(
    f,
    nickel,
    [
      [x, 1.959, z],
      [x, 2.019, z],
      [s * 0.845, 2.074, z],
      [s * 0.88, 2.11, z],
      [s * 0.93, 2.134, z],
    ],
    0.016,
    0.71,
    7
  )
}

function bench(f: Coach, g: Coach, s: number, z: number, places: number) {
  const width = places * seatPitch
  f.box(lead, s * 1.252, 0.185, z, 0.338, 0.37, width, 0.17)
  f.box(0x8a755e, s * 1.183, 0.245, z, 0.369, 0.211, width + 0.018, 0.2)
  f.box(enamel, s * 1.178, 0.283, z, 0.388, 0.166, width + 0.024, 0.21)
  f.box(brushed, s * 1.143, 0.357, z, 0.512, 0.038, width + 0.044, 0.55)
  f.box(lead, s * 0.921, 0.378, z, 0.049, 0.019, width + 0.036, 0.27)
  f.box(0x5e493a, s * 1.401, 0.614, z, 0.038, 0.431, width + 0.024, 0.16)
  for (let i = 0; i < places; i++) {
    const u = z + seatPitch * (i - (places - 1) * 0.5)
    cushion(f, s, u, i)
    for (let j = 0; j < 4; j++) f.box(0x625746, s * 0.983, 0.232 + j * 0.021, u, 0.004, 0.009, 0.287, 0.19)
    for (const a of [-1, 1]) f.box(nickel, s * 0.98, 0.275, u + 0.205 * a, 0.007, 0.012, 0.01, 0.46)
  }
  for (const a of [-1, 1]) screen(f, g, s, z + a * (width * 0.5 + 0.039))
}

function grabLoop(f: Coach, s: number, z: number) {
  const x = s * 0.835
  f.rod(cocoa, [x, 1.972, z - 0.029], [x, 1.972, z + 0.029], 0.03, 8, 0.21)
  f.box(0x613f29, x, 1.912, z, 0.014, 0.105, 0.044, loop)
  f.box(0xa19779, x, 1.881, z, 0.021, 0.029, 0.048, loop)
  const p = (u: number, y: number): P => [x, y, z + u]
  tube(
    f,
    0xd7c8a9,
    [
      p(0, 1.865),
      p(-0.036, 1.855),
      p(-0.081, 1.797),
      p(-0.083, 1.769),
      p(-0.063, 1.751),
      p(0.063, 1.751),
      p(0.083, 1.769),
      p(0.081, 1.797),
      p(0.036, 1.855),
      p(0, 1.865),
    ],
    0.011,
    loop,
    7
  )
  f.rod(0xb9ae8e, p(-0.058, 1.751), p(0.058, 1.751), 0.014, 7, loop)
}

function ceiling(f: Coach) {
  const u0 = -7.329,
    u1 = 9.224,
    z = (u0 + u1) * 0.5,
    d = u1 - u0
  f.box(0xdcd3bc, 0, 2.17, z, 2.416, 0.059, d, 0.13)
  for (const s of [-1, 1]) {
    // A continuous cove and the painted door operator boxes.
    f.grid(
      enamel,
      5,
      1,
      (u, v) => [s * (1.056 + 0.371 * u), 2.146 - 0.182 * u * u, mix(u0, u1, v)],
      0.23,
      (u) => 0.96 - u * 0.34
    )
    f.box(0xa18e6d, s * 1.42, 1.962, z, 0.021, 0.034, d, 0.22)
    for (const x of [0.29, 0.522, 1.009, 1.065]) f.box(0x9b9078, s * x, 2.138, z, 0.009, 0.011, d, 0.29)
    f.rod(0xafb6b3, [s * 0.835, 1.971, -6.947], [s * 0.835, 1.971, 8.739], 0.017, 10, 0.79)
    for (const a of [-1, 1]) {
      const k = a < 0 ? -6.942 : 8.739
      tube(
        f,
        nickel,
        [
          [s * 0.835, 1.971, k],
          [s * 0.836, 1.986, k + a * 0.063],
          [s * 0.836, 2.034, k + a * 0.103],
          [s * 0.836, 2.14, k + a * 0.103],
        ],
        0.017,
        0.74,
        8
      )
    }
    for (const door of trainCabDoors) {
      f.box(0xb3a081, s * 1.355, 2.021, door, 0.192, 0.18, 1.623, 0.21)
      f.box(cream, s * 1.284, 2.008, door, 0.053, 0.164, 1.593, 0.23)
      f.box(nickel, s * 1.295, 1.93, door, 0.108, 0.015, 1.59, 0.48)
      for (const a of [-1, 1]) {
        f.box(0x867c6a, s * 1.252, 2.008, door + a * 0.748, 0.011, 0.147, 0.009, 0.2)
        f.box(lead, s * 1.246, 2.01, door + a * 0.714, 0.013, 0.024, 0.021, 0.36)
      }
    }
    for (const { z: bay, places } of trainBenches) {
      for (const i of places === 5 ? [-1, 0, 1] : [0]) grabLoop(f, s, bay + i * 0.672)
      f.box(0x97866a, s * 1.326, 2.026, bay, 0.115, 0.154, places === 5 ? 2.54 : 1.027, 0.16)
    }
    for (let i = 0; i < 10; i++) {
      const u = u0 + ((0.5 + i) * d) / 10
      const x = s * 0.712
      f.box(0xa49982, x, 2.131, u, 0.234, 0.034, 1.583, 0.28)
      f.box(lead, x, 2.117, u, 0.202, 0.032, 1.539, 0.29)
      f.box(0xf3daaa, x, 2.097, u, 0.178, 0.038, 1.489, 0.58)
      for (const a of [-1, 1]) {
        f.rod(
          0xffefd0,
          [x + 0.041 * a, 2.076, u - 0.738],
          [x + 0.041 * a, 2.076, u + 0.738],
          0.036,
          8,
          fluorescent
        )
        f.box(nickel, x, 2.083, u + 0.733 * a, 0.195, 0.057, 0.032, 0.56)
      }
      for (let j = -2; j <= 2; j++) f.box(0xd6cbb3, x, 2.048, u + j * 0.29, 0.189, 0.009, 0.006, 0.42)
    }
  }
  for (let i = 0; i < 10; i++) {
    const u = u0 + ((0.5 + i) * d) / 10
    f.box(0xa79c82, 0, 2.136, u - 0.823, 2.115, 0.009, 0.012, 0.24)
    f.box(0x8e816b, 0, 2.132, u, 0.448, 0.018, 0.504, 0.23)
    f.box(lead, 0, 2.12, u, 0.414, 0.008, 0.477, 0.13)
    for (let j = 0; j < 13; j++) f.box(enamel, 0, 2.108, u + (j - 6) * 0.036, 0.433, 0.017, 0.024, 0.22)
    for (const a of [-1, 1]) f.box(brushed, a * 0.217, 2.111, u, 0.011, 0.031, 0.489, 0.45)
  }
}

function floor(f: Coach) {
  f.box(0x61594d, 0, -0.013, 0.012, 2.859, 0.026, 18.28, linoleum)
  for (const s of [-1, 1]) {
    f.box(0x514b44, s * 1.414, 0.035, -7.123, 0.028, 0.074, 0.285, 0.18)
    f.box(lead, s * 1.414, 0.032, 9.038, 0.028, 0.062, 0.187, 0.21)
    f.box(0x887763, s * 0.546, 0.001, 1.032, 0.008, 0.002, 16.202, 0.27)
  }
  for (const z of trainCabDoors) {
    for (const s of [-1, 1]) {
      f.box(0x47433c, s * 1.102, 0.001, z, 0.55, 0.002, 1.421, 0.11)
      for (let j = 0; j < 12; j++) f.box(0x625d51, s * (0.856 + 0.045 * j), 0.003, z, 0.017, 0.003, 1.388, 0.13)
      f.box(brushed, s * 0.837, 0.004, z, 0.012, 0.009, 1.425, 0.39)
    }
    f.box(0x403e38, 0, 0.001, z, 1.071, 0.002, 1.008, 0.19)
    f.box(0x635c51, 0, 0.0016, z, 1.039, 0.002, 0.976, linoleum)
    for (const a of [-1, 1]) {
      f.box(lead, a * 0.409, 0.003, z, 0.067, 0.002, 0.112, 0.14)
      f.box(brushed, a * 0.409, 0.004, z, 0.049, 0.002, 0.096, 0.43)
      f.box(lead, a * 0.409, 0.005, z, 0.021, 0.002, 0.069, 0.17)
    }
  }
}

function partition(f: Coach, g: Coach) {
  const z = -7.283
  f.box(enamel, 0, 2.072, z, 2.87, 0.151, 0.093, 0.24)
  for (const s of [-1, 1]) {
    f.box(0xc8b995, s * 0.917, 1.012, z, 1.032, 2.022, 0.092, 0.18)
    f.box(0x403e37, s * 0.405, 1.015, z + 0.047, 0.028, 2.027, 0.013, 0.15)
    f.box(nickel, s * 0.433, 1.018, z + 0.047, 0.019, 2.031, 0.016, 0.49)
    f.box(0x9c8b70, s * 1.38, 1.01, z + 0.05, 0.041, 2.024, 0.012, 0.25)
    f.box(lead, s * 0.916, 0.05, z + 0.042, 1.014, 0.099, 0.009, 0.21)
  }
  f.box(cream, 0, 0.534, z, 0.793, 1.068, 0.083, 0.19)
  f.box(cream, 0, 1.915, z, 0.793, 0.186, 0.085, 0.19)
  for (const s of [-1, 1]) f.box(cream, s * 0.347, 1.445, z, 0.102, 0.755, 0.084, 0.19)
  const at = (x: number, y: number, d: number): P => [x, 1.445 + y, z + d]
  const shoulder = surround(
    f,
    g,
    at,
    0.598,
    0.756,
    0.103,
    [
      [0, 0.042, enamel],
      [0.013, 0.049, brushed, 0.59],
      [0.035, 0.051, seal],
      [0.045, 0, seal],
    ],
    0x586c67
  )
  shoulder(0, 0.042, cream)
  surround(f, null, at, 0.598, 0.756, 0.103, [
    [0, -0.042, enamel],
    [0.036, -0.049, seal],
    [0.045, 0, seal],
  ])
  f.box(brushed, 0, 0.067, z + 0.043, 0.786, 0.126, 0.008, 0.38)
  f.box(lead, -0.316, 0.926, z + 0.046, 0.067, 0.16, 0.021, 0.26)
  tube(
    f,
    nickel,
    [
      [-0.315, 0.951, z + 0.054],
      [-0.315, 0.951, z + 0.091],
      [-0.29, 0.952, z + 0.102],
      [-0.195, 0.954, z + 0.103],
    ],
    0.013,
    0.63
  )
  for (const y of [0.226, 1.73])
    f.rod(nickel, [0.397, y, z + 0.055], [0.397, y + 0.087, z + 0.055], 0.012, 8, 0.64)
  // Vented service access, a small Bakelite call box and emergency release.
  f.box(0xb5a889, -0.85, 0.373, z + 0.046, 0.61, 0.279, 0.016, 0.22)
  for (let j = 0; j < 6; j++) f.box(0x574d40, -0.85, 0.268 + j * 0.042, z + 0.056, 0.527, 0.021, 0.008, 0.14)
  housing(f, lead, 0.85, 1.069, z + 0.038, 0.258, 0.234, 0.069, 0.027, 0.29)
  housing(f, scarlet, 0.85, 1.074, z + 0.102, 0.214, 0.181, 0.027, 0.013, 0.24)
  f.rod(0x3c3934, [0.85, 1.07, z + 0.127], [0.85, 1.07, z + 0.16], 0.045, 12, 0.18)
  f.rod(nickel, [0.85, 1.07, z + 0.15], [0.85, 1.07, z + 0.168], 0.036, 12, 0.54)
  f.rod(0xb31810, [0.85, 1.07, z + 0.165], [0.85, 1.07, z + 0.174], 0.025, 10, 0.3)
  f.box(lead, -0.88, 1.122, z + 0.051, 0.121, 0.189, 0.039, 0.19)
  f.box(0x939380, -0.88, 1.122, z + 0.076, 0.101, 0.161, 0.014, 0.28)
  for (let j = 0; j < 7; j++) f.box(0x4b433b, -0.88, 1.083 + j * 0.014, z + 0.083, 0.069, 0.005, 0.004, 0.13)
  f.box(0x352e26, 0, 1.972, z + 0.048, 0.605, 0.083, 0.016, 0.23)
}

function controls(f: Coach) {
  // Glazed partition allows passengers to see the analogue desk in motion.
  f.box(verdigris, 0, 0.377, -8.802, 2.67, 0.752, 0.522, 0.22)
  f.box(lead, 0, 0.767, -8.776, 2.741, 0.054, 0.718, 0.18)
  f.box(verdigris, 0.579, 0.934, -8.723, 0.978, 0.31, 0.258, 0.21)
  housing(f, lead, 0.578, 0.987, -8.602, 0.891, 0.272, 0.024, 0.027, 0.27)
  for (const [x, r] of [
    [0.323, 0.076],
    [0.576, 0.109],
    [0.839, 0.076],
  ]) {
    f.rod(brushed, [x, 1.015, -8.577], [x, 1.015, -8.559], r, 28, 0.64)
    f.rod(seal, [x, 1.015, -8.558], [x, 1.015, -8.553], r - 0.01, 28, 0.16)
    for (let k = 0; k <= 20; k++) {
      const a = -1.99 + k * 0.199,
        b = r - 0.017,
        c = b - (k % 2 ? 0.006 : 0.014)
      f.rod(
        0xead6ac,
        [x + Math.sin(a) * b, 1.015 + Math.cos(a) * b, -8.552],
        [x + Math.sin(a) * c, 1.015 + Math.cos(a) * c, -8.552],
        0.0018,
        4,
        0.27
      )
    }
    f.rod(
      0xeb8d57,
      [x, 1.015, -8.55],
      [x - (r - 0.023) * 0.912, 1.015 - (r - 0.023) * 0.407, -8.55],
      0.0025,
      5,
      x === 0.576 ? dial : 0.2
    )
    f.ball(brushed, x, 1.015, -8.55, 0.007, 0.007, 0.006, 6, 0.45)
  }
  for (let i = 0; i < 12; i++) {
    const x = -1.08 + i * 0.083
    f.box(brushed, x, 0.803, -8.699, 0.062, 0.022, 0.108, 0.47)
    f.box(i % 3 === 0 ? scarlet : seal, x, 0.834, -8.708, 0.044, 0.046, 0.048, 0.25)
    f.box(i % 4 ? 0x419668 : 0xef8029, x, 0.818, -8.808, 0.037, 0.031, 0.027, fluorescent)
  }
  for (const [x, y, z] of [
    [0.237, 0.87, -8.457],
    [0.946, 0.927, -8.448],
  ]) {
    f.box(lead, x, 0.798, -8.518, 0.14, 0.037, 0.148, 0.21)
    f.rod(brushed, [x, 0.81, -8.524], [x, y, z], 0.014, 8, 0.49)
    f.ball(seal, x, y, z, 0.034, 0.034, 0.034, 10, 0.28)
  }
  f.rod(nickel, [0.592, 0.022, -7.987], [0.592, 0.427, -7.987], 0.079, 10, 0.47)
  f.box(0x37302a, 0.593, 0.409, -8.038, 0.474, 0.092, 0.424, 0.19)
  f.box(0x43382e, 0.593, 0.715, -7.795, 0.455, 0.579, 0.084, 0.23)
  f.box(0x3c403e, 0, 2.119, -8.15, 2.722, 0.084, 1.255, 0.19)
  housing(f, lead, 0, 1.829, -8.818, 1.212, 0.233, -0.042, 0.029, 0.28)
  f.box(0x514f47, 0, 1.995, -8.815, 0.581, 0.162, 0.024, 0.18)
}

export function fittings() {
  const f = new Coach(),
    g = new Coach()
  floor(f)
  ceiling(f)
  partition(f, g)
  controls(f)
  for (const s of [-1, 1]) for (const bay of trainBenches) bench(f, g, s, bay.z, bay.places)
  return { body: f.finalize(), glass: g.finalize() }
}

/** Through distant windows only the broad forms, seat backs and straps
 * silhouette against the lamps. All moving doorways remain full size. */
export function distantFittings() {
  const f = new Coach(false)
  f.box(0x61594d, 0, -0.013, 0.012, 2.859, 0.026, 18.28, linoleum)
  f.box(cream, 0, 2.164, 0.93, 2.787, 0.065, 16.56, 0.18)
  f.box(enamel, 0, 0.544, -7.283, 2.838, 1.083, 0.091, 0.19)
  f.box(enamel, 0, 1.956, -7.283, 2.838, 0.286, 0.091, 0.19)
  f.box(verdigris, 0, 0.393, -8.796, 2.65, 0.78, 0.529, 0.19)
  f.box(lead, 0.581, 0.94, -8.719, 0.993, 0.332, 0.259, 0.26)
  f.box(lead, 0, 1.829, -8.833, 1.212, 0.233, 0.048, 0.29)
  for (const s of [-1, 1]) {
    f.box(enamel, s * 0.859, 1.442, -7.283, 1.119, 0.754, 0.092, 0.17)
    f.box(enamel, s * 1.325, 2.023, 0.93, 0.113, 0.154, 16.553, 0.17)
    f.box(0xffefd0, s * 0.712, 2.083, 0.904, 0.161, 0.048, 16.412, fluorescent)
    f.box(nickel, s * 0.835, 1.972, 0.862, 0.037, 0.036, 15.673, 0.57)
    for (const { z, places } of trainBenches) {
      const width = places * seatPitch
      f.box(enamel, s * 1.186, 0.245, z, 0.428, 0.216, width, 0.21)
      f.box(tobacco, s * 1.136, 0.41, z, 0.461, 0.097, width, 0.25)
      f.box(tobacco, s * 1.342, 0.649, z, 0.123, 0.427, width, 0.26)
      for (const a of [-1, 1]) {
        const end = z + a * (width * 0.5 + 0.039)
        f.box(nickel, s * 0.835, 1.001, end, 0.042, 1.99, 0.042, 0.65)
        f.box(brushed, s * 1.095, 1.176, end, 0.506, 0.031, 0.034, 0.53)
        f.box(enamel, s * 1.103, 0.429, end, 0.464, 0.351, 0.053, 0.27)
      }
    }
  }
  return f.finalize()
}

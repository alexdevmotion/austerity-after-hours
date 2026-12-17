import { Batch, surface, type Vec } from '../batch.ts'
import { lettering } from './masonry.ts'

// Original figure for the in-game press square. The bronze is modelled in
// human proportions, then cast at monumental scale on the granite pedestal.
const scale = 4.64,
  base = 7.39
const bronze = 0x5c6555,
  patina = 0x667869,
  shadow = 0x34433d,
  high = 0xa0936e
const face = 0x99805e,
  coat = 0x586952,
  shoe = 0x445047
const point = (x: number, y: number, z: number): Vec => [x * scale, base + y * scale, z * scale]
type Section = [height: number, x: number, z: number, rx: number, rz: number]

/** Offset cross sections let the weight shift from the heel across the
 * shoulders. Flat faces and changes of plane catch light on the cast. */
function casting(g: Batch, sections: Section[], tint: number, sides: number) {
  function loop([y, x, z, rx, rz]: Section) {
    return Array.from({ length: sides }, (_, i) => {
      const a = ((i + 0.5) * Math.PI * 2) / sides
      return point(x + Math.sin(a) * rx, y, z + Math.cos(a) * rz)
    })
  }
  let lower = loop(sections[0])
  for (let j = 1; j < sections.length; j++) {
    const upper = loop(sections[j])
    for (let i = 0; i < sides; i++) {
      const n = (i + 1) % sides
      g.quad(
        lower[i],
        lower[n],
        upper[n],
        upper[i],
        tint,
        undefined,
        0.8 + 0.17 * Math.cos((i + 1) * 1.61 - j * 0.36)
      )
    }
    lower = upper
  }
}

function bar(g: Batch, a: Vec, b: Vec, r: number, tint: number) {
  g.strut(point(...a), point(...b), r * scale, tint)
}
function block(g: Batch, p: Vec, w: number, h: number, d: number, tint: number) {
  g.box(...point(...p), w * scale, h * scale, d * scale, tint, true)
}

function workwear(g: Batch, near: boolean, n: number) {
  // One boot steps onto a stack of type. The other bears the weight.
  for (const s of [-1, 1]) {
    const x = s > 0 ? 0.177 : -0.208
    const z = s > 0 ? -0.102 : 0.169
    const y = s > 0 ? 0 : 0.146
    casting(
      g,
      [
        [y - 0.006, x, z + 0.056, 0, 0],
        [y, x, z + 0.056, 0.081, 0.165],
        [y + 0.033, x, z + 0.076, 0.089, 0.17],
        [y + 0.078, x, z + 0.071, 0.082, 0.158],
        [y + 0.112, x, z, 0.074, 0.089],
        [y + 0.177, x, z - 0.012, 0.067, 0.083],
      ],
      shoe,
      n
    )
    const knee = s > 0 ? 0.472 : 0.568,
      reach = s > 0 ? -0.067 : 0.263
    casting(
      g,
      [
        [y + 0.106, x, z, 0.103, 0.113],
        [y + 0.148, x, z, 0.092, 0.091],
        [y + 0.169, x, z, 0.106, 0.112],
        [knee - 0.11, x * 0.946, (z + reach) / 2, 0.098, 0.105],
        [knee - 0.029, x * 0.96, reach - 0.009, 0.093, 0.132],
        [knee, x * 0.92, reach, 0.111, 0.135],
        [knee + 0.067, x * 0.89, reach - 0.011, 0.104, 0.117],
        [0.832, x * 0.62, 0.018, 0.119, 0.146],
        [0.97, x * 0.58, -0.012, 0.12, 0.143],
      ],
      bronze,
      n
    )
    if (!near) continue
    for (const a of [-1, 1]) {
      bar(
        g,
        [x + 0.04 * a, y + 0.139, z + 0.105],
        [x * 0.96 + 0.028 * a, knee - 0.055, reach + 0.115],
        0.008,
        patina
      )
      bar(
        g,
        [x * 0.87 + 0.064 * a, knee + 0.041, reach + 0.099],
        [x * 0.62 + 0.047 * a, 0.887, 0.148],
        0.011,
        patina
      )
      bar(
        g,
        [x - 0.057, y + 0.07, z + 0.13 + 0.026 * a],
        [x + 0.059, y + 0.083, z + 0.126 + 0.031 * a],
        0.011,
        high
      )
    }
  }
  casting(
    g,
    [
      [0.821, 0, -0.013, 0.185, 0.126],
      [0.929, 0.003, -0.008, 0.216, 0.161],
      [1.01, 0, -0.01, 0.185, 0.132],
      [1.08, -0.003, -0.006, 0.178, 0.134],
      [1.232, -0.018, 0.001, 0.226, 0.155],
      [1.342, -0.034, 0.016, 0.249, 0.16],
      [1.435, -0.059, 0.024, 0.258, 0.139],
      [1.502, -0.064, 0.007, 0.173, 0.099],
      [1.527, -0.061, 0.012, 0.093, 0.074],
    ],
    coat,
    n + 2
  )
  casting(
    g,
    [
      [0.961, 0, -0.011, 0.218, 0.167],
      [1.014, 0, -0.011, 0.211, 0.157],
    ],
    shadow,
    n + 2
  )
  block(g, [0.012, 0.982, 0.153], 0.083, 0.048, 0.018, high)
  if (near) {
    block(g, [0.012, 0.982, 0.169], 0.051, 0.032, 0.006, shadow)
    for (const s of [-1, 1]) {
      const a = point(-0.052, 1.51, 0.086),
        b = point(-0.05 + s * 0.136, 1.48, 0.112)
      const c = point(-0.04 + s * 0.11, 1.343, 0.174),
        d = point(-0.04, 1.369, 0.178)
      g.quad(a, b, c, d, patina)
      bar(g, [-0.041, 1.371, 0.184], [-0.045 + s * 0.097, 1.341, 0.183], 0.009, high)
      bar(g, [s * 0.173 - 0.021, 1.064, 0.076], [s * 0.078 - 0.028, 1.132, 0.152], 0.01, patina)
    }
    block(g, [0.088, 1.268, 0.156], 0.115, 0.092, 0.022, patina)
    block(g, [0.088, 1.301, 0.171], 0.126, 0.013, 0.012, high)
    for (let i = 0; i < 5; i++)
      block(g, [-0.038 + i * 0.009, 1.31 - 0.063 * i, 0.175 - i * 0.009], 0.013, 0.015, 0.013, high)
  }
}

function portrait(g: Batch, near: boolean, n: number) {
  casting(
    g,
    [
      [1.431, -0.06, 0.02, 0.087, 0.088],
      [1.563, -0.068, 0.022, 0.068, 0.071],
      [1.589, -0.057, 0.069, 0.069, 0.079],
    ],
    bronze,
    n
  )
  casting(
    g,
    [
      [1.533, -0.058, 0.136, 0.021, 0.027],
      [1.567, -0.06, 0.088, 0.079, 0.095],
      [1.622, -0.064, 0.071, 0.104, 0.112],
      [1.679, -0.071, 0.054, 0.108, 0.118],
      [1.736, -0.075, 0.045, 0.099, 0.108],
      [1.769, -0.073, 0.043, 0.066, 0.079],
    ],
    face,
    n + 2
  )
  // Swept hair and the bill of a short work cap.
  casting(
    g,
    [
      [1.68, -0.076, 0.021, 0.108, 0.107],
      [1.718, -0.075, 0.025, 0.121, 0.137],
      [1.736, -0.078, 0.047, 0.131, 0.154],
      [1.773, -0.083, 0.038, 0.125, 0.141],
      [1.822, -0.069, 0.025, 0.079, 0.082],
      [1.838, -0.073, 0.017, 0, 0],
    ],
    shadow,
    n + 2
  )
  const peak = point(-0.079, 1.725, 0.243)
  for (const s of [-1, 1]) {
    const edge = point(-0.079 + s * 0.116, 1.72, 0.121)
    g.quad(peak, point(-0.081 + s * 0.079, 1.715, 0.222), edge, point(-0.079, 1.743, 0.112), bronze)
    if (!near) continue
    block(g, [-0.069 + s * 0.105, 1.624, 0.058], 0.023, 0.053, 0.041, face)
    bar(g, [-0.066 + s * 0.014, 1.665, 0.172], [-0.064 + s * 0.085, 1.664, 0.136], 0.011, high)
    bar(g, [-0.064 + s * 0.023, 1.651, 0.169], [-0.064 + s * 0.061, 1.654, 0.159], 0.008, shadow)
    g.quad(
      point(-0.066, 1.663, 0.164),
      point(-0.063 + s * 0.022, 1.617, 0.177),
      point(-0.063, 1.614, 0.211),
      point(-0.066, 1.663, 0.164),
      high
    )
  }
  if (near) {
    bar(g, [-0.091, 1.593, 0.182], [-0.034, 1.59, 0.182], 0.006, shadow)
    bar(g, [-0.077, 1.58, 0.186], [-0.041, 1.578, 0.187], 0.006, high)
  }
}

function edition(g: Batch, near: boolean, n: number) {
  // Raised arm grips the folded lower edge. The other hand protects a
  // second bundle tucked against the hip.
  casting(
    g,
    [
      [1.329, -0.208, 0.009, 0.093, 0.096],
      [1.451, -0.286, 0.011, 0.133, 0.123],
      [1.559, -0.413, 0.054, 0.135, 0.102],
      [1.589, -0.437, 0.061, 0.14, 0.116],
      [1.625, -0.465, 0.084, 0.144, 0.114],
    ],
    patina,
    n
  )
  casting(
    g,
    [
      [1.584, -0.447, 0.066, 0.132, 0.111],
      [1.618, -0.481, 0.089, 0.133, 0.106],
      [1.675, -0.537, 0.113, 0.087, 0.078],
      [1.745, -0.549, 0.146, 0.069, 0.068],
      [1.859, -0.553, 0.176, 0.045, 0.052],
      [1.924, -0.561, 0.181, 0.074, 0.061],
      [1.99, -0.561, 0.18, 0.041, 0.045],
    ],
    face,
    n
  )
  casting(
    g,
    [
      [1.069, 0.328, 0.017, 0.089, 0.094],
      [1.189, 0.294, 0.014, 0.096, 0.117],
      [1.237, 0.289, 0.007, 0.102, 0.107],
      [1.35, 0.221, 0.023, 0.112, 0.117],
      [1.423, 0.165, 0.016, 0.108, 0.104],
      [1.469, 0.144, 0.012, 0.053, 0.068],
    ],
    patina,
    n
  )
  casting(
    g,
    [
      [1.038, 0.311, 0.065, 0.092, 0.109],
      [1.119, 0.32, 0.021, 0.079, 0.101],
      [1.245, 0.289, 0.028, 0.079, 0.086],
    ],
    face,
    n
  )
  casting(
    g,
    [
      [0.957, 0.189, 0.201, 0.066, 0.062],
      [0.996, 0.199, 0.208, 0.072, 0.054],
      [1.052, 0.286, 0.149, 0.081, 0.083],
      [1.116, 0.346, 0.081, 0.074, 0.076],
    ],
    face,
    n
  )
  block(g, [0.191, 0.942, 0.184], 0.172, 0.259, 0.07, bronze)
  block(g, [0.167, 0.988, 0.237], 0.148, 0.074, 0.036, face)
  if (near)
    for (let i = 0; i < 4; i++) {
      const x = -0.611 + 0.029 * i
      bar(g, [x, 1.919, 0.233], [x, 1.974, 0.246], 0.013, high)
      bar(g, [0.113, 0.97 + i * 0.016, 0.257], [0.18, 0.973 + i * 0.016, 0.263], 0.007, high)
    }
  // The heading is cast into the metal. The free edge curls away from
  // the reader, and has a visible turn on the back of the sheet.
  block(g, [-0.43, 2.184, 0.169], 0.586, 0.503, 0.048, bronze)
  for (const s of [-1, 1]) {
    const x = -0.43 + s * 0.293
    const a = point(x, 1.937, 0.194),
      b = point(x, 2.436, 0.194)
    const c = point(x + s * 0.062, 2.416, 0.132),
      d = point(x + s * 0.061, 1.92, 0.109)
    g.quad(a, b, c, d, patina)
    bar(g, [x, 1.931, 0.192], [x, 2.432, 0.193], 0.009, high)
  }
  if (!near) return
  for (const x of [-0.589, -0.434, -0.264]) {
    for (let j = 0; j < 12; j++)
      block(g, [x, 2.318 - 0.029 * j, 0.141], j % 4 ? 0.132 : 0.096, 0.012, 0.014, patina)
  }
  block(g, [-0.43, 2.383, 0.141], 0.459, 0.034, 0.014, high)
  lettering(g, 'SCÎNTEIA', ...point(-0.43, 2.363, 0.205), 0.059 * scale, 0xe5bb71)
  g.surface = surface.canvas
  for (const y of [2.302, 2.413]) block(g, [-0.43, y, 0.201], 0.543, 0.008, 0.009, high)
  for (let j = -1; j < 2; j++)
    for (let i = 0; i < 14; i++) {
      const x = -0.43 + j * 0.184,
        y = 2.27 - i * 0.021
      if (!j && i < 6) continue
      block(g, [x, y, 0.199], i % 4 ? 0.142 : 0.11, 0.008, 0.011, i % 3 ? patina : high)
    }
  block(g, [-0.43, 2.229, 0.201], 0.137, 0.098, 0.012, shadow)
}

export function printer(g: Batch, near: boolean) {
  g.surface = surface.canvas
  g.box(0, 7.285, 0, 3.83, 0.21, 2.94, bronze)
  for (let i = 0; i < 3; i++) {
    block(g, [-0.206, 0.024 + i * 0.048, 0.185], 0.316, 0.047, 0.227, patina)
    block(g, [-0.204, 0.039 + i * 0.048, 0.185], 0.323, 0.006, 0.232, high)
  }
  const n = near ? 10 : 6
  workwear(g, near, n)
  portrait(g, near, n)
  edition(g, near, n)
}

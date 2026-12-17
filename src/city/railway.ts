import type * as T from 'three'
import { Batch, surface, type Vec } from './batch.ts'
import { lettering } from './capital/masonry.ts'

const tau = Math.PI * 2
const iron = 0x343338,
  cream = 0xe6dfc9,
  trim = 0xabb9b8,
  glass = 0x202c36,
  red = 0xad462d
const warm = 0xffdf88
export const trainDeck = 7.06
export const contactLevel = 12.56

function disc(g: Batch, x: number, y: number, z: number, r: number, tint: number, edge: number, n = 12) {
  const pt = (i: number, r: number): Vec => [x + Math.cos((i * tau) / n) * r, y + Math.sin((i * tau) / n) * r, z]
  const center: Vec = [x, y, z]
  for (let i = 0; i < n; i++) {
    const p = pt(i, 0.862 * r),
      q = pt(i + 1, 0.862 * r)
    g.quad(pt(i, r), pt(i + 1, r), q, p, edge)
    g.quad(p, q, center, center, tint)
  }
}

// The locomotive has three axles on each bogie and round engine-room
// windows. Keep the 19.80 m buffer spacing when coupling the consist.
function bogies(g: Batch, half: number, motor: boolean) {
  g.surface = surface.metal
  const r = motor ? 0.625 : 0.51
  g.box(0, 1.036, 0, 2 * half - 0.52, 0.39, 2.84, iron, true)
  for (const s of [-1, 1]) {
    const x = (half - (motor ? 4.186 : 2.41)) * s
    g.box(x, 0.737, 0, motor ? 5.62 : 3.72, 0.682, 1.23, 0x2b2c2a, true)
    for (const k of motor ? [-2.175, 0, 2.175] : [-1.137, 1.137]) {
      for (const wing of [-1, 1]) {
        disc(g, x + k, r, wing * 0.72, r, 0x302721, 0x736b65)
        g.box(x + k, r, wing * 0.94, 0.303, 0.28, 0.466, iron)
      }
    }
    for (const wing of [-1, 1]) {
      g.box(x, 0.842, wing * 1.244, motor ? 5.71 : 3.74, 0.184, 0.159, 0x4a4b49)
      if (!motor) continue
      for (const i of [-1, 1]) {
        for (let j = 0; j < 4; j++)
          g.box(x + i * 1.084, 0.578 + j * 0.101, wing * 1.337, 0.547, 0.067, 0.117, j % 2 ? 0x9c8b74 : iron)
      }
    }
    g.box(s * (half - 0.242), 0.989, 0, 0.49, 0.219, 0.418, iron, true)
  }
}

function nose(g: Batch, end: number, colour: number) {
  g.frame(0, 0, (end * Math.PI) / 2)
  g.surface = surface.canvas
  const outline = [
    [0, 9.43],
    [1.16, 9.319],
    [1.435, 9.111],
    [1.513, 8.64],
  ]
  const levels = [1.149, 1.509, 1.573, 2.305, 2.384, 2.574, 3.546, 3.635, 3.83, 4.118]
  const paint = [colour, cream, trim, cream, colour, trim, colour, cream, trim]
  for (const s of [-1, 1]) {
    const at = (i: number, y: number): Vec => [
      s * outline[i][0] * (y > 3.64 ? 0.98 : 1),
      y,
      outline[i][1] - Math.max(0, y - 2.67) * 0.181,
    ]
    for (let i = 0; i + 1 < outline.length; i++)
      for (let j = 0; j < paint.length; j++) {
        const lo = levels[j],
          hi = levels[j + 1]
        g.quad(at(i, lo), at(i + 1, lo), at(i + 1, hi), at(i, hi), paint[j])
      }
    g.quad(at(0, 4.118), at(1, 4.118), at(2, 4.118), at(3, 4.118), trim)
    const pane = (x: number, y: number): Vec => [x * s, y, 9.456 - 0.096 * x - Math.max(0, y - 2.67) * 0.18]
    g.quad(pane(0.058, 2.671), pane(1.088, 2.671), pane(1.067, 3.46), pane(0.058, 3.46), glass)
    g.strut(pane(0.22, 2.759), pane(0.894, 3.483), 0.022, iron)
    g.box(s * 0.819, 0.936, 9.606, 0.474, 0.286, 0.48, iron, true)
    g.box(s * 0.829, 0.963, 9.871, 0.531, 0.356, 0.058, 0x232227, true)
    g.box(s * 0.924, 1.981, 9.367, 0.431, 0.461, 0.226, iron)
    if (end < 0) g.surface = surface.light
    disc(g, s * 0.924, 1.981, 9.488, 0.203, end < 0 ? warm : 0x682b1f, trim)
    g.surface = surface.canvas
  }
  g.box(0, 1.138, 9.33, 2.631, 0.523, 0.312, red, true)
  g.box(0, 1.972, 9.469, 1.042, 0.243, 0.059, iron)
  lettering(g, '060 EA', 0, 1.978, 9.505, 0.139, cream)
  g.box(0, 3.995, 9.181, 0.472, 0.417, 0.218, iron)
  if (end < 0) g.surface = surface.light
  disc(g, 0, 3.993, 9.309, 0.212, end < 0 ? warm : iron, trim)
  g.surface = surface.canvas
}

function pickup(g: Batch, x: number, raised: boolean) {
  const height = raised ? contactLevel - trainDeck - 0.025 : 4.418
  const turn = raised ? -1 : 1
  const arm = x + turn * (raised ? 1.06 : 1.168)
  const half = (height + 4.19) * 0.5
  g.surface = surface.metal
  for (const s of [-1, 1]) {
    g.box(x, 4.118, s * 0.536, 1.27, 0.133, 0.235, iron)
    g.strut([x, 4.18, s * 0.47], [arm, half, s * 0.409], 0.049, 0x804332)
    g.strut([arm, half, s * 0.409], [x, height - 0.025, s * 0.31], 0.043, 0x804332)
  }
  g.box(arm, half, 0, 0.094, 0.084, 0.962, iron)
  g.box(x, height, 0, 0.187, 0.055, 2.126, trim)
}

function locomotive(g: Batch, colour: number) {
  bogies(g, 9.9, true)
  g.surface = surface.canvas
  g.box(0, 2.302, 0, 17.29, 2.443, 3.013, trim)
  g.box(0, 1.309, 0, 17.31, 0.426, 3.034, colour)
  g.box(0, 1.536, 0, 17.321, 0.069, 3.049, cream)
  g.box(0, 2.342, 0, 17.312, 0.077, 3.049, cream)
  g.box(0, 2.478, 0, 17.31, 0.193, 3.034, colour)
  g.box(0, 3.589, 0, 17.31, 0.092, 3.01, colour)
  g.box(0, 3.737, 0, 17.33, 0.202, 3.007, cream)
  g.box(0, 3.942, 0, 17.056, 0.348, 2.936, trim)
  g.box(0, 4.161, 0, 6.12, 0.183, 2.312, iron)
  for (const s of [-1, 1]) {
    nose(g, s, colour)
    g.frame(0, 0, s === 1 ? 0 : Math.PI)
    for (const x of [-6.31, -3.12, 0, 3.12, 6.31]) {
      disc(g, x, 3.021, 1.532, 0.339, glass, iron)
      if (Math.abs(x) < 6) continue
      g.box(x, 3.421, 1.521, 0.973, 0.057, 0.048, iron)
      for (const side of [-1, 1]) g.box(x + side * 0.483, 2.474, 1.53, 0.042, 1.936, 0.064, iron)
      for (const y of [0.643, 0.854, 1.063]) g.box(x, y, 1.484, 0.794, 0.072, 0.296, trim)
    }
    for (const k of [-1, 1]) {
      g.box(8.013 * k, 3.054, 1.515, 1.022, 0.694, 0.047, glass)
      g.box(8.017 * k, 3.432, 1.523, 1.148, 0.06, 0.062, iron)
      g.box(8.082 * k, 3.013, 1.557, 0.039, 0.748, 0.064, cream)
    }
    lettering(g, 'C F R', 0, 1.96, 1.545, 0.406, iron)
    pickup(g, 5.96, s > 0)
  }
}

function carriage(g: Batch, length: number, coach: boolean, index: number) {
  const wagon = index % 2 ? 0x863e30 : 0x666653
  const half = length * 0.5
  bogies(g, half, false)
  g.surface = coach ? surface.canvas : surface.metal
  g.box(0, 2.346, 0, length - 0.731, 2.468, 2.972, coach ? 0x365679 : wagon)
  g.box(0, 3.662, 0, length - 0.677, 0.196, 2.866, 0x81796a)
  g.box(0, 3.83, 0, length - 0.97, 0.153, 2.292, trim)
  if (coach) {
    g.box(0, 2.714, 0, length - 0.691, 1.293, 2.993, cream)
    g.box(0, 1.554, 0, length - 0.693, 0.091, 3.014, trim)
    for (let k = -4; k <= 4; k++) {
      const x = k * 1.746
      const light = (k + index * 3) % 4 !== 0
      g.surface = light ? surface.light : surface.canvas
      g.box(x, 2.769, 0, 1.217, 0.807, 3.012, light ? 0xd4a164 : glass)
      g.surface = surface.canvas
      g.box(x, 2.941, 0, 1.217, 0.061, 3.038, iron)
      g.box(x, 2.762, 0, 0.061, 0.814, 3.039, iron)
    }
    for (const s of [-1, 1]) {
      g.box(s * (half - 0.932), 2.18, 0, 0.973, 2.07, 3.019, 0x536f83)
      g.box(s * (half - 0.932), 2.769, 0, 0.614, 0.82, 3.048, glass)
      g.box(s * (half - 0.18), 2.04, 0, 0.344, 1.944, 1.43, iron)
    }
  } else {
    for (let k = -3; k <= 3; k++) g.box(k * 1.954, 2.351, 0, 0.144, 2.438, 3.071, 0x4f4136)
    for (const s of [-1, 1]) {
      g.strut([s * 2, 0.994, 1.534], [s * 5.86, 3.556, 1.534], 0.079, iron)
      g.strut([s * 2, 0.994, -1.534], [s * 5.86, 3.556, -1.534], 0.079, iron)
      g.box(0, 2.366, s * 1.544, 3.519, 2.157, 0.143, wagon)
      g.box(0, 2.376, s * 1.62, 0.083, 2.173, 0.063, iron)
      g.box(s * 4.227, 1.767, s * 1.525, 0.912, 0.633, 0.041, cream)
    }
  }
}

export function train(scene: T.Scene, material: T.Material, local: boolean) {
  const g = new Batch()
  locomotive(g, local ? 0x325d8c : 0xa54435)
  const length = local ? 19.68 : 14.42
  for (let i = 0; i < (local ? 3 : 5); i++) {
    g.frame(9.9 + (i + 0.5) * length, 0)
    carriage(g, length, local, i)
  }
  const mesh = g.emit(scene, material, local ? 'Accelerat' : 'Marfar')
  mesh.rotation.y = local ? -Math.PI / 2 : Math.PI / 2
  return mesh
}

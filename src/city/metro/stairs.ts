import { stairBank } from '../../metro-stops.ts'
import { Batch } from '../batch.ts'
import { finish, iron, nickel, charcoal, light, type Lining } from './palette.ts'
import { print } from './printing.ts'

const base = stairBank.z - stairBank.d * 0.5
const run = 0.291,
  rise = 0.16
const mechanicalStart = base + 0.851
export const escalator = { rise, run, total: 37 * rise }

function slope(
  g: Batch,
  x: number,
  w: number,
  z: number,
  to: number,
  y: number,
  top: number,
  h: number,
  tint: number
) {
  const u = x - w / 2,
    v = x + w / 2
  g.quad([u, y, z], [v, y, z], [v, y + top, to], [u, y + top, to], tint)
  for (const a of [u, v]) g.quad([a, y - h, z], [a, y, z], [a, y + top, to], [a, y + top - h, to], tint)
  g.quad([u, y - h, z], [v, y - h, z], [v, y, z], [u, y, z], tint)
}

function escalators(g: Batch, end: number, steps: number) {
  const top = escalator.total
  g.surface = finish.metal
  g.box(0, 0.026, base + 0.436, 4.569, 0.052, 0.927, 0x646563)
  const start = mechanicalStart
  for (const x of [-1.471, 0, 1.471]) {
    const a = x - 0.59,
      b = x + 0.59
    g.surface = finish.tread
    // An extra tread enters below the sill on each cycle. Motion and
    // flattening at the comb plates happen in the vertex shader.
    for (let i = -1; i < steps + 1; i++) {
      const z = start + i * run
      const y = rise * (i + 1)
      g.quad([a, y - rise, z], [b, y - rise, z], [b, y, z], [a, y, z], 0x383c3e)
      g.quad([a, y, z], [b, y, z], [b, y, z + run], [a, y, z + run], 0x777975)
      g.quad([a, y + 0.006, z], [b, y + 0.006, z], [b, y + 0.006, z + 0.023], [a, y + 0.006, z + 0.023], 0xc6ab64)
    }
    g.surface = finish.metal
    g.box(x, 0.052, base + 0.299, 1.149, 0.014, 0.277, nickel)
  }
  for (const x of [-2.207, -0.736, 0.736, 2.207]) {
    g.surface = finish.metal
    slope(g, x, 0.309, start, end, 0.913, top, 1.163, nickel)
    if (Math.abs(x) > 2) {
      const edge = x + Math.sign(x) * 0.152
      g.surface = finish.marble
      g.quad([edge, 0, start], [edge, 0, end], [edge, top, end], [edge, 0, start], 0xb8a886)
      g.surface = finish.metal
    }
    slope(g, x, 0.321, start, end, 0.336, top, 0.228, 0x646865)
    g.box(x, 0.449, base + 0.643, 0.319, 0.898, 0.536, 0x8e8d81, true)
    g.box(x, 0.329, base + 0.288, 0.31, 0.644, 0.207, 0x838579)
    g.box(x, 0.126, base + 0.484, 0.343, 0.193, 0.605, iron)
    g.box(x, top + 0.474, end + 0.459, 0.326, 0.918, 0.962, nickel)
    g.surface = finish.rubber
    for (const s of [-1, 1]) {
      const u = x + s * 0.093
      slope(g, u, 0.107, start, end, 0.964, top, 0.091, charcoal)
      g.box(u, 0.921, base + 0.658, 0.107, 0.079, 0.454, charcoal)
      g.box(u, top + 0.907, end + 0.453, 0.106, 0.096, 0.931, charcoal)
      let last: [number, number, number] = [u, 0.922, base + 0.45]
      for (let j = 1; j <= 7; j++) {
        const a = (j * Math.PI) / 7
        const next: [number, number, number] = [u, 0.612 + 0.31 * Math.cos(a), base + 0.45 - 0.295 * Math.sin(a)]
        g.strut(last, next, 0.05, charcoal)
        last = next
      }
    }
    g.surface = finish.signal
    g.box(x, 0.401, base + 0.177, 0.088, 0.088, 0.035, x === -0.736 ? 0xc62115 : 0x34b756)
  }
}

function stoneSteps(g: Batch, l: Lining, index: number, steps: number, start: number, end: number) {
  const top = steps * rise
  for (let i = 0; i < steps; i++) {
    const z = start + run * (i + 0.5),
      y = (i + 1) * rise
    g.surface = finish.granite
    g.box(0, y / 2, z, 4.516, y, run, l.floor)
    g.surface = finish.metal
    g.box(0, y - 0.021, z - 0.128, 4.512, 0.048, 0.036, 0x584d43)
  }
  for (const s of [-1, 1]) {
    g.surface = finish.marble
    const u = s * 2.294
    const tint = index === 3 ? 0xc29845 : l.column
    slope(g, u, 0.171, start, end, 0.921, top, 0.975, tint)
    for (const x of [u - 0.084, u + 0.084])
      g.quad([x, 0, start], [x, 0, end], [x, top, end], [x, rise, start], l.wall)
    g.surface = finish.metal
    slope(g, u, 0.098, start, end, 1.084, top, 0.068, nickel)
    for (let i = 0; i <= steps; i += 3) g.box(u, 0.991 + rise * i, start + i * run, 0.048, 0.159, 0.059, nickel)
  }
  if (index !== 1) {
    g.surface = finish.metal
    slope(g, 0, 0.071, start, end, 1.089, top, 0.076, nickel)
    for (let i = 0; i < steps; i += 3) g.box(0, 0.589 + rise * i, start + i * run, 0.05, 0.937, 0.061, iron)
  }
}

function upperHall(g: Batch, l: Lining, index: number, top: number, end: number) {
  const broad = index === 1
  const y = top + 3.475
  const width = broad ? 16.27 : 5.313
  const size = broad ? 22.29 : 17.2
  const door = 56.905
  g.surface = finish.louvres
  g.box(0, y + 0.116, 57 - size * 0.5, width, 0.233, size, l.upper, true)
  g.surface = finish.marble
  g.box(0, top + 1.85, 56.984, width, 3.728, 0.134, l.wall)
  g.box(0, top - 0.12, (57 + end) * 0.5, width, 0.249, 57 - end + 0.108, l.floor, true)
  g.box(0, (top - 0.256) * 0.5, (57 + end) * 0.5, 4.589, top - 0.238, 57 - end - 0.014, l.base)
  if (!broad) {
    const high = y - l.height
    g.box(0, (y + l.height) * 0.5, 39.914, 5.48, high + 0.152, 0.205, l.column)
    for (const s of [-1, 1]) {
      g.box(2.591 * s, (y + l.height) * 0.5, 48.5, 0.18, high + 0.041, 17.24, l.column)
      g.box(2.369 * s, top * 0.5 + 0.491, 55.639, 0.121, top + 0.983, 2.687, l.wall)
    }
  } else {
    // At Universitate the stair opens onto the circular return. The
    // balcony behind the curved face extends over both tracks.
    for (const s of [-1, 1]) {
      g.box(s * 5.263, top - 0.311, (42.396 + end) * 0.5, 5.781, 0.63, end - 42.391, l.column, true)
      g.box(s * 5.087, top + 0.041, 42.391, 5.322, 1.491, 0.235, 0xf0e8d4, true)
      g.box(s * 2.399, top + 0.117, (end + 42.391) * 0.5, 0.231, 1.351, end - 42.391, 0xded7c7, true)
      g.box(s * 2.399, top + 0.841, (end + 42.391) * 0.5, 0.123, 0.078, end - 42.391, nickel, true)
      g.box(s * 5.076, top + 0.821, 42.391, 5.338, 0.068, 0.134, nickel, true)
      g.surface = finish.topaz
      g.box(s * 3.47, top + 1.588, 51.439, 0.861, 3.611, 0.835, 0xc0ad9a, true)
    }
  }
  g.surface = finish.metal
  for (let j = 0; j < 5; j++) {
    const z = 55.41 - (j * (size - 2.41)) / 4
    g.box(0, y - 0.121, z, width - 0.314, 0.174, 0.307, iron, true)
    g.surface = finish.light
    g.box(0, y - 0.219, z, width - 0.676, 0.069, 0.189, light, true)
    g.surface = finish.metal
  }
  g.frame(0, door, Math.PI)
  g.surface = finish.metal
  g.box(0, top + 1.197, 0.081, 4.485, 2.414, 0.159, iron)
  for (const x of [-1.561, -0.523, 0.523, 1.561]) {
    g.surface = finish.glass
    g.box(x, top + 1.193, 0.183, 0.982, 2.284, 0.081, 0x536062)
    g.surface = finish.light
    g.box(x, top + 1.501, 0.229, 0.887, 1.479, 0.026, 0xffdfa1)
    g.surface = finish.metal
    g.box(x, top + 0.878, 0.269, 0.96, 0.091, 0.077, nickel)
    g.box(x - 0.32, top + 1.191, 0.314, 0.043, 0.561, 0.068, iron)
  }
  g.surface = finish.board
  g.panel(0, top + 2.812, 0.162, 2.561, 0.469, print.exit)
  g.frame(0, 0)
}

export function egress(g: Batch, l: Lining, index: number) {
  const count = index === 1 ? 27 : 37
  const start = index === 0 ? mechanicalStart : base
  const end = start + count * run
  upperHall(g, l, index, count * rise, end)
  if (index === 0) escalators(g, end, count)
  else stoneSteps(g, l, index, count, start, end)
  const y = 3.012
  g.frame(0, base, Math.PI)
  g.surface = finish.enamel
  g.box(0, y, 0.639, 2.931, 0.54, 0.144, 0x245d4e, true)
  const roof = count * rise + 3.475
  g.surface = finish.metal
  for (const x of [-1.143, 1.143]) g.box(x, (roof + y) * 0.5, 0.639, 0.04, roof - y, 0.048, nickel)
  g.surface = finish.board
  g.panel(0, y, 0.721, 2.886, 0.519, print.exit)
  g.frame(0, 0)
}

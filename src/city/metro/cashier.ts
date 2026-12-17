import { ticketBooth } from '../../metro-stops.ts'
import { Batch } from '../batch.ts'
import { turned } from '../estuary.ts'
import { finish, brass, charcoal, nickel, iron, light, paper, navy, ivory } from './palette.ts'
import { print } from './printing.ts'

const timber = 0x774632,
  ink = 0x253035,
  tray = 0x696963

function cupboard(g: Batch) {
  g.surface = finish.enamel
  g.box(0, 1.589, -1.082, 2.44, 1.382, 0.099, 0xb7af97)
  // Bundled subscription books and a shallow bank of wooden drawers.
  for (const s of [-1, 1]) {
    const x = s * 0.834
    g.box(x, 1.519, -0.844, 0.63, 1.188, 0.358, timber)
    for (let i = 0; i < 4; i++) {
      const y = 1.106 + i * 0.257
      g.box(x, y, -0.643, 0.552, 0.207, 0.064, 0x443329)
      if (i < 2) {
        g.box(x, y, -0.594, 0.516, 0.176, 0.041, 0x976143)
        g.box(x, y, -0.564, 0.198, 0.083, 0.029, brass)
        g.box(x, y, -0.542, 0.137, 0.049, 0.026, paper)
      } else {
        let start = x - 0.231
        for (let j = 0; j < 5; j++) {
          const w = 0.051 + ((j * 7 + i * 19 + s * 2) % 6) * 0.016
          g.box(
            start + w * 0.5,
            y - 0.018,
            -0.567,
            w - 0.006,
            0.157,
            0.109,
            [0x6a4832, 0xb3935e, 0x40525c, 0x874838, 0x485c5d][(j + i + s + 4) % 5]
          )
          g.box(start + w * 0.5, y + 0.022, -0.509, w * 0.67, 0.03, 0.01, ivory)
          start += w
        }
      }
    }
  }
  g.surface = finish.paper
  g.panel(0, 1.857, -1.017, 0.773, 0.63, print.month)
  g.surface = finish.metal
  g.box(0, 2.179, -1.001, 0.796, 0.038, 0.052, iron)
}

function equipment(g: Batch) {
  const y = 1.052
  // The slot and coin-return cup sit to the left of the open service
  // window. Its middle remains free for exchanges with the attendant.
  g.surface = finish.metal
  g.box(-0.935, 1.201, 1.045, 0.345, 0.298, 0.277, tray)
  g.box(-0.935, 1.223, 1.197, 0.253, 0.227, 0.044, nickel)
  g.box(-0.935, 1.277, 1.223, 0.139, 0.022, 0.018, ink)
  g.box(-0.935, 1.167, 1.224, 0.172, 0.051, 0.016, iron)
  g.box(-0.935, 1.145, 1.239, 0.19, 0.014, 0.033, brass)
  g.box(-0.935, 1.371, 1.013, 0.318, 0.041, 0.203, iron)
  g.box(-0.935, 1.395, 1.013, 0.271, 0.012, 0.124, charcoal)
  for (const dx of [-0.094, 0, 0.094]) {
    turned(
      g,
      -0.935 + dx,
      1.006,
      [
        [1.402, 0.029],
        [1.417, 0.029],
        [1.417, 0],
      ],
      brass,
      9
    )
  }
  for (const [x, z, height] of [
    [0.897, 1.081, 0.064],
    [1.089, 0.904, 0.019],
  ]) {
    g.surface = finish.enamel
    const cap = y + height
    g.box(x, y + 0.5 * height, z, 0.211, height, 0.118, ivory)
    g.box(x - 0.088, y + 0.5 * height, z, 0.037, height + 0.003, 0.121, 0x964230)
    g.surface = finish.paper
    g.quad(
      [x - 0.105, cap + 0.002, z + 0.06],
      [x + 0.105, cap + 0.002, z + 0.06],
      [x + 0.105, cap + 0.002, z - 0.06],
      [x - 0.105, cap + 0.002, z - 0.06],
      0xffffff,
      print.pass
    )
  }
  g.surface = finish.brass
  for (const [x, z, h] of [
    [0.811, 0.893, 0.043],
    [0.872, 0.902, 0.066],
    [0.753, 0.972, 0.012],
    [0.89, 0.948, 0.01],
  ]) {
    turned(
      g,
      x,
      z,
      [
        [y, 0.022],
        [y + h, 0.022],
        [y + h, 0],
      ],
      0xc9a257,
      8
    )
    if (h > 0.025)
      turned(
        g,
        x,
        z,
        [
          [y + h * 0.29, 0.0226],
          [y + h * 0.49, 0.0226],
        ],
        0x947d4d,
        8
      )
  }
  g.surface = finish.enamel
  g.box(1.086, 1.089, 1.121, 0.056, 0.072, 0.149, 0x685948)
  for (let i = 0; i < 4; i++)
    g.strut(
      [1.088, 1.105, 1.082],
      [1.124 - i * 0.027, 1.283 - i * 0.008, 1.109 - i * 0.021],
      0.006,
      i === 0 ? 0xaa3e33 : 0xc39857
    )
  // Bent-neck reading lamp, suspended beneath the fascia.
  g.surface = finish.brass
  g.strut([-0.88, 2.196, 0.481], [-0.815, 1.96, 0.572], 0.019, brass)
  g.strut([-0.815, 1.96, 0.572], [-0.66, 1.906, 0.669], 0.019, brass)
  g.surface = finish.enamel
  turned(
    g,
    -0.66,
    0.669,
    [
      [1.752, 0.128],
      [1.77, 0.144],
      [1.878, 0.075],
      [1.905, 0.027],
      [1.907, 0],
    ],
    0x356254,
    12
  )
  g.surface = finish.light
  turned(
    g,
    -0.66,
    0.669,
    [
      [1.746, 0.126],
      [1.736, 0.116],
      [1.731, 0],
    ],
    light
  )
}

export function cashier(g: Batch) {
  g.frame(0, ticketBooth.z)
  g.surface = finish.enamel
  g.box(0, 0.477, 0, 2.444, 0.954, 2.276, 0x274448)
  g.box(0, 0.075, 0, 2.51, 0.15, 2.302, iron)
  g.box(0, 0.963, 0, 2.51, 0.074, 2.314, timber)
  for (let j = 0; j < 19; j++) {
    const u = (j - 9) * 0.123
    g.box(u, 0.53, 1.147, 0.111, 0.749, 0.034, j % 3 === 0 ? 0x86543d : timber)
  }
  g.surface = finish.granite
  g.box(0, 1.01, 0.955, 2.592, 0.084, 0.631, 0xc0ad8e, true)
  g.box(0, 1.01, -0.84, 2.55, 0.085, 0.594, 0xb1a78e)
  g.surface = finish.brass
  g.box(0, 0.991, 1.274, 2.598, 0.039, 0.018, brass)
  g.box(0, 0.502, 1.19, 2.105, 0.328, 0.04, brass)
  g.surface = finish.paper
  g.surface = finish.board
  g.panel(0, 0.501, 1.218, 2.069, 0.289, print.property)
  cupboard(g)
  equipment(g)
  for (const s of [-1, 1]) {
    g.frame(s * 1.186, ticketBooth.z, (s * Math.PI) / 2)
    g.surface = finish.metal
    for (const x of [-1.093, 0.0, 1.093]) {
      g.box(x, 1.612, 0, 0.078, 1.419, 0.099, nickel)
      g.box(x, 1.122, 0, 0.103, 0.119, 0.119, brass)
    }
    for (const y of [1, 2.004, 2.221]) {
      g.box(0, y, -0.022, 2.249, 0.063, 0.133, nickel)
    }
    g.surface = finish.glass
    g.box(0, 1.611, -0.069, 2.113, 1.166, 0.038, 0x567078)
    g.surface = finish.enamel
    for (let i = 0; i < 2; i++) {
      const x = (i - 0.5) * 1.087
      g.box(x, 1.492, 0.028, 0.82, 0.863, 0.083, 0x664a31)
      g.surface = finish.paper
      g.panel(x, 1.492, 0.079, 0.757, 0.811, i === 0 ? print.anniversary : print.theatre)
    }
    g.frame(0, ticketBooth.z)
    const x = 0.476 * s
    g.surface = finish.metal
    g.box(x, 1.635, 1.068, 0.046, 1.195, 0.078, nickel)
    g.box(0.839 * s, 1.418, 1.068, 0.694, 0.041, 0.085, nickel)
    g.surface = finish.enamel
    g.box(0.832 * s, 1.781, 1.041, 0.576, 0.692, 0.061, timber)
    g.surface = finish.paper
    g.panel(0.832 * s, 1.781, 1.077, 0.511, 0.631, s > 0 ? print.notice : print.fare)
  }
  g.frame(0, ticketBooth.z, Math.PI)
  g.surface = finish.enamel
  g.box(0, 1.497, 1.142, 1.041, 1.385, 0.102, timber)
  g.surface = finish.paper
  g.panel(0, 1.497, 1.198, 0.96, 1.316, print.map)
  g.frame(0, ticketBooth.z)
  g.surface = finish.metal
  g.box(0, 2.145, 1.067, 2.329, 0.046, 0.078, nickel)
  g.surface = finish.enamel
  g.box(0, 2.484, 0, 2.773, 0.556, 2.466, navy, true)
  g.surface = finish.brass
  for (const y of [2.782, 2.203]) g.box(0, y, 0, 2.827, 0.045, 2.535, brass, true)
  g.surface = finish.light
  for (const z of [0.817, -0.749]) g.box(0, 2.17, z, 1.795, 0.037, 0.13, light, true)
  for (const a of [0, Math.PI]) {
    g.frame(0, ticketBooth.z, a)
    g.surface = finish.board
    g.panel(0, 2.49, 1.242, 2.699, 0.472, print.tickets)
  }
  for (const s of [-1, 1]) {
    g.frame(0, ticketBooth.z, s * Math.PI * 0.5)
    g.panel(0, 2.49, 1.392, 1.624, 0.431, print.badge)
  }
  g.frame(0, 0)
}

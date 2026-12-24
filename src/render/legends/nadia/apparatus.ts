import { apparatus, beam, floor, mat, mats } from '../../../legends/nadia/places.ts'
import { stuff, type Craft, type Vec } from './craft.ts'
import { ridge, south } from './room.ts'

const royal = 0x24508f,
  navy = 0x1d3a69,
  canvas = 0xe2dcc9,
  piping = 0x8ea2c0,
  ash = 0xc39a63,
  steel = 0xc9cdcc,
  cast = 0x3d4a4c
const top = floor + mat

/** A stitched mat: piped edges, a seam through the middle, two webbing grips. */
function pad(c: Craft, x: number, z: number, w: number, d: number, h: number, color = royal, y = floor) {
  c.of(stuff.vinyl, 0.4)
  c.box(x, y + h / 2, z, w - 0.012, h, d - 0.012, color, 'b', Math.min(0.03, h * 0.3))
  c.of(stuff.cloth, 0)
  for (const s of [-1, 1]) {
    // Wide enough to stay a line from the far end of the hall.
    c.box(x, y + h, z + s * (d / 2 - 0.05), w - 0.08, 0.004, 0.034, piping, 'blrfk')
    c.box(x + s * (w / 2 - 0.05), y + h, z, 0.034, 0.004, d - 0.12, piping, 'blrfk')
    if (h > 0.07) c.box(x + s * w * 0.24, y + h * 0.5, z + d / 2, 0.16, 0.035, 0.012, canvas, 'k', 0.004)
  }
}

export function balance(c: Craft) {
  const { x, z, half } = beam
  // Landing mats, two deep past the end where the dismounts come down.
  const length = mats.x1 - mats.x0,
    depth = mats.z1 - mats.z0
  const n = 5
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1])
      pad(
        c,
        mats.x0 + ((i + 0.5) * length) / n,
        z + (s * depth) / 4,
        length / n,
        depth / 2,
        mat,
        i % 2 ? royal : 0x2a5a9d
      )
  // The beam: a steel box under foam and sand-coloured suede.
  c.of(stuff.suede, 0.03)
  const t = beam.top
  c.box(x, t - 0.026, z, half * 2, 0.052, beam.width, 0xc8a878, 'b', 0.011)
  c.box(x, t - 0.091, z, half * 2, 0.08, beam.width + 0.004, 0xb08650, 't', 0.012, 0.86)
  c.of(stuff.paint, 0.45)
  c.box(x, t - 0.142, z, half * 2 - 0.2, 0.03, 0.07, 0x8f9694, 't', 0.006, 0.7)
  for (const s of [-1, 1]) {
    c.of(stuff.suede, 0.03)
    c.box(x + s * (half - 0.003), t - 0.067, z, 0.012, 0.128, 0.098, 0xa87d4b, '', 0.004)
    // One telescopic post on a splayed foot at either end.
    const px = x + s * 1.82
    c.of(stuff.paint, 0.5)
    c.box(px, t - 0.2, z, 0.3, 0.09, 0.12, 0x2d5a8f, '', 0.012)
    c.box(px, 0.62, z, 0.11, 0.86, 0.11, 0x2d5a8f, 't', 0.012)
    c.of(stuff.chrome, 0.8)
    c.box(px, 1.0, z, 0.078, 0.2, 0.078, steel, 'tb', 0.008)
    c.bar([px + 0.05 * s, 0.86, z], [px + 0.12 * s, 0.86, z], 0.013, steel, 8)
    c.bar([px + 0.12 * s, 0.8, z], [px + 0.12 * s, 0.92, z], 0.009, steel, 6)
    c.of(stuff.paint, 0.5)
    for (const f of [-1, 1]) {
      c.tube(
        [
          [px, 0.36, z],
          [px, 0.2, z + f * 0.32],
          [px, top + 0.03, z + f * 0.62],
        ],
        0.034,
        0x2d5a8f,
        10
      )
      c.of(stuff.vinyl, 0.2)
      c.lathe(
        px,
        z + f * 0.62,
        [
          [top, 0.07],
          [top + 0.025, 0.07],
          [top + 0.045, 0.05],
          [top + 0.05, 0],
        ],
        0x20272a,
        12
      )
      c.of(stuff.paint, 0.5)
    }
    c.tube(
      [
        [px, 0.24, z],
        [px + s * 0.3, top + 0.03, z],
      ],
      0.028,
      0x2d5a8f,
      8
    )
  }
  c.of(stuff.paint, 0.5)
  c.box(x, 0.33, z, 3.6, 0.05, 0.05, 0x2d5a8f, '', 0.008)
}

function bars(c: Craft) {
  const { x, z } = apparatus.bars
  pad(c, x + 1.7, z, 3.4, 2.6, 0.1, navy)
  pad(c, x - 1.7, z, 3.4, 2.6, 0.1, navy)
  const rail = (px: number, y: number) => {
    c.of(stuff.wood, 0.5)
    c.tube(
      [
        [px, y, z - 1.2],
        [px, y + 0.004, z - 0.6],
        [px, y - 0.006, z],
        [px, y + 0.004, z + 0.6],
        [px, y, z + 1.2],
      ],
      0.021,
      0xd9b47c,
      12
    )
    for (const s of [-1, 1]) {
      const pz = z + s * 1.24
      c.of(stuff.paint, 0.5)
      c.lathe(
        px,
        pz,
        [
          [floor, 0.19],
          [floor + 0.02, 0.19],
          [floor + 0.05, 0.05],
          [1.3, 0.04],
        ],
        0x2d5a8f,
        12
      )
      c.of(stuff.chrome, 0.8)
      c.lathe(
        px,
        pz,
        [
          [1.3, 0.03],
          [y + 0.05, 0.028],
          [y + 0.09, 0],
        ],
        steel,
        10
      )
      c.box(px, y, z + s * 1.2, 0.07, 0.07, 0.09, steel, '', 0.012)
      // Guy wires, with a turnbuckle the caretaker tightens by ear.
      const fx = px + (px > x ? 2.4 : -2.4)
      c.bar([px, y, pz], [fx, floor + 0.05, z + s * 2.1], 0.006, 0x9ba3a3, 4)
      c.bar(
        [fx * 0.88 + px * 0.12, 0.12 * y + 0.06, z + s * 1.997],
        [fx * 0.8 + px * 0.2, 0.2 * y, z + s * 1.93],
        0.017,
        steel,
        6
      )
      c.of(stuff.paint, 0.4)
      c.box(fx, floor + 0.03, z + s * 2.1, 0.22, 0.05, 0.16, cast, 'b', 0.01)
    }
  }
  rail(x - 0.72, 1.62)
  rail(x + 0.72, 2.42)
}

function vault(c: Craft) {
  const { x, z } = apparatus.vault
  c.of(stuff.cloth, 0)
  c.box(x - 13, floor + 0.006, z, 23, 0.014, 1, 0x6f2b2a, 'b')
  c.of(stuff.paint, 0.1)
  for (let i = 0; i < 12; i++) c.box(x - 23.5 + i * 2, floor + 0.0145, z + 0.42, 0.04, 0.004, 0.12, 0xe7dfca, 'b')
  // Horse, crossways to the run.
  c.at(x, 0, z, 0)
  c.of(stuff.vinyl, 0.35)
  const long = 0.8
  c.sheet(
    14,
    10,
    (u, v) => {
      const t = u * Math.PI * 2,
        s = v * 2 - 1
      const end = Math.sqrt(Math.max(0, 1 - Math.abs(s) ** 7))
      const r = Math.abs(Math.cos(t)) ** 0.75 * Math.sign(Math.cos(t))
      return [Math.sin(t) * 0.18 * end, 1.13 + r * 0.14 * end, -s * long]
    },
    0x8a5a33,
    (u) => 0.72 + 0.28 * Math.max(0, Math.cos(u * Math.PI * 2))
  )
  c.of(stuff.paint, 0.5)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      c.tube(
        [
          [t * 0.1, 1.05, s * 0.55],
          [t * 0.34, floor + 0.04, s * 0.72],
        ],
        0.03,
        0x2d5a8f,
        9
      )
      c.ball(t * 0.34, floor + 0.035, s * 0.72, 0.045, 0x20272a, 8, 0.8)
    }
  c.at()
  pad(c, x + 1.7, z, 2.4, 2, 0.2, royal)
  pad(c, x + 4, z, 2.2, 2, 0.2, 0x2a5a9d)
  // Reuther board.
  c.of(stuff.wood, 0.45)
  c.sheet(
    8,
    10,
    (u, v) => [x - 0.62 - v * 1.2, floor + 0.21 - v * 0.15 - 0.03 * Math.sin(v * 3.1), z + 0.3 - u * 0.6],
    ash
  )
  c.sheet(
    8,
    10,
    (u, v) => [x - 0.62 - v * 1.2, floor + 0.19 - v * 0.15 - 0.03 * Math.sin(v * 3.1), z - 0.3 + u * 0.6],
    ash,
    0.5
  )
  c.box(x - 1.24, floor + 0.02, z, 1.26, 0.03, 0.62, 0x8d683c, 'b', 0.006)
  for (const s of [-1, 0, 1]) {
    c.of(stuff.chrome, 0.7)
    c.lathe(
      x - 0.78,
      z + s * 0.2,
      [
        [0.05, 0.03],
        [0.08, 0.038],
        [0.11, 0.03],
        [0.14, 0.038],
        [0.17, 0.03],
      ],
      0x9da5a5,
      8
    )
  }
}

/** Twelve metres of felt for the floor exercise, with its white border. */
function carpet(c: Craft) {
  const { x, z, w, d } = apparatus.carpet
  const y = floor + 0.028
  c.of(stuff.cloth, 0)
  c.box(x, floor + 0.013, z, w + 1.2, 0.026, d + 1.2, 0x5a6f7e, 'b', 0.01)
  c.box(x, y, z, w, 0.004, d, 0x93a6a3, 'blrfk')
  for (const s of [-1, 1]) {
    c.box(x, y + 0.003, z + s * (d / 2 - 0.05), w, 0.003, 0.1, 0xeee6d2, 'blrfk')
    c.box(x + s * (w / 2 - 0.05), y + 0.003, z, 0.1, 0.003, d, 0xeee6d2, 'blrfk')
  }
}

function chalk(c: Craft) {
  const { x, z } = apparatus.chalk
  c.of(stuff.paint, 0.4)
  for (let i = 0; i < 3; i++) {
    const t = i * 2.094 + 0.4
    c.tube(
      [
        [x, 0.62, z],
        [x + Math.sin(t) * 0.1, 0.4, z + Math.cos(t) * 0.1],
        [x + Math.sin(t) * 0.3, floor + 0.02, z + Math.cos(t) * 0.3],
      ],
      0.016,
      cast,
      8
    )
  }
  c.lathe(
    x,
    z,
    [
      [0.6, 0],
      [0.61, 0.17],
      [0.7, 0.25],
      [0.83, 0.29],
      [0.845, 0.3],
      [0.845, 0.28],
      [0.74, 0.22],
      [0.72, 0.12],
    ],
    0xd2d6d2,
    20
  )
  c.of(stuff.cloth, 0)
  c.sheet(
    16,
    5,
    (u, v) => {
      const t = u * Math.PI * 2,
        r = (1 - v) * 0.25
      return [
        x + Math.sin(t) * r,
        0.755 + 0.05 * v + 0.014 * Math.sin(t * 3 + v * 9) * (1 - v),
        z + Math.cos(t) * r,
      ]
    },
    0xf7f4ea
  )
  for (const [dx, dz, y] of [
    [0.07, 0.03, 0.81],
    [-0.06, 0.08, 0.8],
    [0.01, -0.09, 0.81],
  ])
    c.box(x + dx, y, z + dz, 0.09, 0.05, 0.06, 0xfbf9f2, '', 0.008)
  // It gets everywhere.
  c.of(stuff.cloth, 0)
  for (let i = 0; i < 16; i++) {
    const t = i * 2.4,
      r = 0.14 * Math.sqrt(i) + 0.06
    c.lathe(
      x + Math.sin(t) * r,
      z + Math.cos(t) * r,
      [
        [floor + 0.002, 0.02 + ((i * 7) % 5) * 0.012],
        [floor + 0.004, 0],
      ],
      0xe9e5d8,
      7
    )
  }
}

function piano(c: Craft) {
  const { x, z } = apparatus.piano
  // Keyboard on the west side, straight side to the windows, lid open to the hall.
  c.at(x, 0, z)
  const outline: [number, number][] = []
  const push = (px: number, pz: number) => outline.push([px, pz])
  push(-0.95, 0.74)
  push(-0.95, -0.74)
  push(0.72, -0.74)
  push(0.9, -0.68)
  push(0.98, -0.52)
  push(0.95, -0.34)
  push(0.8, -0.18)
  push(0.55, -0.04)
  push(0.3, 0.12)
  push(0.08, 0.34)
  push(-0.08, 0.56)
  push(-0.24, 0.7)
  push(-0.42, 0.74)
  const black = 0x15110f
  c.of(stuff.lacquer, 0.95)
  outline.reverse()
  c.slab(outline, 0.66, 1.0, black, false, false)
  // The rim is thin: line it, then lay the plate and strings inside.
  const inner = outline.map(([px, pz]) => [px * 0.965 + 0.004, pz * 0.955] as const)
  c.of(stuff.chrome, 0.6)
  c.slab(inner, 0.86, 0.9, 0xb98e42, false)
  for (let i = 0; i < 26; i++) {
    const pz = -0.62 + i * 0.047
    const end = i < 12 ? 0.86 - i * 0.02 : 0.62 - (i - 12) * 0.062
    c.bar([-0.55, 0.945, pz], [end, 0.945, pz - 0.05], 0.0022, 0xd9c79a, 3)
  }
  c.of(stuff.lacquer, 0.95)
  c.box(-0.62, 0.99, 0, 0.62, 0.03, 1.46, black, '', 0.008)
  // Lid, hinged on the window side and propped on its stick.
  const lift = 0.74
  const hinge = -0.76
  c.sheet(
    outline.length,
    1,
    (u, v) => {
      const [px, pz] = outline[Math.round(u * outline.length) % outline.length]
      const r = (pz - hinge) * 1.02
      return [
        px,
        1.02 + Math.sin(lift) * r + v * 0.022 * Math.cos(lift),
        hinge + Math.cos(lift) * r - v * 0.022 * Math.sin(lift),
      ]
    },
    black
  )
  const lid = (s: number) => {
    const at = ([px, pz]: readonly [number, number]): Vec => {
      const r = (pz - hinge) * 1.02
      return [px, 1.02 + Math.sin(lift) * r + s * 0.022, hinge + Math.cos(lift) * r - s * 0.022 * Math.sin(lift)]
    }
    const mid = at([0, -0.35])
    for (let i = 0; i < outline.length; i++) {
      const p = at(outline[i]),
        q = at(outline[(i + 1) % outline.length])
      if (s) c.quad(mid, p, q, mid, black)
      else c.quad(mid, q, p, mid, 0x2a1a12, 0.9)
    }
  }
  lid(0)
  lid(1)
  c.of(stuff.wood, 0.7)
  c.bar([-0.2, 0.99, 0.6], [-0.2, 1.84, 0.2], 0.013, 0x2a1a12, 8)
  // Key bed, keys, fallboard, desk with the one waltz.
  c.of(stuff.lacquer, 0.95)
  c.box(-1.06, 0.69, 0, 0.26, 0.06, 1.48, black, '', 0.01)
  for (const s of [-1, 1]) c.box(-1.06, 0.76, s * 0.69, 0.26, 0.12, 0.1, black, '', 0.02)
  c.box(-0.955, 0.8, 0, 0.03, 0.14, 1.3, black, '', 0.006)
  c.of(stuff.lacquer, 0.7)
  c.box(-1.06, 0.735, 0, 0.15, 0.022, 1.24, 0xf4eedd, 'b', 0.003)
  c.of(stuff.paint, 0.6)
  for (let i = 1; i < 52; i++) c.box(-1.06, 0.7465, -0.62 + (i * 1.24) / 52, 0.15, 0.002, 0.0016, 0x4a453b, 'b')
  for (let i = 0; i < 52; i++)
    if (![1, 4].includes(i % 7))
      c.box(-1.025, 0.753, -0.62 + ((i + 1) * 1.24) / 52, 0.09, 0.013, 0.011, 0x16110f, 'b', 0.002)
  c.of(stuff.lacquer, 0.9)
  c.box(-0.7, 1.12, 0, 0.02, 0.24, 0.62, black, '', 0.006)
  c.of(stuff.paint, 0.05)
  c.box(-0.72, 1.13, 0.1, 0.004, 0.27, 0.2, 0xf1ead6)
  c.box(-0.72, 1.13, -0.105, 0.004, 0.27, 0.2, 0xefe7d2)
  for (let i = 0; i < 7; i++)
    for (const s of [0.1, -0.105]) c.box(-0.7225, 1.03 + i * 0.032, s, 0.001, 0.004, 0.17, 0x5a5348)
  c.of(stuff.lacquer, 0.9)
  for (const [px, pz] of [
    [-0.82, 0.6],
    [-0.82, -0.6],
    [0.68, -0.48],
  ]) {
    c.lathe(
      px,
      pz,
      [
        [0.1, 0.035],
        [0.16, 0.05],
        [0.3, 0.038],
        [0.52, 0.06],
        [0.58, 0.075],
        [0.66, 0.08],
      ],
      black,
      12
    )
    c.of(stuff.chrome, 0.7)
    c.ball(px, floor + 0.04, pz, 0.036, 0xb98e42, 8)
    c.of(stuff.lacquer, 0.9)
  }
  c.box(-0.72, 0.36, 0, 0.05, 0.6, 0.18, black, '', 0.01)
  c.of(stuff.chrome, 0.8)
  for (const s of [-1, 0, 1]) c.box(-0.8, floor + 0.09, s * 0.06, 0.14, 0.012, 0.028, 0xc89d4c, '', 0.005)
  c.of(stuff.vinyl, 0.4)
  c.box(-1.5, 0.45, 0, 0.36, 0.07, 0.74, 0x3a2018, 'b', 0.025)
  c.of(stuff.lacquer, 0.8)
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      c.bar([-1.5 + s * 0.13, 0.42, t * 0.31], [-1.5 + s * 0.15, floor, t * 0.33], 0.02, black, 8)
  c.at()
}

function desk(c: Craft) {
  const { x, z, w, d } = apparatus.judges
  c.of(stuff.cloth, 0)
  const y = 0.76
  // Green baize to the floor, with real folds that die out where the corners are sewn.
  const sewn = (u: number) => Math.min(1, u * 16, (1 - u) * 16)
  c.sheet(
    60,
    4,
    (u, v) => {
      const fold = sewn(u) * v * (0.018 * Math.sin(u * 74) + 0.012 * Math.sin(u * 31 + 1))
      return [x + w / 2 - u * w, y - v * 0.68, z + d / 2 + 0.01 + fold]
    },
    0x468a69,
    (_, v) => 1 - 0.2 * v
  )
  c.sheet(
    60,
    4,
    (u, v) => [x - w / 2 + u * w, y - v * 0.4, z - d / 2 - 0.01 - 0.014 * v * sewn(u) * Math.sin(u * 70)],
    0x468a69,
    (_, v) => 1 - 0.2 * v
  )
  for (const s of [-1, 1])
    c.sheet(
      12,
      4,
      (u, v) => [
        x + s * (w / 2 + 0.012 * v * sewn(u) * Math.sin(u * 19)),
        y - v * 0.68,
        z - s * (d / 2 + 0.01) * (1 - 2 * u),
      ],
      0x468a69,
      (_, v) => 1 - 0.2 * v
    )
  c.box(x, y, z, w, 0.012, d, 0x356850, 'b', 0.004)
  c.of(stuff.paint, 0.05)
  for (const s of [-1, 0, 1]) {
    const px = x + s * 1.4
    c.box(px, y + 0.009, z + 0.06, 0.21, 0.004, 0.3, 0xf2ecda, 'b')
    c.box(px + 0.24, y + 0.009, z + 0.02, 0.15, 0.006, 0.21, 0xd9c9a2, 'b')
    c.bar([px + 0.06, y + 0.016, z + 0.1], [px - 0.02, y + 0.016, z + 0.22], 0.004, s ? 0x9c3b2c : 0x254d86, 5)
  }
  // Carafe, three glasses, a brass bell and a lamp for the winter.
  c.of(stuff.lacquer, 0.7)
  c.lathe(
    x + 0.72,
    z - 0.1,
    [
      [y, 0.055],
      [y + 0.02, 0.07],
      [y + 0.12, 0.066],
      [y + 0.18, 0.03],
      [y + 0.24, 0.026],
      [y + 0.26, 0.034],
    ],
    0x9fb8b4,
    14
  )
  for (const s of [-1, 0, 1])
    c.lathe(
      x + s * 1.4 - 0.28,
      z - 0.12,
      [
        [y, 0.026],
        [y + 0.1, 0.034],
        [y + 0.1, 0.031],
        [y + 0.02, 0.024],
      ],
      0xa9c4c0,
      12
    )
  c.of(stuff.chrome, 0.8)
  c.lathe(
    x - 0.72,
    z + 0.02,
    [
      [y, 0.05],
      [y + 0.012, 0.05],
      [y + 0.05, 0.036],
      [y + 0.066, 0.012],
      [y + 0.075, 0.014],
      [y + 0.085, 0],
    ],
    0xc89d4c,
    14
  )
  c.of(stuff.paint, 0.6)
  c.lathe(
    x + 1.95,
    z - 0.12,
    [
      [y, 0.09],
      [y + 0.02, 0.085],
      [y + 0.03, 0.012],
      [y + 0.34, 0.01],
    ],
    0x2a3d36,
    14
  )
  c.lathe(
    x + 1.95,
    z - 0.12,
    [
      [y + 0.3, 0.12],
      [y + 0.36, 0.1],
      [y + 0.42, 0.035],
      [y + 0.43, 0],
    ],
    0x2f6a4c,
    14
  )
}

function benches(c: Craft) {
  const { x, z, d } = apparatus.benches
  for (const [px, lift] of [
    [x + 0.42, 0],
    [x - 0.62, 0.0],
  ]) {
    c.of(stuff.wood, 0.45)
    c.box(px, 0.432 + lift, z, 0.27, 0.042, d, ash, '', 0.012)
    c.box(px, 0.3 + lift, z, 0.035, 0.09, d - 0.4, 0xa97b45, '', 0.006)
    for (const s of [-1, -0.33, 0.33, 1]) {
      c.box(px, 0.21, z + s * (d / 2 - 0.35), 0.2, 0.4, 0.05, 0xa97b45, 'b', 0.01)
      c.box(px, floor + 0.02, z + s * (d / 2 - 0.35), 0.34, 0.04, 0.07, 0x8d683c, 'b', 0.008)
    }
  }
}

/** Swedish wall bars along the south wall, two climbing ropes, a vaulting box. */
function walls(c: Craft) {
  for (let i = 0; i < 10; i++) {
    const px = 1076.4 + i * 1.02 + Math.floor(i / 5) * 0.9
    c.of(stuff.wood, 0.42)
    c.box(px - 0.5, 1.32, south - 0.09, 0.045, 2.6, 0.14, ash, 'b', 0.008)
    if (i % 5 === 4) c.box(px + 0.5, 1.32, south - 0.09, 0.045, 2.6, 0.14, ash, 'b', 0.008)
    for (let k = 0; k < 14; k++)
      c.bar(
        [px - 0.49, 0.22 + k * 0.178, south - (k === 13 ? 0.16 : 0.1)],
        [px + 0.49, 0.22 + k * 0.178, south - (k === 13 ? 0.16 : 0.1)],
        0.018,
        0xcfa468,
        7
      )
  }
  c.of(stuff.cloth, 0)
  for (const px of [1091.2, 1092.6]) {
    c.tube(
      Array.from(
        { length: 12 },
        (_, i) => [px + 0.02 * Math.sin(i), 0.55 + ((ridge - 1.2) * i) / 11, -286.2] as Vec
      ),
      (t) => (t < 0.05 ? 0.034 : 0.019),
      0xb9975e,
      8
    )
    c.ball(px, 0.55, -286.2, 0.045, 0x8d683c, 10)
  }
  c.of(stuff.wood, 0.4)
  for (let i = 0; i < 5; i++) {
    const s = 1 - i * 0.055
    c.box(1096, 0.12 + i * 0.2, -284.1, 1.5 * s, 0.186, 0.62 * s, i % 2 ? ash : 0xb98a50, 'b', 0.01)
  }
  c.of(stuff.vinyl, 0.3)
  c.box(1096, 1.09, -284.1, 1.16, 0.11, 0.48, 0x8a5a33, 'b', 0.04)
}

/** Hoops, clubs, balls and ribbons of the rhythmic section. */
function ribbons(c: Craft) {
  const { x, z, w } = apparatus.ribbons
  c.of(stuff.wood, 0.4)
  for (const s of [-1, 1]) {
    c.box(x + s * w * 0.5, 0.82, z, 0.05, 1.6, 0.06, ash, 'b', 0.01)
    c.box(x + s * w * 0.5, floor + 0.03, z, 0.06, 0.06, 0.6, ash, 'b', 0.01)
  }
  c.bar([x - w / 2, 1.58, z], [x + w / 2, 1.58, z], 0.02, ash, 8)
  c.box(x, 0.42, z, w, 0.03, 0.4, ash, '', 0.008)
  const bright = [0xc93a34, 0xe9b53c, 0x2f6fb5, 0xeee4cc, 0x3f8f68]
  for (let i = 0; i < 4; i++) {
    c.of(stuff.paint, 0.6)
    const px = x - 0.75 + i * 0.13
    c.tube(
      Array.from(
        { length: 29 },
        (_, k) =>
          [
            px + 0.03 * Math.sin(k),
            1.13 + 0.42 * Math.cos((k / 28) * 6.2832),
            z + 0.06 + 0.42 * Math.sin((k / 28) * 6.2832),
          ] as Vec
      ),
      0.011,
      bright[i],
      6
    )
  }
  c.of(stuff.cloth, 0.15)
  for (let i = 0; i < 6; i++) {
    const px = x + 0.05 + i * 0.17
    c.sheet(
      2,
      26,
      (u, v) => {
        const sag = 1.56 - v * 1.06
        return [
          px + 0.05 * Math.sin(v * 21 + i) * v + (u - 0.5) * 0.05,
          sag + 0.03 * Math.cos(v * 17 + i * 2),
          z + 0.05 + 0.07 * Math.cos(v * 21 + i) * v + (u - 0.5) * 0.02,
        ]
      },
      bright[(i + 1) % 5]
    )
    c.sheet(
      2,
      26,
      (u, v) => {
        const sag = 1.56 - v * 1.06
        return [
          px + 0.05 * Math.sin(v * 21 + i) * v - (u - 0.5) * 0.05,
          sag + 0.03 * Math.cos(v * 17 + i * 2),
          z + 0.05 + 0.07 * Math.cos(v * 21 + i) * v - (u - 0.5) * 0.02,
        ]
      },
      bright[(i + 1) % 5],
      0.8
    )
  }
  c.of(stuff.vinyl, 0.6)
  for (let i = 0; i < 5; i++) c.ball(x - 0.8 + i * 0.4, 0.53, z, 0.093, bright[(i * 2) % 5], 14)
  // Medicine balls, and the bucket that knows where the roof leaks.
  c.of(stuff.vinyl, 0.3)
  c.ball(x - 2, 0.19, z - 0.1, 0.17, 0x7a4a28, 16)
  c.ball(x - 2.42, 0.17, z + 0.12, 0.15, 0x68401f, 16)
  c.of(stuff.chrome, 0.35)
  c.lathe(
    1107.2,
    -292.6,
    [
      [floor, 0.12],
      [floor + 0.01, 0.13],
      [0.28, 0.165],
      [0.29, 0.17],
      [0.28, 0.158],
      [0.05, 0.12],
    ],
    0x9aa3a2,
    18
  )
  c.of(stuff.lacquer, 0.95)
  c.lathe(
    1107.2,
    -292.6,
    [
      [0.17, 0.142],
      [0.171, 0],
    ],
    0x2d3b40,
    18
  )
}

/** Everything that stands on the floor. The caster of most of the shadows. */
export function gear(c: Craft) {
  balance(c)
  bars(c)
  vault(c)
  carpet(c)
  chalk(c)
  piano(c)
  desk(c)
  benches(c)
  ribbons(c)
  walls(c)
}

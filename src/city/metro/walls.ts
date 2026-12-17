import { metroStops } from '../../metro-stops.ts'
import { Batch, type Vec } from '../batch.ts'
import { lettering } from '../capital/masonry.ts'
import { finish, iron, nickel, charcoal, brass, light, trackCenter, type Lining } from './palette.ts'
import { print } from './printing.ts'

const bay = 15.3

function trackside(g: Batch, l: Lining) {
  g.surface = finish.tunnel
  g.box(0, -0.896, 0.088, 114, 1.582, 0.327, 0x574d42)
  g.surface = finish.metal
  g.box(0, -0.085, 0.249, 114, 0.117, 0.146, l.base)
  for (const y of [-0.818, -0.611, -0.474, -0.232])
    g.box(0, y, 0.294, 114, 0.07, 0.092, y === -0.474 ? 0x834c38 : charcoal)
  for (let i = -9; i <= 9; i++) g.box(i * 6, -0.547, 0.342, 0.102, 1.098, 0.091, iron)
}

function ventilation(g: Batch, l: Lining) {
  const y = l.height - 0.419
  g.surface = finish.metal
  for (let i = -3; i <= 3; i++) {
    const x = i * bay
    g.box(x, y, 0.173, 2.966, 0.634, 0.142, iron)
    for (let j = -2; j <= 2; j++) g.box(x, y + 0.117 * j, 0.254, 2.768, 0.049, 0.039, nickel)
    for (const s of [-1, 1]) g.box(x + s * 1.382, y, 0.262, 0.064, 0.589, 0.053, 0x766f64)
  }
}

function medallion(g: Batch, x: number, y: number, n: number) {
  // Tessellated bands laid like the lozenges on a woven wall hanging.
  const part = (x: number, y: number, a: number, b: number, z: number, colour: number) => {
    g.quad([x - a, y, z], [x, y - b, z], [x + a, y, z], [x, y + b, z], colour)
  }
  g.surface = finish.mosaic
  g.box(x, y, 0.151, 4.14, 1.197, 0.09, 0xb38765)
  const ink = [0x953e2b, 0x5d3930, 0x856145][n % 3]
  for (let j = -2; j <= 2; j++) {
    const u = x + j * 0.728
    part(u, y, 0.381, 0.577, 0.199, ink)
    part(u, y, 0.286, 0.427, 0.207, 0xe4c49b)
    part(u, y, 0.178, 0.285, 0.215, ink)
    for (const s of [-1, 1]) part(u + s * 0.311, y - 0.37 * s, 0.077, 0.111, 0.202, 0x783c25)
  }
}

function romanWall(g: Batch) {
  g.surface = finish.mosaic
  for (let j = -7; j <= 7; j++) {
    const x = 7.65 * j
    g.box(x, 1.814, 0.139, 7.619, 3.546, 0.102, j % 2 === 0 ? 0xc2b8a7 : 0xd9d3bb)
    g.surface = finish.metal
    for (const s of [-1, 1]) {
      g.box(x + 3.746 * s, 1.712, 0.197, 0.082, 3.364, 0.086, iron)
      g.box(x + 3.609 * s, 1.712, 0.212, 0.041, 3.364, 0.097, nickel)
    }
    if (j % 2 === 0) {
      g.surface = finish.mosaic
      g.box(x, 1.938, 0.191, 6.169, 0.852, 0.086, 0x675c49)
      lettering(g, metroStops[2].name.toUpperCase(), x, 1.934, 0.27, 0.469, 0xffd058)
    } else {
      g.surface = finish.tile
      g.box(x, 1.343, 0.189, 2.111, 2.673, 0.094, 0xccc6b0)
      for (const s of [-1, 1]) g.box(x + s * 1.153, 1.338, 0.186, 0.193, 2.674, 0.109, 0x967f63)
      g.surface = finish.metal
      g.box(x, 2.766, 0.189, 2.579, 0.168, 0.104, 0x8c7555)
    }
    g.surface = finish.mosaic
  }
  g.surface = finish.metal
  g.box(0, 3.573, 0.223, 114, 0.329, 0.248, charcoal, true)
  g.surface = finish.light
  for (let j = -9; j <= 9; j++) g.box(j * 6, 3.411, 0.262, 5.854, 0.063, 0.193, 0xfff9da, true)
}

function walls(g: Batch, l: Lining, index: number) {
  g.surface = index === 1 ? finish.tile : finish.marble
  g.box(0, l.height * 0.5 - 0.8, 0, 114, l.height + 1.6, 0.24, l.wall)
  trackside(g, l)
  if (index === 2) {
    romanWall(g)
    return
  }
  g.surface = finish.granite
  g.box(0, 0.122, 0.151, 114, 0.304, 0.104, l.base)
  g.box(0, 2.888, 0.146, 114, 0.228, 0.088, l.band)
  g.surface = finish.metal
  for (const y of [0.293, 2.756, 3.02]) g.box(0, y, 0.19, 114, 0.039, 0.037, l.trim)
  for (let i = -3; i <= 3; i++) {
    const x = i * bay
    if (index === 0 && i !== 3) medallion(g, x + bay / 2, 1.63, i + 3)
    const w = index === 0 ? 6.964 : 7.18
    g.surface = finish.enamel
    g.box(x, 1.756, 0.152, w + 0.123, 0.972, 0.154, l.base, true)
    g.surface = finish.metal
    for (const sign of [-1, 1]) {
      const u = x + sign * 3.93
      g.box(u, 1.519, 0.161, 0.043, 2.421, 0.114, l.trim)
      g.box(x, 1.756 + sign * 0.462, 0.226, w + 0.161, 0.037, 0.039, 0xbba582)
    }
    g.surface = finish.board
    g.panel(x, 1.756, 0.239, w, 0.873, print.station(index))
  }
  if (index === 1) {
    for (let i = -3; i <= 2; i++) {
      const x = bay * (i + 0.5)
      // Glazed scoring in an open-book motif opposite the University.
      g.surface = finish.enamel
      for (const s of [-1, 1]) {
        for (let r = 0; r < 4; r++) {
          const y = 0.753 + 0.319 * r
          g.quad(
            [x, y, 0.167],
            [x + s * 1.35, y + 0.48, 0.167],
            [x + s * 1.35, y + 0.627, 0.167],
            [x, y + 0.133, 0.167],
            r % 2 ? 0x334b66 : 0x9f4f3e
          )
        }
      }
    }
  }
  if (index === 3) {
    g.surface = finish.granite
    for (let i = -3; i <= 2; i++) {
      const u = bay * (i + 0.5)
      g.box(u, l.height * 0.5, 0.221, 0.893, l.height, 0.243, 0xd3c5a5)
      g.box(u, 0.768, 0.255, 0.916, 1.545, 0.24, 0xb28733)
    }
  }
  ventilation(g, l)
}

// Seal the corners above the track bores. Behind each shaped opening the
// tunnel lining starts exactly 57 m from the centre of the island.
function portal(g: Batch, l: Lining) {
  const ceiling = Math.max(l.height, 4.19)
  g.surface = finish.stone
  g.box(0, (ceiling - 1.6) * 0.5, -0.029, 5.66, ceiling + 1.6, 0.107, l.base)
  for (const s of [-1, 1]) {
    const x = trackCenter * s
    const radius = 2.566,
      spring = 1.493
    const p = (j: number, r: number, z: number): Vec => [
      x + radius * r * Math.cos((j * Math.PI) / 14),
      spring + 2.214 * r * Math.sin((j * Math.PI) / 14),
      z,
    ]
    for (let i = 0; i < 14; i++) {
      const a = p(i, 1, 0),
        b = p(i + 1, 1, 0)
      g.surface = finish.stone
      g.quad(a, b, [b[0], ceiling, 0], [a[0], ceiling, 0], l.base)
      g.surface = finish.granite
      g.quad(
        p(i, 1, 0.022),
        p(i + 1, 1, 0.022),
        p(i + 1, 1.097, 0.022),
        p(i, 1.097, 0.022),
        i % 2 === 0 ? 0x6f6658 : 0x857663
      )
    }
    for (const k of [-1, 1]) {
      g.surface = finish.stone
      g.box(x + k * 2.705, ceiling * 0.5 - 0.781, -0.061, 0.281, ceiling + 1.585, 0.13, l.base)
      g.surface = finish.granite
      g.box(x + k * (radius + 0.128), 0.022, 0.021, 0.257, 2.946, 0.042, 0x787263)
    }
    // A dark service door and a low rail terminate the walkable strip.
    g.surface = finish.metal
    g.box(s * 1.456, 1.147, 0.052, 1.163, 2.289, 0.071, 0x4b514c)
    g.box(s * 1.456, 1.089, 0.099, 1.013, 2.164, 0.036, 0x343936)
    for (const u of [2.695, 3.813]) g.box(s * u, 0.542, 0.079, 0.041, 1.084, 0.057, nickel)
    for (const y of [0.36, 0.689, 1.064]) g.box(s * 3.254, y, 0.081, 1.163, 0.041, 0.052, nickel)
    g.box(s * 2.443, 1.68, 0.112, 0.29, 0.715, 0.197, iron)
    g.surface = finish.signal
    g.box(s * 2.443, 1.83, 0.216, 0.127, 0.121, 0.023, 0xc41c13)
    g.surface = finish.brass
    g.box(s * 1.19, 0.952, 0.132, 0.191, 0.043, 0.039, brass)
    g.surface = finish.light
    g.box(s * 1.456, 2.493, 0.114, 0.988, 0.069, 0.083, light, true)
  }
}

export function retainingWalls(g: Batch, l: Lining, index: number) {
  for (const s of [-1, 1]) {
    g.frame(s * 8.15, 0, (-s * Math.PI) / 2)
    walls(g, l, index)
    g.frame(0, s * 57.029, s > 0 ? Math.PI : 0)
    portal(g, l)
  }
  g.frame(0, 0)
}

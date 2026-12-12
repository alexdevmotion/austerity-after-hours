import { Batch, surface, type Vec } from './batch.ts'
import { barrier, occupationFence, scattered, weeds } from './debris.ts'
import { prints } from './posters.ts'

const dark = 0x202826,
  rim = 0x494941,
  steel = 0x857f73,
  shell = 0xb1b1a3,
  copper = 0xaa6634
const halfPi = Math.PI * 0.5

// The tripod dish and its feed share the roof rack's coordinate system.
function uplink(g: Batch, x: number, y: number, z: number) {
  g.surface = surface.metal
  for (const s of [-1, 1]) g.strut([x + s * 0.43, y, z - 0.32], [x, y + 0.83, z], 0.05, rim)
  g.strut([x, y, z + 0.51], [x, y + 0.83, z], 0.06, rim)
  g.box(x, y + 0.92, z, 0.14, 0.51, 0.14, steel)
  const point = (i: number, r: number): Vec => {
    const a = (i * Math.PI) / 12
    const side = Math.sin(a) * r,
      up = Math.cos(a) * r,
      depth = r * r * 0.34
    return [x + side, y + 1.11 + up * 0.62 + depth * 0.79, z - up * 0.79 + depth * 0.62]
  }
  for (let i = 0; i < 24; i++) {
    for (let k = 0; k < 3; k++) {
      const r = k * 0.32,
        outer = r + 0.32
      const rimPoint = point(i, outer)
      if (!k) g.quad(point(i, 0), point(i + 1, outer), rimPoint, rimPoint, shell)
      else g.quad(point(i, r), point(i + 1, r), point(i + 1, outer), rimPoint, shell)
    }
    g.strut(point(i, 0.96), point(i + 1, 0.96), 0.018, steel)
    if (i % 8 === 0) g.strut(point(i, 0.94), [x, y + 1.73, z + 0.51], 0.018, rim)
  }
  g.box(x, y + 1.73, z + 0.51, 0.19, 0.16, 0.17, 0x444444)
  g.surface = surface.render
}

function wheel(g: Batch, x: number, y: number, z: number, s: number) {
  const p = (angle: number, r: number, side: number): Vec => [
    x + Math.cos((angle * Math.PI) / 8) * r,
    y + Math.sin((angle * Math.PI) / 8) * r,
    z + side * s,
  ]
  for (let i = 0; i < 16; i++) {
    g.quad(p(i, 0.445, 0), p(i, 0.445, 0.18), p(i + 1, 0.445, 0.18), p(i + 1, 0.445, 0), 0x111515)
    g.quad(p(i, 0.445, 0.18), p(i, 0.26, 0.18), p(i + 1, 0.26, 0.18), p(i + 1, 0.445, 0.18), dark)
    g.quad(p(i, 0.26, 0.18), p(i, 0.09, 0.16), p(i + 1, 0.09, 0.16), p(i + 1, 0.26, 0.18), i % 2 ? steel : rim)
  }
}

function newsVan(g: Batch) {
  g.frame(-214.44, -50, halfPi)
  g.beginProp('wreck')
  g.pool(0, 0, 9, 4.25)
  g.solid(0, 0, 5.75, 2.38, 3.1, 'wreck')
  g.surface = surface.metal
  g.box(0, 0.63, 0, 5.58, 0.71, 2.19, 0x555044)
  g.surface = surface.render
  g.box(-0.67, 1.77, 0, 4.18, 2.01, 2.21, 0xc3bbab)
  g.surface = surface.metal
  g.box(1.84, 1.13, 0, 1.93, 0.61, 2.11, 0x9d9585)
  g.box(1.92, 1.84, 0, 1.06, 1.02, 2.04, 0x192323)
  for (const s of [-1, 1]) {
    const side = 1.09 * s
    g.strut([2.77, 1.28, side], [2.12, 2.49, side], 0.085, shell)
    g.box(1.57, 1.87, side, 0.084, 1.24, 0.076, shell)
    g.box(-0.62, 1.04, side, 4.21, 0.16, 0.09, 0x712b22)
    g.box(-0.67, 2.76, side, 4.2, 0.17, 0.1, rim)
    g.box(-2.66, 1.01, side, 0.089, 0.37, 0.09, 0xaa2d1e)
    g.surface = surface.canvas
    g.panel(-0.64, 1.98, side + s * 0.031, 3.57 * s, 0.97, prints.recorder)
    g.surface = surface.metal
    g.box(1.42, 1.69, side, 0.024, 1.88, 0.059, rim)
    g.box(2.51, 0.94, side, 0.029, 0.71, 0.041, rim)
    g.box(1.96, 0.6, side, 0.91, 0.074, 0.14, steel)
    g.box(2.47, 1.65, side + s * 0.16, 0.091, 0.081, 0.43, rim)
    g.box(2.41, 1.72, side + s * 0.35, 0.19, 0.3, 0.11, dark)
    g.box(2.42, 1.76, side + s * 0.41, 0.18, 0.21, 0.03, 0x939990)
    g.box(1.93, 1.28, side, 0.73, 0.11, 0.08, 0xbabcad)
    g.box(-2.42, 1.8, side, 0.043, 1.65, 0.061, steel)
    g.box(1.97, 1.17, side, 0.28, 0.056, 0.09, rim)
    g.box(2.84, 0.93, 0.74 * s, 0.061, 0.17, 0.46, 0xffd69a)
    g.box(0.3, 2.94, 0.83 * s, 3.77, 0.12, 0.08, rim)
    g.surface = surface.render
    for (const u of [-1.76, 1.93]) wheel(g, u, 0.45, s, s)
    g.surface = surface.metal
  }
  g.quad([2.77, 1.32, -1], [2.77, 1.32, 1], [2.1, 2.48, 1], [2.1, 2.48, -1], 0x293838)
  g.box(1.78, 2.52, 0, 0.92, 0.16, 2.18, shell)
  g.box(2.87, 0.52, 0, 0.19, 0.24, 2.34, rim)
  for (let i = 0; i < 8; i++) g.box(2.82, 0.81 + i * 0.048, 0, 0.052, 0.025, 0.84, 0x1d201f)
  for (const s of [-0.42, 0.42]) g.box(-2.86, 1.56, s, 0.071, 2.74, 0.073, rim)
  for (let i = 0; i < 10; i++) g.box(-2.88, 0.37 + i * 0.28, 0, 0.083, 0.045, 0.84, steel)
  for (let i = 0; i < 5; i++) g.box(-1.83 + i * 0.82, 2.92, 0, 0.078, 0.09, 1.82, steel)
  uplink(g, -0.97, 2.94, 0)
  g.box(1.27, 4.04, -0.56, 0.055, 2.38, 0.05, rim)
  g.surface = surface.light
  g.box(1.27, 5.26, -0.56, 0.103, 0.15, 0.1, 0xf6591f)
  g.surface = surface.render
  g.endProp()
  g.frame(-212.27, -53.3, 0.22)
  g.beginProp('cabinet')
  g.solid(0, 0, 1.03, 0.72, 0.68, 'metal')
  g.box(0, 0.35, 0, 1.03, 0.66, 0.72, dark)
  for (const u of [-0.38, 0.38]) g.box(u, 0.36, 0, 0.049, 0.69, 0.74, steel)
  g.box(0, 0.35, 0.37, 0.19, 0.07, 0.046, rim)
  g.panel(0.11, 0.47, 0.387, 0.43, 0.15, prints.recorder)
  g.endProp()
  scattered(g, -212.53, -49.44, 2.28, 8.35, 39)
}

function terminal(g: Batch, x: number, y: number, z: number) {
  g.box(x, y + 0.26, z, 0.43, 0.61, 0.12, dark)
  g.box(x, y + 0.08, z, 0.51, 0.08, 0.28, rim)
  g.box(x, y + 0.53, z, 0.81, 0.61, 0.35, dark)
  g.surface = surface.light
  g.panel(x, y + 0.54, z + 0.182, 0.739, 0.493, prints.terminal, 0xb8ffec)
  g.surface = surface.render
  g.box(x, y + 0.04, z + 0.39, 0.57, 0.07, 0.19, dark)
  for (let i = 0; i < 9; i++) g.box(x + (i - 4) * 0.058, y + 0.073, z + 0.39, 0.041, 0.018, 0.155, steel)
}

function lan(g: Batch) {
  g.frame(114.1, -135, -halfPi)
  g.beginProp('stall')
  g.pool(0, 0, 8.3, 4.82)
  g.solid(0, -0.78, 5.21, 0.14, 3.58, 'metal')
  g.surface = surface.metal
  g.box(0, 1.64, -0.81, 5.21, 3.27, 0.14, 0x313a39)
  g.box(0, 0.15, 0.13, 4.04, 0.12, 1.12, rim)
  g.surface = surface.render
  g.panel(0, 1.64, -0.728, 5.2, 3.18, prints.steel)
  g.surface = surface.metal
  g.box(0, 3.36, 0.19, 5.73, 0.19, 2.66, rim)
  g.box(0, 3.24, 1.39, 5.64, 0.55, 0.13, dark)
  for (const s of [-1, 1]) {
    g.solid(s * 2.52, 0.26, 0.16, 2.07, 3.35, 'metal')
    g.box(s * 2.52, 1.66, 1.26, 0.12, 3.32, 0.12, rim)
    g.box(s * 2.52, 1.84, 0.96, 0.08, 0.91, 0.14, steel)
    g.box(s * 2.52, 0.64, 0.27, 0.12, 1.26, 2, steel)
    g.strut([s * 2.52, 1.19, -0.71], [s * 2.52, 3.28, 1.26], 0.052, rim)
    g.strut([s * 2.52, 3.27, -0.71], [s * 2.52, 1.24, 1.26], 0.052, rim)
  }
  g.surface = surface.light
  g.panel(0, 3.22, 1.54, 4.51, 0.49, prints.lan)
  g.box(0, 3.05, 0.17, 2.42, 0.08, 0.082, 0xb3ead4)
  g.surface = surface.render
  g.solid(-0.2, 0.13, 4.12, 1.44, 1.78, 'metal')
  g.box(-0.2, 0.94, 0.13, 4.12, 0.12, 1.44, 0x5e4936)
  for (const u of [-2.04, -0.24, 1.7]) g.box(u, 0.46, 0.13, 0.09, 0.93, 1.22, rim)
  for (const u of [-1.31, -0.34, 0.64]) terminal(g, u, 1, -0.01)
  g.box(1.44, 1.38, 0.047, 0.45, 0.76, 0.62, 0x262925)
  for (let j = 0; j < 5; j++) g.box(1.44, 1.44 + j * 0.054, 0.37, 0.31, 0.024, 0.044, rim)
  for (let i = 0; i < 12; i++) {
    const u = -2.24 + i * 0.24
    g.strut([u, 2.79, -0.67], [u + 0.27, 2.31, -0.58], 0.016, i % 2 ? copper : dark)
    g.strut([u + 0.27, 2.31, -0.58], [u + 0.68, 2.25, -0.64], 0.016, dark)
  }
  g.panel(1.88, 2.29, -0.691, 0.7, 1.12, prints.dissent)
  g.box(-1.4, 4.84, 0, 0.069, 3.26, 0.07, rim)
  for (let i = 0; i < 5; i++) g.box(-1.4, 5.44 + i * 0.24, 0, 0.69 + i * 0.31, 0.044, 0.061, steel)
  g.endProp()
  g.frame(114.13, -138.67, -halfPi)
  g.beginProp('cabinet')
  g.solid(0, 0, 1.32, 0.92, 1.99, 'metal')
  g.box(0, 0.93, 0, 1.31, 1.86, 0.93, 0x2d3536)
  for (let i = 0; i < 9; i++) {
    const y = 0.164 + i * 0.193
    g.box(0, y, 0.46, 1.15, 0.151, 0.06, rim)
    g.surface = surface.light
    for (let j = 0; j < 4; j++)
      g.box(-0.41 + j * 0.11, y, 0.498, 0.054, 0.041, 0.016, j === i % 4 ? 0xfc9b21 : 0x42c7b9)
    g.surface = surface.render
  }
  g.endProp()
  scattered(g, 111.31, -136.21, 3, 7.36, 44)
}

// The derelict loading bay shares its frontage with the archive. Keep all
// dressing flush to the wall, overhead or flat on the pedestrian surface.
function tvYard(g: Batch) {
  function feed(a: Vec, b: Vec, drop: number, radius: number, col: number) {
    let last = a
    for (let i = 1; i <= 12; i++) {
      const t = i / 12
      const next: Vec = [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - 4 * drop * t * (1 - t),
        a[2] + (b[2] - a[2]) * t,
      ]
      g.strut(last, next, radius, col)
      last = next
    }
  }

  // The roof is encircled by a broken railing and a narrow aerial walkway.
  g.frame(-174, -165)
  uplink(g, 4.4, 2.88, 6.1)
  g.frame(-174, -165, halfPi)
  uplink(g, 2.05, 2.88, 6.14)
  for (let i = 0; i < 4; i++) {
    g.frame(-174, -165, i * halfPi)
    g.surface = surface.metal
    for (let j = 0; j <= 8; j++) {
      const u = j * 2 - 8
      const lean = i === 1 && j > 5 ? -0.51 : 0.03
      g.strut([u, 2.84, 8.19], [u + lean, 3.98, 8.22], 0.041, rim)
      if (j === 8 || (i === 1 && j === 5)) continue
      g.panel(u + 1, 3.32, 8.19, 1.98, 0.93, prints.wire)
      g.strut([u + lean, 3.97, 8.22], [u + 2 + lean, 3.97, 8.22], 0.038, steel)
    }
    for (let j = 0; j < 3; j++) {
      const a = j * 0.086
      feed([-7.8, 2.51 - a, 8.63], [-2.8, 2.48, 8.62], 0.29 + j * 0.18, 0.022, j === 2 ? copper : dark)
      feed([-2.8, 2.48, 8.62], [3.1, 2.5, 8.63], 0.13 + j * 0.034, 0.022, dark)
    }
    const sign = i % 2 ? -1 : 1
    g.surface = surface.canvas
    g.panel(sign * 3.48, 1.28, 8.524, 0.81, 1.13, i === 1 ? prints.dissent : prints.curfew)
    g.panel(sign * 3.94, 0.97, 8.55, 0.59, 0.79, prints.rationBack)
    g.panel(-sign * 3.55, 1.38, 8.526, 1.28, 0.302, prints.broadcast)
    g.surface = surface.render
  }
  g.frame(-174, -165)
  for (let i = 0; i < 3; i++) {
    const z = 5 + i * 0.076
    g.strut([8.57, 0.14, z], [8.57, 2.43, z], 0.032, i === 1 ? copper : dark)
    g.strut([8.57, 0.14, z], [9.15, 0.049, z], 0.034, dark)
    g.strut([9.15, 0.049, z], [10.67, 0.04, 4 + i * 0.13], 0.036, dark)
    g.strut([10.67, 0.04, 4 + i * 0.13], [12.35, 0.04, 2 + i * 0.13], 0.036, i === 1 ? copper : dark)
    g.strut([12.35, 0.04, 2 + i * 0.13], [14.12, 0.04, -1.15 + i * 0.13], 0.036, dark)
    g.strut([14.12, 0.04, -1.15 + i * 0.13], [16.27, 0.04, -2.36], 0.036, dark)
  }
  // Old cable loops and surface-mounted junction boxes cover one of the vents.
  g.frame(-174, -165, halfPi)
  g.surface = surface.metal
  g.box(-5.4, 1.29, 8.57, 1.03, 1.18, 0.15, 0x444440)
  g.box(-5.4, 1.27, 8.65, 0.91, 1.02, 0.04, 0x605645)
  for (let i = 0; i < 3; i++) {
    const angle = i * 0.13
    const loop = (t: number): Vec => [
      -5.45 + (0.32 + 0.03 * i) * Math.cos(t + angle),
      1.27 + 0.54 * Math.sin(t),
      8.733 + i * 0.014,
    ]
    for (let k = 0; k < 16; k++)
      g.strut(loop((k * Math.PI) / 8), loop(((k + 1) * Math.PI) / 8), 0.025, i === 1 ? 0x493622 : dark)
  }
  g.surface = surface.render

  // Two opposite loading bays, sealed since the confiscation of the tapes.
  for (const [x, z] of [
    [-143.37, -137.218],
    [-172.44, -137.263],
  ]) {
    g.frame(x, z, Math.PI)
    g.surface = surface.metal
    g.box(0, 3.64, 0.12, 6.26, 0.84, 0.16, 0x343632)
    g.surface = surface.canvas
    g.panel(0, 3.64, 0.213, 6.12, 0.74, x > -150 ? prints.archive : prints.broadcast)
    g.surface = surface.metal
    g.box(0, 4.21, 0.56, 6.96, 0.14, 1.39, 0x464841, true)
    for (const s of [-1, 1]) {
      const u = 3.04 * s
      g.strut([u, 4.93, 0.01], [u, 4.28, 1.13], 0.031, steel)
      g.box(u, 0.95, 0.036, 0.13, 1.9, 0.075, 0x6a563c)
      g.panel(u, 0.99, 0.081, 0.14, 1.7, prints.stripe)
      g.surface = surface.light
      g.box(u * 0.68, 4.12, 0.71, 1.21, 0.061, 0.16, 0xff9451, true)
      g.surface = surface.metal
    }
    g.pool(0, 0.84, 8.3, 5.25)
    for (let i = 0; i < 4; i++) {
      const u = 4.34 + i * 0.524
      g.panel(
        u,
        1.25 + (i % 2) * 0.18,
        0.027 + i * 0.008,
        0.58,
        0.82,
        i === 2 ? prints.dissent : prints.rationBack
      )
    }
    g.panel(10, 1.73, 0.049, 4.78, 2.41, prints.wall)
    // Service lane hatch marks, edge drainage and weathered paint.
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const u = 2.39 * s,
          v = 1 + i * 2.71
        g.quad([u, 0.015, v], [u + 0.104, 0.015, v], [u + 0.104, 0.015, v + 1.52], [u, 0.015, v + 1.52], 0xb29b5f)
      }
    g.quad(
      [-2.32, 0.018, 1.04],
      [2.32, 0.018, 1.04],
      [2.32, 0.018, 1.54],
      [-2.32, 0.018, 1.54],
      0xa8a7a4,
      prints.steel
    )
    g.surface = surface.render
    weeds(g, x + 3.44, z - 0.36, 0.49)
    weeds(g, x - 2.95, z - 0.33, 0.36)
    scattered(g, x, z - 1.6, 10.03, 3.07, 67)
  }

  g.frame()
  g.box(-166.9, 5.73, -158.41, 0.138, 5.84, 0.187, 0x645a50)
  g.strut([-166.9, 6.42, -158.41], [-169.43, 2.77, -158.41], 0.054, rim)
  for (let j = 0; j < 4; j++) {
    const a = 4.7 + j * 0.14
    g.box(-166.9, a + 3.01, -158.41, 0.44, 0.066, 0.32, 0xc0ad8e)
    feed([-166.87, a + 3.01, -158.41], [-146.42, a, -137.22], 1.27 + j * 0.46, 0.033, j === 1 ? 0x63442c : dark)
    feed([-166.91, a + 3.41, -158.41], [-171.71, a + 2.4, -137.25], 2.08 + j * 0.37, 0.026, dark)
  }
  // The news crews left piles of printed notices, rack tape and glass.
  for (const [x, z, w, d, n] of [
    [-163.74, -163.84, 3.6, 23, 78],
    [-155.2, -149.1, 21, 17, 84],
    [-173, -154.84, 19, 3.7, 58],
    [-169, -178.1, 25, 8, 90],
  ]) {
    scattered(g, x, z, w, d, n)
  }
  for (const [x, z, size] of [
    [-164.94, -164.6, 0.37],
    [-165.12, -158.86, 0.41],
    [-164.96, -157.18, 0.52],
    [-161.75, -166.79, 0.58],
    [-168.1, -156.09, 0.27],
    [-178.82, -156.04, 0.46],
    [-181.45, -173.77, 0.57],
    [-166.98, -173.74, 0.34],
  ])
    weeds(g, x, z, size)
  g.frame(-164.98, -157.38, 1.3)
  g.quad([-1, 0.017, 1], [1, 0.017, 1], [1, 0.017, -1], [-1, 0.017, -1], 0x998e7c, prints.scorch)
}

function transmitter(g: Batch) {
  tvYard(g)
  g.frame(-184.24, -167.6, -halfPi)
  g.beginProp('cabinet')
  g.solid(0, 0, 3.78, 1.92, 2.3, 'metal')
  g.pool(0, 0, 6.41, 3.52)
  g.surface = surface.metal
  g.box(0, 0.16, 0, 3.78, 0.31, 1.92, 0x313530)
  g.box(0, 1.23, 0, 3.62, 1.87, 1.78, 0x655f48)
  for (let i = -1; i <= 1; i++) g.box(i * 1.14, 1.22, 0.91, 0.08, 1.79, 0.042, 0x433d27)
  for (let i = 0; i < 24; i++) g.box(-0.56, 0.64 + i * 0.047, 0.929, 0.91, 0.026, 0.067, 0x25231d)
  g.panel(0.53, 1.54, 0.932, 0.51, 0.77, prints.curfew)
  g.box(-1.29, 2.36, -0.38, 0.19, 1.34, 0.19, 0x544e42)
  g.strut([-1.29, 2.93, -0.38], [-1.41, 3.2, -0.53], 0.12, steel)
  g.surface = surface.render
  g.endProp()
  g.frame(-186, -165)
  for (let i = 0; i < 4; i++) {
    const tint = i < 2 ? dark : copper
    const v = i * 0.086
    g.strut([2.1, 0.04, v], [0.32, 0.04, v - 0.18], 0.037, tint)
    g.strut([0.32, 0.04, v - 0.18], [-0.65, 0.04, v + 0.26], 0.037, tint)
    g.strut([-0.65, 0.04, v + 0.26], [-3, 0.04, v], 0.037, tint)
  }
  barrier(g, -185.2, -161.9, halfPi + 0.22)
  occupationFence(g, -184.76, -157.61, halfPi, 4.87, prints.quarantine)
  weeds(g, -184.51, -163.05, 0.67)
  scattered(g, -186.33, -165.69, 5.81, 8.12, 54)
}

export function relay(g: Batch, x: number, z: number) {
  if (x === -250 && z === -50) newsVan(g)
  if (x === 150 && z === -150) lan(g)
  if (x === -150 && z === -150) transmitter(g)
}

import { metroBenches } from '../../metro-stops.ts'
import { Batch, type Vec } from '../batch.ts'
import { cashier } from './cashier.ts'
import { finish, brass, nickel, iron, charcoal, navy, carmine, light } from './palette.ts'
import { print } from './printing.ts'

/** One continuous moulded shell with a rounded nose and a tilted back.
 * The centre of a seat remains flat at 471 mm, including the last bench. */
function seat(g: Batch, side: number, z: number, colour: number) {
  const profile = [
    [0.643, 0.419],
    [0.661, 0.438],
    [0.654, 0.454],
    [0.628, 0.471],
    [0.277, 0.471],
    [0.221, 0.482],
    [0.187, 0.518],
    [0.126, 0.879],
    [0.105, 0.905],
    [0.076, 0.897],
    [0.068, 0.865],
    [0.134, 0.468],
    [0.181, 0.419],
  ]
  const point = (i: number, s: number): Vec => [profile[i][0] * side, profile[i][1], z + s * 0.288]
  g.surface = finish.plastic
  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length
    g.quad(point(i, -1), point(j, -1), point(j, 1), point(i, 1), colour, undefined, i === 12 ? 0.56 : 1)
  }
  for (const s of [-1, 1]) {
    for (const [a, b, c, d] of [
      [0, 1, 2, 3],
      [0, 3, 4, 12],
      [12, 4, 5, 11],
      [11, 5, 6, 6],
      [11, 6, 7, 10],
      [7, 8, 9, 10],
    ]) {
      g.quad(point(a, s), point(b, s), point(c, s), point(d, s), colour, undefined, 0.79)
    }
  }
}

function seating(g: Batch) {
  for (const z of metroBenches) {
    g.surface = finish.metal
    for (const h of [-1, 1]) {
      g.box(0, 0.162, z + h * 1.214, 0.468, 0.321, 0.093, iron)
      g.box(0, 0.047, z + h * 1.214, 0.991, 0.094, 0.133, iron)
      g.box(0, 0.323, z + h * 1.214, 1.161, 0.105, 0.087, nickel, true)
      g.box(0.39 * h, 0.392, z, 0.155, 0.069, 3.051, nickel, true)
      g.box(0.22 * h, 0.385, z, 0.062, 0.083, 3.056, iron, true)
      g.box(0, 0.523, z + h * 1.214, 0.15, 0.38, 0.146, iron)
    }
    g.box(0, 0.732, z, 0.14, 0.088, 3.017, nickel)
    for (let i = -2; i <= 2; i++)
      for (const s of [-1, 1]) {
        const slot = z + i * 0.612
        seat(g, s, slot, (Math.abs(z) + i + 2) % 3 === 0 ? 0x9c3827 : carmine)
      }
  }
}

function announcement(g: Batch, z: number) {
  // The actual PA source is on the west side of this pier.
  g.frame(-0.621, z, -Math.PI / 2)
  g.surface = finish.metal
  g.box(0, 2.857, 0.057, 0.463, 0.338, 0.216, iron, true)
  g.box(0, 2.862, 0.176, 0.397, 0.272, 0.038, charcoal, true)
  for (let i = -3; i <= 3; i++) g.box(0, 2.862 + i * 0.036, 0.199, 0.369, 0.013, 0.017, nickel)
  g.frame(0, 0)
}

function clock(g: Batch, x: number, z: number, height: number) {
  const y = 2.86
  g.surface = finish.metal
  g.box(x, (height + y + 0.282) * 0.5, z, 0.04, height - y - 0.282, 0.064, iron, true)
  g.box(x, y, z, 0.674, 0.674, 0.215, iron, true)
  for (const a of [0, Math.PI]) {
    g.frame(x, z, a)
    g.surface = finish.brass
    g.box(0, y, 0.098, 0.646, 0.646, 0.049, brass, true)
    g.surface = finish.clock
    g.panel(0, y, 0.124, 0.62, 0.62, print.clock)
  }
  g.frame(0, 0)
}

function suspendedSign(g: Batch, s: number, z: number, height: number) {
  const x = s * 2.35,
    y = 2.775
  g.frame(x, z)
  g.surface = finish.metal
  const top = y + 0.231
  for (const u of [-0.979, 0.979]) {
    g.box(u, (top + height) * 0.5, 0, 0.033, height - top, 0.046, iron, true)
    g.box(u, top, 0, 0.077, 0.105, 0.074, nickel, true)
  }
  g.box(0, y, 0, 2.996, 0.493, 0.144, iron, true)
  g.box(0, y + 0.224, 0, 2.966, 0.034, 0.151, nickel, true)
  g.surface = finish.light
  g.box(0, y - 0.248, 0, 2.682, 0.022, 0.069, light, true)
  g.surface = finish.board
  for (const a of [0, Math.PI]) {
    g.frame(x, z, a)
    g.panel(0, y, 0.078, 2.933, 0.412, s > 0 ? print.pipera : print.depot)
  }
  g.frame(0, 0)
}

function posters(g: Batch) {
  for (const [i, z] of [-40, -24, -8, 8, 16].entries()) {
    for (const s of [-1, 1]) {
      // Leave room for people leaning on the opposite face.
      if ((z === -8 && s === 1) || (z === 8 && s === -1)) continue
      g.frame(0.548 * s, z, (s * Math.PI) / 2)
      const route = (i + s + 2) % 3 === 0 || z === 16
      const w = route ? 0.808 : 0.918,
        h = route ? 1.157 : 0.845
      const sheet = route ? print.map : i % 2 ? print.theatre : print.anniversary
      g.surface = finish.metal
      g.box(0, 1.492, 0.012, w + 0.069, h + 0.071, 0.059, iron)
      g.box(0, 1.492, 0.037, w + 0.042, h + 0.041, 0.031, nickel)
      g.surface = finish.paper
      g.panel(0, 1.492, 0.055, w, h, sheet)
    }
  }
  g.frame(0, 0)
}

function warnings(g: Batch) {
  for (const s of [-1, 1]) {
    for (const z of [-32, -16, 0, 24]) {
      g.frame(0, z, s < 0 ? Math.PI : 0)
      g.surface = finish.metal
      g.box(0, 1.624, 0.558, 0.347, 0.236, 0.163, iron)
      g.surface = finish.paper
      g.panel(0, 1.624, 0.643, 0.323, 0.213, print.smoke)
    }
  }
  g.frame(0, 0)
}

/** The staff cabin and island furnishings do not change between stops. */
export function islandFurniture(g: Batch) {
  seating(g)
  cashier(g)
  warnings(g)
}

/** Columns differ in section. At Victoriei the round faces need brackets. */
export function instructions(g: Batch, index: number, height: number) {
  if (index !== 3) posters(g)
  else {
    for (const z of [-32, 0, 24]) {
      g.surface = finish.metal
      g.box(-0.53, 2.85, z, 0.344, 0.083, 0.086, nickel, true)
    }
  }
  for (const z of [-32, 0, 24]) announcement(g, z)
  for (const s of [-1, 1]) {
    for (const z of [-42, -10, 14, 32.8]) suspendedSign(g, s, z, height)
    for (const z of [-28, 3.1, 21.8]) clock(g, s * 2.063, z, height)
  }
  // Kept low here, so the direction of the stairs can
  // be found immediately when stepping off a coach.
  for (const z of [-20, 7.99]) {
    const y = 2.891
    const width = 1.923
    const h = width * 0.185
    for (const x of [-1.702, 1.702]) {
      g.frame(0, z, Math.PI)
      g.surface = finish.enamel
      g.box(x, y, 0, width + 0.063, h + 0.063, 0.111, navy, true)
      g.surface = finish.metal
      for (const s of [-1, 1])
        g.box(x + width * 0.296 * s, (height + y) * 0.5, 0, 0.033, height - y, 0.036, iron, true)
      g.surface = finish.board
      g.panel(x, y, 0.062, width, h, print.exit)
      g.frame(0, z)
      g.panel(-x, y, 0.062, width, 0.276, print.station(index))
    }
  }
  g.frame(0, 0)
}

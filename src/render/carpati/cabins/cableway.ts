import { entrances, inside } from '../../../carpati/places.ts'
import { terraces, elevation } from '../../../carpati/terrain.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { art } from './art.ts'
import {
  bone,
  iron,
  red,
  zinc,
  desk,
  ledger,
  telephone,
  sign,
  window,
  guardRail,
  masonry,
  lamp,
  sheet,
  wallBoard,
} from './fixtures.ts'
import { lineAt, lineLength, gauge, platform, rope, saddles, tangent } from './line.ts'
import type { Lot } from './lots.ts'

function tower(lot: Lot, i: number) {
  const seat = saddles[i],
    p = lineAt(seat.t),
    base = elevation(p.x, p.z)
  const h = seat.y - base,
    grade = Math.tan(tangent(seat.t))
  const braced = h + 0.76
  const n = Math.round(braced / 4.1)
  const width = (j: number) => 0.642 + 1.49 * (1 - j / n)
  const steel = 0x4c5d5c,
    edge = 0x889992
  lot(
    'Telecabină / pilon ' + i,
    p,
    base,
    (g, f) => {
      g.surface = surface.metal
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          const r = width(0)
          g.surface = surface.render
          g.box(r * x, 0.413, r * z, 1.336, 0.884, 1.336, 0x928e79)
          g.surface = surface.metal
          g.box(r * x, 0.879, r * z, 1.04, 0.168, 1.04, iron)
          g.pool(r * x, r * z, 3.54, 3.27)
          for (let j = 0; j < n; j++) {
            const a = (braced * j) / n,
              b = (braced * (j + 1)) / n,
              r = width(j),
              u = width(j + 1)
            const foot: Vec = [r * x, a, r * z],
              head: Vec = [u * x, b, u * z]
            g.strut(foot, head, 0.151, x === 1 ? steel : edge)
            g.strut(foot, [u * x, b, -u * z], 0.071, steel)
            g.strut(foot, [-u * x, b, u * z], 0.071, edge)
            if (x > 0) g.strut(foot, [-r * x, a, r * z], 0.08, steel)
            if (z > 0) g.strut(foot, [r * x, a, -r * z], 0.08, steel)
          }
        }
      g.solid(0, 0, 4.52, 4.52, h + 1.6, 'iron')
      // The saddle carries the track from the inboard side. The carriage and
      // hanger can therefore roll alongside it without cutting through a beam.
      for (const s of [-1, 1]) {
        g.strut([s * 0.72, h - 2.65, 0], [s * 2.35, h + 1.35, 0], 0.115, steel)
        for (const z of [-1, 1]) {
          g.box(s * 2.593, h + 0.541 - z * 0.57 * grade, z * 0.57, 0.184, 1.68, 0.168, iron, true)
          g.strut([s * 0.6, h - 3.42, z * 0.62], [s * 2.39, h + 1.23, z * 0.84], 0.097, edge)
          g.box(0, h + 1.367, z * 0.81, 7.093, 0.326, 0.168, steel, true)
        }
        g.strut(
          [s * 2.625, h - 0.152 - grade * 1.41, 1.41],
          [s * 2.625, h - 0.152 + grade * 1.41, -1.41],
          0.113,
          edge
        )
        g.box(s * 2.64, h + 1.65, 0, 0.645, 0.062, 2.88, steel, true)
        g.box(s * 3.47, h + 1.636, 0, 0.114, 0.171, 2.296, red, true)
        f.surface = surface.canvas
        for (const z of [-0.97, -0.32, 0.32, 0.97])
          f.box(s * 2.788, h - 0.148 - grade * z, z, 0.324, 0.174, 0.198, iron)
        f.box(s * 0.36, h * 0.5, width(0) + 0.16, 0.065, h, 0.063, edge)
        f.strut([s * 0.358, 1, width(0) + 0.16], [s * 0.358, h, width(0) + 0.16], 0.037, steel)
      }
      for (let j = 0; j < Math.ceil(h / 0.42); j++)
        f.box(0, j * 0.42 + 0.54, width(0) + 0.16, 0.782, 0.043, 0.052, edge)
      for (let j = 1; j < Math.floor(h / 3); j++)
        for (const s of [-1, 1])
          f.strut(
            [s * 0.366, j * 3, width(0) + 0.16],
            [s * 0.38, j * 3, width(((j * 3) / braced) * n)],
            0.047,
            steel
          )
      g.box(0, h + 1.504, 0, 7.48, 0.142, 0.368, iron, true)
      g.box(0, h + 2.301, 0, 0.084, 1.793, 0.089, iron)
      g.surface = surface.beacon
      g.box(0, h + 3.16, 0, 0.241, 0.268, 0.244, red)
      f.surface = surface.canvas
      sign(f, 0, 2.872, width(0) + 0.286, 0.847, 0.223, art.voltage)
    },
    129,
    594
  )
}

function wires(lot: Lot) {
  for (let i = 1; i < saddles.length; i++) {
    const a = saddles[i - 1].t,
      b = saddles[i].t
    lot(
      'Telecabină / deschidere ' + i,
      lineAt(a),
      0,
      (g, f) => {
        g.surface = f.surface = surface.canvas
        const length = (b - a) * lineLength,
          n = Math.ceil(length / 3.6)
        const point = (k: number, x: number, h: number): Vec => [
          x,
          rope(a + ((b - a) * k) / n) + h,
          (-length * k) / n,
        ]
        for (const x of [-gauge, gauge])
          for (let k = 0; k < n; k++) {
            g.strut(point(k, x, 0), point(k + 1, x, 0), 0.052, 0x394244)
            f.strut(point(k, x, -0.415), point(k + 1, x, -0.415), 0.028, 0x393631)
          }
      },
      181,
      621
    )
  }
}

function stairs(g: Batch, f: Batch, x: number) {
  const steps = 17,
    rise = platform / steps,
    run = 0.316,
    front = 11.11
  g.surface = surface.render
  for (let j = 0; j < steps; j++) {
    const y = rise * (j + 1),
      z = front - run * j
    g.box(x, y / 2, z, 2.119, y, 0.319, j % 2 ? 0xa9a48d : 0x9d9783)
    f.box(x, y + 0.008, z + 0.127, 2.115, 0.012, 0.039, 0xdbbc80)
  }
  g.solid(x, front - 8 * run, 2.212, run * steps, platform, 'concrete')
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      g.box(x + 1.042 * s, rise * (i * 4 + 1) + 0.486, front - run * i * 4, 0.051, 1.02, 0.051, iron)
    for (const y of [0.587, 1.171])
      g.strut([x + 1.042 * s, y, front], [x + 1.042 * s, y + 16 * rise, front - 16 * run], 0.044, iron)
  }
  g.box(x, 1.09, front + 0.066, 2.011, 0.089, 0.057, red, true)
  for (const j of [-3, -2, -1, 0, 1, 2, 3]) f.box(x + j * 0.294, 1.09, front + 0.098, 0.143, 0.086, 0.011, bone)
}

function station(lot: Lot, high: boolean) {
  const p = high ? entrances.cableHigh : entrances.cableLow
  const y = high ? terraces.summit.y : terraces.falls.y
  const ochre = 0xb44b29,
    frame = 0xe9e1c4,
    concrete = 0xbdb9a4
  const back = high ? 11.56 : 14.19
  lot(
    high ? 'Stația Bîlea Lac' : 'Stația Bîlea Cascadă',
    p,
    y,
    (g, f, room) => {
      g.surface = surface.render
      g.box(0, 1.113, 1.2, 17.92, 2.239, 9.599, 0x696d61)
      g.solid(0, 1.2, 17.92, 9.599, platform, 'concrete')
      g.pool(0, 1.6, 23, 16.9)
      // Platforms flank the two receiving slots, with a central pier between.
      g.box(0, 2.645, 4.18, 17.9, 0.948, 3.61, concrete)
      g.box(0, 2.645, -0.615, 3.151, 0.948, 5.984, concrete)
      for (const s of [-1, 1]) {
        g.box(s * 6.811, 2.644, -0.615, 4.278, 0.948, 5.98, concrete)
        g.box(s * 6.69, 4.862, 0.92, 3.84, 3.51, 8.925, ochre)
        g.box(s * 6.89, 6.724, 1.07, 4.331, 0.218, 9.752, frame, true)
        g.box(s * 7.055, 3.201, 0.914, 4.476, 0.26, 9.59, frame, true)
        g.box(s * 7.055, 3.508, -3.596, 3.49, 0.405, 0.055, red)
        g.box(s * 8.637, 5.7, -3.707, 0.417, 6.86, 0.467, concrete)
        g.box(s * 5.045, 5.7, -3.707, 0.417, 6.86, 0.467, concrete)
        for (const z of [5.733, 0.87, -3.689]) g.box(s * 8.622, 5.471, z, 0.609, 10.951, 0.548, frame)
        g.box(s * 1.516, 3.128, -0.613, 0.066, 0.027, 5.786, 0xe3b44c)
        g.box(s * 4.75, 3.138, -0.613, 0.087, 0.031, 5.786, 0xe3b44c)
        g.strut([s * 8.631, 6.49, -3.536], [s * 8.631, back - 0.28, -5.492], 0.211, frame)
        g.strut([s * 8.633, 6.49, -3.536], [s * 8.633, 10.521, 3.822], 0.158, frame)
        g.strut([s * gauge, 9.36, 0], [s * gauge, 8.36, 5.7], 0.047, iron)
        g.box(s * gauge, 8.446, 5.7, 0.74, 1.088, 0.432, iron, true)
        // Outside elevations. The glazed brick-red end volume is carried on
        // concrete piers, as on the Cascadă postcard.
        const e = inside(p, s * 8.782, 0, (s * Math.PI) / 2)
        for (const b of [g, f]) b.frame(e.x, e.z, e.yaw)
        masonry(g, -1.18 * s, 1.384, 0.186, 9.666, 2.796)
        for (let j = -1; j <= 1; j++) {
          window(g, -0.937 * s + j * 2.62, 5.25, 0.04, 2.271, 1.901, frame, j === 0, 3)
          f.box(-0.937 * s + j * 2.62, 4.137, 0.209, 2.496, 0.142, 0.16, ochre)
        }
        g.box(-1.023 * s, 7.349, -0.091, 9.111, 1.466, 0.124, ochre, true)
        sign(g, -1.023 * s, 7.474, 0.167, 7.864, 1.39, high ? art.cableHigh : art.cableLow)
        for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
      }
      const rear = inside(p, 0, 3.595, Math.PI)
      for (const b of [g, f]) b.frame(rear.x, rear.z, rear.yaw)
      masonry(g, 0, 1.095, 0.015, 17.894, 2.209)
      for (const s of [-1, 1]) {
        window(g, 6.784 * s, 5.24, 0.052, 2.846, 1.874, iron, false, 4)
        guardRail(f, s * 6.823, 0.485, 3.54, platform + 0.011, 1.011, red, false)
        g.box(s * 6.81, 3.149, 0.344, 3.533, 0.139, 1.081, frame, true)
      }
      for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
      g.surface = surface.render
      // Leave the shaft completely open above the incoming cars.
      sheet(
        g,
        [-10.155, 10.71, 7.117],
        [10.155, 10.71, 7.117],
        [10.155, back, -5.65],
        [-10.155, back, -5.65],
        0.464,
        0x99978c,
        frame
      )
      for (const s of [-1, 1]) {
        g.strut([s * 8.671, 10.268, 7.02], [s * 8.671, back - 0.476, -5.591], 0.171, concrete)
        g.box(s * 8.69, 8.419, 5.877, 0.494, 3.572, 0.508, concrete)
      }
      g.overhang(0, 11.507, 0.733, 19.94, 2.714, 12.404)
      g.box(0, 7.993, 5.866, 17.93, 4.39, 0.513, ochre, true)
      g.box(0, 4.813, 5.713, 9.247, 3.407, 0.556, zinc)
      const upper = inside(p, 0, -5.431, Math.PI)
      for (const b of [g, f]) b.frame(upper.x, upper.z, upper.yaw)
      for (const s of [-1, 1]) {
        window(g, 2.117 * s, 4.42, 0.09, 2.945, 1.396, frame, s === -1, 4)
        sign(g, 2.487 * s, 5.723, 0.101, 3.722, 0.703, high ? art.cableHigh : art.cableLow, frame)
        sign(f, 2.243 * s, 3.478, 0.106, 1.431, 0.361, art.noSmoking)
        f.box(s * 3.897, 4.445, 0.171, 0.414, 1.634, 0.247, iron, true)
        f.panel(s * 3.897, 4.326, 0.296, 0.363, 1.138, art.louvres)
        f.surface = surface.light
        f.box(s * 3.897, 5.045, 0.322, 0.161, 0.158, 0.092, 0xaccb65)
        f.surface = surface.canvas
        f.box(s * 3.119, 3.197, 2.891, 2.918, 0.128, 0.173, iron)
        for (let j = 0; j < 9; j++) f.box(s * 3.119 + (j - 4) * 0.327, 3.205, 2.976, 0.151, 0.117, 0.037, 0xdbbc80)
        for (const x of [1.046, 3.37]) f.box(s * x, 6.314, 0.191, 0.054, 0.612, 0.048, iron)
        f.box(s * 2.168, 6.155, 0.187, 2.544, 0.097, 0.294, iron, true)
        f.surface = surface.light
        f.box(s * 2.168, 6.082, 0.182, 2.412, 0.052, 0.109, 0xffd791, true)
        f.surface = surface.canvas
      }
      for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
      g.box(0, 6.097, 6.183, 18.64, 0.334, 1.317, frame, true)
      sign(g, 0, 8.788, 6.183, 12.55, 2.205, high ? art.cableHigh : art.cableLow, bone)
      for (const s of [-1, 1]) {
        window(g, s * 5.64, 4.764, 5.834, 3.646, 1.713, frame, true, 4)
        stairs(g, f, s * 5.441)
        guardRail(g, s * 7.587, 5.994, 1.997, platform, 1.06, iron, false)
        g.box(s * 3.386, 1.838, 10.21, 0.271, 3.676, 0.271, concrete)
        g.solid(s * 3.386, 10.21, 0.271, 0.271, 3.656, 'concrete')
        g.pool(s * 3.38, 10.211, 1.834, 1.765)
        f.box(s * 3.386, 0.443, 10.21, 0.325, 0.85, 0.325, red)
        f.box(s * 3.386, 0.881, 10.21, 0.347, 0.129, 0.347, frame)
        for (const z of [7.031, 9.697]) lamp(f, 2.667 * s, 3.388, z, 0.178, 0.746)
      }
      g.box(0, 3.594, 8.489, 7.528, 0.29, 5.498, frame, true)
      g.overhang(0, 3.594, 8.489, 7.528, 0.29, 5.498)
      sign(g, 0, 3.524, 11.269, 5.825, 1.079, art.tickets, red)
      sign(f, 0, 2.19, 6.108, 2.288, 0.528, art.departure)
      desk(g, 0, 9.278, 5.517, 0x8b5135)
      ledger(room, -0.768, 9.282)
      telephone(room, 1.261, 9.224)
      sign(f, 0, 0.538, 9.69, 1.744, 0.403, art.station, red)
      wallBoard(f, 2.259, 1.945, 6.169, 1.261, 1.63, art.schedule)
      wallBoard(f, -2.253, 1.945, 6.169, 1.275, 1.535, art.ski)
      for (const s of [-1, 1]) {
        f.box(s * 2.711, 1.698, 9.095, 0.111, 3.366, 0.102, iron)
        f.box(1.718 * s, 2.944, 9.095, 1.933, 0.688, 0.046, 0x4e625e)
        sign(f, s * 1.718, 2.941, 9.168, 1.722, 0.438, s > 0 ? art.noSmoking : art.time)
        g.box(s * 7.679, 1.324, 6.084, 1.959, 2.648, 0.128, 0x596760)
        g.panel(s * 7.681, 1.733, 6.167, 1.716, 1.381, art.louvres)
      }
    },
    104,
    565
  )
}

export function cableway(lot: Lot) {
  station(lot, false)
  station(lot, true)
  wires(lot)
  for (let i = 1; i < saddles.length - 1; i++) tower(lot, i)
}

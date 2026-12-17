import * as T from 'three'
import { metroStops, well } from '../../metro-stops.ts'
import type { Box } from '../../world.ts'
import { Batch, surface } from '../batch.ts'
import { metro } from '../atlas.ts'
import { face, lettering } from '../capital/masonry.ts'

const steel = 0x8e9996,
  rail = 0x5c6564,
  brass = 0xa98c55
const navy = 0x1d385d,
  ink = 0x242c33,
  warm = 0xffecbd

// A glimpse into the fare hall below the pavement. The street ends
// at the upper sill, where the controller takes the one-leu fare.
function exchange(g: Batch, bottom: number, width: number) {
  const y = bottom
  g.surface = surface.render
  g.box(0, y - 0.089, -10.334, width, 0.18, 4.619, 0x948778)
  for (const s of [-1, 1]) g.box(s * 2.424, y + 1.584, -10.96, 0.204, 3.21, 3.958, 0x847668)
  g.surface = surface.canvas
  g.box(0, y + 1.629, -12.56, width, 3.396, 0.215, 0x171b22)
  g.box(0, -0.489, -10.415, width, 0.962, 4.632, ink, true)
  for (const i of [-1, 0, 1]) {
    g.box(i * 1.516, y + 1.103, -12.396, 1.454, 2.204, 0.1, 0x33404a)
    g.box(i * 1.516, y + 0.705, -12.316, 1.393, 0.245, 0.073, steel)
    g.box(i * 1.516 - 0.54, y + 1.167, -12.291, 0.064, 0.66, 0.102, steel)
  }
  for (const x of [-1.98, -0.66, 0.66, 1.98]) {
    g.surface = surface.canvas
    g.box(x, y + 0.451, -9.084, 0.317, 0.896, 0.893, 0x626e70)
    g.box(x, y + 0.891, -9.084, 0.387, 0.284, 0.937, steel)
    g.box(x, y + 0.055, -9.084, 0.339, 0.11, 0.921, ink)
    g.box(x, y + 0.931, -8.603, 0.283, 0.159, 0.036, ink)
    g.box(x, y + 0.684, -8.631, 0.181, 0.052, 0.044, ink)
    g.box(x, y + 1.043, -8.778, 0.207, 0.017, 0.19, brass)
    g.box(x, y + 1.054, -8.772, 0.129, 0.01, 0.031, ink)
    g.surface = surface.light
    g.box(x, y + 0.921, -8.581, 0.024, 0.093, 0.017, 0x63e592)
    for (const s of [-1, 1]) g.strut([x, y + 0.976, -8.581], [x + s * 0.055, y + 0.917, -8.581], 0.012, 0x63e592)
  }
}

// The clipped area is a little wider than the flight. Copings receive
// the clipped ground, and the last steps disappear beneath a low lintel.
function flight(g: Batch, coat: number) {
  const half = well.width / 2
  const side = half - 0.199
  const inner = side - 0.199
  g.solid(0, -well.center, well.width, well.length, 1.144)
  g.surface = surface.render
  for (const s of [-1, 1]) {
    g.box(side * s, -1.24, -well.center, 0.398, 4.52, well.length, coat)
    for (let i = 0; i < 8; i++) {
      const d = -well.center + (i - 3.5) * 1.055
      g.box(side * s, 1.056, d, 0.465, 0.128, 1.051, 0x514c45)
      g.box(side * s, 0.471, d, 0.407, 0.913, 1.031, coat)
      g.box(side * s, 0.184, d, 0.416, 0.361, 1.034, 0x675c51)
    }
    g.box(s * side, 1.12, -well.center, 0.401, 0.064, well.length - 0.14, brass)
  }
  g.box(0, 0.415, -9.558, well.width, 0.83, 0.328, coat)
  g.box(0, 0.924, -9.558, well.width, 0.26, 0.389, 0x5c5752)
  g.box(0, -0.045, -1.371, 4.931, 0.138, 0.37, 0x918675)
  const count = 21,
    riser = 0.159,
    tread = 0.311
  const start = 1.51,
    bottom = -riser * count,
    end = start + tread * count
  const wide = 2 * inner + 0.012
  for (let i = 0; i < count; i++) {
    const d = start + (i + 0.5) * tread
    const y = -(i + 1) * riser
    const colour = i % 3 === 0 ? 0xab9a84 : 0xa29381
    g.box(0, y - 0.089, -d, wide, 0.178, tread + 0.001, colour)
    g.box(0, y - 0.022, -d - 0.133, wide, 0.058, 0.067, 0x5d554c)
  }
  exchange(g, bottom, wide)
  g.surface = surface.canvas
  g.box(0, -0.491, -9.004, wide, 1.043, 1.217, ink, true)
  g.surface = surface.light
  g.box(0, -1.024, -8.567, 3.986, 0.081, 0.235, warm, true)
  for (const s of [-1, 1]) {
    g.box(s * 1.144, -0.253, -8.362, 1.927, 0.133, 0.036, 0xecc68e)
  }
  g.surface = surface.canvas
  for (const x of [-2.268, 0, 2.268]) {
    const h = 0.823
    for (let j = 0; j <= 4; j++) {
      const i = 5 * j
      const d = start + (i + 0.54) * tread,
        y = -(i + 1) * riser
      const top = h - riser * (i + 0.54)
      g.box(x, (top + y) / 2, -d, 0.062, top - y, 0.062, rail)
      g.box(x, y + 0.068, -d, 0.114, 0.136, 0.123, steel)
    }
    for (const delta of [0, -0.36])
      g.strut([x, h + delta, -start], [x, h + bottom + delta, -end], delta ? 0.019 : 0.037, steel)
    g.box(x, h, -start + 0.109, 0.076, 0.073, 0.28, steel)
    g.box(x, h + bottom, -end - 0.18, 0.076, 0.073, 0.39, steel)
  }
}

function wayfinding(g: Batch, index: number) {
  const { name, landing } = metroStops[index]
  const mast = index % 2 ? -2.57 : 2.57
  g.surface = surface.metal
  for (const s of [-1, 1]) {
    g.box(2.58 * s, 2.153, -1.632, 0.119, 2.367, 0.14, rail)
    g.box(2.58 * s, 1.259, -1.632, 0.232, 0.312, 0.227, steel)
    g.box(2.58 * s, 2.371, -1.632, 0.169, 0.083, 0.167, steel)
  }
  g.box(0, 2.894, -1.63, 5.455, 0.657, 0.214, ink, true)
  g.box(0, 3.246, -1.63, 5.528, 0.06, 0.24, steel, true)
  g.overhang(0, 2.918, -1.63, 5.51, 0.717, 0.25)
  g.surface = surface.light
  g.box(0, 2.549, -1.63, 4.933, 0.034, 0.136, warm, true)
  face(g, landing, mast, -1.63)
  g.surface = surface.canvas
  g.box(0, 3.354, 0, 0.177, 0.97, 0.166, rail, true)
  g.box(0, 3.962, 0, 1.088, 1.055, 1.088, ink, true)
  g.box(0, 4.524, 0, 1.173, 0.094, 1.173, steel, true)
  for (let i = 0; i < 4; i++) {
    face(g, landing, mast, -1.63, (i * Math.PI) / 2)
    g.surface = surface.light
    g.panel(0, 3.959, 0.548, 1.012, 0.988, metro, 0xe1e7fb)
  }
  g.overhang(0, 3.965, 0, 1.16, 1.1, 1.16)
  for (const a of [0, Math.PI]) {
    face(g, landing, 0, -1.63, a)
    g.surface = surface.canvas
    g.box(0, 2.898, 0.123, 5.317, 0.561, 0.044, navy)
    lettering(g, name.toUpperCase(), 0, 2.905, 0.177, 0.277, 0xe0e7e4, true)
    for (const sign of [-1, 1]) {
      const x = sign * 2.236
      g.strut([x, 3.062, 0.17], [x, 2.754, 0.17], 0.016, warm)
      for (const wing of [-1, 1]) g.strut([x, 2.749, 0.17], [x + 0.123 * wing, 2.873, 0.17], 0.019, warm)
    }
  }
}

/** Street entrances share the city's texture, camera occluders and
 * physics. No underground resources are allocated on a city-only trip. */
export function metroEntrances(scene: T.Scene, material: T.Material, solids: Box[], overhangs: T.Box3[]) {
  const shells = metroStops.map(({ landing, name }, i) => {
    const g = new Batch(undefined, solids, overhangs)
    face(g, landing)
    flight(g, [0xb78d72, 0x9ca5a1, 0xc3b49a, 0xd1bb93][i])
    wayfinding(g, i)
    return g.emit(scene, material, 'Metrou / ' + name)
  })
  return (camera: T.Camera, outdoor: boolean) => {
    const range = scene.fog instanceof T.Fog ? scene.fog.far : 278
    for (const entry of shells) {
      const { center, radius } = entry.geometry.boundingSphere!
      entry.visible = outdoor && center.distanceToSquared(camera.position) < (range + radius) ** 2
    }
  }
}

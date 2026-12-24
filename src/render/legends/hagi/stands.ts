import type * as T from 'three'
import { Batch, surface } from '../../../city/batch.ts'
import { apartment } from '../../../city/capital/balconies.ts'
import { lettering } from '../../../city/capital/masonry.ts'
import type { Box, Pose } from '../../../world.ts'
import {
  flank,
  gate,
  goal,
  kop,
  mastHeight,
  masts,
  northGoal,
  pitch,
  plot,
  scoreboard,
  tribune,
  west,
} from './layout.ts'

const concrete = 0x9b978d,
  pale = 0xb3aea2,
  dark = 0x5c5a55,
  steel = 0x6f777a,
  green = 0x3d5a4a,
  plank = 0x8a6a45
type Steps = { w: number; steps: number; rise: number; tread: number; base: number }

/** Concrete steps climbing along +Z in the current frame, x centred. */
function terrace(g: Batch, s: Steps, gangways: readonly number[], benches = false) {
  const { w, steps, rise, tread, base } = s
  g.surface = surface.render
  g.quad([w / 2, 0, 0], [-w / 2, 0, 0], [-w / 2, base, 0], [w / 2, base, 0], pale, undefined, 0.86)
  const cuts = [-w / 2, ...gangways, w / 2]
  for (let i = 0; i < steps; i++) {
    const y = base + i * rise,
      z = i * tread
    // Shorter spans keep the painted dirt from stretching along the stand.
    for (let k = 0; k + 1 < cuts.length; k++) {
      const a = cuts[k],
        b = cuts[k + 1]
      const n = Math.max(1, Math.round((b - a) / 9))
      for (let j = 0; j < n; j++) {
        const x0 = a + ((b - a) * j) / n,
          x1 = a + ((b - a) * (j + 1)) / n
        const shade = 0.88 + (((i * 7 + j * 5 + k * 3) % 6) / 6) * 0.2
        g.quad([x0, y, z + tread], [x1, y, z + tread], [x1, y, z], [x0, y, z], concrete, undefined, shade)
        if (i)
          g.quad([x1, y - rise, z], [x0, y - rise, z], [x0, y, z], [x1, y, z], concrete, undefined, shade * 0.62)
      }
    }
    for (const x of gangways) {
      g.box(x, y - rise * 0.25, z + tread * 0.22, 1.15, rise * 0.5, tread * 0.44, pale)
      g.surface = surface.canvas
      g.box(x, y + 0.012, z + 0.035, 1.15, 0.025, 0.07, 0xc8b24a)
      g.surface = surface.render
    }
    if (benches) {
      g.surface = surface.wood
      for (let k = 0; k + 1 < cuts.length; k++) {
        const a = cuts[k] + 0.75,
          b = cuts[k + 1] - 0.75
        g.box((a + b) / 2, y + 0.42, z + 0.5, b - a, 0.05, 0.36, plank, true)
        for (let x = a + 0.4; x < b; x += 2.6) g.box(x, y + 0.2, z + 0.5, 0.1, 0.4, 0.3, dark)
      }
      g.surface = surface.render
    }
  }
  const top = base + (steps - 1) * rise,
    deep = steps * tread
  for (const side of [-1, 1])
    for (let i = 0; i < steps; i++) {
      const y = base + i * rise + 0.12
      const x = (side * w) / 2
      g.box(x, y / 2, (i + 0.5) * tread, 0.3, y, tread, pale)
    }
  g.box(0, top / 2 + 0.55, deep + 0.12, w + 0.3, top + 1.1, 0.24, pale)
  g.solid(0, deep / 2, w + 0.3, deep + 0.3, top + 1.1)
  g.pool(0, -0.35, w, 1.6)
}

/** Waist-high steel rails that keep a full terrace from surging. */
function barriers(g: Batch, s: Steps, rows: readonly number[], length: number, gap: number) {
  g.surface = surface.metal
  for (const i of rows) {
    const y = s.base + i * s.rise,
      z = i * s.tread + 0.12
    for (let x = -s.w / 2 + 2.4 + (i % 2) * gap * 0.5; x + length < s.w / 2 - 1; x += length + gap) {
      g.strut([x, y + 1.02, z], [x + length, y + 1.02, z], 0.03, steel)
      g.strut([x, y + 0.56, z], [x + length, y + 0.56, z], 0.022, steel)
      for (const u of [0, length / 2, length]) g.strut([x + u, y, z], [x + u, y + 1.02, z], 0.027, steel)
    }
  }
}

function lattice(g: Batch, x: number, z: number) {
  g.frame(x, z, Math.atan2(x - pitch.x, z - pitch.z) + Math.PI)
  g.surface = surface.render
  g.box(0, 0.3, 0, 2.6, 0.6, 2.6, concrete)
  g.solid(0, 0, 2.6, 2.6, mastHeight)
  g.pool(0, 0, 4.4, 4.4)
  g.surface = surface.metal
  const wide = (y: number) => 1.02 - 0.62 * (y / mastHeight)
  const bays = 13
  for (let i = 0; i < bays; i++) {
    const y0 = 0.6 + ((mastHeight - 0.6) * i) / bays,
      y1 = 0.6 + ((mastHeight - 0.6) * (i + 1)) / bays
    const a = wide(y0),
      b = wide(y1)
    for (const [sx, sz, tx, tz] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
    ] as const) {
      g.strut([sx * a, y0, sz * a], [sx * b, y1, sz * b], 0.055, steel)
      const flip = i % 2
      g.strut(
        [(flip ? tx : sx) * a, y0, (flip ? tz : sz) * a],
        [(flip ? sx : tx) * b, y1, (flip ? sz : tz) * b],
        0.026,
        steel
      )
      g.strut([sx * b, y1, sz * b], [tx * b, y1, tz * b], 0.022, steel)
    }
  }
  // Working platform and the rack the lamps hang from, tilted at the grass.
  g.box(0, mastHeight - 0.1, 0, 5.6, 0.09, 1.5, dark, true)
  for (let i = 0; i <= 3; i++) {
    const y = mastHeight + 0.35 + i * 0.92
    g.strut([-3, y, 0.55 - i * 0.12], [3, y, 0.55 - i * 0.12], 0.05, steel)
  }
  for (const s of [-1, 0, 1])
    g.strut([s * 2.7, mastHeight - 0.1, 0.5], [s * 2.7, mastHeight + 3.3, 0.16], 0.06, steel)
  for (const s of [-1, 1]) g.strut([s * 2.75, mastHeight + 1, -0.7], [s * 2.75, mastHeight + 1, 0.7], 0.025, steel)
}

/** Precast posts with three slabs dropped between them. */
function fence(g: Batch, from: readonly [number, number], to: readonly [number, number]) {
  const dx = to[0] - from[0],
    dz = to[1] - from[1]
  const d = Math.hypot(dx, dz)
  const n = Math.round(d / 2.55)
  g.frame((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, Math.atan2(-dz, dx))
  g.surface = surface.render
  const u = d / n,
    a = u / 2 - 0.08
  for (let i = 0; i <= n; i++) g.box(-d / 2 + i * u, 1.09, 0, 0.17, 2.18, 0.19, pale)
  for (let i = 0; i < n; i++) {
    const x = -d / 2 + (i + 0.5) * u
    for (let k = 0; k < 3; k++) {
      const tone = 0.82 + (((i * 5 + k * 7) % 9) / 9) * 0.3
      const y = 0.06 + k * 0.67
      for (const s of [-1, 1])
        g.quad(
          [x - s * a, y, s * 0.045],
          [x + s * a, y, s * 0.045],
          [x + s * a, y + 0.64, s * 0.045],
          [x - s * a, y + 0.64, s * 0.045],
          concrete,
          undefined,
          tone
        )
      g.box(x, y + 0.65, 0, u - 0.16, 0.03, 0.11, dark)
    }
  }
  g.solid(0, 0, d, 0.24, 2.2)
  g.pool(0, 0, d, 1.5)
}

function dugout(g: Batch, z: number) {
  g.frame(west - 1.45, z, Math.PI / 2)
  g.surface = surface.metal
  const w = 5.4
  for (const s of [-1, 0, 1]) {
    const x = (s * w) / 2
    g.strut([x, 0, -0.75], [x, 1.55, -0.75], 0.03, green)
    g.strut([x, 1.55, -0.75], [x, 1.95, -0.1], 0.03, green)
    g.strut([x, 1.95, -0.1], [x, 1.98, 0.55], 0.03, green)
  }
  g.quad(
    [-w / 2, 0.1, -0.76],
    [w / 2, 0.1, -0.76],
    [w / 2, 1.55, -0.76],
    [-w / 2, 1.55, -0.76],
    green,
    undefined,
    0.8
  )
  g.quad(
    [w / 2, 0.1, -0.78],
    [-w / 2, 0.1, -0.78],
    [-w / 2, 1.55, -0.78],
    [w / 2, 1.55, -0.78],
    green,
    undefined,
    0.55
  )
  g.quad([w / 2, 1.57, -0.76], [-w / 2, 1.57, -0.76], [-w / 2, 1.97, -0.08], [w / 2, 1.97, -0.08], green)
  g.quad(
    [-w / 2, 1.55, -0.76],
    [w / 2, 1.55, -0.76],
    [w / 2, 1.95, -0.08],
    [-w / 2, 1.95, -0.08],
    green,
    undefined,
    0.4
  )
  g.box(0, 1.98, 0.23, w + 0.1, 0.035, 0.68, green, true)
  g.surface = surface.wood
  g.box(0, 0.45, -0.42, w - 0.4, 0.05, 0.36, plank, true)
  for (const s of [-1, 0, 1]) g.box(s * (w / 2 - 0.5), 0.22, -0.42, 0.07, 0.42, 0.3, dark)
  g.solid(0, -0.3, w, 1, 1.95)
  g.pool(0, -0.2, w + 0.6, 2)
}

/** The flats that look over the south wall, and how far their balconies
 * hang out: the crowd needs to know. */
export const flats: readonly { p: Pose; floors: number; units: number; seed: number }[] = [
  { p: { x: 1090, z: 357.6, yaw: Math.PI }, floors: 7, units: 9, seed: 13 },
  { p: { x: 1131.6, z: 357.6, yaw: Math.PI }, floors: 6, units: 8, seed: 24 },
]
export const flatDepth = 12.61

/** The flats stand behind the lamps' cut-off: the spill dies away floor by
 * floor, and the lit rooms above it can be seen. */
export function behindTheLamps(city: T.MeshLambertMaterial, lit: { value: number }) {
  const m = city.clone()
  m.name = 'Fațade sub reflectoare'
  m.onBeforeCompile = (s, r) => {
    city.onBeforeCompile.call(city, s, r)
    s.uniforms.lit = lit
    s.fragmentShader =
      'uniform float lit;\n' +
      s.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
  reflectedLight.directDiffuse*=mix(1.,mix(.34,.035,smoothstep(2.,17.,weather.z)),lit);`
      )
  }
  m.customProgramCacheKey = () => 'hagi-flats'
  return m
}

/** How much of the four racks reaches a point: all of it on the grass, a
 * fifth on the top row of the terraces. */
export const beam = /* glsl */ `
float beam(vec3 at){
  vec2 q=abs(at.xz-vec2(${pitch.x.toFixed(1)},${pitch.z.toFixed(1)}))-vec2(${(pitch.w / 2 - 4).toFixed(1)},${(pitch.d / 2 - 2).toFixed(1)});
  float out_=length(max(q,0.));
  return mix(1.,.2,smoothstep(0.,17.,out_));
}
`
/** The same for a stock material: world position from the view position. */
export function dimmed(fragment: string, lit = 'lit') {
  return (
    `uniform float ${lit};\n${beam}` +
    fragment.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
  {float reach=mix(1.,beam(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz),${lit});
  reflectedLight.directDiffuse*=reach;reflectedLight.indirectDiffuse*=mix(1.,reach,.55);}`
    )
  )
}
/** Concrete that has white light on it instead of the blue of the evening. */
export function underTheLamps(city: T.MeshLambertMaterial, lit: { value: number }) {
  const m = city.clone()
  m.name = 'Tribune'
  m.onBeforeCompile = (s, r) => {
    city.onBeforeCompile.call(city, s, r)
    s.uniforms.lit = lit
    s.fragmentShader = dimmed(s.fragmentShader)
  }
  m.customProgramCacheKey = () => 'hagi-stands'
  return m
}

/** Walls, fence and flats first: the street needs their solids at boot. */
export function site() {
  const solids: Box[] = []
  const box = (x: number, z: number, w: number, d: number, height: number) =>
    solids.push({ x, z, w, d, height, kind: 'concrete' })
  const contacts = new Batch()
  function* build(root: T.Object3D, material: T.Material, homes: T.Material, near: boolean) {
    const g = new Batch(contacts)
    g.frame(kop.x, kop.z)
    terrace(g, kop, [-15.5, 0, 15.5])
    barriers(g, kop, [2, 5, 8], 4.2, 2.1)
    g.frame(flank.x, flank.z, Math.PI / 2)
    terrace(g, flank, [-21, 0, 21])
    barriers(g, flank, [2, 5], 4.2, 2.1)
    yield
    g.frame(tribune.x, tribune.z, -Math.PI / 2)
    terrace(g, tribune, [-13, 13], true)
    roof(g)
    for (const z of [-9.5, 9.5]) dugout(g, pitch.z + z)
    yield
    for (const m of masts) lattice(g, m.x, m.z)
    fence(g, [gate.x + gate.w / 2, plot.z0 + 0.8], [plot.x1 - 0.8, plot.z0 + 0.8])
    fence(g, [plot.x1 - 0.8, plot.z0 + 0.8], [plot.x1 - 0.8, plot.z1 - 0.6])
    fence(g, [plot.x1 - 0.8, plot.z1 - 0.6], [kop.x + kop.w / 2 + 0.4, plot.z1 - 0.6])
    fence(g, [kop.x - kop.w / 2 - 0.4, plot.z1 - 0.6], [plot.x0 + 0.6, plot.z1 - 0.6])
    board(g)
    g.emit(root, material, 'Baza sportivă · tribune')
    yield
    for (const f of flats) {
      const b = new Batch(contacts)
      apartment(b, { ...f, form: 'link', trade: 'LIBRĂRIE' }, near)
      b.emit(root, homes, 'Blocuri la stadion')
      yield
    }
  }
  // Solids only, from the same measurements.
  box(kop.x, kop.z + (kop.steps * kop.tread) / 2, kop.w + 0.4, kop.steps * kop.tread + 0.3, 5.6)
  box(flank.x + (flank.steps * flank.tread) / 2, flank.z, flank.steps * flank.tread + 0.3, flank.w + 0.4, 4)
  box(
    tribune.x - (tribune.steps * tribune.tread) / 2,
    tribune.z,
    tribune.steps * tribune.tread + 0.4,
    tribune.w + 0.4,
    9
  )
  for (const m of masts) box(m.x, m.z, 2.6, 2.6, mastHeight)
  const wall = (x0: number, z0: number, x1: number, z1: number) =>
    box((x0 + x1) / 2, (z0 + z1) / 2, Math.max(0.3, Math.abs(x1 - x0)), Math.max(0.3, Math.abs(z1 - z0)), 2.2)
  wall(gate.x + gate.w / 2, plot.z0 + 0.8, plot.x1 - 0.8, plot.z0 + 0.8)
  wall(plot.x1 - 0.8, plot.z0 + 0.8, plot.x1 - 0.8, plot.z1 - 0.6)
  wall(plot.x1 - 0.8, plot.z1 - 0.6, kop.x + kop.w / 2 + 0.4, plot.z1 - 0.6)
  wall(kop.x - kop.w / 2 - 0.4, plot.z1 - 0.6, plot.x0 + 0.6, plot.z1 - 0.6)
  for (const f of flats) box(f.p.x, f.p.z, f.units * 4.21, flatDepth, 4.26 + f.floors * 3.06)
  for (const z of [-9.5, 9.5]) box(west - 1.75, pitch.z + z, 1, 5.4, 1.95)
  for (const s of [goal, northGoal]) for (const u of [-3.72, 3.72]) box(s.x + u, s.z, 0.14, 0.14, 2.5)
  return { solids, build, contacts }
}

/** A thin slab on tapering ribs, like every stand of the sixties. */
function roof(g: Batch) {
  const { w, steps, tread, rise, base } = tribune
  const deep = steps * tread,
    top = base + steps * rise
  const front = 7.7,
    back = 6.9
  g.frame(tribune.x, tribune.z, -Math.PI / 2)
  g.surface = surface.render
  const n = 8
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + 0.5 + ((w - 1) * i) / n
    g.box(x, (top + back) / 2 + 0.2, deep + 0.1, 0.38, back - top + 1.2, 0.62, pale)
    // Rib: deep over the column, thin at the lip.
    const a = 0.16
    for (const s of [-1, 1])
      g.quad(
        [x + s * a, back - 0.75, s > 0 ? deep : 0.4],
        [x + s * a, s > 0 ? front - 0.2 : back - 0.75, s > 0 ? 0.4 : deep],
        [x + s * a, s > 0 ? front : back, s > 0 ? 0.4 : deep],
        [x + s * a, s > 0 ? back : front, s > 0 ? deep : 0.4],
        pale,
        undefined,
        0.6
      )
  }
  g.quad(
    [-w / 2, back, deep + 0.6],
    [w / 2, back, deep + 0.6],
    [w / 2, front, -0.4],
    [-w / 2, front, -0.4],
    concrete,
    undefined,
    0.8
  )
  g.quad(
    [-w / 2, front - 0.16, -0.4],
    [w / 2, front - 0.16, -0.4],
    [w / 2, back - 0.16, deep + 0.6],
    [-w / 2, back - 0.16, deep + 0.6],
    concrete,
    undefined,
    0.42
  )
  g.box(0, front + 0.05, -0.42, w, 0.62, 0.12, pale, true)
  g.frame(tribune.x, tribune.z, Math.PI / 2)
  lettering(g, 'BAZA SPORTIVĂ NR. 3', 0, front + 0.05, 0.5, 0.4, 0x2f5f8c)
  g.frame(tribune.x, tribune.z, -Math.PI / 2)
  g.surface = surface.metal
  g.strut([-w / 2, base + 0.95, -0.05], [w / 2, base + 0.95, -0.05], 0.03, steel)
  g.strut([-w / 2, base + 0.5, -0.05], [w / 2, base + 0.5, -0.05], 0.022, steel)
  for (let x = -w / 2; x <= w / 2; x += 2.6) g.strut([x, base, -0.05], [x, base + 0.95, -0.05], 0.026, steel)
  // Changing rooms behind a barred door.
  g.surface = surface.canvas
  g.box(0, 0.62, -0.03, 2.2, 1.24, 0.08, dark)
}

/** Posts and frame of the scoreboard. The plates are painted elsewhere. */
function board(g: Batch) {
  g.frame(scoreboard.x, scoreboard.z, Math.PI)
  g.surface = surface.metal
  for (const s of [-1, 1]) {
    g.strut([s * 3.4, 0, -0.3], [s * 3.4, scoreboard.y + 1.9, -0.3], 0.09, steel)
    g.strut([s * 3.4, scoreboard.y - 1, -0.3], [s * 1.6, scoreboard.y + 1.6, -0.3], 0.05, steel)
  }
  g.box(0, scoreboard.y, -0.12, 8.1, 3.5, 0.18, green, true)
  g.box(0, scoreboard.y - 1.86, 0.2, 8.1, 0.06, 0.8, plank, true)
  g.strut([-4, scoreboard.y - 0.9, 0.58], [4, scoreboard.y - 0.9, 0.58], 0.022, steel)
}

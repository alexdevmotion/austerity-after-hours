import * as T from 'three'
import { Batch, surface } from '../../city/batch.ts'
import { glints } from '../../city/glints.ts'
import { lots } from '../../outer-capital.ts'
import { clamp, distance } from '../../world.ts'
import type { Shift, Line } from '../../life/shift.ts'
import {
  type Craft,
  type Update,
  cream,
  pine,
  rust,
  charcoal,
  scarlet,
  steel,
  lit,
  enamel,
  lathe,
  tube,
  neon,
} from './craft.ts'
import { vapour, sparks } from './vapour.ts'

const die = 0x638d84,
  dark = 0x213137,
  iron = 0x39464d,
  nickel = 0xb3b4a1
const red = 0x912720,
  brass = 0xd2993c,
  yellow = 0xf5c14a,
  green = 0x3c674e
const beltDepth = -15.01
const centres: Record<Line, number> = { inspection: -8, press: 8 }
const ease = (v: number) => {
  const a = clamp(v, 0, 1)
  return a * a * (3 - 2 * a)
}

function stripes(g: Batch, x: number, y: number, z: number, w: number, h: number, n: number) {
  g.surface = enamel
  g.panel(x, y, z, w, h, undefined, dark)
  for (let i = 0; i < n; i++) {
    const d = w / n,
      l = x - w * 0.5 + d * i,
      r = l + 0.47 * d,
      edge = 0.37 * d
    g.quad(
      [l, y - h * 0.5, z + 0.004],
      [r, y - h * 0.5, z + 0.004],
      [r + edge, y + h * 0.5, z + 0.004],
      [l + edge, y + h * 0.5, z + 0.004],
      yellow
    )
  }
}

function conveyor(g: Craft, x: number) {
  const z = beltDepth
  g.surface = steel
  g.solid(x, z, 12.32, 1.05, 1.05, 'metal')
  g.box(x, 0.674, z, 12.32, 0.314, 0.93, dark, true)
  for (let i = -5; i <= 5; i += 2) {
    for (const s of [-1, 1]) {
      const px = x + i * 1.14,
        pz = z + s * 0.411
      g.box(px, 0.361, pz, 0.143, 0.66, 0.129, pine)
      g.box(px, 0.087, pz, 0.31, 0.098, 0.242, iron)
      g.box(px, 0.777, pz, 0.39, 0.39, 0.143, die)
      g.box(px, 0.816, pz + s * 0.05, 0.078, 0.073, 0.088, nickel)
    }
    g.box(x + i * 1.14, 0.291, z, 0.118, 0.141, 0.87, iron, true)
  }
  g.surface = enamel
  for (const s of [-1, 1]) {
    const p = z + 0.469 * s
    g.box(x, 0.873, p, 12.34, 0.234, 0.11, die, true)
    g.box(x, 0.982, p, 12.37, 0.054, 0.15, nickel, true)
    for (let n = 0; n < 28; n++) g.box(x + (n - 13.5) * 0.436, 0.86, p + s * 0.06, 0.047, 0.044, 0.027, dark)
  }
  g.box(x, 0.931, z, 12.35, 0.181, 0.892, 0x354549, true)
  for (let i = 0; i < 58; i++) {
    const u = x + (i - 28.5) * 0.212
    g.box(u, 1.019, z, 0.196, 0.016, 0.845, 0x495351)
    g.box(u, 1.027, z, 0.051, 0.003, 0.817, 0x727975)
  }
  for (const u of [-5.98, 5.98]) {
    const p = x + u
    g.surface = enamel
    g.box(p, 0.897, z, 0.479, 0.389, 1.13, pine, true)
    stripes(g, p, 0.898, z + 0.576, 0.417, 0.25, 3)
  }
  // Separate baked shadow for each leg, plus a long contact for the bed.
  g.dots.quad(
    [x - 7.7, 0.05, z + 1.55],
    [x + 7.7, 0.05, z + 1.55],
    [x + 7.7, 0.05, z - 1.55],
    [x - 7.7, 0.05, z - 1.55],
    0x12161a
  )
}

/** The teeth and working surface are separate geometry from the casting.
 * The moving half of the press stops just above the current blank. */
function press(g: Craft) {
  const x = centres.press
  const z = beltDepth - 0.34
  g.surface = steel
  g.solid(x, z - 0.65, 2.96, 1.16, 4.35, 'metal')
  g.box(x, 2.42, z - 0.86, 2.46, 4.73, 0.79, die, true)
  g.box(x, 2.43, z - 0.446, 1.63, 2.47, 0.051, iron)
  for (const s of [-1, 1]) {
    const xx = x + s * 1.22
    g.box(xx, 2.27, z, 0.478, 2.331, 1.73, die, true)
    g.box(xx, 2.64, z + 0.67, 0.573, 0.329, 0.64, green, true)
    tube(g, xx, 1.24, z + 0.53, 0.13, 2.08, nickel, 12)
    g.box(xx, 1.198, z, 0.63, 0.183, 1.63, dark, true)
    g.box(xx, 3.83, z, 0.66, 1.719, 1.93, die, true)
    for (let i = -2; i <= 2; i++) g.box(xx, 3.75 + i * 0.145, z + 0.969, 0.47, 0.057, 0.058, iron)
    for (const y of [1.341, 2.549, 3.51]) tube(g, xx, y, z + 0.831, 0.094, 0.084, 0xd78c46, 9)
  }
  g.surface = enamel
  g.box(x, 3.875, z, 2.72, 1.57, 1.72, pine, true)
  g.box(x, 4.656, z, 3.364, 0.135, 2.111, die, true)
  g.box(x, 3.136, z, 3.299, 0.173, 2.05, iron, true)
  g.box(x, 3.47, z + 0.853, 1.91, 0.533, 0.182, green, true)
  stripes(g, x, 3.277, z + 1.029, 2.031, 0.221, 11)
  g.sign(11, x, 4.128, z + 0.924, 2.804, 0.462)
  for (let i = -3; i <= 3; i++) g.box(x + i * 0.29, 4.512, z + 0.863, 0.117, 0.052, 0.044, 0xb7bbb8)
  for (const s of [-1, 1]) {
    const xx = x + 0.77 * s
    g.box(xx, 1.764, z + 0.879, 0.37, 0.548, 0.21, brass, true)
    const knob = xx + 0.018 * s
    g.box(knob, 1.825, z + 1.025, 0.18, 0.141, 0.083, red, true)
    g.box(knob, 1.672, z + 1.025, 0.18, 0.072, 0.088, 0x46aa7d, true)
  }
  const cylinder = new Batch()
  cylinder.surface = enamel
  tube(cylinder, 0, 0.33, 0, 0.34, 1.82, nickel, 20)
  tube(cylinder, 0, 0.31, 0, 0.46, 0.39, dark, 20)
  tube(cylinder, 0, 0.044, 0, 0.306, 0.147, 0x818682, 20)
  cylinder.box(0, 0.248, 0, 1.993, 0.307, 1.083, die, true)
  cylinder.box(0, 0.058, 0, 0.814, 0.085, 0.84, 0x6a7377, true)
  stripes(cylinder, 0, 0.256, 0.552, 1.86, 0.209, 11)
  const ram = cylinder.emit(g.local, g.city.material, 'Presa mecanică • culisor')
  ram.position.set(x, 2.26, beltDepth)
  const spark = sparks(g.local, [x, 1.115, beltDepth], 48, 0.57)
  return (time: number, s?: Shift) => {
    const phase = s ? (s.verdict === 'stamp' ? s.progress : 0) : (time * 0.38) % 1
    const down = ease((phase - 0.048) / 0.314) * (1 - ease((phase - 0.416) / 0.458))
    ram.position.y = 2.28 - 1.167 * down
    spark(time, down > 0.91 && (!s || s.streak > 0) ? 1.34 : 0)
  }
}

function inspection(g: Craft) {
  const x = centres.inspection
  const z = beltDepth
  g.surface = enamel
  // Adjustable task light, twin signal towers and a dial gauge.
  for (const s of [-1, 1]) {
    const xx = x + s * 1.63
    g.box(xx, 1.68, z - 0.39, 0.081, 1.37, 0.094, iron, true)
    g.box(xx, 1.273, z - 0.38, 0.209, 0.573, 0.181, die, true)
    tube(g, xx, 1.56, z - 0.365, 0.124, 0.23, s > 0 ? red : green, 12)
    g.surface = lit
    tube(g, xx, 1.79, z - 0.365, 0.095, 0.082, s > 0 ? 0xff8046 : 0x50c487, 12)
    g.surface = enamel
    g.box(xx, 2.387, z - 0.298, 0.084, 0.162, 0.247, pine, true)
    g.box(xx, 2.18, z - 0.27, 1.061, 0.36, 0.078, dark, true)
    g.sign(s > 0 ? 29 : 30, xx, 2.184, z - 0.213, 0.993, 0.306)
    stripes(g, x + s * 2.612, 0.799, z + 0.552, 0.958, 0.164, 7)
  }
  g.box(x, 2.717, z - 0.333, 3.41, 0.2, 0.26, die, true)
  g.sign(10, x, 2.749, z - 0.167, 3.69, 0.562)
  neon(g, x, 2.426, z - 0.251, 1.821, 0xc0faff)
  g.box(x, 1.042, z, 1.19, 0.041, 0.832, 0x819591, true)
  for (let i = 0; i < 12; i++)
    g.box(x + (i - 5.5) * 0.092, 1.064, z + 0.333, 0.009, 0.005, i % 3 ? 0.056 : 0.144, iron)
  const a = x + 0.73
  tube(g, a, 1.03, z - 0.319, 0.058, 1.14, nickel, 12)
  g.box(a, 1.84, z - 0.348, 0.578, 0.389, 0.15, iron, true)
  g.panel(a, 1.84, z - 0.267, 0.51, 0.31, undefined, cream)
  for (let i = -5; i <= 5; i++) {
    const xx = a + i * 0.038
    g.box(
      xx,
      1.94 - i * i * 0.0019,
      z - 0.258,
      0.01,
      i % 2 ? 0.033 : 0.071,
      0.008,
      Math.abs(i) > 3 ? scarlet : dark
    )
  }
  g.box(a, 1.724, z - 0.205, 0.069, 0.069, 0.073, dark, true)
  const mesh = new Batch()
  mesh.box(0, 0.131, 0, 0.02, 0.262, 0.011, red, true)
  const pointer = mesh.emit(g.local, g.city.material, 'Ceas comparator')
  pointer.position.set(a, 1.723, z - 0.235)
  return (time: number, s?: Shift) => {
    const measured = s?.part.diameter ?? 64 + 2 * Math.sin(time)
    pointer.rotation.z = (64 - measured) * 0.203 * (1 - ease((s?.progress ?? 0) * 1.6))
  }
}

function annulus(holes: number, mat: T.Material, count: number) {
  const section = new T.Shape()
  section.absarc(0, 0, 0.208, 0, 2 * Math.PI, false)
  for (let i = -1; i < holes; i++) {
    const a = i * Math.PI * 0.5 + Math.PI * 0.25
    const r = i === -1 ? 0 : 0.141
    const hole = new T.Path()
    hole.absarc(Math.cos(a) * r, Math.sin(a) * r, i === -1 ? 0.041 : 0.025, 0, Math.PI * 2, true)
    section.holes.push(hole)
  }
  const shape = new T.ExtrudeGeometry(section, {
    depth: 0.054,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 1,
    curveSegments: 9,
  })
  shape.rotateX(-Math.PI / 2)
  const mesh = new T.InstancedMesh(shape, mat, count)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = 'Lotul de butuci • ' + holes
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

/** The carrier positions are continuous through the decision and reset.
 * A rejected casting slides to the return side while the next one arrives. */
function parts(g: Craft) {
  const stock = new T.MeshStandardMaterial({ color: 0xbcbeb3, metalness: 0.49, roughness: 0.36 })
  const normal = annulus(4, stock, 28),
    faulty = annulus(3, stock, 14)
  g.local.add(normal, faulty)
  normal.frustumCulled = faulty.frustumCulled = false
  const block = new T.Object3D()
  function place(x: number, y: number, z: number, holes: number, k: number) {
    const mesh = holes === 4 ? normal : faulty
    block.position.set(x, y, z)
    block.rotation.y = k
    block.updateMatrix()
    mesh.setMatrixAt(mesh.count++, block.matrix)
  }
  return (t: number, work?: Shift) => {
    normal.count = faulty.count = 0
    for (const id of ['inspection', 'press'] as const) {
      const s = work?.line === id ? work : undefined
      const x = centres[id]
      if (!s) {
        const flow = t * 0.38
        for (let i = -6; i < 6; i++) {
          const u = i - (flow % 1) + 1
          if (Math.abs(u) > 5.71) continue
          place(x + u, 1.072, beltDepth, 4, 0.34 * u)
        }
        continue
      }
      const press = s.line === 'press'
      const shift = ease((s.progress - (press ? 0.47 : 0.19)) / (press ? 0.53 : 0.81))
      const pushed = s.verdict === 'return' || s.verdict === 'miss'
      for (let k = -5; k <= 5; k++) {
        if (k + s.index >= s.parts.length || (k !== 0 && k + s.index < 0 && k > -3)) continue
        const part = s.parts[k + s.index]
        let lateral = k - shift,
          z = beltDepth
        if (!k && pushed) {
          z -= 0.44 * shift
          lateral = shift * 0.014
        }
        const y = 1.072 - (pushed && !k ? 0.42 * shift * shift : 0)
        place(x + lateral, y, z, press ? 4 : (part?.holes ?? 4), 0.16 * k)
      }
    }
    normal.instanceMatrix.needsUpdate = faulty.instanceMatrix.needsUpdate = true
  }
}

function furnace(g: Craft) {
  const x = -17.42,
    z = -21.8
  g.surface = surface.brick
  g.mass(x, z, 7.36, 5.84, 4.78, 0xb66b46)
  g.surface = steel
  for (const s of [-1, 1]) {
    const xx = x + s * 3.1
    g.box(xx, 2.95, z + 2.42, 0.51, 5.86, 0.42, iron)
    g.box(xx, 5.53, z + 2.42, 0.95, 0.25, 0.441, die)
    for (let k = 0; k < 8; k++) g.box(xx, 1.08 + k * 0.594, z + 2.642, 0.111, 0.11, 0.08, nickel)
  }
  g.box(x, 5.86, z, 7.66, 0.183, 5.02, iron, true)
  lathe(
    g,
    x,
    5.89,
    z,
    [
      [2.53, 0],
      [1.06, 2.32],
      [0.861, 2.68],
      [0.861, 12.41],
      [0.98, 12.59],
    ],
    iron,
    14
  )
  for (let i = 0; i < 4; i++) tube(g, x, 9.43 + i * 2.514, z, 0.944, 0.175, red, 14)
  g.box(x, 2.23, z + 2.41, 5.37, 3.54, 0.56, charcoal, true)
  g.box(x, 2.08, z + 2.72, 4.79, 2.849, 0.21, red, true)
  g.surface = lit
  for (let i = -6; i <= 6; i++) {
    const c = Math.abs(i)
    g.box(
      x,
      2.09 + i * 0.187,
      z + 2.863,
      4.33 - c * 0.037,
      0.176,
      0.153,
      c < 2 ? 0xffbe5b : c < 4 ? 0xff811c : 0xed4710,
      true
    )
  }
  g.surface = steel
  for (let n = -4; n <= 4; n++) {
    g.box(x + n * 0.485, 2.19, z + 3.038, 0.052, 3.16, 0.112, iron, true)
    g.box(x + n * 0.485, 3.492, z + 3.059, 0.208, 0.441, 0.139, iron, true)
  }
  g.box(x, 3.947, z + 2.832, 5.639, 0.362, 0.63, rust, true)
  g.box(x, 0.794, z + 3.214, 5.77, 0.421, 1.261, iron, true)
  g.solid(x, z + 3.19, 5.77, 1.46, 4.17, 'metal')
  g.box(x, 4.431, z + 2.607, 5.54, 0.58, 0.574, dark, true)
  stripes(g, x, 4.404, z + 2.906, 5.16, 0.322, 18)
  for (const s of [-1, 1]) {
    const xx = x + s * 2.96
    g.mass(xx, z + 4.25, 0.126, 1.28, 0.148, brass, 'metal')
    g.box(xx, 1.286, z + 3.44, 0.13, 0.115, 1.856, brass, true)
  }
  g.solid(x, z + 4.31, 5.98, 0.123, 1.25, 'metal')
  for (const y of [0.36, 0.883, 1.246]) g.box(x, y, z + 4.3, 6.21, 0.11, 0.113, brass, true)
  g.sign(14, x, 0.748, z + 4.401, 2.148, 0.382)
  g.pool(x, z + 5.9, 10.3, 8.7, 0xf07425)

  const glitter = glints()
  for (let i = -2; i <= 2; i++) glitter.add(g.point(x + i * 0.93, 2.04, z + 3.21), 0xff791c)
  const heat = glitter.finish(g.root, 'Lumina cuptorului', 10.48)
  const spark = sparks(g.local, [x, 1.82, z + 3.18], 81)
  return (time: number) => {
    const glow = 0.38 + 0.25 * Math.sin(time * 7.23) + 0.09 * Math.sin(time * 18)
    heat(glow)
    spark(time, 0.96 + glow * 0.92)
  }
}
export function plant(g: Craft): Update {
  conveyor(g, -8)
  conveyor(g, 8)
  const strike = press(g),
    sort = inspection(g)
  const hot = furnace(g)
  const showParts = parts(g)
  const chimney = vapour(g.local, [
    {
      source: [21.14, 37.77, -37.48],
      wind: [-36, 26, -18],
      size: 12.32,
      colour: 0x57534c,
      alpha: 0.31,
      seconds: 10.4,
      count: 22,
    },
    {
      source: [-21.14, 46.04, -37.48],
      wind: [-56, 36, -19],
      size: 16.55,
      colour: 0x484441,
      alpha: 0.34,
      seconds: 14.5,
      count: 27,
    },
    {
      source: [-17.42, 18.48, -21.8],
      wind: [-23, 24, -15],
      size: 8.59,
      colour: 0xe6dbad,
      alpha: 0.16,
      seconds: 8,
      count: 16,
    },
  ])
  const vapourLine = vapour(g.local, [
    {
      source: [-17.62, 2.74, -18.48],
      wind: [1.24, 6.47, 1.51],
      size: 2.26,
      colour: 0xf2a566,
      alpha: 0.13,
      seconds: 3.71,
      count: 14,
    },
    {
      source: [-13.41, 1.19, -14.89],
      wind: [0.64, 4.73, 0.42],
      size: 1.55,
      colour: 0xbbdcd8,
      alpha: 0.132,
      seconds: 3.6,
    },
    {
      source: [13.28, 1.14, -14.89],
      wind: [1.21, 4.55, 0.61],
      size: 1.53,
      colour: 0xe3cbe1,
      alpha: 0.145,
      seconds: 3.21,
    },
  ])
  return (sim) => {
    if (!g.root.visible) return
    const t = sim.time,
      work = sim.life.shift
    chimney(t)
    const close = distance(sim.player, lots.factory) < 85
    vapourLine(t, close)
    if (!close) return
    strike(t, work?.line === 'press' ? work : undefined)
    sort(t, work?.line === 'inspection' ? work : undefined)
    hot(t)
    showParts(t, work)
  }
}

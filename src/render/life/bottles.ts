import * as T from 'three'
import { Batch } from '../../city/batch.ts'
import { bottleSites } from '../../life/places.ts'
import { contact } from '../../models/forms.ts'
import { clamp } from '../../world.ts'
import { type Craft, type Update, charcoal, cream, enamel, lathe, lit, neon, steel, tube } from './craft.ts'

const cobalt = 0x116bb5
const azure = 0x43abe1
const oak = 0xd79c54

/** Distinct deposits for juice, cooking oil, milk and jam. The dark well
 * inside each rolled lip reads as an opening from shoulder height. */
function empty(g: Batch, x: number, y: number, z: number, type: number) {
  const shape = type % 4
  const jar = shape === 3
  const neck = [0.016, 0.017, 0.027, 0.038][shape]
  const shoulder = [0.166, 0.206, 0.184, 0.139][shape]
  const h = [0.25, 0.308, 0.263, 0.163][shape]
  const tint = [0x336944, 0x783c13, 0x8db3aa, 0x669897][shape]
  const shine = [0x6bb573, 0xc07730, 0xb9dada, 0x96beb5][shape]
  g.surface = steel
  lathe(
    g,
    x,
    y,
    z,
    [
      [0.036, 0.003],
      [0.045, 0.014],
      [0.045, shoulder - 0.019],
      [0.041, shoulder],
      [neck, h - (jar ? 0.015 : 0.048)],
      [neck, h],
    ],
    tint,
    10
  )
  tube(g, x, y + 0.012, z, 0.046, 0.006, shine)
  tube(g, x, y + h - 0.009, z, neck + 0.005, 0.012, shine)
  tube(g, x, y + h + 0.003, z, neck - 0.004, 0.0015, 0x141d19)
  g.surface = enamel
  for (const s of [-1, 1]) {
    const d = z + s * 0.043
    g.box(x - 0.015, y + shoulder * 0.56, d, 0.005, shoulder * 0.59, 0.003, 0xc0e1d6)
    if (!shape) {
      g.box(x + 0.008, y + 0.093, z + s * 0.045, 0.046, 0.047, 0.003, 0xfada94)
      g.box(x + 0.008, y + 0.097, z + s * 0.047, 0.043, 0.014, 0.002, 0xb0321f)
    }
  }
}

function basket(g: Batch, x: number, y: number, z: number, count: number) {
  g.surface = enamel
  g.box(x, y + 0.014, z, 0.373, 0.027, 0.265, 0x174366)
  for (const s of [-1, 1]) {
    for (const [h, w] of [
      [0.038, 0.041],
      [0.123, 0.042],
      [0.158, 0.013],
    ]) {
      g.box(x, y + h, z + s * 0.13, 0.387, w, 0.016, h > 0.13 ? azure : cobalt)
      g.box(x + s * 0.183, y + h, z, 0.018, w, 0.258, h > 0.13 ? azure : cobalt)
    }
    for (let k = -3; k <= 3; k++) {
      g.box(x + k * 0.06, y + 0.083, z + s * 0.13, 0.012, 0.142, 0.017, cobalt)
    }
    for (let k = -1; k <= 1; k++) {
      g.box(x + s * 0.183, y + 0.085, z + k * 0.058, 0.015, 0.15, 0.016, cobalt)
    }
    g.box(x, y + 0.089, z + s * 0.14, 0.108, 0.107, 0.005, 0x216798)
    g.box(x, y + 0.084, z + s * 0.144, 0.034, 0.05, 0.004, cream)
    g.box(x, y + 0.117, z + s * 0.144, 0.017, 0.024, 0.004, cream)
    g.box(x, y + 0.128, z + s * 0.144, 0.023, 0.007, 0.004, cream)
    g.surface = steel
    g.strut([x + s * 0.189, y + 0.079, z], [x + s * 0.183, y + 0.336, z], 0.01, 0xd3c6a9)
    g.strut([x + s * 0.183, y + 0.336, z], [x + s * 0.094, y + 0.42, z], 0.011, 0xd3c6a9)
    g.box(x + s * 0.193, y + 0.108, z, 0.01, 0.03, 0.031, 0xddd4ab)
    g.surface = enamel
  }
  g.box(x, y + 0.42, z, 0.208, 0.032, 0.037, oak)
  g.box(x, y + 0.438, z, 0.163, 0.006, 0.02, 0xffcf84)
  for (let i = 0; i < count; i++) {
    const u = [-1, 1, -1, 1, 0, 0][i],
      v = [1, -1, -1, 1, 1, -1][i]
    empty(g, x + u * 0.113, y + 0.026, z + v * 0.061, i)
  }
}

/** Share three immutable models among all sites. A pickup moves toward the
 * player for the reach half of the same hand animation used at the till. */
export function bottleCarriers(scene: T.Scene, material: T.Material, camera: T.PerspectiveCamera): Update {
  const stock = new Map<number, T.Object3D>()
  const crates = bottleSites.map(({ at, count }) => {
    if (!stock.has(count)) {
      const sample = new T.Group()
      const batch = new Batch()
      basket(batch, 0, 0.034, 0, count)
      batch.emit(sample, material, 'Sticle și borcane')
      contact(sample, 0.633, 0.5)
      stock.set(count, sample)
    }
    const model = stock.get(count)!.clone()
    model.position.set(at.x, 0, at.z)
    model.rotation.y = at.yaw
    model.visible = false
    scene.add(model)
    return model
  })
  return (g) => {
    const carry = g.life.bottles
    for (let i = 0; i < crates.length; i++) {
      const site = bottleSites[i],
        p = site.at,
        model = crates[i]
      const done = g.pocket.book.collected & (1 << i)
      const phase = done && carry.last === site ? clamp((g.time - carry.lifted) / 0.52, 0, 1) : 1
      model.visible =
        (!done || phase < 1) && (camera.position.x - p.x) ** 2 + (camera.position.z - p.z) ** 2 < 40 * 40
      if (!model.visible) continue
      const t = done ? phase * phase * (3 - 2 * phase) : 0
      model.position.set(
        p.x + (g.hero.x - p.x) * t * 0.82,
        t * (1.16 - 0.37 * t),
        p.z + (g.hero.z - p.z) * t * 0.82
      )
      model.rotation.z = t * 0.12
      model.scale.setScalar(1 - 0.8 * clamp((t - 0.75) * 4, 0, 1))
      model.children[1].visible = !done
    }
  }
}

// A single row of sorted returns fits on the tile dado. Use a short
// profile here. Only the close bottles on the sill have lips and labels.
function sortingRack(g: Craft) {
  const x = -20.281,
    z = -20.82
  g.surface = enamel
  g.box(x, 1.392, z - 0.043, 2.447, 2.461, 0.097, 0x26373a)
  for (const s of [-1, 0, 1]) g.box(x + s * 1.193, 1.385, z + 0.046, 0.051, 2.658, 0.206, 0x5c4334)
  for (let j = 0; j < 5; j++) {
    const y = 0.381 + j * 0.431
    g.box(x, y, z + 0.031, 2.492, 0.046, 0.179, 0xc1894e)
    for (let i = 0; i < 16; i++) {
      if ((i * 11 + 19 * j) % 13 < 3) continue
      const xx = x - 0.14 * 7.5 + 0.14 * i
      const shade = (j + (i >> 2)) % 4
      const h = [0.268, 0.294, 0.158, 0.258][shade]
      lathe(
        g,
        xx,
        y + 0.024,
        z + 0.04,
        [
          [0.048, 0],
          [0.048, h - 0.063],
          [0.024, h - 0.024],
          [0.024, h],
        ],
        [0x9abdb3, 0x326055, 0x8c5124, 0x3e613b][shade],
        6
      )
      g.box(xx - 0.021, y + h * 0.45, z + 0.079, 0.006, h * 0.46, 0.009, 0xb0c3aa)
    }
    for (const i of [-1, 1]) g.box(x + i * 0.774, y + 0.053, z + 0.103, 0.774, 0.051, 0.041, 0xe6b968)
  }
  g.box(x, 2.765, z, 2.57, 0.344, 0.15, 0x30485a)
  g.signs.ticket(g, 'AMBALAJE', x, 2.76, z + 0.08, 2.44, 0.307)
  g.station(-21.627, -15.86, Math.PI / 2)
  g.box(0, 0.633, 0.015, 8.314, 1.209, 0.027, 0x47756b)
  g.box(0, 1.228, 0.038, 8.314, 0.071, 0.103, 0xdec99d)
  g.poster('soda', -0.412, 2.211, 0.107, 1.27)
  g.poster('milk', 1.609, 2.211, 0.107, 1.27)
  for (const n of [-1, 0, 1]) {
    g.box(-1.535 + n * 0.168, 1.23, 0.071, 0.044, 2.31, 0.069, 0x253f47)
  }
  g.reset()
  neon(g, -20.004, 3.291, -16.053, 2.364, 0xc8f7ef)
  for (const s of [-1, 1]) g.strut([-20.004 + s, 3.311, -16.053], [-20.004 + s, 4.474, -16.053], 0.011, charcoal)
}

/** This opening replaces the first two panes above the existing concrete
 * sill. The hinged side lights are set back from the pass-through. */
export function returnWindow(g: Craft) {
  sortingRack(g)
  const x = -19.865,
    z = -11.8
  g.surface = enamel
  g.box(x, 0.809, z, 3.892, 0.241, 0.205, 0x388082)
  g.box(x, 0.954, z + 0.061, 3.97, 0.077, 0.482, 0xd0a66f, true)
  g.box(x, 0.944, z + 0.308, 3.97, 0.061, 0.02, charcoal)
  for (const side of [-1, 1]) {
    const px = x + side * 1.41
    g.streetGlass.panel(px, 1.67, z + 0.012, 1.006, 1.343, undefined, 0x90b9be)
    for (const d of [0.86, 1.95]) g.box(x + side * d, 2.025, z, 0.065, 2.691, 0.173, 0x225661)
    g.box(px, 1.652, z + 0.012, 1.105, 0.043, 0.106, 0x2d6872)
    g.box(x + side * 0.87, 1.622, z + 0.087, 0.031, 1.245, 0.02, 0xe6d6ad)
    g.box(px, 2.193, z + 0.073, 1.019, 0.225, 0.03, 0x254557)
    g.signs.ticket(g, side === -1 ? '2 BUC. • 1 LEU' : 'AMBALAJE', px, 2.196, z + 0.095, 0.963, 0.181)
  }
  g.box(x, 2.469, z, 3.938, 0.196, 0.24, 0x306576, true)
  g.box(x, 2.925, z + 0.04, 3.92, 0.771, 0.275, 0x163146, true)
  g.signs.ticket(g, 'STICLE ȘI BORCANE', x, 2.934, z + 0.187, 3.781, 0.669)
  neon(g, x, 2.372, z + 0.202, 1.506, 0xfce8b6)
  g.pool(x, z + 0.79, 4.76, 3.51, 0xc6a06b)

  basket(g, x - 1.396, 1.001, z + 0.188, 6)
  for (let i = 0; i < 3; i++) empty(g, x - 0.677 + 0.145 * i, 1, z + 0.13, [2, 0, 1][i])
  for (let i = 0; i < 3; i++) empty(g, x + 1.285 + 0.139 * i, 1, z + 0.19, [3, 3, 2][i])
  // A skein of old receipts on a spike, a stamp and a dish for small change.
  g.surface = steel
  tube(g, x + 0.686, 0.999, z + 0.103, 0.113, 0.023, 0xa49d89, 12)
  tube(g, x + 0.686, 1.017, z + 0.103, 0.007, 0.205, 0xc4bda8, 6)
  g.box(x + 0.68, 1.046, z + 0.099, 0.17, 0.047, 0.117, 0xe7d3a5)
  tube(g, x + 0.485, 0.994, z + 0.02, 0.057, 0.032, 0x752d26, 12)
  lathe(
    g,
    x + 0.485,
    1.023,
    z + 0.02,
    [
      [0.031, 0],
      [0.019, 0.043],
      [0.036, 0.064],
      [0.029, 0.089],
    ],
    0x693b29
  )
  lathe(
    g,
    x + 0.268,
    0.994,
    z + 0.123,
    [
      [0.066, 0],
      [0.11, 0.018],
      [0.117, 0.027],
    ],
    0x72653a,
    14
  )
  for (let i = 0; i < 4; i++)
    tube(
      g,
      x + 0.268 + ((i % 2) - 0.5) * 0.064,
      1.021 + 0.002 * i,
      z + 0.097 + (i >> 1) * 0.056,
      0.023,
      0.004,
      0xe7b555,
      10
    )
  g.surface = lit
  for (const side of [-1, 1]) g.box(x + side * 1.848, 2.505, z + 0.129, 0.069, 0.053, 0.015, 0xffbc53)
  g.surface = enamel
}

import { Batch, surface } from '../../city/batch.ts'
import {
  type Craft,
  type Update,
  enamel,
  lit,
  cream,
  pine,
  scarlet,
  gold,
  tube,
  lathe,
  ellipsoid,
  halfPi,
  turn,
} from './craft.ts'
import { oak, bark, cedar, snow, birch, lantern, roof, fence } from './timber.ts'
import { farmPig } from '../../models/farm/pig.ts'
import { farmBird } from '../../models/farm/bird.ts'
import { sheepdog } from '../../models/farm/dog.ts'
import { place } from '../../life/places.ts'
import { clamp, distance } from '../../world.ts'

function pen(g: Craft) {
  const x = -11.825,
    z = -22.843
  const straw = 0xce9b51
  g.surface = enamel
  for (const s of [-1, 1]) {
    const u = x + s * 4.44
    fence(g, u, z, 8.728, halfPi, 1.27, true)
    fence(g, x + s * 3.247, -18.475, 2.411, 0, 1.179, true)
  }
  g.surface = enamel
  g.surface = surface.wood
  // The manger is recessed into the rail so the pig stays in view.
  g.solid(x, -18.453, 4.105, 0.161, 0.622, 'wood')
  for (let i = 0; i < 2; i++) g.box(x, 0.217 + i * 0.319, -18.446, 4.154, 0.121, 0.156, oak)
  for (const s of [-1, 1]) {
    g.mass(x + s * 1.781, -18.42, 0.156, 0.842, 0.183, cedar, 'wood')
    g.box(x + s * 1.781, 0.851, -18.42, 0.177, 0.084, 0.191, snow, true)
  }
  for (const d of [0, 0.222]) {
    g.box(x, 0.567, -18.457 + d, 4.081, 0.04, 0.063, birch)
  }
  g.surface = surface.vertical
  g.mass(x, -26.317, 9.167, 3.319, 0.153, bark, 'wood')
  g.mass(x, -25.03, 9.325, 0.251, 2.608, cedar, 'wood')
  for (const s of [-1, 1]) {
    g.mass(x + 4.404 * s, -24.968, 0.168, 3.269, 2.931, cedar, 'wood')
    g.mass(x + 4.411 * s, -23.325, 0.22, 3.277, 0.265, bark, 'wood')
    g.strut([x + 4.39 * s, 2.031, -23.306], [x + 3.379 * s, 3.078, -23.306], 0.114, cedar)
  }
  for (let j = 0; j < 20; j++) {
    const u = x + (j - 9.5) * 0.443
    g.box(u, 1.729, -26.203, 0.417, 3.23, 0.113, j % 3 ? oak : cedar)
    g.box(u, 3.241, -23.508, 0.138, 0.152, 2.532, bark, true)
  }
  roof(g, x, 3.419, -24.797, 5.067, 2.626, 1.866, 0.576)
  lantern(g, x + 3.504, 2.434, -22.971)
  g.strut([x + 3.504, 2.793, -22.971], [x + 3.504, 3.319, -22.971], 0.019, bark)
  for (let i = 0; i < 4; i++) {
    const u = x + (i - 1.6) * 2.338
    ellipsoid(g, u, 0.394, -24.629, 2.481, 0.731, 1.589, straw, 12, 5)
  }
  for (let j = 0; j < 1426; j++) {
    const u = x + (g.random() - 0.5) * 8.937,
      v = -18.74 - g.random() * 7.291
    const base = v < -23.844 ? 0.294 + (v < -24.21 && v > -25.136 ? 0.326 : 0) : 0.013
    const h = 0.01 + g.random() * 0.082,
      dx = (g.random() - 0.5) * 0.493
    g.strut([u, base, v], [u + dx, base + h, v + g.random() * 0.263], 0.012, j % 2 ? 0xa87834 : 0xffdd85)
  }
  // Bits of snow cling to the slats outside the open front.
  for (const s of [-1, 1]) {
    ellipsoid(g, x + 4.37 * s, 0.077, -18.703, 1.547, 0.371, 1.302, snow, 10, 5)
    g.box(x + 0.617, 1.054, -26.087, 8.781, 0.112, 0.128, birch, true)
  }
  g.pool(x, -24.18, 13.631, 6.302)
  g.pool(x, -19.066, 11.563, 2.84)
  g.box(-10.689, 0.064, -19.967, 1.471, 0.104, 0.369, oak, true)
  g.box(-10.689, 0.159, -19.786, 1.446, 0.164, 0.063, cedar, true)
  for (const s of [-1, 1]) g.box(-10.689 + s * 0.711, 0.145, -19.972, 0.069, 0.151, 0.382, cedar, true)
}

function hay(g: Craft, x: number, z: number, r: number) {
  g.surface = enamel
  const h = r * 2.507
  g.solid(x, z, r * 1.348, r * 1.381, h, 'wood')
  lathe(
    g,
    x,
    0.019,
    z,
    [
      [r * 0.806, 0],
      [r, 0.58 * h],
      [0.817 * r, 0.816 * h],
      [0.516 * r, 0.923 * h],
      [0.02 * r, 1.003 * h],
    ],
    0xc28a41,
    11
  )
  lathe(
    g,
    x,
    0.06,
    z,
    [
      [r * 0.956, 0.688 * h],
      [0.71 * r, 0.887 * h],
      [0.51 * r, 0.946 * h],
      [0.06, 1.027 * h],
    ],
    snow,
    11
  )
  tube(g, x, 0.74 * h, z, 0.09, 0.491 * h, oak, 7)
  for (let i = 0; i < 140; i++) {
    const a = turn * 2 * g.random(),
      s = Math.cos(a),
      q = Math.sin(a)
    const b = r * (0.936 + g.random() * 0.16)
    const y = h * g.random() * 0.272
    g.strut(
      [x + 0.803 * r * s, y, z + 0.804 * r * q],
      [x + b * s, h * 0.568 + g.random() * r * 0.344, z + b * q],
      0.028,
      i % 3 ? 0xb38349 : 0xd9af6b
    )
  }
  g.pool(x, z, r * 3.55, r * 3.23)
}

function barn(g: Craft) {
  g.station(-29.261, -33.954, 1.32)
  g.surface = enamel
  for (const s of [-1, 1]) {
    g.surface = surface.vertical
    g.mass(s * 10.296, 0, 0.204, 5.851, 10.994, oak, 'wood')
    g.mass(s * 7.018, 5.516, 6.782, 5.726, 0.231, bark, 'wood')
    g.box(s * 7.021, 3.147, 5.708, 6.623, 5.158, 0.213, cedar)
    for (let i = 0; i < 17; i++)
      g.box(s * (4.026 + i * 0.363), 3.091, 5.863, 0.321, 5.078, 0.231, i % 2 ? oak : cedar)
    g.strut([s * 4.03, 1.081, 6.019], [s * 9.953, 5.518, 6.019], 0.173, bark)
    g.strut([s * 4.03, 5.518, 6.024], [s * 9.953, 1.081, 6.024], 0.173, bark)
    g.box(s * 3.493, 3.008, 5.711, 0.346, 6.038, 0.419, bark)
    lantern(g, s * 3.46, 3.013, 6.031)
    hay(g, s * 2.469, -2.631, 1.79)
    for (let j = 0; j < 3; j++) {
      const z = 5.28 - j * 5.264
      g.box(10.36 * s, 3.004, z, 0.217, 5.833, 0.295, bark)
      g.strut([s * 10.36, 3.956, z], [s * 8.859, 5.638, z], 0.081, birch)
    }
  }
  g.surface = surface.boarding
  g.mass(0, -5.43, 20.854, 5.946, 0.362, oak, 'wood')
  g.box(0, 5.661, 0, 20.921, 0.539, 11.529, cedar, true)
  g.box(0, 5.249, 5.719, 20.841, 0.419, 0.258, bark, true)
  g.box(0, 2.911, -5.304, 20.676, 0.326, 0.268, bark, true)
  g.pool(0, 2.141, 27.817, 16.986)
  roof(g, 0, 6.039, 0, 11.263, 6.52, 5.135, 3.91, 0.73)
  g.reset()
  hay(g, -30.974, -13.477, 2.226)
  hay(g, -26.889, -17.394, 2.687)
  hay(g, -34.653, -18.892, 2.379)
  // Adjustable roof on four posts, over a loft of winter feed.
  const x = 24.314,
    z = -31.153
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      const u = x + s * 4.136,
        v = z + q * 3.062
      g.mass(u, v, 0.248, 7.146, 0.23, oak, 'wood')
      for (let k = 0; k < 8; k++) g.box(u, 2.782 + 0.548 * k, v + 0.129, 0.091, 0.109, 0.049, bark)
      g.box(u, 7.149, v, 0.324, 0.129, 0.312, snow, true)
    }
  g.mass(x, z, 8.543, 0.411, 6.412, cedar, 'wood')
  g.mass(x, z, 8.11, 4.301, 5.979, 0xa87542, 'wood')
  for (let i = 0; i < 21; i++)
    for (let j = 0; j < 6; j++) {
      const u = x + (i - 10) * 0.367,
        v = z + 2.982 + 0.051 * g.random()
      g.box(u, 0.708 + j * 0.637, v, 0.361, 0.637, 0.496, j % 2 ? 0xbd863e : 0xc79552, true)
    }
  roof(g, x, 5.517, z, 5.01, 4.108, 2.789, 2.24)
}

export function homestead(g: Craft) {
  pen(g)
  barn(g)
  // Smaller outbuildings share the shingle and carved wood vocabulary.
  g.station(16.876, -14.351, -0.673)
  g.surface = surface.vertical
  g.mass(0, 0, 8.51, 3.067, 5.13, oak, 'wood')
  for (let j = -13; j <= 13; j++) g.box(j * 0.303, 1.578, 2.569, 0.263, 2.986, 0.124, j % 2 ? cedar : 0x7d5039)
  g.box(0, 1.784, 2.683, 7.985, 0.124, 0.198, bark, true)
  g.box(-1.88, 1.378, 2.733, 1.991, 2.687, 0.171, 0x44332f)
  g.box(-1.88, 1.371, 2.838, 1.784, 2.506, 0.071, pine)
  g.box(-1.336, 1.132, 2.888, 0.237, 0.073, 0.105, gold)
  for (const x of [1.579, 2.981]) {
    g.box(x, 1.978, 2.766, 1.315, 1.369, 0.128, 0x52412c)
    g.surface = lit
    g.panel(x, 1.978, 2.833, 1.13, 1.177, undefined, 0xac6731)
    g.surface = enamel
    g.box(x, 1.978, 2.852, 0.073, 1.21, 0.059, 0xbb9367)
    g.box(x, 2.188, 2.856, 1.21, 0.06, 0.062, 0xbb9367)
  }
  roof(g, 0, 3.356, 0.138, 4.944, 3.59, 2.353, 1.51)
  g.reset()
  // Doghouse is well clear of the route from the cart gate to Veta.
  g.surface = surface.boarding
  g.mass(1.681, -10.65, 1.342, 1.046, 1.52, oak, 'wood')
  roof(g, 1.681, 1.128, -10.65, 0.811, 0.934, 0.612, 0.018)
  g.box(1.681, 0.387, -9.873, 0.782, 0.804, 0.081, 0x281e1a)
  g.box(1.681, 0.773, -9.868, 0.627, 0.304, 0.094, 0x281e1a)
  lathe(
    g,
    0.191,
    0.012,
    -11.08,
    [
      [0.193, 0.001],
      [0.218, 0.122],
      [0.172, 0.137],
      [0.148, 0.077],
    ],
    scarlet,
    11
  )
  tube(g, 0.191, 0.096, -11.08, 0.153, 0.008, 0x73999e, 10)
  g.pool(1.554, -10.669, 3.15, 3.382)
}

export function yardAnimals(g: Craft): Update {
  let pig: ReturnType<typeof farmPig> | undefined
  let dog: ReturnType<typeof sheepdog> | undefined
  const feed = new Batch()
  feed.surface = enamel
  for (let i = 0; i < 17; i++) {
    const x = -10.743 + (g.random() - 0.5) * 0.772,
      z = -19.991 + (g.random() - 0.5) * 0.207
    ellipsoid(feed, x, 0.127 + g.random() * 0.047, z, 0.134, 0.069, 0.087, i % 2 ? birch : cream, 7, 3)
  }
  const bowl = feed.emit(g.local, g.city.material, 'Fărîmituri')
  const pigHome = place('village', -11.12, 20.67),
    dogHome = place('village', -1.386, 11.829)
  const birds = [
    [-18.02, 25.41, 2.41],
    [-18.39, 26.176, -0.79],
    [-19.514, 24.719, 0.632],
    [-17.851, 27.871, -2.409],
    [5.82, 27.072, 0.45],
    [6.816, 26.412, 0.17],
  ].map(([x, d, yaw], i) => ({
    x,
    d,
    yaw,
    i,
    p: place('village', x, d),
    bird: undefined as ReturnType<typeof farmBird> | undefined,
  }))
  return (sim) => {
    const family = sim.life.family
    const t = sim.time + sim.life.panelTime + family.time + (sim.life.moving?.at ?? 0)
    const pigNear = distance(sim.player, pigHome) < 46 && !sim.pocket.book.ignat
    const fed = sim.time - sim.life.fed
    if (pigNear && !pig) {
      pig = farmPig(0.115)
      pig.root.position.set(-11.12, 0.021, -20.67)
      pig.root.rotation.y = -2.468
      g.local.add(pig.root)
    }
    bowl.visible = pigNear && fed < 7.7
    if (pig) {
      pig.root.visible = pigNear
      if (pigNear) {
        const feed = clamp(Math.min(fed * 1.534, (8.3 - fed) * 1.47), 0, 1)
        pig.root.rotation.y = -2.472 + 0.016 * Math.sin(t * 0.873)
        pig.animate(t, feed)
      }
    }
    const dogNear = family.active ? family.time >= 2.87 : distance(sim.player, dogHome) < 39
    if (dogNear && !dog) {
      dog = sheepdog()
      dog.root.rotation.y = 1.927
      g.local.add(dog.root)
    }
    if (dog) {
      dog.root.visible = dogNear
      if (dogNear) {
        const player = distance(dogHome, sim.player)
        const look = Math.atan2(sim.player.x - dogHome.x, sim.player.z - dogHome.z)
        const a = 1.926 + clamp(Math.atan2(Math.sin(look - 1.926), Math.cos(look - 1.926)), -0.24, 0.24)
        if (family.active) dog.root.position.set(-2.409, 0.025, -11.347)
        else dog.root.position.set(-1.386, 0.025, -11.829)
        dog.root.rotation.y = family.active ? -2.68 : player < 5 ? a : 2.08
        dog.animate(
          t,
          player < 3 ? 0.05 : Math.max(0, Math.sin(0.801 * t + 0.61)) * Math.max(0, Math.cos(0.487 * t))
        )
      }
    }
    for (const row of birds) {
      const near = distance(sim.player, row.p) < 28
      if (near && !row.bird) {
        row.bird = farmBird(!row.i, row.i)
        g.local.add(row.bird.root)
      }
      const m = row.bird
      if (!m) continue
      m.root.visible = near
      if (!near) continue
      const danger = distance(sim.player, row.p)
      const u = clamp((2.25 - danger) * 0.62, 0, 1)
      const step = Math.sin(t * 1.287 + row.i * 6.992)
      const retreat = u * (0.4 + u * 0.36)
      m.root.position.set(
        row.x + retreat * Math.sign(sim.player.x - row.p.x),
        0.024,
        -row.d + retreat * Math.sign(sim.player.z - row.p.z)
      )
      m.root.rotation.y = row.yaw + 0.145 * step
      m.animate(t, 0.22 + 0.38 * Math.max(0, step))
    }
  }
}

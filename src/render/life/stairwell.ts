import type * as T from 'three'
import { Batch, surface } from '../../city/batch.ts'
import { makePerson } from '../../models/people.ts'
import {
  type Update,
  type Craft,
  enamel,
  charcoal,
  pine,
  cream,
  halfPi,
  turn,
  slab,
  tiles,
  tube,
} from './craft.ts'

const faded = 0x6a9184,
  egg = 0xf2deb3,
  post = 0x954324,
  bronze = 0xb19656

function jamb(g: Craft, span: number, h: number, ink: number) {
  for (const s of [-1, 1]) {
    g.mass(span * 0.5 * s, 0, 0.137, h, 0.296, ink, 'wood')
    g.box(span * 0.5 * s, 1.34, 0.166, 0.205, 2.695, 0.055, ink, true)
  }
  g.box(0, h, 0, span + 0.208, 0.147, 0.38, ink, true)
  slab(g, 0, (3.49 + h) * 0.5, 0, span + 0.099, 3.49 - h, 0.209, egg)
}

function front(g: Craft) {
  const x = 21.287
  g.surface = enamel
  for (const s of [-1, 1]) {
    const u = x + 1.498 * s
    g.mass(x + s * 1.713, -13.737, 0.482, 4.911, 0.439, 0x758674)
    g.mass(u, -13.721, 0.13, 3.081, 0.297, pine, 'metal')
    g.box(u, 1.481, -13.249, 0.137, 2.92, 1.077, pine, true)
    g.box(u, 1.576, -12.688, 0.16, 2.68, 0.041, 0x385047)
    g.box(u - s * 0.093, 1.711, -13.238, 0.073, 1.489, 0.92, charcoal)
    g.streetGlass.quad(
      [u - s * 0.143, 0.948, -12.682],
      [u - s * 0.143, 0.948, -13.709],
      [u - s * 0.143, 2.624, -13.709],
      [u - s * 0.143, 2.624, -12.682],
      0x93b4b1
    )
    g.box(u - s * 0.149, 1.246, -12.789, 0.167, 0.376, 0.071, bronze)
    g.solid(u, -13.226, 0.172, 1.107, 3.031, 'metal')
  }
  slab(g, x, 3.907, -13.741, 3.813, 1.879, 0.489, 0x647568)
  g.box(x, 3.061, -13.681, 3.296, 0.166, 0.297, pine, true)
  g.box(x, 3.653, -11.745, 3.494, 0.866, 0.277, 0x275251)
  g.signs.ticket(g, 'SCARA  B', x, 3.646, -11.597, 2.793, 0.723)
  for (const s of [-1, 1]) {
    const u = x + 1.692 * s
    g.strut([u, 3.874, -11.726], [u, 3.391, -12.817], 0.035, pine)
    g.box(u, 3.64, -11.587, 0.061, 0.849, 0.076, 0x436460)
  }
  g.box(18.921, 2.406, -13.389, 1.399, 0.549, 0.171, pine)
  g.signs.ticket(g, 'BLOC   32', 18.921, 2.403, -13.292, 1.326, 0.483)
  slab(g, x, 3.266, -12.758, 4.411, 0.211, 2.327, 0xaba191)
  g.box(x, 3.182, -11.605, 4.47, 0.177, 0.061, pine, true)
  g.surface = surface.light
  g.box(x, 3.122, -12.484, 1.08, 0.054, 0.21, 0xf2dfac, true)
  g.pool(x, -12.901, 5.51, 5.118, 0xf0af6c)
}

function letterboxes(g: Craft) {
  g.station(23.078, -17.131, -halfPi)
  g.surface = enamel
  g.mass(0, 0, 4.679, 2.309, 0.212, 0x323937, 'metal')
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const u = (i - 2) * 0.404 + 0.996,
        y = 0.65 + 0.35 * j
      const ours = i === 0 && j === 3
      g.box(u, y, 0.123, 0.391, 0.331, 0.074, ours ? 0x9e4a31 : (i + j) % 3 ? 0x557670 : faded)
      g.panel(u, y + 0.076, 0.168, 0.294, 0.033, undefined, 0x171d1e)
      g.box(u, y + 0.097, 0.183, 0.327, 0.019, 0.045, 0xbaa98c, true)
      g.panel(u - 0.028, y - 0.051, 0.167, 0.19, 0.075, undefined, cream)
      if (ours) {
        g.signs.ticket(g, 'AP.  16', u - 0.028, y - 0.051, 0.176, 0.19, 0.075)
        g.box(u, y + 0.055, 0.193, 0.196, 0.134, 0.017, 0xead8b9)
        g.box(u - 0.036, y + 0.005, 0.206, 0.084, 0.013, 0.013, post)
      } else g.panel(u - 0.028, y - 0.047, 0.182, 0.047, 0.018, undefined, charcoal)
      g.box(u + 0.129, y - 0.073, 0.166, 0.027, 0.02, 0.026, 0xccb589)
    }
  g.box(-1.064, 1.364, 0.165, 2.178, 1.727, 0.078, 0x775134)
  g.box(-1.067, 1.361, 0.214, 2.033, 1.58, 0.037, 0x937052)
  g.signs.ticket(g, 'AVIZIER', -1.11, 1.947, 0.247, 1.579, 0.39)
  for (const j of [0, 1, 2]) {
    const u = -1.047 + 0.581 * (j - 1),
      y = 1.227 - 0.108 * j
    g.panel(u, y, 0.252, 0.498, 0.705, undefined, 0xe5d6b3)
    g.box(u, y + 0.314, 0.268, 0.044, 0.058, 0.021, post)
    g.box(u, y + 0.242, 0.271, 0.27, 0.031, 0.023, charcoal)
    for (let i = 0; i < 9; i++) {
      const v = y + 0.161 - i * 0.041
      g.panel(u - 0.022, v, 0.261, 0.332 + g.random() * 0.071, 0.011, undefined, 0x514847)
    }
    g.box(u + 0.081, y - 0.243, 0.266, 0.124, 0.05, 0.009, 0x6e6257)
  }
  g.reset()
}
function stair(g: Craft) {
  front(g)
  g.surface = surface.render
  g.mass(23.271, -20.907, 0.424, 4.979, 14.89, 0xb7b39d)
  g.solid(12.51, -28.031, 21.926, 0.543, 4.884)
  g.box(10.49, 2.442, -28.031, 17.892, 4.884, 0.543, 0xad9b87)
  g.box(22.479, 2.442, -28.031, 1.988, 4.884, 0.543, 0xad9b87)
  g.box(20.475, 3.794, -28.031, 2.205, 2.211, 0.543, 0xad9b87)
  g.mass(1.621, -21.649, 0.23, 4.73, 13.027, 0x777e70)
  // The lift and the upstairs landing continue around the corner beyond
  // the glass panel. The grocery is on the other side of a solid wall.
  tiles(g, 20.355, -20.587, 5.618, 14.36, 9, 23, 0xa18b72, 0xc0ad8e)
  g.surface = surface.render
  g.box(18.3, 1.092, -27.741, 2.078, 2.092, 0.099, faded)
  g.box(22.32, 1.092, -27.741, 1.61, 2.092, 0.099, faded)
  g.box(23.003, 1.029, -20.902, 0.108, 2.063, 13.78, faded)
  g.box(22.946, 2.109, -20.916, 0.081, 0.087, 13.73, pine)
  g.station(17.398, -20.589, halfPi)
  g.surface = surface.wood
  jamb(g, 2.635, 2.661, 0x82421e)
  g.box(0, 2.868, 0.144, 1.141, 0.387, 0.059, charcoal)
  g.signs.ticket(g, 'AP.  16', 0, 2.867, 0.182, 1.034, 0.333)
  for (const i of [-1, 1]) {
    g.box(i * 1.402, 0.307, 0.093, 0.149, 0.622, 0.211, bronze, true)
    g.box(i * 1.412, 1.14, 0.161, 0.163, 0.283, 0.147, 0x543726)
  }
  g.reset()
  // The face of number seventeen is just visible from the kitchen.
  const x = 20.481
  g.surface = surface.wood
  for (const s of [-1, 1]) g.box(x + 1.13 * s, 1.437, -27.59, 0.188, 2.877, 0.491, 0x563828)
  g.box(x, 2.817, -27.566, 2.43, 0.217, 0.483, 0x613720)
  g.box(x, 2.852, -27.318, 0.779, 0.318, 0.106, 0x35231b)
  g.signs.ticket(g, 'AP.  17', x, 2.856, -27.258, 0.728, 0.272)
  g.box(x - 1.389, 1.373, -27.493, 0.114, 0.243, 0.122, cream)
  g.box(x - 1.389, 1.374, -27.416, 0.078, 0.073, 0.069, post)
  g.cloth.cover('traversa', x, 0.031, -26.604, 2.322, 0.98)
  g.solid(x, -27.446, 2.382, 0.484, 2.982, 'wood')
  g.surface = enamel
  // A pair of uninsulated risers and an aging iron radiator.
  for (const s of [-1, 1]) {
    const u = 22.637 + 0.106 * s
    tube(g, u, 0.023, -27.441, 0.062, 3.561, 0xaa9576, 9)
    for (const k of [0.31, 1.15, 2.413]) tube(g, u, k, -27.441, 0.073, 0.056, 0x756555, 9)
  }
  letterboxes(g)
}

/** Number 17 stays a private apartment. A shallow recess beyond the
 * threshold lets Anica come to the door without changing the walking mesh. */
function neighbour(g: Craft, camera: T.PerspectiveCamera): Update {
  const x = 20.481
  g.surface = surface.wallpaper
  g.mass(x, -30.021, 3.166, 3.56, 0.227, 0xb47c54)
  for (const s of [-1, 1]) g.mass(x + 1.46 * s, -28.985, 0.184, 3.56, 2.127, 0xb37f58)
  g.box(x, 3.385, -28.992, 3.134, 0.361, 2.181, cream)
  g.surface = surface.boarding
  g.box(x, 0.018, -28.79, 3.134, 0.036, 2.369, 0x846045)
  g.box(x + 0.316, 1.325, -29.761, 1.728, 2.641, 0.26, 0x50321d, true)
  for (const s of [-1, 1]) {
    const u = x + 0.316 + 0.41 * s
    g.box(u, 1.328, -29.582, 0.806, 2.427, 0.118, 0x98633b, true)
    g.box(u, 1.41, -29.504, 0.694, 1.896, 0.033, 0x693819)
    g.box(u - 0.309 * s, 1.155, -29.462, 0.063, 0.331, 0.077, 0xbda960, true)
  }
  g.cloth.cover('traversa', x, 0.04, -28.5, 1.838, 1.891)
  const front = new Batch()
  front.surface = surface.wood
  const w = 2.14,
    u = w / 2
  front.box(u, 1.358, 0, w, 2.714, 0.117, 0x92623f)
  for (const j of [0, 1, 2]) {
    const y = 0.527 + 0.892 * j
    front.box(u, y, 0.104, 1.917, 0.713, 0.081, 0x5c3320)
    front.box(u, y, 0.147, 1.824, 0.629, 0.048, 0x966847)
  }
  front.box(u + 0.859, 1.226, 0.202, 0.097, 0.424, 0.141, bronze, true)
  front.box(u + 0.783, 1.29, 0.297, 0.231, 0.063, 0.044, 0xccaa54, true)
  front.box(u, 1.665, 0.198, 0.053, 0.058, 0.032, charcoal)
  const door = front.emit(g.local, g.city.material, 'Ușa vecinei')
  door.position.set(x - u, 0, -27.435)
  let openUntil = -2
  let woman: ReturnType<typeof makePerson> | undefined
  return (sim) => {
    const time = sim.life.panelTime,
      talk = sim.life.panel === 'neighbour' || sim.life.panel === 'pipes'
    if (talk) openUntil = sim.time + 1.45
    const f = talk
      ? Math.min(1, Math.max(0, (time - 0.19) * 1.8))
      : Math.max(0, Math.min(1, (openUntil - sim.time) * 2))
    const smooth = f * f * (3 - 2 * f)
    door.rotation.y = 1.31 * smooth
    if (!f) {
      if (woman) woman.root.visible = false
      return
    }
    if (!woman) {
      woman = makePerson('citizen', 31, 'neighbour')
      woman.root.name = 'Tanti Anica'
      g.local.add(woman.root)
    }
    woman.root.visible = true
    woman.root.position.set(x + 0.29, 0.041, -28.607 + 0.772 * smooth)
    woman.root.rotation.y = turn + 0.026
    woman.animate(sim.time + time, 0, false, false, 0, {
      speaking: talk,
      gaze: talk ? camera.position : undefined,
      task: !talk ? 'serve' : time < 1.6 ? 'greet' : 'chat',
    })
  }
}

function radiator(g: Craft, x: number, z: number, n: number) {
  g.surface = enamel
  g.solid(x, z, n * 0.137, 0.291, 1.061, 'metal')
  for (const y of [0.249, 0.93]) g.box(x, y, z, n * 0.141, 0.098, 0.132, 0x826b53, true)
  for (let i = 0; i < n; i++) {
    const u = x + (i - 0.5 * (n - 1)) * 0.137
    g.box(u, 0.605, z, 0.102, 0.828, 0.216, 0xada491, true)
    g.box(u, 0.612, z + 0.089, 0.075, 0.763, 0.108, 0xd4c4a2)
    for (const y of [0.22, 0.993]) g.box(u, y, z + 0.059, 0.101, 0.117, 0.169, 0xc8b69b, true)
  }
  for (const s of [-1, 1]) {
    const u = x + s * (n * 0.07 + 0.048)
    g.box(u, 0.228, z, 0.147, 0.091, 0.143, 0x9b896d)
    g.box(u, 0.872, z, 0.193, 0.079, 0.119, 0x98846a)
  }
}

function walls(g: Craft) {
  const millwork = 0x704430
  g.surface = surface.wallpaper
  g.mass(9.546, -15.386, 15.731, 3.75, 0.141, 0xe5c490)
  g.mass(17.396, -17.341, 0.208, 3.766, 3.893, 0xd2b483)
  g.mass(17.396, -24.896, 0.208, 3.766, 5.911, 0xd2b483)
  g.mass(18.501, -14.554, 2.15, 3.593, 1.412, 0x907e68)
  g.mass(8.044, -17.958, 0.221, 3.766, 5.079, 0xe6cc9a)
  g.mass(8.044, -25.642, 0.221, 3.766, 4.453, 0xe6cc9a)
  g.station(8.044, -21.924, halfPi)
  jamb(g, 2.936, 2.737, millwork)
  g.reset()
  g.surface = surface.wood
  for (const y of [0.162, 3.177]) {
    g.box(12.68, y, -15.469, 9.273, 0.143, 0.075, millwork)
    for (const x of [8.17, 17.274]) {
      g.box(x, y, -17.298, 0.062, 0.143, 3.771, millwork)
      g.box(x, y, -25.581, 0.069, 0.143, 4.441, millwork)
    }
  }
  g.surface = enamel
  slab(g, 12.493, 4.111, -21.614, 21.93, 1.546, 12.744, 0xdcc89f)
  slab(g, 21.356, 4.147, -14.56, 4.211, 1.467, 1.801, 0xcfbfa1)
  g.reset()
  tiles(g, 4.837, -21.633, 6.239, 12.661, 10, 20, 0xb9a776, 0xd2c296)
  g.station(1.827, -21.302, halfPi)
  const blue = 0x536d78
  g.box(0, 1.968, 0, 4.731, 1.824, 0.128, cream)
  g.box(0, 1.964, 0.068, 4.532, 1.739, 0.052, blue)
  g.box(0, 1.152, 0.221, 4.868, 0.128, 0.321, cream, true)
  g.box(0, 3.102, 0.289, 5.996, 0.105, 0.173, millwork)
  for (let j = 0; j < 6; j++) {
    const u = (j - 2.5) * 0.753
    g.panel(u, 1.949, 0.101, 0.688, 1.591, undefined, j % 2 ? 0x495e71 : 0x506273)
    g.box(u - 0.337, 1.934, 0.128, 0.057, 1.674, 0.071, cream)
    g.box(u, 2.384, 0.131, 0.693, 0.052, 0.054, cream)
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const u = s * (1.448 + i * 0.141)
      g.surface = surface.textile
      g.box(u, 2.046, 0.319 + 0.043 * (i % 2), 0.147, 2.037, 0.117, i % 2 ? 0xc6a778 : 0xebd2a4, true)
      g.box(u, 1.199, 0.392, 0.148, 0.089, 0.092, 0x9e5834)
    }
  radiator(g, 0, 0.228, 24)
  g.reset()
  radiator(g, 15.92, -15.672, 13)
  g.station(22.842, -23.178, -halfPi)
  radiator(g, 0, 0, 15)
  g.reset()
}
export function stairs(g: Craft, camera: T.PerspectiveCamera) {
  stair(g)
  walls(g)
  return neighbour(g, camera)
}

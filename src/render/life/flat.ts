import * as T from 'three'
import { Batch, surface } from '../../city/batch.ts'
import { Craft, type Block, type Update, enamel, charcoal, cream, lathe, tube, ellipsoid } from './craft.ts'
import type { printStocks } from './printing.ts'
import { kitchen } from './kitchen.ts'
import { sittingRoom } from './sitting-room.ts'
import { telephone } from './telephone.ts'
import { vitrina } from './vitrina.ts'
import { keepsakes } from '../legends/hagi/keepsakes.ts'

function chandelier(g: Craft, lights: Batch, x: number, z: number) {
  const brass = 0xb57e37
  g.surface = enamel
  tube(g, x, 2.721, z, 0.018, 0.664, brass, 8)
  lathe(
    g,
    x,
    2.688,
    z,
    [
      [0.112, 0],
      [0.083, 0.165],
      [0.029, 0.362],
    ],
    0x68411f,
    11
  )
  lathe(
    g,
    x,
    3.206,
    z,
    [
      [0.04, 0],
      [0.129, 0.134],
    ],
    brass,
    11
  )
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5
    const u = x + Math.sin(a) * 0.447,
      v = z + Math.cos(a) * 0.447
    g.strut([x, 2.736, z], [u, 2.652, v], 0.021, brass)
    g.strut([u, 2.652, v], [u, 2.793, v], 0.014, brass)
    lathe(
      g,
      u,
      2.708,
      v,
      [
        [0.061, 0],
        [0.119, 0.053],
        [0.073, 0.081],
      ],
      brass,
      11
    )
    lathe(
      lights,
      u,
      2.791,
      v,
      [
        [0.072, 0],
        [0.098, 0.097],
        [0.148, 0.152],
        [0.142, 0.177],
        [0.116, 0.153],
      ],
      0xffdd94,
      12
    )
    ellipsoid(lights, u, 2.943, v, 0.116, 0.127, 0.121, 0xfff6d2, 9, 5)
  }
}
function clock(g: Craft): Update {
  const x = 16.253,
    y = 2.374,
    z = -27.645
  g.surface = surface.wood
  g.box(x, y - 0.182, z, 1.139, 1.45, 0.235, 0x714621, true)
  g.box(x, y - 0.466, z + 0.139, 0.836, 0.738, 0.057, 0x34211c)
  g.surface = enamel
  ellipsoid(g, x, y, z + 0.168, 0.958, 0.964, 0.098, 0xcfa257, 20, 10)
  ellipsoid(g, x, y, z + 0.204, 0.883, 0.884, 0.039, 0xf6e8c8, 24, 11)
  for (let i = 0; i < 12; i++) {
    const a = (i / 6) * Math.PI,
      s = Math.sin(a),
      c = Math.cos(a)
    g.strut([x + 0.326 * s, y + 0.326 * c, z + 0.246], [x + 0.399 * s, y + 0.399 * c, z + 0.246], 0.013, charcoal)
  }
  const pivots: T.Mesh[] = []
  for (const [length, w, color] of [
    [0.244, 0.034, 0x21211a],
    [0.36, 0.021, 0x29241b],
    [0.384, 0.01, 0xbb3624],
  ]) {
    const hand = new Batch()
    hand.box(0, length * 0.5, 0, w, length, 0.011, color)
    const m = hand.emit(g.local, g.city.material, 'Limbă de ceas')
    m.position.set(x, y, z + 0.26 + pivots.length * 0.011)
    pivots.push(m)
  }
  const bob = new Batch()
  bob.box(0, -0.339, 0, 0.026, 0.655, 0.014, 0xc7ad6c)
  ellipsoid(bob, 0, -0.729, 0.017, 0.19, 0.19, 0.081, 0xc7ad6c, 11, 6)
  const pendulum = bob.emit(g.local, g.city.material, 'Pendulă')
  pendulum.position.set(x, y, z + 0.174)
  return (sim) => {
    const time = sim.life.hour
    for (let i = 0; i < 3; i++) pivots[i].rotation.z = -Math.PI * 2 * [time / 12, time, time * 60][i]
    pendulum.rotation.z = Math.sin((sim.time + sim.life.panelTime) * Math.PI) * 0.17
  }
}

function bulbs(g: Craft) {
  const lit = new Batch()
  chandelier(g, lit, 12.363, -21.824)
  for (const [x, z] of [
    [21.219, -16.2],
    [20.152, -24.101],
    [5.53, -19.75],
    [5.077, -25.34],
  ]) {
    lathe(
      g,
      x,
      3.053,
      z,
      [
        [0.08, 0],
        [0.073, 0.237],
        [0.199, 0.285],
      ],
      0x453526,
      8
    )
    ellipsoid(lit, x, 2.944, z, 0.443, 0.366, 0.461, 0xffe6af, 10, 6)
  }
  g.surface = enamel
  // Candle saucer on the telephone table and a second one in the kitchen.
  const wax = new Batch()
  for (const [x, z] of [
    [16.684, -24.807],
    [6.281, -27.487],
    [13.991, -26.994],
    [10.124, -27.03],
  ]) {
    const y = x < 7 ? 1.088 : x > 16 ? 0.811 : 0.79
    lathe(
      g,
      x,
      y,
      z,
      [
        [0.068, 0.011],
        [0.099, 0.028],
        [0.076, 0.042],
      ],
      cream,
      10
    )
    tube(g, x, y + 0.04, z, 0.028, 0.204, 0xeace8e, 9)
    ellipsoid(wax, x, y + 0.278, z, 0.041, 0.087, 0.043, 0xffc254, 7, 5)
  }
  const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  lit.emit(g.local, glow, 'Becuri')
  const flame = wax.emit(g.local, new T.MeshBasicMaterial({ color: 0xffe7a4 }), 'Lumînări')
  return (blackout: boolean) => {
    glow.color.setHex(blackout ? 0x4e4e53 : 0xffffff)
    flame.visible = blackout
  }
}
export function residence(scene: T.Scene, city: Block, papers: ReturnType<typeof printStocks>): Update {
  const furniture = new Craft('alimentara', scene, city)
  furniture.root.name = 'Scara B  /  Apartamentul 16'
  const set = vitrina(furniture)
  sittingRoom(furniture)
  const dial = telephone(furniture)
  const simmer = kitchen(furniture)
  const time = clock(furniture)
  const current = bulbs(furniture)
  const won = keepsakes(furniture)
  const inside = furniture.build(papers, 54)
  return (sim) => {
    inside(sim)
    if (!furniture.root.visible) return
    dial(sim)
    simmer(sim)
    current(sim.life.home.blackout)
    set(sim)
    time(sim)
    won(sim)
  }
}

import * as T from 'three'
import { blank } from './atlas.ts'
import { Batch, surface, type Vec } from './batch.ts'
import { train, trainDeck, contactLevel } from './railway.ts'
import { roadEdge } from '../outer.ts'
import { shoreDepth } from '../fringe.ts'
import type { Box } from '../world.ts'

// Four views beyond the water. North, west, south and east are local
// frames with +Z pointing back towards the city.
function site(g: Batch, side: number, along: number, depth: number, turn = 0) {
  const yaw = (side * Math.PI) / 2
  const [x, , z] = g.frame(0, 0, yaw).point(along, 0, -depth)
  return g.frame(x, z, yaw + turn)
}

type Profile = [height: number, radius: number, colour?: number][]
export function turned(g: Batch, x: number, z: number, profile: Profile, tint: number, sides = 12) {
  for (let i = 0; i < sides; i++) {
    const a = (2 * Math.PI * i) / sides,
      b = (2 * Math.PI * (i + 1)) / sides
    const pt = (j: number, t: number): Vec => [
      x + Math.cos(t) * profile[j][1],
      profile[j][0],
      z + Math.sin(t) * profile[j][1],
    ]
    const light = 0.63 + 0.33 * Math.sin(a - 0.46)
    for (let k = 1; k < profile.length; k++)
      g.quad(pt(k - 1, a), pt(k - 1, b), pt(k, b), pt(k, a), profile[k][2] ?? tint, blank, light)
  }
}

export function factory(g: Batch, along: number, vents: Vec[]) {
  const iron = 0x343338,
    clay = 0x995640,
    concrete = 0x8e8073
  const a = site(g, 1, along, 564)
  a.solid(-3, 0, 64, 16, 12)
  a.pool(-3, 0, 86, 25)
  a.box(-3, 6, 0, 64, 12, 16, 0x645044)
  for (let i = -5; i <= 5; i++) {
    const x = i * 5
    a.box(x, 9, 8.1, 4, 3.8, 0.3, 0x312c31)
    a.box(x, 9, 8.31, 4, 0.27, 0.12, clay)
    a.box(x, 6, 8.2, 0.26, 12, 0.26, iron)
    a.box(x, 12.41, 0, 4, 0.81, 12, 0x744436)
  }
  for (const x of [-23, -14, 8]) {
    const h = x === 8 ? 53 : x === -14 ? 79 : 68
    const shape: Profile = [
      [0, 3.4],
      [h * 0.54, 2.1],
      [h * 0.58, 2, iron],
    ]
    for (let i = 0; i < 5; i++) {
      const y = h * (0.58 + (i + 1) * 0.084),
        r = 2 - (i + 1) * 0.11
      shape.push([y - 0.24, r, i % 2 ? 0xa9a199 : 0x9d3e2f], [y, r + 0.21, iron])
    }
    turned(a, x, 0, shape, clay)
    a.box(x, h + 0.22, 0, 0.68, 0.44, 0.68, 0xff3f18)
    vents.push(a.point(x, h, 0))
  }
  for (let j = 0; j < 3; j++) {
    const y = 4 + j * 1.16
    a.strut([-38, y, 12], [44, y, 12], 0.41, 0x44332f)
    a.strut([44, y, 12], [44, y, -24], 0.41, iron)
  }
  for (let j = -4; j <= 4; j++) {
    a.box(j * 9, 2, 12, 0.32, 4, 0.52, iron)
    a.solid(j * 9, 12, 0.32, 0.52, 4, 'metal')
  }
  for (const x of [51, 88]) {
    a.pool(x, -6, 43, 42)
    a.solid(x, -6, 24.9, 24.9, 35)

    const h = x === 51 ? 44 : 32
    turned(
      a,
      x,
      -6,
      [
        [0, 14.6],
        [0.51, 14.6],
        [0.58, 13.73],
        [2.12, 13.73, iron],
      ],
      concrete,
      20
    )
    turned(
      a,
      x,
      -6,
      [
        [2, 15],
        [5, 14],
        [0.28 * h, 11],
        [0.44 * h, 9.3],
        [0.62 * h, 8.5],
        [0.78 * h, 8.2],
        [h, 9.7],
        [h + 0.62, 10, iron],
        [h + 0.62, 9.3, iron],
        [h - 2, 9, 0x31343c],
      ],
      concrete,
      20
    )
    for (let i = 0; i < 20; i++) {
      const theta = (Math.PI * i) / 10
      const u = Math.cos(theta),
        v = Math.sin(theta)
      a.strut([x + u * 16, 0, -6 + v * 16], [x + u * 14, 3, -6 + v * 14], 0.21, iron)
    }
    vents.push(a.point(x, h, -6))
  }
}

export function crane(g: Batch, along: number, h: number, angle: number, side = 0, depth = 552) {
  const b = site(g, side, along, depth, angle)
  b.solid(0, 0, 2.1, 1.25, h, 'metal')
  const red = 0x9f4f29,
    gold = 0xd99239,
    black = 0x312e32
  for (let j = 0; j < 3; j++) {
    const x = -19 + j * 19
    b.box(x, 5, -12, 16, 10, 16, 0x65594b)
    b.solid(x, -12, 16, 16, 10 + (5 - j) * 3.3)
    for (let floor = 0; floor < 5 - j; floor++) {
      const y = 10 + floor * 3.3
      b.box(x, y, -12, 16, 0.47, 16, 0x756f64)
      for (let u = -2; u <= 2; u++) b.box(x + 3.68 * u, y + 1.6, -4.41, 0.4, 3.29, 0.49, 0x625e56)
    }
  }
  for (const i of [-1, 1]) {
    b.box(i, h / 2, 0, 0.31, h, 0.31, red)
    for (let j = 0; j < h - 3; j += 3) b.strut([i, j, 0], [-i, j + 3, 0], 0.095, gold)
    b.strut([i, h + 1, 0], [0, h + 8, 0], 0.14, red)
  }
  b.box(-9, h, 0, 61, 0.38, 1.42, gold)
  b.box(-9, h + 1.3, 0, 61, 0.25, 0.5, red)
  for (let j = -39; j < 20; j += 2) {
    b.strut([j, h, 0], [j + 1, h + 1.3, 0], 0.078, gold)
    b.strut([j + 1, h + 1.3, 0], [j + 2, h, 0], 0.078, gold)
  }
  for (const dx of [-38, -21, 18]) b.strut([dx, h + 1.28, 0], [0, h + 8, 0], 0.058, black)
  b.box(18, h - 0.6, 0, 6, 2.25, 2.6, 0x67554f)
  b.box(-1.9, h - 1, 0, 2.3, 2.52, 2.61, gold)
  b.box(-1.9, h - 0.71, 1.32, 1.78, 1.35, 0.03, black)
  for (const dx of [-31, -29.5]) b.strut([dx, h, 0], [-30.25, h - 15, 0], 0.04, black)
  b.box(-30.25, h - 15, 0, 0.79, 1.01, 0.44, red)
}

// A flooded precinct: the upper church and the monastery roofline
// remain above the reed beds. The three drums have different profiles.
function belfry(g: Batch) {
  const b = site(g, 2, 35, 534, -0.21)
  const ochre = 0xc99c6b,
    stone = 0xb69b77,
    slate = 0x3c4749,
    brass = 0xc29446
  b.box(0, 3, 0, 25, 9, 12, stone)
  b.box(0, 7.44, 0, 25.9, 0.45, 12.6, ochre)
  for (const side of [-1, 1]) {
    const lip = side * 6.66
    b.quad([-13, 7.55, lip], [13, 7.55, lip], [13, 11.86, 0], [-13, 11.86, 0], slate)
    for (let i = -5; i <= 5; i++) {
      const x = i * 2.2
      b.box(x, 3.41, side * 6, 0.84, 4.81, 0.14, 0x403939)
      b.box(x, 5.84, side * 6, 0.62, 0.44, 0.14, 0x403939)
      b.box(x - 1.11, 3.46, side * 6, 0.21, 7, 0.32, ochre)
    }
  }
  for (const x of [-8.7, 0, 8.7]) {
    const r = x ? 2.54 : 4.7,
      h = x ? 15 : 23.78
    turned(
      b,
      x,
      0,
      [
        [7, r],
        [h - 1, r],
        [h - 0.47, r * 1.13, ochre],
        [h, r * 1.13],
        [h + 0.14 * r, r * 1.2, slate],
        [h + 0.67 * r, r * 0.98, slate],
        [h + 1.15 * r, r * 0.69, slate],
        [h + 1.55 * r, r * 0.16, slate],
        [h + 1.84 * r, r * 0.065, brass],
      ],
      stone
    )
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5
      const u = x + r * Math.cos(a),
        v = r * Math.sin(a)
      b.box(u, h - 3, v, 0.47, 3.53, 0.47, 0x403a37)
    }
    const y = h + 1.84 * r
    b.box(x, y + 1.18, 0, 0.18, 2.62, 0.18, brass)
    b.box(x, y + 1.61, 0, 1.36, 0.18, 0.18, brass)
  }
  for (let i = 0; i < 12; i++) {
    const x = 17 + i * 3.92
    b.box(x, 1.57, 0, 0.77, 3.52, 0.88, stone)
    if (i === 4 || i === 5 || i === 10) continue
    b.box(x + 1.96, 3.15, 0, 4.17, 0.77, 1.08, ochre)
    b.box(x + 1.96, 3.62, 0, 4.39, 0.31, 1.35, slate)
  }
}

// Leave space for a full consist to pass out of view from the outermost
// bend of the shore before its locomotive loops back to the far end.
const halfLine = 955
function viaduct(g: Batch) {
  const stone = 0x796c61,
    iron = 0x302d28
  const b = site(g, 3, 0, 525)
  const spans = Math.ceil((halfLine + 90) / 38)
  const length = (spans * 2 + 1) * 38
  b.box(0, 6.27, 0, length, 1.09, 10.1, stone, true)
  b.overhang(0, 6.27, 0, length, 1.09, 10.1)
  b.box(0, 6.86, 0, length, 0.13, 10.3, iron)
  for (const u of [-2.4, 2.4]) for (const v of [-0.72, 0.72]) b.box(0, 6.99, u + v, length, 0.14, 0.12, 0x65443d)
  for (let i = -spans; i <= spans; i++) {
    const u = i * 38
    // Longer spans clear the two eastern access roads and both roads
    // around the bends. The other piers are solid from bank to bank.
    if (roadEdge(525, u) > 5.5) {
      b.box(u, 2.9, 0, 1.62, 6.1, 6.48, stone)
      b.box(u, 5.23, 0, 4.32, 1.21, 9.1, 0x554f49)
      if (shoreDepth(525, u) < 8) b.solid(u, 0, 1.62, 6.48, 5.23)
    }
    for (const s of [-1, 1]) {
      b.box(u, 6.36, s * 5.091, 0.794, 1.173, 0.113, 0x544d46, true)
      b.box(u, 5.818, s * 5.038, 38.01, 0.213, 0.386, 0x49443e, true)
      b.box(u, 6.781, s * 5.06, 38.01, 0.091, 0.377, 0x958876, true)
    }
    b.surface = surface.metal
    b.box(u, 9.91, 4.31, 0.17, 6.71, 0.19, iron)
    b.box(u, 13.28, 0, 0.14, 0.155, 9.31, iron)
    b.strut([u, 11.57, 4.301], [u, 13.264, 0.77], 0.069, iron)
    for (const z of [-2.4, 2.4]) {
      b.box(u, 12.919, z, 0.129, 0.711, 0.192, 0xa69879)
      b.surface = surface.cable
      b.strut([u, 13.22, z], [u + 19, 12.837, z], 0.031, iron)
      b.strut([u + 19, 12.837, z], [u + 38, 13.22, z], 0.031, iron)
      b.strut([u, contactLevel, z], [u + 38, contactLevel, z], 0.034, iron)
      b.surface = surface.metal
    }
    b.surface = surface.render
  }
}

export function estuary(
  scene: T.Scene,
  material: T.Material,
  horizon: T.Material,
  parcels: T.Mesh[],
  solids: Box[],
  overhangs?: T.Box3[]
) {
  const vents: Vec[] = []
  const land = horizon.clone() as T.MeshBasicMaterial
  land.alphaTest = 0.39
  // The flooded church rises through a thinner bank of fog over the water.
  land.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <fog_vertex>',
      `
      #include <fog_vertex>
      #ifdef USE_FOG
        vFogDepth *= .82;
      #endif
    `
    )
  }
  const church = new Batch()
  belfry(church)
  parcels.push(church.emit(scene, land, 'Biserica inundată'))
  const rail = new Batch(undefined, solids, overhangs)
  viaduct(rail)
  const bridge = rail.emit(scene, material, 'Linia de centură')
  const local = train(scene, material, true),
    freight = train(scene, material, false)
  return {
    vents,
    update: (time: number, camera: T.Camera, outdoor = true) => {
      if (horizon instanceof T.MeshBasicMaterial) {
        land.map = horizon.map
        land.color.copy(horizon.color)
      }
      bridge.visible = local.visible = freight.visible = outdoor && Math.abs(camera.position.x - 525) < 318
      local.position.set(522.6, trainDeck, halfLine - ((time * 23.8 + halfLine) % (2 * halfLine)))
      freight.position.set(527.4, trainDeck, ((time * 13.4 + halfLine - 187) % (2 * halfLine)) - halfLine)
    },
  }
}

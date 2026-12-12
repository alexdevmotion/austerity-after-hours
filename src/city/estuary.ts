import * as T from 'three'
import { blank, facade, foliage, random } from './atlas.ts'
import { Batch, type Vec } from './batch.ts'

// Four views beyond the water. North, west, south and east are local
// frames with +Z pointing back towards the city.
function site(g: Batch, side: number, along: number, depth: number, turn = 0) {
  const yaw = (side * Math.PI) / 2
  const [x, , z] = g.frame(0, 0, yaw).point(along, 0, -depth)
  return g.frame(x, z, yaw + turn)
}

type Profile = [height: number, radius: number, colour?: number][]
function turned(g: Batch, x: number, z: number, profile: Profile, tint: number, sides = 12) {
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

function factory(g: Batch, along: number, vents: Vec[]) {
  const iron = 0x343338,
    clay = 0x995640,
    concrete = 0x8e8073
  const a = site(g, 1, along, 546)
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
  for (let j = -4; j <= 4; j++) a.box(j * 9, 2, 12, 0.32, 4, 0.52, iron)
  for (const x of [51, 88]) {
    const h = x === 51 ? 44 : 32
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

function crane(g: Batch, along: number, h: number, angle: number) {
  const b = site(g, 0, along, 545, angle)
  const red = 0x9f4f29,
    gold = 0xd99239,
    black = 0x312e32
  for (let j = 0; j < 3; j++) {
    const x = -19 + j * 19
    b.box(x, 5, -12, 16, 10, 16, 0x65594b)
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

function shore(g: Batch, side: number, start: number) {
  const seed = random(567 + side * 1957 + start)
  const step = 11
  const hill = (u: number) => 1.94 + 1.37 * Math.sin(0.056 * u + side) + 0.49 * Math.sin(0.18 * u)
  const bank = (u: number) => 546 + 12 * Math.sin(0.039 * u + side * 2.7) + 7 * Math.cos(0.018 * u)
  g.frame(0, 0, (side * Math.PI) / 2)
  for (let i = 0; i < 10; i++) {
    const a = start + step * i,
      b = a + step
    const low = (u: number): Vec => [u, -0.28, -bank(u)]
    const high = (u: number): Vec => [u, hill(u), -bank(u) - 8]
    g.quad(low(a), low(b), high(b), high(a), 0x504b39)
    g.quad(high(a), high(b), [b, 4, -704], [a, 4, -704], 0x383c31)
  }
  // Patchy layers. Leave gaps in the skyline so the distant horizon
  // is visible between the industrial landmarks and housing estates.
  const town = side === 2 ? 0.29 : side === 1 ? 0.59 : 0.77
  if (seed() < town) {
    const count = Math.floor(2 + seed() * 5)
    for (let i = 0; i < count; i++) {
      const u = start + seed() * 110 + seed() * 16
      const d = Math.max(556, bank(u) + 15) + seed() * 43
      const angle = (seed() - 0.5) * 0.8
      const b = site(g, side, u, d, angle)
      const w = 15 + seed() * 24,
        h = 3.2 * (4 + Math.floor(seed() * (w > 31 ? 6 : 11)))
      const tone = [0xc4b491, 0xacc5bd, 0x75918e, 0xc88963, 0xe1d5bc][Math.floor(seed() * 5)]
      b.box(0, h / 2, 0, w, h, 16, 0x63554a)
      b.box(0, h + 0.31, 0, w + 0.9, 0.62, 16.9, 0x443d3c)
      b.box(w * 0.2, h + 1, 0, w * 0.45, 2, 11, 0x504645)
      const variant = Math.floor(seed() * 10)
      b.box(-w * 0.26, h + 1.6, 0, w * 0.18, 3.2, 8, 0x383c3c)
      b.box(-w * 0.24, h + 5, 0, 0.18, 7, 0.21, 0x302d28)
      for (const wing of [0, -1, 1]) {
        site(g, side, u, d, angle + wing * Math.PI * 0.5)
        const width = wing ? 16 : w,
          front = wing ? w * 0.5 : 8
        const count = Math.max(1, Math.round(width / 19))
        for (let bay = 0; bay < count; bay++) {
          for (let k = 0; k < h - 0.01; k += 19.2) {
            const rise = Math.min(19.2, h - k)
            const tile = facade((variant + (wing ? 1 : 0)) % 10)
            tile[3] *= rise / 19.2
            b.panel(
              ((bay + 0.5) * width) / count - width * 0.5,
              k + rise / 2,
              front + 0.075,
              width / count,
              rise,
              tile,
              tone
            )
          }
        }
        if (wing) continue
        const axis = width * (seed() > 0.5 ? 0.34 : -0.31)
        b.box(axis, h * 0.5, front + 0.17, 3.32, h, 0.46, 0x4c4947)
        for (let y = 2.1; y < h; y += 3.2) {
          b.box(axis, y, front + 0.91, 3.58, 0.42, 1.8, 0x9e8365)
          if (seed() < 0.54) b.panel(axis, y + 1.25, front + 0.41, 1.64, 0.72, blank, 0xffca76)
        }
      }
    }
  }
  for (let i = 0; i < 39; i++) {
    const u = start + seed() * 110,
      h = 3 + seed() * 10
    const b = site(g, side, u, bank(u) + 10 + seed() * 17, 0.96 * (seed() - 0.5))
    const col = seed() > 0.55 ? 0x9c9053 : 0x5e6944
    b.panel(0, h * 0.53 + 1, 0, h * 0.8, h, foliage(Math.floor(seed() * 2)), col)
    b.strut([0, 0, 0], [0, h * 0.59, 0], 0.11, 0x2d2726)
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
  b.box(0, 6.27, 0, length, 1.09, 10.1, stone)
  b.box(0, 6.86, 0, length, 0.13, 10.3, iron)
  for (const u of [-2.4, 2.4]) for (const v of [-0.72, 0.72]) b.box(0, 6.99, u + v, length, 0.14, 0.12, 0x65443d)
  for (let i = -spans; i <= spans; i++) {
    const u = i * 38
    b.box(u, 2.9, 0, 1.62, 6.1, 6.48, stone)
    b.box(u, 5.23, 0, 4.32, 1.21, 9.1, 0x554f49)
    b.box(u, 9.91, 4.31, 0.17, 6.71, 0.19, iron)
    b.box(u, 13, 0, 0.14, 0.155, 9.31, iron)
    for (const z of [-2.4, 2.4]) {
      b.strut([u, 13, z], [u + 19, 12.48, z], 0.076, iron)
      b.strut([u + 19, 12.48, z], [u + 38, 13, z], 0.076, iron)
    }
  }
}

function train(scene: T.Scene, material: T.Material, local: boolean) {
  const b = new Batch()
  const band = local ? 0x315367 : 0x9a3e2b
  const trim = 0xe0c7a6
  for (let j = 0; j < (local ? 4 : 6); j++) {
    const length = j > 0 && local ? 19 : 14
    const x = j === 0 ? 0 : 7 + (j - 0.5) * (length + 0.48)
    b.box(x, 0.83, 0, length, 0.44, 2.59, 0x292426)
    for (const end of [-1, 1]) b.box(x + end * (length * 0.5 - 2), 0.38, 0, 2.8, 0.76, 2.61, 0x1d1b1b)
    if (!local && j) {
      b.box(x, 2.16, 0, length, 2.46, 2.91, j % 2 ? 0x834333 : 0x686250)
      for (let k = -6; k <= 6; k += 2) b.box(x + k, 2.18, 1.46, 0.17, 2.45, 0.14, 0x382f2f)
      continue
    }
    b.box(x, 2.28, 0, length, 2.76, 3, band)
    b.box(x, 3.74, 0, length - 0.21, 0.22, 2.53, 0x4c4946)
    b.box(x, 2.69, 0, length + 0.04, 1.41, 3.08, trim)
    b.box(x, 1.56, 0, length + 0.04, 0.18, 3.08, trim)
    for (let k = 1; k < length / 2; k++)
      b.box(x - length / 2 + 2 * k, 2.72, 0, 1.47, 0.84, 3.1, j && k % 3 ? 0xffba64 : 0x292d32)
    if (!j) {
      b.box(-7.12, 2.77, 0, 0.22, 0.84, 2.51, 0x202c36)
      for (const sign of [-1, 1]) b.box(-7.12, 1.42, sign * 1.08, 0.24, 0.31, 0.31, 0xffec94)
      b.strut([1, 3.85, 0], [2.5, 4.91, 0], 0.081, 0x2e2f31)
      b.strut([2.5, 4.91, 0], [0.8, 5.68, 0], 0.081, 0x2e2f31)
    }
  }
  const mesh = b.emit(scene, material, local ? 'Accelerat' : 'Marfar')
  mesh.rotation.y = local ? -Math.PI * 0.5 : Math.PI * 0.5
  return mesh
}

export function estuary(scene: T.Scene, horizon: T.Material, parcels: T.Mesh[]) {
  const vents: Vec[] = []
  const land = horizon.clone() as T.MeshBasicMaterial
  land.alphaTest = 0.39
  // The smoke lifts over open water, keeping the skyline legible through
  // the last blocks of haze without moving it into the playable marsh.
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
  for (let side = 0; side < 4; side++) {
    for (let i = -5; i < 5; i++) {
      const g = new Batch()
      shore(g, side, i * 110)
      if (!side && (i === -3 || i === 2)) {
        crane(g, i * 110 + 44, i === -3 ? 49 : 41, i === -3 ? -0.19 : 0.31)
        crane(g, i * 110 + 81, i === -3 ? 34 : 55, -0.58)
      }
      if (side === 1 && (i === -2 || i === 1)) factory(g, i * 110 + 23, vents)
      if (side === 2 && !i) belfry(g)
      parcels.push(g.emit(scene, land, 'Dincolo de dig ' + side + ' / ' + i))
    }
  }
  const rail = new Batch()
  viaduct(rail)
  const bridge = rail.emit(scene, land, 'Linia de centură')
  const local = train(scene, land, true),
    freight = train(scene, land, false)
  return {
    vents,
    update: (time: number, camera: T.Camera) => {
      if (horizon instanceof T.MeshBasicMaterial) {
        land.map = horizon.map
        land.color.copy(horizon.color)
      }
      bridge.visible = local.visible = freight.visible = camera.position.x > 207
      local.position.set(522.6, 7.02, halfLine - ((time * 23.8 + halfLine) % (2 * halfLine)))
      freight.position.set(527.4, 7.02, ((time * 13.4 + halfLine - 187) % (2 * halfLine)) - halfLine)
    },
  }
}

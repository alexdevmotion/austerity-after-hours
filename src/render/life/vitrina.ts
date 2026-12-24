import * as T from 'three'
import { Batch, surface, type Vec } from '../../city/batch.ts'
import { type Craft, type Update, enamel, turn, charcoal, cream, lathe, tube, ellipsoid } from './craft.ts'
import { gloria } from './gloria.ts'
import { programmeSet } from './programme.ts'
import { keepsake } from '../legends/nadia/keepsake.ts'

const shelf = 0x804622,
  veneer = 0x9b622f,
  walnut = 0x503329
const edge = 0xd39b59,
  brass = 0xc18d46

/** The little crocheted mileu catches the light on the ledge. Woven rings,
 * radial stitches and a scalloped edge leave the walnut showing through. */
function lace(g: Craft, x: number, y: number, z: number) {
  const page = document.createElement('canvas')
  page.width = page.height = 512
  const c = page.getContext('2d')!
  c.translate(256, 256)
  c.strokeStyle = '#fff5cf'
  c.lineWidth = 3.12
  const stitch = (x: number, y: number, w: number, h: number, a = 0) => {
    c.beginPath()
    c.ellipse(x, y, w, h, a, 0, 2 * turn)
    c.stroke()
  }
  for (const r of [12, 20, 29, 53, 60, 67, 87, 121, 128, 134, 182, 193, 201]) stitch(0, 0, r, r)
  for (let i = 0; i < 36; i++) {
    c.rotate(turn / 18)
    stitch(0, 147, 8, 66, 0.103)
    stitch(0, 147, 8, 66, -0.103)
    stitch(0, 219, 18, 28)
    stitch(0, 213, 11, 24)
    stitch(0, 96, 7, 27)
    if (i % 2) continue
    stitch(0, 65, 11, 55)
    stitch(0, 164, 18, 26)
    stitch(0, 164, 12, 22)
  }
  const map = new T.CanvasTexture(page)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.33 })
  const geo = new T.PlaneGeometry(1.02, 0.798, 16, 24)
  const p = geo.getAttribute('position')
  for (let j = 0; j < p.count; j++) {
    const u = p.getX(j),
      v = -p.getY(j)
    const drop = Math.max(0, v - 0.306)
    p.setXYZ(j, u, -drop * 0.771, 0.007 * Math.sin(u * 19) + v - 0.71 * drop)
  }
  geo.computeVertexNormals()
  const cloth = new T.Mesh(geo, mat)
  cloth.name = 'Mileu'
  cloth.position.set(x, y, z)
  g.local.add(cloth)
}

function glassFish(g: Craft, x: number, y: number, z: number) {
  const b = new Batch()
  const dark = 0x0e5369,
    pale = 0x99f4e3,
    amber = 0xee7532
  lathe(
    b,
    0,
    0,
    0,
    [
      [0.096, 0],
      [0.103, 0.012],
      [0.057, 0.029],
      [0.03, 0.095],
    ],
    dark,
    16
  )
  ellipsoid(b, 0, 0.138, 0, 0.38, 0.187, 0.134, 0x24a2ab, 18, 10)
  const curve = (t: number): Vec => [-0.056 + t * 0.281, 0.132 + 0.111 * Math.sin(turn * t), -0.023]
  // Amber lobed tail, dorsal plume and the white twists in the glass.
  for (let i = 0; i < 16; i++) {
    const a = (turn * i) / 16,
      p = (a: number): Vec => [
        0.276 + 0.039 * Math.cos(a * 4),
        0.15 + 0.136 * Math.cos(a),
        0.045 * Math.sin(a * 4),
      ]
    const root: Vec = [0.151, 0.14, 0.006]
    b.quad(root, root, p(a), p(a + turn / 16), i % 3 ? amber : 0xffbd63)
    if (i % 3 === 0) b.strut(root, p(a), 0.003, pale)
  }
  for (let j = 0; j < 12; j++) {
    const t = j / 12,
      a = curve(t),
      u = curve(t + 1 / 12)
    b.strut(a, u, 0.019, dark)
    b.strut([a[0], a[1] + 0.015, a[2]], [u[0], u[1] + 0.015, u[2]], 0.005, amber)
  }
  for (const s of [-1, 1]) {
    const point = (t: number): Vec => [
      -0.153 + t * 0.32,
      0.13 + 0.04 * Math.sin(t * 7),
      s * Math.sin(0.124 + t * 2.9) * 0.067,
    ]
    for (let i = 0; i < 18; i++) b.strut(point(i / 18), point((i + 1) / 18), 0.005, pale)
    ellipsoid(b, -0.124, 0.164, s * 0.048, 0.045, 0.045, 0.024, 0xfcad37, 10, 5)
    ellipsoid(b, -0.124, 0.164, s * 0.059, 0.026, 0.026, 0.015, 0x161611, 8, 4)
    ellipsoid(b, -0.13, 0.168, s * 0.067, 0.009, 0.009, 0.004, 0xffffff, 6, 3)
    const tip: Vec = [0.132, 0.058, s * 0.121]
    b.quad([-0.039, 0.144, s * 0.056], [0.012, 0.154, s * 0.061], tip, tip, amber)
  }
  const fish = b.emit(
    g.local,
    new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      shininess: 58,
      specular: 0xa9dce6,
      emissive: 0x001320,
    }),
    'Peștele de sticlă'
  )
  fish.geometry.computeVertexNormals()
  fish.position.set(x, y, z)
  fish.rotation.y = -0.32
}

function receiver(g: Craft) {
  g.surface = surface.wood
  const x = 12.055,
    z = -27.284
  for (const s of [-1, 1]) g.box(x + 0.461 * s, 0.778, z, 0.122, 0.113, 0.493, 0x292424)
  g.box(x, 1.235, z, 1.292, 0.853, 0.616, shelf, true)
  g.box(x, 1.235, z + 0.286, 1.289, 0.845, 0.087, veneer, true)
  g.surface = enamel
  g.box(x, 1.231, -26.951, 1.247, 0.799, 0.034, 0x272529)
  g.box(11.925, 1.228, -26.93, 0.949, 0.731, 0.022, 0xb4a686)
  g.box(11.925, 1.228, -26.917, 0.914, 0.695, 0.018, 0x1c2429)
  for (const y of [0.823, 1.637]) g.box(12.061, y, -26.94, 1.253, 0.011, 0.036, brass)
  const dx = 12.533
  // The knobs, channel strip and perforated speaker are separate raised
  // pieces, visible in profile through the door from the stairwell.
  for (let j = 0; j < 15; j++) g.box(dx, 0.893 + j * 0.016, -26.926, 0.166, 0.007, 0.023, 0x857a63)
  for (let j = 0; j < 6; j++) {
    g.box(dx - 0.075 + j * 0.03, 1.164, -26.923, 0.02, 0.036, 0.03, j === 0 ? 0xc34726 : 0x715f42)
  }
  for (const y of [1.32, 1.5]) {
    for (let i = 0; i < 16; i++) {
      const point = (a: number, r: number, z: number): Vec => [dx + Math.cos(a) * r, y + Math.sin(a) * r, z]
      const a = (i * turn) / 8,
        v = a + turn / 8
      g.quad(
        point(a, 0.071, -26.94),
        point(v, 0.071, -26.94),
        point(v, 0.067, -26.891),
        point(a, 0.067, -26.891),
        0xb9a174
      )
      const centre: Vec = [dx, y, -26.888]
      g.quad(point(a, 0.067, -26.891), point(v, 0.067, -26.891), centre, centre, 0x423e37)
    }
    g.strut([dx, y, -26.881], [dx - 0.028, y + 0.041, -26.881], 0.005, cream)
  }
  g.box(x, 1.671, z, 1.293, 0.026, 0.618, 0x733e26, true)
  lace(g, x - 0.065, 1.69, z + 0.036)
  glassFish(g, x - 0.026, 1.691, z + 0.122)
  tube(g, x + 0.366, 1.687, z - 0.122, 0.078, 0.073, charcoal, 11)
  for (const s of [-1, 1]) {
    const a: Vec = [x + 0.366, 1.754, z - 0.123]
    const b: Vec = [x + 0.366 + s * 0.323, 2.223, z - 0.185]
    const c: Vec = [x + 0.366 + s * 0.497, 2.498, z - 0.271]
    g.strut(a, b, 0.012, 0xb6b8af)
    g.strut(b, c, 0.006, 0xdae4dc)
  }
}

function books(g: Craft, x: number, y: number, z: number, width: number, seed: number) {
  const tints = [0x394550, 0x784132, 0x3b5847, 0x213342, 0x7d2827, 0xb3835b, 0x9f804c, 0x8c481f]
  let n = 0
  for (let u = x - width * 0.5 + 0.03; u < x + width * 0.5 - 0.092; ) {
    const w = 0.051 + g.random() * 0.062,
      h = 0.268 + g.random() * 0.105
    const base = seed % 2 === 0 ? seed + (n % 2) : Math.floor(g.random() * 8)
    const v = z + g.random() * 0.041
    g.box(u + w * 0.5, y + h / 2, v, w - 0.003, h, 0.21, tints[base % 8])
    g.box(u + w * 0.5, y + h * 0.762, v + 0.107, w * 0.766, 0.009, 0.006, 0xc5a775)
    g.box(u + w * 0.5, y + 0.046, v + 0.107, w * 0.64, 0.013, 0.008, 0xe9b870)
    u += w
    n++
  }
}

function glasses(g: Craft, x: number, y: number, z: number) {
  for (const s of [-1, 0, 1]) {
    const u = x + s * 0.241
    lathe(
      g,
      u,
      y,
      z,
      [
        [0.066, 0],
        [0.054, 0.014],
        [0.014, 0.028],
        [0.011, 0.092],
        [0.038, 0.106],
        [0.078, 0.151],
        [0.075, 0.234],
      ],
      0xadb9b3,
      9,
      false
    )
    tube(g, u, y + 0.232, z, 0.078, 0.005, 0xdfbb64, 11)
  }
  lathe(
    g,
    x - 0.504,
    y,
    z,
    [
      [0.093, 0.002],
      [0.123, 0.081],
      [0.102, 0.297],
      [0.046, 0.341],
      [0.056, 0.388],
    ],
    0xcb933c,
    11
  )
  tube(g, x - 0.504, y + 0.38, z, 0.068, 0.017, cream, 11)
}

export function vitrina(g: Craft): Update {
  g.surface = surface.wood
  // The middle bay is wide enough for a black and white set, with shelves
  // either side and lockable veneered cupboards below.
  const centre = 12.051
  g.mass(centre, -27.756, 6.69, 2.753, 0.176, walnut, 'wood')
  g.mass(centre, -27.352, 6.738, 0.694, 0.761, veneer, 'wood')
  g.box(centre, 0.701, -27.343, 6.79, 0.07, 0.822, shelf, true)
  g.solid(centre, -27.322, 6.763, 0.717, 2.754, 'wood')
  g.box(centre, 2.771, -27.45, 6.774, 0.087, 0.692, veneer, true)
  for (let i = 0; i < 8; i++) {
    const u = centre + (i - 3.5) * 0.823
    g.box(u, 0.387, -26.949, 0.812, 0.529, 0.053, shelf, true)
    g.box(u, 0.379, -26.913, 0.714, 0.443, 0.023, veneer, true)
    g.box(u + (i % 2 ? -0.284 : 0.284), 0.516, -26.881, 0.067, 0.041, 0.046, brass)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = centre + s * (0.89 + 1.204 * j)
      g.box(x, 1.704, -27.397, 0.062, 2.079, 0.626, shelf, true)
      g.box(x, 1.704, -27.078, 0.068, 2.091, 0.033, edge, true)
      if (j === 2) continue
      const u = x + 0.605 * s
      for (let k = 0; k < 4; k++) {
        const y = 0.732 + 0.494 * k
        g.surface = surface.wood
        g.box(u, y, -27.411, 1.214, 0.051, 0.591, shelf, true)
        g.surface = enamel
        if (k === 1 && j === 0 && s < 0) {
          books(g, u - 0.445, y + 0.027, -27.274, 0.223, 5)
          books(g, u + 0.46, y + 0.027, -27.283, 0.213, 7)
        } else if (k === 1 && j === 1) glasses(g, u, y + 0.026, -27.313)
        else if (k === 2 && j === 0) {
          lathe(
            g,
            u,
            y + 0.027,
            -27.326,
            [
              [0.089, 0],
              [0.114, 0.013],
              [0.176, 0.152],
              [0.142, 0.232],
              [0.052, 0.29],
              [0.069, 0.392],
            ],
            s > 0 ? 0x2d687a : 0x9f4728,
            12
          )
          for (const h of [0.134, 0.211]) tube(g, u, y + h, -27.326, 0.173, 0.018, 0xe5bd73, 12)
        } else books(g, u, y + 0.03, -27.278, 1.113, k + j + (s + 1) * 2)
      }
      if (j === 1) {
        g.glass.panel(u, 1.716, -27.048, 1.139, 1.932, undefined, 0x8eadb6)
        g.box(u - 0.036, 1.716, -27.025, 0.018, 1.923, 0.017, edge)
        g.box(u - 0.077, 1.546, -27.009, 0.054, 0.107, 0.041, brass)
      }
    }
  }
  g.shadow(centre, -27.13, 8.52, 2.956)
  g.reset()
  receiver(g)
  const screen = programmeSet(g)
  const radio = gloria(g)
  const diploma = keepsake(g.local)
  return (sim) => {
    diploma(sim)
    screen(sim)
    radio(sim)
  }
}

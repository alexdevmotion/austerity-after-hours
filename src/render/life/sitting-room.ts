import * as T from 'three'
import { surface, type Vec } from '../../city/batch.ts'
import { type Craft, enamel, charcoal, cream, turn, lathe, tube, ellipsoid } from './craft.ts'
import weave from '../../materials/capital/carpeta.webp?url'
const cherry = 0x6a371c,
  walnut = 0x5d321d,
  brass = 0xcd9654

function sofa(g: Craft, x: number, z: number, yaw: number, n: number) {
  const pitch = 1.096,
    w = n * pitch + 0.143
  g.station(x, z, yaw)
  const cloth = 0xa8583c,
    border = 0x8e4633
  g.surface = surface.wood
  g.box(0, 0.161, 0, w, 0.191, 1.116, cherry, true)
  for (const s of [-1, 1]) {
    const u = s * (w * 0.5 - 0.026)
    g.box(u, 0.456, 0, 0.156, 0.651, 1.256, walnut, true)
    g.box(u, 0.79, 0, 0.198, 0.064, 1.286, 0x985434, true)
    g.box(u, 0.46, 0.631, 0.131, 0.587, 0.054, 0x985434)
    g.box(u, 0.536, 0.664, 0.016, 0.391, 0.015, brass)
  }
  g.surface = surface.textile
  for (let i = 0; i < n; i++) {
    const u = pitch * (i - (n - 1) * 0.5)
    g.box(u, 0.383, 0.061, 1.076, 0.251, 1.071, border, true)
    g.box(u, 0.982, -0.417, 1.083, 0.813, 0.317, border, true)
    // The top edge sinks at each stitch, leaving a separate welt.
    for (let j = 0; j < 6; j++) {
      const v = u + 0.18 * (j - 2.5),
        raised = Math.sin(j * 0.652) * 0.048
      g.box(v, 0.477, 0.094, 0.181, 0.113 + raised, 0.829, cloth)
      g.box(v, 0.921, -0.296, 0.176, 0.926, 0.216 + raised, cloth)
      g.strut([v - 0.088, 0.527, -0.162], [v - 0.088, 1.309, -0.162], 0.01, border)
    }
    g.box(u, 0.419, 0.592, 1.029, 0.025, 0.039, 0xcf8655)
    g.box(u, 1.401, -0.344, 1.061, 0.078, 0.271, 0xb36a45)
    if (i === 0 || i === n - 1) {
      const px = u + (i === 0 ? -0.134 : 0.131)
      ellipsoid(g, px, 0.816, 0.046, 0.712, 0.651, 0.356, i === 0 ? 0xc1ac69 : 0x225d5b, 10, 7)
      for (let j = 0; j < 5; j++) {
        const a = j * turn * 0.4
        ellipsoid(
          g,
          px + 0.103 * Math.cos(a),
          0.816 + 0.103 * Math.sin(a),
          0.209,
          0.09,
          0.091,
          0.032,
          0xf2d092,
          6,
          3
        )
      }
    }
  }
  g.solid(0, 0, w + 0.142, 1.219, 1.101, 'wood')
  g.reset()
  g.shadow(x, z, n > 1 ? w + 1.6 : 2.86, 2.88, 0.063)
}

function coffeeTable(g: Craft) {
  const x = 12.526,
    z = -22.792
  g.surface = surface.wood
  g.box(x, 0.599, z, 2.309, 0.098, 1.075, cherry, true)
  g.solid(x, z, 2.271, 1.067, 0.614, 'wood')
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      g.strut([x + s * 0.91, 0.091, z + k * 0.44], [x + s * 0.756, 0.571, z + k * 0.321], 0.061, walnut)
      g.box(x + s * 0.91, 0.066, z + k * 0.443, 0.119, 0.097, 0.117, brass)
    }
    g.box(x + 0.843 * s, 0.246, z, 0.063, 0.078, 0.823, 0x74431f)
  }
  for (let i = -3; i <= 3; i++) g.box(x, 0.268, z + i * 0.112, 1.734, 0.049, 0.067, 0x6c4126, true)
  g.box(x - 0.312, 0.323, z, 0.736, 0.058, 0.507, cream)
  g.box(x - 0.312, 0.363, z, 0.669, 0.017, 0.456, 0x844a33)
  g.cloth.cover('stergar', x + 0.033, 0.654, z, 1.789, 0.72)
  g.shadow(x, z, 3.985, 2.669, 0.064)
  g.surface = enamel
  lathe(
    g,
    x,
    0.665,
    z,
    [
      [0.139, 0],
      [0.263, 0.113],
      [0.267, 0.135],
      [0.232, 0.105],
      [0.128, 0.016],
    ],
    0x47817a,
    13
  )
  for (let i = 0; i < 4; i++) {
    const a = turn * 0.5 * i
    ellipsoid(
      g,
      x + 0.121 * Math.cos(a),
      0.813,
      z + 0.122 * Math.sin(a),
      0.183,
      0.176,
      0.18,
      i % 2 ? 0xd28026 : 0x992f18,
      11,
      6
    )
  }
  for (const s of [-1, 1]) {
    const u = x + s * 0.684
    lathe(
      g,
      u,
      0.67,
      z,
      [
        [0.121, 0],
        [0.144, 0.034],
        [0.119, 0.04],
      ],
      cream,
      12
    )
    lathe(
      g,
      u,
      0.716,
      z,
      [
        [0.053, 0.001],
        [0.095, 0.136],
        [0.09, 0.151],
        [0.082, 0.141],
        [0.061, 0.054],
      ],
      porcelain,
      12
    )
    tube(g, u, 0.855, z, 0.086, 0.011, walnut, 12)
    g.strut([u + 0.067, 0.718, z], [u + 0.146, 0.812, z], 0.011, porcelain)
    g.strut([u + 0.146, 0.812, z], [u + 0.079, 0.84, z], 0.012, porcelain)
  }
}
const porcelain = 0xf9eac5

function phone(g: Craft) {
  g.station(16.74, -24.273, -turn * 0.41)
  g.surface = surface.wood
  g.mass(0, 0, 1.306, 0.766, 0.773, cherry, 'wood')
  g.box(0, 0.723, 0, 1.423, 0.105, 0.867, walnut, true)
  for (let j = 0; j < 3; j++) {
    const y = 0.173 + 0.204 * j
    g.box(0, y, 0.392, 1.209, 0.186, 0.033, 0x945630)
    g.box(0, y, 0.416, 0.231, 0.031, 0.039, brass)
  }
  g.surface = enamel
  g.box(0.398, 0.826, 0.084, 0.307, 0.077, 0.401, cream)
  for (let i = 0; i < 8; i++) g.box(0.388, 0.867, -0.009 + i * 0.036, 0.204, 0.004, 0.006, charcoal)
  g.box(0.427, 0.881, 0.128, 0.021, 0.022, 0.286, 0x074166)
  g.reset()
  g.shadow(16.74, -24.273, 2.24, 2.787)
}

function ficus(g: Craft, x: number, z: number) {
  g.surface = enamel
  lathe(
    g,
    x,
    0.029,
    z,
    [
      [0.24, 0],
      [0.236, 0.071],
      [0.339, 0.441],
      [0.359, 0.493],
      [0.316, 0.506],
      [0.292, 0.44],
    ],
    0xa35436,
    12
  )
  g.solid(x, z, 0.63, 0.63, 0.622, 'wood')
  tube(g, x, 0.493, z, 0.312, 0.019, 0x34271d, 12)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39,
      w = 0.127 + g.random() * 0.133,
      h = 0.917 + g.random() * 0.971
    const l = 0.45 + g.random() * 0.181
    const point = (d: number, offset: number, y: number): Vec => [
      x + Math.cos(a) * d - Math.sin(a) * offset,
      y,
      z + Math.sin(a) * d + Math.cos(a) * offset,
    ]
    const base = point(l * 0.33, 0, h * 0.904)
    g.strut([x, 0.497, z], base, 0.02, 0x59412c)
    const mid = point(l * 0.77, 0, h + 0.075),
      tip = point(l, 0, h - 0.181)
    for (const s of [-1, 1]) {
      const elbow = point(l * 0.67, s * w, h - 0.066)
      const ink = s === 1 ? 0x285742 : 0x396543
      g.quad(base, elbow, tip, mid, ink)
    }
    g.strut(base, mid, 0.011, 0x9b9e50)
  }
  g.shadow(x, z, 1.812, 1.92)
}

function hanging(g: Craft) {
  const yarn = new T.TextureLoader().load(weave)
  yarn.anisotropy = 6
  yarn.colorSpace = T.SRGBColorSpace
  const cloth = new T.PlaneGeometry(4.036, 2.018, 72, 17)
  const p = cloth.getAttribute('position')
  for (let j = 0; j < p.count; j++) {
    const u = p.getX(j),
      v = p.getY(j)
    const sag = (1 - Math.cos(4.64 * (u + 2))) * 0.011
    p.setXYZ(
      j,
      u,
      v - 0.046 * (1 - u * u * 0.25) - sag,
      0.024 * Math.sin(12 * u + v * 0.211) + sag + 0.002 * Math.cos(21.3 * u)
    )
  }
  cloth.computeVertexNormals()
  const mesh = new T.Mesh(cloth, new T.MeshLambertMaterial({ map: yarn }))
  mesh.rotation.y = turn
  mesh.position.set(12.603, 1.925, -15.521)
  mesh.receiveShadow = true
  mesh.name = 'Carpetă cu cerbi'
  g.local.add(mesh)
  g.box(12.603, 3.015, -15.451, 4.432, 0.059, 0.063, brass)
  for (let i = 0; i < 129; i++) {
    const u = 10.602 + i * 0.03125
    g.strut([u, 0.952, -15.512], [u, 0.841 + g.random() * 0.06, -15.529], 0.01, i % 2 ? 0xcebc9c : 0x6b3225)
  }
}

export function sittingRoom(g: Craft) {
  g.surface = surface.boarding
  g.box(12.677, 0.013, -21.776, 9.253, 0.034, 12.88, 0xb37546)
  g.cloth.cover('scoarta', 12.577, 0.047, -22.112, 6.712, 6.528)
  g.cloth.cover('traversa', 12.47, 0.05, -17.313, 6.418, 1.527)
  sofa(g, 12.62, -20.264, turn, 3)
  sofa(g, 16.046, -21.573, -1.931, 1)
  coffeeTable(g)
  phone(g)
  ficus(g, 16.404, -26.44)
  ficus(g, 9.014, -16.313)
  hanging(g)
}

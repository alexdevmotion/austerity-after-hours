import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../city/atlas.ts'
import { bufet, firAt } from './plan.ts'
import { sheet } from './surfaces.ts'

const { sin, cos, PI, max } = Math
export type Fir = { root: T.Group; tips: T.Vector3[] }

/** A small crooked fir from somewhere past Sinaia, cut with a borrowed saw:
 * thin on the side that grew against its neighbour, leaning a little. */
export function fir(): Fir {
  const rng = random(1989)
  const high = 1.98
  const stem = (t: number) =>
    new T.Vector3(0.07 * sin(t * 2.6) + 0.05 * t, 0.12 + high * t, 0.05 * sin(t * 3.4 + 1))
  const twigs: number[] = [],
    uv: number[] = [],
    normal: number[] = [],
    index: number[] = []
  const tips: T.Vector3[] = []
  const side = new T.Vector3(),
    up = new T.Vector3(),
    d = new T.Vector3()
  const card = (a: T.Vector3, b: T.Vector3, w: number, roll: number) => {
    d.copy(b).sub(a).normalize()
    side.set(-d.z, 0, d.x).normalize()
    up.crossVectors(side, d).normalize()
    const c = side.clone().multiplyScalar(cos(roll)).addScaledVector(up, sin(roll))
    const n = up.clone().multiplyScalar(cos(roll)).addScaledVector(side, -sin(roll))
    // Round the shading over the whole tree: the cards must not flash.
    n.lerp(new T.Vector3(b.x, 0.35, b.z).normalize(), 0.65).normalize()
    const o = twigs.length / 3
    for (const [p, s, u, v] of [
      [a, -1, 0, 0],
      [a, 1, 1, 0],
      [b, 1, 1, 1],
      [b, -1, 0, 1],
    ] as const) {
      twigs.push(p.x + c.x * s * w, p.y + c.y * s * w, p.z + c.z * s * w)
      uv.push(u, v)
      normal.push(n.x, n.y, n.z)
    }
    index.push(o, o + 1, o + 2, o + 2, o + 3, o)
  }
  const wood: T.BufferGeometry[] = []
  const limb = (a: T.Vector3, b: T.Vector3, r: number) => {
    const g = new T.CylinderGeometry(r * 0.45, r, a.distanceTo(b), 5, 1)
    g.translate(0, a.distanceTo(b) / 2, 0)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    wood.push(g.translate(a.x, a.y, a.z))
  }
  for (let i = 0; i < 6; i++) limb(stem(i / 6), stem((i + 1) / 6), 0.019 * (1.15 - i / 6))
  const whorls = 11
  for (let k = 0; k < whorls; k++) {
    const t = 0.12 + (0.84 * k) / whorls
    const n = 5 + (k % 2)
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 2 * PI + k * 1.9 + (rng() - 0.5) * 0.5
      const bare = 1 - 0.42 * max(0, cos(a - 2.3))
      const length = (0.52 * (1 - t) ** 0.8 + 0.07) * bare * (0.85 + 0.3 * rng())
      const from = stem(t),
        to = from
          .clone()
          .add(new T.Vector3(cos(a) * length, 0.1 * length - 0.16 * length * (1 - t), sin(a) * length))
      limb(from, to, 0.006)
      card(from.clone().lerp(to, 0.12), to, 0.075 + 0.05 * length, 0)
      card(from.clone().lerp(to, 0.12), to, 0.06, PI / 2)
      const side = 2 + Math.round(length * 7)
      for (let q = 0; q < side; q++) {
        const s = 0.25 + (0.68 * q) / side
        const o = from.clone().lerp(to, s)
        const b = a + (q % 2 ? 1 : -1) * (0.75 + 0.2 * rng())
        const l = length * (0.62 - 0.4 * s) + 0.06
        card(
          o,
          new T.Vector3(o.x + cos(b) * l, o.y - 0.12 * l + 0.05 * rng(), o.z + sin(b) * l),
          0.05,
          (rng() - 0.5) * 0.9
        )
      }
      tips.push(to)
    }
  }
  const crown = stem(1)
  for (let j = 0; j < 4; j++) card(stem(0.93), crown.clone().add(new T.Vector3(0, 0.08, 0)), 0.045, (j * PI) / 4)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(twigs, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  const needles = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      name: 'Cetină',
      map: sheet('cetina', 'colour', false),
      alphaMap: sheet('cetina_alfa', 'data', false),
      alphaTest: 0.42,
      roughness: 0.75,
      side: T.DoubleSide,
      envMapIntensity: 0.35,
    })
  )
  const trunk = new T.Mesh(
    mergeGeometries(wood),
    new T.MeshStandardMaterial({ name: 'Tulpină', color: 0x4b3524, roughness: 0.9 })
  )
  // A jam bucket of sand keeps it up.
  const bucket = new T.Mesh(
    new T.LatheGeometry(
      [
        [0.001, 0],
        [0.1, 0],
        [0.13, 0.2],
        [0.135, 0.205],
        [0.122, 0.2],
        [0.118, 0.175],
        [0.001, 0.18],
      ].map(([x, y]) => new T.Vector2(x, y)),
      24
    ),
    new T.MeshStandardMaterial({
      name: 'Găleată',
      color: 0x8d9896,
      roughness: 0.42,
      metalness: 0.55,
      side: T.DoubleSide,
    })
  )
  // Foil from the coffee, fondants in fringed paper, five glass balls and a star.
  const shiny = new T.InstancedMesh(
    new T.SphereGeometry(0.024, 14, 10),
    new T.MeshStandardMaterial({ name: 'Globuri', roughness: 0.08, metalness: 0.75, envMapIntensity: 1.6 }),
    16
  )
  const o = new T.Object3D(),
    c = new T.Color()
  for (let i = 0; i < 16; i++) {
    const p = tips[(i * 5 + 3) % tips.length]
    o.position.set(p.x * 0.93, p.y - 0.035, p.z * 0.93)
    o.scale.setScalar(0.85 + 0.4 * ((i * 0.37) % 1))
    o.updateMatrix()
    shiny.setMatrixAt(i, o.matrix)
    shiny.setColorAt(i, c.setHex([0xb3202a, 0xd8a437, 0x2a5f9c, 0xc8ccd0, 0x2f7a4a][i % 5]))
  }
  const sweets: T.BufferGeometry[] = []
  for (let i = 0; i < 20; i++) {
    const p = tips[(i * 3 + 1) % tips.length]
    const body = new T.CylinderGeometry(0.0095, 0.0095, 0.036, 8).rotateZ(PI / 2)
    const ends = [-1, 1].map((s) =>
      new T.ConeGeometry(0.014, 0.024, 7, 1, true).rotateZ((s * PI) / 2).translate(s * 0.028, 0, 0)
    )
    const all = mergeGeometries([body, ...ends])
    all.rotateY(i * 1.3).translate(p.x * 0.86, p.y - 0.03, p.z * 0.86)
    const tint = c.setHex([0xc7323a, 0xe0e4e8, 0xd6a63c, 0x3a77b0][i % 4])
    const n = all.getAttribute('position').count
    all.setAttribute(
      'color',
      new T.Float32BufferAttribute(
        new Float32Array(n * 3).map((_, j) => [tint.r, tint.g, tint.b][j % 3]),
        3
      )
    )
    sweets.push(all)
  }
  const salon = new T.Mesh(
    mergeGeometries(sweets),
    new T.MeshStandardMaterial({
      name: 'Saloane',
      vertexColors: true,
      roughness: 0.22,
      metalness: 0.7,
      side: T.DoubleSide,
    })
  )
  const tinsel: T.BufferGeometry[] = []
  for (let k = 0; k < 3; k++) {
    const turns = 1.6
    const points = Array.from({ length: 26 }, (_, i) => {
      const t = i / 25,
        a = k * 2.1 + t * turns * 2 * PI,
        h = 0.3 + 0.24 * k + 0.3 * t,
        at = stem(h),
        r = (0.5 * (1 - h) ** 0.8 + 0.05) * (0.86 + 0.1 * sin(i * 1.9))
      return new T.Vector3(at.x + cos(a) * r, at.y - 0.05 - 0.03 * sin(i * 1.9), at.z + sin(a) * r)
    })
    tinsel.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 90, 0.0075, 5))
  }
  const foil = new T.Mesh(
    mergeGeometries(tinsel),
    new T.MeshStandardMaterial({
      name: 'Beteală',
      color: 0xd9dde2,
      roughness: 0.3,
      metalness: 0.95,
      envMapIntensity: 1.7,
      normalMap: sheet('bucate_nor', 'data', false),
      normalScale: new T.Vector2(3, 3),
    })
  )
  const star = new T.Mesh(
    starShape(),
    new T.MeshStandardMaterial({
      name: 'Steaua',
      color: 0xd8a437,
      roughness: 0.25,
      metalness: 0.9,
      side: T.DoubleSide,
    })
  )
  star.position.set(crown.x, crown.y + 0.1, crown.z)
  const root = new T.Group()
  root.name = 'Bradul'
  root.position.set(firAt[0], 0.0, firAt[2])
  root.add(needles, trunk, bucket, shiny, salon, foil, star)
  for (const m of [needles, trunk, bucket]) m.castShadow = m.receiveShadow = true
  return { root, tips }
}
function starShape() {
  const s = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.026 : 0.064,
      a = (i * PI) / 5 + PI / 2
    if (i) s.lineTo(r * cos(a), r * sin(a))
    else s.moveTo(r * cos(a), r * sin(a))
  }
  return new T.ExtrudeGeometry(s, { depth: 0.004, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 1 })
}

/** Twelve painted bulbs on a cloth flex, wound on the tree or, without one,
 * strung along the top of the sideboard. */
export function garland(tree: Fir) {
  const root = new T.Group()
  root.name = 'Instalația'
  const bulbs = new T.InstancedMesh(
    new T.SphereGeometry(0.0115, 10, 8).scale(1, 1.5, 1),
    new T.MeshBasicMaterial({ fog: false }),
    12
  )
  const flex = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshStandardMaterial({ name: 'Cablu', color: 0x1f3d2b, roughness: 0.7 })
  )
  root.add(bulbs, flex)
  const paint = [0xff3b1f, 0xffb21f, 0x2fd06a, 0x3f7dff]
  const c = new T.Color()
  let live = 12,
    set = ''
  return {
    root,
    /** `left` bulbs survived the stairs. The rest hang there, black. */
    hang(onTree: boolean, left: number) {
      live = left
      const key = `${onTree}`
      if (key === set) return
      set = key
      const spots = Array.from({ length: 12 }, (_, i) => {
        if (onTree) {
          const p = tree.tips[(i * 5 + 1) % tree.tips.length]
          return new T.Vector3(firAt[0] + p.x * 0.97, p.y + 0.02, firAt[2] + p.z * 0.97)
        }
        const t = i / 11
        return new T.Vector3(
          bufet.x - 0.17,
          2.02 + 0.14 * sin(PI * t) - 0.03 * Math.abs(sin(t * 5.5 * PI)),
          bufet.z - 0.84 + 1.68 * t
        )
      }).sort((a, b) => (onTree ? a.y - b.y : a.z - b.z))
      const o = new T.Object3D()
      spots.forEach((p, i) => {
        o.position.copy(p)
        o.rotation.set(0.3 * sin(i * 3), 0, 0.4 * cos(i * 2))
        o.updateMatrix()
        bulbs.setMatrixAt(i, o.matrix)
      })
      bulbs.instanceMatrix.needsUpdate = true
      flex.geometry.dispose()
      flex.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(spots), 100, 0.0022, 5)
    },
    update(time: number, level: number) {
      for (let i = 0; i < 12; i++) {
        const lit = i < live ? level * (0.85 + 0.15 * sin(time * 1.3 + i * 2)) : 0
        c.setHex(paint[i % 4]).multiplyScalar(0.05 + 4.2 * lit)
        bulbs.setColorAt(i, c)
      }
      if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true
    },
  }
}

import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import pack from '../../models/pile/bucate.bin?url'
import type { DishId } from '../../pile/goods.ts'
import type { Served } from '../../pile/state.ts'
import { vapour } from '../life/vapour.ts'
import { random } from '../../city/atlas.ts'
import { unpack } from './pack.ts'
import { bufet, candlesAt, chairs, firAt, table, type Seat } from './plan.ts'
import { fir, garland, type Fir } from './fir.ts'
import { sheet } from './surfaces.ts'

const { sin, cos, PI, min } = Math
type Spot = { x: number; y: number; z: number; yaw: number }
const top = table.y + 0.004
const on = (x: number, z: number, yaw = 0): Spot => ({ x, y: top, z, yaw })
/** Down the middle of the cloth, between two rows of plates, with the
 * demijohn, the coffee and the second salad at the corners. */
export const places: Record<Exclude<DishId, 'lumina'>, Spot> & { boeuf2: Spot; vin2: Spot; lumina: Spot } = {
  boeuf: on(3.94, -17.1, 0.06),
  boeuf2: on(3.59, -16.74, 1.32),
  vin: on(3.6, -17.47, 0.4),
  vin2: on(4.2, -16.99, 0),
  paine: on(4.5, -17.12, 0.12),
  sarmale: on(4.96, -17.09, 0.35),
  cozonac: on(5.36, -17.1, -0.1),
  oua: on(5.79, -17.08, 0),
  portocale: on(6.05, -17.05, 0.5),
  cafea: on(6.29, -16.75, -0.7),
  brad: { x: firAt[0], y: 0, z: firAt[2], yaw: 0.4 },
  lumina: { x: firAt[0], y: 1.1, z: firAt[2], yaw: 0 },
  muzica: { x: bufet.x - 0.08, y: bufet.y + 0.002, z: bufet.z, yaw: -PI / 2 - 0.12 },
}
/** Where the camera looks when a dish has just arrived. */
export const heart = (id: DishId) => {
  const p = places[id]
  const up = {
    brad: 1.15,
    lumina: 0.1,
    muzica: 0.09,
    sarmale: 0.11,
    vin: 0.16,
    cozonac: 0.06,
    paine: 0.06,
  } as Partial<Record<DishId, number>>
  return new T.Vector3(p.x, p.y + (up[id] ?? 0.04), p.z)
}

/** The glass by a plate, a hand's width beyond the knife. */
export function glassAt(s: Seat, i: number): [number, number] {
  const ahead = i > 7 ? 0.74 : 0.62,
    aside = i > 7 ? 0.17 : 0.2
  return [s.x + cos(s.yaw) * aside - sin(s.yaw) * ahead, s.z - sin(s.yaw) * aside - cos(s.yaw) * ahead]
}
const lathe = (points: [number, number][], n = 20) =>
  new T.LatheGeometry(
    points.map(([x, y]) => new T.Vector2(x, y)),
    n
  )

/** Ten glasses from four sets: what the block could spare. */
class Glasses {
  readonly root = new T.Group()
  private readonly kinds: T.InstancedMesh[]
  private readonly wine: T.InstancedMesh
  private readonly o = new T.Object3D()
  private readonly slot: [kind: number, index: number][] = []
  /** Radius, height of the wine and its foot, per kind. */
  private readonly fill = [
    [0.031, 0.045, 0.072],
    [0.03, 0.05, 0.006],
    [0.034, 0.032, 0.06],
  ]
  constructor() {
    const clear = new T.MeshStandardMaterial({
      name: 'Pahare',
      color: 0xdfe9ec,
      roughness: 0.03,
      metalness: 0,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: T.DoubleSide,
      envMapIntensity: 2.4,
    })
    const shapes = [
      // A stemmed glass, a tumbler with a heavy foot and a champagne saucer.
      lathe([
        [0.001, 0.002],
        [0.032, 0.001],
        [0.031, 0.004],
        [0.006, 0.009],
        [0.0045, 0.05],
        [0.008, 0.062],
        [0.027, 0.079],
        [0.035, 0.105],
        [0.0335, 0.142],
        [0.032, 0.142],
        [0.0335, 0.105],
        [0.025, 0.08],
        [0.001, 0.068],
      ]),
      lathe([
        [0.001, 0.001],
        [0.03, 0.001],
        [0.0325, 0.005],
        [0.036, 0.094],
        [0.0345, 0.094],
        [0.0308, 0.011],
        [0.001, 0.01],
      ]),
      lathe([
        [0.001, 0.002],
        [0.031, 0.001],
        [0.03, 0.004],
        [0.0055, 0.008],
        [0.0045, 0.05],
        [0.02, 0.06],
        [0.04, 0.078],
        [0.045, 0.106],
        [0.0435, 0.106],
        [0.038, 0.08],
        [0.001, 0.0625],
      ]),
    ]
    const count = [0, 0, 0]
    for (let i = 0; i < 10; i++) {
      const kind = [0, 1, 0, 2, 1, 0, 1, 2, 0, 1][i]
      this.slot.push([kind, count[kind]++])
    }
    this.kinds = shapes.map((g, k) => {
      const m = new T.InstancedMesh(g, clear, count[k])
      m.name = 'Pahare ' + k
      m.frustumCulled = false
      m.renderOrder = 5
      return m
    })
    this.wine = new T.InstancedMesh(
      new T.CylinderGeometry(1, 0.72, 1, 18).translate(0, 0.5, 0),
      new T.MeshStandardMaterial({ name: 'Vin roșu', color: 0x3a0610, roughness: 0.05, envMapIntensity: 1.2 }),
      10
    )
    this.wine.name = 'Vin'
    this.wine.frustumCulled = false
    this.root.add(...this.kinds, this.wine)
    for (let i = 0; i < 10; i++) this.put(i, undefined, 1)
  }
  /** On the cloth by its plate, or in a hand. `full` 0 hides the wine. */
  put(i: number, hand: T.Vector3 | undefined, full: number, tip = 0, shown = true) {
    const { o } = this
    const s = chairs[i]
    const [x, z] = glassAt(s, i)
    const [kind, at] = this.slot[i]
    if (hand) {
      // Fingers meet round the stem, a palm's length past the wrist.
      o.position.set(hand.x, hand.y, hand.z)
      o.rotation.set(0, s.yaw, 0)
      o.translateX(-0.03)
      o.translateZ(-0.085)
      o.translateY(-0.03)
      o.rotateX(tip)
    } else {
      o.position.set(x, top, z)
      o.rotation.set(0, i * 1.7, 0)
    }
    o.scale.setScalar(shown ? 1 : 0)
    o.updateMatrix()
    this.kinds[kind].setMatrixAt(at, o.matrix)
    this.kinds[kind].instanceMatrix.needsUpdate = true
    const [r, h, foot] = this.fill[kind]
    o.translateY(foot)
    o.scale.set(r, h * full, r).multiplyScalar(shown && full > 0.02 ? 1 : 0)
    o.updateMatrix()
    this.wine.setMatrixAt(i, o.matrix)
    this.wine.instanceMatrix.needsUpdate = true
  }
}

/** What a neighbour puts on your plate before you can say no: two sarmale, a
 * spoon of salad and a piece of bread. Drawn for a glance, not for a close-up. */
function helping() {
  const rng = random(7)
  const c = new T.Color()
  const paint = (g: T.BufferGeometry, a: number, b: number) => {
    const n = g.getAttribute('position').count
    const colour = new Float32Array(n * 3)
    const other = new T.Color(b)
    for (let i = 0; i < n; i++)
      c.setHex(a)
        .lerp(other, rng())
        .toArray(colour, i * 3)
    g.setAttribute('color', new T.BufferAttribute(colour, 3))
    return g
  }
  const roll = (x: number, z: number, a: number) =>
    paint(
      new T.CapsuleGeometry(0.0165, 0.042, 5, 12)
        .rotateZ(PI / 2)
        .scale(1, 0.86, 1)
        .rotateY(a)
        .translate(x, 0.031, z),
      0x7d7434,
      0x56512a
    )
  const mound = new T.SphereGeometry(1, 18, 9, 0, PI * 2, 0, PI / 2).scale(0.034, 0.024, 0.03)
  const p = mound.getAttribute('position') as T.BufferAttribute
  for (let i = 0; i < p.count; i++)
    p.setXYZ(
      i,
      p.getX(i) * (0.92 + 0.16 * rng()),
      p.getY(i) * (0.88 + 0.24 * rng()),
      p.getZ(i) * (0.92 + 0.16 * rng())
    )
  const peas = Array.from({ length: 9 }, (_, i) =>
    paint(
      new T.SphereGeometry(0.0038, 6, 4).translate(
        0.036 + 0.022 * cos(i * 2.4) * rng(),
        0.033 + 0.006 * rng(),
        0.03 + 0.02 * sin(i * 2.4) * rng()
      ),
      i % 3 ? 0x7f9a3a : 0xc96a28,
      i % 3 ? 0x5e7a2a : 0xa84a1c
    )
  )
  mound.computeVertexNormals()
  const bread = paint(
    new T.CylinderGeometry(0.036, 0.036, 0.013, 16).rotateX(0.26).translate(-0.024, 0.027, 0.046),
    0xd8b683,
    0xb98a4e
  )
  const g = mergeGeometries(
    [
      roll(-0.022, -0.03, 0.3),
      roll(0.018, -0.044, 0.55),
      paint(mound.translate(0.036, 0.016, 0.03), 0xe9dca8, 0xd9c487),
      bread,
      ...peas,
    ].map((q) => q.toNonIndexed())
  )
  const m = new T.InstancedMesh(
    g,
    new T.MeshStandardMaterial({ name: 'Porții', vertexColors: true, roughness: 0.42, envMapIntensity: 0.8 }),
    10
  )
  const o = new T.Object3D()
  chairs.forEach(({ plate, yaw }, i) => {
    o.position.set(plate[0], top - 0.002, plate[1])
    o.rotation.set(0, yaw + 0.5 * sin(i * 3.1), 0)
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
  })
  m.name = 'Porții'
  m.castShadow = m.receiveShadow = true
  return m
}
/** A canteen fork, in the hand of whoever is eating. */
function forks() {
  const parts = [
    new T.BoxGeometry(0.007, 0.0022, 0.12).translate(0, 0, 0.02),
    new T.BoxGeometry(0.02, 0.002, 0.018).translate(0, 0, -0.048),
  ]
  for (let i = 0; i < 4; i++)
    parts.push(new T.BoxGeometry(0.0026, 0.0018, 0.04).translate(-0.0084 + i * 0.0056, 0.001, -0.074))
  const m = new T.InstancedMesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ name: 'Furculițe', color: 0xaeb4b8, metalness: 0.85, roughness: 0.32 }),
    10
  )
  m.frustumCulled = false
  m.name = 'Furculițe'
  return m
}

function candlesticks() {
  const wax = new T.MeshStandardMaterial({ name: 'Ceară', color: 0xf0e2c0, roughness: 0.5, emissive: 0x000000 })
  const brass = new T.MeshStandardMaterial({ name: 'Alamă', color: 0xb98d45, roughness: 0.28, metalness: 0.9 })
  const foot = lathe(
    [
      [0.001, 0],
      [0.045, 0],
      [0.046, 0.006],
      [0.018, 0.014],
      [0.009, 0.03],
      [0.013, 0.05],
      [0.008, 0.066],
      [0.022, 0.078],
      [0.022, 0.084],
      [0.012, 0.086],
      [0.0118, 0.1],
      [0.001, 0.1],
    ],
    18
  )
  const stick = lathe(
    [
      [0.0105, 0.08],
      [0.0105, 0.228],
      [0.0085, 0.236],
      [0.002, 0.233],
      [0.001, 0.248],
    ],
    12
  )
  const metal: T.BufferGeometry[] = [],
    candle: T.BufferGeometry[] = []
  for (const [x, y, z] of candlesAt) {
    const base = y - 0.27
    metal.push(foot.clone().translate(x, base, z))
    candle.push(stick.clone().translate(x, base, z))
  }
  const g = new T.Group()
  const a = new T.Mesh(mergeGeometries(metal), brass),
    b = new T.Mesh(mergeGeometries(candle), wax)
  a.name = 'Sfeșnice'
  b.name = 'Lumânări'
  a.castShadow = a.receiveShadow = true
  g.add(a, b)
  return { root: g, wax }
}

/** Everything that arrives on the New Year's table. */
export class Dishes {
  readonly root = new T.Group()
  readonly glasses = new Glasses()
  readonly parts = new Map<string, T.Object3D>()
  readonly sticks = candlesticks()
  readonly helpings = helping()
  private readonly forks = forks()
  private readonly o = new T.Object3D()
  tree?: Fir
  lights?: ReturnType<typeof garland>
  ready = false
  private eggs?: T.InstancedMesh
  private readonly steam = new T.Group()
  private readonly puffs: ((time: number, on?: boolean) => void)[] = []
  private shown = ''
  constructor() {
    this.root.name = 'Masa de Revelion'
    this.helpings.visible = this.forks.visible = false
    this.root.add(this.glasses.root, this.sticks.root, this.steam, this.helpings, this.forks)
  }
  async load() {
    const m = new T.MeshStandardMaterial({
      name: 'Bucate',
      map: sheet('bucate', 'colour', false),
      normalMap: sheet('bucate_nor', 'data', false),
      roughnessMap: sheet('bucate_rough', 'data', false),
      roughness: 1,
      side: T.DoubleSide,
      envMapIntensity: 0.9,
    })
    const shapes = new Map<string, T.BufferGeometry>()
    for (const { surface, geometry } of await unpack(pack)) {
      for (const spare of ['tint', 'lightA', 'lightB']) geometry.deleteAttribute(spare)
      shapes.set(surface, geometry)
    }
    const add = (key: string, spot: Spot, shape = key) => {
      const g = shapes.get(shape)
      if (!g) return
      const mesh = new T.Mesh(g, m)
      mesh.name = key
      mesh.position.set(spot.x, spot.y, spot.z)
      mesh.rotation.y = spot.yaw
      mesh.castShadow = mesh.receiveShadow = true
      mesh.visible = false
      this.parts.set(key, mesh)
      this.root.add(mesh)
      return mesh
    }
    for (const id of [
      'paine',
      'oua',
      'sarmale',
      'boeuf',
      'vin',
      'portocale',
      'cafea',
      'cozonac',
      'muzica',
    ] as const)
      add(id, places[id])
    add('boeuf2', places.boeuf2, 'boeuf')
    add('vin2', places.vin2)
    const bowl = this.parts.get('oua'),
      egg = shapes.get('ou')
    if (bowl && egg) {
      const eggs = (this.eggs = new T.InstancedMesh(egg, m, 10))
      const o = new T.Object3D(),
        c = new T.Color()
      for (let i = 0; i < 10; i++) {
        const ring = i < 6 ? 0 : i < 9 ? 1 : 2
        const a = ring === 0 ? (i * PI) / 3 : ((i - 6) * 2 * PI) / 3 + 0.5
        const r = [0.066, 0.034, 0][ring]
        o.position.set(r * cos(a), [0.05, 0.077, 0.108][ring], r * sin(a))
        o.rotation.set(1.35 + 0.3 * sin(i * 5), a * 1.3 + i, 0.4 * cos(i * 3))
        o.updateMatrix()
        eggs.setMatrixAt(i, o.matrix)
        // Shells as the hens gave them, and three dipped in onion skins.
        eggs.setColorAt(
          i,
          c.setHex(
            [0xe9cfae, 0xf2e2cc, 0x8f2f1c, 0xdcb68c, 0xf0dcc2, 0xe3c09a, 0xf5e8d6, 0xa2381f, 0xe6caa6, 0x97321d][i]
          )
        )
      }
      eggs.castShadow = eggs.receiveShadow = true
      eggs.name = 'Ouă'
      bowl.add(eggs)
    }
    this.tree = fir()
    this.lights = garland(this.tree)
    this.root.add(this.tree.root, this.lights.root)
    this.ready = true
    this.shown = ''
    for (const [id, y, size, alpha] of [
      ['sarmale', 0.16, 0.09, 0.34],
      ['cafea', 0.09, 0.045, 0.3],
    ] as const) {
      const p = places[id]
      const g = new T.Group()
      const update = vapour(g, [
        {
          source: [p.x, p.y + y, p.z],
          wind: [0.03, 0.27, 0.02],
          size,
          colour: 0xfff0dc,
          alpha,
          seconds: 2.4,
          count: 12,
        },
        {
          source: [p.x + 0.04, p.y + y, p.z - 0.03],
          wind: [-0.02, 0.22, 0.03],
          size: size * 0.8,
          colour: 0xfff0dc,
          alpha,
          seconds: 1.9,
          count: 9,
        },
      ])
      this.steam.add(g)
      this.puffs.push((time) => {
        g.visible = !!this.parts.get(id)?.visible && this.hot
        update(time, g.visible)
      })
    }
  }
  hot = true
  /** Where a dish belongs once it has been put down. */
  rest(id: DishId) {
    const { x, y, z } = places[id]
    return new T.Vector3(x, y, z)
  }
  /** Show what has been brought. `held` is in somebody's hands instead. */
  serve(table: readonly Served[], revision: number, held?: DishId) {
    const key = revision + (held ?? '') + this.ready
    if (key === this.shown) return
    this.shown = key
    const have = new Map(table.map((s) => [s.id, s.left]))
    for (const [id, part] of this.parts) part.visible = have.has(id.replace('2', '') as DishId) && id !== held
    const salad = this.parts.get('boeuf2'),
      bottle = this.parts.get('vin2')
    if (salad) salad.visible = (have.get('boeuf') ?? 0) > 1 && held !== 'boeuf'
    if (bottle) bottle.visible = (have.get('vin') ?? 0) > 1 && held !== 'vin'
    if (this.eggs) this.eggs.count = min(10, have.get('oua') ?? 10)
    if (this.tree) this.tree.root.visible = have.has('brad') && held !== 'brad'
    if (this.lights) {
      this.lights.root.visible = have.has('lumina')
      this.lights.hang(have.has('brad'), have.get('lumina') ?? 12)
    }
  }
  /** A fork past the wrist of a hand that is busy with supper. */
  fork(i: number, hand: T.Vector3 | undefined, yaw = 0, lift = 0) {
    const { o } = this
    o.scale.setScalar(hand ? 1 : 0)
    if (hand) {
      this.forks.visible = true
      o.position.copy(hand)
      o.rotation.set(-0.5 + 0.8 * lift, yaw + 0.35, 0, 'YXZ')
      o.translateZ(-0.12)
      o.translateX(-0.02)
    }
    o.updateMatrix()
    this.forks.setMatrixAt(i, o.matrix)
    this.forks.instanceMatrix.needsUpdate = true
  }
  update(time: number, glow: number, candle: number) {
    for (const puff of this.puffs) puff(time)
    this.lights?.update(time, glow)
    this.sticks.wax.emissive.setRGB(0.3 * candle, 0.13 * candle, 0.03 * candle)
  }
}
let only: Dishes | undefined
export const dishes = () => (only ??= new Dishes())

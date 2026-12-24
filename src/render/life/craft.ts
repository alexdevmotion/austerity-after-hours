import * as T from 'three'
import { Batch, surface, type Tint, type Vec } from '../../city/batch.ts'
import { random, penumbra } from '../../city/atlas.ts'
import { lots } from '../../outer-capital.ts'
import { place, type Lot } from '../../life/places.ts'
import type { Simulation } from '../../simulation.ts'
import { distance, type Box } from '../../world.ts'
import { Cloth } from './weaving.ts'
import { Casements } from './windows.ts'
import { hangGlass } from './vitrines.ts'
import { Signs, type Ad, type printStocks } from './printing.ts'

export const cream = 0xf5dfb0,
  charcoal = 0x18272b,
  rust = 0x96432e,
  pine = 0x1d6260,
  blue = 0x1b5469,
  scarlet = 0xb2372b,
  gold = 0xf1ad37
export const enamel = surface.canvas,
  steel = surface.metal,
  lit = surface.light
export type Block = { solids: Box[]; overhangs: T.Box3[]; material: T.Material }
export const halfPi = Math.PI / 2
export const turn = Math.PI
export type Update = (g: Simulation) => void

export function mount(parent: T.Object3D, origin: Lot) {
  const { x, z, yaw } = lots[origin]
  const local = new T.Group()
  local.rotation.y = yaw
  local.position.set(x, 0, z)
  parent.add(local)
  return local
}

/** One spatial batch per business. Coordinates are relative to the kerb,
 * negative z into the lot and positive x to the right of a shopper. */
export class Craft extends Batch {
  readonly signs = new Signs()
  readonly cloth = new Cloth()
  readonly dots = new Batch()
  readonly root = new T.Group()
  readonly local: T.Group
  readonly glass = new Batch()
  readonly streetGlass = new Batch()
  readonly windows = new Casements()
  readonly random: () => number
  private readonly soft: Batch
  constructor(
    readonly lot: Lot,
    readonly scene: T.Scene,
    readonly city: Block
  ) {
    const soft = new Batch()
    super(soft, city.solids, city.overhangs)
    this.soft = soft
    this.scene.add(this.root)
    this.local = mount(this.root, lot)
    this.root.name = 'București ’89 / ' + lot
    this.random = random(1731 + lot.length * 555)
    this.reset()
  }
  reset() {
    const { x, z, yaw } = lots[this.lot]
    this.frame(x, z, yaw)
    this.dots.frame(x, z, yaw)
    this.glass.frame(x, z, yaw)
    this.streetGlass.frame(x, z, yaw)
    this.cloth.frame(x, z, yaw)
    this.surface = surface.render
  }
  station(x: number, d: number, rotation = 0) {
    const p = place(this.lot, x, -d, rotation)
    this.frame(p.x, p.z, p.yaw)
  }
  build(stock: ReturnType<typeof printStocks>, range = 260) {
    this.emit(this.root, this.city.material, 'Local architecture')
    this.signs.finish(this.root, stock)
    this.cloth.furnish(this.root)
    hangGlass(this.streetGlass, this.root)
    if (this.glass.count)
      this.glass.emit(
        this.root,
        new T.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.17,
          side: T.DoubleSide,
          depthWrite: false,
          forceSinglePass: true,
        }),
        'Vitrine'
      )
    if (this.dots.count)
      this.dots.emit(
        this.root,
        new T.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          map: penumbra(),
          depthWrite: false,
          opacity: 0.8,
          side: T.DoubleSide,
        }),
        'Baked contacts'
      )
    if (this.soft.count)
      this.soft.emit(
        this.root,
        new T.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          map: penumbra(),
          depthWrite: false,
          side: T.DoubleSide,
        }),
        'Gutter light'
      )
    return (g: Simulation) => (this.root.visible = distance(g.player, lots[this.lot]) < range)
  }
  /** An opaque, grounded box whose visible width and collision agree. */
  mass(x: number, z: number, w: number, h: number, d: number, tint: Tint, kind = 'concrete') {
    this.box(x, h * 0.5, z, w, h, d, tint)
    this.solid(x, z, w, d, h, kind)
  }
  shadow(x: number, z: number, w: number, d: number, height = 0.036, tint: Tint = 0x291e17) {
    const l = x - w * 0.5,
      r = x + w * 0.5,
      f = z + d * 0.5,
      b = z - d * 0.5
    this.dots.quad([l, height, f], [r, height, f], [r, height, b], [l, height, b], tint, [0, 0, 4096, 4096])
  }
  sign(id: number, x: number, y: number, z: number, w: number, h: number, board = charcoal) {
    this.box(x, y, z - 0.067, w + 0.075, h + 0.075, 0.12, board, true)
    this.signs.sign(this, id, x, y, z, w, h)
  }
  poster(id: Ad, x: number, y: number, z: number, w: number) {
    this.box(x, y, z - 0.026, w + 0.08, w * 1.3333 + 0.08, 0.047, cream)
    this.signs.ad(this, id, x, y, z, w)
  }
}

// Axial sections share their seam vertices in space. A deliberate break
// in the normal at a collar lets a bottle lip catch the shop lighting.
export function lathe(
  g: Batch,
  x: number,
  y: number,
  z: number,
  profile: readonly [number, number][],
  tint: Tint,
  sides = 10,
  cap = true
) {
  const point = (r: number, h: number, i: number): Vec => [
    x + Math.sin((i * 2 * Math.PI) / sides) * r,
    y + h,
    z + Math.cos((i * 2 * Math.PI) / sides) * r,
  ]
  for (let i = 0; i < sides; i++) {
    for (let j = 1; j < profile.length; j++) {
      const [r, h] = profile[j - 1],
        [R, H] = profile[j]
      g.quad(
        point(r, h, i),
        point(r, h, i + 1),
        point(R, H, i + 1),
        point(R, H, i),
        tint,
        undefined,
        0.8 + 0.15 * Math.cos((i * 2 * Math.PI) / sides)
      )
    }
    if (cap) {
      const [r, h] = profile[profile.length - 1],
        centre: Vec = [x, y + h, z]
      g.quad(point(r, h, i), point(r, h, i + 1), centre, centre, tint)
    }
  }
}

export function tube(g: Batch, x: number, y: number, z: number, r: number, h: number, tint: Tint, n = 10) {
  lathe(
    g,
    x,
    y,
    z,
    [
      [r, 0],
      [r, h],
    ],
    tint,
    n
  )
}
export function ellipsoid(
  g: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tint: Tint,
  n = 8,
  rings = 5
) {
  const point = (i: number, j: number): Vec => {
    const a = (turn * i * 2) / n,
      b = (turn * j) / rings
    return [
      x + w * 0.5 * Math.sin(a) * Math.sin(b),
      y - h * 0.5 * Math.cos(b),
      z + d * 0.5 * Math.cos(a) * Math.sin(b),
    ]
  }
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < n; i++)
      g.quad(
        point(i, j),
        point(i + 1, j),
        point(i + 1, j + 1),
        point(i, j + 1),
        tint,
        undefined,
        0.58 + (0.42 * (j + 0.5)) / rings
      )
}

export function tiles(
  g: Craft,
  x: number,
  z: number,
  width: number,
  depth: number,
  nx: number,
  nz: number,
  c1 = 0x815042,
  c2 = 0xbca987
) {
  const w = width / nx,
    d = depth / nz
  const y = 0.023
  g.box(x, 0.01, z, width, 0.018, depth, 0x423e38)
  g.surface = surface.terrazzo
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const l = x - width / 2 + i * w + 0.01,
        f = z - depth / 2 + (j + 1) * d - 0.01,
        r = l + w - 0.02,
        b = f - d + 0.02
      g.quad(
        [l, y, f],
        [r, y, f],
        [r, y, b],
        [l, y, b],
        (i + j) % 2 ? c1 : c2,
        undefined,
        0.87 + g.random() * 0.15
      )
    }
  g.surface = enamel
}

export function cabinet(g: Craft, x: number, z: number, w: number, h: number, d: number, tint = blue) {
  g.surface = enamel
  g.mass(x, z, w, h, d, tint, 'metal')
  g.box(x, 0.1, z, w + 0.015, 0.2, d + 0.02, charcoal)
  g.box(x, h - 0.026, z, w + 0.062, 0.088, d + 0.058, 0xbfbda6, true)
  const n = Math.ceil(w / 1.26)
  for (let i = 0; i < n; i++) {
    const xx = x + w * ((i + 0.5) / n - 0.5)
    g.box(xx, h * 0.53, z + d * 0.5 + 0.011, w / n - 0.03, h * 0.65, 0.024, 0x142a33)
    g.box(xx, h * 0.53, z + d * 0.5 + 0.024, w / n - 0.065, h * 0.65 - 0.035, 0.027, tint)
    g.box(xx + 0.15, h * 0.76, z + d * 0.5 + 0.049, 0.24, 0.028, 0.049, cream)
  }
}
export function slab(g: Craft, x: number, y: number, z: number, w: number, h: number, d: number, tint: Tint) {
  g.box(x, y, z, w, h, d, tint, true)
  g.overhang(x, y, z, w, h, d)
}

export function neon(g: Craft, x: number, y: number, z: number, w: number, color = 0xfff0cc) {
  g.surface = enamel
  g.box(x, y, z, w + 0.1, 0.11, 0.21, 0x57595a, true)
  g.surface = lit
  for (const s of [-1, 1]) g.box(x, y - 0.07, z + s * 0.068, w, 0.053, 0.051, color, true)
  g.surface = enamel
}

export function stool(g: Craft, x: number, z: number, chair = false) {
  const wood = 0xb97441
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      g.strut([x + i * 0.204, 0.008, z + j * 0.181], [x - i * 0.182, 0.45, z + j * 0.18], 0.026, charcoal)
  g.box(x, 0.455, z, 0.446, 0.065, 0.411, wood)
  if (chair) {
    for (const i of [-1, 1]) g.box(x + i * 0.17, 0.65, z - 0.18, 0.036, 0.55, 0.045, charcoal)
    g.box(x, 0.84, z - 0.18, 0.44, 0.141, 0.047, wood)
  }
  g.solid(x, z, 0.426, 0.39, chair ? 0.84 : 0.468, 'wood')
  g.pool(x, z, 0.9, 0.82)
}

export function sash(g: Craft, x: number, y: number, z: number, w: number, h: number, litRoom = false) {
  g.surface = enamel
  g.box(x, y, z, w + 0.093, h + 0.09, 0.12, 0x59483b)
  g.windows.add(g, x, y, z + 0.064, w, h, litRoom)
  g.box(x, y - h * 0.5, z + 0.091, w + 0.19, 0.094, 0.291, 0xc0ad94, true)
  g.box(x, y + h * 0.154, z + 0.078, w, 0.046, 0.026, 0xded3ba)
  for (const off of [-0.482, -0.162, 0.482]) g.box(x + w * off, y, z + 0.084, 0.052, h, 0.041, 0xe9d5bd)
}

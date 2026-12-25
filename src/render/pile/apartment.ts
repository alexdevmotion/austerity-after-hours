import * as T from 'three'
import pack from '../../models/pile/apartament.bin?url'
import { onAir } from '../life/programme.ts'
import { bulbAt, candlesAt, frosted, ornament, papers, ringsAt, tv, type Pane } from './plan.ts'
import { printed } from './papers.ts'
import { glow, material, materials, settled, sheet, sources, type Source } from './surfaces.ts'
import { unpack } from './pack.ts'
import { flames, gasRing, type Flames } from './flames.ts'

/** Colour of each source, and what a full measure of it is worth. */
const colour: Record<Source, [hex: number, power: number]> = {
  bec: [0xffc68a, 1.55],
  geam: [0xc4d6ec, 6],
  tv: [0x86b4ff, 0.75],
  lumanari: [0xff9a45, 4.2],
  gaz: [0x7f9cff, 0.7],
  brad: [0xffb070, 0.55],
}
export type Levels = Record<Source, number>
export const dark: Levels = { bec: 0, geam: 0, tv: 0, lumanari: 0, gaz: 0, brad: 0 }

function panes(list: Pane[], m: T.Material, name: string) {
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, list.length)
  const o = new T.Object3D()
  list.forEach(([x, z, y, yaw, w, h], i) => {
    o.position.set(x, y, z)
    o.rotation.y = yaw
    o.scale.set(w, h, 1)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  })
  mesh.name = name
  mesh.renderOrder = 3
  return mesh
}
/** The view from the window: snow light by day, lit kitchens by night. */
function outlook() {
  const c = document.createElement('canvas').getContext('2d')!
  c.canvas.width = 256
  c.canvas.height = 256
  c.fillStyle = '#000'
  c.fillRect(0, 0, 256, 256)
  c.fillStyle = '#ffb867'
  let n = 7
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 11; x++) {
      n = (n * 73 + 41) % 251
      if (n % 5 < 2) c.fillRect(10 + x * 22, 92 + y * 18, 9, 9)
    }
  const t = new T.CanvasTexture(c.canvas)
  t.colorSpace = T.SRGBColorSpace
  return t
}

export class Apartment {
  readonly root = new T.Group()
  readonly rooms: Record<string, T.Group> = {}
  readonly levels: Levels = { ...dark }
  readonly candles: Flames
  readonly rings: ReturnType<typeof gasRing>
  ready = false
  private hung?: string
  private frame?: T.Mesh<T.PlaneGeometry, T.MeshLambertMaterial>
  private readonly filament: T.MeshBasicMaterial
  private readonly sky: T.MeshBasicMaterial
  private readonly windows: T.MeshBasicMaterial
  private readonly frost: T.MeshBasicMaterial
  private readonly ribbed: T.MeshBasicMaterial
  private readonly tube: T.MeshBasicMaterial
  private readonly tint = new T.Color()
  private readonly bulbs: T.Object3D

  constructor() {
    const { root } = this
    root.name = 'Apartamentul 16'
    // The old block floors sit two centimetres above the pavement.
    root.position.y = 0.02
    for (const id of ['buna', 'buc', 'liv']) {
      const g = (this.rooms[id] = new T.Group())
      g.name = id
      root.add(g)
    }
    const { buna } = this.rooms
    this.filament = new T.MeshBasicMaterial({ fog: false })
    const bulbs = new T.InstancedMesh(new T.SphereGeometry(0.031, 16, 12), this.filament, 2)
    const o = new T.Object3D()
    ;[bulbAt, [5, 2.29, -24.4]].forEach(([x, y, z], i) => {
      o.position.set(x, y - 0.045, z)
      o.scale.set(1, 1.28, 1)
      o.updateMatrix()
      bulbs.setMatrixAt(i, o.matrix)
    })
    bulbs.name = 'Becuri'
    this.bulbs = bulbs
    buna.add(bulbs)
    // Outside. One plane is enough behind frost and a net curtain.
    this.sky = new T.MeshBasicMaterial({ fog: false })
    const far = new T.Mesh(
      new T.PlaneGeometry(3.4, 2.6).rotateY(Math.PI / 2).translate(1.74, 1.5, -17.5),
      this.sky
    )
    this.windows = new T.MeshBasicMaterial({
      map: outlook(),
      fog: false,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
    const across = new T.Mesh(
      new T.PlaneGeometry(3.4, 2.6).rotateY(Math.PI / 2).translate(1.75, 1.35, -17.5),
      this.windows
    )
    far.name = 'Afară'
    across.name = 'Blocul de peste drum'
    this.frost = new T.MeshBasicMaterial({
      alphaMap: sheet('gheata', 'data', false),
      transparent: true,
      depthWrite: false,
      fog: false,
    })
    // Ribbed glass between two rooms is as bright as the rooms, whatever the sky does.
    this.ribbed = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    })
    buna.add(
      far,
      across,
      panes(frosted, this.frost, 'Flori de gheață'),
      panes(ornament, this.ribbed, 'Geam riflat')
    )
    this.tube = new T.MeshBasicMaterial({ fog: false, map: onAir.picture ?? null })
    const screen = new T.Mesh(new T.PlaneGeometry(0.372, 0.29), this.tube)
    screen.name = 'Ecranul'
    const set = new T.Group()
    set.position.set(tv.x, tv.y, tv.z)
    set.rotation.y = tv.yaw
    screen.position.set(-0.078, 0.24, 0.246)
    set.add(screen)
    buna.add(set)
    for (const p of papers) {
      const page = new T.Mesh(
        new T.PlaneGeometry(p.w, p.h),
        new T.MeshLambertMaterial({ map: printed(p.kind), fog: false })
      )
      page.position.set(p.x, p.y, p.z)
      page.rotation.y = p.yaw
      page.name = p.kind
      this.rooms[p.x > 8 ? 'liv' : 'buna'].add(page)
    }
    this.candles = flames(candlesAt)
    buna.add(this.candles.root)
    this.rings = gasRing(ringsAt)
    this.rooms.buc.add(this.rings.root)
  }
  async load() {
    for (const { room, surface, charted, geometry } of await unpack(pack)) {
      const m = new T.Mesh(geometry, material(surface, charted))
      m.name = `${room} / ${surface}`
      m.receiveShadow = true
      if (surface === 'sticla') m.renderOrder = 4
      if (surface === 'perdea') m.renderOrder = 2
      m.matrixAutoUpdate = false
      this.rooms[room]?.add(m)
    }
    await settled()
    this.ready = true
  }
  /** The family's own picture goes where another one used to hang. */
  hang(print: string | undefined) {
    if (!print || print === this.hung) return
    this.hung = print
    const image = new Image()
    image.onload = () => {
      const c = document.createElement('canvas').getContext('2d')!
      c.canvas.width = 640
      c.canvas.height = 460
      c.fillStyle = '#efe6d2'
      c.fillRect(0, 0, 640, 460)
      const s = Math.max(592 / image.width, 412 / image.height)
      const w = 592 / s,
        h = 412 / s
      c.drawImage(image, (image.width - w) / 2, (image.height - h) / 2, w, h, 24, 24, 592, 412)
      const map = new T.CanvasTexture(c.canvas)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      this.frame ??= new T.Mesh(new T.PlaneGeometry(0.32, 0.23), new T.MeshLambertMaterial({ fog: false }))
      const m = this.frame.material
      m.map?.dispose()
      m.map = map
      m.needsUpdate = true
      this.frame.position.set(7.912, 1.75, -16.23)
      this.frame.rotation.y = -Math.PI / 2
      this.frame.name = 'Revelion 1989'
      this.rooms.buna.add(this.frame)
    }
    image.src = print
  }
  /** Call once a frame with how strongly each source burns. */
  update(time: number, picture = true) {
    const { levels, tint } = this
    const flicker = 0.9 + 0.06 * Math.sin(time * 9.7) + 0.04 * Math.sin(time * 23.1 + 1)
    const beam = 0.9 + 0.1 * Math.sin(time * 6.1) * Math.sin(time * 2.3)
    sources.forEach((s, i) => {
      const [hex, power] = colour[s]
      const live = s === 'lumanari' ? flicker : s === 'tv' ? beam : 1
      tint.setHex(hex).multiplyScalar(power * levels[s] * live)
      if (s === 'geam') tint.add(this.flare)
      glow.value[i].set(tint.r, tint.g, tint.b)
    })
    this.filament.color.setRGB(0.07 + 5.4 * levels.bec, 0.06 + 3.7 * levels.bec, 0.05 + 1.9 * levels.bec)
    const day = levels.geam
    const { flare } = this
    this.sky.color.setRGB(
      0.006 + 1.25 * day + 0.4 * flare.r,
      0.011 + 1.42 * day + 0.4 * flare.g,
      0.024 + 1.66 * day + 0.4 * flare.b
    )
    this.windows.opacity = 0.75 * Math.max(0, 1 - day * 1.6)
    this.frost.color.setRGB(
      0.05 + 0.95 * day + 0.12 * levels.bec,
      0.07 + 1.08 * day + 0.09 * levels.bec,
      0.1 + 1.25 * day + 0.06 * levels.bec
    )
    const { bec, lumanari } = levels
    this.ribbed.color.setRGB(
      0.01 + 0.7 * bec + 0.8 * day + 0.24 * lumanari,
      0.012 + 0.47 * bec + 0.86 * day + 0.12 * lumanari,
      0.016 + 0.24 * bec + 0.94 * day + 0.04 * lumanari
    )
    this.tube.color.setScalar(picture && this.tube.map && levels.tv > 0.02 ? 1.35 * levels.tv : 0.012)
    if (!this.tube.map && onAir.picture) {
      this.tube.map = onAir.picture
      this.tube.needsUpdate = true
    }
    this.candles.update(time, levels.lumanari)
    this.rings.update(time, levels.gaz)
  }
  /** Light from outside that is not the hour's: rockets over the blocks. */
  readonly flare = new T.Color(0, 0, 0)
  /** The bulbs and flames themselves. A reflection of the room leaves them out. */
  lamps(shown: boolean) {
    this.bulbs.visible = shown
    this.candles.root.visible = shown && this.levels.lumanari > 0.01
  }
  /** What a polished table sees. */
  mirror(env: T.Texture) {
    for (const m of materials()) m.envMap = env
  }
}
let only: Apartment | undefined
export const apartment = () => (only ??= new Apartment())

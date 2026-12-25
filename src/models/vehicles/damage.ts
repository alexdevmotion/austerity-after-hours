import * as T from 'three'
import type { Wounds } from '../../dynamics/contract.ts'
import { parts, type Hinges } from './parts.ts'
import {
  bend,
  bent,
  blowsFor,
  changed,
  conditionFor,
  frameOf,
  markSize,
  type BodySize,
  type Condition,
  type Frame,
  type Kind,
} from './wreckage.ts'

export type { BodySize, Kind } from './wreckage.ts'
export type VehicleDamage = Wounds
export const clean: Readonly<VehicleDamage> = { front: 0, rear: 0, left: 0, right: 0 }

/** Where a point of the body ends up. Lamps, lettering and anything else that
 * is not part of a registered mesh follow the skin through this. */
export function displace(
  out: T.Vector3,
  x: number,
  y: number,
  z: number,
  d: VehicleDamage,
  kind: Kind,
  size?: BodySize
) {
  const frame = frameOf(kind, size)
  const blows = blowsFor(d, frame)
  if (!blows.length || !bend(blows, frame, x, y, z)) {
    out.set(x, y, z)
    return 0
  }
  out.set(bent.x, bent.y, bent.z)
  return bent.dent
}

/** Light left in one lamp, 0 to 1. */
export function lampLeft(d: VehicleDamage, side: number, rear: boolean, kind: Kind, size?: BodySize) {
  return conditionFor(d, frameOf(kind, size))?.lamps[(rear ? 2 : 0) + (side > 0 ? 1 : 0)] ?? 1
}

/** Buckled rims lean and toe, and a burst tyre lets the rim down on the road.
 * Call after the suspension has placed the wheel. */
export function bendWheel(wheel: T.Object3D, d: VehicleDamage, kind: Kind, size?: BodySize) {
  const c = conditionFor(d, frameOf(kind, size))
  const s = Math.sign(wheel.position.x)
  const w = c?.wheels[(wheel.position.z < 0 ? 0 : 2) + (s > 0 ? 1 : 0)]
  const amount = w?.bent ?? 0
  wheel.rotation.z = s * amount * (-0.17 + 0.035 * Math.sin(wheel.rotation.x))
  if (!w) return
  wheel.rotation.y += s * amount * 0.12
  if (w.flat) wheel.position.y -= 0.028
}

/** A part torn off a visible car, ready to tumble. The effects take it from
 * here on the frame of the crash. */
export type Shed = { geometry: T.BufferGeometry; material: T.Material; matrix: T.Matrix4; part: number }
export const shed: Shed[] = []

const total = Object.keys(parts).length
const loose = 0xfe // attached to nothing that was found
type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
/** Everything about a shared body that damage has to look up more than once. */
type Skin = {
  position: Float32Array
  normal?: Float32Array
  /** Plain vertex normals of the intact mesh. Only their change is applied, so
   * the authored highlights survive around the dent. Worked out by the first blow. */
  facing?: Float32Array
  index: ArrayLike<number>
  /** Panel each vertex moves with. */
  part: Uint8Array
  parted: boolean
  /** Window number + 1 for glazing: windscreen, rear, left, right. */
  pane?: Uint8Array
  fixed?: Uint8Array
  box: (Box | undefined)[]
}
const skins = new WeakMap<T.BufferGeometry, Skin>()

function floats(a: T.BufferAttribute | T.InterleavedBufferAttribute) {
  if (a instanceof T.BufferAttribute && a.array instanceof Float32Array) return a.array
  const out = new Float32Array(a.count * 3)
  for (let i = 0; i < a.count; i++) {
    out[i * 3] = a.getX(i)
    out[i * 3 + 1] = a.getY(i)
    out[i * 3 + 2] = a.getZ(i)
  }
  return out
}
function facings(
  position: Float32Array,
  index: ArrayLike<number>,
  n = new Float32Array(position.length),
  touched?: Uint8Array,
  start = 0,
  end = index.length
) {
  for (let i = start; i < Math.min(end, index.length); i += 3) {
    const i0 = index[i],
      i1 = index[i + 1],
      i2 = index[i + 2]
    if (touched && !(touched[i0] | touched[i1] | touched[i2])) continue
    const a = i0 * 3,
      b = i1 * 3,
      c = i2 * 3
    const ux = position[b] - position[a],
      uy = position[b + 1] - position[a + 1],
      uz = position[b + 2] - position[a + 2]
    const vx = position[c] - position[a],
      vy = position[c + 1] - position[a + 1],
      vz = position[c + 2] - position[a + 2]
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    n[a] += x
    n[a + 1] += y
    n[a + 2] += z
    n[b] += x
    n[b + 1] += y
    n[b + 2] += z
    n[c] += x
    n[c + 1] += y
    n[c + 2] += z
  }
  return n
}

/** Factor that brings a vector to unit length. */
function short(x: number, y: number, z: number) {
  const l = Math.sqrt(x * x + y * y + z * z)
  return l > 1e-12 ? 1 / l : 1
}

/** Label connected pieces of a mesh. Welding also joins corners that merely
 * share a place, which neighbouring window panes do. */
function islands(
  position: Float32Array,
  index: ArrayLike<number>,
  weld: boolean,
  among: (vertex: number) => boolean = () => true
) {
  const count = position.length / 3
  const up = new Int32Array(count)
  const seen = new Map<number, number>()
  for (let i = 0; i < count; i++) {
    up[i] = i
    if (!weld || !among(i)) continue
    const key =
      Math.round(position[i * 3] * 2000) * 73856093 +
      Math.round(position[i * 3 + 1] * 2000) * 19349663 +
      Math.round(position[i * 3 + 2] * 2000) * 83492791
    const twin = seen.get(key)
    if (twin === undefined) seen.set(key, i)
    else up[i] = twin
  }
  const root = (i: number) => {
    while (up[i] !== i) i = up[i] = up[up[i]]
    return i
  }
  for (let i = 0; i < index.length; i += 3) {
    if (!among(index[i])) continue
    const a = root(index[i])
    up[root(index[i + 1])] = a
    up[root(index[i + 2])] = a
  }
  for (let i = 0; i < count; i++) up[i] = root(i)
  return up
}

function skinOf(rest: T.BufferGeometry): Skin {
  const known = skins.get(rest)
  if (known) return known
  const position = floats(rest.getAttribute('position')),
    count = position.length / 3
  const finish = rest.getAttribute('finish'),
    source = rest.getAttribute('part'),
    normal = rest.getAttribute('normal')
  const index = rest.index?.array ?? Uint32Array.from({ length: count }, (_, i) => i)
  const part = new Uint8Array(count)
  let fixed: Uint8Array | undefined,
    pane: Uint8Array | undefined,
    glazed = 0
  for (let i = 0; i < count; i++) {
    const coat = finish?.getX(i) ?? 0
    if (source) part[i] = Math.round(source.getX(i))
    if (coat < -1.5) (fixed ??= new Uint8Array(count))[i] = 1
    if (coat > 0.69 && coat < 0.93) glazed++
  }
  if (glazed > count * 0.6) {
    pane = new Uint8Array(count)
    const label = islands(position, index, false),
      facing = facings(position, index)
    const sums = new Map<number, number[]>()
    for (let i = 0; i < count; i++) {
      let s = sums.get(label[i])
      if (!s) sums.set(label[i], (s = [0, 0, 0, 0]))
      s[0] += Math.abs(facing[i * 3])
      s[1] += Math.abs(facing[i * 3 + 2])
      s[2] += position[i * 3]
      s[3] += position[i * 3 + 2]
    }
    for (let i = 0; i < count; i++) {
      const p = part[i]
      if (p >= parts.windscreen && p <= parts.glassRight) pane[i] = p - parts.windscreen + 1
      else {
        const [nx, nz, x, z] = sums.get(label[i])!
        pane[i] = nx > nz ? (x < 0 ? 3 : 4) : z < 0 ? 1 : 2
      }
    }
  }
  const box: Skin['box'] = []
  for (let i = 0; i < count; i++) {
    if (!part[i]) continue
    const x = position[i * 3],
      y = position[i * 3 + 1],
      z = position[i * 3 + 2]
    const b = (box[part[i]] ??= { x0: x, x1: x, y0: y, y1: y, z0: z, z1: z })
    b.x0 = Math.min(b.x0, x)
    b.x1 = Math.max(b.x1, x)
    b.y0 = Math.min(b.y0, y)
    b.y1 = Math.max(b.y1, y)
    b.z0 = Math.min(b.z0, z)
    b.z1 = Math.max(b.z1, z)
  }
  const skin: Skin = {
    position,
    normal: normal && floats(normal),
    index,
    part,
    parted: box.length > 0,
    pane,
    fixed,
    box,
  }
  skins.set(rest, skin)
  return skin
}

/** Panels that carry badges, plates, trims and lettering of their own. */
const carriers = new Set<number>([
  parts.body,
  parts.bonnet,
  parts.boot,
  parts.bumperFront,
  parts.bumperRear,
  parts.doorLeft,
  parts.doorRight,
  parts.doorRearLeft,
  parts.doorRearRight,
  parts.grille,
])
/** Lettering and badges name no panel. Give each one the panel it sits on. */
function mount(skin: Skin, all: Skin[]) {
  if (!skin.parted && !all.some((s) => s.parted)) return
  if (skin.pane) return
  const { position, part } = skin
  const stray = (i: number) => (skin.parted ? part[i] === parts.badge : true)
  let any = false
  for (let i = 0; i < part.length && !any; i++) any = stray(i)
  if (!any) return
  const label = islands(position, skin.index, true, stray)
  const spots = new Map<number, { x: number; y: number; z: number; n: number; best: number; part: number }>()
  for (let i = 0; i < part.length; i++) {
    if (!stray(i)) continue
    let s = spots.get(label[i])
    if (!s) spots.set(label[i], (s = { x: 0, y: 0, z: 0, n: 0, best: 0.0144, part: loose }))
    s.x += position[i * 3]
    s.y += position[i * 3 + 1]
    s.z += position[i * 3 + 2]
    s.n++
  }
  for (const s of spots.values()) {
    s.x /= s.n
    s.y /= s.n
    s.z /= s.n
    for (const other of all) {
      if (!other.parted || other.pane) continue
      const { position: q, part: panels } = other
      for (let i = 0; i < panels.length; i++) {
        if (!carriers.has(panels[i])) continue
        const d = (q[i * 3] - s.x) ** 2 + (q[i * 3 + 1] - s.y) ** 2 + (q[i * 3 + 2] - s.z) ** 2
        if (d < s.best) {
          s.best = d
          s.part = panels[i]
        }
      }
    }
  }
  for (let i = 0; i < part.length; i++) if (stray(i)) part[i] = spots.get(label[i])!.part
}

/** Swing or drop a whole panel about a point of the bent body. */
type Pose = { gone: boolean; matrix?: Float32Array; hollow?: [number, number, number, number] }
const euler = new T.Euler(),
  turn = new T.Matrix4()
/** `bent` holds the hinge. */
function swing(x: number, y: number, z: number): Pose {
  const e = turn.makeRotationFromEuler(euler.set(x, y, z)).elements
  const [px, py, pz] = [bent.x, bent.y, bent.z]
  // Turn about the intact hinge, then carry the hinge to its bent place.
  const m = new Float32Array(12)
  m.set([e[0], e[4], e[8], 0, e[1], e[5], e[9], 0, e[2], e[6], e[10], 0])
  m[3] = px - (m[0] * px + m[1] * py + m[2] * pz)
  m[7] = py - (m[4] * px + m[5] * py + m[6] * pz)
  m[11] = pz - (m[8] * px + m[9] * py + m[10] * pz)
  return { gone: false, matrix: m }
}

type Panel = { mesh: T.Mesh; rest: T.BufferGeometry }
type Blows = Parameters<typeof bend>[0]
/** New attributes of one panel, filled out of sight and swapped in whole. */
type Draft = { position: Float32Array; normal?: Float32Array; strike?: Float32Array }
/** Milliseconds all cars together may spend on new dents in one frame. The game
 * sets it. Tools and tests bend everything at once. */
export const pace = { budget: Infinity }
/** A frame's worth of work, told apart by the pause between frames. */
let since = -Infinity,
  spent = 0
/** Vertices or corners between two looks at the clock. */
const slice = 3000

/** Traffic starts on shared buffers. Only a vehicle that has been hit needs to
 * allocate a private copy. Repair always returns to the original reference. */
export class DamageRig {
  private panels: Panel[] = []
  private mark = new Float64Array(markSize)
  private poses: (Pose | undefined)[] = []
  private drafts = new Map<T.Mesh, Draft>()
  private job?: Generator<void, void>
  private shown = false
  /** Set when the body has real hinges. Otherwise they are read off the panels. */
  hinges?: Hinges
  /** Whether torn parts are handed to the effects. */
  sheds = true
  readonly frame: Frame
  constructor(
    readonly kind: Kind,
    readonly size?: BodySize
  ) {
    this.frame = frameOf(kind, size)
  }
  register(mesh: T.Mesh) {
    this.panels.push({ mesh, rest: mesh.geometry })
  }
  /** Call every frame. A car that arrives damaged is bent at once. A new blow
   * is worked out over the next few frames and appears in one piece. */
  update(d: VehicleDamage) {
    if (!(d.front > 0 || d.rear > 0 || d.left > 0 || d.right > 0 || d.hits?.length)) {
      if (changed(this.mark, d) || this.job) this.restore()
      this.shown = true
      return
    }
    if (!this.job) {
      if (!changed(this.mark, d)) return
      const blows = blowsFor(d, this.frame)
      if (!blows.length) return this.restore()
      this.job = this.work(blows, conditionFor(d, this.frame)!)
    }
    const start = performance.now()
    if (start - since > 6) {
      since = start
      spent = 0
    }
    const left = this.shown ? pace.budget - spent : Infinity
    this.shown = true
    let now = start
    // A few steps in any case, so that a slow phone does not wait for its dent.
    for (let i = 0; i < 4 || now - start < left; i++) {
      if (this.job.next().done) {
        this.job = undefined
        break
      }
      now = performance.now()
    }
    spent += now - start
  }

  private restore() {
    this.job = undefined
    this.drafts.clear()
    for (const { mesh, rest } of this.panels) {
      if (mesh.geometry !== rest) release(mesh.geometry, rest)
      mesh.geometry = rest
    }
    this.poses = []
  }

  private *work(blows: Blows, condition: Condition) {
    const skins: Skin[] = []
    for (const { rest } of this.panels) {
      skins.push(skinOf(rest))
      yield
    }
    for (const skin of skins)
      if (!mounted.has(skin)) {
        mounted.add(skin)
        mount(skin, skins)
        yield
      }
    for (const skin of skins) {
      if (!skin.normal || skin.facing) continue
      const facing = new Float32Array(skin.position.length)
      for (let i = 0; i < skin.index.length; i += slice * 3) {
        facings(skin.position, skin.index, facing, undefined, i, i + slice * 3)
        yield
      }
      skin.facing = facing
    }
    const before = this.poses
    const poses = this.pose(condition, skins, blows)
    const drafts: Draft[] = []
    for (let i = 0; i < this.panels.length; i++)
      drafts.push(yield* this.press(this.panels[i], skins[i], condition, blows, poses))
    this.poses = poses
    if (this.sheds)
      for (const p of [parts.bumperFront, parts.bumperRear, parts.mirrorLeft, parts.mirrorRight, parts.grille])
        if (poses[p]?.gone && !before[p]?.gone) this.drop(p, skins, blows)
    for (let i = 0; i < this.panels.length; i++) this.reveal(this.panels[i], drafts[i])
  }
  /** The arrays on screen until now become the next draft. */
  private reveal({ mesh, rest }: Panel, draft: Draft) {
    if (mesh.geometry === rest) {
      mesh.geometry = copy(rest, draft)
      return
    }
    const { position, normal, strike } = mesh.geometry.attributes as Record<string, T.BufferAttribute>
    const trade = (a: T.BufferAttribute, data: Float32Array) => {
      const old = a.array as Float32Array
      a.array = data
      a.needsUpdate = true
      return old
    }
    this.drafts.set(mesh, {
      position: trade(position, draft.position),
      normal: draft.normal && trade(normal, draft.normal),
      strike: draft.strike && trade(strike, draft.strike),
    })
  }

  private pose(c: Condition, skins: Skin[], blows: Blows) {
    const poses: (Pose | undefined)[] = []
    if (!skins.some((s) => s.parted)) return poses
    const { frame, hinges } = this
    const box = (p: number) => {
      const found = skins.flatMap((s) => s.box[p] ?? [])
      return found.length
        ? found.reduce((a, b) => ({
            x0: Math.min(a.x0, b.x0),
            x1: Math.max(a.x1, b.x1),
            y0: Math.min(a.y0, b.y0),
            y1: Math.max(a.y1, b.y1),
            z0: Math.min(a.z0, b.z0),
            z1: Math.max(a.z1, b.z1),
          }))
        : undefined
    }
    const about = (at: [number, number, number], x: number, y: number, z: number) => {
      bend(blows, frame, ...at)
      return swing(x, y, z)
    }
    const bonnet = c.bonnet && box(parts.bonnet)
    if (bonnet) {
      const at = hinges?.bonnet ?? [0, bonnet.y1 - 0.02, bonnet.z1]
      poses[parts.bonnet] = about(at, c.bonnet, 0, c.bonnet > 0.5 ? 0.05 : 0.012)
    }
    const boot = c.boot && box(parts.boot)
    if (boot) poses[parts.boot] = about(hinges?.boot ?? [0, boot.y1 - 0.02, boot.z0], -c.boot, 0, -0.012)
    for (const [i, p] of [parts.bumperFront, parts.bumperRear].entries()) {
      const b = box(p),
        { loose, side, gone } = c.bumpers[i]
      if (!b) continue
      if (gone) poses[p] = { gone }
      else if (loose > 0) {
        const span = b.x1 - b.x0,
          y = (b.y0 + b.y1) / 2
        // Low lamps and deep aprons come along, and their corner is what lands.
        const drop = Math.asin(Math.min(0.5, Math.max(0.02, b.y0 - 0.05) / (span * 0.9))) * loose
        const at: [number, number, number] = [
          side < 0 ? b.x1 - span * 0.1 : b.x0 + span * 0.1,
          y,
          (b.z0 + b.z1) / 2,
        ]
        poses[p] = about(at, 0, side * (i ? -0.13 : 0.13) * loose, -side * drop)
      }
    }
    const pairs = [
      [parts.doorLeft, -1, hinges?.doorLeft],
      [parts.doorRight, 1, hinges?.doorRight],
      [parts.doorRearLeft, -1, undefined],
      [parts.doorRearRight, 1, undefined],
    ] as const
    for (const [i, [p, side, hinge]] of pairs.entries()) {
      const b = c.doors[i] && box(p)
      if (b) poses[p] = about(hinge ?? [side < 0 ? b.x0 : b.x1, b.y0, b.z0], 0, side * c.doors[i], 0)
    }
    // Mirrors and window glass ride on the front doors.
    poses[parts.mirrorLeft] = c.mirrors[0] ? poses[parts.doorLeft] : { gone: true }
    poses[parts.mirrorRight] = c.mirrors[1] ? poses[parts.doorRight] : { gone: true }
    poses[parts.glassLeft] = poses[parts.doorLeft]
    poses[parts.glassRight] = poses[parts.doorRight]
    if (!c.grille) poses[parts.grille] = { gone: true }
    for (const [i, p] of [parts.headlampLeft, parts.headlampRight, parts.tailLeft, parts.tailRight].entries()) {
      const b = c.lamps[i] < 0.5 && box(p)
      if (b)
        poses[p] = {
          gone: false,
          hollow: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2, i < 2 ? 1 : -1],
        }
    }
    return poses
  }

  private *press(
    { mesh, rest }: Panel,
    skin: Skin,
    c: Condition,
    blows: Blows,
    poses: (Pose | undefined)[]
  ): Generator<void, Draft> {
    const { position: from, part, pane, fixed, index, normal: smooth, facing } = skin,
      count = part.length
    const spare = this.drafts.get(mesh)
    // Dent and scraped paint. The intact body only stores the first.
    const mark = rest.hasAttribute('strike') ? (spare?.strike ?? new Float32Array(count * 2)) : undefined
    const to = spare?.position ?? new Float32Array(count * 3)
    const touched = new Uint8Array(count)
    const doors = [parts.doorLeft, parts.doorRight].map((p) => skin.box[p])
    for (let i = 0; i < count; i++) {
      if (i % slice === slice - 1) yield
      const k = i * 3,
        x = from[k],
        y = from[k + 1],
        z = from[k + 2]
      if (fixed?.[i]) {
        to[k] = x
        to[k + 1] = y
        to[k + 2] = z
        continue
      }
      let hit = bend(blows, this.frame, x, y, z)
      if (!hit) {
        bent.x = x
        bent.y = y
        bent.z = z
        bent.dent = bent.rub = 0
      }
      let { dent, rub } = bent
      const p = part[i],
        pose = p < total ? poses[p] : undefined
      if (pose) {
        const door = p === parts.glassLeft ? doors[0] : p === parts.glassRight ? doors[1] : undefined
        if (pose.gone) {
          // Folded into a point inside the car, a part costs nothing to draw.
          bent.x = 0
          bent.y = 0.45
          bent.z = z < 0 ? this.frame.dash : this.frame.shelf
          hit = true
        } else if (pose.hollow) {
          const [hx, hy, hz, inward] = pose.hollow
          bent.x += (hx - x) * 0.3
          bent.y += (hy - y) * 0.3
          bent.z += (hz - z) * 0.55 + inward * 0.06
          dent = 1
          hit = true
        } else if (pose.matrix && !(door && z > door.z1 + 0.03)) {
          const m = pose.matrix
          const { x: a, y: b, z: e } = bent
          bent.x = m[0] * a + m[1] * b + m[2] * e + m[3]
          // A hanging end folds under on the road.
          bent.y = Math.max(Math.min(y, 0.015), m[4] * a + m[5] * b + m[6] * e + m[7])
          bent.z = m[8] * a + m[9] * b + m[10] * e + m[11]
          hit = true
        }
      }
      if (pane) {
        const state = [c.windscreen, c.rearWindow, c.windows[0], c.windows[1]][pane[i] - 1]
        rub = 0
        dent = state === 3 ? 1 : state === 2 ? 0.7 : state === 1 ? Math.max(0.36, dent * 0.5) : dent * 0.16
        if (state) hit = true
      }
      if (hit) touched[i] = 1
      to[k] = bent.x
      to[k + 1] = bent.y
      to[k + 2] = bent.z
      if (mark) {
        mark[i * 2] = dent
        mark[i * 2 + 1] = rub
      }
    }
    if (!smooth || !facing) return { position: to, strike: mark }
    const n = spare?.normal ?? new Float32Array(count * 3)
    const now = new Float32Array(count * 3)
    for (let i = 0; i < index.length; i += slice * 3) {
      facings(to, index, now, touched, i, i + slice * 3)
      yield
    }
    for (let i = 0; i < count; i++) {
      if (i % slice === slice - 1) yield
      const k = i * 3
      let x = smooth[k],
        y = smooth[k + 1],
        z = smooth[k + 2]
      if (touched[i]) {
        const a = short(facing[k], facing[k + 1], facing[k + 2]),
          b = short(now[k], now[k + 1], now[k + 2])
        x += now[k] * b - facing[k] * a
        y += now[k + 1] * b - facing[k + 1] * a
        z += now[k + 2] * b - facing[k + 2] * a
        const s = short(x, y, z)
        x *= s
        y *= s
        z *= s
      }
      n[k] = x
      n[k + 1] = y
      n[k + 2] = z
    }
    return { position: to, normal: n, strike: mark }
  }

  /** Cut the part out, bent as it was when it came off, and leave it for the
   * effects. */
  private drop(p: number, skins: Skin[], blows: Blows) {
    for (const [i, { mesh, rest }] of this.panels.entries()) {
      const { part, index, box, position } = skins[i],
        b = box[p]
      if (!b || !shown(mesh)) continue
      const map = new Map<number, number>(),
        faces: number[] = []
      for (let j = 0; j < index.length; j++) {
        const v = index[j]
        if (part[v] !== p) continue
        if (!map.has(v)) map.set(v, map.size)
        faces.push(map.get(v)!)
      }
      const shape = new Float32Array(map.size * 3)
      for (const [from, to] of map) {
        const k = from * 3
        const moved = bend(blows, this.frame, position[k], position[k + 1], position[k + 2])
        shape[to * 3] = moved ? bent.x : position[k]
        shape[to * 3 + 1] = moved ? bent.y : position[k + 1]
        shape[to * 3 + 2] = moved ? bent.z : position[k + 2]
      }
      const middle = new T.Box3().setFromArray(shape).getCenter(new T.Vector3())
      const geometry = new T.BufferGeometry()
      for (const [name, a] of Object.entries(rest.attributes)) {
        const data = new Float32Array(map.size * a.itemSize)
        for (const [from, to] of map)
          for (let e = 0; e < a.itemSize; e++)
            data[to * a.itemSize + e] =
              name === 'position' ? shape[to * 3 + e] - middle.getComponent(e) : a.getComponent(from, e)
        geometry.setAttribute(name, new T.BufferAttribute(data, a.itemSize))
      }
      geometry.setIndex(faces)
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      mesh.updateWorldMatrix(true, false)
      const matrix = mesh.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(middle))
      shed.push({ geometry, material: mesh.material as T.Material, matrix, part: p })
      // Nobody may be watching. Never let a pile build up.
      if (shed.length > 12) shed.shift()!.geometry.dispose()
    }
  }
}
const mounted = new WeakSet<Skin>()
/** Whether this level of detail is the one on screen. */
function shown(o: T.Object3D | null): boolean {
  return !o || (o.visible && shown(o.parent))
}

/** Colours, finishes and faces stay shared with the intact car. */
function copy(rest: T.BufferGeometry, draft: Draft) {
  const g = new T.BufferGeometry()
  for (const [name, a] of Object.entries(rest.attributes)) g.setAttribute(name, a)
  g.setAttribute('position', new T.BufferAttribute(draft.position, 3))
  if (draft.normal) g.setAttribute('normal', new T.BufferAttribute(draft.normal, 3))
  if (draft.strike) g.setAttribute('strike', new T.BufferAttribute(draft.strike, 2))
  g.setIndex(rest.index)
  for (const group of rest.groups) g.addGroup(group.start, group.count, group.materialIndex)
  // The original sphere plus the widest swing of a lid bounds every state, so
  // impacts do not need a second scan through the mesh.
  if (!rest.boundingSphere) rest.computeBoundingSphere()
  g.boundingSphere = rest.boundingSphere!.clone()
  g.boundingSphere.radius += 0.95
  return g
}
/** Disposing a geometry frees every buffer it still names, shared or not. */
function release(g: T.BufferGeometry, rest: T.BufferGeometry) {
  for (const [name, a] of Object.entries(g.attributes)) if (rest.attributes[name] === a) g.deleteAttribute(name)
  g.setIndex(null)
  g.dispose()
}

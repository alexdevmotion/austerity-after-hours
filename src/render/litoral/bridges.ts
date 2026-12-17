import * as T from 'three'
import { Batch, surface, type Vec } from '../../city/batch.ts'
import { slab } from '../../city/litoral/shape.ts'
import { atlasInk } from '../ink.ts'
import type { Block } from '../life/craft.ts'

const porcelain = 0xf5ebca,
  iron = 0x304550,
  zinc = 0xacc5ca
const span = 201
const centre = 548.5
const half = 10.34

/** A rectangular steel member. Opposed faces matter here because the
 * portal frames are visible from the river and from underneath. */
function beam(g: Batch, a: Vec, b: Vec, w: number, d: number, tint: number) {
  const ax = new T.Vector3(...a),
    bx = new T.Vector3(...b)
  const axis = new T.Vector3().subVectors(bx, ax).normalize()
  const u = new T.Vector3(Math.abs(axis.x) < 0.8 ? 1 : 0, 0, Math.abs(axis.x) < 0.8 ? 0 : 1)
  const v = new T.Vector3().crossVectors(axis, u).normalize()
  u.crossVectors(v, axis).normalize()
  const edge = (x: T.Vector3, i: number): Vec =>
    x
      .clone()
      .addScaledVector(u, i === 0 || i === 3 ? -w * 0.5 : w * 0.5)
      .addScaledVector(v, i < 2 ? -d * 0.5 : d * 0.5)
      .toArray()
  for (let n = 0; n < 4; n++) {
    const next = (n + 1) % 4
    g.quad(edge(ax, n), edge(ax, next), edge(bx, next), edge(bx, n), tint, undefined, [0.79, 0.94, 0.9, 0.82][n])
  }
}

/** Fold the long north drive under the two through trusses. The upper
 * chord rises over the central river piers. Each joint joins at the same
 * abscissa as the shadows of the diagonals on the deck. */
function portal(g: Batch, b: Batch) {
  const lead = 0x78979a,
    oxide = 0x4a727a
  const n = 20
  const along = (i: number) => (i - 10) * 8.4
  const height = (i: number) => 7.51 + 10.91 * Math.sin((Math.PI * i) / n) ** 1.77
  for (const s of [-1, 1]) {
    const x = s * 10.79
    for (let i = 0; i <= n; i++) {
      const z = along(i),
        y = height(i)
      g.box(x, y / 2 - 0.012, z, 0.48, y + 0.17, 0.52, oxide)
      g.box(x, 1.18, z, 0.73, 2.38, 0.99, lead)
      g.box(x, y, z, 0.89, 0.967, 1.1, zinc, true)
      b.box(x - 0.28 * s, y - 0.49, z, 0.12, 1.794, 0.803, lead, true)
      for (const j of [-1, 1]) {
        b.box(x, y * 0.5, z + j * 0.282, 0.561, y, 0.1, iron, true)
        for (let k = 0; k < 4; k++) b.box(x - 0.371 * s, 0.347 + 0.58 * k, z + 0.206 * j, 0.06, 0.084, 0.093, iron)
      }
      if (i === n) continue
      const next = along(i + 1),
        top = height(i + 1),
        end = i >= n * 0.5
      beam(g, [x, y, z], [x, top, next], 0.63, 0.69, lead)
      beam(g, [x, end ? 0.54 : y, z], [x, end ? top : 0.54, next], 0.377, 0.401, oxide)
      const mid = (y + top) * 0.5
      beam(b, [x, y + 0.38, z], [x, top + 0.38, next], 0.754, 0.089, zinc)
      if (i % 2 === 0) beam(g, [x, y - 0.45, z], [x * 0.741, y - 0.104, z], 0.361, 0.304, iron)
      for (let j = 1; j <= 6; j++) {
        const k = j / 7
        const h = mid + (top - y) * (k - 0.5)
        b.box(x, h + 0.033, z + 8.4 * k, 0.69, 0.74, 0.071, oxide)
      }
    }
  }
  for (let i = 0; i <= n; i++) {
    const z = along(i),
      y = height(i)
    const w = 21.63
    g.box(0, y, z, w, 0.501, 0.408, lead, true)
    g.overhang(0, y, z, w, 0.501, 0.408)
    b.box(0, y - 0.274, z, w, 0.081, 0.529, zinc, true)
    if (i < n) {
      const zn = along(i + 1),
        yn = height(i + 1)
      for (const s of [-1, 1]) {
        beam(g, [10.7 * s, y + 0.04, z], [-10.7 * s, yn + 0.04, zn], 0.141, 0.186, oxide)
        if (i % 2 === 0) {
          g.box(9.3 * s, y - 0.22, z, 0.83, 0.622, 0.52, iron, true)
          g.surface = surface.light
          g.box(9.3 * s, y - 0.558, z, 0.667, 0.125, 0.441, 0xffd791, true)
          g.surface = surface.metal
        }
      }
    }
  }
}

function lamppost(g: Batch, b: Batch, x: number, z: number) {
  const s = Math.sign(x)
  const a: Vec = [x, 7.44, z],
    tip: Vec = [x - 3.85 * s, 8.52, z]
  g.box(x, 4.076, z, 0.148, 7.35, 0.161, zinc)
  g.box(x, 1.31, z, 0.277, 2.46, 0.286, iron)
  beam(g, a, tip, 0.123, 0.123, zinc)
  beam(b, [x, 6.42, z], [x - 3.49 * s, 8.42, z], 0.063, 0.061, iron)
  g.box(tip[0] - 0.29 * s, tip[1], z, 1.318, 0.223, 0.48, iron, true)
  g.surface = surface.light
  g.box(tip[0] - 0.29 * s, tip[1] - 0.168, z, 1.156, 0.128, 0.455, 0xffda97, true)
  g.surface = surface.metal
}

// One road sign texture per approach. The near gantry is read towards
// the resort, the second is seen by a player driving back into the city.
function directions(north: boolean, beach: boolean) {
  const card = document.createElement('canvas')
  card.width = 1024
  card.height = 256
  const ink = atlasInk(card)
  ink.fillStyle = '#153e70'
  ink.fillRect(0, 0, 1024, 256)
  ink.strokeStyle = ink.fillStyle = '#fff9de'
  ink.lineWidth = 7
  ink.beginPath()
  ink.roundRect(10, 10, 1004, 236, 16)
  ink.stroke()
  const y = 125
  const arrow = (x: number) => {
    ink.beginPath()
    ink.moveTo(x, y - 68)
    ink.lineTo(x - 41, y + 1)
    ink.lineTo(x - 13, y - 12)
    ink.lineTo(x - 13, y + 70)
    ink.lineTo(x + 13, y + 70)
    ink.lineTo(x + 13, y - 12)
    ink.lineTo(x + 41, y + 1)
    ink.closePath()
    ink.fill()
  }
  arrow(99)
  arrow(925)
  ink.textAlign = 'center'
  ink.font = '800 95px "Barlow", sans-serif'
  ink.fillText(beach ? 'COSTINEȘTI' : 'BUCUREȘTI', 512, 123, 705)
  ink.font = '700 54px "Barlow", sans-serif'
  ink.fillText(beach ? 'STAȚIUNEA TINERETULUI' : north ? 'UNIVERSITATE' : 'SATUL NOU', 512, 201, 712)
  const map = new T.CanvasTexture(card)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function gantry(g: Batch, root: T.Group, north: boolean, beach: boolean) {
  const z = beach ? -95.81 : 95.81
  const face = beach ? -1 : 1
  for (const side of [-1, 1]) {
    g.box(10.52 * side, 3.535, z, 0.258, 7.07, 0.411, iron)
    beam(g, [10.52 * side, 4.26, z], [7.89 * side, 6.7, z], 0.143, 0.153, zinc)
  }
  g.box(0, 6.873, z, 21.273, 0.218, 0.44, zinc, true)
  g.box(0, 6.482, z, 21.273, 0.218, 0.44, iron, true)
  g.box(0, 6.718, z + 0.26 * face, 8.39, 2.12, 0.201, 0x758790, true)
  for (let i = -4; i <= 4; i++) g.box(i * 0.98, 6.713, z + 0.095 * face, 0.138, 2.063, 0.157, zinc)
  g.overhang(0, 6.7, z, 21.273, 0.645, 0.53)
  g.overhang(0, 6.718, z + 0.26 * face, 8.39, 2.12, 0.201)
  const sign = new T.Mesh(new T.PlaneGeometry(8.35, 2.094), directions(north, beach))
  sign.name = beach ? 'Stațiunea tineretului' : 'București'
  sign.position.set(...g.point(0, 6.718, z + 0.37 * face))
  sign.rotation.y = (north ? 0 : Math.PI * 0.5) + (beach ? Math.PI : 0)
  root.add(sign)
}

export function approach(scene: T.Scene, city: Block, north: boolean) {
  const root = new T.Group()
  root.name = north ? 'Podul cu grinzi · Litoral' : 'Podul de la balta de sud'
  scene.add(root)
  const deck = new Batch(undefined, city.solids, city.overhangs),
    trim = new Batch()
  const x = north ? 984 : centre,
    z = north ? centre : 984
  for (const g of [deck, trim]) g.frame(x, z, north ? 0 : Math.PI / 2)
  deck.surface = surface.metal
  trim.surface = surface.metal
  const paint = north ? 0x266674 : 0xb34b2b
  for (const side of [-1, 1]) {
    const e = half * side
    deck.box(e, 0.202, 0, 0.4, 0.415, span, 0xcac2a8)
    deck.box(e, 0.47, 0, 0.204, 0.188, span, paint, true)
    deck.box(e, 1.025, 0, 0.133, 0.119, span, paint, true)
    deck.solid(e, 0, 0.448, span, 1.09)
    deck.box(e + side * 0.71, 0.095, 0, 1.04, 0.201, span, 0x88857c)
    deck.box(e + 0.436 * side, 0.351, 0, 0.354, 0.356, span, 0x746e64)
    const segments = 96
    for (let i = 0; i <= segments; i++) {
      const d = (i / segments - 0.5) * span
      trim.box(e, 0.711, d, 0.081, 0.64, 0.088, iron)
      if (i < segments) {
        trim.box(e - 0.21 * side, 0.197, d + 0.51, 0.028, 0.317, 1.016, i % 2 ? 0x212b2f : porcelain)
        if (i % 4 === 0) {
          trim.surface = surface.light
          trim.box(e - 0.132 * side, 0.778, d, 0.125, 0.207, 0.19, side === 1 ? 0xefaa39 : 0xffe6a1, true)
          trim.surface = surface.metal
        }
      }
    }
    // The existing elevated rail deck is at X 520..530, above lamp 3.
    if (!north) for (let i = -4; i <= 4; i++) if (i !== -1) lamppost(deck, trim, e + 0.17 * side, i * 21.6)
    for (let i = -3; i <= 3; i++) {
      const d = i * 28
      deck.box(e + side * 0.959, 0.067, d, 2.036, 0.433, 3.22, 0x888578, true)
      deck.box(e + side * 1.03, 0.291, d, 0.976, 0.39, 2.73, 0x988976)
    }
    // The parapets leave a full pedestrian margin even where the white
    // centre paint stops at the expansion joints.
    for (const d of [-97.3, -56, 0, 56, 97.3]) {
      slab(trim, 3.1 * side, 0.0284, d, 6.19, 0.087, iron)
      slab(trim, 3.1 * side, 0.0283, d + 0.12, 6.19, 0.051, zinc)
    }
  }
  if (north) portal(deck, trim)
  gantry(deck, root, north, true)
  gantry(deck, root, north, false)
  deck.emit(root, city.material, root.name + ' · tablier')
  const near = trim.emit(root, city.material, root.name + ' · parapete')
  return (p: T.Vector3) => {
    const d = Math.hypot(p.x - x, p.z - z)
    root.visible = d < 388
    near.visible = d < 216
  }
}

import { atlasInk } from '../../render/ink.ts'
import * as T from 'three'
import { vehicles } from '../../fleet.ts'
import { forestryPlate } from '../../plates.ts'
import { enamelPlate, outingTransfers } from './period-plates.ts'
import type { P } from '../forms.ts'
import { Coach, mix, tau, type Surface } from './fabrication.ts'

// Same height field as the trucks, but the glass is set behind the bonnet.
export const size = { ...vehicles[15], windshield: 0.18 }
export const axle = { x: 0.746, y: 0.375, front: -1.279, rear: -1.279 + size.wheelbase }
export const green = 0x2d5949,
  cream = 0xe6dbad,
  gold = 0xc09539
export const wide = 0.855,
  belt = 1.119,
  roof = 1.758,
  rear = 1.855
export const hinge = size.seatZ - 0.756,
  post = hinge + size.doorWidth
export const wind = { start: hinge - 0.011, end: -0.535, low: belt + 0.014, high: roof }
export const forestGlass = (y: number) => mix(wind.start, wind.end, (y - wind.low) / (wind.high - wind.low))
export const mounting = {
  size,
  wide,
  vintage: false,
  modern: false,
  pickup: true,
  doorStart: hinge + 0.031,
  color: green,
  belt: () => belt + 0.041,
  side: (s: number, z: number, y: number): P => [s * (wide - 0.036), y, z],
}
export const mounts = (s: number, back: boolean): P =>
  back ? [s * 0.737, 0.828, rear + 0.049] : [s * 0.634, 0.818, -2.045]

// The same painted shield, plate and numbered forestry-service transfers are
// pressed on the door, tailboard and dash. No downloaded art or font atlas.
const tiles = {
  door: [0, 0, 594, 254],
  plaque: [598, 0, 426, 108],
  script: [598, 112, 426, 138],
  notice: [0, 260, 1024, 133],
  crest: [0, 400, 298, 320],
  transfer: [304, 400, 480, 118],
  serial: [304, 524, 480, 118],
  corner: [790, 400, 234, 242],
  permit: [304, 649, 720, 360],
  seal: [0, 724, 296, 296],
} as const
type Inscription = keyof typeof tiles
let stencil: T.MeshLambertMaterial | undefined
export function forestryPaint() {
  if (stencil) return stencil
  stencil = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.47, emissive: 0x100d0b })
  if (typeof document === 'undefined') return stencil
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = atlasInk(canvas)
  const paper = '#efdfae',
    pitch = '#121718',
    pine = '#244439',
    ocher = '#e5b14c',
    red = '#9d3e2b'
  function box(x: number, y: number, w: number, h: number, fill: string) {
    g.fillStyle = fill
    g.fillRect(x, y, w, h)
  }
  function text(
    label: string,
    x: number,
    y: number,
    width: number,
    px: number,
    ink: string,
    font = 'Arial, sans-serif'
  ) {
    g.font = '900 ' + px + 'px ' + font
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = ink
    g.fillText(label, x, y, width)
  }
  function line(color: string, width: number, points: number[], fill?: string) {
    g.beginPath()
    g.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
    if (fill) {
      g.fillStyle = fill
      g.fill()
    }
    if (width) {
      g.strokeStyle = color
      g.lineWidth = width
      g.stroke()
    }
  }
  function disc(x: number, y: number, r: number, fill: string) {
    g.fillStyle = fill
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    g.fill()
  }
  function tree(x: number, y: number, r: number, ink: string) {
    g.save()
    g.translate(x, y)
    g.scale(r, r)
    box(-4, -7, 8, 23, ink)
    for (const [w, h] of [
      [32, 1],
      [25, -15],
      [19, -30],
    ]) {
      line(ink, 0, [-w, h, 0, h - 32, w, h], ink)
    }
    g.restore()
  }
  // Forest district winged tree.
  g.lineJoin = 'round'
  disc(96, 111, 85, paper)
  disc(96, 111, 76, pine)
  disc(96, 111, 71, paper)
  disc(96, 111, 67, pine)
  tree(66, 145, 0.88, paper)
  tree(126, 145, 0.88, paper)
  tree(96, 139, 1.42, ocher)
  text('OCOLUL', 379, 71, 354, 87, paper)
  text('S I L V I C', 379, 149, 354, 76, paper)
  box(29, 203, 530, 7, ocher)
  text('S E R V I C I U L    P R O T O C O L', 293, 230, 525, 34, paper)
  box(600, 2, 422, 104, pitch)
  box(605, 7, 412, 94, '#eae8df')
  box(606, 8, 51, 92, '#183b77')
  for (let j = 0; j < 12; j++)
    disc(631 + Math.sin((j * tau) / 12) * 16, 36 + Math.cos((j * tau) / 12) * 16, 2.4, ocher)
  text('RO', 632, 80, 40, 26, '#fff')
  text(forestryPlate.replaceAll(' ', '  '), 836, 57, 334, 77, pitch)
  text('IF  •  0244', 810, 169, 397, 82, paper)
  text('P A R C   A U T O', 810, 224, 391, 31, ocher)
  box(3, 263, 1018, 127, pine)
  for (const y of [267, 381]) box(11, y, 1002, 5, ocher)
  text('PĂDUREA E A TUTUROR.  LEMNUL E REZERVAT.', 512, 332, 975, 65, paper)
  // Tall inset ARO emblem. All strokes remain visible on the narrow radiator.
  line('#e1d9bf', 10, [19, 418, 276, 418, 276, 605, 149, 705, 19, 605, 19, 418], pitch)
  line('#eaeadc', 12, [46, 457, 95, 457, 95, 633, 46, 591, 46, 506, 94, 506])
  line('#eaeadc', 12, [125, 654, 125, 457, 173, 457, 173, 496])
  line('#eaeadc', 12, [200, 457, 249, 457, 249, 590, 200, 632, 200, 451])
  box(310, 404, 468, 110, pitch)
  text('A R O   2 4 4', 545, 465, 430, 86, paper)
  text('4 × 4   D I E S E L', 545, 587, 439, 77, paper)
  disc(907, 521, 111, paper)
  disc(907, 521, 102, red)
  disc(907, 521, 82, paper)
  text('80', 907, 530, 143, 108, pitch)
  box(308, 653, 712, 352, '#dcc393')
  text('FOAIE  DE  PARCURS', 654, 714, 627, 64, pitch, 'serif')
  box(329, 756, 673, 5, red)
  text('SCOPUL DEPLASĂRII', 543, 800, 412, 36, pitch)
  text('INTERES  PERSONAL', 543, 858, 421, 49, pitch)
  text('ÎN  INTERES  DE  SERVICIU', 543, 933, 421, 37, red)
  g.save()
  g.translate(884, 875)
  g.rotate(-0.27)
  for (const r of [99, 88]) {
    g.beginPath()
    g.arc(0, 0, r, 0, tau)
    g.lineWidth = 4
    g.strokeStyle = red
    g.stroke()
  }
  text('APROBAT', 0, -2, 163, 39, red)
  text('DIRECTOR', 0, 35, 135, 22, red)
  g.restore()
  disc(148, 872, 142, paper)
  disc(148, 872, 134, pine)
  disc(148, 872, 125, ocher)
  disc(148, 872, 121, pine)
  tree(95, 899, 1.4, paper)
  tree(198, 899, 1.4, paper)
  tree(149, 899, 1.93, ocher)
  text('ILFOV', 148, 954, 134, 41, paper)
  let seed = 35931
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let k = 0; k < 7300; k++) {
    const x = rand() * 1024,
      y = rand() * 1024
    if (k % 3 === 0) g.clearRect(x, y, 1 + rand() ** 3 * 6, 0.5 + rand() * 2.2)
    else box(x, y, 0.5 + rand() ** 2 * 5, 1 + rand(), k % 2 ? 'rgba(234,216,189,.11)' : 'rgba(34,22,17,.29)')
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  stencil.map = map
  outingTransfers(stencil, g, [enamelPlate(15, [600, 2, 422, 104])])
  return stencil
}

/** Where an inscription sits on the forestry sheet. */
export function forestLabelAt(label: string, u: number, v: number): [number, number] {
  const tile = tiles[label as Inscription]
  if (!tile) throw Error('Missing forestry decal ' + label)
  const [x, y, w, h] = tile
  return [(x + 1.5 + u * (w - 3)) / 1024, 1 - (y + 1.5 + (1 - v) * (h - 3)) / 1024]
}

export class Labels {
  private xyz: number[] = []
  private uv: number[] = []
  private idx: number[] = []
  flat(name: Inscription, [x, y, z]: P, w: number, h: number, yaw = 0) {
    this.wrap(name, (u, v) => [
      x + w * (u - 0.5) * Math.cos(yaw),
      y + h * (v - 0.5),
      z - w * (u - 0.5) * Math.sin(yaw),
    ])
  }
  wrap(name: Inscription, surface: Surface, nu = 5, nv = 3) {
    const [x, y, w, h] = tiles[name]
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          k = this.xyz.length / 3
        this.xyz.push(...surface(u, v))
        this.uv.push((x + 1.5 + u * (w - 3)) / 1024, 1 - (y + 1.5 + (1 - v) * (h - 3)) / 1024)
        if (i && j) this.idx.push(k - nu - 2, k - nu - 1, k, k, k - 1, k - nu - 2)
      }
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    return g
  }
}
export class Shell extends Coach {
  panes = new Coach(this.detailed)
  labels = new Labels()
  bake() {
    return { steel: this.finalize(), glazing: this.panes.finalize(), transfers: this.labels.geometry() }
  }
}

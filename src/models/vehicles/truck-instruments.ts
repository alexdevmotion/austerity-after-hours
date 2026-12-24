import * as T from 'three'
import { registration, truckPlates } from '../../plates.ts'
import { outingTransfers } from './period-plates.ts'
import { tau } from './fabrication.ts'
import type { P } from '../forms.ts'

// Radians on the printed dial, measured clockwise from 3 o'clock. The
// mechanical pointer uses the same scale in the opposite (Three) direction.
export const dialAngle = (fraction: number) => Math.PI * (0.765 + 1.47 * fraction)
type Tile = [x: number, y: number, width: number, height: number]
export const speedFace: Tile = [0, 0, 512, 512],
  tachFace: Tile = [512, 0, 512, 512]
export const airFace: Tile = [0, 512, 256, 256],
  waterFace: Tile = [256, 512, 256, 256]
export const maker: Tile = [512, 512, 512, 115],
  radio: Tile = [512, 632, 512, 136]
export const invoice: Tile = [0, 768, 512, 256],
  instructions: Tile = [512, 768, 512, 256]

function faces(tipper: boolean, name = tipper ? 'DAC    26.280' : 'ROMAN    8.135 F') {
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  if (typeof document === 'undefined') return material
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 1024
  const g = sheet.getContext('2d')!
  const warm = tipper ? '#ffcd79' : '#ddedbb'
  const dim = tipper ? '#bb8945' : '#8baa94'
  const red = '#ff6337'
  const black = tipper ? '#211e18' : '#1a231f'
  const ink = '#362c1d',
    paper = '#dac89f'
  const text = (message: string, x: number, y: number, pixels: number, color = warm, width = 480, bold = 700) => {
    g.font = bold + ' ' + pixels + 'px Arial, sans-serif'
    g.fillStyle = color
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillText(message, x, y, width)
  }
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  const arc = (color: string, r: number, from: number = 0, to: number = tau, width = 4) => {
    g.strokeStyle = color
    g.lineWidth = width
    g.beginPath()
    g.arc(0, 0, r, from, to)
    g.stroke()
  }
  function dial(
    [x, y, w]: Tile,
    divisions: number,
    labels: string[],
    unit: string,
    kind: 'speed' | 'tach' | 'air' | 'water'
  ) {
    const small = w < 512
    g.save()
    g.translate(x + w / 2, y + w / 2)
    g.scale(w / 512, w / 512)
    const back = g.createRadialGradient(-65, -95, 14, 0, 0, 262)
    back.addColorStop(0, tipper ? '#39342b' : '#303e39')
    back.addColorStop(0.8, black)
    back.addColorStop(1, '#0e1110')
    g.fillStyle = back
    g.fillRect(-256, -256, 512, 512)
    arc(dim, 240, 0, tau, 2)
    arc('#100e0b', 234, 0, tau, 5)
    arc(dim, 211, dialAngle(0), dialAngle(1), 2)
    const step = divisions / (labels.length - 1)
    if (kind === 'tach') arc('#7e9f74', 224, dialAngle(0.33), dialAngle(0.68), 14)
    if (kind === 'air') arc(red, 224, dialAngle(0), dialAngle(0.34), 16)
    else arc(red, 225, dialAngle(kind === 'water' ? 0.77 : 0.813), dialAngle(1), 14)
    for (let i = 0; i <= divisions; i++) {
      const a = dialAngle(i / divisions),
        major = i % step === 0
      g.save()
      g.rotate(a)
      rect(major ? warm : dim, major ? 172 : 194, major ? -4 : -2, major ? 42 : 19, major ? 8 : 4)
      g.restore()
      if (major)
        text(labels[i / step], Math.cos(a) * 139, Math.sin(a) * 139, small ? 51 : 41, warm, small ? 91 : 80)
    }
    text(unit, 0, 56, small ? 49 : 29, warm, small ? 157 : 137)
    if (kind === 'speed') {
      rect('#12100c', -96, 122, 192, 42)
      const serial = tipper ? '384176' : '526814'
      for (let j = 0; j < serial.length; j++) {
        rect(j === 5 ? dim : '#39372f', -92 + j * 31, 125, 29, 36)
        text(serial[j], -77 + j * 31, 145, 29, j === 5 ? '#161413' : '#e2d5b6')
      }
      text('km', 0, 187, 20, dim)
    } else if (kind === 'tach') {
      text('× 100', 0, 86, 24, dim)
      text(name.split(' ')[0], 0, 148, 34, warm)
    }
    arc('#0f100f', 27)
    g.restore()
  }
  dial(speedFace, 60, ['0', '20', '40', '60', '80', '100', '120'], 'km/h', 'speed')
  dial(tachFace, 40, ['0', '4', '8', '12', '16', '20'], 'rot/min', 'tach')
  dial(airFace, 25, ['0', '2', '4', '6', '8', '10'], 'bar', 'air')
  dial(waterFace, 20, ['40', '60', '80', '100', '120'], '°C', 'water')

  rect('#1f211f', ...maker)
  for (const y of [523, 612]) rect(tipper ? '#b99051' : '#b8ab82', 523, y, 490, 4)
  text(name, 767, 574, 63, '#e1d4ae', 456, 900)
  rect('#26281e', ...radio)
  for (let i = 0; i <= 60; i++)
    rect(i % 5 === 0 ? warm : dim, 534 + 7.7 * i, 683, i % 5 === 0 ? 4 : 2, i % 5 === 0 ? 36 : 20)
  for (let j = 0; j < 7; j++) text(String(65 + j * 2), 536 + 77 * j, 661, 28, warm)
  text('U K W    •    MHz', 687, 744, 23, dim)
  rect(red, 839, 638, 6, 118)
  text('S T E R E O', 931, 744, 21, warm, 125)
  function waybill(plate: string) {
    rect(paper, ...invoice)
    rect('#813222', 13, 780, 485, 6)
    text(tipper ? 'AVIZ DE ÎNSOȚIRE' : 'FOAIE DE PARCURS', 217, 823, 46, ink, 396, 900)
    text(tipper ? 'T.R.U.C.  •  BUCUREȘTI' : 'I.C.R.A.  •  BUCUREȘTI', 212, 865, 28, ink, 388)
    for (const y of [891, 936, 981]) rect('#807457', 14, y, 479, 2)
    text(plate + (tipper ? '    /    ȘANTIER  06' : '    /    COTROCENI'), 198, 917, 28, ink)
    text(tipper ? 'B U C U R E Ș T I   →   M I L I T A R I' : 'D E P O Z I T    →   P Â I N E', 202, 963, 22, ink)
    g.save()
    g.translate(428, 910)
    g.rotate(-0.27)
    arc('#80311f', 65, 0, tau, 5)
    arc('#80311f', 58, 0, tau, 2)
    text('VIZAT', 0, -2, 31, '#80311f', 103)
    text(tipper ? '08' : '11', 0, 26, 21, '#80311f', 89)
    g.restore()
  }
  waybill(truckPlates[tipper ? 0 : 1])
  rect('#2a2920', ...instructions)
  for (let row = 0; row < 4; row++) {
    const y = 779 + 62 * row
    rect('#958769', 521, y, 493, 2)
    text(['LUMINI', 'VENTILAȚIE', 'ȘTERGĂTOR', 'AVARIE'][row], 768, y + 32, 36, paper, 429)
  }
  let seed = 5117
  const rand = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296
  for (let i = 0; i < 27000; i++)
    rect(
      i % 2 ? 'rgba(234,216,189,.09)' : 'rgba(14,11,8,.17)',
      rand() * 1024,
      rand() * 1024,
      rand() ** 6 * 7 + 1,
      rand() * 2 + 1
    )
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  material.map = map
  outingTransfers(material, g, [
    [
      invoice,
      () => {
        g.scale(1, 0.5)
        g.translate(0, -invoice[1])
        waybill(registration(tipper ? 9 : 10, false, true))
      },
    ],
  ])
  return material
}

const paint = new Map<string, T.MeshBasicMaterial>()
export function instruments(tipper: boolean, name?: string) {
  const key = tipper + (name ?? '')
  if (!paint.has(key)) paint.set(key, faces(tipper, name))
  return paint.get(key)!
}

/** Every printed face and legend on the console shares a single draw. */
export class ConsolePrint {
  private positions: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  private vertex(x: number, y: number, z: number, [tx, ty, tw, th]: Tile, u: number, v: number) {
    this.positions.push(x, y, z)
    this.uv.push((tx + 3 + (tw - 6) * u) / 1024, 1 - (ty + 3 + (th - 6) * (1 - v)) / 1024)
  }
  dial(tile: Tile, [x, y, z]: P, r: number) {
    const c = this.positions.length / 3
    this.vertex(x, y, z, tile, 0.5, 0.5)
    for (let i = 0; i < 40; i++) {
      const a = (i * tau) / 40
      this.vertex(
        x + r * Math.cos(a),
        y + r * Math.sin(a),
        z,
        tile,
        0.5 + 0.5 * Math.cos(a),
        0.5 + 0.5 * Math.sin(a)
      )
      this.indices.push(c, c + i + 1, c + 1 + ((i + 1) % 40))
    }
  }
  label(tile: Tile, [x, y, z]: P, w: number, h: number, twist = 0) {
    const k = this.positions.length / 3
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const dx = w * (u - 0.5),
        dy = h * (v - 0.5)
      this.vertex(
        x + dx * Math.cos(twist) - dy * Math.sin(twist),
        y + dx * Math.sin(twist) + dy * Math.cos(twist),
        z,
        tile,
        u,
        v
      )
    }
    this.indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}

import { atlasInk } from '../../render/ink.ts'
import * as T from 'three'
import { truckPlates } from '../../plates.ts'
import { enamelPlate, outingTransfers } from './period-plates.ts'
import type { P } from '../forms.ts'
import type { Surface } from './fabrication.ts'

// Two columns of 512 x 128 cells. The stencils are cut once for both lorries.
// Rows 6 and 7 are weathering laid onto the hopper and its hinged tailboard.
const lettering = [
  ...truckPlates,
  'DAC',
  'R O M A N',
  '6 TURBO',
  'DIESEL',
  '26.280',
  '8.135 F',
  'ȘANTIER  •  06',
  'I.C.R.A.',
  'PÂINE',
  'PĂSTRAȚI  DISTANȚA',
  '60',
  '80',
  'rust',
  'scuffs',
] as const
type Transfer = (typeof lettering)[number]

let material: T.MeshLambertMaterial | undefined
export function truckStencil() {
  if (material) return material
  material = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.47, emissive: 0x100d09 })
  if (typeof document === 'undefined') return material
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = atlasInk(canvas)
  let seed = 12647
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  lettering.forEach((title, i) => {
    c.save()
    c.translate((i % 2) * 512, Math.floor(i / 2) * 128)
    c.beginPath()
    c.rect(6, 5, 500, 118)
    c.clip()
    function label(text: string, size: number, x: number, y: number, width: number, color: string) {
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.font = '900 ' + size + 'px Arial, sans-serif'
      c.fillStyle = color
      c.fillText(text, x, y, width)
    }
    const cream = '#ede4c9',
      carbon = '#1b1a16'
    if (i < 2) {
      c.fillStyle = carbon
      c.fillRect(6, 5, 500, 118)
      c.fillStyle = '#efece3'
      c.fillRect(11, 10, 490, 108)
      c.fillStyle = '#143684'
      c.fillRect(11, 10, 60, 108)
      for (let k = 0; k < 12; k++) {
        c.fillStyle = '#fed782'
        c.fillRect(39 + 17 * Math.cos((k * Math.PI) / 6), 40 + 17 * Math.sin((k * Math.PI) / 6), 4, 4)
      }
      label('RO', 30, 41, 95, 49, '#fff')
      label(title, 102, 286, 70, 394, carbon)
    } else if (i === 2) {
      // Angular, punched out letters in the style of the Brașov grille castings.
      c.translate(5, 0)
      c.fillStyle = cream
      c.beginPath()
      for (const shape of [
        [16, 12, 126, 12, 159, 40, 159, 88, 126, 116, 16, 116],
        [54, 41, 113, 41, 124, 51, 124, 77, 113, 87, 54, 87],
        [164, 116, 224, 12, 287, 12, 346, 116, 299, 116, 290, 98, 220, 98, 211, 116],
        [235, 73, 255, 37, 276, 73],
        [
          344, 42, 376, 12, 457, 12, 489, 36, 489, 53, 449, 53, 440, 41, 397, 41, 384, 52, 384, 78, 397, 87, 440,
          87, 449, 75, 489, 75, 489, 93, 460, 116, 376, 116, 344, 86,
        ],
      ]) {
        c.moveTo(shape[0], shape[1])
        for (let j = 2; j < shape.length; j += 2) c.lineTo(shape[j], shape[j + 1])
        c.closePath()
      }
      c.fill('evenodd')
    } else if (i === 8 || i === 9) {
      label(title, 79, 256, 51, 448, cream)
      label('B U C U R E Ș T I', 37, 256, 103, 416, cream)
      c.fillStyle = cream
      c.fillRect(24, 96, 65, 6)
      c.fillRect(423, 96, 65, 6)
    } else if (i === 10) {
      label(title, 120, 256, 66, 302, cream)
      for (const s of [1, -1]) {
        c.save()
        c.translate(256 + s * 196, 69)
        c.rotate(s * 0.25)
        c.fillStyle = cream
        c.fillRect(-2, -30, 4, 80)
        for (let j = 0; j < 4; j++)
          for (const p of [-1, 1]) {
            c.beginPath()
            c.ellipse(p * 10, j * 17 - 35, 7, 17, -p * 0.66, 0, Math.PI * 2)
            c.fill()
          }
        c.restore()
      }
    } else if (i === 12 || i === 13) {
      c.translate(256, 64)
      c.scale(4, 1)
      c.fillStyle = cream
      c.strokeStyle = '#a82e1c'
      c.lineWidth = 7
      c.beginPath()
      c.arc(0, 0, 55, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      label(title, 65, 0, 5, 86, carbon)
    } else if (i >= 14) {
      const oxide = ['#643720', '#7e4221', '#975726', '#5c422c', '#a97343']
      for (let j = 0; j < 65; j++) {
        const x = rand() * 500 + 6,
          y = 6 + rand() * 9,
          h = 4 + rand() ** 4 * 93
        c.fillStyle = oxide[j % 5]
        for (let k = 0; k < h; k += 0.85)
          c.fillRect(x + Math.sin(k * 0.16) * 1.3 + rand() * 3, y + k, rand() * 8 * (1 - k / h) + 1, 1)
      }
      for (let j = 0; j < 1150; j++) {
        c.fillStyle = oxide[j % 5]
        const y = rand() ** 4 * 109
        c.fillRect(rand() * 500 + 6, rand() < 0.4 ? 120 - y : y + 6, 1 + rand() ** 4 * 22, rand() * 4)
      }
    } else {
      label(title, i === 3 ? 136 : 113, 256, 71, 474, cream)
    }
    const cut = i >= 8 && i < 12 ? 1030 : 195
    for (let n = 0; n < cut; n++) {
      if (i >= 2 && rand() < 0.63) c.clearRect(rand() * 512, rand() * 128, rand() ** 3 * 9 + 0.7, rand() * 3 + 0.6)
      else {
        c.fillStyle = 'rgba(40,23,11,.4)'
        c.fillRect(rand() * 512, rand() * 128, rand() * 3, rand() * 4)
      }
    }
    c.restore()
  })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  material.map = map
  outingTransfers(material, c, [enamelPlate(9, [6, 5, 500, 118]), enamelPlate(10, [518, 5, 500, 118])])
  return material
}

/** Where a label sits on the lorries' sheet. */
export function truckLabelAt(label: string, u: number, v: number): [number, number] {
  const cell = lettering.indexOf(label as Transfer)
  if (cell < 0) throw Error('Missing lorry decal ' + label)
  return [((cell % 2) + 0.012 + u * 0.976) / 2, 1 - (Math.floor(cell / 2) + 0.04 + (1 - v) * 0.92) / 8]
}

// Keep transfer vertices in the undeformed truck frame so the damage field
// can crease plates, paint and adjacent panels together.
export class TruckMarks {
  private positions: number[] = []
  private uv: number[] = []
  private triangles: number[] = []
  flat(label: Transfer, [x, y, z]: P, w: number, h: number, yaw = 0) {
    this.print(label, (u, v) => [
      x + (u - 0.5) * w * Math.cos(yaw),
      y + (v - 0.5) * h,
      z - (u - 0.5) * w * Math.sin(yaw),
    ])
  }
  print(label: Transfer, surface: Surface, nu = 4, nv = 2) {
    const cell = lettering.indexOf(label)
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          k = this.positions.length / 3
        this.positions.push(...surface(u, v))
        this.uv.push(((cell % 2) + 0.012 + u * 0.976) / 2, 1 - (Math.floor(cell / 2) + 0.04 + (1 - v) * 0.92) / 8)
        if (i && j) this.triangles.push(k - nu - 2, k - nu - 1, k, k, k - 1, k - nu - 2)
      }
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.triangles)
    g.computeVertexNormals()
    return g
  }
}

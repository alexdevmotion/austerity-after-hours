import * as T from 'three'
import type { P } from '../forms.ts'
import type { Surface } from './fabrication.ts'

const numbers = [
  'B 130 BLD',
  'B 82 WEB',
  'B 42 DFC',
  'IL 51 ARP',
  'B 15 DNV',
  'IF 88 ARO',
  'B 01 INA',
  'B 107 PAC',
  'B 64 NBR',
  'B 376 ASA',
  'IF 58 BVA',
  'MAI 0719',
]
const decals = [
  'DACIA   1300',
  'MINISTERUL',
  '41   PIAȚA PRESEI',
  'FĂRĂ FRICĂ',
  'LIBER',
  'B U I L D E R S',
  'BUCUREȘTI',
  'DEZAFECTAT',
  'ORDINE',
  'TAXI',
  '07 / 19',
  '41   GHENCEA',
  'DACIA   1310',
  'BREAK',
  'OLTCIT',
  'CLUB 11 R',
  'N O V A',
  'GTi',
  'DAEWOO',
  'Cielo',
  'DACIA   1325',
  'LIBERTA',
  'D A C I A',
  '1304 D',
  'Tico  SX',
  'BUCUREȘTI  •  9677',
  'ATELIERE  •  SECTOR 6',
  'RO',
]
const columns = 4,
  rows = 10,
  width = 512,
  height = 128
const names = [...numbers, ...decals]

let material: T.MeshLambertMaterial | undefined
export function stencil() {
  if (material) return material
  if (typeof document === 'undefined') return new T.MeshLambertMaterial()
  const canvas = document.createElement('canvas')
  canvas.width = width * columns
  canvas.height = height * rows
  const g = canvas.getContext('2d')!
  let n = 616
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647
  names.forEach((text, i) => {
    const plate = i < numbers.length
    const index = i - numbers.length
    g.save()
    g.translate((i % columns) * width, Math.floor(i / columns) * height)
    g.beginPath()
    g.rect(0, 0, width, height)
    g.clip()
    const bg = [
      '#242827',
      '#e0dbc7',
      '#131716',
      '#762a21',
      '#ece1b5',
      '#523452',
      '#385852',
      '#271d17',
      '#231b18',
      '#e3b03c',
      '#222421',
      '#141717',
    ]
    const ink = [
      '#dedaba',
      '#181f25',
      '#ffb42c',
      '#f6e8cd',
      '#291e19',
      '#f2dfaf',
      '#e3dbbf',
      '#ffb53b',
      '#d0bfa1',
      '#15140c',
      '#e2dfc2',
      '#ffa831',
    ]
    g.fillStyle = plate
      ? '#edece1'
      : (bg[index] ?? (index === 25 ? '#dca927' : index === 26 ? '#3e5164' : index === 27 ? '#f0e9ce' : '#222426'))
    g.fillRect(0, 0, width, height)
    if (plate) {
      g.strokeStyle = '#161b1c'
      g.lineWidth = 7
      g.strokeRect(4, 4, width - 8, height - 8)
      g.fillStyle = '#153888'
      g.fillRect(6, 6, 56, height - 12)
      g.fillStyle = '#fff'
      g.textAlign = 'center'
      g.font = '800 28px sans-serif'
      g.fillText('RO', 34, 105)
      g.fillStyle = '#e2bc50'
      for (let j = 0; j < 12; j++) g.fillRect(32 + 16 * Math.cos(j * 0.524), 31 + 16 * Math.sin(j * 0.524), 4, 4)
      for (const x of [70, 490])
        for (const y of [15, 112]) {
          g.fillStyle = '#625d50'
          g.beginPath()
          g.arc(x, y, 5, 0, Math.PI * 2)
          g.fill()
        }
    }
    g.fillStyle = plate ? '#151916' : (ink[index] ?? ([25, 27].includes(index) ? '#14191d' : '#ebeadf'))
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = index === 2 || index === 11 ? '800 99px monospace' : '900 102px sans-serif'
    if (index >= 12 && index !== 25 && index !== 26)
      g.font = index === 19 ? 'italic 800 106px serif' : '800 95px sans-serif'
    g.fillText(text, plate ? 283 : 256, 70, plate ? 416 : 475)
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = rand() < 0.4 ? 'rgba(246,236,215,.3)' : 'rgba(24,18,8,.35)'
      g.fillRect(rand() * width, rand() * height, rand() * 3, rand() * 3)
    }
    for (let i = 0; i < 75; i++) {
      g.fillStyle = 'rgba(53,30,19,.36)'
      g.fillRect(rand() * width, i % 2 ? 0 : height, rand() * 7, rand() ** 3 * (i % 2 ? 1 : -1) * 30)
    }
    g.restore()
  })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  material = new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: 0x15100b })
  return material
}

/** A single enamel transfer sheet is shared across the fleet. */
export class Markings {
  private xyz: number[] = []
  private uv: number[] = []
  private idx: number[] = []
  print(label: string | number, fn: Surface, nu = 4, nv = 2) {
    const i = typeof label === 'string' ? names.indexOf(label) : label
    if (i < 0 || i >= names.length) throw Error('Missing vehicle decal ' + label)
    for (let row = 0; row <= nv; row++)
      for (let col = 0; col <= nu; col++) {
        const u = col / nu,
          v = row / nv,
          k = this.xyz.length / 3
        this.xyz.push(...fn(u, v))
        this.uv.push(
          ((i % columns) + 0.009 + u * 0.982) / columns,
          1 - (Math.floor(i / columns) + 0.038 + (1 - v) * 0.924) / rows
        )
        const stride = nu + 1
        if (row && col) this.idx.push(k - stride - 1, k - stride, k, k, k - 1, k - stride - 1)
      }
  }
  flat(label: string | number, center: P, w: number, h: number, yaw = 0) {
    this.print(label, (u, v) => [
      center[0] + (u - 0.5) * w * Math.cos(yaw),
      center[1] + (v - 0.5) * h,
      center[2] - (u - 0.5) * w * Math.sin(yaw),
    ])
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    return g
  }
}

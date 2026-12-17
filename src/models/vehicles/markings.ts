import { atlasInk } from '../../render/ink.ts'
import * as T from 'three'
import {
  classicPlates,
  cruiserPlate,
  holidayPlate,
  rallyPlate,
  periodPlates,
  prizePlate,
  registration,
  sportPlates,
  standardPlates,
  waitingPlates,
  vanPlate,
} from '../../plates.ts'
import { vanStyle } from '../../fleet.ts'
import { enamelPlate, outingTransfers, type Stamp, type Tile } from './period-plates.ts'
import type { P } from '../forms.ts'
import type { Surface } from './fabrication.ts'

export { classicPlates, periodPlates, prizePlate, sportPlates }
const numbers = [
  ...standardPlates,
  ...waitingPlates,
  vanPlate,
  ...periodPlates,
  cruiserPlate,
  ...sportPlates,
  ...classicPlates,
  prizePlate,
  holidayPlate,
  rallyPlate,
]
// Pigment and backing for signs painted directly at the workshop. A vertical
// bar separates lines on the municipal door shields and the inspection card.
const transfers: Record<string, [string, string]> = {
  MILIȚIA: ['#153d83', '#dedfd3'],
  'BUCUREȘTI  •  06': ['#dadfd5', '#174585'],
  'DACIA   500': ['#e6dfc9', '#272625'],
  LĂSTUN: ['#e4d7b6', '#322625'],
  'ÎMPINGE, TOVARĂȘE!': ['#f8eaca', '#932817'],
  '500 cc': ['#211c16', '#d1c6a9'],
  Trabant: ['#d9dfcf', '#364344'],
  '601 S': ['#182a2c', '#b3ccbd'],
  DDR: ['#131a1c', '#eee8d7'],
  'ATENȚIE!  CARTON UD': ['#29231e', '#eabd54'],
  'PRIMĂRIA|SECTORULUI 6': ['#153666', '#dce1db'],
  'GHIȘEUL MOBIL': ['#f6edd6', '#143674'],
  'REVENIȚI IERI': ['#f3d982', '#193c74'],
  'PAUZĂ DE MASĂ': ['#e5dfc2', '#8a2721'],
  LOGAN: ['#c1c8cc', '#293139'],
  '06': ['#fbf2da', '#184386'],
  Волга: ['#e9dfc9', '#151817'],
  ГАЗ: ['#f4dfbb', '#8c251a'],
  'MAI EGAL': ['#e7cb8d', '#79231c'],
  PROTOCOL: ['#f5d399', '#83251c'],
  'DOSARE CU ȘINĂ': ['#153666', '#dce1db'],
  '89': ['#181b20', '#f9f4e3'],
  '05': ['#1d2434', '#f0efdd'],
  'U.A.P.  •  PITEȘTI': ['#f6eadb', '#a81f26'],
  'CINCINAL ÎN 4 TREPTE': ['#f5f0d7', '#90191d'],
  '1410  Sport': ['#efeadf', '#252526'],
  'L A D A': ['#fcfcf6', '#1d3c8d'],
  VFTS: ['#efefe3', '#103067'],
  'RALIUL PRIETENIEI': ['#e7e8d2', '#163987'],
  'CAER  /  05': ['#ffecaf', '#a11e20'],
  'RENAULT   5': ['#eee9d9', '#1b1b1e'],
  turbo: ['#faede1', '#b8211c'],
  'PLAN DEPĂȘIT': ['#f5f0db', '#263a6c'],
  '500 E': ['#dee1df', '#272e3c'],
  'ACCES SPECIAL': ['#eedf9d', '#702324'],
  M3: ['#e1e4dc', '#17191b'],
  'TRANZIȚIA  S.R.L.': ['#eff1e5', '#172339'],
  'P O R S C H E': ['#201718', '#bc1c1e'],
  'TURBO   3.3': ['#fbecc2', '#1d1d1d'],
  'CAP  •  COTROCENI': ['#e1d09f', '#422825'],
  'DACIA   1100': ['#f3eadc', '#262a28'],
  'U.A.P.': ['#e7d8b0', '#25383f'],
  'P.T.T.R.': ['#182533', '#e9a52a'],
  'POȘTA   ROMÂNĂ': ['#ffda82', '#243952'],
  'CARTARE   •   06': ['#203143', '#f0b644'],
  'D 6': ['#d3d5c9', '#272e34'],
  'A R O': ['#e9dfcb', '#191d1b'],
  '10.4': ['#dadacb', '#26282c'],
  '4 × 4': ['#eee7dc', '#22262b'],
  'POLSKI FIAT': ['#f8e6d5', '#9a201b'],
  '126 p': ['#eee7cf', '#1a1e22'],
  '650 E': ['#ebe0c2', '#29302d'],
  Wartburg: ['#e2dac7', '#36423d'],
  '353 W': ['#e1d9ca', '#251e18'],
  TOURIST: ['#ddd9c3', '#2b3736'],
  'MAMAIA   •   87': ['#123549', '#ebe0c1'],
  Москвич: ['#f6edd0', '#242828'],
  АЗЛК: ['#efdaa3', '#a6241e'],
  '412 ИЭ': ['#ddd7be', '#322827'],
  'Š K O D A': ['#e9e9d8', '#1f2222'],
  '120 L': ['#efe4ce', '#212422'],
  CS: ['#181b1f', '#e3dfce'],
  TX: ['#e7e5d7', '#191b1d'],
  COSTINEȘTI: ['#fff0c8', '#14556e'],
  '23': ['#111923', '#fffdf1'],
  'A.C.R.': ['#fff9e4', '#163976'],
  ARGEȘ: ['#fff2dc', '#bc2623'],
  'ECHIPAJ  •  23': ['#fdfbea', '#152a42'],
  'RALIUL FĂGĂRAȘULUI': ['#fff6df', '#143269'],
  'D A C I A    •    A.C.R.': ['#fffcf0', '#163976'],
}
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
  ...Object.keys(transfers),
]
const width = 512,
  height = 128
const names = [...numbers, ...decals]

// Pack the small bonnet and tailgate badges four to a cell. Plates, long
// lettering and the broad door, roof and tram signs keep their full resolution.
const largeSigns = new Set(['MILIȚIA', 'ORDINE', 'D A C I A', '07 / 19', 'turbo', 'BUCUREȘTI', 'MINISTERUL', '23'])
function layout() {
  const cells: { x: number; y: number; scale: number }[] = []
  let rows = 0
  for (const scale of [1, 0.5]) {
    let count = 0
    const columns = 4 / scale
    names.forEach((text, i) => {
      const small = i >= numbers.length && text.length < 12 && !largeSigns.has(text)
      if (small !== (scale === 0.5)) return
      cells[i] = { x: (count % columns) * scale, y: rows + Math.floor(count / columns) * scale, scale }
      count++
    })
    rows += Math.ceil(count / columns) * scale
  }
  return { cells, rows }
}
const { cells, rows } = layout()

let material: T.MeshLambertMaterial | undefined
export function stencil() {
  if (material) return material
  if (typeof document === 'undefined') return new T.MeshLambertMaterial()
  const canvas = document.createElement('canvas')
  canvas.width = width * 4
  canvas.height = height * rows
  const g = atlasInk(canvas)
  let n = 616
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647
  // Take different crops from one weathered sheet. Repainting every speck
  // separately for each car was the most expensive part of building the atlas.
  const wear = document.createElement('canvas')
  wear.width = width * 2
  wear.height = height * 2
  const dust = atlasInk(wear)
  for (let i = 0; i < 7200; i++) {
    dust.fillStyle = rand() < 0.4 ? 'rgba(246,236,215,.3)' : 'rgba(24,18,8,.35)'
    dust.fillRect(rand() * wear.width, rand() * wear.height, rand() * 3, rand() * 3)
  }
  names.forEach((text, i) => {
    const plate = i < numbers.length
    const official =
      text === periodPlates[3] ||
      text === cruiserPlate ||
      text === holidayPlate ||
      text === rallyPlate ||
      classicPlates.includes(text) ||
      text === prizePlate ||
      waitingPlates.includes(text)
    const inked = transfers[text]
    const index = i - numbers.length
    g.save()
    const cell = cells[i]
    g.translate(cell.x * width, cell.y * height)
    g.scale(cell.scale, cell.scale)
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
    const enamel =
      text === prizePlate ? '#fffdf5' : text === cruiserPlate ? '#e1ac38' : official ? '#f0e2bf' : '#edece1'
    g.fillStyle =
      inked?.[1] ??
      (plate
        ? enamel
        : (bg[index] ??
          (index === 25 ? '#dca927' : index === 26 ? '#3e5164' : index === 27 ? '#f0e9ce' : '#222426')))
    g.fillRect(0, 0, width, height)
    if (official) {
      g.strokeStyle = '#151c23'
      g.lineWidth = 7
      g.strokeRect(4, 4, width - 8, height - 8)
      for (const x of [37, 475]) {
        g.fillStyle = '#a39677'
        g.beginPath()
        g.arc(x, 64, 7, 0, Math.PI * 2)
        g.fill()
      }
    } else if (plate) {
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
    g.fillStyle =
      inked?.[0] ?? (plate ? '#151916' : (ink[index] ?? ([25, 27].includes(index) ? '#14191d' : '#ebeadf')))
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = index === 2 || index === 11 ? '800 99px monospace' : '900 102px sans-serif'
    if (index >= 12 && index !== 25 && index !== 26)
      g.font = index === 19 ? 'italic 800 106px serif' : '800 95px sans-serif'
    if (['Волга', 'Trabant', 'Москвич', 'Wartburg'].includes(text)) g.font = 'italic 800 117px serif'
    if (text === '23') {
      // The mesh edge follows the circle. An opaque tile preserves the shared
      // paint draw and avoids transparent edges flickering over the door skin.
      g.save()
      g.translate(width / 2, height / 2)
      g.scale((width * 0.982) / 2, (height * 0.924) / 2)
      for (const [radius, thickness] of [
        [0.994, 0.087],
        [0.863, 0.014],
      ]) {
        g.beginPath()
        g.arc(0, 0, radius, 0, Math.PI * 2)
        g.strokeStyle = '#14243a'
        g.lineWidth = thickness
        g.stroke()
      }
      g.restore()
      g.save()
      g.translate(256, 68)
      g.scale(3.69, 1)
      g.font = 'italic 1000 91px sans-serif'
      g.fillText('23', 0, 0, 91)
      g.restore()
    } else if (text === 'RALIUL FĂGĂRAȘULUI') {
      g.font = '900 38px sans-serif'
      g.fillText('A.C.R.   •   1989', 256, 31, 470)
      g.font = 'italic 1000 64px sans-serif'
      g.fillText(text, 256, 83, 480)
      g.fillStyle = '#faac29'
      g.fillRect(10, 112, 492, 4)
    } else if (text.includes('|')) {
      const [line, sub] = text.split('|')
      g.font = '900 72px sans-serif'
      g.fillText(line, 256, 43, 488)
      g.font = '800 44px sans-serif'
      g.fillText(sub, 256, 98, 474)
    } else {
      if (inked && text.length > 6) g.font = '900 103px "Barlow Condensed", sans-serif'
      if (text === 'MILIȚIA') g.font = 'italic 1000 122px sans-serif'
      if (text === 'turbo' || text === 'VFTS') g.font = 'italic 900 126px sans-serif'
      g.save()
      if (text === '89' || text === '05' || text === 'M3' || text === 'TX') {
        g.translate(256, 0)
        g.scale(text === 'M3' || text === 'TX' ? 2.419 : 2.94, 1)
        g.translate(-256, 0)
        g.font = 'italic 1000 133px sans-serif'
      }
      g.fillText(text, plate && !official ? 283 : 256, 70, plate ? 416 : 475)
      g.restore()
    }
    if (text !== prizePlate) {
      g.drawImage(
        wear,
        Math.floor(rand() * width),
        Math.floor(rand() * height),
        width,
        height,
        0,
        0,
        width,
        height
      )
      for (let i = 0; i < 75; i++) {
        g.fillStyle = 'rgba(53,30,19,.36)'
        g.fillRect(rand() * width, i % 2 ? 0 : height, rand() * 7, rand() ** 3 * (i % 2 ? 1 : -1) * 30)
      }
    }
    g.restore()
  })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  material = new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: 0x15100b })
  const tile = (i: number): Tile => {
    const { x, y, scale } = cells[i]
    return [x * width, y * height, width * scale, height * scale]
  }
  const prints: Stamp[] = []
  for (let style = 0; style <= vanStyle; style++) {
    const plate = registration(style)
    const i = numbers.indexOf(plate)
    if (i >= 0 && plate !== registration(style, false, true)) prints.push(enamelPlate(style, tile(i)))
  }
  // The drop-side pickup predates its diesel option. The Ministry van
  // keeps its numbered fleet panels and takes the civilian patrol insignia.
  prints.push([
    tile(names.indexOf('1304 D')),
    (g) => {
      g.fillStyle = '#151716'
      g.fillRect(0, 0, width, height)
      g.fillStyle = '#e6dfc9'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = '900 109px sans-serif'
      g.fillText('1304', 256, 68, 476)
    },
  ])
  prints.push([
    tile(names.indexOf('MINISTERUL')),
    (g) => {
      const [x, y, w, h] = tile(names.indexOf('MILIȚIA'))
      g.drawImage(canvas, x, y, w, h, 0, 0, width, height)
    },
  ])
  outingTransfers(material, g, prints)
  return material
}

/** Keep the same badges and enamel sheet when two identical cars meet.
 * Both number plates occupy the same full-size tile, viewed from opposite ends. */
export function changePlate(labels: T.BufferGeometry, from: string, to: string) {
  const old = cells[numbers.indexOf(from)]
  const next = cells[numbers.indexOf(to)]
  const copy = labels.clone()
  const uv = copy.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    if (Math.floor(u * 4) === old.x && Math.floor((1 - v) * rows) === old.y)
      uv.setXY(i, u + (next.x - old.x) / 4, v - (next.y - old.y) / rows)
  }
  return copy
}

/** A single enamel transfer sheet is shared across the fleet. */
export class Markings {
  private xyz: number[] = []
  private uv: number[] = []
  private idx: number[] = []
  print(label: string | number, fn: Surface, nu = 4, nv = 2) {
    const i = typeof label === 'string' ? names.indexOf(label) : label
    if (i < 0 || i >= names.length) throw Error('Missing vehicle decal ' + label)
    const cell = cells[i]
    for (let row = 0; row <= nv; row++)
      for (let col = 0; col <= nu; col++) {
        const x = col / nu,
          y = row / nv,
          u = label === '23' ? 0.5 + (x - 0.5) * Math.sqrt(1 - 2 * (y - 0.5) ** 2) : x,
          v = label === '23' ? 0.5 + (y - 0.5) * Math.sqrt(1 - 2 * (x - 0.5) ** 2) : y,
          k = this.xyz.length / 3
        this.xyz.push(...fn(u, v))
        this.uv.push(
          (cell.x + (0.009 + u * 0.982) * cell.scale) / 4,
          1 - (cell.y + (0.038 + (1 - v) * 0.924) * cell.scale) / rows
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

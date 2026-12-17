import { atlasInk } from '../render/ink.ts'
import { entrances } from './places.ts'
import { reliefEdge, reliefFields, reliefSize, reliefSpan } from './sheet.ts'
import { arch, passAt, passRoad, terraces, tunnel } from './terrain.ts'
type Pen = CanvasRenderingContext2D

/** Northwest light with shallow contours at 40 m intervals. The height tint
 * stays dark enough to read route ink even on the sunlit side of a ridge. */
export function drawRelief(c: Pen) {
  const values = reliefFields()
  const sheet = document.createElement('canvas')
  const n = (sheet.width = sheet.height = reliefSize)
  const ctx = atlasInk(sheet),
    pixels = ctx.createImageData(n, n),
    ink = pixels.data
  const water = [0, 0x153846, 0x184555, 0x205361, 0x346971]
  for (let k = 0; k < values.length; k++) {
    const h = values[k]
    if (!h) continue
    const ix = 4 * k
    if (h < 5) {
      const tint = water[h]
      ink[ix] = tint >> 16
      ink[ix + 1] = (tint >> 8) & 255
      ink[ix + 2] = tint & 255
    } else {
      const px = values[k + 1],
        nx = values[k - 1],
        pz = values[k + n],
        nz = values[k - n]
      const dx = px - nx,
        dz = pz - nz
      const shade = (dx + dz * 0.81) / Math.sqrt(19 + dx * dx + dz * dz)
      const contour = (h - 5) % 20 < Math.max(1, dx * 0.32, dz * 0.32) && Math.abs(dx) + Math.abs(dz) > 1
      const alps = Math.max(0, Math.min(1, (h - 72) / 95))
      const rock = Math.max(0, (h - 153) / 80)
      const edge = Math.min(nx, px, nz, pz) < 5
      const sun = shade * 23 + (edge ? 15 : contour ? -8 : 0)
      ink[ix] = 34 + sun + alps * 46 + rock * 19
      ink[ix + 1] = 60 + sun + alps * 18 + rock * 24
      ink[ix + 2] = 51 + sun + alps * 14 + rock * 38
    }
    ink[ix + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)
  c.drawImage(sheet, reliefEdge, reliefEdge, reliefSpan, reliefSpan)
  for (const p of Object.values(terraces)) {
    c.save()
    c.translate(p.x, p.z)
    c.rotate(-p.yaw)
    c.fillStyle = '#485249'
    c.fillRect(-p.w / 2, -p.d, p.w, p.d)
    c.fillStyle = '#767d70'
    c.fillRect(-p.w / 2, -12, p.w, 22)
    c.restore()
  }
}

export function drawPass(c: Pen) {
  function stroke(width: number, color: string) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.beginPath()
  for (const p of passRoad) c.lineTo(p.x, p.z)
  stroke(17, '#162220')
  stroke(13, '#e5cd94')
  stroke(9, '#a08c66')
  c.setLineDash([6, 8])
  stroke(1.25, '#fee5b0')
  c.setLineDash([])
  for (const section of [arch, tunnel]) {
    const a = passAt(section.start)
    c.beginPath()
    c.moveTo(a.x, a.z)
    for (const p of passRoad) if (p.s > section.start && p.s <= section.end) c.lineTo(p.x, p.z)
    if (section === tunnel) {
      stroke(12, '#233431')
      c.setLineDash([9, 7])
      stroke(5, '#efd8a7')
      c.setLineDash([])
    } else {
      stroke(19, '#aac3b6')
      stroke(14, '#566862')
      stroke(7, '#e9c589')
    }
  }
  const hi = entrances.cableHigh,
    lo = entrances.cableLow
  c.beginPath()
  c.moveTo(lo.x, lo.z)
  c.lineTo(hi.x, hi.z)
  stroke(4, '#102326')
  stroke(2, '#ee9181')
  c.lineCap = 'butt'
  c.setLineDash([3, 24])
  stroke(11, '#ebc4ac')
  c.restore()
}

export const rangeNames: [number, number, string][] = [
  [-1695, -1942, 'BÂLEA LAC'],
  [-1174, -2333, 'BÂLEA CASCADĂ'],
  [-1595, -1209, 'LACUL VIDRARU'],
  [-776, -1432, 'CÂRȚIȘOARA'],
  [-1504, -829, 'BARAJUL VIDRARU'],
  [-895, -662, 'POARTA A.C.R.'],
  [-2228, -1626, 'TUNELUL CAPRA'],
  [-1812, -1712, 'L. BÂLEA'],
]

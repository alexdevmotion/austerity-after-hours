import { atlasInk } from '../render/ink.ts'
import { canopy } from './wood.ts'
import {
  borgoDepth,
  borgoElevation,
  borgoLine,
  borgoRoad,
  bridge,
  castleRoad,
  streamRoad,
  yards,
} from './terrain.ts'

type Pen = CanvasRenderingContext2D
const west = 480,
  north = -1260,
  cells = 260,
  step = 3

/** The same northwest light and 20 m contours as the alpine sheet, over a
 * darker green: here the wood goes all the way up. */
function relief() {
  const sheet = document.createElement('canvas')
  const n = (sheet.width = sheet.height = cells)
  const ctx = atlasInk(sheet),
    pixels = ctx.createImageData(n, n),
    ink = pixels.data
  const row = n + 2
  const h = new Float32Array(row * row)
  const at = (i: number) => (i - 0.5) * step
  for (let j = 0; j < row; j++)
    for (let i = 0; i < row; i++) h[i + j * row] = borgoElevation(west + at(i), north + at(j))
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = west + (i + 0.5) * step,
        z = north + (j + 0.5) * step
      const depth = borgoDepth(x, z)
      if (z > -520 || x < 520 || depth > 4) continue
      const k = i + 1 + (j + 1) * row,
        q = 4 * (i + j * n)
      if (depth > 0) {
        ink[q] = 41
        ink[q + 1] = 90
        ink[q + 2] = 108
      } else {
        const y = h[k],
          dx = h[k + 1] - h[k - 1],
          dz = h[k + row] - h[k - row]
        const shade = (dx + dz * 0.81) / Math.sqrt(30 + dx * dx + dz * dz)
        const contour = y > 3 && y % 20 < Math.max(0.5, Math.hypot(dx, dz) * 0.28)
        const wood = canopy(x, z)
        const sun = shade * 30 - (contour ? 10 : 0)
        ink[q] = 62 + sun + y * 0.24 - wood * 28
        ink[q + 1] = 82 + sun + y * 0.18 - wood * 18
        ink[q + 2] = 58 + sun + y * 0.2 - wood * 6
      }
      ink[q + 3] = 255 * Math.min(1, (4 - depth) / 6)
    }
  ctx.putImageData(pixels, 0, 0)
  return sheet
}

export function drawBorgo(c: Pen) {
  const stroke = (width: number, color: string) => {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  const line = (points: readonly { x: number; z: number }[]) => {
    c.beginPath()
    for (const p of points) c.lineTo(p.x, p.z)
  }
  c.save()
  c.imageSmoothingEnabled = true
  c.drawImage(relief(), west, north, cells * step, cells * step)
  c.lineCap = c.lineJoin = 'round'
  line(streamRoad.slice(0, -4))
  stroke(3.4, '#4a93a3')
  line(castleRoad)
  stroke(8.4, '#162220')
  stroke(5.4, '#c4ab7c')
  line(borgoRoad)
  stroke(14, '#162220')
  stroke(10.6, '#e5cd94')
  stroke(7.2, '#a08c66')
  // The viaduct, with its parapets.
  line([-1, 1].map((d) => borgoLine.at(bridge.s + d * bridge.half)))
  c.lineCap = 'butt'
  stroke(15, '#aac3b6')
  stroke(10.6, '#566862')
  stroke(7.2, '#e9c589')
  c.fillStyle = '#767d70'
  c.fillRect(yards.inn.x - yards.inn.u, yards.inn.z - yards.inn.v, 2 * yards.inn.u, 2 * yards.inn.v)
  c.fillStyle = '#5b6058'
  c.fillRect(yards.castle.x - 46, yards.castle.z - 46, 92, 92)
  c.restore()
}

export const borgoNames: [number, number, string][] = [
  [800, -1186, 'PASUL BÂRGĂULUI'],
  [786, -760, 'LACUL COLIBIȚA'],
  [1066, -1126, 'CASTELUL DRACULA'],
  [1068, -690, 'HANUL COROANA DE AUR'],
  [905, -896, 'VIADUCT'],
]

import type { MeshBasicMaterial, MeshLambertMaterial } from 'three'
import { registration } from '../../plates.ts'

export type Tile = [x: number, y: number, w: number, h: number]
export type Stamp = [tile: Tile, paint: (g: CanvasRenderingContext2D) => void]

/** The city, vehicle close-ups and Garage share the same atlas. Only keep
 * the original tiles we overprint. The scene decides the year, so going
 * back to a running campaign or viewing the Garage restores its plates. */
export function outingTransfers(
  material: MeshLambertMaterial | MeshBasicMaterial,
  g: CanvasRenderingContext2D,
  stamps: Stamp[]
) {
  const map = material.map
  if (!map) return
  let originals: ImageData[] | undefined
  let period = false
  material.onBeforeRender = (_, scene) => {
    const outing = !!scene.userData.vehicles1989
    if (period === outing) return
    period = outing
    originals ??= stamps.map(([tile]) => g.getImageData(...tile))
    for (let i = 0; i < stamps.length; i++) {
      const [[x, y, w, h], paint] = stamps[i]
      if (!outing) {
        g.putImageData(originals[i], x, y)
        continue
      }
      g.save()
      g.translate(x, y)
      g.scale(w / 512, h / 128)
      g.beginPath()
      g.rect(0, 0, 512, 128)
      g.clip()
      paint(g)
      g.restore()
    }
    map.needsUpdate = true
  }
}

/** A rim of rolled black metal, punched numbers and two retaining bolts. */
export function enamelPlate(style: number, tile: Tile): Stamp {
  const number = registration(style, false, true)
  return [
    tile,
    (g) => {
      g.fillStyle = '#171a1c'
      g.fillRect(0, 0, 512, 128)
      const paint = g.createLinearGradient(0, 0, 0, 128)
      paint.addColorStop(0, '#fff5db')
      paint.addColorStop(0.52, '#f4ecd8')
      paint.addColorStop(1, '#d4c6a9')
      g.fillStyle = paint
      g.fillRect(7, 7, 498, 114)
      g.font = '900 101px sans-serif'
      g.textBaseline = 'middle'
      g.textAlign = 'center'
      g.fillStyle = '#fff8e4'
      g.fillText(number, 256, 72, 421)
      g.fillStyle = '#151916'
      g.fillText(number, 256, 69, 421)
      for (const x of [26, 486]) {
        g.fillStyle = '#6e604a'
        g.beginPath()
        g.arc(x, 64, 7, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#b7ab8e'
        g.fillRect(x - 4, 60, 8, 3)
      }
    },
  ]
}

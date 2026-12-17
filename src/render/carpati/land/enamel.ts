import * as T from 'three'
import { Batch } from '../../../city/batch.ts'
import type { Tile } from '../../../city/atlas.ts'

// A single small atlas for the highway's baked enamel, carved concrete and
// hand-painted trail lettering. All coordinates passed to it are world metres.
export function enamel(root: T.Group) {
  const plates = new Batch()
  const sheet = typeof document === 'undefined' ? undefined : document.createElement('canvas')
  if (sheet) {
    sheet.width = 1024
    sheet.height = 512
  }
  const ctx = sheet?.getContext('2d')
  const shelves = new Map<string, Tile>()
  function fill(label: string, fg: string, bg: string) {
    const key = label + '|' + fg + '|' + bg
    const old = shelves.get(key)
    if (old) return old
    const i = shelves.size,
      u = (i % 2) * 512,
      v = Math.floor(i / 2) * 56
    const tile: Tile = [u * 4 + 10, v * 8 + 16, 2028, 416]
    if (ctx) {
      ctx.fillStyle = bg
      ctx.fillRect(u, v, 512, 56)
      const km = /^\d+$/.test(label)
      ctx.fillStyle = fg
      ctx.font = 'bold 51px "DejaVu Sans Condensed", sans-serif'
      const scale = Math.min(km ? 4.7 : 1.75, 474 / ctx.measureText(label).width)
      ctx.save()
      ctx.translate(u + 256, v + 30)
      ctx.scale(scale, 0.92)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, 0, 0)
      ctx.restore()
    }
    shelves.set(key, tile)
    return tile
  }
  return {
    add(
      x: number,
      y: number,
      z: number,
      yaw: number,
      w: number,
      h: number,
      text: string,
      ink = '#fff2ca',
      base = '#224662'
    ) {
      plates.frame(x, z, yaw)
      plates.panel(0, y, 0, w, h, fill(text, ink, base))
    },
    emit() {
      if (!sheet || !plates.count) return
      const map = new T.CanvasTexture(sheet)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      const ink = new T.MeshLambertMaterial({ map })
      const mesh = plates.emit(root, ink, 'DN 7C / litere emailate')
      mesh.castShadow = false
    },
  }
}
export type Enamel = ReturnType<typeof enamel>

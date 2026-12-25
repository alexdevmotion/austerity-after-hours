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
  function fill(label: string, fg: string, bg: string, painted: boolean) {
    const key = label + '|' + fg + '|' + bg + '|' + painted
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
      if (painted) {
        // Boards of an inn: a painted fillet round letters with a shaded side.
        ctx.strokeStyle = fg
        ctx.lineWidth = 1.6
        ctx.strokeRect(u + 7, v + 7, 498, 42)
        ctx.font = '900 47px "Barlow Condensed", "Arial Narrow", sans-serif'
        ctx.letterSpacing = '3px'
      } else ctx.font = 'bold 51px "DejaVu Sans Condensed", sans-serif'
      const scale = Math.min(km ? 4.7 : 1.75, (painted ? 456 : 474) / ctx.measureText(label).width)
      ctx.save()
      ctx.translate(u + 256, v + 30)
      ctx.scale(scale, painted ? 0.8 : 0.92)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (painted) {
        ctx.fillStyle = 'rgba(0,0,0,.62)'
        ctx.fillText(label, 1.8 / scale, 3)
      }
      ctx.fillStyle = fg
      ctx.fillText(label, 0, 0)
      ctx.restore()
      ctx.letterSpacing = '0px'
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
      base = '#224662',
      painted = false
    ) {
      plates.frame(x, z, yaw)
      plates.panel(0, y, 0, w, h, fill(text, ink, base, painted))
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

import * as T from 'three'
import { atlasInk } from '../ink.ts'
import { coast } from '../../litoral.ts'
import type { Kind, Man } from '../../litoral/chess.ts'

// These are the six silhouettes on the playing cards, kept independent of
// the system's chess font. Their ivory/blue discs sit on the moving bases.
const figures: Record<Kind, string> = {
  k: 'M -3 -20 h6 v5 h5 v5 h-5 v6 C 18 -15 24 -3 13 10 H -13 C -24 -3 -18 -15 -3 -4 V -10 h-5 v-5 h5 Z',
  q: 'M -12 10 L -19 -15 -8 -4 0 -19 8 -4 19 -15 12 10 Z',
  r: 'M -15 -15 h7 v6 h5 v-6 h6 v6 h5 v-6 h7 v13 l-4 3 v9 h-22 v-9 l-4 -3 Z',
  n: 'M 14 10 H -9 Q -9 3 2 -4 L -14 3 -18 -4 -9 -12 -7 -19 -1 -15 Q 14 -14 14 10',
  b: 'M -9 10 C -16 2 -15 -3 -10 -10 L -2 -1 1 -4 -7 -13 0 -19 Q 19 -2 9 10 Z',
  p: 'M -10 10 Q -4 4 -5 -1 C -13 -10 -8 -18 0 -18 C 8 -18 13 -10 5 -1 Q 4 4 10 10 Z',
}
export function legends(parent: T.Group) {
  const extent = 9
  const plate = document.createElement('canvas')
  const unit = 144
  plate.width = plate.height = unit * extent
  const ctx = atlasInk(plate)
  const sheet = new T.CanvasTexture(plate)
  sheet.colorSpace = T.SRGBColorSpace
  const side = extent * coast.chess.square
  const face = new T.Mesh(
    new T.PlaneGeometry(side, side).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: sheet, toneMapped: false, transparent: true, depthWrite: false })
  )
  face.name = 'Șah · legenda'
  face.position.y = 0.045
  face.renderOrder = 1
  parent.add(face)
  let last: Man[] | undefined
  return (board?: Man[]) => {
    face.visible = !!board
    if (!board || last === board) return
    last = board
    ctx.clearRect(0, 0, plate.width, plate.height)
    ctx.fillStyle = '#fffae5'
    ctx.lineWidth = 7
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#06293b'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 38px sans-serif'
    for (let i = 0; i < 8; i++) {
      const letter = 'abcdefgh'[i],
        num = String(i + 1)
      ctx.strokeText(letter, unit * (i + 1), unit * 8.755)
      ctx.fillText(letter, unit * (i + 1), unit * 8.755)
      ctx.strokeText(num, unit * 0.222, unit * (8 - i))
      ctx.fillText(num, unit * 0.222, unit * (8 - i))
    }
    for (const p of board) {
      const x = unit * ((p.at % 8) + 1.285),
        z = unit * (8 - (p.at >> 3) + 0.29)
      ctx.save()
      ctx.translate(x, z)
      const dark = '#062f49',
        light = '#fff9da'
      ctx.fillStyle = p.white ? dark : light
      ctx.strokeStyle = p.white ? light : dark
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.arc(0, 0, 26, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = ctx.strokeStyle
      ctx.fill(new Path2D(figures[p.kind]))
      ctx.fillRect(-14, 12, 28, 5)
      ctx.restore()
    }
    sheet.needsUpdate = true
  }
}

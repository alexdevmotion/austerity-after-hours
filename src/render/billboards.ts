import { atlasInk } from './ink.ts'
import * as T from 'three'
import { random } from '../city/atlas.ts'
import { Batch, surface, type Vec } from '../city/batch.ts'

export const iron = 0x354253,
  dark = 0x172432,
  amber = 0xffcb58,
  scarlet = 0xb7243f,
  teal = 0x38efd4
const cream = 0xffedc4
const boards = [
  ['BOX   •   LUNA PARK', '#881831', '#ffedbe'],
  ['RINGUL  DE  NOAPTE', '#0b3447', '#9ffcf4'],
  ['DISCO   •   PORTUL  LIBER', '#20214c', '#9cf6f2'],
  ['CENTURA   •   4,73 km', '#163236', '#97ffda'],
  ['TRANSPORT  OFICIAL', '#164473', '#f7db8f'],
  ['★   BUCUREȘTI   ★', '#bd2833', '#ffedb9'],
]
/** Group the sign faces into a single sheet. The paint, pinstripes and
 * fly specks belong to the venues and stay visible with the HUD off. */
export function marquees(scene: T.Scene) {
  const signs = new Batch()
  function place(g: Batch, id: number, x: number, y: number, z: number, w: number, h: number, reverse = false) {
    const [u, , v] = g.point(x, y, z)
    const [a, , b] = g.point(x, y, z + (reverse ? -1 : 1))
    signs
      .frame(u, v, Math.atan2(a - u, b - v))
      .panel(0, y, 0, w, h, [0, (id * 4096) / boards.length, 4096, 4096 / boards.length])
  }
  function finish() {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = boards.length * 144
    const c = atlasInk(canvas),
      f = random(1992)
    c.font = '900 119px "Barlow Condensed", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [label, bg, fg] of boards) {
      c.fillStyle = bg
      c.fillRect(0, 0, 1024, 144)
      c.strokeStyle = c.fillStyle = fg
      c.lineWidth = 3
      c.strokeRect(8, 8, 1008, 128)
      c.fillText(label, 512, 69, 960)
      c.fillStyle = '#090b1559'
      for (let i = 0; i < 1800; i++) c.fillRect(f() * 1024, f() * 144, f() * 4, f() * 2.2)
      c.translate(0, 144)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    signs.emit(scene, new T.MeshBasicMaterial({ map }), 'After dark / playbills')
  }
  return { place, finish }
}
export type Print = ReturnType<typeof marquees>['place']

export function truss(g: Batch, x: number, z: number, height: number, color = iron) {
  g.surface = surface.metal
  g.solid(x, z, 0.58, 0.58, height, 'metal')
  g.box(x, 0.31, z, 0.78, 0.62, 0.78, dark)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) g.box(x + s * 0.23, height * 0.5, z + t * 0.23, 0.078, height, 0.078, color)
    for (let i = 0; i < height - 1; i++) {
      const dx = i % 2 ? -0.23 : 0.23
      g.strut([x + dx, i + 0.5, z + s * 0.23], [x - dx, i + 1.5, z + s * 0.23], 0.038, color)
      g.strut([x + s * 0.23, i + 0.5, z + dx], [x + s * 0.23, i + 1.5, z - dx], 0.038, color)
    }
  }
  g.surface = surface.render
}
export function floods(g: Batch, x: number, z: number, y: number, color = cream) {
  g.box(x, y, z, 1.98, 1.14, 0.42, dark, true)
  g.surface = surface.light
  for (let i = -1; i <= 1; i++)
    for (const s of [-1, 1]) g.panel(x + i * 0.61, y + s * 0.27, z + 0.215, 0.525, 0.43, undefined, color)
  g.surface = surface.render
}
export function festoon(g: Batch, a: Vec, b: Vec, dip: number, count: number, pennants = false) {
  const point = (i: number): Vec => {
    const t = i / count
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * dip * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  }
  for (let i = 0; i < count; i++) {
    const p = point(i),
      q = point(i + 1)
    g.strut(p, q, 0.021, dark)
    if (pennants) {
      const m = point(i + 0.5)
      const tip: Vec = [m[0], m[1] - 0.54, m[2]]
      g.surface = surface.fabric
      g.quad(tip, tip, q, p, [scarlet, cream, 0x307eb1, amber][i % 4])
    } else {
      g.surface = surface.light
      g.box(p[0], p[1] - 0.082, p[2], 0.109, 0.164, 0.109, i % 4 ? cream : amber, true)
    }
    g.surface = surface.render
  }
}

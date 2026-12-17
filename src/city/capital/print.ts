import * as T from 'three'
import { Signs, type Ad, type printStocks } from '../../render/life/printing.ts'
import type { Simulation } from '../../simulation.ts'
import { Batch } from '../batch.ts'
import { face } from './masonry.ts'
import { cases, columns } from './displays.ts'

const prints: Ad[] = ['bucuresti', 'soda', 'bank', 'milk', 'fruit', 'quality', 'theatre', 'cake']

/** Reuse the shops' printed matter without a second texture allocation.
 * Only one poster draw and one newsprint draw per district are needed. */
export function streetPrints(scene: T.Scene, stock: ReturnType<typeof printStocks>) {
  const parts: T.Group[] = []
  for (let side = 0; side < 4; side++) {
    const signs = new Signs()
    const frame = new Batch()
    for (let i = side * 3; i < side * 3 + 3; i++) {
      const index = (n: number) => prints[(i * 3 + n) % prints.length]
      for (let j = 0; j < 6; j++) {
        face(frame, columns[i], 0, 0, (j * Math.PI) / 3)
        signs.ad(frame, index(j), 0, 2.61, 0.999, 0.963)
        signs.ad(frame, index(j + 3), 0, 1.22, 0.999, 0.969)
      }
      face(frame, cases[i])
      for (const s of [-1, 1]) {
        signs.ad(frame, index(4 + s), s * 1.713, 1.509, 0.454, 1.116)
        for (let j = -1; j <= 1; j++)
          signs.gazette(frame, (i + j + 1 + (s > 0 ? 3 : 0)) % 8, j * 0.639, 1.516 + s * 0.38, 0.476, 0.554, 0.687)
      }
    }
    const group = new T.Group()
    group.name = 'Afișaj stradal / ' + side
    signs.finish(group, stock)
    scene.add(group)
    parts.push(group)
  }
  return (g: Simulation) => {
    const p = g.life.moving?.place ?? g.player
    for (let i = 0; i < 4; i++) {
      const q = cases[i * 3]
      parts[i].visible = Math.abs(i % 2 ? p.x - q.x : p.z - q.z) < 331
    }
  }
}

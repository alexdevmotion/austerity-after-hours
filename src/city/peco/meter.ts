import type * as T from 'three'
import { peco } from '../../peco-site.ts'
import type { Batch } from '../batch.ts'
import { art, plate } from './paint.ts'

// Two rows of five independent number wheels on the lane side. Their
// windows use the printed face's coordinate system (384 × 296 pixels).
export function rollers(p: Batch) {
  const offset = p.count
  p.frame(peco.pump.x, peco.pump.z - 3.7)
  const dx = 0.725 / (384 - 1.25),
    dy = 0.562 / (296 - 1.25)
  for (let row = 0; row < 2; row++)
    for (let j = 0; j < 5; j++) {
      const x = (147 + j * 44 - 192) * dx,
        y = 1.513 + (148 - 64.5 - row * 86) * dy
      plate(p, art.wheel(j >= 3), x, y, 0.371, 40.5 * dx, 61.5 * dy)
    }
  return (geometry: T.BufferGeometry) => {
    const uv = geometry.getAttribute('uv') as T.BufferAttribute
    const base = uv.getY(offset + 2),
      lower = uv.getY(offset)
    const pitch = art.wheel(false)[3] / 4096
    let prior = 0
    return (litres: number) => {
      if (litres === prior || !Number.isFinite(litres)) return
      prior = litres
      for (let row = 0; row < 2; row++) {
        const units = Math.max(0, litres) * (row === 0 ? 900 : 100)
        const total = Math.floor(units + 1e-7)
        const spin = Math.max(units - total, 0)
        // The small wheel turns continuously. The next one engages
        // only in the last part of the preceding wheel's revolution.
        let carry = spin,
          n = total
        for (let j = 4; j >= 0; j--) {
          const digit = n % 10
          const at = offset + (5 * row + j) * 4
          const shift = pitch * (digit + carry)
          uv.setY(at, lower - shift)
          uv.setY(at + 1, lower - shift)
          uv.setY(at + 2, base - shift)
          uv.setY(at + 3, base - shift)
          n = Math.floor(n / 10)
          carry = digit === 9 ? Math.max(0, (carry - 0.35) / 0.65) : 0
        }
      }
      // Only this contiguous 160-byte strip changes during a fill.
      uv.clearUpdateRanges()
      uv.addUpdateRange(offset * 2, 80)
      uv.needsUpdate = true
    }
  }
}

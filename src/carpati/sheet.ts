import { decodeRows } from '../survey.ts'
import { elevation, passDepth } from './terrain.ts'
import { coastDistance } from './terrain/shore.ts'

/** One four-metre square per sample. Zero means transparent, 1..4 are
 * water depths, and the rest are heights in 2 m bands above the quay. */
export const reliefSize = 512,
  reliefEdge = -2496,
  reliefSpan = 2048
let field: Uint8Array | undefined
let waiting: Promise<void> | undefined
export function reliefFields() {
  if (field) return field
  const scan = new Uint8Array(reliefSize ** 2)
  const step = reliefSpan / reliefSize
  for (let j = 0; j < reliefSize; j++) {
    const z = reliefEdge + (j + 0.5) * step
    for (let i = 0; i < reliefSize; i++) {
      const x = reliefEdge + (i + 0.5) * step
      if (coastDistance(x, z) > 0) continue
      const d = passDepth(x, z)
      scan[j * reliefSize + i] =
        d > 0 ? Math.max(1, 4 - Math.floor(d / 7)) : Math.min(255, 5 + Math.round(elevation(x, z) / 2))
    }
  }
  return (field = scan)
}
export const decodeRelief = (r: Response) => decodeRows(r, reliefSize, reliefSize)
export function preloadRelief(url: string) {
  if (field || typeof DecompressionStream === 'undefined') return
  return (waiting ??= fetch(url)
    .then(decodeRelief)
    .then((data) => {
      field ??= data
    })
    .catch(() => {
      waiting = undefined
    }))
}

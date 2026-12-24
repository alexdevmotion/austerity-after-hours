import { packHits } from './dynamics/crash.ts'
import type { Hit } from './dynamics/contract.ts'
import { storage } from './storage.ts'

/** Dents are the only long lists in a checkpoint. Store them as whole numbers. */
export const written = (checkpoint: object) =>
  JSON.stringify(checkpoint, (key, value) =>
    key === 'hits' && Array.isArray(value) ? packHits(value as Hit[]) : value
  )

/** A suspended run can resume long after another tab advanced or reset
 * the same save. Only replace the bytes this run loaded or wrote itself. */
export function checkpointWriter(key: string, previous: string | null, onConflict: () => void) {
  let stale = false
  return (checkpoint: object) => {
    if (stale) return
    if (storage.getItem(key) !== previous) {
      stale = true
      onConflict()
      return
    }
    previous = written(checkpoint)
    storage.setItem(key, previous)
  }
}

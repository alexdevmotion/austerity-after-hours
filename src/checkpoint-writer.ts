import { storage } from './storage.ts'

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
    previous = JSON.stringify(checkpoint)
    storage.setItem(key, previous)
  }
}

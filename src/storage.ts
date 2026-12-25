// A large replay can hit quota even while a small story save still fits.
// Fall back per key so a failed archive write cannot hide a valid checkpoint.
const memory = new Map<string, string | null>()
const pending = new Set<string>()
const unread = new Set<string>()
export const storage = {
  get persistent() {
    return !pending.size && !unread.size
  },
  saved(key: string) {
    return !pending.has(key) && !unread.has(key)
  },
  getItem(key: string) {
    if (pending.has(key)) return memory.get(key) ?? null
    try {
      const value = localStorage.getItem(key)
      memory.set(key, value)
      unread.delete(key)
      return value
    } catch {
      // Protect an unknown disk value from the next automatic save.
      if (!memory.has(key)) unread.add(key)
      return memory.get(key) ?? null
    }
  },
  setItem(key: string, value: string) {
    memory.set(key, value)
    pending.add(key)
    if (unread.has(key)) return
    try {
      localStorage.setItem(key, value)
      pending.delete(key)
    } catch {
      // Newer in-session progress remains visible. Retry on the next save.
    }
  },
  removeItem(key: string) {
    memory.set(key, null)
    pending.add(key)
    unread.delete(key)
    try {
      localStorage.removeItem(key)
      pending.delete(key)
    } catch {
      // A deliberately reset game must not resurrect on the next menu open.
    }
  },
}

/** Which driving model a time was set with. Raise it when the cars change so
 * much that old times are out of reach. Every driving record carries it, and
 * times from another version read as unset. Awards and finished jobs stay. */
export const roadVersion = 2

// Garage records belong to the vehicle at the start line. An escape on
// foot or a change of car must not move the time to another registration.
const pursuitKey = (style: number) => `after-hours:pursuit:v${roadVersion}:${style}`
export function bestEscape(style: number) {
  const saved = Number(storage.getItem(pursuitKey(style)))
  return Number.isFinite(saved) && saved > 0 ? saved : 0
}
export function recordEscape(style: number, seconds: number) {
  const time = Math.round(seconds * 100) / 100
  const best = bestEscape(style)
  if (!Number.isFinite(time) || time <= 0 || (best && time >= best)) return false
  storage.setItem(pursuitKey(style), String(time))
  return true
}

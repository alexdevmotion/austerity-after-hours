// Some browsers deny persistent storage to local files. Keep the current
// session playable there and show a warning before a player relies on saving.
const memory = new Map<string, string>()
export const storage = {
  persistent: true,
  getItem(key: string) {
    if (!this.persistent) return memory.get(key) ?? null
    try {
      return localStorage.getItem(key)
    } catch {
      this.persistent = false
      return memory.get(key) ?? null
    }
  },
  setItem(key: string, value: string) {
    memory.set(key, value)
    try {
      localStorage.setItem(key, value)
    } catch {
      this.persistent = false
    }
  },
  removeItem(key: string) {
    memory.delete(key)
    try {
      localStorage.removeItem(key)
    } catch {
      this.persistent = false
    }
  },
}

// Garage records belong to the vehicle at the start line. An escape on
// foot or a change of car must not move the time to another registration.
const pursuitKey = (style: number) => 'after-hours:pursuit:v1:' + style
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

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

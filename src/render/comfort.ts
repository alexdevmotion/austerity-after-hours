import { storage } from '../storage.ts'

const key = 'roadBlur'
const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const roadBlur = {
  enabled: (storage.getItem(key) ?? (reduced ? 'off' : 'on')) === 'on',
  toggle() {
    this.enabled = !this.enabled
    storage.setItem(key, this.enabled ? 'on' : 'off')
  },
}

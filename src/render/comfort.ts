import { storage } from '../storage.ts'

const key = 'roadBlur'
const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** How far the driver's head stays level while the cab pitches and rolls. */
export const steadyHead = reduced ? 1 : 0.4
/** How much of a walker's step reaches his eyes. */
export const headBob = reduced ? 0 : 1
export const roadBlur = {
  enabled: (storage.getItem(key) ?? (reduced ? 'off' : 'on')) === 'on',
  toggle() {
    this.enabled = !this.enabled
    storage.setItem(key, this.enabled ? 'on' : 'off')
  },
}

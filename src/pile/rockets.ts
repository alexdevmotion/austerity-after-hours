import { midnight } from './scenes.ts'

/** Signal rockets over the blocks: when each leaves the ground, from where in
 * the metres of the balcony, how high, and red, green or white. The sound
 * reads them from the start menu, so nothing here may import the renderer. */
export type Launch = { at: number; x: number; z: number; high: number; lean: number; shade: number }
let seed = 1990
const salvo = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export const launches: Launch[] = Array.from({ length: 26 }, (_, k) => ({
  at: midnight - 0.6 + k * 0.68 + 0.4 * salvo(),
  x: (k % 2 ? 1 : -1) * (3 + 40 * salvo()),
  z: -62 - 52 * salvo(),
  high: 30 + 19 * salvo(),
  lean: 5 * (salvo() - 0.5),
  shade: (k + (k >> 2)) % 3,
}))
// This one is for the hole in the flag.
Object.assign(launches[10], { at: 74.55, x: -6.8, z: -70, high: 44, lean: 0, shade: 2 })

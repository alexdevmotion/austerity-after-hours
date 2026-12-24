import { mix } from './shore.ts'

/** Repeatable value noise in -1..1, one cell per unit. */
export function hash(x: number, z: number) {
  let k = Math.imul(x, 11959) ^ Math.imul(z, 57859)
  k = Math.imul(k ^ (k >>> 15), 0x2c1b3c6d)
  k = Math.imul(k ^ (k >>> 12), 0x297a2d39)
  return ((k ^ (k >>> 15)) >>> 0) / 2147483648 - 1
}
export function noise(x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z),
    a = x - i,
    b = z - j,
    t = a * a * (3 - 2 * a)
  return mix(mix(hash(i, j), hash(i + 1, j), t), mix(hash(i, j + 1), hash(i + 1, j + 1), t), b * b * (3 - 2 * b))
}

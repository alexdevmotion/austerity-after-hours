import { halfChannel, riverZ } from './city/riverPath.ts'

/** Road centre lines stop at 400 m. The outermost bank is below 489 m.
 * Leave a runout for a fast car crossing the beach before it submerges. */
export const perimeterLimit = 516

/** Signed metres past the waterline. The two terminal bridges span the
 * last dry section between the inner channel and the marshes. */
export function shoreDepth(x: number, z: number) {
  const dx = Math.abs(x) - 414,
    dz = Math.abs(z) - 414
  const square = Math.max(dx, dz)
  if (square < -16) return square - 49
  const turn = dx > 0 && dz > 0 ? Math.hypot(dx, dz) : square
  const bank =
    turn -
    49 -
    12.5 * Math.sin(x * 0.02 + z * 0.007) -
    7.1 * Math.sin(x * 0.008 - z * 0.022) -
    4 * Math.sin(x * 0.043 + z * 0.045 + 1.7) -
    1.4 * Math.sin(x * 0.086 - z * 0.064)
  if (z < 300 || z > 400 || Math.abs(x) < 400) return bank
  const reach = Math.abs(x) - 412.5
  const channel = Math.min(reach, halfChannel + Math.max(0, reach) * 0.15 - Math.abs(z - riverZ(x)))
  // Round off the corners where the two mouths meet the floodplain.
  const blend = Math.max(0, 9 - Math.abs(channel - bank))
  return Math.max(channel, bank) + (blend * blend) / 36
}

/** The old service track follows the bank. Boulevard ends taper into
 * crooked gravel turnoffs. Grass, tree roots and sheds leave both clear. */
export function trackDistance(x: number, z: number, depth = shoreDepth(x, z)) {
  const along = Math.max(Math.abs(x), Math.abs(z)) - 408
  const across = Math.abs(x) > Math.abs(z) ? z : x
  const slot = Math.max(-4, Math.min(4, Math.round(across / 100)))
  const turn = Math.sin(slot * 5 + Math.sign(x + z) * 2.4) * Math.max(0, along)
  const branch = Math.abs(across - slot * 100 + 0.28 * turn * Math.min(1, along / 21))
  const bank = depth + 14 + 2.4 * Math.sin(x * 0.053 - z * 0.042)
  return Math.min(Math.abs(bank), branch + Math.max(0, bank))
}

/** Fraction of loose material under a foot or wheel. The paved apron, the
 * two bridge decks and the water itself never throw dirt. */
export function looseGround(x: number, z: number) {
  const radius = Math.max(Math.abs(x), Math.abs(z))
  if (radius <= 410 || (z < 0 && Math.abs(x) < 93 && radius < 425)) return 0
  const depth = shoreDepth(x, z)
  if (depth > 0) return 0
  const trail = trackDistance(x, z, depth)
  const bank = Math.min(1, (radius - 410) / 7)
  return bank * (0.34 + 0.66 * Math.min(1, Math.max(0, (trail - 1.6) / 2.3)))
}

// One metre per texel, linearly interpolated. The atlas is only sampled on
// the outskirts. RG stores signed depth (-32 to 32 m) and distance from
// the nearest of the two kinds of dirt track (0 to 16 m).
export const terrainSize = 1024
let atlas: Uint8Array | undefined
export function terrainFields() {
  if (atlas) return atlas
  const field = new Uint8Array(terrainSize ** 2 * 2)
  const first = 0.5 - terrainSize / 2
  for (let j = 0; j < terrainSize; j++) {
    const z = j + first
    for (let i = 0; i < terrainSize; i++) {
      const x = i + first
      if (Math.max(Math.abs(x), Math.abs(z)) < 405) continue
      const depth = shoreDepth(x, z)
      const k = (j * terrainSize + i) * 2
      field[k] = Math.max(0, Math.min(255, Math.round(127.5 + depth * (255 / 64))))
      field[k + 1] = Math.min(255, Math.round(trackDistance(x, z, depth) * (255 / 16)))
    }
  }
  atlas = field
  return field
}

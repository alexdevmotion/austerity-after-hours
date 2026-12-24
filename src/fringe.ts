import { decodeRows } from './survey.ts'
import { resortDepth } from './litoral.ts'
import { deckEdge, inPass } from './carpati.ts'
import { nearestPass, terraces } from './carpati/terrain.ts'
import { halfChannel, riverZ } from './city/riverPath.ts'
import { borgoDeck, borgoDepth, nearestRoad, yardDistance, yards } from './borgo/terrain.ts'
import { surfaceAt } from './borgo/surface.ts'
import { inBorgo } from './borgo.ts'
import { apron, bridgeOffset, orbitalRadius, outerTrack, roadEdge } from './outer.ts'

/** The last beach stops before 1254 m. Leave room for a fast car to
 * clear the shingle and settle in the reservoir before a tow. */
export const perimeterLimit = 1296

/** Signed metres past the waterline. The two terminal bridges span the
 * last dry section between the inner channel and the marshes. */
function oldBank(x: number, z: number) {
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

function union(a: number, b: number) {
  const corner = Math.max(0, 6 - Math.abs(a - b))
  return Math.min(a, b) - (corner * corner) / 24
}

// Keep the old flooded gardens intact. Eight raised roads cross the
// intervening water and run into the new, rounded outer shoreline.
export function shoreDepth(x: number, z: number) {
  const a = Math.abs(x),
    b = Math.abs(z)
  const r = Math.max(a, b)
  if (r <= 405) return oldBank(x, z)
  if (x > 396 && z > 396) {
    // Smooth only the causeways into the existing quays. On the open
    // corner retain the full distance field for waves and wet sand.
    if (r > 796 && Math.min(a, b) > 502) return resortDepth(x, z)
    if (r > 572) return union(resortDepth(x, z), originalShore(x, z, a, b, r))
  }
  // The Borgo corner replaces the open water northeast of the quays.
  if (x > 396 && z < -396) {
    if (r > 796 && Math.min(a, b) > 502) return borgoDepth(x, z)
    if (r > 572) return union(borgoDepth(x, z), originalShore(x, z, a, b, r))
  }
  return originalShore(x, z, a, b, r)
}

function originalShore(x: number, z: number, a: number, b: number, r: number) {
  // Large open-water corners need no waves in the signed shore field.
  if (r > 796 && Math.min(a, b) > 502) return 32
  const aisle = Math.abs(Math.min(a, b) - bridgeOffset)
  if (r < 478 && aisle > 46) return oldBank(x, z)
  const bridge = Math.max(aisle - 10.75, 405 - r, r - 565)
  const d = orbitalRadius(a, b)
  const ripples = Math.sin(x * 0.045 + z * 0.032) * 2.8 + Math.cos(x * 0.087 - z * 0.059) * 1.4
  // The flooded church occupies a small inlet in the southern shore.
  const inlet = z > 0 ? Math.max(0, 1 - ((x + 51) / 87) ** 2) * 33 : 0
  const inside = 531 + 5.7 * Math.sin(x * 0.023 + z * 0.029) + ripples + inlet - d
  const outside = d - 748 + 7.1 * Math.sin(x * 0.013 + z * 0.03) + ripples
  const bank = Math.max(inside, outside)
  if (r > 695 && Math.min(a, b) < 503) {
    // Each island has two uninterrupted quays, rounded headlands and a
    // short shipping channel. Keep the port deep under the moored freighter.
    const u = Math.min(a, b)
    const outer = u - 356
    const front = (z > 695 ? 891 : 879) - r
    const rear = r - 1146
    const end = Math.max(front, rear)
    const shape = outer > 0 && end > 0 ? Math.sqrt(outer * outer + end * end) : Math.max(outer, end)
    const shore = shape - 94 + 7.5 * Math.sin(0.019 * x - 0.031 * z) + ripples
    const causeway = Math.max((z < -695 ? Math.min(u, aisle) : aisle) - 10.85, 695 - r, r - 833)
    return union(bank, union(shore, causeway))
  }
  if (r > 583) return bank
  return union(union(oldBank(x, z), bank), bridge)
}

/** The old service track follows the bank. Boulevard ends taper into
 * crooked gravel turnoffs. Grass, tree roots and sheds leave both clear. */
export function trackDistance(x: number, z: number, depth = shoreDepth(x, z)) {
  const r = Math.max(Math.abs(x), Math.abs(z))
  const outer = outerTrack(x, z)
  if (r > 490) return outer
  const along = r - 408
  const across = Math.abs(x) > Math.abs(z) ? z : x
  const slot = Math.max(-4, Math.min(4, Math.round(across / 100)))
  const turn = Math.sin(slot * 5 + Math.sign(x + z) * 2.4) * Math.max(0, along)
  const branch = Math.abs(across - slot * 100 + 0.28 * turn * Math.min(1, along / 21))
  const bank = (outer < 40 ? oldBank(x, z) : depth) + 14 + 2.4 * Math.sin(x * 0.053 - z * 0.042)
  return Math.min(outer, Math.abs(bank), branch + Math.max(0, bank))
}

/** Fraction of loose material under a foot or wheel. The paved apron, the
 * two bridge decks and the water itself never throw dirt. */
export function looseGround(x: number, z: number) {
  if (x < -395 && z < -395 && deckEdge(x, z) <= 0) return 0
  if (inPass({ x, z })) {
    const edge = nearestPass(x, z).distance - 5.8
    if (edge <= 0) return 0
    for (const p of turnouts) {
      const dx = x - p.x,
        dz = z - p.z,
        c = Math.cos(p.yaw),
        s = Math.sin(p.yaw)
      const depth = -s * dx - c * dz
      if (depth >= -11 && depth <= p.d && Math.abs(dx * c - dz * s) <= p.w * 0.5) return 0
    }
    return Math.min(1, edge / 2.4)
  }
  if (x > 395 && z < -395 && (borgoDeck(x, z) <= 0 || inBorgo({ x, z }))) return looseBorgo(x, z)
  const radius = Math.max(Math.abs(x), Math.abs(z))
  if (radius <= 410 || (z < 0 && Math.abs(x) < 93 && radius < 425)) return 0
  const depth = shoreDepth(x, z)
  if (depth > 0 || roadEdge(x, z) <= 2 || apron(x, z)) return 0
  const trail = trackDistance(x, z, depth)
  const bank = Math.min(1, (radius - 410) / 7)
  return bank * (0.34 + 0.66 * Math.min(1, Math.max(0, (trail - 1.6) / 2.3)))
}
const turnouts = Object.values(terraces)

/** Rolled gravel throws a little dirt. Only the forest floor is soft. */
function looseBorgo(x: number, z: number) {
  if (borgoDeck(x, z) <= 0) return 0
  const p = nearestRoad(x, z)
  const gravel = p.drive ? 0.3 : 0.26 * (1 - surfaceAt(p.s))
  const yard = Math.min(yardDistance(x, z, yards.inn), yardDistance(x, z, yards.gate))
  if (yard < 0) return 0.24
  const edge = p.distance - (p.drive ? 3.6 : 5.6)
  return gravel + (1 - gravel) * Math.min(1, Math.max(0, edge / 2.4))
}

// One metre per texel, linearly interpolated. The atlas is only sampled on
// the outskirts. RG stores signed depth (-32 to 32 m) and distance from
// the nearest of the two kinds of dirt track (0 to 16 m).
export const terrainSize = 2 * perimeterLimit
let atlas: Uint8Array | undefined

export const decodeSurvey = (response: Response) => decodeRows(response, terrainSize * 2, terrainSize)

let loading: Promise<void> | undefined
export function preloadTerrain(url: string) {
  if (atlas || typeof DecompressionStream === 'undefined') return
  return (loading ??= fetch(url)
    .then(decodeSurvey)
    .then((field) => {
      atlas ??= field
    })
    .catch(() => {
      // terrainFields() is also used directly by the editor and test tools.
      loading = undefined
    }))
}

export function terrainFields() {
  if (atlas) return atlas
  const field = new Uint8Array(terrainSize ** 2 * 2)
  const first = 0.5 - terrainSize / 2
  for (let j = 0; j < terrainSize; j++) {
    const z = j + first
    for (let i = 0; i < terrainSize; i++) {
      const x = i + first
      if (Math.max(Math.abs(x), Math.abs(z)) < 405) continue
      const k = (j * terrainSize + i) * 2
      if (
        (x < 0 || (z < 0 && x < 502)) &&
        Math.max(Math.abs(x), Math.abs(z)) > 796 &&
        Math.min(Math.abs(x), Math.abs(z)) > 502
      ) {
        field[k] = field[k + 1] = 255
        continue
      }
      const depth = shoreDepth(x, z)
      field[k] = Math.max(0, Math.min(255, Math.round(127.5 + depth * (255 / 64))))
      field[k + 1] = Math.min(255, Math.round(trackDistance(x, z, depth) * (255 / 16)))
    }
  }
  atlas = field
  return field
}

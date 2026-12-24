import { sector } from './outer-capital.ts'

// A metre grid shared by the road shader, simulation, and printed map.
// Four local strips keep a city-wide land-use mask under 1.5 MiB.
export const gardenWidth = 864,
  gardenDepth = 432,
  gardenFront = 800
export interface Garden {
  side: number
  u: number
  d: number
  w: number
  h: number
  radius: number
  seed: number
  density: number
}
function beds() {
  const plots: Garden[] = []
  function bed(side: number, u: number, d: number, w: number, h: number, r: number, density = 1) {
    plots.push({ side, u, d, w, h, radius: Math.min(r, w * 0.5, h * 0.5), seed: 120 + plots.length * 63, density })
  }
  for (const s of [-1, 1]) {
    // Kiseleff's long avenue has a treed cross-axis on either side of the arch.
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        bed(0, s * (97 + a * 42), 907 + b * 31, 74, 51, 14, 1.3)
      }
    bed(0, s * 34, 1047, 28, 84, 5, 0.44)
    bed(0, s * 76, 1044, 34, 81, 12, 1.16)
    bed(0, s * 144, 1024, 73, 36, 11, 0.82)
    bed(0, s * 137, 1121, 14, 22, 7, 0.2)
    // The palace courtyard stays open down the middle for a direct approach.
    bed(1, s * 37.2, 1025, 22, 45, 7, 0.23)
    bed(1, s * 64, 1044, 19, 78, 6, 0.83)
    bed(1, s * 128, 1051, 73, 73, 29, 0.97)
    bed(1, s * 139, 1140, 76, 59, 12, 1.44)
    bed(1, s * 94, 1151, 7, 42, 3, 1)
    // Small triangular wings of green around the two concert halls.
    for (const c of [-296, 292]) {
      bed(1, c + s * 39, 1021, 51, 32, 14, 0.86)
      bed(1, c + s * 63, 1094, 23, 82, 9, 1.74)
    }
    // Unirea's granite forecourt and the ring of planted traffic islands.
    bed(2, s * 28, 1019, 25, 24, 12, 0.21)
    bed(2, s * 72, 1025, 40, 25, 6, 0.74)
    bed(2, s * 143, 1069, 54, 94, 15, 1.32)
    bed(2, s * 94, 1154, 125, 24, 7, 0.78)
    // University Square and a garden on the hotel side of the theatre.
    bed(3, -104 + s * 48, 1036, 32, 55, 14, 0.85)
    bed(3, 82 + s * 57, 1025, 42, 32, 9, 0.78)
    bed(3, -104 + s * 57, 1123, 39, 88, 16, 1.4)
    bed(3, s * 376, 1097, 13, 137, 6, 1.27)
  }
  bed(3, -4, 1118, 46, 99, 19, 1.9)
  bed(3, 162, 1126, 32, 85, 11, 1.39)
  // Narrow perimeter gardens on the apartment frontages.
  for (let side = 0; side < 4; side++)
    for (const u of [-300, -100, 100, 300]) {
      if (side === 0 && Math.abs(u) < 150) continue
      if (side === 3 && u === -100) {
        bed(side, -157, 922, 32, 81, 7, 1.03)
        bed(side, -29, 888, 20, 78, 7, 0.67)
        bed(side, -97, 918, 84, 18, 6, 0.94)
        continue
      }
      if (side === 2 && u === -300) {
        bed(side, -300, 908, 162, 114, 12, 1.05)
        continue
      }
      for (const s of [-1, 1]) {
        bed(side, u + 70 * s, 911, 15, 99, 6, 1)
        bed(side, u + 34 * s, 907, 47, 24, 8, 0.95)
        bed(side, u + 33 * s, 966, 49, 10, 5, 0.59)
      }
    }
  for (const [side, u] of [
    [0, 300],
    [3, -300],
  ]) {
    for (const s of [-1, 1]) {
      // The gymnastics hall stands on the lawn at Universitate.
      if (!side) bed(side, u + 37 * s, 1090, 59, 59, 13, 1.03)
      bed(side, u + 57 * s, 1168, 37, 11, 6, 0.72)
    }
  }
  for (const u of [-300, 300]) {
    const s = u < 0 ? 0 : 2
    for (const j of [-1, 1]) bed(s, u + 61 * j, 1026, 23, 42, 8, 1.2)
  }
  return plots
}
export const gardens = beds()
let field: Uint8Array | undefined

export function gardenFields() {
  if (field) return field
  const pixels = new Uint8Array(gardenWidth * gardenDepth * 4)
  for (const { side, u, d, w, h, radius } of gardens) {
    const l = Math.floor(u - w / 2) - 1,
      r = Math.ceil(u + w / 2) + 1
    const a = Math.floor(d - h / 2) - 1,
      b = Math.ceil(d + h / 2) + 1
    for (let j = a; j <= b; j++)
      for (let i = l; i <= r; i++) {
        const x = Math.abs(i + 0.5 - u) - w * 0.5 + radius,
          z = Math.abs(j + 0.5 - d) - h * 0.5 + radius
        const delta = (x > 0 && z > 0 ? Math.sqrt(x * x + z * z) : Math.max(x, z)) - radius
        if (delta >= 1) continue
        const k = (side * gardenDepth + j - gardenFront) * gardenWidth + i + gardenWidth / 2
        pixels[k] = Math.max(pixels[k], delta < -1 ? 255 : Math.round((1 - delta) * 127.5))
      }
  }
  return (field = pixels)
}

export function lawn(x: number, z: number) {
  const r = Math.max(Math.abs(x), Math.abs(z))
  if (r < gardenFront || r >= gardenFront + gardenDepth || Math.min(Math.abs(x), Math.abs(z)) >= gardenWidth / 2)
    return false
  const side = sector(x, z)
  const u = side === 0 ? x : side === 1 ? -z : side === 2 ? -x : z
  const k = (side * gardenDepth + Math.floor(r) - gardenFront) * gardenWidth + Math.floor(u) + gardenWidth / 2
  return gardenFields()[k] > 127
}

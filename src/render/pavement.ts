import { seaAir } from '../life/weather.ts'
import { clamp, local, type Pose } from '../world.ts'
import { looseGround } from '../fringe.ts'
import { waterDepth } from '../water.ts'
import { fitment } from './fitment.ts'

// Keep CPU contact samples on the same repeating height field as the asphalt shader.
export const grainSize = 512
export const grainPixels = new Uint8Array(grainSize * grainSize * 4)
let seed = 72
for (let i = 0; i < grainPixels.length; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  grainPixels[i] = seed >>> 24
}

const mask = grainSize - 1
const green = (i: number, j: number) => grainPixels[4 * ((i & mask) + (j & mask) * grainSize) + 1]

function noise(x: number, z: number, scale: number) {
  const u = x * scale - 0.5,
    v = z * scale - 0.5
  const i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j
  const left = (1 - b) * green(i, j) + b * green(i, j + 1)
  const right = (1 - b) * green(i + 1, j) + b * green(i + 1, j + 1)
  return ((1 - a) * left + a * right) / 255
}

/** Match ground.ts including texel centres, negative street coordinates and smoothstep. */
export function puddle(x: number, z: number) {
  const below = noise(x, z, 0.24) * 0.79 + noise(x, z, 3.2) * 0.15 + noise(x, z, 13.8) * 0.06
  const t = clamp((below + 0.24 * (noise(x, z, 0.83) - 0.5) - 0.57) / 0.065, 0, 1)
  const air = seaAir(x, z)
  return t * t * (3 - 2 * t) * (1 - air * air * (3 - 2 * air))
}

// A leading wheel can already be in the water while the axle centre is dry.
// Negative means there is no ground contact. The wake owns this area.
export function wheelGround(x: number, z: number) {
  const loose = looseGround(x, z)
  return !loose && waterDepth(x, z) > 0 ? -1 : loose
}

export function surfaceWater(x: number, z: number, loose: number) {
  // Match the glaze on the beaten track (61%) and in the meadow (16%).
  return loose < 0 ? 1 : puddle(x, z) * (1 - 0.16 * Math.min(1, loose / 0.34) - 0.68 * loose)
}

export function roadSound(p: Pose, style: number, driving: boolean) {
  if (!driving) {
    const loose = wheelGround(p.x, p.z)
    return { water: surfaceWater(p.x, p.z, loose), pan: 0, loose: Math.max(0, loose) }
  }
  const tires = fitment[style]
  let water = 0,
    loose = 0,
    pan = 0
  for (let k = 0; k < 4; k++) {
    const sign = k % 2 ? 1 : -1
    const { x, z } = local(p, sign * tires.tread, k < 2 ? tires.rear : tires.front)
    const soil = wheelGround(x, z)
    const wet = surfaceWater(x, z, soil)
    water += wet
    loose += Math.max(0, soil)
    pan += sign * Math.max(wet, soil)
  }
  return { water: water * 0.25, pan: pan * 0.325, loose: loose * 0.25 }
}

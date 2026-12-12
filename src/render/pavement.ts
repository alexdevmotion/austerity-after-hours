import { clamp, local, type Pose } from '../world.ts'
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
  return t * t * (3 - 2 * t)
}

export function roadSound(p: Pose, style: number, driving: boolean) {
  if (!driving) return { water: puddle(p.x, p.z), pan: 0 }
  const tires = fitment[style]
  function side(x: number) {
    const a = local(p, x, tires.front),
      b = local(p, x, tires.rear)
    return (puddle(a.x, a.z) + puddle(b.x, b.z)) * 0.5
  }
  const left = side(-tires.tread),
    right = side(tires.tread)
  return { water: (left + right) * 0.5, pan: (right - left) * 0.65 }
}

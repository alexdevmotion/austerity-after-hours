import { passAt, tunnel } from '../carpati/terrain.ts'
import type { Simulation } from '../simulation.ts'
import { valley } from '../borgo.ts'
import { clamp } from '../world.ts'

export const wiperThreshold = 0.065

// Keep the snow line continuous across the garden, cart road and verge.
// The ground shader adds a few centimetres of noise to this boundary.
export function snowCover(x: number, z: number) {
  return clamp((4 - Math.max(Math.abs(x - 300) - 90, Math.abs(z - 1088) - 94)) / 10, 0, 1)
}

// A shower crosses the city in about two minutes. Keep one shared curve
// for the rain, audio, moving wipers and little rings in the puddles.
export function seaAir(x: number, z: number) {
  return clamp(Math.min(Math.min(x, z) - 456, x + z - 1321) / 104, 0, 1)
}
// Extended summer daylight fades over the two bridge approaches. The
// alpine climate still has passing showers and their moving cloud cover.
export function passSummer(x: number, z: number) {
  return clamp(Math.min(-x - 480, -z - 480, -x - z - 1335) / 165, 0, 1)
}
const mouth = passAt(tunnel.start),
  exit = passAt(tunnel.end)
export const coverTunnel = { x: mouth.x, start: mouth.z + 1, end: exit.z - 1, width: 8.4 }
export function tunnelCover({ x, z }: { x: number; z: number }) {
  const c = coverTunnel
  return clamp(Math.min(c.width - Math.abs(x - c.x), c.start - z, z - c.end) * 0.5, 0, 1)
}
export function rainfall(g: Simulation): number {
  const hour = g.life.hour
  const sunny = g.life.quick && hour >= 7 && hour <= 16 ? clamp(Math.min(hour - 7, 16 - hour) * 0.53, 0, 1) : 0
  const mass = 0.54 + 0.33 * Math.sin(g.time * 0.043 + 0.31) + 0.184 * Math.cos(g.time * 0.081 + 0.11)
  const cold = clamp(1.09 - 1.6 * g.life.winter, 0, 1)
  const shower = clamp((mass - 0.126) * 1.32, 0, 1)
  // October in the Bârgău hills: a drizzle that thins out, and never quite
  // leaves. The canopy drips on after the rest of the shower has crossed.
  const autumn = valley(g.player)
  return (
    autumn * (0.1 + 0.42 * shower) +
    (1 - autumn) * cold * (1 - tunnelCover(g.player)) * (1 - seaAir(g.player.x, g.player.z)) * (1 - sunny) * shower
  )
}

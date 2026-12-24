import { listed, list, wreckHull as h } from '../../city/litoral/hulls.ts'

type Triple = readonly [number, number, number]
const c = Math.cos(list),
  s = Math.sin(list)
/** From the ship's own frame, with the list, to the world. */
export function toWorld(x: number, y: number, z: number): [number, number, number] {
  const [u, v, w] = listed([x, y, z])
  return [h.x + h.c * u + h.s * w, v, h.z - h.s * u + h.c * w]
}
export function toShip(x: number, y: number, z: number): [number, number, number] {
  const dx = x - h.x,
    dz = z - h.z
  const w = h.s * dx + h.c * dz
  return [h.c * dx - h.s * dz, y * c + w * s, w * c - y * s]
}
/** A direction in plan. The list moves it by less than a tenth of a percent. */
export const turnAboard = (dx: number, dz: number): [number, number] => [h.c * dx - h.s * dz, h.s * dx + h.c * dz]
export const turnAshore = (u: number, v: number): [number, number] => [h.c * u + h.s * v, h.c * v - h.s * u]
/** Yaw in the world minus yaw aboard. */
export const heading = h.yaw
export type { Triple }

/** Contact centres for a 21 cm ball in the player's local frame, before
 * the simulation applies jump height and facing. The player faces −Z. */
export const VOLLEY_CONTACT = {
  serve: { x: 0.212, y: 1.99, z: -0.376 },
  swing: { x: 0.194, y: 1.373, z: -0.742 },
  dig: { x: 0, y: 0.81, z: -0.613 },
  spike: { x: 0.187, y: 1.961, z: -0.464 },
} as const

export const VOLLEY_HIT = 0.55
export type VolleyAction = 'ready' | keyof typeof VOLLEY_CONTACT

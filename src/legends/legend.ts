import type { Buttons } from '../controller/pad.ts'
import type { Form } from '../life/counters.ts'
import type { Life } from '../life/life.ts'
import type { Point } from '../world.ts'

/** Held keys. Mutable, so a controller can lean on it: see PlayerKeys. */
type Input = Set<string>
export const legendKeys = ['hagi', 'nadia', 'dracula'] as const
export type LegendKey = (typeof legendKeys)[number]

/** A set piece with one of the three guests. While `active`, the street is
 * frozen and the piece owns Ilie, the camera, the keys and the mouse.
 * Otherwise `roam` runs inside the normal street step. Nothing here may
 * touch the DOM or Three.js: tests drive these classes from Node. */
export interface Legend {
  readonly key: LegendKey
  readonly active: boolean
  /** Seconds played since the piece started. Added to the street clock for
   * cloth, crowds and grass, so the picture keeps moving. */
  readonly time: number
  /** Fixed 60 Hz step while active. */
  tick(keys: Input, dt: number): void
  /** Fixed 60 Hz step in the open world, also when Ilie is far away. */
  roam(dt: number): void
  /** A held key goes to the shared Input. Everything else is one press. */
  holds(code: string): boolean
  press(code: string): void
  release?(code: string): void
  /** Radians, after the player's sensitivity and inversion settings. */
  look?(yaw: number, pitch: number): void
  /** Primary mouse button. */
  trigger?(down: boolean): void
  /** One poll of the controller. Menu and B are handled before this. */
  pad(buttons: Buttons, keys: Input): void
  /** Counter pages, by the station's own id or one of `pages`. */
  readonly pages: readonly string[]
  page(id: string): Form
  /** Objective line in the open world, near this venue or pinned to it. */
  readonly status?: { label: string; title: string; hint: string }
  /** Under a roof: no rain, street wind or footprints. */
  indoors(p: Point): boolean
  /** X, Escape, or the B button. */
  cancel(): void
  reset(): void
}
export type LegendFactory = (life: Life) => Legend

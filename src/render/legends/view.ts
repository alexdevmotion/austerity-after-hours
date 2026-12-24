import type * as T from 'three'
import type { makePerson, PersonAction } from '../../models/people.ts'
import type { Simulation } from '../../simulation.ts'
import type { createCity } from '../../city.ts'
import type { Box, Pose } from '../../world.ts'

export type Performer = ReturnType<typeof makePerson>
export interface Stage {
  scene: T.Scene
  city: ReturnType<typeof createCity>
  /** 0 Performance, 1 Balanced, 2 Cinema. */
  quality: number
}
/** Everything drawn for one guest. Built once with the city. */
export interface LegendView {
  /** Street collision and camera obstacles, added before the first run. */
  readonly solids: readonly Box[]
  readonly overhangs: readonly T.Box3[]
  /** Every drawn frame, also from across the map: cull here. Return true
   * after adding new materials, so the renderer can compile them early. */
  update(g: Simulation, camera: T.PerspectiveCamera, detail: number, dusk: number): boolean | void
  /** Frame a running piece. The ordinary street camera has already run. */
  camera(g: Simulation, camera: T.PerspectiveCamera, hero: Performer, dt: number): void
  /** Ilie's root and pose while the piece owns him, y in metres above the
   * local ground. `yaw` faces −Z at zero. */
  hero(g: Simulation): { pose: Pose & { y: number }; speed?: number; action: Partial<PersonAction> } | undefined
  /** A scene of the piece's own, drawn instead of the street after the
   * actors have moved. It borrows Ilie's root and frames the camera. */
  room?(g: Simulation, camera: T.PerspectiveCamera, hero: Performer, dt: number): T.Scene | undefined
  /** The piece's own overlay inside #hud. Hide it unless it is active. */
  hud(g: Simulation, map: boolean): void
}

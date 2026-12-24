import type { CoatName } from '../coats.ts'
import type { BodySize } from '../wreckage.ts'

export type P3 = [number, number, number]
/** Point, direction out of the panel, direction up along it. */
export type Socket = [number, number, number, number, number, number, number, number, number]
export type Lamp = { at: P3; size: [number, number] }
/** Lower and upper edge of a pane on the centre line as [y, z], and its half width near both. */
export type Pane = { foot: [number, number]; head: [number, number]; low: number; high: number; corner: P3 }
type Point =
  'eye' | 'exhaust' | 'helm' | 'hinge_l' | 'hinge_r' | 'hinge_rl' | 'hinge_rr' | 'hinge_bonnet' | 'hinge_boot'
type Fitting = 'aerial' | 'wiper_l' | 'wiper_r' | 'lamp_f_l' | 'lamp_f_r' | 'lamp_r_l' | 'lamp_r_r'
type Mount =
  | 'badge_front'
  | 'badge_rear'
  | 'plate_front'
  | 'plate_rear'
  | 'script_rear_l'
  | 'script_rear_r'
  | 'script_side_l'
  | 'script_side_r'
  | 'hub_badge'

/** What the simulation, the cockpit and the emblems need to know about a body
 * before its GLB has arrived. Written by scripts/vehicles/bake. Car space. */
export type Card = {
  /** Width, height and length without door mirrors. */
  size: P3
  /** Foremost and rearmost point. */
  ends: [number, number]
  hub: { front: P3; rear: P3; rear2?: number }
  wheel: number
  sockets: Partial<Record<Point | Fitting, P3> & Record<Mount, Socket>>
  lamps: { frontLeft?: Lamp; frontRight?: Lamp; rearLeft?: Lamp; rearRight?: Lamp }
  screen?: Pane
  back?: Pane
  side?: Pane
  /** Faces of the door mirrors: centre, half width, half height, direction. */
  mirrors?: Partial<Record<'l' | 'r', { at: P3; size: [number, number]; out: P3 }>>
  /** Colours of the cabin as its maker chose them. */
  tones: Partial<Record<CoatName, string>>
  /** Has a folding top in both positions. */
  hood: boolean
  triangles: { near: number; street: number; far: number }
  bytes: { near: number; street: number }
}

const sizes = new WeakMap<P3, BodySize>()
/** What damage needs to know about a measured body. */
export function sizeOf({ size, hub, lamps, screen, side }: Card): BodySize {
  let s = sizes.get(size)
  if (!s)
    sizes.set(
      size,
      (s = {
        w: size[0],
        height: size[1],
        d: size[2],
        wheelbase: hub.rear[2] - hub.front[2],
        axle: hub.front[2],
        lamp: lamps.frontRight?.at[1],
        dash: screen?.foot[1],
        belt: side?.foot[0],
      })
    )
  return s
}

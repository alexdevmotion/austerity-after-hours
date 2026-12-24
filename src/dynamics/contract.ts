/** Shared by the simulation, the renderer, the HUD and the save file. Car space
 * throughout: metres, −Z forward, +X to the right, y = 0 at the road. */

/** One lasting blow to a body. A vehicle remembers its worst few. */
export type Hit = {
  /** Centre of the contact on the undamaged body. */
  x: number
  y: number
  z: number
  /** Unit direction in which the metal was pushed. */
  dx: number
  dz: number
  /** Permanent crush at the centre, metres. */
  crush: number
  /** Reach of the dent, metres. */
  radius: number
  /** 0 a square blow, 1 pure rubbing along a wall or another car. */
  scrape: number
}
export const hitLimit = 6

/** Totals by side, 0 to 1. The HUD, repairs, old saves and the handling read
 * these. `hits` places the same damage on the metal and may be absent. */
export type Wounds = {
  front: number
  rear: number
  left: number
  right: number
  hits?: readonly Hit[]
}

export type Surface = 'asphalt' | 'cobble' | 'gravel' | 'grass' | 'mud' | 'snow' | 'rail'

/** Wheels are always ordered front left, front right, rear left, rear right. A
 * truck's second rear axle follows its first. */
export type WheelState = {
  /** Metres from the static ride height. Positive is bump. */
  compression: number
  /** Newtons on the road. */
  load: number
  /** Share of the available grip in use. Above 1 the tyre slides. */
  slip: number
  /** Metres per second of tread over road, along and across the wheel. */
  slideX: number
  slideZ: number
  /** Radians turned so far and radians per second. */
  spin: number
  rate: number
  steer: number
  grounded: boolean
  surface: Surface
  /** Water under the tread, 0 to 1. */
  wet: number
  flat: boolean
}

/** Attitude of the sprung body relative to its resting stance. Positive heave
 * is up, positive pitch lifts the nose, positive roll drops the right side. */
export type ChassisState = {
  heave: number
  pitch: number
  roll: number
  wheels: WheelState[]
}

export type Struck = 'car' | 'truck' | 'wall' | 'pole' | 'tree' | 'rock' | 'rail' | 'kerb' | 'prop' | 'person'

/** Announced once per blow, for sparks, fragments, sound, rumble and camera. */
export type Crash = {
  x: number
  y: number
  z: number
  /** Unit normal of the surface that was struck, world space. */
  nx: number
  nz: number
  /** Joules absorbed, and closing and sliding speed at the contact, m/s. */
  energy: number
  closing: number
  sliding: number
  struck: Struck
  /** The player's own car took part. */
  own: boolean
}

import type * as T from 'three'
import type { Footwork } from '../footwork.ts'
import type { PersonAction } from '../people.ts'
import type { Limb, Solver } from '../summer/play.ts'

/** A guest built on a body from the shipped cast. */
export interface Kit {
  /** File name in src/models/people, without the extension. */
  body: 'alex' | 'ana' | 'anton' | 'commuter' | 'doru' | 'ema' | 'mara' | 'nicu' | 'vera' | 'worker'
  /** Multiplies the body's own height and breadth. */
  height?: number
  width?: number
  /** Called once with the cloned body. Cut, recolour or add skinned layers
   * here: buffers and materials are shared with the crowd, so clone before
   * changing one. The returned function runs after each pose. */
  dress?(parts: {
    root: T.Group
    actor: T.Object3D
    near: T.SkinnedMesh
    far?: T.SkinnedMesh
    /** Tiling cloth, dirt and thread texture used by every garment. */
    weave: T.Texture
  }): void | ((time: number, action: PersonAction) => void)
}

/** Pose an actor by hand. Runs on top of the resting pose in place of the
 * whole locomotion and gesture stack. The rig faces +Z, its left is +X, and
 * targets are in unscaled actor space with the soles at y = 0. */
export type Choreography = (stage: {
  actor: T.Object3D
  /** 0 is left and 1 is right. arm: upper, fore, hand. leg: thigh, shin, foot. */
  limbs: Limb[]
  /** Two-link solver. Set point and pole (and foot, to orient the end joint). */
  solver: Solver
  /** Use this for every joint you rotate: it is restored on the next frame. */
  bone(name: string): T.Object3D
  time: number
  gait: Footwork
}) => void

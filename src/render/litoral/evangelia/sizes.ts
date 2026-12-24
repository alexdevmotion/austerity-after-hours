import { level } from '../../../litoral/epava/plan.ts'

/** Top of the engine casing on the boat deck. */
export const boat = { floor: level.boat, top: level.boat + 2.16 } as const
/** World height of the still water inside her. */
export const bilge = 0.27

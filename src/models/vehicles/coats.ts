/** What a vehicle surface is made of. The per-vertex attribute `finish` carries
 * one of these numbers and `enamel.ts` turns it into light. This file has no
 * dependencies, so the Blender bake can read it as well.
 *
 * How `finish` is encoded:
 *   n            a fixed part of the body
 *   -2 - n       the same surface on a wheel baked into a body: it steers, spins
 *                and stays on the road while the body rolls (`onWheel`)
 *   n + 8        spokes of a separate wheel, blurred by its speed (`spoke`)
 *   -0.5 - n/4   an interior piece that hides in first person (`parked`), for
 *                n below 1.7 only
 *   -1, -1.25    left and right wiper, swept by the shader (`wiper`)
 * Store it with a step of 0.005 or finer. Never interpolate two materials
 * across one triangle: split the vertices where the material changes.
 *
 * Vertex colour is the linear base colour times baked ambient occlusion. On
 * `paint` and `paint2` leave the base white, so that the colour is occlusion
 * alone. The car's own colours come from `makeEnamel(...).paint` and `.paint2`,
 * which start white, `.flake` (0 solid, 1 metallic) and `.age` (0 new, 1 a
 * street car of fifteen winters). */
export type Coat = {
  /** Value of the `finish` attribute. */
  finish: number
  /** sRGB base colour for masters that arrive without one. */
  color: number
  /** Perceived roughness, 0 to 1, as the shader treats it. Use it in previews. */
  roughness: number
  metal: boolean
}
const coat = (finish: number, color: number, roughness: number, metal = false): Coat => ({
  finish,
  color,
  roughness,
  metal,
})

export const coats = {
  // Bodywork
  paint: coat(6.5, 0xffffff, 0.16),
  paint2: coat(6.625, 0xffffff, 0.16),
  chrome: coat(0.56, 0xc6cbcd, 0.08, true),
  steel: coat(5.375, 0x8d9293, 0.38, true),
  black: coat(5.125, 0x1b1c1e, 0.55),
  rubber: coat(5.25, 0x121315, 0.62),
  plate: coat(6, 0xe9e7df, 0.34),
  under: coat(5.75, 0x17171a, 0.92),
  engine: coat(5.875, 0x4b4e50, 0.58),
  canvas: coat(1.2, 0x1f2022, 0.88),
  // Wheels, used through `onWheel` or on a separate wheel as they are
  tyre: coat(5, 0x151617, 0.78),
  rim: coat(5.5, 0xb4b8b9, 0.34, true),
  // Glass and lamps
  glass: coat(0.81, 0x233640, 0.03),
  /** Drawn with the body, not with the glass: the shader builds bowl and bulb
   * around `makeEnamel(...).lamps` (x, y of a front lamp, x, y of a tail lamp). */
  lens_head: coat(3, 0xf4f1e6, 0.08),
  lens_tail: coat(2, 0xb3100b, 0.12),
  lens_turn: coat(2.3, 0xe5760f, 0.12),
  lens_reverse: coat(2.625, 0xe9e8e2, 0.12),
  reflector: coat(5.625, 0xdfe2e2, 0.12, true),
  // Cabin
  cloth: coat(1, 0x4a4238, 0.95),
  vinyl: coat(1.04, 0x2a2420, 0.52),
  dash: coat(1.08, 0x1b1b1d, 0.6),
  carpet: coat(1.12, 0x232120, 0.98),
  wood: coat(1.16, 0x5b3519, 0.3),
  // Not in the masters: for emblems, scripts and hub badges
  enamel: coat(6.125, 0xa01512, 0.1),
  aluminium: coat(6.25, 0xb9bcbd, 0.26, true),
  /** A rear window with heating wires, for the few cars that had one. */
  heated: coat(0.87, 0x233640, 0.03),
} as const satisfies Record<string, Coat>

export type CoatName = keyof typeof coats
/** The materials a master may use, in the order of masters.md. */
export const masterMaterials = [
  'paint',
  'paint2',
  'chrome',
  'steel',
  'black',
  'rubber',
  'tyre',
  'rim',
  'glass',
  'lens_head',
  'lens_tail',
  'lens_turn',
  'lens_reverse',
  'reflector',
  'cloth',
  'vinyl',
  'dash',
  'carpet',
  'plate',
  'under',
  'engine',
  'canvas',
  'wood',
] as const satisfies readonly CoatName[]

/** Bodies built in code still use these, with the colour of the car in their
 * vertices: 0 to 0.126 is matt, 0.13 to 0.46 enamel, 0.46 to 0.69 bright metal. */
export const legacy = { matt: 0.08, paint: 0.28, trim: 0.56, glass: 0.81, tail: 2, turn: 2.3, head: 3, beacon: 4 }

export const onWheel = (finish: number) => -2 - finish
export const spoke = (finish: number) => finish + 8
export const wiper = { left: -1, right: -1.25 }

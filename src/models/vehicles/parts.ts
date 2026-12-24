/** Every body is one mesh per material class. The `part` attribute says which
 * panel a vertex belongs to, so a struck car can fold its bonnet, drop a bumper
 * or lose a lamp without another draw. Bodies built in code leave it at 0. */
export const parts = {
  body: 0,
  bonnet: 1,
  boot: 2,
  bumperFront: 3,
  bumperRear: 4,
  doorLeft: 5,
  doorRight: 6,
  doorRearLeft: 7,
  doorRearRight: 8,
  headlampLeft: 9,
  headlampRight: 10,
  tailLeft: 11,
  tailRight: 12,
  windscreen: 13,
  rearWindow: 14,
  glassLeft: 15,
  glassRight: 16,
  mirrorLeft: 17,
  mirrorRight: 18,
  bay: 19,
  interior: 20,
  under: 21,
  top: 22,
  badge: 23,
  grille: 24,
} as const
export type Part = (typeof parts)[keyof typeof parts]
/** Hinge lines in car space that a panel swings about, when the body has them. */
export type Hinges = Partial<Record<'bonnet' | 'boot' | 'doorLeft' | 'doorRight', [number, number, number]>>

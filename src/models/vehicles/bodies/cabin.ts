import { black, iron, mix, type Coach } from '../fabrication.ts'
import type { Profile } from '../profiles.ts'
import type { MirrorFace } from '../mirrors.ts'
import type { Card } from './card.ts'

/** The profile that the instrumented cockpit builds on, moved to the measured
 * glass and flanks. Dials, colours and seats stay those of the model. */
export function fitCabin(p: Profile, card: Card): Profile {
  const { screen, back, side } = card
  if (!screen) return p
  return {
    ...p,
    frontGlass: screen.foot[1],
    header: screen.head[1],
    eave: screen.head[0],
    back: back?.head[1] ?? p.back,
    roofHalf: screen.high,
    wide: (side?.low ?? p.wide) + 0.035,
    belt: () => screen.foot[0],
  }
}

/** Headlining, sun visors and grab rails under the measured roof. The shell
 * itself shows its painted pillars, as these cars did. */
export function lineCabin(f: Coach, card: Card, cloth: number) {
  const { screen, back, side, size } = card
  if (!screen || card.hood) return
  const tail = back ?? { head: [screen.head[0], screen.head[1] + 1.3], high: screen.high }
  const front = screen.head[1] + 0.015,
    end = tail.head[1] - 0.02
  const half = Math.min(screen.high + 0.05, side?.high ?? 9) - 0.02,
    gutter = Math.max(side?.head[0] ?? 0, screen.head[0] - 0.02) + 0.012
  const crown = size[1] - 0.045
  f.grid(
    cloth,
    12,
    8,
    (u, v) => {
      const x = 2 * u - 1,
        arch = 1 - x ** 4
      const ends = mix(screen.head[0], tail.head[0], v) + 0.004
      const middle = Math.min(crown, ends + (crown - Math.min(ends, crown)) * Math.sin(v * Math.PI) ** 0.6)
      return [
        half * x,
        mix(Math.min(gutter, middle), middle, arch) - 0.004,
        mix(front - 0.02 * arch + 0.05 * x * x, end, v),
      ]
    },
    0.012,
    (u, v) => 0.5 + 0.5 * Math.sin(u * Math.PI) ** 0.35 * Math.sin(v * Math.PI) ** 0.15
  )
  for (const s of [-1, 1]) {
    const x = s * half * 0.5,
      y = screen.head[0] + 0.005
    f.bezel(cloth, x, y, front + 0.012, half * 0.78, 0.021, 0.135, 0.01, 0.021)
    f.rod(
      iron,
      [x - s * half * 0.36, y + 0.008, front + 0.01],
      [x + s * half * 0.36, y + 0.008, front + 0.01],
      0.004,
      7,
      0.14
    )
    for (const e of [-1, 1])
      f.ball(black, x + e * half * 0.36, y + 0.01, front + 0.01, 0.008, 0.008, 0.008, 6, 0.07)
  }
}

/** Where the rear view appears in the door mirrors. */
export const mirrorFaces = (card: Card): MirrorFace[] =>
  ([-1, 1] as const).flatMap((s) => {
    const face = card.mirrors?.[s < 0 ? 'l' : 'r']
    return face ? [{ s, ...face, at: [...face.at] }] : []
  })

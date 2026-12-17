import { MathUtils, type Matrix4 } from 'three'
import { skin, type Pattern } from '../boxing/cut.ts'
import type { Forms, P } from '../forms.ts'

export function bareFoot(p: Pattern, side: string, a: number, sole: Matrix4) {
  const {
    f,
    colour: { complexion },
  } = p
  const sign = side === 'Left' ? 1 : -1
  p.use(side + 'Foot', side + 'Leg', (v) => MathUtils.smoothstep(v.y, -0.038, 0.052), sole)
  f.loft(
    complexion,
    0,
    [
      [-0.077, 0.042 * a, 0.092 * a, 0.046 * a, 0.69],
      [-0.071, 0.048 * a, 0.108 * a, 0.051 * a, 0.907],
      [-0.055, 0.052 * a, 0.113 * a, 0.055 * a],
      [-0.046, 0.048 * a, 0.107 * a, 0.052 * a],
      [-0.033, 0.043 * a, 0.077 * a, 0.024 * a],
      [-0.019, 0.039 * a, 0.056 * a, 0.009 * a],
      [0.006, 0.034 * a, 0.042 * a, 0, 0.938],
      [0.021, 0.031 * a, 0.032 * a, -0.004, 0.814],
    ],
    14,
    0.863,
    skin
  )
  for (let i = 0; i < 5; i++) {
    const width = i === 0 ? 0.014 : 0.011 - i * 0.00047
    f.ball(
      complexion,
      sign * (0.018 * i - 0.032) * a,
      -0.06,
      (0.162 - 0.002 * i * i) * a,
      width * a,
      width,
      0.028 * a,
      7,
      skin
    )
  }
}

const amber = 0xe95519,
  fire = 0xc2340a,
  cream = 0xffe6b5,
  tape = 0x20364d
const { lerp, smoothstep: smooth } = MathUtils
type Torso = (rad: number, y: number, offset?: number) => P

/** Padded canvas panels straddle the shoulders. The two webbing belts
 * use the same torso surface so the buckles travel with the ribcage. */
export function lifeVest(f: Forms, body: Torso, h: number, low: number) {
  const bottom = low + 0.048
  const half = (t: number) => lerp(1.472, 0.745, smooth(t, 0.54, 1))
  const inset = (t: number) => 0.047 + 0.311 * smooth(t, 0.66, 0.97)
  const place = (s: number, u: number, t: number, rear: boolean, lift = 0): P => {
    const angle = lerp(rear ? 0 : inset(t), half(t), u)
    const y = lerp(bottom, h * (0.951 - 0.053 * u), t)
    const seam = 0.021 * Math.sin(Math.PI * u) ** 0.7 * (0.883 + 0.117 * Math.cos(21.3 * t))
    return body(s * (rear ? Math.PI - angle : angle), y, 0.032 + seam + lift)
  }
  for (const s of [-1, 1]) {
    for (const rear of [false, true]) {
      const at = (u: number, t: number, lift = 0) => place(s, u, t, rear, lift)
      f.patch(
        amber,
        10,
        14,
        (i, j) => at(i / 10, j / 14),
        0.116,
        (i, j) => 0.87 + 0.116 * Math.sin((i * Math.PI) / 10) + 0.041 * Math.cos(j * 2.23)
      )
      for (const u of [0, 1]) {
        if (u === 0 && rear) continue
        f.patch(fire, 1, 14, (i, j) => at(u, j / 14, i ? 0 : -0.029), 0.121)
        for (let j = 0; j < 14; j++) f.rod(0xf78229, at(u, j / 14), at(u, (j + 1) / 14), 0.0042, 6, 0.067)
      }
      f.patch(fire, 10, 1, (i, j) => at(i / 10, 0, j ? 0 : -0.037), 0.096)
      f.patch(cream, 4, 1, (i, j) => at(0.173 + i * 0.126, 0.796 + 0.069 * j, 0.003), 0.138)
      for (const t of [0.128, 0.463]) {
        f.patch(tape, 10, 2, (i, j) => at(i / 10, t + j * 0.048, 0.006), 0.109)
        f.patch(0x536559, 10, 1, (i, j) => at(i / 10, t + 0.063 + j * 0.011, 0.007), 0.112)
      }
    }
    f.patch(
      amber,
      8,
      7,
      (i, j) => {
        const u = i / 8,
          v = j / 7
        const a = place(s, u, 1, false),
          b = place(s, u, 1, true)
        return [lerp(a[0], b[0], v), a[1] + 0.017 * Math.sin(Math.PI * v), lerp(a[2], b[2], v)]
      },
      0.083
    )
    for (const t of [0.128, 0.463]) {
      f.patch(
        tape,
        4,
        2,
        (i, j) => {
          const u = i / 4
          const a = place(s, 1, t + 0.048 * j, false, 0.006),
            b = place(s, 1, t + 0.048 * j, true, 0.006)
          return [a[0] + s * 0.005 * Math.sin(Math.PI * u), a[1], lerp(a[2], b[2], u)]
        },
        0.098
      )
    }
  }
  for (const t of [0.177, 0.51]) {
    const [, y, z] = place(1, 0, t, false, 0.012)
    f.box(0x192331, 0, y, z, 0.075, 0.039, 0.013, 0.082)
    f.box(0xd7ae69, 0, y, z + 0.009, 0.05, 0.031, 0.009, 0.438)
    f.box(tape, 0, y, z + 0.016, 0.034, 0.017, 0.007, 0.117)
  }
}

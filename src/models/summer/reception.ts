import { MathUtils } from 'three'
import { stitch, type Pattern } from '../boxing/cut.ts'
import type { Forms, P } from '../forms.ts'

const white = 0xfff5dc,
  navy = 0x203965,
  gold = 0xe6b34f
type Cloth = (x: number, y: number, offset?: number) => number

/** Nadia's square sailor collar folds over the shoulders, with one dark
 * line of piping carried to the point where it meets the neckerchief. */
export function reception(p: Pattern, front: Cloth, back: Cloth, h: number) {
  const { f } = p
  const { lerp } = MathUtils
  const y = h * 0.692
  for (const s of [-1, 1]) {
    for (const dir of [1, -1]) {
      const pt = (u: number, v: number): P => {
        const w = u / 7,
          t = v / 8
        const base = dir === 1 ? lerp(y - 0.042, y - 0.013, w) : 0.138
        const x = s * lerp(dir === 1 ? lerp(0.004, 0.072, t) : 0, lerp(0.073, 0.131, t), w)
        const height = lerp(base, h * lerp(0.967, 0.873, w), t)
        return [x, height, (dir === 1 ? front : back)(x, height, 0.009)]
      }
      f.patch(white, 7, 8, pt, 0.052, (_, j) => 1 - j * 0.009)
      for (let j = 0; j < 8; j++) {
        f.rod(navy, pt(6.45, j), pt(6.45, j + 1), 0.0023, 5, 0.052)
        if (j < 7) f.rod(navy, pt(j, 0.81), pt(j + 1, 0.81), 0.0021, 5, 0.052)
      }
    }
    const tie = (u: number, v: number): P => {
      const w = u / 3,
        t = v / 8
      const x = s * lerp(0.006 + w * 0.013, 0.045 + w * 0.029, t)
      const height = lerp(y - 0.032, h * (0.961 - 0.014 * w), t)
      return [x, height, front(x, height, 0.021 + 0.005 * Math.sin(w * Math.PI))]
    }
    f.patch(navy, 3, 8, tie, 0.114, (i, j) => 0.86 + 0.25 * Math.sin(i * 0.922 + j * 0.167))
    for (let i = 0; i < 8; i++) f.rod(0x739ab8, tie(0.6, i), tie(0.6, i + 1), 0.0014, 5, 0.06)
    const tail = (u: number, v: number): P => {
      const width = u / 4 - 0.5,
        t = v / 6
      const x = s * lerp(0.009, 0.051, t) + width * (0.024 + 0.013 * t)
      const height = y - 0.025 - lerp(0, s < 0 ? 0.111 : 0.073, t) + 0.024 * width * t
      return [x, height, front(x, height, 0.03 + 0.011 * Math.cos(width * 4 + t))]
    }
    f.patch(navy, 4, 6, tail, 0.108, (i, j) => 0.917 + 0.124 * Math.sin(i * 0.84 + j * 0.17))
    for (let i = 0; i < 4; i++) f.rod(gold, tail(i, 5.51), tail(i + 1, 5.51), 0.00146, 5, 0.066)
  }
  const knot = y - 0.02
  f.ball(navy, 0, knot, front(0, knot, 0.031), 0.024, 0.019, 0.016, 14, 0.118)
  f.ball(gold, 0, knot, front(0, knot, 0.047), 0.006, 0.005, 0.003, 8, 0.417)
  for (const t of [0.038, -0.012, -0.062, -0.112]) {
    const z = front(0, t, 0.007)
    f.rod(white, [0, t, z - 0.007], [0, t, z], 0.0058, 9, 0.206)
  }
  const x = 0.091,
    level = 0.079
  const panel = (width: number, half: number, depth: number, colour: number) => {
    f.patch(
      colour,
      8,
      2,
      (i, j) => {
        const u = x + (i / 4 - 1) * width,
          v = level + (j - 1) * half
        return [u, v, front(u, v, depth)]
      },
      0.089
    )
  }
  panel(0.045, 0.018, 0.009, gold)
  panel(0.043, 0.016, 0.013, navy)
  stitch(f, 'BTT', white, 0.066, level, (u, v) => front(u, v, 0.018), false, x - 0.003)
  for (let i = 0; i < 3; i++) {
    const u = x - 0.014 + i * 0.022
    const v = level - 0.009
    f.ball(white, u, v, front(u, v, 0.018), 0.00156, 0.00156, 0.0016, 7)
  }
}

/** Folded ticket booklet held with its short edge toward the guest. */
export function holidayPass(f: Forms) {
  const paper = 0xffe6ae,
    water = 0x227c9a
  f.box(navy, 0, 0.001, 0, 0.142, 0.004, 0.102)
  f.box(paper, 0.002, 0.006, 0.001, 0.137, 0.007, 0.101)
  f.box(0xffefd2, 0.002, 0.011, 0.002, 0.14, 0.003, 0.101)
  f.box(water, -0.003, 0.013, 0.043, 0.125, 0.001, 0.008)
  f.box(navy, -0.034, 0.013, -0.009, 0.055, 0.001, 0.031)
  for (let i = 0; i < 4; i++) f.box(0x736144, 0.035, 0.013, 0.021 - i * 0.012, 0.054, 0.001, 0.0019)
  f.rod(gold, [-0.031, 0.013, -0.004], [-0.031, 0.015, -0.004], 0.011, 12, 0.091)
  f.box(water, -0.032, 0.015, 0.006, 0.054, 0.001, 0.007)
  f.box(0xa7352d, 0.029, 0.014, -0.033, 0.036, 0.001, 0.009)
}

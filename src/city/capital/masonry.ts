import { Batch, surface, type Vec } from '../batch.ts'
import { local, type Pose } from '../../world.ts'
import { sectorPoint } from '../../outer-capital.ts'
import { ashlar, bronze, detail, entrance } from './skin.ts'

export const ivory = 0xe6d6b3,
  bone = 0xb9a98e,
  bronzeTrim = 0x886345,
  slate = 0x424340,
  glass = 0x283741
export const red = 0x973432,
  gold = 0xefbc59,
  white = 0xece7d7
export type Architecture = (name: string, draw: (g: Batch, near: boolean) => void, range?: number) => void

export function site(side: number, u: number, d: number, angle = 0): Pose {
  return { ...sectorPoint(side, u, d), yaw: (side * Math.PI) / 2 + angle }
}

export function face(g: Batch, origin: Pose, x = 0, z = 0, turn = 0) {
  const p = local(origin, x, z)
  return g.frame(p.x, p.z, origin.yaw + turn)
}

export function portal(g: Batch, x: number, y: number, z: number, w: number, h: number, modern = false) {
  const shade = modern ? slate : bronzeTrim
  g.panel(x, y, z, w, h, modern ? entrance : bronze)
  for (const s of [-1, 1]) g.box(x + w * s * 0.5, y, z + 0.08, 0.14, h, 0.2, shade)
  g.box(x, y + h * 0.5, z + 0.1, w + 0.3, 0.17, 0.24, shade, true)
  g.box(x, y - h * 0.5 + 0.054, z + 0.11, w + 0.3, 0.11, 0.34, bone)
}

export function casement(
  g: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  i: number,
  modern = false,
  finish: number = surface.canvas
) {
  // A fixed mixture of curtains, lit rooms and plain glass prevents a
  // second version of the same window on consecutive storeys.
  const roll = Math.abs((i * 69 + Math.floor(x * 16.8) + Math.floor(y * 4.27) + finish - surface.canvas) % 23)
  const ink = modern
    ? roll < 3
      ? 7
      : roll < 7
        ? 6
        : roll % 2
          ? 5
          : 4
    : roll < 3
      ? 2
      : roll < 6
        ? 3
        : roll % 3
          ? 0
          : 1
  const wall = g.surface
  g.surface = finish
  g.panel(x, y, z, w, h, detail(ink))
  g.surface = wall
}

// Recessed vault, with a continuous wall over the round head. The
// spring lines are open and can be supported by piers or free columns.
export function vault(
  g: Batch,
  x: number,
  spring: number,
  z: number,
  r: number,
  cap: number,
  d: number,
  tint: number,
  near: boolean
) {
  const n = near ? 12 : 6
  const p = (j: number, radius: number, front: number): Vec => [
    x + radius * Math.cos((j * Math.PI) / n),
    spring + radius * Math.sin((j * Math.PI) / n),
    front,
  ]
  const top = (j: number, front: number): Vec => [p(j, r, front)[0], cap, front]
  for (let i = 0; i < n; i++) {
    g.quad(p(i + 1, r, z), p(i, r, z), top(i, z), top(i + 1, z), tint)
    if (!near) continue
    g.quad(p(i, r, z - d), p(i + 1, r, z - d), p(i + 1, r, z), p(i, r, z), tint, undefined, 0.55)
    g.quad(p(i, r, z - d), p(i + 1, r, z - d), top(i + 1, z - d), top(i, z - d), tint, undefined, 0.7)
    const s = i === Math.floor(n / 2) ? 1.21 : 1
    const radius = r + Math.min(0.34, r * 0.16) * s
    g.quad(
      p(i + 1, r, z + 0.045),
      p(i, r, z + 0.045),
      p(i, radius, z + 0.045),
      p(i + 1, radius, z + 0.045),
      tint,
      undefined,
      i % 2 ? 0.82 : 1.04
    )
  }
}

export function stairs(g: Batch, w: number, z: number, count: number, landing = 3) {
  const rise = 0.141,
    run = 0.5
  g.solid(0, z + landing * 0.5, w, landing, count * rise, 'stair')
  g.box(0, count * rise * 0.5, z + landing * 0.5, w, count * rise, landing, bone)
  for (let i = 1; i <= count; i++) {
    const h = i * rise,
      v = z + landing + (count - i + 0.5) * run
    g.box(0, h * 0.5, v, w, h, run, bone)
    g.solid(0, v, w, run, h, 'stair')
    g.box(0, h - 0.028, v + run * 0.49, w + 0.07, 0.056, 0.067, ivory, true)
  }
}

export function plinth(g: Batch, w: number, h: number, d: number, tint: number, near: boolean) {
  g.solid(0, 0, w, d, h)
  g.pool(0, 1.3, w + 24, d + 22)
  g.box(0, h * 0.5, 0, w, h, d, tint)
  g.box(0, h - 0.19, 0, w + 0.94, 0.44, d + 1.02, bone, true)
  if (near) {
    // Granite, where the snow lies and the boots knock.
    const wall = g.surface
    g.surface = surface.terrazzo
    g.box(0, 0.51, 0, w + 0.6, 1.02, d + 0.6, 0x85817a)
    g.surface = wall
    g.box(0, h + 0.075, 0, w + 1.54, 0.11, d + 1.58, ivory, true)
    g.box(0, h - 0.82, 0, w + 0.57, 0.17, d + 0.62, ivory, true)
  }
}

// Low relief appears in the sun, even on a broad wall away from the
// street. Repeat the texture per bay so masonry joints retain their scale.
export function dressed(g: Batch, width: number, height: number, z: number, tint: number) {
  const n = Math.ceil(width / 12)
  g.surface = surface.canvas
  for (let j = 0; j < n; j++)
    g.panel(width * ((j + 0.5) / n - 0.5), height * 0.5, z, width / n, height, ashlar, tint)
}

export function drape(g: Batch, x: number, y: number, z: number, w: number, h: number, scarlet = false) {
  g.surface = surface.fabric
  const p = (j: number, t: number): Vec => [
    x + w * (j / 12 - 0.5) + 0.063 * t,
    y - h * t + 0.085 * Math.cos(j * 0.81) * t,
    z + (0.16 + t * 0.091) * Math.sin(j * 1.63) + 0.13 * t,
  ]
  for (let i = 0; i < 12; i++) {
    const ink = scarlet ? 0xc52221 : i < 4 ? 0x154097 : i < 8 ? 0xffcd39 : 0xc82420
    g.quad(p(i, 1), p(i + 1, 1), p(i + 1, 0), p(i, 0), ink, undefined, i % 3 ? 0.92 : 0.69)
  }
  g.surface = surface.canvas
}

const letters: Record<string, string> = {
  A: '093069 1656',
  B: '09005061635404 045465685909',
  C: '601001081969',
  D: '09004061684909',
  E: '60000969 0454',
  F: '600009 0454',
  G: '6010010819696454',
  H: '0009 6069 0464',
  I: '0060 3039 0969',
  J: '10606859190807',
  K: '0009 600469',
  L: '000969',
  M: '0900346069',
  N: '09006960',
  O: '105061685919080110',
  P: '09005061635404',
  R: '09005061635404 3469',
  S: '60100103145668695909',
  T: '0060 3039',
  U: '000819596860',
  V: '003960',
  W: '0019345960',
  X: '0069 0960',
  Y: '003560 3539',
  Z: '00600969',
  '0': '105061685919080110',
  '1': '113039 0969',
  '2': '0110506163040969',
  '3': '0050616354685909 1454',
  '4': '50490666 5059',
  '5': '6000045465685909',
  '6': '60100108195968655404',
  '7': '006029',
  '8': '105061635414030110 1405081959686554',
  '9': '6461501001031454 61685909',
}

/** Individual extruded strokes for the rooftop signs. They cast shadows
 * and remain legible edge-on, with no dependency on a system font. */
export function lettering(
  g: Batch,
  word: string,
  x: number,
  y: number,
  z: number,
  h: number,
  tint: number,
  lit = false
) {
  const scale = h / 9
  g.surface = lit ? surface.light : surface.canvas
  for (let i = 0; i < word.length; i++) {
    const letter = word[i]
    const glyph =
      letters[
        letter === 'Ț'
          ? 'T'
          : letter === 'Ș'
            ? 'S'
            : letter === 'Î'
              ? 'I'
              : letter === 'Ă' || letter === 'Â'
                ? 'A'
                : letter
      ]
    if (!glyph) continue
    const centre = x + (i - (word.length - 1) / 2) * 8.23 * scale
    if (letter === 'Ț' || letter === 'Ș') {
      g.box(centre, y - 5.86 * scale, z - 0.22 * scale, scale, 1.14 * scale, 0.45 * scale, tint)
      g.strut([centre, y - 6.29 * scale, z], [centre - 0.61 * scale, y - 7.03 * scale, z], scale * 0.33, tint)
    }
    if (letter === 'Î' || letter === 'Ă' || letter === 'Â')
      for (const s of [-1, 1]) {
        g.strut(
          [centre, y + (letter === 'Ă' ? 5.76 : 7.41) * scale, z],
          [centre + s * 1.98 * scale, y + (letter === 'Ă' ? 7.18 : 5.72) * scale, z],
          0.41 * scale,
          tint
        )
      }
    for (const l of glyph.split(' '))
      for (let j = 2; j < l.length; j += 2) {
        const px = (i - (word.length - 1) / 2) * 8.23 - 3
        const u = x + (px + Number(l[j - 2])) * scale,
          v = y + (4.5 - Number(l[j - 1])) * scale
        const dx = (Number(l[j]) - Number(l[j - 2])) * scale,
          dy = (Number(l[j - 1]) - Number(l[j + 1])) * scale
        if (!dx && !dy) continue
        const s = (0.59 * scale) / Math.hypot(dx, dy)
        const point = (a: number, b: number, q: number): Vec => [
          u + dx * (a + (2 * a - 1) * s * 0.82) - dy * b * s,
          v + dy * (a + (2 * a - 1) * s * 0.82) + dx * b * s,
          z - q * scale * 0.72,
        ]
        const a = point(0, -1, 0),
          b = point(1, -1, 0),
          c = point(1, 1, 0),
          d = point(0, 1, 0)
        g.quad(a, b, c, d, tint)
        g.quad(a, point(0, -1, 1), point(1, -1, 1), b, tint, undefined, 0.52)
        g.quad(d, c, point(1, 1, 1), point(0, 1, 1), tint, undefined, 0.68)
      }
  }
  g.surface = surface.render
}

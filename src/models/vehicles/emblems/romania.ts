import { ellipse, inset, mirror, move, path, rect, type Loop, type V } from './outline.ts'
import { chrome, jet, silver, type Relief, type Skin } from './relief.ts'
import { letter } from './letters.ts'

/** Whitened letters pressed in relief straight onto a panel or a grille bar. */
export const cast = (r: Relief, text: string, h: number, w: number, skin: Skin = chrome, weight = 0.2) =>
  letter(r, text, { h, weight: h * weight, gap: 0.2, fit: w, z: 0, depth: h * 0.09 + 0.8, skin })

/** Câmpulung Muscel: "aro" in tall round letters on a shield, the r running
 * down to its point. */
export function aro(r: Relief, h = 72, ground: Skin = jet) {
  const s = h / 130,
    n = r.fine ? 7 : 3,
    z = r.fine ? 1.6 : 2.3
  const [outer] = path('M-50 65 L50 65 L50 -14 C50 -42 28 -58 0 -65 C-28 -58 -50 -42 -50 -14 Z', n)
  const body = move(outer, (x, y) => [x * s, y * s]),
    face = inset(body, 4.4 * s)
  if (r.fine) r.slab(body, 0, 2.8, chrome, 0.55, [face])
  else r.slab(body, 0, 2, chrome, 0.6)
  r.face(face, z, ground)
  const c = r.fine ? 5 : 2
  const pen = path(
    // a: hook, right stem and a closed bowl. r: long stem and shoulder. o: a tall ring.
    'M-38 38 L-38 42 C-38 56 -21 56 -21 42 L-21 -17 ' +
      'M-21 17 L-29 17 C-38 17 -38 10 -38 6 L-38 -8 C-38 -20 -30 -20 -21 -16 ' +
      'M-6 52 L-6 -48 M-6 36 C-6 50 0 52 9 50 ' +
      'M22 36 C22 56 39 56 39 36 L39 -2 C39 -22 22 -22 22 -2 L22 37',
    c
  )
  pen.forEach((line, i) =>
    r.line(
      move(line, (x, y) => [x * s, y * s]),
      8.4 * s,
      z,
      1.1 + 0.03 * i,
      chrome,
      { sides: r.fine ? 3 : 2 }
    )
  )
}

/** Craiova, 1981: a folded blade like a compass needle standing through an oval. */
export function oltcit(r: Relief, size = 78) {
  const s = size / 100,
    n = r.fine ? 30 : 12
  const at = (p: Loop) => move(p, (x, y) => [x * s, y * s])
  r.slab(at(ellipse(0, -4, 50, 25, n)), 0, 3 * s, chrome, 0.7, [at(ellipse(0, -4, 42, 17.5, n))])
  // Two blades meet in a ridge, so the letter catches the light like a star.
  for (const m of [1, -1]) {
    const blade: Loop = [
      [0, 50],
      [30, -46],
      [0, -14],
    ]
    const facet = (a: V, b: V, c: V, d: number) => {
      const p = m > 0 ? [a, b, c] : mirror([a, b, c])
      r.face(at(p), 5.4 * s, chrome, [], d)
    }
    facet(blade[0], blade[1], [11, -12], 1)
    facet(blade[0], [11, -12], [0, -2], 0.72)
    r.line(
      at(
        m > 0
          ? [blade[0], blade[1]]
          : [
              [0, 50],
              [-30, -46],
            ]
      ),
      2.6 * s,
      0.4,
      5.4 * s,
      chrome
    )
  }
  r.line(
    at([
      [-11, -12],
      [0, -2],
      [11, -12],
    ]),
    2 * s,
    0.4,
    5.6 * s,
    chrome
  )
}

/** The arch over the letters is the M.A.N. mark of the licence cab, with
 * Büssing's lion of Brunswick from 1972. */
export function man(r: Relief, w = 420) {
  const h = w * 0.175
  letter(r, 'MAN', { h, weight: h * 0.36, gap: 0.3, fit: w, z: 0, depth: 7, skin: chrome })
}
export function lion(r: Relief, w = 96) {
  const s = w / 120
  const at = (p: Loop) => move(p, (x, y) => [x * s, y * s])
  const frame = at(rect(0, 0, 120, 78, r.fine ? 6 : 0, 3))
  r.slab(frame, 0, 3, chrome, 0.7, [inset(frame, 4 * s)])
  const [body] = path(
    'M-40 -30 L-40 -24 L-32 -22 L-29 -8 C-34 2 -34 10 -28 14 L6 13 C14 26 22 32 32 32 L36 28 L44 24 L44 19 L36 17 C35 10 32 4 28 0 L28 -22 L35 -26 L35 -30 L19 -30 L19 -10 L12 -6 L-10 -5 L-16 -12 L-12 -24 L-6 -26 L-6 -30 L-20 -30 L-24 -20 L-28 -26 L-24 -30 Z',
    1
  )
  r.slab(at(body), 0, 3.6, chrome, 0.8)
  r.line(at(path('M-29 10 C-42 12 -40 -8 -52 -16', r.fine ? 5 : 2)[0]), 4.5 * s, 0, 3.2, chrome)
  if (r.fine)
    for (const d of ['M10 14 C16 8 18 0 18 -8', 'M22 26 C26 18 26 8 24 0', 'M-26 6 C-20 2 -18 -4 -20 -12'])
      r.line(at(path(d, 3)[0]), 1.5, 3.5, 0.5, chrome)
}

/** Timișoara, 1988: three bands folded into a rounded triangle. */
export function lastun(r: Relief, h = 40) {
  const s = h / 100,
    n = r.fine ? 6 : 2
  const at = (d: string) => move(path(d, n)[0], (x, y): V => [x * s, y * s])
  const z = r.fine ? 0.9 : 1.2
  r.slab(at('M0 53 C34 26 54 -8 55 -36 C24 -48 -24 -48 -55 -36 C-54 -8 -34 26 0 53 Z'), 0, z, jet, 0.3)
  r.slab(at('M-27 27 C-42 8 -52 -14 -53 -34 L-28 -42 C-28 -20 -18 0 -3 14 Z'), z, z + 1.7, silver, 0.45)
  r.slab(
    at('M-24 -42 C0 -46 28 -44 52 -37 C52 -26 49 -14 45 -5 C24 -14 0 -17 -21 -16 C-23 -24 -24 -33 -24 -42 Z'),
    z,
    z + 1.6,
    silver,
    0.45
  )
  r.slab(at('M-25 29 L-15 39 C6 24 20 4 28 -9 L20 -13 C8 6 -6 18 -25 29 Z'), z, z + 1.5, silver, 0.45)
  if (!r.fine) return
  for (const [a, b] of [
    [-12, 42],
    [-5, 48],
  ])
    r.line(at(`M${a} ${b} C${a + 22} ${b - 18} ${a + 42} ${b - 38} ${a + 47} ${b - 50}`), 4 * s, z, 1.4, silver, {
      sides: 3,
    })
}

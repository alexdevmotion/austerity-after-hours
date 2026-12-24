import { arc, ellipse, inset, move, path, rect, simplify, type Loop } from './outline.ts'
import { chrome, enamel, jet, silver, type Relief, type Skin } from './relief.ts'
import { letter } from './letters.ts'

const scaled = (p: Loop, s: number, x = 0, y = 0) => move(p, (a, b) => [a * s + x, b * s + y])

/** Tolyatti: the Volga boat that is also the letter В, on a ribbed keystone.
 * Slate on silver for the 2101, bright on black from the 2107 and the Niva. */
const boat = [
  'M216 272 L300 262 C380 238 470 236 545 255 C552 390 515 530 448 655 C420 690 360 770 300 842 L288 815 C370 690 432 570 430 470 C426 380 380 318 300 300 L240 296 Z',
  'M275 856 L505 851 L545 780 L470 712 L448 655 L425 700 C462 715 470 745 455 785 C430 820 370 838 290 842 Z',
  'M445 655 L530 655 L548 716 L515 690 L470 676 Z',
  'M281 295 L300 295 L300 850 L281 850 Z',
]
const keystone =
  'M30 200 C30 80 120 15 370 12 C620 15 712 80 712 200 L650 920 C640 1010 590 1040 400 1042 C230 1040 170 1010 150 920 Z'
export function lada(r: Relief, h = 62, black = false) {
  const s = h / 1030,
    n = r.fine ? 5 : 2
  const at = (p: Loop) => move(p, (x, y) => [(x - 385) * s, (527 - y) * s])
  const field = at(
    path(
      'M145 215 C160 170 250 160 380 160 C500 160 600 170 618 215 L565 925 C500 945 290 945 222 935 Z',
      r.fine ? 3 : 1
    )[0]
  )
  const body = at(path(keystone, n)[0])
  const ground = black ? jet : silver,
    ship = black ? chrome : enamel(0x24384f)
  const z = r.fine ? 1.5 : 2.4
  if (r.fine) {
    r.slab(body, 0, 3, chrome, 1.1, [field])
    r.face(field, z, ground)
    for (let i = -6; i <= 6; i++) {
      const x = i * 32 * s,
        foot = i * 25 * s
      r.line(
        [
          [x * 1.05, 330 * s],
          [foot, -400 * s],
        ],
        1,
        z,
        0.35,
        ground
      )
    }
  } else {
    r.slab(body, 0, 2, chrome, 0.8)
    r.face(field, z, ground)
  }
  for (const d of boat) {
    const p = at(path(d, r.fine ? 4 : 1)[0])
    if (r.fine) r.slab(p, z, z + 1.1, ship, 0.22)
    else r.face(p, z + 0.7, ship)
  }
}

/** Gorky: the leaping stag, on a shield under the battlements of the kremlin. */
const stag =
  'M-46 -8 C-40 4 -26 8 -12 6 C0 5 8 9 14 18 C16 24 20 28 26 30 L33 27 L40 24 L37 20 L29 18 C27 10 26 4 22 -2 L36 2 L46 -6 L43 -8 L35 -3 L20 -9 C14 -11 6 -10 -2 -9 C-12 -8 -20 -10 -26 -14 L-44 -26 L-52 -24 L-50 -21 L-44 -21 L-32 -10 L-38 -9 L-52 -14 L-56 -11 L-53 -8 Z'
const antlers = [
  'M22 30 C16 36 8 38 -2 36',
  'M14 36 C12 42 8 46 3 48',
  'M6 37 C2 42 -4 44 -10 43',
  'M25 31 C24 38 20 44 16 50',
]
export function stagRelief(r: Relief, s: number, z: number, d: number, skin: Skin) {
  r.swell(scaled(path(stag, r.fine ? 3 : 1)[0], s), z, z + d, skin, 2.2 * s)
  for (const a of r.fine ? antlers : antlers.slice(0, 1))
    r.line(scaled(path(a, r.fine ? 3 : 1)[0], s), 3 * s, z, d * 0.8, skin)
}
export function gaz(r: Relief, h = 58) {
  const w = h * 0.8,
    n = r.fine ? 5 : 2
  const [body] = path(
    `M${-w / 2} ${h * 0.34} L${-w / 2} ${-h * 0.12} C${-w / 2} ${-h * 0.32} ${-w * 0.2} ${-h * 0.4} 0 ${-h / 2} C${w * 0.2} ${-h * 0.4} ${w / 2} ${-h * 0.32} ${w / 2} ${-h * 0.12} L${w / 2} ${h * 0.34} Z`,
    n
  )
  const z = r.fine ? 1.6 : 2.4
  if (r.fine) {
    const face = inset(body, 1.8)
    r.slab(body, 0, 2.9, chrome, 0.55, [face])
    r.face(face, 1.6, enamel(0x8f1511))
  } else {
    r.slab(body, 0, 2, chrome, 0.6)
    r.face(inset(body, 2), 2.4, enamel(0x8f1511))
  }
  // Five swallow-tailed merlons.
  const step = w / 5
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + step * (i + 0.5),
      a = step * 0.32,
      y = h * 0.34
    if (r.fine)
      r.slab(
        [
          [x - a, y - 0.6],
          [x + a, y - 0.6],
          [x + a, h / 2],
          [x, h / 2 - 2.6],
          [x - a, h / 2],
        ],
        0,
        2.9,
        chrome,
        0.4
      )
  }
  if (!r.fine) r.face(rect(0, h * 0.42, w * 0.86, h * 0.13), 2, chrome)
  stagRelief(r, h / 150, z, 1.6, chrome)
}
/** The free-standing stag of the GAZ-21 bonnet, in profile, both sides alike. */
export function stagMascot(r: Relief) {
  stagRelief(r, 1.05, 0, 9, chrome)
}

/** Moscow: the letter M drawn as a merlon of the Kremlin wall. */
export function moskvich(r: Relief, h = 44) {
  const s = h / 100
  const frame = rect(0, 0, h * 1.04, h, r.fine ? 4 : 0, 3)
  const z = r.fine ? 1.5 : 2.3
  if (r.fine) {
    const face = inset(frame, 1.5)
    r.slab(frame, 0, 2.7, chrome, 0.5, [face])
    r.face(face, 1.5, enamel(0x9b1310))
  } else {
    r.slab(frame, 0, 2, chrome, 0.6)
    r.face(inset(frame, 1.6), 2.3, enamel(0x9b1310))
  }
  const wall: Loop = [
    [-36, -34],
    [-17, -34],
    [-17, 4],
    [0, -14],
    [17, 4],
    [17, -34],
    [36, -34],
    [36, 34],
    [22, 34],
    [0, 12],
    [-22, 34],
    [-36, 34],
  ]
  r.slab(scaled(wall, s), z, z + 1.6, chrome, 0.4)
}

/** Ulyanovsk: the gull inside the ring. */
export function uaz(r: Relief, d = 62) {
  const n = r.fine ? 28 : 12
  r.slab(ellipse(0, 0, d / 2, d / 2, n), 0, 3, chrome, 0.7, [ellipse(0, 0, d * 0.42, d * 0.42, n)])
  const [gull] = path(
    'M-42 14 C-24 20 -10 12 0 -2 C10 12 24 20 42 14 C28 10 14 -2 4 -20 L0 -24 L-4 -20 C-14 -2 -28 10 -42 14 Z',
    r.fine ? 4 : 2
  )
  r.slab(scaled(gull, d / 100), 0, 3.4, chrome, 0.6)
}

/** Zwickau: the S of Sachsenring under and over a wheel. */
export function sachsenring(r: Relief, d = 56) {
  const n = r.fine ? 30 : 12,
    R = d / 2
  r.slab(ellipse(0, 0, R, R, n), 0, 2.6, chrome, 0.6, [ellipse(0, 0, R * 0.83, R * 0.83, n)])
  if (r.fine) r.face(ellipse(0, 0, R * 0.83, R * 0.83, n), 0.9, jet)
  const bend = scaled(
    path('M31 23 C16 37 -27 34 -27 14 C-27 -4 27 4 27 -14 C27 -34 -16 -37 -31 -23', r.fine ? 8 : 3)[0],
    R / 50
  )
  r.line(bend, R * 0.27, r.fine ? 0.9 : 1.6, 2.6, chrome, { sides: r.fine ? 3 : 2 })
}

/** Eisenach: the castle over a W. */
export function wartburg(r: Relief, d = 52) {
  const n = r.fine ? 28 : 12,
    R = d / 2,
    z = r.fine ? 1.4 : 2.2
  const ring = ellipse(0, 0, R, R, n),
    face = inset(ring, 1.7)
  if (r.fine) r.slab(ring, 0, 2.7, chrome, 0.6, [face])
  else r.slab(ring, 0, 2, chrome, 0.6)
  r.face(face, z, enamel(0x10356e))
  letter(r, 'W', { h: R * 0.72, weight: R * 0.17, z, depth: 1.5, y: -R * 0.36, wide: 1.5, skin: chrome })
  const s = R / 26
  const castle: Loop = [
    [-17, 2],
    [17, 2],
    [17, 8],
    [11, 8],
    [11, 12],
    [5, 12],
    [5, 9],
    [-2, 9],
    [-2, 19],
    [-5, 22],
    [-8, 19],
    [-8, 9],
    [-12, 9],
    [-12, 6],
    [-17, 6],
  ]
  r.slab(scaled(castle, s), z, z + 1.4, silver, 0.3)
}

/** Mladá Boleslav: the winged arrow in its ring. */
export function skoda(r: Relief, d = 66) {
  const R = d / 2,
    n = r.fine ? 36 : 14,
    z = r.fine ? 1.5 : 2.3
  const ring = ellipse(0, 0, R, R, n)
  if (r.fine) r.slab(ring, 0, 2.9, chrome, 0.6, [inset(ring, 1.6)])
  else r.slab(ring, 0, 2, chrome, 0.6)
  r.face(ellipse(0, 0, R - 1.6, R - 1.6, n), z, jet)
  if (r.fine) r.line(ellipse(0, 0, R * 0.7, R * 0.7, n), 1, z, 0.8, chrome, { closed: true })
  const s = R / 50
  const arrow: Loop = [
    [-33, -17],
    [6, -17],
    [6, -26],
    [33, -11],
    [6, 4],
    [6, -5],
    [-33, -5],
  ]
  r.slab(scaled(arrow, s), z, z + 1.6, chrome, 0.35)
  // Three quills rise from the shaft and sweep back.
  for (const d of [
    'M6 -2 C15 12 8 26 -6 35 C-1 22 -4 8 -12 -2 Z',
    'M-14 -2 C-6 10 -10 22 -20 28 C-17 18 -19 7 -25 -2 Z',
    'M-27 -2 C-21 6 -23 13 -31 18 C-30 11 -31 5 -34 -2 Z',
  ])
    r.slab(scaled(path(d, r.fine ? 5 : 1)[0], s), z, z + 1.7, chrome, 0.4)
  if (r.fine) r.face(scaled(ellipse(0, 12, 2.6, 2.6, 8), s), z + 1.8, jet)
}

/** Żerań: the licence plate of the Fiat 125 and 126. */
export function polskiFiat(r: Relief, w = 96) {
  const h = w * 0.34,
    n = r.fine ? 3 : 1
  const plate = rect(0, 0, w, h, r.fine ? 2.4 : 0, n)
  r.slab(plate, 0, 2, chrome, 0.5)
  r.face(inset(plate, 1.4), 2.15, enamel(0xa3161a))
  letter(r, 'POLSKI', {
    h: h * 0.25,
    weight: h * 0.05,
    gap: 0.3,
    y: h * 0.23,
    fit: w * 0.5,
    z: 2.15,
    depth: 0.7,
    skin: chrome,
  })
  letter(r, 'FIAT', {
    h: h * 0.4,
    weight: h * 0.1,
    gap: 0.28,
    y: -h * 0.17,
    fit: w * 0.72,
    z: 2.15,
    depth: 0.9,
    skin: chrome,
  })
}

/** Joined handwriting in bright metal. `d` is one or more pen lines. */
export function script(r: Relief, d: string, w: number, weight: number, skin: Skin = chrome) {
  const pens = path(d, 10)
  const xs = pens.flat().map((p) => p[0]),
    ys = pens.flat().map((p) => p[1])
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys),
    s = w / (x1 - x0)
  pens.forEach((p, i) => {
    const line = simplify(scaled(p, s, (-s * (x0 + x1)) / 2, (-s * (y0 + y1)) / 2), r.fine ? 0.3 : 1.6)
    r.line(line, weight, 0, 2.2 + 0.05 * (i % 3), skin, { sides: r.fine ? 3 : 1 })
  })
}
export const scripts = {
  // Волга, as on the wings of the GAZ-21 and 24.
  volga:
    'M4 0 L16 48 M8 45 C20 54 37 48 34 36 C32 28 22 25 11 26 C26 27 36 20 33 10 C30 -1 12 -4 3 3 M63 23 C53 32 42 22 42 10 C43 -2 57 -3 62 7 C67 17 65 25 57 27 C64 22 70 21 76 23 M70 1 C76 -3 80 1 82 7 L91 28 L94 5 C95 -1 100 -1 105 4 M103 20 C107 30 117 29 116 20 C115 12 107 9 107 3 C108 -2 116 -1 121 5 M146 22 C137 32 125 21 125 9 C126 -2 138 -3 143 8 L148 27 C144 14 144 2 149 0 C153 -1 157 2 160 6',
  // Москвич, as on the boot of the 412.
  moskvich:
    'M0 0 C6 10 12 34 16 48 L26 12 L44 48 C42 30 40 12 42 0 C44 -2 48 2 50 6 M62 8 C56 22 66 28 70 20 C74 8 64 0 62 8 M70 20 C74 22 78 22 80 20 M94 24 C84 28 78 6 86 2 C92 0 96 4 98 8 M106 28 L100 0 M118 26 C112 18 106 14 102 14 C108 12 110 2 118 4 M124 2 C128 22 136 30 136 20 C136 14 130 14 128 14 C136 14 136 2 128 1 C126 1 124 2 124 2 M146 28 C142 14 142 0 148 1 C156 4 160 18 162 28 C158 14 158 0 164 2 M176 28 C172 16 180 14 188 16 M192 28 L186 0 C188 -2 192 2 194 6',
  // Trabant, on the boot lid.
  trabant:
    'M0 44 C10 50 30 44 44 50 M26 46 C22 30 16 12 10 0 M28 24 C30 16 28 8 26 0 M28 16 C32 26 38 28 42 22 M58 22 C50 30 42 10 48 2 C54 -2 60 14 61 24 C58 10 58 0 66 4 M80 50 C74 34 70 12 68 0 C74 -4 86 8 82 20 C80 28 72 20 70 12 M106 22 C98 30 90 10 96 2 C102 -2 108 14 109 24 C106 10 106 0 114 4 M118 24 L114 0 C118 14 126 28 130 22 C132 16 126 4 132 0 C134 0 138 4 140 8 M154 46 C150 30 146 14 146 4 C148 -4 156 2 158 8 M142 26 C150 26 156 26 162 28',
  // Wartburg, on the grille and the tailgate of the 353.
  wartburg:
    'M0 46 C8 50 10 40 8 24 C6 12 8 2 14 2 C22 4 28 24 32 44 C28 24 28 2 36 2 C46 4 52 26 54 46 M68 22 C60 30 52 10 58 2 C64 -2 70 14 71 24 C68 10 68 0 76 4 M82 24 L78 0 M82 14 C86 24 92 28 96 22 M112 46 C108 30 104 14 104 4 C106 -4 114 2 116 8 M100 26 C108 26 114 26 120 28 M132 50 C126 34 122 12 120 0 C126 -4 138 8 134 20 C132 28 124 20 122 12 M146 26 C142 14 140 2 146 0 C152 0 158 12 160 26 C156 12 156 0 164 4 M172 24 L168 0 M172 14 C176 24 182 28 186 22 M204 22 C196 30 188 10 194 2 C200 -2 206 14 207 24 L200 -14 C196 -26 184 -22 190 -12 C196 -4 206 -2 214 4',
}

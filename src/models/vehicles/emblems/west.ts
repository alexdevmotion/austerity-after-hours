import { arc, ellipse, inset, move, path, rect, type Loop, type V } from './outline.ts'
import { chrome, enamel, gilt, jet, silver, type Relief, type Skin } from './relief.ts'
import { letter } from './letters.ts'

const scaled = (p: Loop, s: number, x = 0, y = 0) => move(p, (a, b) => [a * s + x, b * s + y])
const tau = Math.PI * 2

const lozenge = (w: number, h: number): Loop => [
  [0, -h / 2],
  [w / 2, 0],
  [0, h / 2],
  [-w / 2, 0],
]
/** Billancourt, 1972: Vasarely's diamond of two folded bands of parallel lines. */
export function renault(r: Relief, h = 74, skin: Skin = chrome) {
  const w = h * 0.77
  if (!r.fine) {
    r.slab(lozenge(w, h), 0, 2.4, skin, 0.4, [lozenge(w * 0.42, h * 0.42)])
    return
  }
  r.slab(lozenge(w, h), 0, 1, jet, 0.3, [lozenge(w * 0.4, h * 0.4)])
  // Each half is a chevron of four threads. The right one runs through to the
  // edge at the top and stops short below; the left one is the same, turned round.
  const threads = 4,
    pitch = 0.6 / threads
  const meet = (a: number, b: number): V => [((a - b) * w) / 4, ((a + b) * h) / 4]
  for (let i = 0; i < threads; i++) {
    const k = 1 - pitch * (i + 0.42)
    const chevron: Loop = [meet(k, 0.985), [(w / 2) * k, 0], meet(-k, -0.4 - pitch * 0.2)].map(([x, y], j): V =>
      j === 1 ? [x, y] : [x, y]
    )
    // The lower end lies on the falling edge, so its slope is mirrored.
    chevron[2] = [((k - 0.42) * w) / 4, (-(k + 0.42) * h) / 4]
    for (const m of [1, -1])
      r.line(
        chevron.map(([x, y]): V => [x * m, y * m]),
        h * 0.052,
        0.9,
        1.5,
        skin,
        { sides: 3 }
      )
  }
}
/** The solid diamond of the sixties with the maker's name across it. */
export function renaultEarly(r: Relief, h = 66) {
  const w = h * 0.8
  r.slab(lozenge(w, h), 0, 2.4, chrome, 0.7, [lozenge(w * 0.5, h * 0.5)])
  r.slab(rect(0, 0, w * 1.02, h * 0.2), 0, 3.4, jet, 0.4)
  letter(r, 'RENAULT', {
    h: h * 0.12,
    weight: h * 0.026,
    gap: 0.24,
    fit: w * 0.86,
    z: 3.4,
    depth: 0.6,
    skin: chrome,
  })
}

/** Quai de Javel: the double helical gear teeth. */
export function citroen(r: Relief, w = 88, skin: Skin = silver) {
  const h = w * 0.44,
    t = w * 0.19
  for (const y of [w * 0.17, -w * 0.17]) {
    const [a, b] = [y - h / 2, y + h / 2 - t]
    r.slab(
      [
        [-w / 2, a - t * 0.35],
        [-w * 0.29, a - t * 0.35],
        [0, b - t * 0.32],
        [w * 0.29, a - t * 0.35],
        [w / 2, a - t * 0.35],
        [0, b + t],
      ],
      0,
      3,
      skin,
      0.7
    )
  }
}

/** Untertürkheim. `d` is the ring, 80 mm on the boot and 190 in the grille. */
export function star(r: Relief, d = 80, depth = 4) {
  const n = r.fine ? 40 : 14,
    R = d / 2
  r.line(ellipse(0, 0, R * 0.95, R * 0.95, n), R * 0.1, 0, depth, chrome, { closed: true, sides: r.fine ? 4 : 2 })
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * tau) / 3
    const tip: V = [Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95]
    for (const side of [1, -1]) {
      const b = a + (side * Math.PI) / 3,
        hip: V = [Math.cos(b) * R * 0.15, Math.sin(b) * R * 0.15]
      // The arm is a roof: ridge from hub to tip, eaves at the hips.
      const start = r.vertex([0, 0], depth * 1.25, chrome),
        q = r.vertex(hip, depth * 0.1, chrome),
        p = r.vertex(tip, depth * 0.7, chrome)
      if (side > 0) r.facet(start, p, q)
      else r.facet(start, q, p)
    }
  }
}
/** The upright star on its sprung stalk: +z faces forward, the foot at y = 0. */
export function starMascot(r: Relief) {
  const base = new Array<V>()
  void base
  const lift = 47
  r.at(0, lift, () => star(r, 72, 2.4))
  r.line(
    [
      [0, 0],
      [0, lift - 34],
    ],
    7,
    -2,
    4,
    chrome
  )
  r.slab(ellipse(0, 0, 13, 3.4, r.fine ? 16 : 8), -11, 11, chrome, 1)
}

/** Munich. Quarters run blue at the upper left from the viewer's side. */
export function bmw(r: Relief, d = 82) {
  const R = d / 2,
    q = r.fine ? 9 : 3,
    z = r.fine ? 1.7 : 2.3
  if (r.fine) {
    r.slab(ellipse(0, 0, R, R, q * 4), 0, 2.8, chrome, 0.5, [ellipse(0, 0, R * 0.95, R * 0.95, q * 4)])
    r.face(ellipse(0, 0, R * 0.95, R * 0.95, q * 4), z - 0.2, jet, [ellipse(0, 0, R * 0.6, R * 0.6, q * 4)])
    r.line(ellipse(0, 0, R * 0.6, R * 0.6, q * 4), R * 0.045, z - 0.2, 0.8, chrome, { closed: true })
    word(r, 'BMW', R * 0.775, Math.PI / 2, R * 0.23, z - 0.2, silver, 0.72)
  } else {
    r.slab(ellipse(0, 0, R, R, q * 4), 0, 2, chrome, 0.6)
    r.face(ellipse(0, 0, R * 0.94, R * 0.94, q * 4), z - 0.15, jet)
  }
  for (let i = 0; i < 4; i++)
    r.face(
      [[0, 0], ...arc(0, 0, R * 0.59, R * 0.59, (i * tau) / 4, ((i + 1) * tau) / 4, q)],
      z,
      enamel(i % 2 ? 0x1c69c4 : 0xe9ebe9)
    )
}
/** Letters around a circle, each upright on its own radius. `spread` is the
 * angle of the whole word. A negative cap height reads along the lower edge. */
export function word(
  r: Relief,
  text: string,
  radius: number,
  middle: number,
  h: number,
  z: number,
  skin: Skin,
  spread: number
) {
  ;[...text].forEach((c, i) => {
    if (c === ' ') return
    const under = h < 0,
      step = text.length > 1 ? i / (text.length - 1) - 0.5 : 0
    const a = middle - (under ? -1 : 1) * step * spread
    const turn = a - Math.PI / 2 + (under ? Math.PI : 0)
    r.turn(radius * Math.cos(a), radius * Math.sin(a), turn, () =>
      letter(r, c, { h: Math.abs(h), weight: Math.abs(h) * 0.2, z, depth: 0.6, skin, n: 3 })
    )
  })
}

/** Stuttgart: Württemberg's antlers and stripes around the city's black horse. */
export function porsche(r: Relief, h = 62) {
  const s = h / 100,
    n = r.fine ? 5 : 2,
    z = r.fine ? 1.5 : 2.2
  const [outer] = path(
    'M-38 45 C-24 50 -14 46 0 50 C14 46 24 50 38 45 L38 0 C37 -26 20 -38 0 -50 C-20 -38 -37 -26 -38 0 Z',
    n
  )
  const body = scaled(outer, s)
  r.slab(body, 0, r.fine ? 2.4 : 2, gilt, 0.5)
  if (!r.fine) {
    const face = inset(body, 1.6)
    r.face(face, z, gilt)
    r.face(rect(-17 * s, 8 * s, 28 * s, 14 * s), z + 0.2, enamel(0xa81712))
    r.face(rect(17 * s, -20 * s, 24 * s, 14 * s), z + 0.2, enamel(0xa81712))
    r.face(
      scaled(
        [
          [-13, 16],
          [13, 16],
          [13, -6],
          [0, -16],
          [-13, -6],
        ],
        s
      ),
      z + 0.4,
      jet
    )
    return
  }
  const top = 2.45
  const field = scaled(outer, s * 0.93)
  r.line(field, 1, top, 0.7, gilt, { closed: true })
  // Red and black bars in the first and third quarter from the viewer's right.
  for (const [i, y] of [22, 13, 4].entries())
    r.face(
      scaled(
        [
          [1.5, y],
          [34, y],
          [34, y + 5.6],
          [1.5, y + 5.6],
        ],
        s
      ),
      top + 0.1,
      i === 1 ? jet : enamel(0xa81712)
    )
  for (const [i, y] of [-12, -21, -30].entries())
    r.face(
      scaled(
        [
          [-Math.sqrt(Math.max(0, 1 - ((y + 4) / 47) ** 2)) * 30, y + 5.6],
          [-Math.sqrt(Math.max(0, 1 - ((y + 4) / 47) ** 2)) * 28, y],
          [-1.5, y],
          [-1.5, y + 5.6],
        ],
        s
      ),
      top + 0.1,
      i === 1 ? jet : enamel(0xa81712)
    )
  for (const [cx, cy, m] of [
    [-18, 20, 1],
    [18, -16, -1],
  ] as const)
    for (let i = 0; i < 3; i++) {
      const y = cy + 6 - i * 7
      r.line(
        scaled(
          [
            [cx + m * 12, y - 2],
            [cx, y + 1.4],
            [cx - m * 13, y + 3.5],
          ],
          s
        ),
        1.6 * s * 1.3,
        top,
        0.6,
        jet
      )
      for (const t of [-7, 0, 7])
        r.line(
          scaled(
            [
              [cx + t, y],
              [cx + t - m * 2, y + 4],
            ],
            s
          ),
          1.4 * s,
          top,
          0.5,
          jet
        )
    }
  letter(r, 'PORSCHE', {
    h: 7.5 * s,
    weight: 1.5 * s,
    gap: 0.3,
    fit: 58 * s,
    y: 38 * s,
    z: top,
    depth: 0.6,
    skin: jet,
    n: 2,
    sides: 1,
  })
  r.slab(
    scaled(path('M-14 21 L14 21 L14 0 C13 -10 6 -15 0 -19 C-6 -15 -13 -10 -14 0 Z', 4)[0], s),
    top,
    top + 0.7,
    gilt,
    0.25
  )
  const [horse] = path(
    'M-4 -14 L-1 -13 L-3 -6 C2 -5 4 -2 6 2 L10 -1 L10 2 L6 5 C7 9 6 12 3 14 L4 17 L0 16 L-6 12 L-4 10 L-1 11 C-3 7 -5 5 -8 6 L-9 3 L-4 2 C-6 -2 -9 -2 -9 -6 L-6 -9 Z',
    2
  )
  r.face(scaled(horse, s), top + 0.85, jet)
}

/** Milan: the red cross of the commune and the serpent of the Visconti. */
export function alfa(r: Relief, d = 74) {
  const R = d / 2,
    n = r.fine ? 26 : 14
  let z = r.fine ? 1.6 : 2.2
  if (r.fine) r.slab(ellipse(0, 0, R, R, n), 0, 2.8, chrome, 0.5, [ellipse(0, 0, R * 0.95, R * 0.95, n)])
  else r.slab(ellipse(0, 0, R, R, n), 0, 2, chrome, 0.5)
  r.face(ellipse(0, 0, R * 0.92, R * 0.92, n), z - (r.fine ? 0.2 : 0), enamel(0x13305f))
  const k = R * 0.63
  if (!r.fine) z += 0.5
  r.face([[0, k], ...arc(0, 0, k, k, Math.PI / 2, Math.PI * 1.5, n / 2)], z, enamel(0xe8e6dc))
  r.face([[0, -k], ...arc(0, 0, k, k, -Math.PI / 2, Math.PI / 2, n / 2)], z, enamel(0x8fb7cf))
  r.face(
    [
      [-k * 0.6, -k * 0.78],
      [-k * 0.38, -k * 0.9],
      [-k * 0.38, k * 0.9],
      [-k * 0.6, k * 0.78],
    ],
    z + 0.1,
    enamel(0xb01016)
  )
  r.face(
    [
      [-k * 0.97, -k * 0.12],
      [-k * 0.03, -k * 0.12],
      [-k * 0.03, k * 0.12],
      [-k * 0.97, k * 0.12],
    ],
    z + 0.12,
    enamel(0xb01016)
  )
  const snake = path(
    'M10 -44 C38 -40 40 -20 22 -16 C6 -12 10 2 26 4 C44 8 38 24 24 26 C16 28 18 38 28 42',
    r.fine ? 4 : 2
  )[0]
  r.line(scaled(snake, k / 50), k * 0.13, z, 1, enamel(0x1d6a39), { sides: r.fine ? 4 : 2 })
  if (!r.fine) return
  r.face(
    scaled(
      [
        [24, 38],
        [36, 44],
        [31, 32],
      ],
      k / 50
    ),
    z + 0.6,
    enamel(0xb01016)
  )
  r.line(ellipse(0, 0, k, k, n), R * 0.05, z, 0.8, gilt, { closed: true })
  word(r, 'ALFA', R * 0.79, Math.PI / 2 + 0.62, R * 0.2, z - 0.2, gilt, 0.82)
  word(r, 'ROMEO', R * 0.79, Math.PI / 2 - 0.62, R * 0.2, z - 0.2, gilt, 0.98)
}

/** Rüsselsheim: lightning through the ring. */
export function opel(r: Relief, d = 74) {
  const R = d / 2
  r.line(ellipse(0, 0, R * 0.9, R * 0.9, r.fine ? 36 : 12), R * 0.2, 0, 3, chrome, {
    closed: true,
    sides: r.fine ? 3 : 2,
  })
  r.slab(
    scaled(
      [
        [-58, 10],
        [-8, 2],
        [-14, -10],
        [58, -10],
        [8, -2],
        [14, 10],
      ],
      R / 50
    ),
    0,
    3.6,
    chrome,
    0.5
  )
}

const oval = (w: number, h: number, n: number) => ellipse(0, 0, w / 2, h / 2, n)
/** Köln: the blue oval, back on the cars from 1976. */
export function ford(r: Relief, w = 114) {
  const h = w * 0.39,
    n = r.fine ? 36 : 14,
    z = r.fine ? 1.8 : 2.2
  r.slab(oval(w, h, n), 0, z - 0.1, chrome, 0.5)
  r.face(oval(w * 0.955, h * 0.89, n), z, enamel(0x0d2f78))
  if (r.fine) r.line(oval(w * 0.9, h * 0.78, n), 0.8, z, 0.5, chrome, { closed: true })
  const lines = path(
    'M-40 10 C-46 2 -36 -2 -32 6 C-28 14 -14 16 -8 14 M-22 14 C-24 0 -28 -12 -36 -14 C-42 -14 -40 -6 -34 -8 M-30 2 L-16 3 M-10 -8 C-16 -4 -12 6 -6 5 C0 2 -4 -10 -10 -8 M-4 4 C0 2 2 4 4 5 M6 6 C6 0 4 -6 4 -9 M6 0 C8 6 12 8 14 5 M28 4 C20 8 14 -4 19 -8 C24 -10 28 0 29 5 C33 14 38 20 34 18 C30 12 28 -4 30 -8 C34 -10 38 -4 40 0',
    r.fine ? 4 : 1
  )
  for (const p of r.fine ? lines : lines.slice(0, 2))
    r.line(scaled(p, w / 114), w * 0.021, z, 0.7, silver, { sides: r.fine ? 3 : 2 })
}

/** Daewoo: an opening shell of three rays in an oval. */
export function daewoo(r: Relief, w = 88) {
  const s = w / 100
  const n = r.fine ? 7 : 2
  const [fan] = path(
    'M0 -26 C-20 -26 -42 -14 -48 10 C-34 4 -26 0 -21 -4 C-22 8 -20 18 -12 26 C-8 14 -5 6 -4 -8 L4 -8 C5 6 8 14 12 26 C20 18 22 8 21 -4 C26 0 34 4 48 10 C42 -14 20 -26 0 -26 Z',
    n
  )
  r.swell(scaled(fan, s), 0, 4, chrome, 1.4)
}

/** Upright bars of the Italian house, 1968: four leaning tiles. */
export function fiatTiles(r: Relief, w = 92, ground: Skin = jet) {
  const h = w * 0.2
  ;[...'FIAT'].forEach((c, i) => {
    const x = (i - 1.5) * w * 0.255
    const t = h * 0.16
    r.slab(
      [
        [x - w * 0.115 - t, -h / 2],
        [x + w * 0.115 - t, -h / 2],
        [x + w * 0.115 + t, h / 2],
        [x - w * 0.115 + t, h / 2],
      ],
      0,
      1.8,
      ground,
      0.4
    )
    letter(r, c, { h: h * 0.66, weight: h * 0.15, lean: 0.32, x, z: 1.8, depth: 0.5, skin: chrome })
  })
}
/** M3 and its three stripes. */
export function m3(r: Relief, w = 74) {
  const h = w * 0.27
  for (const [i, c] of [0x4d9bd6, 0x1b2a63, 0xc7181e].entries()) {
    const x = -w / 2 + i * w * 0.095
    r.slab(
      [
        [x, -h / 2],
        [x + w * 0.085, -h / 2],
        [x + w * 0.085 + h * 0.24, h / 2],
        [x + h * 0.24, h / 2],
      ],
      0,
      1.8,
      enamel(c),
      0.3
    )
  }
  letter(r, 'M3', {
    h,
    weight: h * 0.24,
    lean: 0.24,
    gap: 0.22,
    x: w * 0.17,
    fit: w * 0.62,
    z: 0,
    depth: 2.2,
    skin: chrome,
  })
}

import type { Loop, V } from './outline.ts'
import type { Relief, Skin } from './relief.ts'

/** Pen strokes on a unit cap height, baseline at 0. The same skeletons are cast
 * in metal for badges and pressed into number plates, so a weight, slope and
 * width turn them into each lettering. An arc is [cx, cy, rx, ry, from, to] in
 * quarter turns, counter-clockwise when `to` is larger. */
type Stroke = (V | readonly [number, number, number, number, number, number])[]
type Glyph = { w: number; pen: Stroke[] }
const g = (w: number, ...pen: Stroke[]): Glyph => ({ w, pen })
const top = 1

const glyphs: Record<string, Glyph> = {
  A: g(
    0.66,
    [
      [0, 0],
      [0.33, top],
      [0.66, 0],
    ],
    [
      [0.12, 0.33],
      [0.54, 0.33],
    ]
  ),
  B: g(0.56, [
    [0, 0.52],
    [0.3, 0.52],
    [0.3, 0.76, 0.24, 0.24, -1, 1],
    [0, top],
    [0, 0],
    [0.3, 0],
    [0.3, 0.26, 0.26, 0.26, -1, 1],
    [0.2, 0.52],
  ]),
  C: g(0.6, [
    [0.3, 0.7, 0.3, 0.3, 0.2, 2],
    [0.3, 0.3, 0.3, 0.3, 2, 3.8],
  ]),
  D: g(0.6, [
    [0, 0],
    [0, top],
    [0.26, top],
    [0.26, 0.66, 0.34, 0.34, 1, 0],
    [0.26, 0.34, 0.34, 0.34, 0, -1],
    [0, 0],
  ]),
  E: g(
    0.5,
    [
      [0.5, top],
      [0, top],
      [0, 0],
      [0.5, 0],
    ],
    [
      [0, 0.52],
      [0.43, 0.52],
    ]
  ),
  F: g(
    0.5,
    [
      [0.5, top],
      [0, top],
      [0, 0],
    ],
    [
      [0, 0.5],
      [0.42, 0.5],
    ]
  ),
  G: g(0.62, [
    [0.31, 0.7, 0.31, 0.3, 0.2, 2],
    [0.31, 0.3, 0.31, 0.3, 2, 4],
    [0.62, 0.47],
    [0.36, 0.47],
  ]),
  H: g(
    0.58,
    [
      [0, 0],
      [0, top],
    ],
    [
      [0.58, 0],
      [0.58, top],
    ],
    [
      [0, 0.51],
      [0.58, 0.51],
    ]
  ),
  I: g(0, [
    [0, 0],
    [0, top],
  ]),
  J: g(0.42, [
    [0.42, top],
    [0.42, 0.24],
    [0.2, 0.23, 0.22, 0.23, 0, -1.8],
  ]),
  K: g(
    0.58,
    [
      [0, 0],
      [0, top],
    ],
    [
      [0.56, top],
      [0.02, 0.4],
    ],
    [
      [0.2, 0.58],
      [0.58, 0],
    ]
  ),
  L: g(0.48, [
    [0, top],
    [0, 0],
    [0.48, 0],
  ]),
  M: g(0.76, [
    [0, 0],
    [0, top],
    [0.38, 0.32],
    [0.76, top],
    [0.76, 0],
  ]),
  N: g(0.6, [
    [0, 0],
    [0, top],
    [0.6, 0],
    [0.6, top],
  ]),
  O: g(0.64, [
    [0.32, 0.68, 0.32, 0.32, 0, 2],
    [0.32, 0.32, 0.32, 0.32, 2, 4],
    [0.64, 0.68],
  ]),
  P: g(0.55, [
    [0, 0],
    [0, top],
    [0.28, top],
    [0.28, 0.73, 0.27, 0.27, 1, -1],
    [0, 0.46],
  ]),
  Q: g(
    0.64,
    [
      [0.32, 0.68, 0.32, 0.32, 0, 2],
      [0.32, 0.32, 0.32, 0.32, 2, 4],
      [0.64, 0.68],
    ],
    [
      [0.4, 0.24],
      [0.68, -0.06],
    ]
  ),
  R: g(
    0.57,
    [
      [0, 0],
      [0, top],
      [0.28, top],
      [0.28, 0.74, 0.27, 0.26, 1, -1],
      [0, 0.48],
    ],
    [
      [0.28, 0.48],
      [0.57, 0],
    ]
  ),
  S: g(0.54, [
    [0.28, 0.76, 0.25, 0.24, 0.25, 2.55],
    [0.28, 0.27, 0.27, 0.27, 0.62, -1.75],
  ]),
  T: g(
    0.58,
    [
      [0, top],
      [0.58, top],
    ],
    [
      [0.29, top],
      [0.29, 0],
    ]
  ),
  U: g(0.58, [
    [0, top],
    [0, 0.29],
    [0.29, 0.29, 0.29, 0.29, 2, 4],
    [0.58, top],
  ]),
  V: g(0.64, [
    [0, top],
    [0.32, 0],
    [0.64, top],
  ]),
  W: g(0.94, [
    [0, top],
    [0.23, 0],
    [0.47, 0.86],
    [0.71, 0],
    [0.94, top],
  ]),
  X: g(
    0.6,
    [
      [0, 0],
      [0.6, top],
    ],
    [
      [0, top],
      [0.6, 0],
    ]
  ),
  Y: g(
    0.6,
    [
      [0, top],
      [0.3, 0.46],
      [0.6, top],
    ],
    [
      [0.3, 0.46],
      [0.3, 0],
    ]
  ),
  Z: g(0.56, [
    [0, top],
    [0.56, top],
    [0, 0],
    [0.56, 0],
  ]),
  0: g(0.52, [
    [0.26, 0.7, 0.26, 0.3, 0, 2],
    [0.26, 0.3, 0.26, 0.3, 2, 4],
    [0.52, 0.7],
  ]),
  1: g(0.24, [
    [0, 0.7],
    [0.24, top],
    [0.24, 0],
  ]),
  2: g(0.52, [
    [0.26, 0.74, 0.25, 0.26, 1.85, -0.35],
    [0, 0],
    [0.54, 0],
  ]),
  3: g(0.52, [
    [0.25, 0.76, 0.22, 0.24, 1.8, -1],
    [0.2, 0.52],
    [0.25, 0.27, 0.27, 0.27, 1, -1.85],
  ]),
  4: g(
    0.56,
    [
      [0.3, top],
      [0, 0.27],
      [0.56, 0.27],
    ],
    [
      [0.4, 0.55],
      [0.4, 0],
    ]
  ),
  5: g(0.52, [
    [0.48, top],
    [0.07, top],
    [0.03, 0.5],
    [0.25, 0.32, 0.27, 0.32, 1.45, -1.75],
  ]),
  6: g(0.52, [
    [0.4, top],
    [0.04, 0.45],
    [0.26, 0.28, 0.26, 0.28, 1.7, -2.3],
  ]),
  7: g(0.5, [
    [0, top],
    [0.5, top],
    [0.17, 0],
  ]),
  8: g(0.52, [[0.26, 0.76, 0.22, 0.24, -1, 3]], [[0.26, 0.27, 0.26, 0.26, 1, 5]]),
  9: g(0.52, [
    [0.12, 0],
    [0.48, 0.55],
    [0.26, 0.72, 0.26, 0.28, -0.3, 3.7],
  ]),
  '-': g(0.24, [
    [0, 0.44],
    [0.24, 0.44],
  ]),
  '.': g(0.02, [
    [0, 0],
    [0.02, 0],
  ]),
  '·': g(0.02, [
    [0, 0.45],
    [0.02, 0.45],
  ]),
  '×': g(
    0.4,
    [
      [0, 0.24],
      [0.4, 0.66],
    ],
    [
      [0, 0.66],
      [0.4, 0.24],
    ]
  ),
  ' ': g(0.28),
}
const derived: Record<string, [string, Stroke[]]> = {
  Ă: ['A', [[[0.33, 1.32, 0.15, 0.13, 2, 4]]]],
  Ș: [
    'S',
    [
      [
        [0.27, -0.14],
        [0.24, -0.3],
      ],
    ],
  ],
  Ț: [
    'T',
    [
      [
        [0.29, -0.14],
        [0.26, -0.3],
      ],
    ],
  ],
  Š: [
    'S',
    [
      [
        [0.12, 1.36],
        [0.28, 1.2],
        [0.44, 1.36],
      ],
    ],
  ],
}
for (const [k, [base, marks]] of Object.entries(derived))
  glyphs[k] = { w: glyphs[base].w, pen: [...glyphs[base].pen, ...marks] }
// Cyrillic shares most capitals with the Latin set.
for (const [k, base] of Object.entries({
  А: 'A',
  В: 'B',
  С: 'C',
  Е: 'E',
  Н: 'H',
  К: 'K',
  М: 'M',
  О: 'O',
  Р: 'P',
  Т: 'T',
  Х: 'X',
}))
  glyphs[k] = glyphs[base]
Object.assign(glyphs, {
  Г: g(0.48, [
    [0, 0],
    [0, top],
    [0.48, top],
  ]),
  Л: g(0.62, [
    [0, 0],
    [0.08, 0.04],
    [0.18, top],
    [0.62, top],
    [0.62, 0],
  ]),
  И: g(0.6, [
    [0, top],
    [0, 0],
    [0.6, top],
    [0.6, 0],
  ]),
  З: glyphs['3'],
  У: g(
    0.58,
    [
      [0, top],
      [0.31, 0.36],
    ],
    [
      [0.58, top],
      [0.24, 0.1],
      [0.06, 0],
    ]
  ),
  Д: g(
    0.7,
    [
      [0.08, 0.02],
      [0.2, top],
      [0.58, top],
      [0.58, 0.02],
    ],
    [
      [0, -0.16],
      [0, 0.02],
      [0.7, 0.02],
      [0.7, -0.16],
    ]
  ),
  П: g(0.58, [
    [0, 0],
    [0, top],
    [0.58, top],
    [0.58, 0],
  ]),
})

const bowl = (a: number, b: number) => [0.22, 0.34, 0.22, 0.34, a, b] as const
Object.assign(glyphs, {
  a: g(
    0.44,
    [bowl(0, 4)],
    [
      [0.44, 0.68],
      [0.44, 0],
    ]
  ),
  b: g(
    0.44,
    [
      [0, top],
      [0, 0],
    ],
    [bowl(-2, 2)]
  ),
  c: g(0.4, [bowl(0.7, 3.3)]),
  d: g(
    0.44,
    [bowl(0, 4)],
    [
      [0.44, top],
      [0.44, 0],
    ]
  ),
  e: g(0.44, [[0.02, 0.36], [0.44, 0.36], bowl(0, 3.4)]),
  i: g(
    0,
    [
      [0, 0],
      [0, 0.68],
    ],
    [
      [0, 0.93],
      [0, top],
    ]
  ),
  k: g(
    0.4,
    [
      [0, 0],
      [0, top],
    ],
    [
      [0.38, 0.68],
      [0.02, 0.3],
    ],
    [
      [0.14, 0.4],
      [0.4, 0],
    ]
  ),
  l: g(0, [
    [0, 0],
    [0, top],
  ]),
  m: g(
    0.68,
    [
      [0, 0],
      [0, 0.68],
    ],
    [
      [0, 0.42],
      [0.17, 0.48, 0.17, 0.2, 2, 0],
      [0.34, 0],
    ],
    [
      [0.34, 0.42],
      [0.51, 0.48, 0.17, 0.2, 2, 0],
      [0.68, 0],
    ]
  ),
  n: g(
    0.4,
    [
      [0, 0],
      [0, 0.68],
    ],
    [
      [0, 0.42],
      [0.2, 0.46, 0.2, 0.22, 2, 0],
      [0.4, 0],
    ]
  ),
  o: g(0.44, [bowl(0, 4)]),
  p: g(
    0.44,
    [
      [0, 0.68],
      [0, -0.3],
    ],
    [bowl(-2, 2)]
  ),
  r: g(
    0.26,
    [
      [0, 0],
      [0, 0.68],
    ],
    [
      [0, 0.4],
      [0.2, 0.44, 0.2, 0.24, 2, 0.9],
    ]
  ),
  s: g(0.36, [
    [0.19, 0.52, 0.17, 0.16, 0.3, 2.55],
    [0.19, 0.18, 0.18, 0.18, 0.62, -1.7],
  ]),
  t: g(
    0.28,
    [
      [0.1, 0.95],
      [0.1, 0.17],
      [0.25, 0.17, 0.15, 0.17, 2, 3.1],
    ],
    [
      [0, 0.68],
      [0.28, 0.68],
    ]
  ),
  u: g(
    0.42,
    [
      [0, 0.68],
      [0, 0.21],
      [0.21, 0.21, 0.21, 0.21, 2, 4],
      [0.42, 0.68],
    ],
    [
      [0.42, 0.68],
      [0.42, 0],
    ]
  ),
  v: g(0.42, [
    [0, 0.68],
    [0.21, 0],
    [0.42, 0.68],
  ]),
} satisfies Record<string, Glyph>)
// The small letter that opens a Soviet number.
glyphs['я'] = g(
  0.46,
  [
    [0.46, 0],
    [0.46, 0.7],
    [0.22, 0.7],
    [0.22, 0.51, 0.2, 0.19, 1, 3],
    [0.46, 0.32],
  ],
  [
    [0.24, 0.32],
    [0, 0],
  ]
)
glyphs['Ë'] = {
  w: 0.5,
  pen: [
    ...glyphs.E.pen,
    [
      [0.13, 1.24],
      [0.13, 1.3],
    ],
    [
      [0.37, 1.24],
      [0.37, 1.3],
    ],
  ],
}

export type Lettering = {
  /** Cap height and stroke weight. */
  h: number
  weight: number
  /** Extra space between letters, stretch across, and slope. All relative. */
  gap?: number
  wide?: number
  lean?: number
  /** Feet across the ends of upright strokes, relative to the cap height. */
  serif?: number
  n?: number
}
/** Pen lines of a word, centred on the origin. */
/** Uprights end level with the round letters, not half a stroke short of them. */
function footed(line: Loop, from: number, t: number): V {
  const [x, y] = line[from],
    [u, v] = line[from ? from - 1 : 1]
  const low = Math.abs(y - t / 2) < 1e-6,
    high = Math.abs(y - 1 + t / 2) < 1e-6
  if (!(low && v > y) && !(high && v < y)) return line[from]
  if (Math.abs(y - v) < Math.abs(x - u) * 0.8) return line[from]
  return [x + ((x - u) / Math.abs(y - v)) * (t / 2), low ? 0 : 1]
}
export function strokes(text: string, { h, weight, gap = 0.16, wide = 1, lean = 0, serif = 0, n = 5 }: Lettering) {
  const lines: Loop[] = [],
    feet: Loop[] = []
  const t = weight / h
  let x = 0
  for (const letter of text) {
    const glyph = glyphs[letter]
    if (!glyph) throw Error(`No letter ${letter}`)
    for (const pen of glyph.pen) {
      const line: V[] = []
      for (const p of pen) {
        if (p.length === 2) line.push([p[0], p[1]])
        else {
          const [cx, cy, rx, ry, from, to] = p
          const count = Math.max(2, Math.round(n * Math.abs(to - from)))
          for (let i = 0; i <= count; i++) {
            const a = ((from + ((to - from) * i) / count) * Math.PI) / 2
            line.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)])
          }
        }
      }
      const clean = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 1e-4)
      // Keep the ink inside the cap height.
      const ink = clean.map(([px, py]): V => [x + px * wide, t / 2 + py * (1 - t)])
      if (clean.length > 1) for (const from of [0, clean.length - 1]) ink[from] = footed(ink, from, t)
      lines.push(ink)
      if (serif)
        for (const [end, next] of [
          [0, 1],
          [ink.length - 1, ink.length - 2],
        ]) {
          const [px, py] = ink[end]
          if (Math.abs(ink[next][1] - py) < 0.4 || Math.abs(py - 0.5) < 0.4 - t / 2) continue
          const y = py < 0.5 ? t * 0.3 : 1 - t * 0.3
          feet.push([
            [px - serif, y],
            [px + serif, y],
          ])
        }
    }
    x += glyph.w * wide + t + gap
  }
  const width = Math.max(0, x - gap - t)
  const set = (loops: Loop[]) =>
    loops.map((line) => line.map(([px, py]): V => [(px - width / 2 + lean * (py - 0.5)) * h, (py - 0.5) * h]))
  return { width: (width + t) * h, lines: set(lines), feet: set(feet) }
}

export type Cast = Lettering & {
  x?: number
  y?: number
  z: number
  depth: number
  skin: Skin
  /** Total width to fit, by changing the stretch of the letters. */
  fit?: number
  sides?: number
}
/** Raised letters on a badge. */
export function letter(r: Relief, text: string, c: Cast) {
  const n = r.fine ? (c.n ?? 4) : 1
  let word = strokes(text, { ...c, n })
  if (c.fit)
    word = strokes(text, {
      ...c,
      n,
      wide: (c.wide ?? 1) * (c.fit / word.width),
      gap: ((c.gap ?? 0.16) * c.fit) / word.width,
    })
  const cast = (line: Loop, weight: number, i: number) =>
    // Crossing strokes differ by a hair, so that no two faces coincide.
    r.line(
      line.map(([x, y]): V => [x + (c.x ?? 0), y + (c.y ?? 0)]),
      weight,
      c.z,
      c.depth + 0.03 * (i % 3),
      c.skin,
      { sides: c.sides ?? (r.fine ? 3 : 1) }
    )
  word.lines.forEach((line, i) => cast(line, c.weight, i))
  if (r.fine) word.feet.forEach((line, i) => cast(line, c.weight * 0.6, i + 1))
  return word.width
}

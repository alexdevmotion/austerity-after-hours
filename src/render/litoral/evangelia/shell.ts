import { railings, shipStations as stations, wreckSide } from '../../../city/litoral/hulls.ts'
import {
  bulkheads,
  bulwarks,
  casing,
  deckAt,
  flights,
  floors,
  gaps,
  guardrails,
  hatch,
  heightOf,
  house,
  ladders,
  roomAt,
  walls,
  type Floor,
  type Hole,
  type Wall,
} from '../../../litoral/epava/plan.ts'
import { plot, type Picture } from './atlas.ts'
import { lights, wounds, type Wound } from './light.ts'
import { boat } from './sizes.ts'
import { chance, cuts, type Flat, type Ship, type V, type Yard } from './yard.ts'

const { max, min, abs, hypot, floor, cos, sin, PI, ceil } = Math
/** Paint schemes, as sRGB. */
export const hue = {
  hull: 0x5b463c,
  boot: 0x7a3426,
  house: 0xb9b196,
  indoor: 0xa9b39a,
  lower: 0x5f7567,
  engine: 0x8f9a86,
  deck: 0x6d5a4a,
  buff: 0xb98b52,
  black: 0x24201e,
  yellow: 0xb8902e,
  white: 0xcfc8b4,
  red: 0x8a2d22,
  rope: 0x8a7a55,
} as const

/** A point of the shell. `row` runs over the ribs: 0 at the turn of the
 * bilge, 1 at the waterline, 4 at the deck edge. */
export function skin(x: number, row: number, side: number, inset = 0): V {
  let i = 0
  while (i < stations.length - 2 && x > stations[i + 1][0]) i++
  const t = (x - stations[i][0]) / (stations[i + 1][0] - stations[i][0])
  const low = min(3, max(0, floor(row))),
    f = row - low
  const a = wreckSide(i, side, low),
    b = wreckSide(i + 1, side, low),
    c = wreckSide(i, side, low + 1),
    d = wreckSide(i + 1, side, low + 1)
  const at = (k: number) => (a[k] * (1 - t) + b[k] * t) * (1 - f) + (c[k] * (1 - t) + d[k] * t) * f
  return [at(0), at(1), at(2) - side * inset]
}
/** Outward normal, eased over the knuckles between two plates. */
function skinNormal(x: number, row: number, side: number): V {
  const p = skin(max(-68.6, x - 1.2), row, side),
    q = skin(min(68.6, x + 1.2), row, side),
    r = skin(x, max(0, row - 0.35), side),
    s = skin(x, min(4, row + 0.35), side)
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    v = [s[0] - r[0], s[1] - r[1], s[2] - r[2]]
  let n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const l = hypot(...n) * (n[2] * side < 0 ? -1 : 1) || 1
  n = [n[0] / l, n[1] / l, n[2] / l]
  return n
}
export const beamAt = (x: number, row = 4) => abs(skin(x, row, 1)[2])
/** Row of the shell at a height, amidships and near enough elsewhere. */
export function rowAt(x: number, y: number) {
  const top = deckAt(x)
  return y < 0.24
    ? (y + 1.6) / 1.84
    : y < 1.45
      ? 1 + (y - 0.24) / 1.21
      : y < top - 0.39
        ? 2 + (y - 1.45) / (top - 1.84)
        : min(4, 3 + (y - top + 0.39) / 0.39)
}

const turn = PI * 2
/** A torn edge around a hole: fills the rectangle a grid left out, up to a
 * ragged line, and curls the lip. `at` maps the rectangle to the surface. */
export function torn(
  y: Yard,
  mat: string,
  a0: number,
  a1: number,
  b0: number,
  b1: number,
  seed: number,
  at: (a: number, b: number, curl: number) => { p: V; n: V; t: Flat },
  flip = false,
  curl = 0.1
) {
  const ma = (a0 + a1) / 2,
    mb = (b0 + b1) / 2,
    ha = (a1 - a0) / 2,
    hb = (b1 - b0) / 2
  const n = 22
  const ring = Array.from({ length: n }, (_, i) => {
    // Every fourth ray or so has to meet a corner of the rectangle.
    const q = floor((i * 4) / n),
      f = (i * 4) / n - q
    const c: Flat[] = [
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ]
    const p = c[q],
      r = c[(q + 1) % 4]
    const near = (i * 4) % n < 4
    const u = near ? p[0] : p[0] + (r[0] - p[0]) * f,
      v = near ? p[1] : p[1] + (r[1] - p[1]) * f
    const k = (0.62 + 0.36 * chance(i, seed, 5)) / hypot(u, v) ** 0.75
    return { u, v, k: min(0.96, k), curl: curl * (0.2 + chance(i, seed, 8)) }
  })
  for (let i = 0; i < n; i++) {
    const p = ring[i],
      q = ring[(i + 1) % n]
    y.sheetOf(mat, 1, 2, (s, t) => {
      const e = s === (flip ? 1 : 0) ? p : q
      const k = 1 + (e.k - 1) * t
      return at(ma + ha * e.u * k, mb + hb * e.v * k, t === 1 ? e.curl : 0)
    })
  }
}

const inWound = (w: Wound, x: number, row: number, side: number) =>
  w.side === side && abs(x - w.x) < w.w && abs(row - w.row) < w.h
export function* shell(ship: Ship) {
  const yard = ship.part('deck')
  const xs = cuts(-68.64, 68.64, 2.3, [
    ...stations.map((s) => s[0]),
    ...wounds.flatMap((w) => [w.x - w.w, w.x + w.w]),
  ])
  const rows = cuts(0, 4, 0.5, [
    1,
    2,
    3,
    ...new Set(wounds.flatMap((w) => [w.row - w.h, w.row + w.h].map((r) => +r.toFixed(2)))),
  ])
  for (const side of [1, -1] as const) {
    for (const inner of [false, true]) {
      const inset = inner ? 0.07 : 0
      const cell = (y: Yard, x0: number, x1: number, r0: number, r1: number) =>
        y.sheetOf('steel', 1, 1, (u, v) => {
          const t = side > 0 !== inner ? u : 1 - u
          const x = x0 + (x1 - x0) * t,
            r = r0 + (r1 - r0) * v
          return point(x, r, 0)
        })
      const point = (x: number, r: number, curl: number) => {
        const p = skin(x, r, side, inset + (inner ? -curl : curl * 1.4))
        const n = skinNormal(x, r, side)
        return { p, n: (inner ? [-n[0], -n[1], -n[2]] : n) as V, t: [p[0] * side, p[1]] as Flat }
      }
      for (let i = 1; i < xs.length; i++) {
        const mid = (xs[i] + xs[i - 1]) / 2
        if (inner && (mid < bulkheads.stern || mid > bulkheads.fore)) continue
        if (i % 7 === 0) yield
        for (let j = 1; j < rows.length; j++) {
          const r = (rows[j] + rows[j - 1]) / 2
          if (wounds.some((w) => inWound(w, mid, r, side))) continue
          const [, y, z] = skin(mid, r, side)
          const to = inner ? ship.facing(mid, y - (r > 3.5 ? 0.3 : 0), z, 0, 0, -side).yard : yard
          if (inner && to === yard) continue
          to.laps = inner ? 0.45 : 1
          const low = y < 0.62
          to.paint(
            inner ? (mid < bulkheads.hold ? hue.engine : hue.indoor) : low ? hue.boot : hue.hull,
            inner ? 0.24 : low ? 0.16 : 0.2 + 0.16 * chance(i, 3, side),
            () => {
              // The water throws its light a little way up the plates.
              to.play = inner ? max(0, 0.9 - y * 0.2) : max(0, 0.5 - y * 0.17)
              cell(to, xs[i - 1], xs[i], rows[j - 1], rows[j])
              to.play = to.laps = 0
            }
          )
        }
      }
      for (const [k, w] of wounds.entries()) {
        if (w.side !== side) continue
        const y = inner
          ? ship.part(w.x > bulkheads.hold ? 'hold' : w.x > bulkheads.engine ? 'boilers' : 'engine')
          : yard
        y.laps = 0.35
        y.paint(inner ? hue.indoor : hue.hull, 0.04, () =>
          torn(y, 'sheet', w.x - w.w, w.x + w.w, w.row - w.h, w.row + w.h, k + 3, point, side < 0 !== inner)
        )
        y.laps = 0
      }
    }
    yield
  }
  // The transom and the stem are a hand wide, but the light finds them.
  for (const i of [0, stations.length - 1]) {
    const at = (s: number, r: number) => wreckSide(i, s, r)
    yard.paint(hue.hull, 0.2, () => {
      for (let r = 1; r < 5; r++)
        yard.face('steel', [at(i ? 1 : -1, r - 1), at(i ? -1 : 1, r - 1), at(i ? -1 : 1, r), at(i ? 1 : -1, r)])
    })
  }
  yield
  frames(ship)
  yield
  yield* rim(yard)
}

/** Ribs, beams and stringers of the three compartments below. */
function frames(ship: Ship) {
  const across = [0.3, 1, 1.6, 2, 2.5, 3, 3.75]
  for (let x = bulkheads.stern + 0.75; x < bulkheads.fore; x += 1.524) {
    const zone = x > bulkheads.hold ? 'hold' : x > bulkheads.engine ? 'boilers' : 'engine'
    const y = ship.part(zone)
    y.paint(zone === 'hold' ? hue.indoor : hue.engine, 0.2 + 0.2 * chance(x), () => {
      for (const side of [1, -1]) {
        const hurt = wounds.find((w) => w.side === side && abs(w.x - x) < w.w * 0.8)
        for (let i = 1; i < across.length; i++) {
          const m = (across[i] + across[i - 1]) / 2
          if (hurt && abs(m - hurt.row) < hurt.h + 0.12) continue
          const a = skin(x, across[i - 1], side, 0.07),
            b = skin(x, across[i], side, 0.07),
            c = skin(x, across[i], side, 0.27),
            d = skin(x, across[i - 1], side, 0.27)
          y.play = a[1] < 2 ? 0.5 : 0
          y.card('steel', a, b, c, d, [
            [0, a[1]],
            [0, b[1]],
            [0.2, b[1]],
            [0.2, a[1]],
          ])
          const w = 0.055
          const f: V[] = [
            [d[0] - w, d[1], d[2]],
            [d[0] + w, d[1], d[2]],
            [c[0] + w, c[1], c[2]],
            [c[0] - w, c[1], c[2]],
          ]
          y.face('steel', side > 0 ? [f[1], f[0], f[3], f[2]] : f)
          y.play = 0
        }
      }
      // Deck beams stop at the coaming of the open hatch.
      const top = deckAt(x) - 0.15,
        wide = beamAt(x, 3.6) - 0.1
      const open = x > hatch.x0 && x < hatch.x1 ? hatch.z + 0.05 : x < -4 && x > -15 ? 2.5 : 0
      const spans: Flat[] = open
        ? [
            [-wide, -open],
            [open, wide],
          ]
        : [[-wide, wide]]
      for (const [z0, z1] of spans) {
        const n = max(1, ceil((z1 - z0) / 2.4))
        for (let k = 0; k < n; k++)
          y.beam(
            'steel',
            [x, top - 0.12, z0 + ((z1 - z0) * k) / n],
            [x, top - 0.12, z0 + ((z1 - z0) * (k + 1)) / n],
            0.07,
            0.24
          )
      }
    })
  }
  // Refrigerated holds were lined: what is left of the cork battens.
  const hold = ship.part('hold')
  for (const side of [1, -1])
    for (let row = 0; row < 5; row++)
      for (let x = bulkheads.hold + 0.8; x < bulkheads.fore - 3; x += 3.048) {
        if (chance(x, row, side) < 0.5 || (side > 0 && x > 11.5 && x < 18.5 && row < 2)) continue
        const y = 1.5 + row * 0.86
        const a = skin(x, rowAt(x, y), side, 0.31),
          b = skin(x + 3, rowAt(x + 3, y - 0.12 * chance(row, x)), side, 0.31)
        hold.paint(0x6c5a44, 0.05, () => hold.beam('wood', a, b, 0.04, 0.19))
      }
}

/** The low plate around the weather deck, its cap, and the rails above. */
function* rim(y: Yard) {
  for (const side of [1, -1]) {
    const xs = cuts(-67.9, 68.5, 1.9, [
      59.413,
      ...gaps.filter((g) => g.side === side).flatMap((g) => [g.x0, g.x1]),
      ...stations.map((s) => s[0]),
    ])
    for (let i = 1; i < xs.length; i++) {
      const a = xs[i - 1],
        b = xs[i],
        m = (a + b) / 2
      if (gaps.some((g) => g.side === side && m > g.x0 && m < g.x1)) continue
      const h = m > 59.413 ? 0.946 : 0.413
      const p = skin(a, 4, side),
        q = skin(b, 4, side)
      const up = (v: V, t: number): V => [v[0], v[1] + t, v[2]]
      const inward = (v: V): V => [v[0], v[1], v[2] - side * 0.05]
      const tag = (v: V, t: number): Flat => [v[0], v[1] + t]
      y.paint(m > 59.413 ? hue.hull : hue.house, 0.18 + 0.2 * chance(i, 9, side), () => {
        const out = [p, q, up(q, h), up(p, h)],
          uv = [tag(p, 0), tag(q, 0), tag(q, h), tag(p, h)]
        const inn = [inward(q), inward(p), up(inward(p), h), up(inward(q), h)],
          uw = [tag(q, 0), tag(p, 0), tag(p, h), tag(q, h)]
        const flip = <E>(l: E[]) => (side > 0 ? l : [l[1], l[0], l[3], l[2]])
        y.face('steel', flip(out), flip(uv))
        y.face('steel', flip(inn), flip(uw))
        y.beam('steel', up(p, h), up(q, h), 0.13, 0.035)
        if (m > 59.413) {
          const foot = inward(up(p, 0)),
            top = inward(up(p, h - 0.05))
          y.card(
            'sheet',
            foot,
            [foot[0], foot[1], foot[2] - side * 0.42],
            [top[0], top[1], top[2] - side * 0.05],
            top
          )
        }
      })
    }
  }
  yield
  for (const { span, side, tops } of railings) {
    const a = stations[span][0],
      b = stations[span + 1][0]
    const at = (j: number, h: number): V => {
      const p = skin(a + ((b - a) * j) / tops.length, 4, side)
      return [p[0], p[1] + h, p[2] - side * 0.03]
    }
    const gone = (j: number) => {
      const x = a + ((b - a) * j) / tops.length
      return gaps.some((g) => g.side === side && x > g.x0 - 0.2 && x < g.x1 + 0.2)
    }
    y.paint(hue.white, 0.3, () => {
      tops.forEach((whole, j) => {
        if (gone(j)) return
        const lean = (chance(span, j, side) - 0.5) * 0.16
        const top = at(j, 1.22)
        y.pipe('steel', at(j, 0.38), [top[0] + lean, top[1], top[2]], 0.022, 4)
        if (!whole || gone(j + 1)) {
          // A bar that let go at one end hangs from the other.
          if (chance(j, span, side + 4) > 0.45) {
            const p = at(j, 1.2)
            y.pipe('steel', p, [p[0] + 0.5, p[1] - 0.7, p[2] + side * 0.12], 0.018, 5)
          }
          return
        }
        y.pipe('steel', top, at(j + 1, 1.22), 0.024, 4)
        if (chance(j, span, side + 2) > 0.3) y.pipe('steel', at(j, 0.96), at(j + 1, 0.96), 0.014, 3)
        if (chance(j, span, side + 7) > 0.45)
          y.pipe('steel', at(j, 0.68), at(j + 1, 0.68 - 0.1 * chance(j)), 0.014, 3)
      })
    })
  }
}

// -- Decks --------------------------------------------------------------------
const lines = (axis: 'x' | 'z') => walls.filter((w) => w.axis === axis).map((w) => w.at)
const crossX = lines('x'),
  crossZ = lines('z')
const inside = (r: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) =>
  x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1
export function* decks(ship: Ship) {
  for (const f of floors) {
    if (f.bed || f.kind === 'stair') continue
    yield* deck(ship, f)
    yield
  }
  sand(ship)
  stairs(ship)
  yield
}
function* deck(ship: Ship, f: Floor) {
  const below = f.y < 5 && !f.sheer
  const holes = f.sheer ? lights.boilers : []
  const xs = cuts(f.x0, f.x1, 1.9, [
      ...crossX,
      ...holes.flatMap((h) => [h.x0, h.x1]),
      ...(f.sheer ? stations.map((s) => s[0]) : []),
      ...(below ? [-15, -4] : []),
    ]),
    zs = cuts(f.z0, f.z1, 1.7, [...crossZ, ...holes.flatMap((h) => [h.z0, h.z1]), -7.4, 7.4])
  const clip = (x: number, z: number, top: number) => {
    if (!f.sheer && !below) return z
    const w = f.sheer ? beamAt(x) : beamAt(x, rowAt(x, top)) - 0.07
    return max(-w, min(w, z))
  }
  const mat = f.kind === 'grate' ? 'grate' : f.kind === 'wood' ? 'wood' : 'steel'
  for (let i = 1; i < xs.length; i++) {
    if (i % 9 === 0) yield
    for (let j = 1; j < zs.length; j++) {
      const x0 = xs[i - 1],
        x1 = xs[i]
      const mx = (x0 + x1) / 2,
        mz = (zs[j - 1] + zs[j]) / 2
      if (holes.some((h) => inside(h, mx, mz))) continue
      // Boilers stand through the plates of their room.
      if (f.kind === 'grate' && f.y < 1 && mx > 0.6 && mx < 6.2 && abs(abs(mz) - 3.1) < 1.3) continue
      const corner = (x: number, z: number, d: number): V => {
        const y = heightOf(f, x, z)
        return [x, y - d, clip(x, z, y)]
      }
      const quad = (d: number) => [
        corner(x0, zs[j], d),
        corner(x1, zs[j], d),
        corner(x1, zs[j - 1], d),
        corner(x0, zs[j - 1], d),
      ]
      const top = quad(0)
      if (abs(top[0][2] - top[3][2]) + abs(top[1][2] - top[2][2]) < 0.02) continue
      const cz = (top[0][2] + top[1][2] + top[2][2] + top[3][2]) / 4
      const y = heightOf(f, mx, mz)
      const above = ship.facing(mx, y, cz, 0, 1, 0)
      if (mat === 'grate') {
        // Plates here and there where a rung of the grating rusted through.
        above.yard.paint(hue.engine, 0, () => above.yard.face('grate', top))
        continue
      }
      const under = ship.facing(mx, y - f.t, cz, 0, -1, 0)
      const indoor =
        above.room && above.room.zone !== 'deck' && !(above.room.id === 'landing' && abs(cz) > house.z)
      above.yard.paint(
        mat === 'wood' ? 0xa59679 : below ? 0x6a4a3c : indoor ? 0x7c3f31 : hue.deck,
        mat === 'wood' ? 0.06 : below ? 0.2 : indoor ? 0.32 : 0.16,
        () => above.yard.face(mat, top)
      )
      if (f.sheer && under.yard === ship.part('deck')) continue
      const lid = [...quad(f.t)].reverse()
      under.yard.paint(f.sheer || below ? hue.engine : hue.white, 0.5, () => under.yard.face('steel', lid))
    }
  }
  // Edges of anything a visitor can see from the side.
  if (f.sheer) return
  const zone = roomAt((f.x0 + f.x1) / 2, f.y + 0.4, (f.z0 + f.z1) / 2)?.zone ?? 'deck'
  const y = ship.part(mat === 'wood' ? 'deck' : zone)
  const a = f.y - (mat === 'grate' ? 0.09 : f.t),
    b = f.y + (mat === 'wood' ? 0 : 0.002)
  y.paint(mat === 'wood' ? hue.house : hue.yellow, 0.3, () => {
    const w0 = below && f.z0 < -8 ? -beamAt(f.x0, 2.4) + 0.1 : f.z0,
      w1 = below && f.z1 > 8 ? beamAt(f.x0, 2.4) - 0.1 : f.z1
    const side = (p: V, q: V) =>
      y.face('sheet', [
        [p[0], a, p[2]],
        [q[0], a, q[2]],
        [q[0], b, q[2]],
        [p[0], b, p[2]],
      ])
    side([f.x0, 0, w1], [f.x1, 0, w1])
    side([f.x1, 0, w0], [f.x0, 0, w0])
    side([f.x1, 0, w1], [f.x1, 0, w0])
    side([f.x0, 0, w0], [f.x0, 0, w1])
  })
}
/** Sand and shells the breach has let in since 1968. */
function sand(ship: Ship) {
  const y = ship.part('hold')
  const f = floors.find((f) => f.bed)!
  const n = 44
  const at = (u: number, v: number): V => {
    const x = f.x0 + (f.x1 - f.x0) * u
    const w = beamAt(x, 0.6) - 0.08
    const z = -w + 2 * w * (1 - v)
    return [x, heightOf(f, x, z), z]
  }
  y.play = 0.16
  y.paint(0x94856a, 1, () =>
    y.sheetOf('sand', n, 34, (u, v) => {
      const p = at(u, v),
        a = at(min(1, u + 0.01), v),
        b = at(u, min(1, v + 0.01))
      const s: V = [a[0] - p[0], a[1] - p[1], a[2] - p[2]],
        t: V = [b[0] - p[0], b[1] - p[1], b[2] - p[2]]
      const k: V = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]
      const l = hypot(...k) || 1
      const m = k[1] < 0 ? -l : l
      return { p, n: [k[0] / m, k[1] / m, k[2] / m], t: [p[0], p[2]] }
    })
  )
  y.play = 0
}
function stairs(ship: Ship) {
  for (const s of flights) {
    const mid: V = [(s.x0 + s.x1) / 2, (s.y + s.y1) / 2 + 0.5, (s.z0 + s.z1) / 2]
    const room = roomAt(...mid)
    const y = ship.part(room?.zone ?? 'engine')
    const along = s.axis === 'x'
    const run = along ? s.x1 - s.x0 : s.z1 - s.z0,
      wide = along ? s.z1 - s.z0 : s.x1 - s.x0
    const n = max(2, Math.round(abs(s.y1 - s.y) / 0.21))
    const at = (t: number, across: number, h: number): V => {
      const y = s.y + (s.y1 - s.y) * t + h
      return along ? [s.x0 + run * t, y, s.z0 + across] : [s.x0 + across, y, s.z0 + run * t]
    }
    y.paint(room?.zone === 'engine' || room?.zone === 'boilers' ? hue.engine : hue.red, 0.3, () => {
      for (let i = 0; i <= n; i++) {
        const t = (i + 0.5) / (n + 1)
        const a = at(t, 0.05, -0.04),
          b = at(t, wide - 0.05, -0.04)
        y.beam('steel', a, b, 0.24, 0.035)
      }
      for (const c of [0.03, wide - 0.03]) {
        y.beam('steel', at(0, c, -0.12), at(1, c, -0.12), 0.05, 0.26)
        for (const t of [0.04, 0.5, 0.96]) y.pipe('steel', at(t, c, 0), at(t, c, 0.92), 0.018, 5)
        y.pipe('brass', at(0.02, c, 0.92), at(0.98, c, 0.92), 0.022, 6)
      }
    })
  }
}

// -- Walls --------------------------------------------------------------------
export function* partitions(ship: Ship) {
  for (const w of walls) {
    wall(ship, w)
    yield
  }
  top(ship)
  yield
}
function wall(ship: Ship, w: Wall) {
  const along = w.axis === 'z'
  const open = w.holes.filter((h) => h.kind !== 'shut')
  const across = w.axis === 'x' ? crossZ : crossX
  const as = cuts(w.from, w.to, 1.7, [...open.flatMap((h) => [h.a, h.b]), ...across]),
    ys = cuts(w.y0, w.y1, 1.35, [...open.flatMap((h) => [h.y0, h.y1]), 0.24, w.y0 + 1.15])
  const hull = w.axis === 'x' && w.from <= -8.9
  const fit = (a: number, y: number) => {
    if (!hull) return a
    const e = beamAt(w.at, rowAt(w.at, y)) - 0.05
    return max(-e, min(e, a))
  }
  for (const s of [1, -1] as const) {
    const face = w.at + s * 0.05
    const point = (a: number, y: number): V => (along ? [fit(a, y), y, face] : [face, y, fit(a, y)])
    // Seen from the side it faces, `a` runs to the right or to the left.
    const right = along === s > 0
    for (let i = 1; i < as.length; i++)
      for (let j = 1; j < ys.length; j++) {
        const a = (as[i] + as[i - 1]) / 2,
          y = (ys[j] + ys[j - 1]) / 2
        if (open.some((h) => a > h.a && a < h.b && y > h.y0 && y < h.y1)) continue
        const [l, r] = right ? [as[i - 1], as[i]] : [as[i], as[i - 1]]
        const q = [point(l, ys[j - 1]), point(r, ys[j - 1]), point(r, ys[j]), point(l, ys[j])]
        if (abs(q[0][along ? 0 : 2] - q[1][along ? 0 : 2]) + abs(q[3][along ? 0 : 2] - q[2][along ? 0 : 2]) < 0.02)
          continue
        const m = point(a, y)
        const seen = ship.facing(m[0], m[1], m[2], along ? 0 : s, 0, along ? s : 0)
        const { room } = seen
        if (hull && !room) continue
        const weather = w.out === s
        // The promenade is a room, but its walls belong to the view from the sea.
        const yard = weather ? ship.part('deck') : seen.yard
        const low = !weather && y < w.y0 + 1.15 && w.y0 > 6
        const machine = room?.zone === 'engine' || room?.zone === 'boilers'
        yard.room = weather ? undefined : room?.id
        yard.laps = weather ? 0.6 : hull ? 0.5 : 0.25
        yard.play = hull && y < 3 ? 0.6 : 0
        yard.paint(
          weather
            ? hue.house
            : machine
              ? hue.engine
              : low
                ? hue.lower
                : room?.zone === 'hold'
                  ? hue.indoor
                  : hue.house,
          weather ? 0.42 : hull ? 0.24 : 0.55,
          () => yard.face('steel', q)
        )
        yard.play = yard.laps = 0
        yard.room = undefined
      }
    for (const h of w.holes) opening(ship, w, h, s, point)
  }
}
/** Frames, doors, port rims and the thickness of the plate around a hole. */
function opening(ship: Ship, w: Wall, h: Hole, s: 1 | -1, point: (a: number, y: number) => V) {
  const along = w.axis === 'z'
  const a = (h.a + h.b) / 2,
    y = (h.y0 + h.y1) / 2
  const m = point(a, y)
  const n: V = along ? [0, 0, s] : [s, 0, 0]
  const { yard, room } = ship.facing(m[0], m[1], m[2], ...n)
  yard.room = w.out === s ? undefined : room?.id
  const off = (p: V, d: number): V => [p[0] + n[0] * d, p[1], p[2] + n[2] * d]
  const weather = w.out === s
  const k = floor(h.a * 13 + w.at * 7 + h.y0)
  if (h.kind === 'port') {
    yard.paint(weather ? hue.house : 0x9a7a3c, weather ? 0.35 : 0.02, () => {
      const mat = weather ? 'steel' : 'brass'
      const ring = (r: number, d: number, i: number): V => {
        const t = (i / 16) * turn
        const p = point(a + cos(t) * r, y + sin(t) * r)
        return off(p, d)
      }
      const cw = along === s > 0
      for (let i = 0; i < 16; i++) {
        const [e, f] = cw ? [i, i + 1] : [i + 1, i]
        yard.face(mat, [ring(0.29, 0.03, e), ring(0.29, 0.03, f), ring(0.175, 0.045, f), ring(0.175, 0.045, e)])
        yard.face(mat, [ring(0.29, 0, e), ring(0.29, 0, f), ring(0.29, 0.03, f), ring(0.29, 0.03, e)])
        yard.face(mat, [
          ring(0.175, 0.045, e),
          ring(0.175, 0.045, f),
          ring(0.175, -0.05, f),
          ring(0.175, -0.05, e),
        ])
      }
    })
    // The deadlight still hangs from some of them.
    if (!weather && chance(k, 2) > 0.45)
      yard.paint(0x8d7a4e, 0.1, () => {
        const c = off(point(a, y + 0.3), 0.16)
        yard.lathe(
          'steel',
          c,
          [n[0] * 0.5, 1, n[2] * 0.5],
          [
            [0, -0.02],
            [0.19, -0.02],
            [0.19, 0.02],
            [0, 0.02],
          ],
          14
        )
      })
    // Rust weeps from the sill.
    decal(yard, 'drip', off(point(a, y - 0.42), 0.012), n, 0.3, 0.7, 0.55)
    yard.room = undefined
    return
  }
  const t = h.kind === 'glass' ? 0.05 : 0.08,
    d = h.kind === 'glass' ? 0.035 : 0.06
  yard.paint(weather ? hue.white : hue.lower, 0.34, () => {
    const bar = (p: V, q: V) => yard.beam('steel', off(p, d / 2), off(q, d / 2), along ? d : t, along ? t : d)
    const post = (e: number) => {
      const p = point(e, y)
      yard.box(
        'steel',
        p[0] + n[0] * (d / 2),
        h.y0,
        p[2] + n[2] * (d / 2),
        along ? t : d + 0.05,
        h.y1 - h.y0,
        along ? d + 0.05 : t
      )
    }
    post(h.a)
    post(h.b)
    bar(point(h.a, h.y1), point(h.b, h.y1))
    if (h.kind === 'glass') bar(point(h.a, h.y0), point(h.b, h.y0))
  })
  if (h.kind === 'glass' && s === 1) {
    // What the boys with slings missed.
    yard.paint(0x5b6e6a, 1, () => {
      for (const [e, v, r] of [
        [h.a, h.y0, 0.3],
        [h.b, h.y0, 0.22],
        [h.b, h.y1, 0.26],
      ]) {
        const g = r * (0.4 + chance(k, e, v))
        const p = point(e, v)
        const u = point(e + (e === h.a ? g : -g), v),
          q = point(e, v + (v === h.y0 ? g * 1.4 : -g * 1.4))
        yard.face('glass', [p, u, q])
        yard.face('glass', [q, u, p])
      }
    })
  }
  if (h.kind === 'shut') {
    leaf(yard, point(a, h.y0), n, h.b - h.a, h.y1 - h.y0, k)
  } else if (h.kind === 'door' && !weather && h.y0 > 6 && s === (chance(k, 5) > 0.5 ? 1 : -1)) {
    // Swung back against the bulkhead, on whichever side has the room.
    const wide = h.b - h.a
    const free = w.holes.every((o) => o === h || o.a > h.b + wide || o.b < h.b)
    const at = free && h.b + wide < w.to ? h.b + wide / 2 + 0.06 : h.a - wide / 2 - 0.06
    if (at - wide / 2 > w.from) {
      const p = point(at, h.y0)
      const r = roomAt(p[0] + n[0] * 0.3, y, p[2] + n[2] * 0.3)
      if (r?.id === room?.id) leaf(yard, p, n, wide - 0.04, h.y1 - h.y0 - 0.02, k)
    }
  }
  yard.room = undefined
}
/** A steel or panelled door lying against a wall. */
function leaf(y: Yard, foot: V, n: V, wide: number, high: number, k: number) {
  const yaw = Math.atan2(n[0], n[2])
  y.at(foot[0] + n[0] * 0.035, foot[1] + 0.03, foot[2] + n[2] * 0.035, yaw, () => {
    y.paint(chance(k, 7) > 0.5 ? 0x7c8a78 : 0x9c9278, 0.48, () => {
      y.box('steel', 0, 0, 0, wide, high - 0.03, 0.045, 0.012)
      for (const v of [0.22, high * 0.55])
        y.box('steel', 0, v, 0.024, wide - 0.22, high * 0.36, 0.014, 0.012, { back: true })
    })
    y.paint(0x9a7a3c, 0, () => {
      y.pipe('brass', [wide * 0.36, high * 0.5, 0.02], [wide * 0.36, high * 0.5, 0.09], 0.014, 6)
      y.pipe('brass', [wide * 0.36, high * 0.5, 0.085], [wide * 0.24, high * 0.49, 0.085], 0.012, 6)
    })
  })
}
/** A picture lying on a wall or a floor, `w` by `h` metres about `at`. */
export function decal(y: Yard, name: Picture, at: V, n: V, w: number, h: number, strength = 1, tilt = 0) {
  const flat = abs(n[1]) > 0.7
  const u: V = flat ? [cos(tilt), 0, -sin(tilt)] : [n[2] * cos(tilt), sin(tilt), -n[0] * cos(tilt)]
  const v: V = flat ? [-sin(tilt), 0, -cos(tilt)] : [-n[2] * sin(tilt), cos(tilt), n[0] * sin(tilt)]
  const p = (a: number, b: number): V => [
    at[0] + (u[0] * a * w) / 2 + (v[0] * b * h) / 2 + n[0] * 0.004,
    at[1] + (u[1] * a * w) / 2 + (v[1] * b * h) / 2 + n[1] * 0.004,
    at[2] + (u[2] * a * w) / 2 + (v[2] * b * h) / 2 + n[2] * 0.004,
  ]
  y.paint(0xffffff, strength, () => y.face('picture', [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], plot(name)))
}

/** The steel box over the engine casing, with its broken skylight. */
function top(ship: Ship) {
  const y = ship.part('deck'),
    e = ship.part('engine')
  const x0 = -17.14,
    x1 = -4.34,
    z = 3.6,
    a = boat.floor,
    b = boat.top,
    l = lights.engine
  const plates = (yard: Yard, at: number, up: boolean) => {
    const xs = cuts(up ? x0 : casing.x0, up ? x1 : casing.x1, 1.8, [l.x0, l.x1]),
      zs = cuts(up ? -z : casing.z0, up ? z : casing.z1, 1.8, [l.z0, l.z1])
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < zs.length; j++) {
        if (inside(l, (xs[i] + xs[i - 1]) / 2, (zs[j] + zs[j - 1]) / 2)) continue
        const q: V[] = [
          [xs[i - 1], at, zs[j]],
          [xs[i], at, zs[j]],
          [xs[i], at, zs[j - 1]],
          [xs[i - 1], at, zs[j - 1]],
        ]
        yard.face('steel', up ? q : q.reverse())
      }
  }
  y.paint(hue.house, 0.3, () => {
    plates(y, b, true)
    y.laps = 0.6
    const side = (p: Flat, q: Flat) => {
      const n = ceil(hypot(q[0] - p[0], q[1] - p[1]) / 1.8)
      for (let i = 0; i < n; i++) {
        const c = (t: number, h: number): V => [p[0] + (q[0] - p[0]) * t, h, p[1] + (q[1] - p[1]) * t]
        y.face('steel', [c(i / n, a), c((i + 1) / n, a), c((i + 1) / n, b), c(i / n, b)])
      }
    }
    side([x0, z], [x1, z])
    side([x1, z], [x1, -z])
    side([x1, -z], [x0, -z])
    side([x0, -z], [x0, z])
    y.laps = 0
  })
  e.paint(hue.white, 0.5, () => {
    plates(e, b - 0.05, false)
    const { x0: p, x1: q, z0: r, z1: s } = casing
    const low = a - 0.2
    const inner = (m: Flat, n: Flat) => {
      const k = ceil(hypot(n[0] - m[0], n[1] - m[1]) / 1.8)
      for (let i = 0; i < k; i++) {
        const c = (t: number, h: number): V => [m[0] + (n[0] - m[0]) * t, h, m[1] + (n[1] - m[1]) * t]
        e.face('steel', [c(i / k, low), c((i + 1) / k, low), c((i + 1) / k, b), c(i / k, b)])
      }
    }
    inner([p, r], [q, r])
    inner([q, r], [q, s])
    inner([q, s], [p, s])
    inner([p, s], [p, r])
  })
  // Skylight: a coaming, a ridge, and two of its six flaps still on.
  y.paint(hue.house, 0.35, () => {
    const w = l.x1 - l.x0,
      d = l.z1 - l.z0,
      mx = (l.x0 + l.x1) / 2,
      mz = (l.z0 + l.z1) / 2
    for (const s of [-1, 1]) {
      y.box('steel', mx, b, mz + (s * d) / 2, w + 0.1, 0.42, 0.06)
      y.box('steel', mx + (s * w) / 2, b, mz, 0.06, 0.42, d)
    }
    y.pipe('steel', [l.x0, b + 0.95, mz], [l.x1, b + 0.95, mz], 0.05)
    for (const x of [l.x0, mx - 0.6, mx + 0.6, l.x1])
      for (const s of [-1, 1]) y.pipe('steel', [x, b + 0.95, mz], [x, b + 0.4, mz + (s * d) / 2], 0.035)
    for (const [x, s] of [
      [l.x0 + 0.58, 1],
      [l.x1 - 0.58, -1],
    ]) {
      const p = (u: number, v: number): V => [x + u * 0.54, b + 0.98 - v * 0.55, mz + s * v * (d / 2)]
      y.card('sheet', p(-1, 0), p(1, 0), p(1, 1), p(-1, 1))
    }
  })
}

// -- Rails and ladders ----------------------------------------------------------
export function* rails(ship: Ship) {
  for (const [k, r] of guardrails.entries()) {
    const x = (r.x0 + r.x1) / 2,
      z = (r.z0 + r.z1) / 2
    const zone = roomAt(x, r.y0 + 0.6, z)?.zone ?? 'deck'
    const outside =
      zone === 'deck' || (zone === 'upper' && abs(z) > house.z) || (zone === 'bridge' && abs(z) > 6.6)
    const y = ship.part(outside ? 'deck' : zone)
    const along = r.x1 - r.x0 > r.z1 - r.z0
    const len = along ? r.x1 - r.x0 : r.z1 - r.z0
    const foot = r.y0 + 0.1,
      high = r.y1
    const at = (t: number, h: number): V => (along ? [r.x0 + len * t, h, z] : [x, h, r.z0 + len * t])
    const n = max(1, Math.round(len / 1.5))
    y.paint(zone === 'engine' ? hue.yellow : hue.white, 0.34, () => {
      for (let i = 0; i <= n; i++) {
        const lean = outside ? (chance(k, i, 3) - 0.5) * 0.07 : 0
        const p = at(i / n, foot),
          q = at(i / n, high)
        y.pipe('steel', p, along ? [q[0], q[1], q[2] + lean] : [q[0] + lean, q[1], q[2]], 0.021, 4)
        if (i === n) break
        // The top bar is what stops a visitor, so it always stands.
        for (const [h, luck] of [
          [high, 2],
          [foot + (high - foot) * 0.66, 0.8],
          [foot + (high - foot) * 0.34, 0.66],
        ])
          if (chance(k, i, h) < luck)
            y.pipe('steel', at(i / n, h), at((i + 1) / n, h), h === high ? 0.023 : 0.013, h === high ? 5 : 3)
      }
    })
  }
  yield
  const y = ship.part('deck')
  for (const w of bulwarks) {
    // Shelter plating beside the house, with freeing ports along its foot.
    const n = 14,
      s = w.z0 < 0 ? -1 : 1,
      z = (w.z0 + w.z1) / 2
    y.paint(hue.house, 0.36, () => {
      for (let i = 0; i < n; i++) {
        const a = w.x0 + ((w.x1 - w.x0) * i) / n,
          b = w.x0 + ((w.x1 - w.x0) * (i + 1)) / n
        const foot = i % 4 === 2 ? 0.55 : 0.02
        for (const e of [1, -1]) {
          const zz = z + e * 0.03
          const q: V[] = [
            [a, deckAt(a) + foot, zz],
            [b, deckAt(b) + foot, zz],
            [b, w.y1, zz],
            [a, w.y1, zz],
          ]
          y.laps = 0.5
          y.face('steel', e > 0 ? q : [q[1], q[0], q[3], q[2]])
          y.laps = 0
        }
        if (i)
          y.card(
            'sheet',
            [a, 6.1, z - s * 0.03],
            [a, 6.1, z - s * 0.34],
            [a, w.y1, z - s * 0.06],
            [a, w.y1, z - s * 0.03]
          )
      }
      y.beam('steel', [w.x0, w.y1, z], [w.x1, w.y1, z], 0.16, 0.05)
    })
  }
  for (const l of ladders) {
    const zone = l.id === 'hold' || l.id === 'tween' ? 'hold' : 'deck'
    const yard = ship.part(zone)
    const across: V = [abs(l.nz), 0, abs(l.nx)]
    const x = l.x + l.nx * 0.12,
      z = l.z + l.nz * 0.12
    const n = floor((l.y1 - l.y0) / 0.31)
    if (l.id === 'rope') {
      for (const s of [-1, 1])
        yard.paint(hue.rope, 1, () =>
          yard.run(
            'plain',
            [
              [l.x + s * 0.2, l.y1 + 0.35, l.z - 0.5],
              [l.x + s * 0.2, l.y1 + 0.02, l.z],
              [l.x + s * 0.21, l.y0 - 0.9, l.z + 0.02],
            ],
            0.014,
            5
          )
        )
      yard.paint(0x7b6a4c, 0.1, () => {
        for (let i = 0; i <= n; i++) {
          const y = l.y0 + i * 0.31
          yard.box('wood', l.x, y, l.z + 0.01, i % 6 === 5 ? 1.05 : 0.5, 0.035, 0.1, 0.008)
        }
      })
      continue
    }
    yard.paint(l.id === 'monkey' ? hue.white : hue.yellow, 0.24, () => {
      for (const s of [-1, 1]) {
        const e: V = [x + across[0] * s * 0.21, 0, z + across[2] * s * 0.21]
        const up = l.id === 'hold' ? 0 : 0.9
        yard.beam('steel', [e[0], l.y0, e[2]], [e[0], l.y1 + up, e[2]], 0.05, 0.02)
      }
      for (let i = 0; i <= n; i++) {
        if (l.id === 'hold' && i === 9) continue
        const y = l.y0 + 0.12 + i * 0.31
        yard.pipe(
          'steel',
          [x - across[0] * 0.21, y, z - across[2] * 0.21],
          [x + across[0] * 0.21, y, z + across[2] * 0.21],
          0.013,
          5
        )
      }
    })
  }
  yield
}

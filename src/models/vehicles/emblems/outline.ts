/** Plane geometry for badges: millimetres, x to the right, y up. */
export type V = readonly [number, number]
export type Loop = V[]

const area = (p: Loop) => {
  let sum = 0
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) sum += p[j][0] * p[i][1] - p[i][0] * p[j][1]
  return sum / 2
}
export const wind = (p: Loop, ccw = true): Loop => (area(p) > 0 === ccw ? p : [...p].reverse())

/** The SVG commands M L H V C Q A Z in absolute coordinates. `n` is the number of
 * chords per curve. Every subpath becomes one loop. */
export function path(d: string, n: number): Loop[] {
  const loops: Loop[] = []
  let at: V = [0, 0],
    loop: Loop = []
  for (const [, command, rest] of d.matchAll(/([MLHVCQAZ])([^MLHVCQAZ]*)/g)) {
    const a = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    const to = (p: V) => (loop.push(p), (at = p))
    if (command === 'M') {
      loops.push((loop = []))
      to([a[0], a[1]])
      for (let i = 2; i < a.length; i += 2) to([a[i], a[i + 1]])
    } else if (command === 'L') for (let i = 0; i < a.length; i += 2) to([a[i], a[i + 1]])
    else if (command === 'H') for (const x of a) to([x, at[1]])
    else if (command === 'V') for (const y of a) to([at[0], y])
    else if (command === 'C' || command === 'Q')
      for (let i = 0; i < a.length; i += command === 'C' ? 6 : 4) {
        const p = [
          at,
          ...Array.from({ length: command === 'C' ? 3 : 2 }, (_, k): V => [a[i + 2 * k], a[i + 2 * k + 1]]),
        ]
        for (let k = 1; k <= n; k++) to(bezier(p, k / n))
      }
    else if (command === 'A') {
      // Circular arcs only: radius, sweep (1 clockwise on a y-down drawing), end.
      const [r, sweep, x, y] = a
      const [ax, ay] = at
      const dx = x - ax,
        dy = y - ay,
        half = Math.hypot(dx, dy) / 2
      const lift = Math.sqrt(Math.max(0, r * r - half * half)) * (sweep ? 1 : -1)
      const cx = (ax + x) / 2 - (dy / (2 * half)) * lift,
        cy = (ay + y) / 2 + (dx / (2 * half)) * lift
      const from = Math.atan2(ay - cy, ax - cx)
      let turn = Math.atan2(y - cy, x - cx) - from
      if (sweep && turn < 0) turn += 2 * Math.PI
      if (!sweep && turn > 0) turn -= 2 * Math.PI
      for (let k = 1; k <= n; k++)
        to([cx + r * Math.cos(from + (turn * k) / n), cy + r * Math.sin(from + (turn * k) / n)])
    }
  }
  return loops.map((p) => {
    const [a, b] = [p[0], p[p.length - 1]]
    return p.length > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6 ? p.slice(0, -1) : p
  })
}
function bezier(p: V[], t: number): V {
  while (p.length > 1)
    p = p.slice(1).map((b, i): V => [p[i][0] + (b[0] - p[i][0]) * t, p[i][1] + (b[1] - p[i][1]) * t])
  return p[0]
}

export const ellipse = (x: number, y: number, a: number, b = a, n = 32, from = 0): Loop =>
  Array.from({ length: n }, (_, i): V => {
    const t = from + (2 * Math.PI * i) / n
    return [x + a * Math.cos(t), y + b * Math.sin(t)]
  })
export const arc = (x: number, y: number, a: number, b: number, from: number, to: number, n: number): Loop =>
  Array.from({ length: n + 1 }, (_, i): V => {
    const t = from + ((to - from) * i) / n
    return [x + a * Math.cos(t), y + b * Math.sin(t)]
  })
export const rect = (x: number, y: number, w: number, h: number, r = 0, n = 4): Loop => {
  if (!r)
    return [
      [x - w / 2, y - h / 2],
      [x + w / 2, y - h / 2],
      [x + w / 2, y + h / 2],
      [x - w / 2, y + h / 2],
    ]
  const corner = (sx: number, sy: number, q: number) =>
    arc(x + sx * (w / 2 - r), y + sy * (h / 2 - r), r, r, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2, n)
  return [...corner(1, 1, 0), ...corner(-1, 1, 1), ...corner(-1, -1, 2), ...corner(1, -1, 3)]
}
export const move = (p: Loop, f: (x: number, y: number) => V): Loop => p.map(([x, y]) => f(x, y))
/** Drops the points of an open line that lie within `slack` of it. */
export function simplify(p: Loop, slack: number): Loop {
  if (p.length < 3) return p
  const [ax, ay] = p[0],
    [bx, by] = p[p.length - 1]
  const long = Math.hypot(bx - ax, by - ay)
  let far = 0,
    at = 0
  for (let i = 1; i < p.length - 1; i++) {
    const [x, y] = p[i]
    const d =
      long > 1e-6 ? Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long : Math.hypot(x - ax, y - ay)
    if (d > far) [far, at] = [d, i]
  }
  if (far <= slack) return [p[0], p[p.length - 1]]
  return [...simplify(p.slice(0, at + 1), slack).slice(0, -1), ...simplify(p.slice(at), slack)]
}
export const mirror = (p: Loop): Loop => move([...p].reverse(), (x, y) => [-x, y])

/** Shrink an outline by `d`, or grow it when `d` is negative. */
export const inset = (p: Loop, d: number): Loop => offset(wind(p), d)
/** Move a loop to the left of its direction: into the metal, for an outline
 * wound counter-clockwise and for a hole wound clockwise. Corners stay sharp up
 * to three times the distance. */
export function offset(p: Loop, d: number): Loop {
  return p.map((b, i) => {
    const a = p[(i + p.length - 1) % p.length],
      c = p[(i + 1) % p.length]
    const [ux, uy] = unit(a, b),
      [vx, vy] = unit(b, c)
    const mx = -uy - vy,
      my = ux + vx
    const scale = d / Math.max(0.34, (mx * mx + my * my) / 2)
    return [b[0] + mx * scale, b[1] + my * scale]
  })
}
function unit(a: V, b: V): V {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    l = Math.hypot(x, y) || 1
  return [x / l, y / l]
}

import * as T from 'three'
import { Forms, type P } from './forms.ts'
import { patinaMetal } from './patina.ts'

type Plane = [number, number]
const oxidised = 0x52606a
const steel = 0x92999b
const polish = 0xc3c6be
const scale = 0x242a2c
const red = 0xbc3726

// Draw the die in millimetres. Its two cheeks and all the insets use the
// same shoulder angle. The screw, rack and jaw stay parallel.
const angle = 0.297
const c = Math.cos(angle),
  s = Math.sin(angle)
function cheek(x: number, y: number): Plane {
  return [c * x + s * y, 229 + c * y - s * x]
}
function head(x: number, y: number, z: number): P {
  return [...cheek(x, y), z]
}
function circle(x: number, y: number, radius: number, n: number): Plane[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i * Math.PI * 2) / n
    return [x + radius * Math.cos(a), y + radius * Math.sin(a)]
  })
}

/** Cut the openings through both faces. A continuous rubbed bevel catches
 * light even when the head is seen edge-on in the middle of a swing. */
function forge(
  f: Forms,
  path: Plane[],
  holes: Plane[][],
  thick: (y: number) => number,
  bevel: number,
  colour: number,
  sections: number[] = []
) {
  const edges = [path, ...holes].map((line, i) => {
    const points = line.map(([x, y]) => new T.Vector2(x, y))
    if (T.ShapeUtils.isClockWise(points) !== i > 0) points.reverse()
    return points
  })
  const loops = edges.map((line) =>
    line.map((v, i) => {
      const prev = line[(i + line.length - 1) % line.length],
        next = line[(i + 1) % line.length]
      const normal = (a: T.Vector2, b: T.Vector2) => new T.Vector2(a.y - b.y, b.x - a.x).normalize()
      const before = normal(prev, v),
        after = normal(v, next)
      const inset = before
        .clone()
        .add(after)
        .multiplyScalar(bevel / Math.max(0.65, 1 + before.dot(after)))
      return v.clone().add(inset)
    })
  )
  const p = (v: T.Vector2, sign: number, side = false): P => [v.x, v.y, sign * (thick(v.y) - (side ? bevel : 0))]
  const faces = T.ShapeUtils.triangulateShape(loops[0], loops.slice(1))
  const points = loops.flat()
  // Triangulation may bridge from the eye to the head. Split those faces
  // where the section thickens, so the two planes remain genuinely flat.
  function flat(polygon: T.Vector2[], k = 0) {
    if (k < sections.length) {
      const y = sections[k],
        before: T.Vector2[] = [],
        after: T.Vector2[] = []
      for (let i = 0; i < polygon.length; i++) {
        const a = polygon[i],
          b = polygon[(i + 1) % polygon.length]
        if (a.y <= y) before.push(a)
        if (a.y >= y) after.push(a)
        if ((a.y - y) * (b.y - y) < 0) {
          const v = a.clone().lerp(b, (y - a.y) / (b.y - a.y))
          before.push(v)
          after.push(v)
        }
      }
      if (before.length > 2) flat(before, sections.length)
      if (after.length > 2) flat(after, k + 1)
      return
    }
    for (const side of [-1, 1]) {
      const face = polygon.map((v) => p(v, side))
      if (side < 0) face.reverse()
      f.panel(colour, face, 0.63)
    }
  }
  for (const triangle of faces) flat(triangle.map((i) => points[i]))
  for (const [k, line] of edges.entries()) {
    const top = loops[k]
    for (let i = 0; i < line.length; i++) {
      const j = (i + 1) % line.length
      const a = line[i],
        b = line[j]
      f.panel(k ? scale : oxidised, [p(a, -1, true), p(b, -1, true), p(b, 1, true), p(a, 1, true)], 0.51)
      for (const d of [-1, 1]) {
        const v = [p(a, d, true), p(b, d, true), p(top[j], d), p(top[i], d)]
        if (d < 0) v.reverse()
        f.panel(polish, v, 0.84, [0.65, 0.65, 1, 1])
      }
    }
  }
}

function casting(f: Forms) {
  const die: Plane[] = [
    [-16, -48],
    [-15, 33],
    [-14.2, 115],
    [-15, 147],
    [-17, 162],
    [-21, 173],
    cheek(-22, -47),
    cheek(-36, -41),
    cheek(-47, -31),
    cheek(-52, -19),
    cheek(-54, -3),
    cheek(-54, 12),
    cheek(-51, 28),
    cheek(-46, 43),
    cheek(-39, 55),
    cheek(-32, 62),
    cheek(-24, 62),
    cheek(-21.5, 59),
    cheek(-21.5, 19),
    cheek(-18, 14.5),
    cheek(-13, 12.4),
    cheek(40, 12.4),
    cheek(43, 9),
    cheek(42, -3),
    cheek(37, -16),
    cheek(29, -27),
    cheek(25, -34),
    [19, 175],
    [16, 162],
    [14.5, 131],
    [15, 30],
    [16, -48],
    [19, -63],
    [20, -71],
    [19, -77],
    [16, -83],
    [11, -88],
    [5, -90],
    [-5, -90],
    [-11, -88],
    [-16, -83],
    [-19, -77],
    [-20, -71],
    [-19, -63],
  ]
  const cutout = [
    cheek(-24, -22),
    cheek(-22, -24),
    cheek(13, -24),
    cheek(15, -22),
    cheek(15, 0),
    cheek(13, 2),
    cheek(-22, 2),
    cheek(-24, 0),
  ]
  const thickness = (y: number) => 7.8 + 3.4 * T.MathUtils.clamp((y - 158) / 34, 0, 1)
  forge(f, die, [circle(0, -70, 9.1, 24), cutout], thickness, 1.9, steel, [158, 192])
  const moving = [
    cheek(-13, 13.2),
    cheek(49, 13.2),
    cheek(53, 15),
    cheek(55, 20),
    cheek(53, 25),
    cheek(42, 41),
    cheek(29, 53),
    cheek(21, 56),
    cheek(18, 55),
    cheek(17, 52),
    cheek(17, 22),
    cheek(14, 19),
    cheek(-13, 19),
  ]
  forge(f, moving, [], () => 10.35, 1.2, 0xa7a8a0)
  // The tongue of the sliding jaw runs inside the guide. Keep the dark
  // parting line above it without opening a gap through the tool.
  f.rod(scale, head(-12, 12.8, 0), head(39, 12.8, 0), 5.4, 8, 0.44)
  // Threaded wheel inside the through-window. The outer helical crest
  // stands proud of the casting. The peg through it is blackened steel.
  const axle = (x: number): P => head(x, -11, 0)
  f.rod(scale, axle(-26), axle(17), 3.7, 14, 0.46)
  f.rod(0x42484a, axle(-21), axle(12), 9.2, 24, 0.72)
  const helix = (i: number, offset: number, r: number): P => {
    const a = (i * Math.PI) / 7
    return head(-20 + (i * 5.7) / 14 + offset, -11 + r * Math.sin(a), r * Math.cos(a))
  }
  for (let i = 0; i < 74; i++) {
    const a = helix(i, 1, 12),
      b = helix(i + 1, 1, 12)
    f.panel(0x8e8d7e, [helix(i, -0.65, 8.85), a, b, helix(i + 1, -0.65, 8.85)], 0.72)
    f.panel(0xd0c3a5, [a, helix(i, 2.4, 12), helix(i + 1, 2.4, 12), b], 0.84)
    f.panel(oxidised, [helix(i, 2.4, 12), helix(i, 4, 8.85), helix(i + 1, 4, 8.85), helix(i + 1, 2.4, 12)], 0.6)
  }
  for (const d of [-1, 1]) {
    const flat = (x: number, y: number, h = 11.45) => head(x, y, h * d)
    // Jaw travel marks and the polished upper edge of the slider.
    for (let i = 0; i <= 12; i++) {
      const x = -16 + 4.3 * i
      const line = (y: number): P => flat(x, y, thickness(cheek(x, y)[1]) + 0.16)
      f.rod(scale, line(10.3), line(10.3 - (i % 4 ? 2.35 : 4.65)), i % 4 ? 0.31 : 0.5, 4, 0.22)
    }
    const pin = (r: number, h: number, colour: number) =>
      f.rod(colour, flat(-36, -13, h - 0.8), flat(-36, -13, h), r, 16, 0.68)
    pin(5.15, 11.31, scale)
    pin(4.29, 11.72, 0x9ca19b)
    f.rod(0x393e3d, flat(-39, -11.6, 11.75), flat(-33, -14.4, 11.75), 0.66, 5, 0.43)
    // A ground flat along the fixed jaw. Keep the two bite faces straight.
    for (let i = 0; i < 3; i++) {
      const y = 20 + 12 * i
      const plane = (x: number, h: number): P => flat(x, h, thickness(cheek(x, h)[1]) + 0.21)
      f.panel(0xb9bdbb, [plane(-30, y), plane(-24, y), plane(-24, y + 12), plane(-30, y + 12)], 0.79)
    }
  }
}

function handle(f: Forms) {
  for (const sign of [-1, 1]) {
    const face = (x: number, y: number, z = 8): P => [x, y, z * sign]
    // A shallow painted web, cast ribs on either side and a bare eye for
    // hanging it on a peg. The worn ends feather into the unpainted neck.
    const rows = [
      [-53, 3.8],
      [-51, 8.1],
      [-45, 11.9],
      [56, 10.6],
      [124, 10.1],
      [142, 9.75],
      [150, 8.4],
      [155, 4.6],
    ]
    for (let i = 1; i < rows.length; i++) {
      const [y0, a] = rows[i - 1],
        [y1, b] = rows[i]
      const low = face(-a, y0),
        high = face(-b, y1)
      f.panel(red, [low, face(a, y0), face(b, y1), high], -1)
      for (const s of [-1, 1]) {
        f.panel(
          0x763528,
          [face(s * a, y0), face(s * b, y1), face(s * (b + 1.1), y1, 8.85), face(s * (a + 1.1), y0, 8.85)],
          -0.5
        )
        f.panel(
          0xbbb7a9,
          [
            face(s * (a + 1.1), y0, 8.85),
            face(s * (b + 1.1), y1, 8.85),
            face(s * (b + 2.25), y1, 7.44),
            face(s * (a + 2.25), y0, 7.44),
          ],
          0.76
        )
      }
    }
    // A continuous bevel around the raised size mark catches the light
    // like the rolled edges of the web. Coordinates follow the handle.
    function stamp(y: number, path: Plane[], closed = false) {
      const n = path.length
      const strip = path.map(([u, v], i) => {
        const [x0, y0] = path[closed ? (i + n - 1) % n : Math.max(0, i - 1)]
        const [x1, y1] = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
        const length = Math.hypot(x1 - x0, y1 - y0)
        const at = (d: number, h: number) =>
          face(sign * (v + ((x1 - x0) * d) / length), y + u - ((y1 - y0) * d) / length, h)
        return [at(-0.96, 8.05), at(-0.506, 8.88), at(0.506, 8.88), at(0.96, 8.05)]
      })
      for (let i = closed ? 0 : 1; i < n; i++) {
        const a = strip[(i + n - 1) % n],
          b = strip[i]
        for (let j = 0; j < 3; j++)
          f.panel(j === 1 ? 0xdeb27d : 0x792f22, [a[j], a[j + 1], b[j + 1], b[j]], j === 1 ? 0.58 : 0.19)
      }
      if (!closed) {
        f.panel(oxidised, strip[0])
        f.panel(oxidised, strip[n - 1])
      }
    }
    const oval = (v: number, a: number, b: number, n: number) =>
      circle(0, 0, 1, n).map(([x, y]): Plane => [a * x, v + b * y])
    stamp(94.2, [
      [-2.63, -3.18],
      [-1.32, -4.16],
      [0.73, -4.23],
      [2.33, -3.55],
      [2.66, -2.15],
      [2.18, -0.93],
      [0.71, -0.15],
      [-0.44, 0.02],
    ])
    stamp(94.2, [
      [0.13, 0.02],
      [1.63, 0.32],
      [2.76, 1.35],
      [2.84, 2.59],
      [2.13, 3.8],
      [0.54, 4.27],
      [-1.41, 4.04],
      [-2.72, 3.04],
    ])
    stamp(103.2, oval(-2.14, 2.53, 2.09, 12), true)
    stamp(103.2, oval(2.07, 2.81, 2.22, 12), true)
    stamp(112.2, oval(0, 2.86, 4.29, 16), true)
  }
}

let forged: T.BufferGeometry | undefined

/** One draw. The grip centre is the origin. +Y points to the jaws and
 * the broad faces lie parallel to XY. Metres, ready for a tool rack. */
export function makeSpanner(firstPerson = false) {
  if (!forged) {
    const f = new Forms()
    casting(f)
    handle(f)
    forged = f.geometry()
    forged.scale(0.001, 0.001, 0.001)
    forged.computeBoundingBox()
  }
  const mesh = new T.Mesh(forged, patinaMetal(firstPerson))
  mesh.name = 'Cheie franceză'
  mesh.castShadow = mesh.receiveShadow = mesh.frustumCulled = !firstPerson
  if (firstPerson) mesh.renderOrder = 980
  return mesh
}

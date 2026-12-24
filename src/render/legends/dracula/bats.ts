import * as T from 'three'

const { sin, cos, PI } = Math
type P = readonly [number, number, number]
const fur: P = [0.021, 0.015, 0.012],
  bone: P = [0.045, 0.027, 0.021],
  skin: P = [0.055, 0.031, 0.025]
/** One bat, wings along X, nose to −Z, two thirds of a metre across. */
function body() {
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    bend: number[] = []
  const a = new T.Vector3(),
    b = new T.Vector3(),
    side = new T.Vector3()
  /** `out` gives the outward normal at a point. Triangles turn to match. */
  const tri = (pts: P[], bends: number[], colour: P, out: (q: P) => P) => {
    a.fromArray(pts[0])
    side.fromArray(pts[1]).sub(a).cross(b.fromArray(pts[2]).sub(a))
    const order = side.dot(b.fromArray(out(pts[0]))) < 0 ? [0, 2, 1] : [0, 1, 2]
    for (const i of order) {
      p.push(...pts[i])
      n.push(...out(pts[i]))
      c.push(...colour)
      bend.push(bends[i])
    }
  }
  // Fur, from the nose to the tail.
  const rings: [number, number, number][] = [
    [-0.125, 0.008, 0.012],
    [-0.1, 0.027, 0.018],
    [-0.055, 0.032, 0.012],
    [0.02, 0.034, 0],
    [0.085, 0.006, -0.006],
  ]
  const sides = 6
  const rim = (k: number, i: number): P => {
    const [z, r, y] = rings[k],
      t = (PI * 2 * i) / sides
    return [r * cos(t), y + r * sin(t), z]
  }
  const round = (q: P): P => [q[0] * 28, (q[1] - 0.008) * 28, 0.1 + q[2]]
  for (let k = 0; k + 1 < rings.length; k++)
    for (let i = 0; i < sides; i++) {
      tri([rim(k, i), rim(k, i + 1), rim(k + 1, i)], [0, 0, 0], fur, round)
      tri([rim(k + 1, i), rim(k, i + 1), rim(k + 1, i + 1)], [0, 0, 0], fur, round)
    }
  const up = (): P => [0, 1, 0]
  for (const s of [-1, 1]) {
    tri(
      [
        [s * 0.006, 0.036, -0.1],
        [s * 0.028, 0.03, -0.094],
        [s * 0.026, 0.085, -0.092],
      ],
      [0, 0, 0],
      bone,
      () => [0, 0, -1]
    )
    // Shoulder, elbow, wrist, then the finger ends with the skin hung
    // between them. The last number is how far each follows the beat.
    type J = readonly [number, number, number, number]
    const shoulder: J = [0.024, 0.02, -0.055, 0],
      elbow: J = [0.1, 0.016, -0.085, 0.3],
      wrist: J = [0.17, 0.014, -0.13, 0.58],
      hip: J = [0.02, 0.002, 0.08, 0.02]
    const ends: J[] = [
      [0.355, 0, -0.035, 1],
      [0.28, -0.004, 0.075, 0.86],
      [0.185, -0.004, 0.095, 0.62],
      [0.1, -0.002, 0.09, 0.34],
    ]
    const sag: J[] = [
      [0.29, 0.014, 0.005, 0.9],
      [0.222, 0.012, 0.048, 0.72],
      [0.142, 0.01, 0.056, 0.48],
      [0.062, 0.008, 0.06, 0.18],
    ]
    const web = (...js: J[]) =>
      tri(
        js.map(([x, y, z]): P => [s * x, y, z]),
        js.map((j) => j[3]),
        skin,
        up
      )
    for (let i = 0; i < 3; i++) {
      web(wrist, ends[i], sag[i])
      web(wrist, sag[i], ends[i + 1])
    }
    web(wrist, ends[3], elbow)
    web(elbow, ends[3], sag[3])
    web(elbow, sag[3], shoulder)
    web(shoulder, sag[3], hip)
    // Bones a finger thick, on top of the skin.
    const strut = (from: J, to: J, w: number) => {
      const l = Math.hypot(to[0] - from[0], to[2] - from[2]),
        x = (-(to[2] - from[2]) / l) * w,
        z = ((to[0] - from[0]) / l) * w
      const at = (j: J, k: number): P => [s * (j[0] + x * k), j[1] + 0.005, j[2] + z * k]
      tri([at(from, 1), at(from, -1), at(to, 0)], [from[3], from[3], to[3]], bone, up)
    }
    strut(shoulder, wrist, 0.012)
    for (const end of ends) strut(wrist, end, 0.0065)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  g.setAttribute('bend', new T.Float32BufferAttribute(bend, 1))
  g.normalizeNormals()
  return g
}
const shared: { geometry?: T.BufferGeometry; material?: T.MeshLambertMaterial } = {}
const clock = { value: 0 }
/** Fur and thin skin, matt, so that no wing flashes like a sheet of paper.
 * The wings beat in the vertex shader, each to its own time. */
function leather() {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.name = 'Lilieci'
  m.onBeforeCompile = (s) => {
    s.uniforms.beat = clock
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float bend;uniform float beat;')
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
 float who=fract(float(gl_InstanceID)*.618);
 float flap=sin(beat*(17.+6.*who)+who*40.);
 objectNormal=normalize(objectNormal-vec3(sign(position.x)*bend*(.2+1.05*flap),0.,0.));`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 transformed.y+=bend*abs(position.x)*(.2+1.05*flap);
 // Folded on the way up.
 transformed.x*=mix(1.,1./(1.+.55*max(0.,-flap)),bend);`
      )
  }
  return m
}
export type Flock = ReturnType<typeof flock>
export function flock(count: number, scale = 1) {
  shared.geometry ??= body()
  shared.material ??= leather()
  const mesh = new T.InstancedMesh(shared.geometry, shared.material, count)
  mesh.name = 'Lilieci'
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    v = new T.Vector3(),
    size = new T.Vector3()
  const place = (i: number, x: number, y: number, z: number, yaw: number, roll: number, s: number) => {
    mesh.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, roll)), size.setScalar(s * scale)))
  }
  return {
    mesh,
    /** Lazy rings round a tower. */
    circle(t: number, x: number, y: number, z: number, r: number) {
      clock.value = t
      for (let i = 0; i < count; i++) {
        const k = (i * 0.618) % 1,
          j = (i * 0.379) % 1
        const w = (0.28 + 0.3 * j) * (i % 3 ? 1 : -1),
          a = t * w + k * PI * 2
        const d = r * (0.75 + 0.7 * j + 0.16 * sin(t * 0.7 + i))
        const px = x + cos(a) * d,
          pz = z + sin(a) * d * 0.8
        place(
          i,
          px,
          y + 4.5 * sin(t * 0.33 + i * 1.9) + 5 * (k - 0.5),
          pz,
          -a - (w > 0 ? PI : 0),
          w > 0 ? -0.35 : 0.35,
          1
        )
      }
      mesh.instanceMatrix.needsUpdate = true
    },
    /** A man coming apart, or a flock on the wing. `apart` runs 0 to 1. */
    swarm(t: number, x: number, y: number, z: number, yaw: number, apart: number, speed: number) {
      clock.value = t
      mesh.visible = apart > 0.02
      if (!mesh.visible) return
      const s = sin(yaw),
        c = cos(yaw)
      for (let i = 0; i < count; i++) {
        const k = (i * 0.618034) % 1,
          j = (i * 0.379) % 1,
          h = (i * 0.7549) % 1
        const a = t * (2.4 + 2.2 * j) * (i & 1 ? 1 : -1) + k * PI * 2
        // Each one leaves the coat at its own moment, from its own height.
        const out = Math.min(1, Math.max(0, apart * 1.9 - 0.9 * h))
        const d = (0.12 + 0.95 * j) * (0.25 + 0.95 * out)
        const back = speed * (0.05 + 0.24 * h) * out
        const px = cos(a) * d,
          pz = sin(a) * d + back
        const py = 0.25 + 1.6 * h + 0.22 * sin(t * 5 + i) * out
        const heading = speed > 1 ? yaw + 0.5 * sin(t * 3 + i * 2.1) : -a - (i & 1 ? PI : 0)
        place(
          i,
          x + px * c + pz * s,
          y + py,
          z - px * s + pz * c,
          heading,
          0.4 * sin(t * 4 + i),
          0.12 + 0.88 * out
        )
      }
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}

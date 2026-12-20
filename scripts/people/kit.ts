import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Character } from '../../src/core/human'

type P = [number, number, number]
export type Piece = {
  geometry: T.BufferGeometry
  color: string
  joint: number
  patch?: string
  removeInCar: boolean
}
const tau = Math.PI * 2
const tarp = '#9b6934',
  edge = '#483c33',
  leather = '#352f2d',
  tape = '#c9bea6',
  web = '#242825',
  buckle = '#79756a',
  zip = '#292626',
  tab = '#c45727'

/** Geometry in bind space. The sculpted pack, patches, webbing and scarf bake into the same actor draw. */
export function kit(c: Character) {
  let removeInCar = false
  const parts: Piece[] = []
  const bone = (name: string) => c.rig!.bones.findIndex((b) => b.name === name)
  let joint = bone('Spine2')
  const put = (
    geometry: T.BufferGeometry,
    color: string,
    p: P = [0, 0, 0],
    rotation: P = [0, 0, 0],
    patch?: string
  ) => {
    geometry.rotateX(rotation[0])
    geometry.rotateY(rotation[1])
    geometry.rotateZ(rotation[2])
    geometry.translate(...p)
    parts.push({ geometry, color, joint, patch, removeInCar })
  }
  const box = (color: string, p: P, size: P, r = 0, rot: P = [0, 0, 0]) => {
    const geo = r ? mergeVertices(new RoundedBoxGeometry(...size, 1, r)) : new T.BoxGeometry(...size)
    put(geo, color, p, rot)
  }
  const tube = (color: string, points: P[], r: number, n = 5) => {
    const curve = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
    put(new T.TubeGeometry(curve, Math.max(3, points.length * 2), r, n, false), color)
  }
  const rod = (color: string, a: P, b: P, r: number, n = 10) => {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b)
    const delta = end.clone().sub(start)
    const geom = new T.CylinderGeometry(r, r, delta.length(), n)
    geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize()))
    put(geom, color, start.lerp(end, 0.5).toArray())
  }
  const patch = (art: string, p: P, w: number, h: number, yaw: number, tilt = 0) => {
    put(new T.PlaneGeometry(w, h), '#ffffff', p, [0, yaw, tilt], art)
  }
  const scarf = (color: string) => {
    const [, y, z] = c.rig!.bones[bone('Neck')].head
    const mara = c.params.name === 'Mara'
    const drape = (a: number, v: number, pad = 0): P => {
      const front = Math.max(0, Math.cos(a))
      const swing = 0.035 * Math.sin(a - 0.5)
      const fold =
        0.008 * Math.sin(16 * v - 1.6 * Math.cos(a + 0.36) + swing * 38) +
        0.004 * Math.sin(27 * v - 3 * a) +
        0.002 * Math.cos(8 * a + 14 * v)
      const bulge = 0.019 * Math.sin(v * Math.PI) + fold + pad
      const width = 0.076 + 0.039 * v + bulge
      const depth = 0.093 + 0.034 * v + bulge + front * (mara ? 0.046 : 0.029) * v
      const dip = 0.006 * Math.cos(a * 3) + 0.018 * Math.cos(a + v * 1.1) - (0.073 * v + 0.014) * front
      return [Math.sin(a) * width, y + 0.038 - 0.119 * v + dip, z + Math.cos(a) * depth]
    }
    // A continuous cowl surface folded diagonally over the shoulder, with a tucked hem.
    const rows = 32,
      rings = 54
    const mesh = new T.BufferGeometry(),
      p: number[] = [],
      idx: number[] = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < rings; i++) {
        const v = j / rows,
          a = (i * tau) / rings
        const edge = j === rows || j === 0 ? -0.023 : 0
        p.push(...drape(a, v, edge))
        if (j < rows) {
          const k = j * rings + i,
            next = j * rings + ((i + 1) % rings)
          idx.push(k, k + rings, next, next, k + rings, next + rings)
        }
      }
    mesh.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    mesh.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2))
    mesh.setIndex(idx)
    mesh.computeVertexNormals()
    put(mesh, color)
    for (const v of [0.834, 0.877]) {
      const points = Array.from({ length: 27 }, (_, i) => drape((i * tau) / 26, v, 0.0003))
      tube(mara ? '#697968' : '#a35c3c', points, 0.0015, 4)
    }
  }
  const walkingBoots = (col: string) => {
    for (const s of [-1, 1]) {
      joint = bone(s > 0 ? 'LeftFoot' : 'RightFoot')
      const [x, y, z] = c.rig!.bones[joint].head
      const foot = (dx: number, dy: number, dz: number): P => [x + dx + s * dz * 0.14, y + dy, z + dz]
      // Toe cap stitching, reinforced tongue and antique brass eyelets.
      box(col, foot(0, 0.0001, 0.058), [0.066, 0.023, 0.099], 0.017, [0.62, s * 0.11, 0])
      for (let i = 0; i < 5; i++) {
        const h = 0.055 - 0.013 * i,
          f = 0.028 + 0.016 * i
        const base = foot(0, h, f)
        for (const k of [-1, 1]) {
          const a = foot(0.035 * k, h, f),
            b = foot(-0.035 * k, h - 0.013, f + 0.016)
          rod('#876a49', a, [a[0], a[1] + 0.003, a[2] + 0.003], 0.005, 6)
          tube('#37291f', [a, [base[0], h + y + 0.004, base[2] + 0.009], b], 0.0023, 4)
        }
      }
      tube(
        edge,
        [
          foot(-0.045, -0.025, 0.098),
          foot(-0.038, -0.012, 0.121),
          foot(0, -0.01, 0.126),
          foot(0.038, -0.012, 0.121),
          foot(0.045, -0.025, 0.098),
        ],
        0.0024
      )
      // Leather heel counter and pull loop.
      box(col, foot(0, 0.008, -0.034), [0.074, 0.095, 0.049], 0.015, [-0.11, s * 0.15, 0])
      tube(
        leather,
        [
          foot(-0.014, 0.045, -0.058),
          foot(-0.012, 0.085, -0.061),
          foot(0.014, 0.085, -0.061),
          foot(0.014, 0.045, -0.058),
        ],
        0.005
      )
    }
    joint = bone('Spine2')
  }
  // Project loose locks onto the fitted scalp. A fine grey edge breaks up
  // the cap silhouette at the temples without transparency sorting.
  const windblownHair = () => {
    joint = bone('Head')
    const scalp = new T.BufferGeometry()
    scalp.setAttribute('position', new T.BufferAttribute(c.mesh.positions, 3))
    const scalpIndices = c.mesh.groups
      .filter((g) => ['Skin', 'Hair'].includes(c.mesh.materials[g.material].name))
      .flatMap((g) => Array.from(g.indices))
    scalp.setIndex(scalpIndices)
    const target = new T.Mesh(scalp, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    const ray = new T.Raycaster()
    const forward = new T.Vector3(0, 0, -1)
    let seed = 2135646
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const tuft = (points: T.Vector3[], color: string, r: number, side = 0) => {
      const curve = new T.CatmullRomCurve3(points)
      const g = new T.TubeGeometry(curve, 6, r, 3, false)
      const p = g.getAttribute('position')
      const normals = g.getAttribute('normal')
      const n = new T.Vector3()
      const scalpNormal = new T.Vector3(side, 0.38, side ? 0.24 : 1).normalize()
      const a = new T.Vector3()
      for (let j = 0; j <= 6; j++) {
        const t = j / 6
        const mid = curve.getPointAt(t)
        for (let i = 0; i < 4; i++) {
          const k = j * 4 + i
          a.fromBufferAttribute(p, k)
            .sub(mid)
            .multiplyScalar(0.04 + 0.96 * Math.sin(0.28 + t * 2.83))
            .add(mid)
          p.setXYZ(k, a.x, a.y, a.z)
          n.fromBufferAttribute(normals, k).lerp(scalpNormal, 0.73).normalize()
          normals.setXYZ(k, n.x, n.y, n.z)
        }
      }
      put(g, color)
    }
    const dark = ['#493e38', '#524943', '#453a36', '#6b6058', '#413630']
    const silver = ['#aba79f', '#6c6862', '#a09990', '#716960', '#7a756e']
    const tint = (grey: boolean) => (grey ? silver : dark)[Math.floor(random() * 5)]
    for (let i = 0; i < 34; i++) {
      const left = (i / 34 - 0.5) * 0.11
      const length = 0.019 + 0.016 * random() + 0.007 * Math.sin(0.53 * i)
      const bend = -0.005 - 0.011 * random()
      const points: T.Vector3[] = []
      for (let k = 0; k <= 5; k++) {
        const t = k / 5
        const x = left + bend * t + 0.0038 * Math.sin(t * 4 + i * 0.37)
        const y = 1.774 - 0.012 * Math.abs(x) * 19 - length * t
        ray.set(new T.Vector3(x, y, 0.23), forward)
        const hit = ray.intersectObject(target, false)[0]
        if (hit) points.push(hit.point.addScaledVector(forward, 0.00035 - 0.0024 * Math.sin(Math.PI * t)))
      }
      if (points.length >= 4) tuft(points, tint(i % 9 === 0), 0.00048 + 0.00067 * random())
    }
    for (const side of [-1, 1]) {
      const inward = new T.Vector3(-side, 0, 0)
      for (let i = 0; i < 27; i++) {
        const z0 = 0.098 - (0.079 * i) / 27,
          y0 = 1.744 + 0.012 * random()
        const points: T.Vector3[] = []
        const length = 0.031 + 0.035 * random()
        for (let k = 0; k <= 5; k++) {
          const t = k / 5
          const z = z0 + 0.0045 * Math.sin(3 * t + i * 0.25) + 0.013 * t
          const y = y0 - length * t
          ray.set(new T.Vector3(0.175 * side, y, z), inward)
          const hit = ray.intersectObject(target, false)[0]
          if (hit) points.push(hit.point.addScaledVector(inward, 0.0004 - 0.0016 * Math.sin(Math.PI * t)))
        }
        if (points.length >= 4) tuft(points, tint(i % 3 !== 0), 0.00041 + 0.00052 * random(), side)
      }
    }
    joint = bone('Spine2')
  }
  const role = c.params.name
  if (role === 'Ilie') {
    windblownHair()
    scarf('#873823')
    walkingBoots('#5d4534')
    removeInCar = true
    // Quilted main compartment and sagging lower gusset.
    const shell = (p: P, size: P, color: string, r: number, lean: number) => {
      const g = mergeVertices(new RoundedBoxGeometry(...size, 3, r))
      const a = g.getAttribute('position')
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i),
          y = a.getY(i),
          z = a.getZ(i)
        const t = y / size[1],
          u = x / size[0]
        const sag = Math.sin(Math.PI * (t + 0.5)) ** 2
        a.setXYZ(
          i,
          x * (1 + 0.041 * sag + 0.012 * Math.sin(50 * y)) + 0.005 * t,
          y - 0.013 * (1 - 4 * u * u) * Math.max(-0.1, -t) - 0.002 * Math.sin(x * 45 + z * 13),
          z * (1 + 0.08 * sag + 0.03 * Math.sin(60 * y + 10 * x)) - 0.002 * Math.sin(57 * y - 26 * x)
        )
      }
      g.computeVertexNormals()
      put(g, color, p, [lean, 0, -0.018])
    }
    shell([0, 1.256, -0.183], [0.335, 0.462, 0.171], edge, 0.048, 0.041)
    shell([0, 1.26, -0.224], [0.326, 0.433, 0.148], tarp, 0.046, 0.026)
    shell([0, 1.104, -0.252], [0.337, 0.143, 0.121], leather, 0.04, -0.026)
    shell([0, 1.23, -0.302], [0.251, 0.163, 0.069], '#87603b', 0.024, 0)
    shell([0, 1.41, -0.27], [0.327, 0.153, 0.092], '#b78847', 0.03, -0.038)
    // Double-stitched edges, black piping and asymmetric zipper pull.
    for (const [dy, w, depth] of [
      [1.168, 0.113, -0.335],
      [1.296, 0.113, -0.335],
      [1.357, 0.132, -0.318],
    ]) {
      tube(
        zip,
        [
          [-w, dy + 0.009, depth + 0.011],
          [-w + 0.016, dy, depth],
          [0.01, dy - 0.006, depth - 0.006],
          [w - 0.015, dy, depth],
          [w, dy + 0.009, depth + 0.011],
        ],
        0.0036
      )
      tube(
        '#b28d5f',
        [
          [-w + 0.006, dy - 0.004, depth + 0.005],
          [0, dy - 0.012, depth - 0.005],
          [w - 0.006, dy - 0.003, depth + 0.005],
        ],
        0.0015,
        4
      )
    }
    tube(
      buckle,
      [
        [-0.079, 1.297, -0.344],
        [-0.093, 1.285, -0.354],
        [-0.093, 1.269, -0.355],
        [-0.082, 1.277, -0.35],
        [-0.079, 1.297, -0.344],
      ],
      0.0022
    )
    box(tab, [-0.096, 1.248, -0.355], [0.011, 0.052, 0.006], 0.002, [0, 0, -0.14])
    // Lightning emblem sewn onto the storm flap, and a worn tricolour on the front pouch.
    box('#352d3e', [0, 1.417, -0.32], [0.144, 0.088, 0.011], 0.004, [0, 0, 0.03])
    patch('bolt', [0, 1.417, -0.327], 0.14, 0.085, Math.PI, 0.03)
    box(web, [0.035, 1.231, -0.344], [0.095, 0.055, 0.008], 0.004, [0, 0, -0.1])
    patch('flag', [0.035, 1.231, -0.349], 0.088, 0.047, Math.PI, -0.1)
    tube(
      web,
      [
        [-0.065, 1.474, -0.17],
        [-0.046, 1.513, -0.163],
        [0.041, 1.514, -0.163],
        [0.065, 1.474, -0.17],
      ],
      0.0125,
      7
    )
    for (const s of [-1, 1]) {
      // Tie down straps, catches, loose tails and rivets.
      const x = 0.108 * s
      box(web, [x, 1.395, -0.32], [0.026, 0.155, 0.01], 0.003, [0.01, 0, -0.04 * s])
      box(web, [x, 1.231, -0.337], [0.025, 0.206, 0.009], 0.002, [0, 0, 0.015 * s])
      box(edge, [x, 1.219, -0.342], [0.015, 0.198, 0.004])
      for (const y of [1.328, 1.155]) {
        box(buckle, [x, y, -0.35], [0.044, 0.045, 0.009], 0.003)
        box(web, [x, y, -0.357], [0.033, 0.032, 0.008])
        box('#726255', [x, y, -0.362], [0.017, 0.026, 0.004])
        box(zip, [x, y, -0.365], [0.031, 0.006, 0.003])
      }
      box(web, [x + s * 0.003, 1.108, -0.347], [0.022, 0.069, 0.009], 0.002, [-0.21, 0, 0.09 * s])
      tube(
        '#85745a',
        [
          [x + 0.008, 1.461, -0.326],
          [x + 0.009, 1.43, -0.327],
          [x + 0.009, 1.352, -0.329],
        ],
        0.0012,
        4
      )
      for (const j of [1, -1])
        tube(
          '#a48661',
          [
            [x + j * 0.009, 1.29, -0.342],
            [x + j * 0.009, 1.245, -0.344],
            [x + j * 0.009, 1.176, -0.343],
          ],
          0.001,
          4
        )
      rod(buckle, [x, 1.202, -0.344], [x, 1.202, -0.349], 0.004)
      // Wrapped shoulder straps and chest fasteners.
      for (const [dx, r, col] of [
        [0, 0.018, web],
        [-0.012, 0.011, leather],
        [0.011, 0.011, edge],
      ] as const) {
        const xx = 0.135 * s + dx
        tube(
          col,
          [
            [xx, 1.31, -0.158],
            [xx, 1.44, -0.093],
            [xx, 1.503, -0.04],
            [xx, 1.518, 0.024],
            [xx + s * 0.009, 1.473, 0.114],
            [xx, 1.387, 0.153],
            [xx, 1.23, 0.154],
            [xx + s * 0.026, 1.16, 0.128],
            [xx + s * 0.054, 1.122, 0.023],
            [xx + s * 0.045, 1.123, -0.092],
            [xx, 1.142, -0.169],
          ],
          r,
          7
        )
      }
      box(buckle, [0.133 * s, 1.29, 0.17], [0.051, 0.049, 0.008], 0.003)
      box(leather, [0.133 * s, 1.29, 0.177], [0.036, 0.028, 0.008])
      box(tape, [0.134 * s, 1.377, 0.168], [0.035, 0.011, 0.008])
      removeInCar = false
      // Denim reinforcement over each knee.
      joint = bone(s > 0 ? 'LeftUpLeg' : 'RightUpLeg')
      box('#394040', [0.145 * s, 0.593, 0.099], [0.109, 0.108, 0.023], 0.011, [-0.1, 0, -0.025 * s])
      for (let i = 0; i < 4; i++) box('#555a54', [0.145 * s, 0.562 + 0.019 * i, 0.111], [0.085, 0.005, 0.006])
      joint = bone('Spine2')
      removeInCar = true
    }
    // Cinched wool blanket and grommets.
    for (const s of [-1, 1]) {
      const x = 0.203 * s
      rod('#69634a', [0, 1.049, -0.292], [x, 1.049, -0.292], 0.062, 17)
      for (const r of [0.012, 0.029, 0.045, 0.057]) {
        put(new T.TorusGeometry(r, 0.003, 4, 16), edge, [x + s * 0.001, 1.05, -0.291], [0, Math.PI / 2, 0])
      }
      rod(edge, [0.09 * s, 1.049, -0.292], [0.118 * s, 1.049, -0.292], 0.065, 17)
      box(buckle, [s * 0.104, 1.051, -0.359], [0.036, 0.03, 0.008])
      box(web, [s * 0.104, 1.051, -0.365], [0.025, 0.019, 0.005])
    }
    // Chipped enamel bottle on one side and handheld receiver on the other.
    rod('#687267', [-0.191, 1.108, -0.212], [-0.191, 1.3, -0.212], 0.045, 12)
    rod(buckle, [-0.191, 1.29, -0.212], [-0.191, 1.309, -0.212], 0.043)
    rod(web, [-0.191, 1.305, -0.212], [-0.191, 1.332, -0.212], 0.026)
    for (const y of [1.13, 1.25]) rod(edge, [-0.191, y, -0.212], [-0.191, y + 0.02, -0.212], 0.048, 12)
    box('#373c37', [0.187, 1.235, -0.224], [0.08, 0.215, 0.086], 0.013)
    for (let y = 1.179; y < 1.244; y += 0.011) box('#555748', [0.188, y, -0.269], [0.053, 0.004, 0.004])
    box('#87988a', [0.188, 1.289, -0.27], [0.053, 0.031, 0.004])
    for (let j = 0; j < 5; j++)
      box('#3d4941', [0.171 + 0.008 * j, 1.283 + j * 0.0015, -0.273], [0.004, 0.003 + 0.003 * j, 0.002])
    box('#ad5330', [0.207, 1.265, -0.271], [0.006, 0.005, 0.004])
    for (let j = 0; j < 4; j++) box('#b0a47b', [0.165 + 0.009 * j, 1.265, -0.271], [0.004, 0.004, 0.004])
    for (const s of [-1, 1])
      rod(s === 1 ? tab : web, [0.184 + 0.021 * s, 1.32, -0.22], [0.184 + 0.021 * s, 1.353, -0.22], 0.011)
    tube(
      web,
      [
        [0.202, 1.339, -0.232],
        [0.204, 1.463, -0.235],
        [0.213, 1.614, -0.215],
      ],
      0.004
    )
    box('#bf7730', [0.211, 1.58, -0.219], [0.009, 0.013, 0.01])
    for (const y of [1.15, 1.258]) box(leather, [0.187, y, -0.225], [0.09, 0.025, 0.1], 0.005)
    // Long carabiner and a loose red webbing loop.
    tube(
      buckle,
      [
        [-0.143, 1.399, -0.312],
        [-0.168, 1.389, -0.337],
        [-0.178, 1.349, -0.344],
        [-0.155, 1.334, -0.344],
        [-0.137, 1.371, -0.331],
        [-0.143, 1.399, -0.312],
      ],
      0.004
    )
    tube(
      '#a6432b',
      [
        [-0.168, 1.348, -0.349],
        [-0.181, 1.268, -0.33],
        [-0.157, 1.25, -0.331],
        [-0.151, 1.335, -0.346],
      ],
      0.006
    )
  } else if (role === 'Mara') {
    scarf('#254449')
    walkingBoots('#302722')
    // Red field notebook and pen slung across the coat.
    joint = bone('Spine2')
    tube(
      leather,
      [
        [-0.103, 1.401, -0.073],
        [-0.126, 1.431, 0.013],
        [-0.122, 1.391, 0.12],
        [-0.065, 1.299, 0.181],
        [0.043, 1.191, 0.185],
        [0.155, 1.03, 0.095],
        [0.169, 0.985, 0.002],
        [0.117, 1.073, -0.082],
        [-0.103, 1.401, -0.073],
      ],
      0.012
    )
    joint = bone('Hips')
    box('#674123', [0.153, 0.954, 0.064], [0.103, 0.174, 0.144], 0.018)
    box('#8a5033', [0.164, 0.99, 0.064], [0.103, 0.107, 0.15], 0.018)
    box(buckle, [0.218, 0.959, 0.064], [0.007, 0.03, 0.045])
    box('#8f3f25', [0.147, 1.047, 0.07], [0.043, 0.031, 0.105], 0.007)
    box('#45352c', [0.165, 0.975, 0.144], [0.03, 0.095, 0.009], 0.004)
    box(buckle, [0.165, 0.962, 0.151], [0.042, 0.029, 0.008], 0.004)
    box(leather, [0.165, 0.962, 0.157], [0.022, 0.013, 0.008])
    rod('#9b765b', [0.165, 1.01, 0.147], [0.165, 1.01, 0.152], 0.004)
    tube(
      leather,
      [
        [0.117, 0.958, 0.138],
        [0.13, 0.94, 0.145],
        [0.2, 0.94, 0.145],
        [0.21, 0.958, 0.14],
      ],
      0.003
    )
    tube(
      '#bf9658',
      [
        [0.111, 0.936, 0.12],
        [0.109, 0.975, 0.132],
        [0.111, 1.048, 0.13],
      ],
      0.005
    )
    // Lightning patch on the upper arm.
    joint = bone('RightArm')
    box('#d7ba77', [-0.227, 1.309, 0.104], [0.071, 0.056, 0.013], 0.002, [0, -0.31, -0.47])
    patch('bolt', [-0.23, 1.309, 0.111], 0.065, 0.047, -0.31, -0.47)
  } else if (role === 'Doru') {
    scarf('#664237')
  } else if (role === 'Nicu') {
    const y = c.rig!.bones[bone('Neck')].head[1]
    for (const s of [-1, 1])
      tube(
        '#276974',
        [
          [s * 0.069, y - 0.01, 0.047],
          [s * 0.079, y - 0.059, 0.104],
          [s * 0.065, y - 0.148, 0.151],
          [0, y - 0.294, 0.165],
        ],
        0.007
      )
    box('#d7cdb4', [0, y - 0.347, 0.165], [0.086, 0.112, 0.01], 0.004)
    box('#356975', [0, y - 0.313, 0.172], [0.08, 0.022, 0.005])
    box('#53493d', [-0.019, y - 0.345, 0.172], [0.031, 0.034, 0.005])
    for (let i = 0; i < 3; i++) box('#8f8171', [0.02, y - 0.333 - i * 0.009, 0.172], [0.029, 0.004, 0.005])
  } else if (role === 'Worker') {
    const y = c.rig!.bones[bone('Neck')].head[1]
    for (const s of [-1, 1]) {
      box('#924e2c', [s * 0.113, y - 0.121, 0.137], [0.052, 0.051, 0.014], 0.004, [0.13, s * 0.39, 0])
      box('#bfae85', [s * 0.117, y - 0.121, 0.146], [0.049, 0.016, 0.005], 0.002, [0.13, s * 0.39, 0])
    }
  } else if (role === 'Ema') scarf('#705842')
  else if (role === 'Inspector') {
    const y = c.rig!.bones[bone('Neck')].head[1]
    box('#282325', [0, y - 0.205, -0.134], [0.237, 0.078, 0.016], 0.006)
    patch('order', [0, y - 0.205, -0.143], 0.225, 0.065, Math.PI)
    for (const j of [1, -1]) box('#b7a987', [0, y - 0.205 + j * 0.039, -0.143], [0.225, 0.005, 0.003])
    // Fabric ID tab, rank strips, and shoulder webbing on the uniform.
    box('#772623', [0.069, y - 0.174, 0.171], [0.115, 0.049, 0.016], 0.004, [0, 0.36, 0])
    patch('order', [0.072, y - 0.174, 0.181], 0.108, 0.039, 0.36)
    for (let i = 0; i < 3; i++)
      box('#b9a784', [-0.072, y - 0.176 + i * 0.011, 0.171], [0.062, 0.006, 0.003], 0, [0, -0.31, 0])
    for (const s of [-1, 1]) {
      const x = 0.134 * s
      tube(
        web,
        [
          [x, y - 0.212, -0.095],
          [x, y - 0.105, -0.077],
          [x, y - 0.052, -0.03],
          [x, y - 0.037, 0.062],
          [x, y - 0.139, 0.125],
          [x, y - 0.244, 0.144],
        ],
        0.018,
        7
      )
      box('#882d2a', [x, y - 0.112, 0.124], [0.043, 0.051, 0.011], 0.003, [0.22, 0, -0.13 * s])
      box(tape, [x, y - 0.105, 0.132], [0.035, 0.007, 0.003])
    }
    joint = bone('Head')
    const h = c.rig!.bones[joint].head[1]
    box('#772623', [0, h + 0.085, 0.168], [0.054, 0.031, 0.007], 0.003)
    box('#d7bb68', [0, h + 0.085, 0.173], [0.015, 0.015, 0.006], 0, [0, 0, 0.785])
    joint = bone('Spine2')
  }
  return parts
}

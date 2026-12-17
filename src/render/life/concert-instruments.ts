import * as T from 'three'
import { Forms, type P } from '../../models/forms.ts'
import { beat, chart, type Concert } from '../../life/concert.ts'

const copper = 0xb05725,
  cherry = 0x822615,
  dark = 0x421a13,
  spruce = 0xd29150
const ink = 0x161b1f,
  brass = 0xedb34c,
  pearl = 0xffe6bc,
  steel = 0xbaafa6
const iron = 0x4c4944
const pi = Math.PI
const wire = (g: Forms, a: P, b: P, r = 0.0024, c = steel) => g.rod(c, a, b, r, 4, 0.48)
const add = (root: T.Group, g: Forms, name: string) => {
  const mesh = g.mesh()
  mesh.name = name
  root.add(mesh)
  return mesh
}

/** A and S share the right-hand beater (on screen left). Space plays a
 * double roll. This same motion drives both wrists and both felt heads. */
export function beater(show: Concert, side: number) {
  const t = show.time
  const next = chart[show.index]
  const lane = side < 0 ? (show.struck[0] > show.struck[1] ? 0 : 1) : 2
  const both = show.struck[3] > show.struck[lane]
  const age = t - show.struck[both ? 3 : lane]
  const roll = both && age < 0.19 ? (age + (side > 0 ? 0.079 : 0)) % 0.15 : age
  const press = Math.max(0, 1 - Math.abs(roll - 0.036) / 0.096)
  const preparing = next && (next.lane === 3 || (side < 0 ? next.lane < 2 : next.lane === 2))
  const lead = preparing ? Math.max(0, 1 - Math.abs(t - next.time + 0.073) / 0.205) : 0
  const rest = age < 0.29 ? (both ? 3 : lane) : next?.lane
  const u = side < 0 ? (rest === 1 ? -0.112 : -0.305) : rest === 3 ? 0.296 : 0.19
  return {
    x: u + 0.013 * Math.sin(t * 7 + side),
    y: 1.142 + 0.025 * lead - 0.041 * press + 0.008 * Math.sin((t * pi * 2) / beat),
    z: 0.325 + 0.022 * press,
    angle: 0.094 + 0.418 * press - 0.21 * lead,
  }
}

export function tambal(root: T.Group) {
  const g = new Forms()
  const corners: P[] = [
    [-0.774, 0.91, 0.247],
    [0.774, 0.91, 0.247],
    [0.59, 0.91, 0.929],
    [-0.59, 0.91, 0.929],
  ]
  const low = corners.map(([x, y, z]): P => [x, y - 0.189, z])
  g.panel(spruce, corners, 0.17)
  g.panel(cherry, low)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const a = corners[i],
      b = corners[j]
    g.panel(cherry, [a, b, low[j], low[i]], 0.19)
    for (const dy of [-0.178, -0.154, -0.025, 0.012]) {
      const pa: P = [a[0], a[1] + dy, a[2]],
        pb: P = [b[0], b[1] + dy, b[2]]
      g.rod(dy === -0.154 ? brass : dark, pa, pb, dy === -0.154 ? 0.007 : 0.018, 6, 0.24)
    }
    const [x, , z] = a
    const dx = Math.sign(x) * 0.038,
      dz = Math.sign(z - 0.5) * 0.069
    const xx = x - dx,
      zz = z - dz
    g.rod(dark, [xx, 0.022, zz], [xx, 0.737, zz], 0.034, 10, 0.23, 0.053)
    for (const h of [0.044, 0.18, 0.547, 0.628, 0.69])
      g.ball(h === 0.628 ? brass : cherry, xx, h, zz, 0.059, 0.03, 0.059, 10, 0.34)
    g.rod(ink, [xx, 0.05, zz], [xx, 0.03, zz], 0.041)
  }
  g.box(copper, 0, 0.828, 0.932, 1.08, 0.099, 0.009, 0.22)
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.08
    g.panel(
      i % 2 ? pearl : brass,
      [
        [x - 0.026, 0.827, 0.941],
        [x, 0.859, 0.941],
        [x + 0.026, 0.827, 0.941],
        [x, 0.794, 0.941],
      ],
      0.24
    )
    g.box(dark, x, 0.827, 0.944, 0.015, 0.025, 0.004)
  }
  // Three visible bridges, two rosettes and thirty double courses.
  for (const s of [-1, 1]) {
    const x = 0.354 * s
    g.rod(dark, [x, 0.912, 0.543], [x, 0.915, 0.543], 0.086, 16)
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      wire(g, [x, 0.916, 0.543], [x + 0.084 * Math.sin(a), 0.916, 0.543 + 0.084 * Math.cos(a)], 0.004, brass)
    }
  }
  for (const x of [-0.416, -0.062, 0.337]) {
    g.box(dark, x, 0.939, 0.586, 0.029, 0.056, 0.61)
    g.box(pearl, x, 0.966, 0.586, 0.018, 0.012, 0.61)
  }
  for (let i = 0; i < 30; i++) {
    const z = 0.287 + i * 0.02049,
      w = 0.739 - i * 0.00576
    for (const k of [0, 0.007]) wire(g, [-w, 0.973, z + k], [w, 0.973, z + k], 0.0015, i % 3 ? steel : brass)
    for (const x of [-w, w]) g.rod(0x5b4835, [x, 0.91, z], [x, 0.985, z], 0.007, 5, 0.37)
  }
  for (const s of [-1, 1]) wire(g, [s * 0.05, 0.056, 0.32], [s * 0.131, 0.648, 0.53], 0.007, iron)
  g.box(brass, 0, 0.049, 0.309, 0.15, 0.035, 0.15, 0.29)
  add(root, g, 'Țambal de concert')
  const sticks = [-1, 1].map((s) => {
    const stick = new Forms()
    stick.path(
      spruce,
      [
        [0, 0, -0.074],
        [0, 0, 0.16],
        [0, 0.02, 0.22],
        [0, 0.016, 0.274],
      ],
      0.008,
      0.07
    )
    stick.rod(cherry, [0, 0, -0.071], [0, 0, 0.067], 0.014)
    stick.rod(pearl, [0, 0.02, 0.22], [0, 0.016, 0.273], 0.015)
    stick.ball(pearl, 0, 0.016, 0.269, 0.02, 0.017, 0.024)
    const mesh = add(root, stick, s > 0 ? 'Ciocănel stîng' : 'Ciocănel drept')
    return (show?: Concert) => {
      if (!show) {
        mesh.position.set(0.451 * s, 0.992, 0.51)
        mesh.rotation.set(0, 0.29 * s, 0)
        return
      }
      const m = beater(show, s)
      mesh.position.set(m.x, m.y, m.z)
      mesh.rotation.set(m.angle, 0.21 * s, 0, 'YXZ')
    }
  })
  return (show?: Concert) => {
    for (const update of sticks) update(show)
  }
}

/** Both bowed bodies use a carved waist, scroll, fingerboard and bridge.
 * The bridge plane is XY facing +Z so the violin can be tilted at the chin. */
function strings(root: T.Group, bass = false) {
  const g = new Forms()
  const scale = bass ? 3.16 : 1
  const round = (y: number, x: number, h: number): [number, number, number, number, number] => [
    y,
    x,
    h,
    0,
    0.84 + 0.18 * Math.sin(y * 12),
  ]
  const profile = [
    round(0, 0.038, 0.028),
    round(0.022, 0.082, 0.038),
    round(0.081, 0.109, 0.043),
    round(0.124, 0.103, 0.042),
    round(0.142, 0.073, 0.035),
    round(0.166, 0.062, 0.032),
    round(0.194, 0.068, 0.035),
    round(0.233, 0.087, 0.038),
    round(0.28, 0.089, 0.036),
    round(0.322, 0.074, 0.03),
    round(0.349, 0.031, 0.023),
  ]
  g.loft(copper, 0, profile, 16, 0.91, 0.23)
  for (const s of [-1, 1]) {
    const edge: P[] = profile.map(([y, x]) => [x * s, y, 0.005])
    g.path(cherry, edge, 0.008, 0.1)
    g.path(
      dark,
      [
        [s * 0.063, 0.094, 0.035],
        [s * 0.046, 0.122, 0.043],
        [s * 0.052, 0.189, 0.03],
        [s * 0.034, 0.201, 0.032],
      ],
      0.0033
    )
    for (const y of [0.496, 0.543]) g.rod(dark, [0, y, 0.003], [s * 0.043, y, 0.003], 0.0045, 6, 0.19, 0.009)
  }
  g.rod(dark, [0, 0.315, 0], [0, 0.603, 0], 0.021, 8, 0.17, 0.017)
  g.ball(copper, 0, 0.603, 0.011, 0.022, 0.031, 0.025, 9, 0.22)
  g.box(ink, 0, 0.31, 0.033, 0.049, 0.308, 0.011, 0.1)
  g.box(dark, 0, 0.053, 0.041, 0.046, 0.09, 0.013)
  g.box(pearl, 0, 0.138, 0.047, 0.09, 0.012, 0.034)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.009
    wire(g, [x, 0.068, 0.048], [x, 0.138, 0.065], 0.00095)
    wire(g, [x, 0.138, 0.065], [x * 0.69, 0.515, 0.026], 0.00096)
  }
  const mesh = add(root, g, bass ? 'Contrabas' : 'Vioară')
  mesh.scale.set(scale, scale, bass ? 5.4 : 1)
  return mesh
}

export type Hands = (side: number, x: number, y: number, z: number) => void

export function fiddle(root: T.Group) {
  const violin = strings(root)
  const y = new T.Vector3(0.746, -0.09, 0.705).normalize(),
    x = y
      .clone()
      .cross(new T.Vector3(0, 1, 0))
      .normalize()
  const z = x.clone().cross(y).normalize()
  violin.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
  const bow = new Forms()
  bow.rod(dark, [-0.645, 0.135, 0.091], [0.057, 0.135, 0.091], 0.008)
  wire(bow, [-0.637, 0.135, 0.071], [0.047, 0.135, 0.071], 0.0035, pearl)
  bow.box(ink, 0.031, 0.135, 0.086, 0.041, 0.02, 0.037)
  const stick = add(root, bow, 'Arcuș')
  stick.quaternion.copy(violin.quaternion)
  const p = new T.Vector3()
  return (t: number, head: T.Vector3, hand: Hands) => {
    violin.position.copy(head).addScaledVector(z, -0.108).addScaledVector(y, 0.055)
    const pull = 0.292 + 0.103 * Math.sin(t * 4 * pi + 0.36 * Math.sin(t * 6 * pi)) + 0.024 * Math.cos(21.3 * t)
    stick.position.copy(violin.position).addScaledVector(x, pull)
    p.copy(violin.position).addScaledVector(y, 0.443 + 0.041 * Math.sin(13 * t))
    hand(1, p.x, p.y, p.z)
    p.copy(stick.position).addScaledVector(y, 0.135).addScaledVector(z, 0.09)
    hand(-1, p.x, p.y, p.z)
  }
}

export function contra(root: T.Group) {
  const low = strings(root, true)
  low.position.set(0.024, 0.135, 0.346)
  low.rotation.z = -0.109
  const g = new Forms()
  g.rod(ink, [0.035, 0.007, 0.346], [0.024, 0.173, 0.346], 0.018)
  add(root, g, 'Picior de contrabas')
  return (t: number, head: T.Vector3, hand: Hands) => {
    const y = head.y - 0.178 + 0.087 * Math.sin(4 * t)
    hand(1, 0.024 + 0.11 * y, y, 0.438)
    hand(-1, 0.063 - 0.039 * Math.sin(4 * pi * t), 1.014 + 0.046 * Math.cos(t * 7), 0.508)
  }
}

export function clarinet(root: T.Group) {
  const g = new Forms()
  g.rod(ink, [0, 0, 0], [0, -0.52, 0], 0.014, 10, 0.26, 0.026)
  g.rod(ink, [0, -0.514, 0], [0, -0.636, 0], 0.026, 12, 0.31, 0.069)
  g.rod(brass, [0, -0.631, 0], [0, -0.649, 0], 0.071, 12, 0.32)
  g.rod(ink, [0, -0.65, 0], [0, -0.654, 0], 0.063, 12, 0.04)
  for (const z of [-0.022, 0.022]) wire(g, [0.014, -0.099, z], [0.022, -0.486, z], 0.0037)
  for (let i = 0; i < 13; i++) {
    const y = -0.115 - 0.031 * i
    g.ball(i === 5 ? brass : steel, 0.011 * (i % 2 ? 1 : -1), y, 0.017, 0.013, 0.009, 0.009, 6, 0.58)
  }
  for (const y of [-0.059, -0.089, -0.308, -0.475, -0.52])
    g.rod(steel, [0, y, 0], [0, y - 0.009, 0], 0.029, 9, 0.53)
  const pipe = add(root, g, 'Clarinet')
  const h = new T.Vector3()
  return (t: number, head: T.Vector3, hand: Hands) => {
    pipe.position.copy(head)
    pipe.position.z += 0.103
    pipe.position.y += 0.038
    pipe.rotation.set(-0.886 + 0.088 * Math.cos(4 * pi * t), 0, -0.117 + 0.081 * Math.sin(t * 2.37))
    for (const s of [-1, 1]) {
      h.set(s * 0.025, s > 0 ? -0.209 : -0.38, 0)
        .applyQuaternion(pipe.quaternion)
        .add(pipe.position)
      hand(s, h.x, h.y, h.z)
    }
  }
}

export function accordion(root: T.Group) {
  const g = new Forms(),
    keys = new Forms(),
    grille = new Forms()
  const red = 0xb52623
  g.box(ink, 0, 0, 0, 0.395, 0.351, 0.241)
  for (let i = 0; i < 18; i++) {
    const x = (i - 8.5) * 0.0219
    g.box(i % 2 ? dark : cherry, x, 0, 0, 0.016, 0.369, 0.258)
    g.box(0x9d7062, x, 0, 0.131, 0.005, 0.372, 0.008)
    for (const s of [-1, 1]) g.box(steel, x, s * 0.171, 0.13, 0.009, 0.028, 0.011)
  }
  keys.box(red, 0, 0, 0, 0.149, 0.408, 0.286, 0.24)
  for (let i = 0; i < 15; i++) {
    const y = (i - 7) * 0.02491
    keys.box(pearl, 0, y, 0.147, 0.117, 0.0238, 0.018, 0.12)
    if (i < 14 && ![2, 6].includes(i % 7)) keys.box(ink, 0.031, y + 0.011, 0.167, 0.062, 0.0151, 0.017)
  }
  grille.box(red, 0, 0, 0, 0.119, 0.402, 0.285, 0.37)
  for (let i = -6; i <= 6; i++) grille.box(ink, 0, 0.027 * i, 0.144, 0.097, 0.012, 0.006)
  for (const s of [-1, 1]) {
    grille.box(brass, s * 0.055, 0, 0.145, 0.007, 0.381, 0.007, 0.43)
    keys.box(brass, s * 0.071, 0, 0.143, 0.008, 0.38, 0.008, 0.43)
    for (let i = -4; i <= 4; i++) grille.ball(pearl, s * 0.019, 0.035 * i, 0.155, 0.01, 0.01, 0.007, 6, 0.27)
  }
  const bellow = add(root, g, 'Burduf'),
    keyboard = add(root, keys, 'Claviatură'),
    bass = add(root, grille, 'Bași')
  return (t: number, head: T.Vector3, hand: Hands) => {
    const width = 0.136 + 0.068 * Math.sin(pi * t + 0.12 * Math.sin(10 * t))
    const y = head.y - 0.385 + 0.014 * Math.sin(4 * pi * t),
      x = head.x - 0.056,
      z = head.z + 0.268
    keyboard.position.set(x - 0.183, y, z)
    bass.position.set(x - 0.046 + width * 2, y, z)
    bellow.position.set(x - 0.111 + width, y, z)
    bellow.scale.x = width / 0.1975
    hand(-1, x - 0.19, y + 0.088 * Math.sin(t * 6.28), z + 0.143)
    hand(1, bass.position.x + 0.052, y + 0.024 * Math.cos(t * 7), z + 0.074)
  }
}

export function drum(root: T.Group) {
  const drum = new Forms()
  drum.rod(cherry, [0, 0.78, 0.458], [0, 0.981, 0.458], 0.254, 18, 0.24)
  drum.rod(pearl, [0, 0.976, 0.458], [0, 0.989, 0.458], 0.248, 18, 0.03)
  for (const y of [0.804, 0.957]) drum.rod(brass, [0, y, 0.458], [0, y + 0.024, 0.458], 0.264, 18, 0.32)
  for (let i = 0; i < 12; i++) {
    const x = 0.254 * Math.sin((i * pi) / 6),
      z = 0.458 + 0.254 * Math.cos((i * pi) / 6)
    wire(drum, [x, 0.793, z], [x, 0.981, z], 0.007)
    if (i % 4 === 0) wire(drum, [x, 0.01, z], [0, 0.799, 0.458], 0.022, iron)
  }
  add(root, drum, 'Tobă')
  const beaters = [-1, 1].map((s) => {
    const g = new Forms()
    g.rod(spruce, [0, 0, -0.081], [0, 0, 0.25], 0.012, 7, 0.21, 0.009)
    g.ball(spruce, 0, 0, 0.26, 0.014, 0.014, 0.021)
    return { s, mesh: add(root, g, 'Băț de tobă') }
  })
  return (t: number, _head: T.Vector3, hand: Hands) => {
    for (const { s, mesh } of beaters) {
      const attack = Math.max(0, Math.cos(4 * pi * t + (s > 0 ? 0 : pi))) ** 2
      const y = 1.179 - 0.08 * attack
      mesh.position.set(0.218 * s, y, 0.302)
      mesh.rotation.set(-0.19 + 0.687 * attack, -s * 0.566, 0, 'YXZ')
      hand(s, s * 0.218, y, 0.302)
    }
  }
}

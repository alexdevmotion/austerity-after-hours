import { FarmRig, random, smooth, tau, type Joint, type P } from './rig.ts'
import { leg } from './stride.ts'

const russet = 0xa66438,
  honey = 0xc6874d,
  tan = 0xe0b77e,
  white = 0xefe1c7
const saddle = 0x53392b,
  mask = 0x352a28,
  dark = 0x221f22

type Dice = () => number
type Coat = (p: P) => number
type Surface = (u: number, v: number) => P

function coat([, y, z]: P) {
  const edge = y + 0.019 * Math.cos(z * 19) + 0.066 * Math.cos(z * 8)
  if (edge > 0.606) return mask
  if (edge > 0.521) return saddle
  if (y < 0.333) return tan
  return y > 0.46 ? 0x93532f : russet
}

function ruff([x, y, z]: P) {
  if (z < -0.42 && y < 0.625 && Math.abs(x) < 0.116 - 0.042 * Math.cos(y * 26)) return 0xe9d2ac
  if (z < -0.386 && y < 0.653) return tan
  if (z > -0.323 && y > 0.483) return saddle
  return honey
}

function locks(
  f: FarmRig,
  rand: Dice,
  shape: Surface,
  vertical: boolean,
  count: number,
  length: number,
  colour: Coat
) {
  for (let i = 0; i < count; i++) {
    const u = rand(),
      v = 0.104 + 0.803 * rand()
    const base = shape(u, v),
      [x, y, z] = base
    const a = tau * u,
      c = Math.cos(a),
      s = Math.sin(a)
    const w = 0.002 + 0.004 * rand(),
      l = length * (0.27 + 0.73 * rand()),
      flare = 0.28 + 0.38 * rand()
    const dx = 0.005 * c,
      dy = 0.005 * s
    const pigment = colour(base)
    if (vertical) {
      f.tuft(
        [x - dx + w * s, y, z + dy + w * c],
        [x - dx - w * s, y, z + dy - w * c],
        [x + l * c * flare, y - l, z + l * (0.29 - s * flare)],
        pigment,
        [c, 0, -s]
      )
    } else {
      f.tuft(
        [x - dx + w * s, y - dy - w * c, z],
        [x - dx - w * s, y - dy + w * c, z],
        [x + l * c * flare, y + l * (s * flare - 0.31), z + l],
        pigment,
        [c, s, 0]
      )
    }
  }
}

function paw(f: FarmRig, rand: Dice, body: Joint, s: number, rear: boolean) {
  const x = s * (rear ? 0.106 : 0.093),
    h = rear ? 0.327 : -0.294,
    k = rear ? 0.403 : -0.248,
    a = rear ? 0.359 : -0.327
  const joint = leg(
    f,
    (rear ? 'Hind' : 'Fore') + (s > 0 ? 'L' : 'R'),
    [x, 0.476, h],
    [x, rear ? 0.173 : 0.248, k],
    [x, 0.061, a],
    (s > 0 ? 0.305 : 0.038) + (rear ? 0.604 : 0.006),
    0.033,
    0.036
  )
  const { upper, lower, paw } = joint
  f.skin = ([, y]) => {
    if (y > 0.345) return [upper, body, smooth(y, 0.345, 0.57)]
    if (y > 0.122) return [lower, upper, smooth(y, rear ? 0.127 : 0.184, rear ? 0.226 : 0.305)]
    return [paw, lower, smooth(y, 0.049, 0.107)]
  }
  const sock = s > 0 && !rear ? white : tan
  const dye = ([, y, z]: P) => (y < 0.116 ? sock : y < 0.213 ? honey : y > 0.373 ? coat([x, y, z]) : russet)
  const shape = rear
    ? f.volume(
        [
          [0.032, a, 0.023, 0.032, x],
          [0.067, a, 0.032, 0.031, x],
          [0.137, 0.394, 0.028, 0.034, x],
          [0.186, 0.406, 0.035, 0.035, x],
          [0.224, 0.371, 0.038, 0.057, x],
          [0.287, 0.305, 0.057, 0.091, x],
          [0.365, 0.265, 0.074, 0.122, x],
          [0.444, 0.293, 0.079, 0.131, x],
          [0.52, 0.302, 0.062, 0.105, x * 0.907],
          [0.584, 0.305, 0.022, 0.035, x * 0.77],
        ],
        dye,
        12,
        2,
        true
      )
    : f.volume(
        [
          [0.034, a, 0.027, 0.031, x],
          [0.07, a, 0.033, 0.036, x],
          [0.152, -0.306, 0.031, 0.034, x],
          [0.231, -0.283, 0.034, 0.043, x],
          [0.273, -0.267, 0.041, 0.067, x],
          [0.353, -0.278, 0.06, 0.085, x],
          [0.451, -0.286, 0.081, 0.109, x],
          [0.547, -0.306, 0.07, 0.092, x * 0.94],
          [0.606, -0.29, 0.033, 0.043, x * 0.79],
        ],
        dye,
        12,
        2,
        true
      )
  locks(f, rand, shape, true, 124, 0.032, dye)
  f.skin = paw
  f.oval([x, 0.032, a - 0.023], [0.048, 0.031, 0.068], sock, 10)
  for (let i = 0; i < 4; i++) {
    const toe = x + (i - 1.5) * 0.021,
      front = a - (i === 1 || i === 2 ? 0.077 : 0.067)
    f.oval([toe, 0.021, front], [0.014, 0.02, 0.026], i === 0 ? 0xc99d73 : sock, 7, 0.09)
    f.oval([toe, 0.011, front - 0.023], [0.006, 0.008, 0.01], 0x47312a, 5, 0.25)
  }
  return joint
}

function plume(f: FarmRig, rand: Dice, body: Joint) {
  const base = f.joint('Tail', [0, 0.527, 0.372], body)
  const tip = f.joint('Plume', [0, 0.58, 0.592], base)
  f.skin = ([, , z]) => [base, tip, smooth(z, 0.532, 0.672)]
  const path = (u: number, v: number): P => {
    const a = tau * u
    const y = 0.527 + 0.116 * Math.sin(Math.PI * v) - 0.208 * v * v
    const z = 0.342 + 0.547 * v - 0.105 * v * v
    const bend = Math.atan2(0.116 * Math.PI * Math.cos(v * Math.PI) - 0.416 * v, 0.547 - 0.21 * v)
    const r = (0.039 + 0.041 * Math.sin(Math.PI * v)) * (1 - v ** 8)
    return [Math.cos(a) * r, y + Math.sin(a) * r * Math.cos(bend), z - Math.sin(a) * r * Math.sin(bend)]
  }
  const dye = ([, y, z]: P) => (z > 0.745 && y < 0.389 ? tan : y > 0.513 && z < 0.756 ? saddle : russet)
  f.patch(path, dye, 15, 15)
  locks(f, rand, path, false, 492, 0.063, dye)
  return { base, tip }
}

function ear(f: FarmRig, rand: Dice, head: Joint, s: number) {
  const fold = f.joint(s === 1 ? 'EarL' : 'EarR', [s * 0.103, 0.78, -0.443], head)
  f.skin = fold
  const x = s * (s > 0 ? 1.01 : 0.972)
  const tint = ([l, y, z]: P) => (y > 0.774 && z < -0.44 ? 0x674433 : Math.abs(l) > 0.178 ? 0x493027 : mask)
  const flap = f.volume(
    [
      [0.607, -0.472, 0.002, 0.003, 0.164 * x],
      [0.636, -0.469, 0.019, 0.032, 0.169 * x],
      [0.706, -0.456, 0.029, 0.064, 0.175 * x],
      [0.762, -0.441, 0.037, 0.075, 0.159 * x],
      [0.795, -0.435, 0.047, 0.062, 0.136 * x],
      [0.81, -0.431, 0.034, 0.036, 0.103 * x],
      [0.811, -0.432, 0.001, 0.001, 0.089 * x],
    ],
    tint,
    12,
    2,
    true
  )
  locks(f, rand, flap, true, 186, 0.025, tint)
  return fold
}

function eye(f: FarmRig, head: Joint, s: number) {
  const lid = f.joint(s > 0 ? 'EyeL' : 'EyeR', [s * 0.063, 0.724, -0.613], head)
  const twist: P = [0, -0.653 * s, 0.107 * s]
  f.skin = head
  f.oval([s * 0.065, 0.725, -0.601], [0.035, 0.021, 0.015], 0x6a4328, 12, 0.06, twist)
  f.oval([s * 0.066, 0.746, -0.594], [0.031, 0.01, 0.012], 0xab7848, 10, 0.06, [0, -0.645 * s, -0.072 * s])
  f.skin = lid
  f.oval([s * 0.063, 0.722, -0.613], [0.028, 0.015, 0.008], 0x201818, 12, 0.31, twist)
  f.oval([s * 0.064, 0.722, -0.616], [0.015, 0.013, 0.006], 0x8c471c, 12, 0.61, twist)
  f.oval([s * 0.065, 0.723, -0.62], [0.009, 0.011, 0.005], 0x1b1414, 10, 0.79, twist)
  f.oval([s * 0.063, 0.728, -0.625], [0.0035, 0.0035, 0.0035], 0xffefcf, 6, 0.83)
  return lid
}

function muzzle(f: FarmRig, rand: Dice, head: Joint) {
  const jaw = f.joint('Jaw', [0, 0.629, -0.551], head)
  const tongue = f.joint('Tongue', [0, 0.591, -0.666], jaw)
  const nose = f.joint('Nose', [0, 0.646, -0.706], head)
  f.skin = jaw
  f.volume(
    [
      [-0.716, 0.586, 0.016, 0.005],
      [-0.696, 0.586, 0.043, 0.023],
      [-0.657, 0.588, 0.057, 0.027],
      [-0.584, 0.605, 0.08, 0.04],
      [-0.523, 0.614, 0.083, 0.05],
    ],
    ([, y]) => (y < 0.581 ? 0xb39072 : y < 0.592 ? 0x735547 : dark),
    14,
    2
  )
  f.skin = tongue
  f.volume(
    [
      [-0.754, 0.546, 0.003, 0.002],
      [-0.75, 0.554, 0.021, 0.01],
      [-0.743, 0.578, 0.028, 0.014],
      [-0.73, 0.604, 0.03, 0.012],
      [-0.711, 0.617, 0.031, 0.009],
      [-0.674, 0.62, 0.034, 0.009],
      [-0.615, 0.615, 0.024, 0.009],
    ],
    ([x]) => (Math.abs(x) < 0.003 ? 0xa64649 : 0xd77975),
    12,
    2,
    false,
    0.315
  )
  f.skin = head
  f.volume(
    [
      [-0.751, 0.639, 0.025, 0.013],
      [-0.733, 0.644, 0.043, 0.031],
      [-0.687, 0.649, 0.064, 0.045],
      [-0.626, 0.655, 0.07, 0.057],
      [-0.578, 0.663, 0.088, 0.068],
      [-0.52, 0.666, 0.085, 0.076],
    ],
    ([, y, z]) => (y > 0.658 ? mask : y < 0.624 ? dark : z < -0.708 ? 0x433532 : 0x715242),
    16,
    2
  )
  for (const s of [-1, 1]) {
    f.oval([s * 0.031, 0.628, -0.693], [0.04, 0.031, 0.058], ([, y]) => (y > 0.615 ? 0x775b48 : mask), 12, 0.083)
    for (let i = 0; i < 11; i++) {
      const z = -0.686 - 0.035 * rand(),
        y = 0.615 + 0.023 * rand(),
        x = 0.067 - 0.249 * (-0.686 - z)
      f.oval([x * s, y, z], [0.0024, 0.0024, 0.0024], mask, 4)
      if (i % 2 === 0)
        f.tube(
          [
            [x * s, y, z],
            [(x + 0.025) * s, y - 0.006, z + 0.008],
            [(x + 0.041) * s, y - 0.016, z + 0.02],
          ],
          0.00088,
          0xe3c7ac,
          0.0002,
          3
        )
    }
  }
  f.skin = nose
  f.volume(
    [
      [-0.778, 0.651, 0.006, 0.005],
      [-0.775, 0.653, 0.036, 0.024],
      [-0.761, 0.654, 0.044, 0.03],
      [-0.742, 0.655, 0.046, 0.031],
      [-0.724, 0.654, 0.032, 0.025],
    ],
    ([, y]) => (y < 0.652 ? 0x201a1b : 0x292426),
    16,
    2,
    false,
    0.655
  )
  for (const s of [-1, 1]) {
    f.oval([s * 0.023, 0.653, -0.775], [0.012, 0.009, 0.005], 0x100d0e, 9, 0.215, [0, -0.39 * s, 0.27 * s])
    f.tube(
      [
        [s * 0.02, 0.655, -0.776],
        [s * 0.036, 0.65, -0.767],
        [s * 0.043, 0.647, -0.749],
      ],
      0.003,
      0x151114,
      0.0015,
      5
    )
  }
  return { jaw, tongue, nose }
}

/** A farmyard shepherd mix with a sable saddle and one white forepaw. */
export function sheepdog() {
  const f = new FarmRig(),
    rand = random(1797)
  const body = f.joint('Barrel', [0, 0.448, 0])
  const neck = f.joint('Neck', [0, 0.551, -0.186], body)
  const head = f.joint('Head', [0, 0.698, -0.427], neck)

  f.skin = body
  const ribs = f.volume(
    [
      [-0.446, 0.512, 0.055, 0.064],
      [-0.396, 0.475, 0.119, 0.162],
      [-0.313, 0.454, 0.157, 0.211],
      [-0.208, 0.448, 0.17, 0.203],
      [-0.08, 0.447, 0.164, 0.19],
      [0.068, 0.469, 0.149, 0.158],
      [0.178, 0.473, 0.132, 0.148],
      [0.273, 0.462, 0.153, 0.168],
      [0.348, 0.467, 0.137, 0.157],
      [0.406, 0.473, 0.078, 0.099],
      [0.433, 0.478, 0.001, 0.001],
    ],
    coat,
    20,
    2
  )
  locks(f, rand, ribs, false, 962, 0.047, coat)
  f.skin = ([, y, z]) =>
    y > 0.629
      ? [neck, head, smooth(y, 0.629, 0.782)]
      : [body, neck, smooth(y, 0.377, 0.588) * smooth(-z, 0.161, 0.309)]
  const mane = f.volume(
    [
      [0.276, -0.292, 0.099, 0.085],
      [0.357, -0.309, 0.149, 0.129],
      [0.435, -0.324, 0.16, 0.179],
      [0.531, -0.337, 0.171, 0.189],
      [0.627, -0.36, 0.167, 0.171],
      [0.696, -0.397, 0.151, 0.136],
      [0.759, -0.416, 0.11, 0.11],
      [0.779, -0.432, 0.033, 0.05],
    ],
    ruff,
    22,
    3,
    true
  )
  locks(f, rand, mane, true, 1576, 0.069, ruff)
  f.skin = head
  const face = ([x, y, z]: P) => {
    if (z < -0.61 && y < 0.71) return mask
    if (z < -0.54 && y < 0.66) return tan
    if (y < 0.706 && z < -0.541 && Math.abs(x) > 0.056) return 0xb47c4b
    if (y > 0.734 && Math.abs(x) > 0.047 && z < -0.572) return 0x945b32
    if ((z < -0.54 && Math.abs(x) < 0.042) || (y > 0.788 && Math.abs(x) < 0.064)) return 0x50342b
    return y > 0.746 ? 0x6a462f : 0x855634
  }
  const skull = f.volume(
    [
      [-0.655, 0.676, 0.017, 0.024],
      [-0.62, 0.695, 0.058, 0.068],
      [-0.588, 0.703, 0.091, 0.092],
      [-0.543, 0.709, 0.121, 0.109],
      [-0.482, 0.71, 0.143, 0.126],
      [-0.423, 0.711, 0.137, 0.114],
      [-0.372, 0.698, 0.092, 0.097],
      [-0.33, 0.689, 0.022, 0.025],
    ],
    face,
    20,
    3
  )
  locks(f, rand, skull, false, 447, 0.033, face)
  const eyes = [eye(f, head, -1), eye(f, head, 1)]
  const ears = [ear(f, rand, head, -1), ear(f, rand, head, 1)]
  const { jaw, tongue, nose } = muzzle(f, rand, head)
  const feet = [
    paw(f, rand, body, -1, false),
    paw(f, rand, body, 1, false),
    paw(f, rand, body, -1, true),
    paw(f, rand, body, 1, true),
  ]
  const tail = plume(f, rand, body)
  const root = f.finish('Ciobănesc', 0.89, 1.67)
  function animate(time: number, feeding = 0) {
    const food = smooth(feeding, 0, 1)
    const shift = Math.sin(1.539 * time)
    const turn = Math.tanh(1.37 * Math.sin(time * 0.982 - 0.46)) + 0.158 * Math.cos(time * 2.23)
    const breath = Math.sin(time * 3.48)
    const pant = Math.sin(time * 10.48)
    const perk = smooth(Math.sin(time * 1.35 + 0.47), 0.347, 0.924) * (1 - food)
    const dy = 0.004 * breath - 0.009 * shift * shift - 0.039 * food
    const dz = 0.017 * shift - 0.02 * food
    body.position.set(0.01 * Math.sin(time * 1.72), 0.448 + dy, dz)
    body.scale.set(1 + 0.012 * breath, 1 + 0.01 * breath, 1)
    body.rotation.set(0.019 * shift - 0.118 * food, 0.023 * Math.sin(time * 0.89), 0.021 * shift)
    neck.rotation.set(0.021 * breath + 0.054 * perk - 0.837 * food, 0.138 * turn, 0.038 * shift)
    head.rotation.set(
      0.023 * pant + 0.078 * perk - 0.156 * food,
      0.218 * turn + 0.032 * shift,
      -0.054 * turn - 0.19 * perk
    )
    nose.rotation.x = 0.021 * (1 + food) * Math.sin(time * 9.38)
    jaw.rotation.x = -0.048 - 0.071 * (1 - food) - 0.037 * (1 + pant)
    tongue.rotation.x = 0.059 * pant
    tongue.scale.set(1 - 0.343 * food, 1 - 0.766 * food, 1 - 0.717 * food)
    for (const foot of feet) foot.plant(time * 0.169, dy, dz, 1 - 0.56 * food)
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      const flick = smooth(Math.cos(time * 2.12 + i * 1.166), 0.936, 1) * Math.sin(time * 31.44)
      ears[i].rotation.set(
        0.096 * perk + 0.046 * pant + 0.108 * flick,
        0.076 * s * turn,
        s * (0.092 * breath + 0.239 * perk - 0.135 * flick) + (i ? 0.117 : 0)
      )
      eyes[i].scale.y = 1 - 0.97 * smooth(Math.sin(time * 1.628 + 0.91), 0.993, 1)
    }
    const wag = 0.43 + 0.442 * perk + 0.11 * breath
    tail.base.rotation.set(0.168 * turn - 0.24 * perk, wag * Math.sin(time * 6.729), 0.147 * shift)
    tail.tip.rotation.set(0.133 * breath, 0.57 * wag * Math.sin(time * 6.729 - 0.741), 0.13 * shift)
  }
  animate(0)
  return { root, animate }
}

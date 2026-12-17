import { FarmRig, random, sections, smooth, tau, type Joint, type P } from './rig.ts'
import { leg } from './stride.ts'

const hide = 0x343338,
  pale = 0xefdcc3,
  dark = 0x2c292b,
  chin = 0x78615a

function trotters(f: FarmRig, torso: Joint, side: number, rear: boolean) {
  const x = side * (rear ? 0.158 : 0.154),
    a = rear ? 0.435 : -0.35,
    k = rear ? 0.509 : -0.362,
    h = rear ? 0.445 : -0.374
  const name = (rear ? 'Rear' : 'Fore') + (side > 0 ? 'L' : 'R')
  const joint = leg(
    f,
    name,
    [x, 0.525, rear ? 0.405 : -0.418],
    [x, 0.218, rear ? 0.52 : -0.325],
    [x, 0.075, h],
    (side > 0 ? 0.276 : 0) + (rear ? 0.605 : 0.012),
    0.029,
    0.026
  )
  const { upper, lower, paw } = joint
  f.skin = ([, y]) =>
    y > 0.4
      ? [upper, torso, smooth(y, 0.4, 0.66)]
      : y > 0.175
        ? [lower, upper, smooth(y, 0.176, 0.32)]
        : [paw, lower, smooth(y, 0.079, 0.157)]
  f.volume(
    [
      [0.038, h, 0.037, 0.036, x],
      [0.079, h, 0.045, 0.049, x],
      [0.146, h * 0.39 + k * 0.61, 0.042, 0.044, x],
      [0.211, k, 0.062, 0.074, x],
      [0.265, k - 0.009, 0.08, 0.096, x],
      [0.354, a + 0.017, rear ? 0.128 : 0.103, rear ? 0.168 : 0.116, x],
      [0.48, a, rear ? 0.144 : 0.121, rear ? 0.19 : 0.14, x * 0.98],
      [0.565, a - 0.004, rear ? 0.126 : 0.102, rear ? 0.167 : 0.128, x * 0.95],
      [0.674, a, 0.045, 0.054, x * 0.82],
    ],
    ([, y]) =>
      rear
        ? y < 0.177
          ? 0x806456
          : y < 0.264
            ? 0x423e3d
            : hide
        : y < 0.12
          ? 0x947462
          : y < 0.265
            ? 0xd4b499
            : pale,
    14,
    2,
    true
  )
  f.skin = paw
  for (const s of [-1, 1]) {
    const toe = x + 0.027 * s
    f.volume(
      [
        [0.001, h - 0.021, 0.022, 0.051, toe],
        [0.014, h - 0.024, 0.026, 0.057, toe],
        [0.036, h - 0.015, 0.025, 0.048, toe],
        [0.052, h - 0.008, 0.021, 0.039, toe],
        [0.067, h - 0.002, 0.009, 0.025, toe - 0.007 * s],
      ],
      ([, y]) => (y < 0.011 ? 0x322c2e : y > 0.036 ? 0x756052 : 0x594a44),
      10,
      1,
      true,
      0.23
    )
    f.oval([toe, 0.076, h + 0.042], [0.011, 0.023, 0.013], 0x604e46, 6, 0.17, [-0.34, 0, 0])
  }
  return joint
}

function ear(f: FarmRig, head: Joint, s: number) {
  const hinge = f.joint(s === 1 ? 'EarL' : 'EarR', [0.124 * s, 0.684, -0.551], head)
  const fold = f.joint(s === 1 ? 'FoldL' : 'FoldR', [0.197 * s, 0.745, -0.657], hinge)
  f.skin = ([, , z]) => [hinge, fold, smooth(-z, 0.611, 0.713)]
  // The curved triangular pinna folds forward over the concha. The free tip
  // is a second joint so a quick ear flick travels through the whole flap.
  function flap(u: number, v: number, thickness = 0): P {
    const w = 2 * u - 1,
      a = 1.38 * w
    const broad = Math.pow(1 - v, 0.58) * (0.097 + 0.064 * Math.sin(v * Math.PI))
    const x = 0.127 + 0.119 * v + (broad + thickness) * Math.sin(a)
    const y =
      0.692 +
      0.083 * Math.sin(v * Math.PI * 0.96) -
      0.039 * v +
      (broad + thickness) * Math.cos(a) -
      broad * (0.76 + 0.325 * w)
    const z = -0.52 - 0.249 * v + 0.039 * w * (1 - v)
    return [s * x, y, z]
  }
  f.patch(
    (u, v) => flap(u, v, 0.006),
    ([, , z], u) => (u < 0.1 || u > 0.9 || z < -0.747 ? 0x474044 : 0x39373a),
    12,
    10,
    0.065,
    false
  )
  f.patch(
    (u, v) => flap(u, v, -0.009),
    (_, u, v) => (u < 0.12 || u > 0.89 || v > 0.79 ? 0x664a46 : 0x95605a),
    12,
    10,
    0.105,
    false
  )
  for (const edge of [0, 1])
    f.tube(
      Array.from({ length: 11 }, (_, i) => flap(edge, i / 10, -0.002)),
      0.011,
      dark,
      0.007,
      7
    )
  return { hinge, fold }
}

function face(f: FarmRig, head: Joint, s: number) {
  const eye = f.joint(s === 1 ? 'EyeL' : 'EyeR', [0.122 * s, 0.564, -0.703], head)
  f.skin = head
  const line: P[] = []
  for (let i = 0; i < 8; i++) {
    const t = i / 7
    line.push([s * (0.101 + 0.065 * t), 0.567 + 0.017 * Math.sin(Math.PI * t) + 0.014 * t, -0.734 + 0.066 * t])
  }
  f.tube(line, 0.012, 0x413b3a, 0.017, 8)
  const dir: P = [0, -0.8 * s, 0]
  f.oval([s * 0.132, 0.565, -0.704], [0.043, 0.026, 0.016], 0x483939, 12, 0.09, dir)
  f.skin = eye
  f.oval([s * 0.139, 0.564, -0.715], [0.027, 0.017, 0.011], 0x170f14, 12, 0.74, dir)
  f.oval([s * 0.145, 0.563, -0.722], [0.014, 0.014, 0.006], 0x5b3524, 10, 0.6, dir)
  f.oval([s * 0.149, 0.565, -0.727], [0.01, 0.012, 0.005], 0x180f12, 10, 0.83, dir)
  f.oval([s * 0.151, 0.57, -0.731], [0.0035, 0.0035, 0.0035], 0xfff6dc, 6, 0.6)
  return eye
}

/** A household Bazna. Supply the feeding surface's height above the pen floor in metres. */
export function farmPig(troughHeight = 0) {
  const f = new FarmRig(),
    rand = random(1089)
  // Raising the neck extends the muzzle forwards over the lip of the manger.
  // Keep the side-to-side search narrower when feeding from a raised surface.
  const raised = Math.max(0, Math.min(0.18, troughHeight))
  const elevation = raised * (2.22 - 2 * raised)
  const body = f.joint('Barrel', [0, 0.54, 0])
  const neck = f.joint('Neck', [0, 0.602, -0.349], body)
  const head = f.joint('Head', [0, 0.539, -0.542], neck)
  const nose = f.joint('Snout', [0, 0.421, -0.784], head)
  const jaw = f.joint('Jaw', [0, 0.386, -0.651], head)
  const tail = f.joint('Curl', [0, 0.647, 0.673], body)

  f.skin = ([, , z]) => [body, neck, smooth(-z, 0.324, 0.545)]
  f.belt = true
  const barrel = f.volume(
    [
      [-0.59, 0.523, 0.104, 0.128],
      [-0.538, 0.534, 0.183, 0.212],
      [-0.49, 0.537, 0.221, 0.243],
      [-0.46, 0.538, 0.237, 0.259],
      [-0.374, 0.545, 0.264, 0.307],
      [-0.262, 0.535, 0.277, 0.316],
      [-0.194, 0.523, 0.284, 0.311],
      [-0.15, 0.518, 0.289, 0.316],
      [-0.105, 0.516, 0.293, 0.321],
      [0.057, 0.515, 0.302, 0.328],
      [0.179, 0.527, 0.302, 0.329],
      [0.34, 0.546, 0.295, 0.316],
      [0.458, 0.549, 0.281, 0.306],
      [0.558, 0.541, 0.249, 0.277],
      [0.639, 0.539, 0.178, 0.207],
      [0.694, 0.552, 0.089, 0.129],
      [0.71, 0.553, 0.001, 0.001],
    ],
    ([, y]) => (y < 0.28 ? 0x544445 : y > 0.726 ? 0x413e40 : hide),
    28,
    2
  )
  for (let i = 0; i < 1310; i++) {
    const u = rand(),
      v = 0.084 + 0.861 * rand()
    const [x, y, z] = barrel(u, v)
    const dx = Math.cos(u * tau),
      dy = Math.sin(u * tau)
    const l = (0.003 + rand() * 0.009) * (dy > 0.84 ? 1.64 : 1)
    f.tuft(
      [x + 0.003 * dy - 0.003 * dx, y - 0.003 * dx - 0.003 * dy, z],
      [x - 0.003 * dy - 0.003 * dx, y + 0.003 * dx - 0.003 * dy, z - 0.002],
      [x + dx * l, y + dy * l, z + l * 1.65],
      rand() < 0.5 ? 0x53504e : 0x3a393b,
      [dx, dy, 0]
    )
  }

  f.belt = false
  f.skin = ([, y, z]) => {
    if (z < -0.669 && y < 0.377) return [head, jaw, smooth(-z, 0.669, 0.758) * smooth(0.377 - y, 0.004, 0.046)]
    return z < -0.77 ? [head, nose, smooth(-z, 0.77, 0.867)] : [neck, head, smooth(-z, 0.454, 0.634)]
  }
  const skull = sections([
    [-0.916, 0.408, 0.075, 0.05],
    [-0.856, 0.408, 0.097, 0.074],
    [-0.799, 0.421, 0.115, 0.103],
    [-0.735, 0.466, 0.139, 0.149],
    [-0.682, 0.503, 0.171, 0.179],
    [-0.62, 0.534, 0.205, 0.211],
    [-0.537, 0.55, 0.227, 0.221],
    [-0.485, 0.544, 0.208, 0.212],
    [-0.422, 0.536, 0.169, 0.187],
  ])
  const lip = (u: number, z: number) =>
    Math.max(0, 1 - Math.abs(Math.sin(tau * u) + 0.5) * 9) * smooth(-z, 0.68, 0.81)
  f.patch(
    (u, v) => {
      const [x, y, z] = skull(u, v)
      return [x * (1 - 0.056 * lip(u, z)), y, z]
    },
    ([, y, z], u) => {
      if (lip(u, z) > 0.25) return 0x261d1e
      if (z < -0.867) return 0x87615c
      if (y < 0.361) return 0x574242
      return y > 0.654 ? 0x444246 : hide
    },
    48,
    24
  )
  // Shorter, forward-swept bristles around the cheeks.
  for (let i = 0; i < 230; i++) {
    const u = rand(),
      v = 0.253 + 0.595 * rand()
    const [x, y, z] = skull(u, v)
    const l = 0.004 + 0.008 * rand(),
      dx = Math.cos(u * tau),
      dy = Math.sin(u * tau)
    f.tuft(
      [x - 0.003 * dy, y + 0.003 * dx, z],
      [x + 0.003 * dy, y - 0.003 * dx, z],
      [x + dx * l, y + dy * l, z + 0.017],
      y < 0.42 ? chin : 0x484242,
      [dx, dy, 0]
    )
  }
  f.skin = nose
  f.volume(
    [
      [-0.955, 0.409, 0.001, 0.001],
      [-0.954, 0.407, 0.075, 0.052],
      [-0.949, 0.406, 0.088, 0.061],
      [-0.935, 0.406, 0.092, 0.063],
      [-0.919, 0.405, 0.085, 0.057],
      [-0.901, 0.405, 0.082, 0.054],
      [-0.875, 0.411, 0.098, 0.071],
      [-0.853, 0.416, 0.096, 0.073],
    ],
    ([, y, z]) =>
      z < -0.949 ? 0xcc857c : z < -0.921 ? 0xb56a65 : z < -0.884 ? 0x905e57 : y > 0.41 ? 0x564445 : 0x79564f,
    24,
    2,
    false,
    0.355
  )
  for (const s of [-1, 1]) {
    const x = 0.038 * s
    f.oval([x, 0.415, -0.953], [0.022, 0.028, 0.006], 0xaa615c, 12, 0.19, [0, 0, -s * 0.34])
    f.oval([x, 0.416, -0.957], [0.016, 0.021, 0.004], 0x3c262a, 12, 0.108, [0, 0, -s * 0.34])
    f.oval([x, 0.42, -0.96], [0.012, 0.016, 0.003], 0x221a1e, 8, 0.12, [0, 0, -s * 0.34])
    for (let i = 0; i < 20; i++) {
      const y = 0.382 + 0.051 * rand(),
        z = -0.907 + 0.062 * rand(),
        x = 0.086 + 0.007 * rand()
      f.tube(
        [
          [s * x, y, z],
          [s * (x + 0.021), y - 0.005, z - 0.005],
          [s * (x + 0.031 + 0.017 * rand()), y - 0.019, z - 0.014],
        ],
        0.0011,
        0xc0a590,
        0.0002,
        3
      )
    }
  }
  const eyes = [face(f, head, -1), face(f, head, 1)]
  const ears = [ear(f, head, -1), ear(f, head, 1)]
  const feet = [
    trotters(f, body, -1, false),
    trotters(f, body, 1, false),
    trotters(f, body, -1, true),
    trotters(f, body, 1, true),
  ]
  f.skin = tail
  const curl: P[] = [
    [0, 0.646, 0.649],
    [0, 0.658, 0.71],
  ]
  for (let i = 0; i < 33; i++) {
    const t = i / 32,
      a = 2.57 * Math.PI * t
    curl.push([-0.036 * t, 0.707 - 0.05 * Math.cos(a) - 0.039 * t, 0.748 + 0.051 * Math.sin(a) + 0.056 * t])
  }
  curl.push([-0.036, 0.61, 0.848], [-0.029, 0.56, 0.839], [-0.022, 0.543, 0.827])
  f.tube(curl, 0.017, ([, y]) => (y < 0.624 ? 0x79564e : 0x604b44), 0.008, 8)
  const root = f.finish('Bazna', 1.14, 1.96)
  function animate(time: number, feeding = 0) {
    const food = smooth(feeding, 0, 1)
    const breath = Math.sin(2.48 * time)
    const shift = 0.54 * Math.sin(1.233 * time) + 0.46 * Math.sin(2.27 * time + 1.6)
    const dip = 0.53 * Math.sin(time * 5.21) + 0.47 * Math.sin(time * 3.88)
    const sniff = Math.cos(time * 12.69) * (0.55 + 0.45 * Math.sin(time * 2.7))
    const aligned = food * smooth(raised, 0, 0.098)
    const turn = Math.sin(time * 1.036 + 0.22) * (1 - 0.69 * aligned)
    const dy = 0.004 * breath - 0.007 * shift * shift - 0.012 * food
    const dz = 0.012 * shift - 0.013 * food
    body.position.set(0.013 * Math.sin(time * 1.271), 0.54 + dy, dz)
    body.scale.set(1 + 0.011 * breath, 1 + 0.006 * breath, 1)
    body.rotation.set(0.012 * shift - 0.036 * food, 0.023 * Math.sin(time * 0.72), 0.018 * shift)
    const lift = smooth(Math.sin(time * 1.241 - 0.32), 0.34, 0.86) * (1 - food)
    neck.rotation.set(
      0.094 * lift + 0.031 * shift * (1 - food) - (0.427 - elevation) * food,
      0.143 * turn,
      0.018 * shift
    )
    head.rotation.set(
      0.097 * lift + (0.026 - 0.014 * aligned) * breath - 0.206 * food + (0.062 - 0.03 * aligned) * dip * food,
      0.118 * turn + (0.044 - 0.018 * aligned) * Math.sin(time * 3.07),
      -0.039 * turn - 0.018 * shift
    )
    nose.rotation.set(0.069 * sniff + 0.081 * food, 0.024 * Math.sin(8.43 * time), 0.024 * sniff)
    nose.scale.set(1 + 0.047 * sniff, 1 - 0.041 * sniff, 1)
    jaw.rotation.x = -0.012 - 0.024 * (1 + Math.sin(10.18 * time)) * (0.15 + 0.85 * food)
    for (const foot of feet) foot.plant(time * 0.154, dy, dz, 1 - 0.43 * food)
    const shut = smooth(Math.sin(1.593 * time + 0.72), 0.994, 1)
    for (let i = 0; i < 2; i++) {
      eyes[i].scale.y = 1 - 0.97 * shut
      const s = i ? 1 : -1
      const flick = smooth(Math.cos(time * 2.24 + i * 1.79), 0.93, 1) * Math.cos(30 * time + 1.3 * i)
      ears[i].hinge.rotation.set(
        0.051 * shift + 0.186 * flick,
        0.051 * s * turn,
        0.068 * s * breath - 0.147 * s * flick
      )
      ears[i].fold.rotation.x = 0.066 * dip - 0.15 * flick + 0.036 * sniff
    }
    tail.rotation.set(
      0.098 * turn,
      0.229 * Math.sin(time * 3.43) + 0.463 * Math.pow(Math.sin(time * 0.781), 6) * Math.sin(time * 12.83),
      0.105 * breath
    )
  }
  animate(0)
  return { root, animate }
}

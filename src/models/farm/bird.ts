import { FarmRig, smooth, tau, type Joint, type P } from './rig.ts'
import { leg } from './stride.ts'

const copper = { breast: 0x263e42, back: 0x823817, mantle: 0xef982d, tip: 0x133a3e, bar: 0x4e8071, edge: 0xf9bd53 }
const hens = [
  { breast: 0xc78740, back: 0xac5627, mantle: 0xe5ae5f, tip: 0x663424, bar: 0xf2c981, edge: 0xffe3a8 },
  { breast: 0x8d4023, back: 0x6a2a19, mantle: 0xba6323, tip: 0x382320, bar: 0xcd8132, edge: 0xd59957 },
  { breast: 0xe0d4be, back: 0xc2bbb1, mantle: 0xf1dfc2, tip: 0x373439, bar: 0x383739, edge: 0xffedde },
]
type Feathers = typeof copper

/** Curved vanes with a raised shaft. Their width follows the tangent in
 * side view so feathers can fan out or turn back on themselves. */
function plume(
  f: FarmRig,
  side: number,
  start: P,
  bend: P,
  end: P,
  width: number,
  dye: number,
  bar: number,
  long = false
) {
  f.patch(
    (u, t) => {
      const a = 1 - t,
        b = 2 * t * a,
        c = t * t
      const dy = a * (bend[1] - start[1]) + t * (end[1] - bend[1])
      const dz = a * (bend[2] - start[2]) + t * (end[2] - bend[2])
      const w = 2 * u - 1
      const r = (width * (0.19 + 0.81 * Math.sin(t * Math.PI * 0.85)) * (1 - c * c)) / Math.hypot(dy, dz)
      return [
        side * (a * a * start[0] + b * bend[0] + c * end[0] + (0.002 + 0.178 * width) * (1 - w * w) * (1 - c * c)),
        a * a * start[1] + b * bend[1] + c * end[1] + w * r * dz,
        a * a * start[2] + b * bend[2] + c * end[2] - w * r * dy,
      ]
    },
    (_, u, v) => (u === 0.5 && v < 0.79 ? bar : dye),
    2,
    long ? 13 : 5,
    0.19,
    false
  )
}

function wing(f: FarmRig, side: number, body: Joint, d: Feathers, rooster: boolean) {
  const b = f.joint(side > 0 ? 'WingL' : 'WingR', [side * 0.087, 0.249, -0.056], body)
  f.skin = b
  f.oval([side * 0.081, 0.212, 0.04], [0.043, 0.082, 0.15], d.back, 12, 0.11, [0.193, 0, -0.106 * side])
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    plume(
      f,
      side,
      [0.108, 0.24 - 0.044 * t, -0.029],
      [0.14, 0.2 - 0.057 * t, 0.088],
      [0.079, 0.226 - 0.093 * t, 0.198 - 0.053 * t],
      0.017,
      rooster ? d.tip : d.back,
      i % 2 ? d.bar : d.tip
    )
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 7
    plume(
      f,
      side,
      [0.094, 0.268, -0.055 + 0.133 * t],
      [0.145, 0.233, -0.03 + 0.111 * t],
      [0.123, 0.164 + 0.058 * t, 0.04 + 0.102 * t],
      0.015,
      i % 2 ? d.back : d.mantle,
      rooster ? d.tip : d.bar
    )
  }
  for (let i = 0; i < 7; i++) {
    const t = i / 6
    plume(
      f,
      side,
      [0.088, 0.28, -0.056 + 0.091 * t],
      [0.116, 0.261, -0.065 + 0.13 * t],
      [0.133, 0.203 + 0.041 * t, -0.047 + 0.137 * t],
      0.012,
      d.back,
      i % 2 ? d.edge : d.mantle
    )
  }
  return b
}

function shank(f: FarmRig, body: Joint, s: number) {
  const x = s * 0.046
  const joint = leg(
    f,
    s > 0 ? 'Left' : 'Right',
    [x, 0.194, -0.018],
    [x, 0.098, 0.039],
    [x, 0.016, -0.016],
    s > 0 ? 0.06 : 0.31,
    0.019,
    0.02
  )
  const { upper, lower, paw } = joint
  f.skin = ([, y]) => (y > 0.106 ? [upper, body, smooth(y, 0.123, 0.2)] : [lower, upper, smooth(y, 0.081, 0.12)])
  f.volume(
    [
      [0.012, -0.015, 0.009, 0.009, x],
      [0.028, -0.008, 0.007, 0.008, x],
      [0.078, 0.029, 0.007, 0.008, x],
      [0.096, 0.039, 0.01, 0.011, x],
      [0.112, 0.033, 0.014, 0.014, x],
    ],
    ([, y]) => (y < 0.046 ? 0xc2853c : 0xdb9d4c),
    7,
    1,
    true,
    0.155
  )
  f.skin = paw
  for (const toe of [-1, 0, 1, 2]) {
    const u = toe === 2 ? -0.02 : toe * 0.033
    const v = toe === 2 ? 0.014 : toe === 0 ? -0.086 : -0.07
    f.tube(
      [
        [x, 0.016, -0.016],
        [x + u * 0.36, 0.008, -0.012 + 0.38 * (v + 0.012)],
        [x + u, 0.005, v],
        [x + 1.11 * u, 0.001, v + (toe === 2 ? 0.008 : -0.009)],
      ],
      0.006,
      (_, _angle, t) => (t < 0.9 ? 0xd39b54 : 0x604828),
      0.001,
      5
    )
  }
  return joint
}

function train(f: FarmRig, body: Joint, rooster: boolean, d: Feathers) {
  const tail = f.joint('Tail', [0, 0.238, 0.126], body)
  f.skin = tail
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      const end: P = rooster
        ? [0.026 + 0.074 * t, 0.444 - 0.18 * t, 0.292 + 0.049 * t]
        : [0.017 + 0.051 * t, 0.363 - 0.139 * t, 0.231 + 0.021 * t]
      plume(
        f,
        s,
        [0.019 + 0.019 * t, 0.222, 0.098],
        [0.052 + 0.034 * t, 0.343 - 0.069 * t, 0.207],
        end,
        0.028,
        d.tip,
        i % 2 ? d.bar : d.back
      )
    }
    if (rooster)
      for (let i = 0; i < 4; i++) {
        const t = i / 3
        plume(
          f,
          s,
          [0.035 + 0.041 * t, 0.224, 0.111],
          [0.061 + 0.067 * t, 0.668 - 0.212 * t, 0.271],
          [0.041 + 0.099 * t, 0.192 - 0.079 * t, 0.405 - 0.048 * t],
          0.023,
          d.tip,
          i % 2 ? 0x2d685d : 0x295a62,
          true
        )
      }
    for (let i = 0; i < 6; i++) {
      const t = i / 5
      plume(
        f,
        s,
        [0.019, 0.303, 0.094],
        [0.077 + 0.039 * t, 0.306, 0.142],
        [0.093, 0.218 - 0.058 * t, 0.227 - 0.056 * t],
        0.016,
        d.back,
        i % 2 ? d.mantle : d.bar
      )
    }
  }
  return tail
}

function crest(f: FarmRig, head: Joint, rooster: boolean) {
  const comb = f.joint('Comb', [0, 0.402, -0.161], head)
  const top = [
    0.406, 0.432, 0.414, 0.454, 0.428, 0.471, 0.443, 0.482, 0.455, 0.472, 0.442, 0.453, 0.424, 0.415, 0.389,
  ]
  f.skin = comb
  f.patch(
    (u, v) => {
      const a = tau * u
      const peak = top[Math.round(v * (top.length - 1))]
      const h = (peak - 0.378) * (rooster ? 1 : 0.516)
      return [0.011 * Math.cos(a) - v * 0.007, 0.379 + 0.5 * h * (1 + Math.sin(a)), -0.218 + 0.129 * v]
    },
    ([, y]) => (y > 0.435 ? 0xed3620 : 0xc62516),
    6,
    top.length - 1,
    0.128
  )
  const wattle = f.joint('Wattle', [0, 0.342, -0.182], head)
  f.skin = wattle
  for (const s of [-1, 1]) {
    const r = rooster ? 0.035 : 0.017
    f.oval([0.011 * s, 0.34 - r * 0.69, -0.19], [0.012, r, 0.017], 0xb62719, 8, 0.139, [0.134, 0.026, 0.154 * s])
  }
  return { comb, wattle }
}

function beak(f: FarmRig, head: Joint, d: Feathers) {
  f.skin = head
  f.oval([0, 0.37, -0.161], [0.049, 0.047, 0.056], d.mantle, 12)
  f.volume(
    [
      [-0.256, 0.349, 0.001, 0.001],
      [-0.245, 0.36, 0.011, 0.008],
      [-0.224, 0.364, 0.02, 0.014],
      [-0.204, 0.362, 0.026, 0.019],
    ],
    ([, y]) => (y < 0.354 ? 0x845326 : 0xeeb65a),
    8,
    2,
    false,
    0.22
  )
  const bill = f.joint('Bill', [0, 0.355, -0.191], head)
  f.skin = bill
  f.volume(
    [
      [-0.245, 0.352, 0.001, 0.001],
      [-0.23, 0.35, 0.012, 0.006],
      [-0.204, 0.351, 0.023, 0.009],
    ],
    0xd5913f,
    8,
    2,
    false,
    0.19
  )
  f.skin = head
  for (const s of [-1, 1]) {
    f.oval([s * 0.017, 0.368, -0.229], [0.002, 0.0028, 0.006], 0x835126, 6, 0.1, [0.02, -0.35 * s, 0])
    f.oval([s * 0.038, 0.37, -0.182], [0.012, 0.03, 0.036], 0xcc361e, 10)
    f.oval([s * 0.045, 0.355, -0.155], [0.008, 0.017, 0.013], 0xffe1b5, 8)
    f.oval([s * 0.05, 0.378, -0.185], [0.005, 0.011, 0.011], 0xe8a232, 10, 0.5)
    f.oval([s * 0.054, 0.378, -0.186], [0.004, 0.0065, 0.0065], 0x150f14, 8, 0.73)
    f.oval([s * 0.057, 0.38, -0.189], [0.0016, 0.0019, 0.002], 0xffefcf, 5)
  }
  return bill
}

export function farmBird(rooster = false, seed = 0) {
  const f = new FarmRig()
  const d = rooster ? copper : hens[Math.abs(seed) % hens.length]
  const body = f.joint('Breast', [0, 0.223, 0.02])
  const neck = f.joint('Neck', [0, 0.237, -0.074], body)
  const head = f.joint('Head', [0, 0.369, -0.151], neck)
  f.skin = body
  f.volume(
    [
      [-0.158, 0.236, 0.002, 0.003],
      [-0.132, 0.229, 0.069, 0.085],
      [-0.08, 0.219, 0.091, 0.111],
      [0.008, 0.211, 0.106, 0.114],
      [0.094, 0.211, 0.094, 0.1],
      [0.154, 0.218, 0.072, 0.077],
      [0.209, 0.233, 0.001, 0.002],
    ],
    ([, y]) => (y > 0.241 ? d.back : d.breast),
    14,
    2
  )
  f.skin = ([, y]) => (y > 0.319 ? [neck, head, smooth(y, 0.319, 0.376)] : [body, neck, smooth(y, 0.21, 0.29)])
  f.volume(
    [
      [0.175, -0.074, 0.048, 0.048],
      [0.231, -0.101, 0.081, 0.079],
      [0.281, -0.115, 0.067, 0.067],
      [0.326, -0.137, 0.052, 0.059],
      [0.364, -0.153, 0.041, 0.045],
      [0.396, -0.155, 0.017, 0.018],
    ],
    ([, y, z]) => (y < 0.237 + 0.021 * Math.sin(z * 64) ? d.breast : d.mantle),
    14,
    2,
    true
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const t = i / 9,
        q = Math.sin(Math.PI * t)
      plume(
        f,
        s,
        [0.017 + 0.023 * q, 0.358, -0.191 + 0.081 * t],
        [0.036 + 0.022 * q, 0.297, -0.192 + 0.135 * t],
        [0.024 + 0.06 * q, 0.201 + 0.049 * t + 0.012 * Math.sin(7 * i), -0.157 + 0.167 * t],
        0.015,
        d.mantle,
        i % 2 ? d.back : d.edge
      )
    }
  }
  const bill = beak(f, head, d),
    { comb, wattle } = crest(f, head, rooster)
  const tail = train(f, body, rooster, d)
  const wings = [wing(f, -1, body, d, rooster), wing(f, 1, body, d, rooster)]
  const feet = [shank(f, body, -1), shank(f, body, 1)]
  const root = f.finish(rooster ? 'Cocoș' : 'Găină', 0.48, 0.65)
  const size = rooster ? 1.165 : 0.96 + 0.036 * Math.cos(seed * 2.7)
  root.scale.setScalar(size)
  function animate(time: number, feeding = 0) {
    const t = time + seed * 3.431
    const peck = Math.pow(Math.max(0, Math.sin(t * 7.133)), 3)
    const interest = smooth(feeding, 0, 1)
    const dip = interest * (0.863 + 0.137 * peck)
    const twitch = Math.sin(t * 12.7) * smooth(Math.sin(2.346 * t), 0.68, 0.984)
    const bob = Math.sin(t * 4.86)
    const look = Math.tanh(2.36 * Math.sin(1.71 * t)) + 0.36 * Math.tanh(5.1 * Math.sin(t * 3.68))
    const dy = 0.004 * bob - 0.01 * dip
    const dz = 0.009 * Math.sin(t * 2.71) - 0.012 * dip
    body.position.set(0.007 * Math.sin(t * 3.1), 0.223 + dy, 0.02 + dz)
    body.rotation.set(0.019 * bob - 0.242 * dip, 0.038 * look, 0.029 * Math.sin(t * 2.77))
    neck.rotation.set(0.047 * bob - 1.383 * dip, 0.108 * look, 0.054 * twitch)
    head.rotation.set(
      0.061 * Math.cos(t * 2.16) - 0.018 * dip,
      0.515 * look * (1 - 0.83 * dip),
      0.074 * look - 0.034 * twitch
    )
    comb.rotation.z = 0.074 * bob + 0.103 * twitch
    wattle.rotation.x = 0.096 * bob + 0.294 * dip
    bill.rotation.x = -0.14 * peck * (0.37 + dip)
    tail.rotation.set(
      0.049 * bob + 0.074 * dip,
      0.075 * Math.sin(t * 4.23) + 0.106 * twitch,
      0.066 * Math.sin(t * 2.48)
    )
    for (let i = 0; i < 2; i++) {
      wings[i].rotation.set(0.019 * bob - 0.054 * twitch, 0.019 * look, (i ? 1 : -1) * (0.018 + 0.13 * twitch))
      feet[i].plant(t * 0.316, dy, dz, 1 - 0.6 * interest)
    }
  }
  animate(0)
  return { root, animate }
}

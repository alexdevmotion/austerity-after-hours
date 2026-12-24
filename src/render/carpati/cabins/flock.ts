import * as T from 'three'
import { inside } from '../../../carpati/places.ts'
import { terraces } from '../../../carpati/terrain.ts'
import { FarmRig, random, sections, smooth, tau, type P } from '../../../models/farm/rig.ts'
import { leg } from '../../../models/farm/stride.ts'

const hooves = 0x392c22,
  ash = 0x43332a

/** One skinned sheep. `near` adds the wool, the eyes and the hooves. */
export function animal(seed: number, black: boolean, ram: boolean, near: boolean) {
  const f = new FarmRig(),
    rng = random(seed * 72531 + 891)
  const fleece = seed % 2 ? 0xd5c4a4 : 0xe6d6b5,
    shade = seed % 2 ? 0xbeab8b : 0xc9b998
  const face = black ? 0x523e32 : 0xc7ab85
  const body = f.joint('Trup', [0, 0.59, 0])
  const neck = f.joint('Gît', [0, 0.648, -0.329], body)
  const head = f.joint('Cap', [0, 0.874, -0.569], neck)
  f.skin = body
  const form = sections([
    [-0.557, 0.656, 0.001, 0.001],
    [-0.486, 0.631, 0.166, 0.183],
    [-0.348, 0.605, 0.227, 0.221],
    [-0.158, 0.587, 0.248, 0.239],
    [0.067, 0.586, 0.261, 0.247],
    [0.302, 0.608, 0.238, 0.243],
    [0.426, 0.605, 0.197, 0.191],
    [0.505, 0.603, 0.116, 0.14],
    [0.532, 0.598, 0.001, 0.001],
  ])
  function wool(u: number, v: number): P {
    const [x, y, z] = form(u, v),
      a = u * tau
    const thickness =
      0.037 +
      0.012 * Math.sin(13 * a + v * 34) +
      0.009 * Math.cos(21 * a - v * 47) +
      0.009 * Math.cos(a * 4 + v * 93)
    const k = thickness * smooth(v, 0, 0.126) * (1 - smooth(v, 0.812, 1))
    return [x + Math.cos(a) * k, y + Math.sin(a) * k, z]
  }
  f.patch(wool, ([, y]) => (y > 0.519 ? fleece : shade), near ? 32 : 10, near ? 27 : 9, 0.015)
  // Soft, broken wool above the belly line. Each lock leans down the
  // surface and follows the flank as the ewe breathes.
  for (let i = 0; near && i < 744; i++) {
    const u = rng(),
      v = 0.053 + 0.886 * rng()
    const [x, y, z] = wool(u, v)
    const ny = Math.sin(u * tau),
      nx = Math.cos(u * tau)
    if (y < 0.396) continue
    const a = 0.008 + 0.011 * rng(),
      d = 0.006 + 0.015 * rng()
    const c: P = [x + nx * d, y + ny * d - 0.034, z + 0.011]
    f.tuft([x, y + 0.008, z - a], [x - 0.011 * ny, y + 0.011 * nx, z + a], c, i % 7 ? fleece : shade, [nx, ny, 0])
  }
  const tail = f.joint('Coadă', [0, 0.741, 0.418], body)
  f.skin = tail
  f.oval([0, 0.631, 0.535], [0.07, 0.154, 0.052], shade, near ? 7 : 4, 0.04, [-0.241, 0, 0])

  f.skin = ([, y, z]) => [body, neck, smooth(-z, 0.353, 0.543) * smooth(y, 0.472, 0.809)]
  f.volume(
    [
      [0.521, -0.39, 0.141, 0.132],
      [0.611, -0.416, 0.182, 0.172],
      [0.735, -0.451, 0.165, 0.186],
      [0.844, -0.498, 0.146, 0.151],
      [0.91, -0.529, 0.111, 0.104],
      [0.954, -0.528, 0.06, 0.073],
    ],
    fleece,
    near ? 13 : 7,
    near ? 2 : 1,
    true
  )
  f.skin = neck
  if (near && ram) {
    f.oval([0, 0.731, -0.453], [0.193, 0.047, 0.19], 0x7d3523, 10, 0.041, [0.29, 0, 0])
    f.oval([0, 0.585, -0.586], [0.047, 0.062, 0.047], 0xbf893d, 7, 0.607)
    f.oval([0, 0.539, -0.586], [0.068, 0.022, 0.069], 0xa37e3c, 8, 0.621)
  }
  f.skin = head
  f.volume(
    [
      [-0.901, 0.714, 0.043, 0.039],
      [-0.881, 0.744, 0.076, 0.067],
      [-0.799, 0.794, 0.085, 0.081],
      [-0.733, 0.851, 0.101, 0.109],
      [-0.674, 0.899, 0.125, 0.116],
      [-0.597, 0.913, 0.134, 0.127],
      [-0.529, 0.914, 0.109, 0.106],
      [-0.496, 0.908, 0.05, 0.068],
    ],
    ([x, y, z]) => (z < -0.844 ? ash : y > 0.958 && Math.abs(x) < 0.096 ? fleece : face),
    near ? 15 : 8,
    near ? 2 : 1
  )
  if (near) {
    f.oval([0, 0.746, -0.887], [0.059, 0.038, 0.023], 0x342824, 8, 0.296)
    f.tube(
      [
        [0, 0.702, -0.897],
        [0, 0.693, -0.875],
        [0, 0.699, -0.826],
      ],
      0.007,
      hooves,
      0.004,
      5
    )
  }
  f.oval([0, 1.016, -0.594], [0.141, 0.089, 0.148], fleece, near ? 12 : 5, 0.035)
  const ears: T.Bone[] = []
  const eyes: T.Bone[] = []
  for (const s of [-1, 1]) {
    f.skin = head
    if (near) {
      f.oval([s * 0.036, 0.756, -0.904], [0.011, 0.008, 0.006], 0x120f0f, 5, 0.251)
      const eye = f.joint('Ochi' + s, [0.104 * s, 0.894, -0.724], head)
      eyes.push(eye)
      f.skin = eye
      f.oval([s * 0.104, 0.89, -0.721], [0.021, 0.021, 0.029], 0x291e18, 8, 0.604)
      f.oval([s * 0.117, 0.894, -0.728], [0.01, 0.012, 0.017], 0xb39750, 6, 0.532)
      f.oval([s * 0.124, 0.895, -0.73], [0.007, 0.004, 0.013], 0x160f0c, 6, 0.625)
      f.oval([s * 0.124, 0.899, -0.733], [0.004, 0.004, 0.006], 0xe8cda3, 5, 0.884)
      f.skin = head
    }
    if (ram) {
      const curl: P[] = []
      for (let j = 0; j <= 15; j += near ? 1 : 3) {
        const a = j * 0.355 - 0.26,
          r = 0.161 - 0.0047 * j
        curl.push([s * (0.112 + j * 0.008), 0.953 + r * Math.cos(a), -0.614 + r * Math.sin(a)])
      }
      f.tube(curl, 0.044, 0x966d42, 0.006, near ? 8 : 4)
    }
    const ear = f.joint(s === 1 ? 'UrecheS' : 'UrecheD', [0.103 * s, 0.972, -0.602], head)
    f.skin = ear
    ears.push(ear)
    f.oval([s * 0.194, 0.942, -0.593], [0.115, 0.043, 0.057], face, near ? 9 : 5, 0.044, [
      0,
      0.131 * s,
      -0.319 * s,
    ])
    if (near)
      f.oval([s * 0.206, 0.955, -0.627], [0.077, 0.026, 0.02], black ? 0x714939 : 0xad755f, 7, 0.067, [
        0,
        0.131 * s,
        -0.319 * s,
      ])
  }
  const feet: ReturnType<typeof leg>[] = []
  for (const s of [-1, 1])
    for (const dir of [-1, 1]) {
      const x = s * 0.127,
        z = dir * 0.338,
        front = dir < 0
      const joints = leg(
        f,
        (front ? 'Față' : 'Spate') + s,
        [x, 0.574, z],
        [x, 0.287, z + (front ? -0.034 : 0.064)],
        [x, 0.047, z - 0.008],
        s === dir ? 0 : 0.5,
        0.034,
        0.036
      )
      const { upper, lower, paw } = joints
      feet.push(joints)
      f.skin = ([, y]) =>
        y > 0.385 ? [upper, body, smooth(y, 0.39, 0.584)] : [lower, upper, smooth(y, 0.221, 0.371)]
      f.volume(
        [
          [0.047, z - 0.011, 0.021, 0.022, x],
          [0.106, z - 0.001, 0.029, 0.028, x],
          [0.253, z + (front ? -0.024 : 0.049), 0.033, 0.036, x],
          [0.303, z + (front ? -0.031 : 0.064), 0.044, 0.046, x],
          [0.395, z + 0.013, 0.062, 0.089, x],
          [0.52, z, 0.095, 0.134, x],
          [0.591, z, 0.084, 0.093, x],
        ],
        ([, y]) => (y > 0.307 ? shade : face),
        near ? 8 : 4,
        near ? 2 : 1,
        true
      )
      f.skin = paw
      if (near)
        for (const n of [-1, 1]) f.oval([x + n * 0.014, 0.041, z - 0.021], [0.02, 0.04, 0.056], hooves, 6, 0.146)
    }
  const root = f.finish('Cîrțișoara / ' + (ram ? 'berbec' : 'oaie'), 1.113, 1.797)
  const phase = seed * 1.617
  function move(t: number, p: T.Vector3) {
    const time = t + phase
    const close = smooth(p.distanceTo(root.position), 2.3, 6.8)
    const browse = smooth(Math.sin(time * 0.656 + phase), -0.637, 0.471) * close
    const look = Math.atan2(root.position.x - p.x, root.position.z - p.z) - root.rotation.y
    const dy = 0.004 * Math.sin(2.51 * time) - 0.008 * browse
    body.position.y = 0.59 + dy
    body.rotation.z = 0.015 * Math.sin(time * 1.88)
    neck.rotation.x = -1.312 * browse + 0.028 * Math.sin(time * 3.1)
    neck.rotation.y =
      0.176 * Math.sin(time * 1.52) +
      (1 - close) * T.MathUtils.clamp(Math.atan2(Math.sin(look), Math.cos(look)), -0.751, 0.751)
    head.rotation.x = -0.044 + 0.143 * browse + 0.035 * Math.sin(time * 7.31)
    head.rotation.y = 0.117 * Math.sin(time * 0.844)
    tail.rotation.z = 0.199 * Math.sin(7.26 * time) * smooth(Math.sin(1.46 * time), 0.19, 0.728)
    ears[0].rotation.x = 0.373 * Math.sin(time * 8.373) * smooth(Math.sin(time * 0.957), 0.821, 1)
    ears[1].rotation.z = 0.216 * Math.cos(time * 7.958) * smooth(Math.cos(time * 0.936), 0.748, 1)
    for (const eye of eyes) eye.scale.y = 1 - 0.921 * smooth(Math.sin(time * 1.617), 0.987, 1)
    for (const joint of feet) joint.plant(time * 0.66, dy, 0, 0)
  }
  return { root, move }
}

export function flock(group: T.Group) {
  const t = terraces.village,
    yard = inside(t, -28, 52)
  const sheep: ReturnType<typeof animal>[][] = [[], []]
  const positions = [
    [-24.31, 50.43, 2.104, 1.05],
    [-27.43, 48.857, 3.789, 0.904],
    [-29.171, 50.263, 3.46, 0.574],
    [-31.466, 55.729, 0.238, 1.02],
    [-26.621, 54.78, -1.482, 0.927],
  ]
  function create(level: number) {
    for (const [i, [x, d, yaw, k]] of positions.entries()) {
      const a = animal(i + 1, i === 1 || i === 3, i === 0, level === 0)
      const p = inside(t, x, d, yaw)
      a.root.position.set(p.x, t.y + 0.019, p.z)
      a.root.rotation.y = p.yaw
      a.root.scale.setScalar(k)
      group.add(a.root)
      sheep[level].push(a)
    }
  }
  return (time: number, eye: T.Vector3) => {
    const d = (eye.x - yard.x) ** 2 + (eye.z - yard.z) ** 2 + (eye.y - t.y) ** 2
    const active = d < 29 ** 2 ? 0 : d < 95 ** 2 ? 1 : -1
    if (active !== -1 && !sheep[active].length) create(active)
    for (let i = 0; i < 2; i++)
      for (const a of sheep[i]) {
        a.root.visible = i === active
        if (a.root.visible) a.move(time, eye)
      }
  }
}

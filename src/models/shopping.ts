import * as T from 'three'
import { Forms, type P } from './forms.ts'
import type { Gesture } from './gestures.ts'
import { resident, type Resident } from './residents.ts'
import { fabric } from './wardrobe.ts'
import { ledger } from './office.ts'
import { holidayPass } from './summer/reception.ts'

const tau = Math.PI * 2
const linen = 0xffe6bc
const twine = 0x886538
const saved = new Map<string, T.BufferGeometry>()

function bottle(f: Forms, z: number) {
  const jade = 0x8db5a8
  f.loft(
    jade,
    0,
    [
      [-0.36, 0.033, 0.033, z, 0.61],
      [-0.348, 0.042, 0.042, z],
      [-0.178, 0.042, 0.042, z],
      [-0.148, 0.038, 0.038, z],
      [-0.114, 0.023, 0.023, z],
      [-0.088, 0.022, 0.022, z],
      [-0.081, 0.018, 0.018, z],
    ],
    12,
    1,
    0.65
  )
  f.loft(
    0xbdd8cb,
    0,
    [
      [-0.092, 0.024, 0.024, z],
      [-0.087, 0.026, 0.026, z],
      [-0.075, 0.026, 0.026, z],
      [-0.072, 0.023, 0.023, z],
    ],
    12,
    1,
    0.56
  )
  f.rod(0x243b35, [0, -0.074, z], [0, -0.071, z], 0.017, 12, 0.16)
  f.rod(0xd0e1ce, [0.029, -0.19, z - 0.029], [0.03, -0.148, z - 0.026], 0.002, 6, 0.45)
  for (const s of [-1, 1]) f.rod(twine, [s * 0.022, -0.096, z], [0, -0.101, 0], 0.0027, 5)
}

// Woven tape folds over the knuckles, changing from flat to nearly
// edge-on towards the bag. Continuous rings keep the bends closed.
function handle(f: Forms, side: number, colour: number) {
  const rail = new T.CatmullRomCurve3(
    [
      [0.071, -0.167, -0.094],
      [0.049, -0.093, -0.104],
      [0.022, -0.027, -0.062],
      [0.006, 0, -0.033],
      [0.006, 0.004, 0.03],
      [0.022, -0.029, 0.064],
      [0.048, -0.089, 0.099],
      [0.071, -0.169, 0.092],
    ].map(([x, y, z]) => new T.Vector3(x * side, y, z))
  )
  const warp = new T.Vector3(side, 0, 0),
    across = new T.Vector3(),
    face = new T.Vector3()
  const profile = [
    [4, -10],
    [5, -4],
    [5, 4],
    [4, 10],
    [-3, 10],
    [-4, 0],
    [-3, -10],
  ]
  let prev: P[] = []
  for (let i = 0; i <= 19; i++) {
    const t = i / 19,
      p = rail.getPoint(t),
      axis = rail.getTangent(t)
    across.crossVectors(axis, warp).normalize()
    face.crossVectors(across, axis)
    const row = profile.map(([x, y]) =>
      p
        .clone()
        .addScaledVector(face, 0.001 * x)
        .addScaledVector(across, 0.001 * y)
        .toArray()
    )
    if (i > 0)
      for (let k = 0; k < row.length; k++) {
        const j = (k + 1) % row.length
        f.panel(k === 1 ? colour : linen, [prev[k], prev[j], row[j], row[k]])
      }
    prev = row
  }
}

/** A soft shopping bag. Its weight is below the grip, with two handles
 * closing over the fingers. Empty milk bottles stick out above the rim. */
function shoppingBag(f: Forms, p: Resident) {
  const c = p.accent
  const trail = 0x644531
  const w = p.variant === 2 ? 0.935 : 1
  const edge = (i: number, j: number): P => {
    const a = (tau * i) / 28,
      x = Math.cos(a),
      z = Math.sin(a)
    const v = j / 7
    const wrinkle = 0.006 * Math.sin(10 * a + v * 1.73) + 0.003 * Math.cos(23 * a + v * 3.1)
    const span = 0.061 + 0.022 * Math.sin(v * Math.PI) + 0.009 * v
    const height = -0.426 + 0.259 * v + 0.019 * z * z * (1 - v) + v * 0.008 * Math.cos(a * 4.1)
    return [
      Math.sign(x) * Math.abs(x) ** 0.56 * (span + wrinkle),
      height,
      Math.sign(z) * Math.abs(z) ** 0.48 * (0.172 + wrinkle * 0.68 - 0.013 * v) * w,
    ]
  }
  for (let i = 0; i < 28; i++) {
    for (let j = 0; j < 7; j++) {
      const a = edge(i, j),
        b = edge(i + 1, j),
        d = edge(i, j + 1),
        e = edge(i + 1, j + 1)
      const shadow = 0.62 + (0.38 * j) / 7
      f.panel(c, [a, d, e, b], -4, [shadow, shadow + 0.11, shadow + 0.084, shadow * 0.91])
    }
    f.panel(trail, [edge(i, 0), edge(i + 1, 0), [0, -0.422, 0]])
    f.rod(c, edge(i, 7), edge(i + 1, 7), 0.006, 5)
    f.rod(linen, edge(i, 0), edge(i + 1, 0), 0.003, 5)
  }
  if (p.variant !== 3) {
    bottle(f, 0.065)
    bottle(f, -0.065)
  }
  for (const s of [-1, 1]) {
    handle(f, s, c)
    for (const z of [-0.094, 0.093]) {
      f.box(c, s * 0.077, -0.192, z, 0.007, 0.054, 0.024)
      f.rod(0xcaac70, [s * 0.078, -0.186, z], [s * 0.083, -0.186, z], 0.0045, 6, 0.6)
    }
  }
}

function ticket(f: Forms) {
  const tint = 0xcf9271
  f.box(0xdec99d, 0, 0.027, 0, 0.151, 0.093, 0.003)
  for (const side of [-0.002, 0.002]) {
    f.box(0x76332a, 0, 0.06, side, 0.134, 0.004, 0.001)
    for (let i = 0; i < 4; i++) f.box(tint, 0, 0.047 - i * 0.014, side, 0.129, 0.0014, 0.001)
    for (let j = 0; j < 9; j++) f.box(tint, -0.064 + j * 0.016, 0.026, side, 0.0014, 0.043, 0.001)
    for (let i = 0; i < 5; i++) f.box(0x8f4b39, -0.057 + i * 0.016, 0.039, side, 0.011, 0.009, 0.0014)
    f.rod(0x4a5884, [0.033, 0.017, side], [0.033, 0.017, side * 1.6], 0.011, 10)
  }
}

function parcel(f: Forms) {
  const kraft = 0xb88a59
  f.loft(
    kraft,
    0,
    [
      [-0.014, 0.115, 0.076, 0, 0.7],
      [-0.001, 0.13, 0.083],
      [0.064, 0.135, 0.085],
      [0.085, 0.124, 0.082],
      [0.092, 0.103, 0.071],
    ],
    16,
    0.35
  )
  for (const s of [-1, 1]) {
    f.panel(0xce9e70, [
      [-0.122, 0.078, s * 0.083],
      [0.121, 0.078, s * 0.083],
      [0.044, 0.034, s * 0.087],
      [-0.048, 0.034, s * 0.087],
    ])
    f.rod(twine, [s * 0.066, 0.097, -0.076], [s * 0.066, 0.097, 0.076], 0.0024)
    f.rod(twine, [s * 0.066, 0.095, 0.085], [s * 0.066, -0.012, 0.084], 0.0024)
    f.rod(twine, [s * 0.066, 0.095, -0.085], [s * 0.066, -0.012, -0.084], 0.0024)
  }
  f.rod(twine, [-0.134, 0.096, 0], [0.134, 0.096, 0], 0.0024)
  f.box(0xede0c0, 0, 0.097, 0, 0.064, 0.003, 0.055)
  f.rod(0x96402c, [0, 0.097, 0], [0, 0.1, 0], 0.015, 10)
}

// Blue-rimmed enamel, a mound of mămăligă, browned morsels and pickles.
function dinner(f: Forms) {
  const cream = 0xf2e5cf,
    blue = 0x23568a,
    roast = [0x8c4122, 0xa4522e, 0x79391c, 0x9a4227]
  f.loft(
    cream,
    0,
    [
      [0, 0.106, 0.106, 0, 0.62],
      [0.005, 0.117, 0.117],
      [0.021, 0.151, 0.151],
      [0.026, 0.167, 0.167],
      [0.029, 0.167, 0.167],
      [0.027, 0.142, 0.142],
      [0.009, 0.111, 0.111],
    ],
    28,
    1,
    0.24
  )
  f.loft(
    blue,
    0,
    [
      [0.022, 0.162, 0.162],
      [0.026, 0.169, 0.169],
      [0.031, 0.169, 0.169],
      [0.031, 0.162, 0.162],
    ],
    28,
    1,
    0.13
  )
  f.rod(cream, [0, 0.029, 0], [0, 0.032, 0], 0.16, 28, 0.26)
  // The highlights break up the surface of the fried pieces.
  f.ball(0xa45524, 0.04, 0.031, 0.011, 0.078, 0.005, 0.089, 12, 0.37)
  for (let i = 0; i < 10; i++) {
    const t = i * 0.348 - 1.5
    const radius = 0.088 - 0.042 * (i % 2)
    const x = Math.cos(t) * radius,
      z = Math.sin(t) * radius,
      y = 0.036 + 0.015 * (i % 2)
    const size = 0.022 + 0.007 * Math.sin(i * 2)
    f.loft(
      roast[i % 4],
      x,
      [
        [y - 0.009, size, 0.016, z, 0.67],
        [y + 0.008, size + 0.006, 0.021, z],
        [y + 0.031, size, 0.018, z + 0.004, 1.15, 0.004],
        [y + 0.036, size - 0.006, 0.015, z + 0.005, 0.74, 0.003],
      ],
      7,
      0.5,
      0.21
    )
    f.ball(i % 3 ? 0xcb7d43 : 0x60271c, x - 0.003, y + 0.034, z + 0.003, 0.017, 0.003, 0.009, 6, 0.16)
    if (i % 2) f.rod(0x606a31, [x - 0.01, y + 0.039, z - 0.004], [x + 0.009, y + 0.04, z + 0.004], 0.0025)
  }
  f.loft(
    0xf1b431,
    -0.053,
    [
      [0.031, 0.055, 0.064, -0.033, 0.64],
      [0.051, 0.061, 0.063, -0.033],
      [0.076, 0.05, 0.05, -0.032, 1.08],
      [0.091, 0.028, 0.03, -0.034, 1.14],
    ],
    15
  )
  for (let i = 0; i < 4; i++) {
    const x = -0.098 + 0.022 * i,
      z = 0.047 + 0.01 * i
    f.rod(0x3b5526, [x, 0.031, z], [x + 0.009, 0.05, z], 0.024, 9, 0.16)
    f.rod(0x99ac49, [x + 0.008, 0.049, z], [x + 0.01, 0.052, z], 0.018, 9)
  }
  f.ball(0xa7341e, -0.051, 0.054, 0.042, 0.034, 0.01, 0.012)
}

function prop(name: string, weave: T.Texture, build: (f: Forms) => void, ground = false) {
  let geo = saved.get(name)
  if (!geo) {
    const f = new Forms()
    build(f)
    geo = f.geometry()
    if (ground) geo.rotateY(Math.PI * 0.5).translate(0, 0.429, 0)
    saved.set(name, geo)
  }
  const model = new T.Mesh(geo, fabric(weave))
  model.receiveShadow = model.castShadow = true
  model.name = name
  return model
}

export function queueBag(weave: T.Texture, seed: number) {
  const sample = resident('shopper', Math.abs(Math.floor(seed)) % 3)
  return prop('Rând la lapte · ' + sample.variant, weave, (f) => shoppingBag(f, sample), true)
}

/** Loose props hang in the actor's frame instead of turning upside down
 * with the wrist. The palm is sampled after the gesture's arm solve. */
export function groceries(actor: T.Object3D, weave: T.Texture, profile?: Resident) {
  if (
    profile &&
    profile.outfit !== 'shopper' &&
    profile.outfit !== 'clerk' &&
    profile.outfit !== 'office' &&
    profile.outfit !== 'btt'
  )
    return
  const left = actor.getObjectByName('LeftHand')!,
    right = actor.getObjectByName('RightHand')!
  const customer = profile ?? resident('shopper', 0)
  const other = new T.Vector3()
  let plate: T.Mesh | undefined, bag: T.Mesh | undefined, paper: T.Mesh | undefined
  function mount(name: string, build: (f: Forms) => void) {
    const model = prop(name, weave, build)
    actor.add(model)
    return model
  }
  function attach(item: T.Mesh, hand: T.Object3D, offset = 0) {
    hand.localToWorld(item.position.set(offset, 0.086, 0))
    actor.worldToLocal(item.position)
  }
  return (g: Gesture, active: boolean, t: number, cycle: number, move: number) => {
    if (bag) bag.visible = false
    if (paper) paper.visible = false
    if (plate) plate.visible = false
    if (!active) return
    if (g.ledger && (profile?.outfit === 'office' || profile?.outfit === 'btt') && g.hands[0].weight > 0.7) {
      const teller = profile.key === 'ana'
      paper ??=
        profile.outfit === 'btt'
          ? mount('Bilet B.T.T.', holidayPass)
          : mount(teller ? 'Libret CEC' : 'Foaie de parcurs', (f) => ledger(f, teller))
      paper.visible = true
      attach(paper, left, 0.018)
      paper.position.x -= teller ? 0.024 : 0.036
      paper.rotation.set(0.035, -0.237, 0.013)
    } else if (g.plate) {
      plate ??= mount('Masa de Ignat', dinner)
      plate.visible = true
      attach(plate, left)
      right.localToWorld(other.set(0, 0.086, 0))
      actor.worldToLocal(other)
      plate.position.lerp(other, 0.5)
      plate.position.y += 0.01
      plate.rotation.z = 0.014 * Math.sin(t * 1.41)
    } else if (g.bag) {
      bag ??= mount('Sacoșă · ' + customer.variant, (f) => shoppingBag(f, customer))
      bag.visible = true
      // The strap passes between the hooked fingers and the thumb. The
      // courier's jointed leather gloves have a deeper grip than the crowd.
      left.localToWorld(bag.position.set(profile ? 0.026 : 0.041, profile ? 0.077 : 0.098, -0.006))
      actor.worldToLocal(bag.position)
      const swing = move * Math.sin(tau * cycle - 0.68)
      bag.rotation.set(
        0.036 * Math.sin(t * 2.7) + 0.206 * swing,
        0.092 + 0.087 * swing,
        0.087 + 0.028 * Math.sin(t * 2.13)
      )
      if (g.ticket) {
        if (!paper) {
          paper = prop('Cartelă', weave, ticket)
          right.add(paper)
          // Pinch one short edge. As the wrist turns to read the card,
          // thumb and forefinger must remain on opposite sides.
          const small = profile?.key === 'ana' || profile?.key === 'ema'
          const broad = profile?.key === 'anton'
          if (broad) paper.position.set(-0.095, 0.106, 0.043)
          else if (profile) paper.position.set(small ? -0.09 : -0.104, small ? 0.096 : 0.11, small ? 0.041 : 0.047)
          else paper.position.set(-0.119, 0.116, 0.042)
          paper.rotation.set(Math.PI * 0.5 + (profile ? 0.52 : 0.425), Math.PI, broad ? 0.23 : 0, 'XYZ')
        }
        paper.visible = true
      }
    } else if (profile?.outfit === 'clerk' && g.parcel > 0.22) {
      paper ??= mount('Pachet', parcel)
      paper.visible = true
      attach(paper, right)
      left.localToWorld(other.set(0, 0.086, 0))
      actor.worldToLocal(other)
      // On a stretched reach either wrist can end slightly lower. Align
      // the parcel with both under its own weight instead of letting go.
      other.sub(paper.position)
      paper.rotation.set(0, -Math.atan2(other.z, other.x), Math.atan2(other.y, other.x), 'YXZ')
      paper.position.addScaledVector(other, 0.5)
      paper.position.y += 0.02
      paper.position.z += 0.012
    }
  }
}

import * as T from 'three'
import { vehicles } from '../../fleet.ts'
import { engineReading } from '../../audio/engines.ts'
import type { P } from '../forms.ts'
import { black, clamp, Coach, iron, tau, tube } from './fabrication.ts'
import { makeEnamel } from './enamel.ts'
import { cabShift, plaques } from './bodies/seat.ts'
import { cardOf } from './bodies/roster.ts'
import { layout, mirrorPose, type Style, type Layout } from './truck-frame.ts'
import { wingMirror } from './truck-cab.ts'
import { TruckMarks, truckStencil } from './truck-decals.ts'
import { rainFilm, sweep } from './rain.ts'
import { driverLegs } from './driver-legs.ts'
import {
  ConsolePrint,
  airFace,
  dialAngle,
  instruments,
  invoice,
  maker,
  radio,
  speedFace,
  tachFace,
  waterFace,
} from './truck-instruments.ts'

export function truckEye(style: number) {
  const size = vehicles[style]
  return { x: -size.seatX, y: size.seatY + 1.213, z: size.seatZ - 0.022, pitch: 0.157, fov: 78 }
}

/** The left door mirror: that of the measured body, or the one built in code. */
export function truckMirror(style: Style, model: number = style) {
  const face = cardOf(model)?.mirrors?.l
  if (!face) return mirrorPose(layout(style))
  const { at, size, out } = face
  return {
    x: at[0] + out[0] * 0.0065,
    y: at[1],
    z: at[2] + out[2] * 0.0065,
    w: size[0] * 2,
    h: size[1] * 2,
    yaw: Math.atan2(out[0], out[2]),
  }
}

const carbon = 0x141616,
  vinyl = 0x3e3a32,
  nickel = 0xb3a68e,
  shadow = 0x0d1010
const cabinPaint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x0d0a07 })
const illuminated = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
let clear: T.MeshLambertMaterial | undefined
function surface(f: Coach) {
  const g = f.finalize(),
    pos = g.getAttribute('position'),
    normal = g.getAttribute('normal')
  if (!cabinPaint.map) {
    let seed = 4772
    const grit = new Uint8Array(256 * 256 * 4)
    for (let i = 0; i < grit.length; i += 4) {
      seed = (seed * 16807) % 2147483647
      const c = 125 + Math.floor((seed / 2147483647) * 130)
      grit.set([c, c, c, 255], i)
    }
    const map = new T.DataTexture(grit, 256, 256)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.minFilter = T.LinearMipmapLinearFilter
    map.magFilter = T.LinearFilter
    map.generateMipmaps = true
    map.needsUpdate = true
    cabinPaint.map = map
  }
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    uv[2 * i] = (Math.abs(normal.getX(i)) > 0.77 ? pos.getZ(i) : pos.getX(i)) * 1.81
    uv[2 * i + 1] = (Math.abs(normal.getY(i)) > 0.77 ? pos.getZ(i) : pos.getY(i)) * 1.81
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  return g
}
function cast(parent: T.Group, f: Coach, name: string) {
  const mesh = new T.Mesh(surface(f), cabinPaint)
  mesh.name = name
  parent.add(mesh)
  return mesh
}

/** Raised gauge bezels, heater controls, rocker switches and an analog FM radio.
 * Labels and scale markings live in one atlas. Only the two needles rotate. */
function dashboard(parent: T.Group, l: Layout, name?: string) {
  const { tipper, size, belt } = l
  const f = new Coach(),
    labels = new ConsolePrint(),
    glints = new Coach()
  const panel = new T.Group()
  panel.position.set(-size.seatX, belt + 0.008, size.seatZ - 0.558)
  panel.rotation.x = -0.523
  parent.add(panel)
  const backing = tipper ? 0x464745 : 0x534737,
    rim = tipper ? 0xb5ab94 : 0xafa78c
  f.bezel(carbon, 0, 0, -0.153, 0.667, 0.254, 0.177, 0.045, 0.02, 6)
  f.bezel(backing, 0, 0, 0.022, 0.631, 0.218, 0.019, 0.027, 0.02, 5)
  f.bezel(black, 0, 0.008, 0.036, 0.375, 0.182, 0.014, 0.023)
  for (const x of [-0.192, 0.192]) f.box(rim, x, 0.001, 0.044, 0.002, 0.171, 0.002)
  for (let i = 0; i < 11; i++) f.box(0x282925, -0.1 + 0.02 * i, 0.107, 0.068, 0.013, 0.008, 0.012)
  f.bezel(0x302d28, 0, 0.112, -0.023, 0.609, 0.026, 0.097, 0.012)
  f.box(0x181818, 0, 0.125, 0.027, 0.618, 0.007, 0.095)
  const stud = (x: number, y: number, z: number) => {
    f.rod(rim, [x, y, z], [x, y, z + 0.004], 0.0053, 9)
    f.box(carbon, x, y, z + 0.0043, 0.0075, 0.0013, 0.0009)
  }
  for (const s of [-1, 1]) for (const dir of [-1, 1]) stud(s * 0.293, dir * 0.088, 0.041)
  const dial = (x: number, y: number, r: number, tile: typeof speedFace) => {
    f.rod(black, [x, y, 0.039], [x, y, 0.061], r + 0.008, 40)
    f.rod(rim, [x, y, 0.059], [x, y, 0.067], r + 0.005, 40)
    f.rod(shadow, [x, y, 0.065], [x, y, 0.069], r + 0.001, 40)
    labels.dial(tile, [x, y, 0.0695], r)
    f.rod(iron, [x, y, 0.07], [x, y, 0.076], r * 0.126, 16)
    f.rod(carbon, [x, y, 0.075], [x, y, 0.078], r * 0.098, 16)
  }
  const r = 0.076
  dial(-0.088, 0.009, r, speedFace)
  dial(0.088, 0.009, r, tachFace)
  dial(-0.232, 0.026, 0.042, airFace)
  dial(0.232, 0.026, 0.042, waterFace)
  for (const s of [-1, 1]) {
    const x = s * 0.232
    // Auxiliary clocks show nominal air pressure and coolant temperature.
    const a = -dialAngle(s < 0 ? 0.74 : 0.56)
    glints.rod(
      0xe8a146,
      [x, 0.026, 0.071],
      [x + Math.cos(a) * 0.035, 0.026 + Math.sin(a) * 0.035, 0.071],
      0.0014,
      4
    )
    for (let j = 0; j < 3; j++) {
      const a = x + 0.032 * (j - 1)
      f.rod(carbon, [a, -0.052, 0.041], [a, -0.052, 0.053], 0.013, 10)
      glints.rod([0x315537, 0xc57721, 0x76291a][j], [a, -0.052, 0.051], [a, -0.052, 0.054], 0.009, 10)
    }
  }
  const needle = new Coach()
  needle.panel(tipper ? 0xff7022 : 0xff4a21, [
    [-0.014, -0.0027, 0],
    [0.062, -0.0017, 0],
    [0.066, 0, 0],
    [0.062, 0.0017, 0],
    [-0.014, 0.0027, 0],
  ])
  needle.box(0xffaf55, 0.026, 0, 0.0001, 0.05, 0.001, 0.0001)
  const pointer = needle.finalize()
  function meter(x: number, name: string) {
    const m = new T.Mesh(pointer, illuminated)
    m.name = name
    m.position.set(x, 0.009, 0.071)
    panel.add(m)
    return m
  }
  const speed = meter(-0.088, 'Speedometer'),
    rpm = meter(0.088, 'Tachometer')
  // Passenger fascia. The slats, knobs and rocker switches are solid geometry
  // so they remain dimensional when looking right from the moving seat.
  const radioX = 0.527
  f.bezel(tipper ? 0x4d463a : 0x604532, radioX, -0.061, -0.148, 0.406, 0.247, 0.165, 0.027)
  f.box(rim, radioX, -0.018, 0.021, 0.371, 0.002, 0.004)
  for (let j = 0; j < 7; j++) {
    f.box(0x675c49, radioX + 0.178, -0.073 + 0.0041 * j, 0.023, 0.019, 0.001, 0.008)
    f.box(0x675c49, radioX - 0.178, -0.073 + 0.0041 * j, 0.023, 0.019, 0.001, 0.008)
  }
  f.bezel(black, radioX, 0.021, 0.012, 0.359, 0.079, 0.016, 0.018)
  labels.label(maker, [radioX, 0.022, 0.03], 0.262, 0.053)
  for (const delta of [-0.161, 0.161]) stud(radioX + delta, 0.019, 0.028)
  f.bezel(0x191b1a, radioX, -0.063, 0.014, 0.358, 0.071, 0.02, 0.012)
  labels.label(radio, [radioX, -0.061, 0.035], 0.213, 0.049)
  for (const d of [-1, 1]) {
    const x = radioX + d * 0.139
    f.rod(rim, [x, -0.062, 0.032], [x, -0.062, 0.042], 0.024, 22)
    f.rod(black, [x, -0.062, 0.043], [x, -0.062, 0.072], 0.021, 22)
    f.rod(nickel, [x, -0.062, 0.07], [x, -0.062, 0.073], 0.013, 18)
    f.box(black, x, -0.052, 0.074, 0.0028, 0.012, 0.002)
  }
  for (let i = 0; i < 4; i++) {
    const x = radioX + (i - 1.5) * 0.084
    f.box(carbon, x, -0.136, 0.031, 0.072, 0.054, 0.03)
    labels.label([514, 777 + i * 62, 508, 55], [x, -0.119, 0.048], 0.068, 0.011)
    f.box(i === 3 ? 0x96271d : 0x565447, x, -0.142, 0.052, 0.045, 0.022, 0.029)
    glints.box(i === 3 ? 0xff5725 : 0xb9975a, x, -0.146, 0.067, 0.017, 0.002, 0.001)
  }
  for (const x of [-0.36, 0.836, 1.421]) {
    f.bezel(carbon, x, -0.062, -0.073, 0.161, 0.135, 0.088, 0.017)
    f.box(shadow, x, -0.062, 0.016, 0.142, 0.112, 0.002)
    for (let i = -3; i <= 3; i++) f.box(0x4b4940, x, -0.062 + i * 0.014, 0.027, 0.137, 0.005, 0.023)
    f.box(0x786e5d, x - 0.025, -0.062, 0.036, 0.01, 0.111, 0.008)
    f.box(black, x - 0.025, -0.062, 0.047, 0.021, 0.039, 0.015)
  }
  f.bezel(backing, 1.13, -0.083, -0.091, 0.39, 0.151, 0.093, 0.017)
  f.bezel(0x2c2924, 1.13, -0.068, 0.004, 0.119, 0.039, 0.018, 0.012)
  f.box(rim, 1.13, -0.061, 0.024, 0.094, 0.011, 0.013)
  labels.label(invoice, [1.073, 0.04, 0.031], 0.213, 0.101, 0.1)
  f.box(0x807558, 1.064, 0.094, 0.033, 0.081, 0.013, 0.004)
  cast(panel, f, 'Truck dashboard')
  const script = new T.Mesh(labels.geometry(), instruments(tipper, name))
  script.name = 'Instrument faces'
  panel.add(script, new T.Mesh(glints.finalize(), illuminated))
  return { speed, rpm }
}

function cabinTrim(parent: T.Group, l: Layout, mirror: boolean) {
  const { tipper, size, out, nose, belt, roof, hinge } = l
  const f = new Coach(),
    frameColor = tipper ? 0x56392d : 0x344442
  const x = -size.seatX,
    z = size.seatZ - 0.39
  const brow = size.seatZ - 0.693,
    width = brow - (nose + 0.066)
  f.box(vinyl, 0, belt - 0.189, brow - width * 0.5, 2 * out - 0.16, 0.344, width)
  f.box(0x34332d, 0, belt - 0.033, brow - width * 0.5, 2 * out - 0.112, 0.054, width)
  f.box(0x3a3831, 0, belt - 0.154, brow + 0.014, 2 * out - 0.16, 0.304, 0.075)
  f.box(0x201e1c, 0, belt - 0.047, brow + 0.042, 2 * out - 0.168, 0.097, 0.022)
  f.box(0x211e19, 0, belt - 0.003, nose + 0.064, 2 * out - 0.163, 0.019, 0.062)
  f.box(0x4d4438, 0.434, belt - 0.07, brow + 0.087, 1.104, 0.137, 0.052)
  f.box(0x241e18, 0.441, belt - 0.129, brow + 0.111, 1.088, 0.016, 0.007)
  for (let i = 0; i < 3; i++) f.box(0x433e31, 0.279, belt + 0.004, brow - 0.018 - i * 0.022, 0.751, 0.007, 0.011)
  for (const s of [-1, 1]) {
    const a = s * (out - 0.068)
    f.box(frameColor, a, (roof + belt) * 0.5, nose + 0.297, 0.109, roof - belt + 0.041, 0.18)
    const end = nose + 0.394
    f.box(tipper ? 0x443028 : 0x283c3e, a, (roof + belt) * 0.5, end, 0.117, roof - belt + 0.041, 0.036)
    for (let j = -1; j < 2; j++)
      f.box(
        tipper ? 0x624434 : 0x3a5151,
        a + j * 0.021,
        (roof + belt) * 0.5,
        end + 0.019,
        0.006,
        roof - belt + 0.041,
        0.004
      )
    for (const h of [belt + 0.069, roof - 0.167]) {
      f.rod(iron, [a, h, end + 0.018], [a, h, end + 0.027], 0.0145, 9)
      f.rod(nickel, [a, h, end + 0.026], [a, h, end + 0.031], 0.009, 9)
      f.box(carbon, a, h, end + 0.032, 0.011, 0.002, 0.002)
    }
    f.box(0x25231f, s * (out - 0.053), belt + 0.329, hinge - 0.007, 0.063, 0.844, 0.062)
    f.box(0x37332a, s * (out - 0.107), belt - 0.097, hinge + 0.238, 0.103, 0.112, 0.708)
    tube(
      f,
      0x252422,
      [
        [s * (out - 0.099), belt + 0.08, nose + 0.219],
        [s * (out - 0.16), belt + 0.139, nose + 0.281],
        [s * (out - 0.16), roof - 0.274, nose + 0.318],
        [s * (out - 0.094), roof - 0.216, nose + 0.287],
      ],
      0.014,
      0.14,
      9
    )
    for (const h of [belt + 0.079, roof - 0.208]) {
      f.rod(iron, [a, h, nose + 0.308], [a - s * 0.061, h, nose + 0.308], 0.02, 10)
      f.rod(nickel, [a - s * 0.066, h, nose + 0.308], [a - s * 0.071, h, nose + 0.308], 0.006, 8)
    }
    for (let j = 0; j < 12; j++)
      f.box(shadow, 0.602 * s + j * 0.016 - 0.114, belt - 0.004, nose + 0.139, 0.007, 0.008, 0.074)
    f.box(0x3d3931, s * 0.579, roof - 0.11, nose + 0.247, 0.7, 0.044, 0.175)
    f.box(0x2a2923, s * 0.578, roof - 0.137, nose + 0.33, 0.721, 0.045, 0.044)
  }
  f.box(0x22221e, 0, roof - 0.092, nose + 0.168, out * 1.9, 0.127, 0.106)
  // Rubber weather seal, sunshade and curved return for the door pocket.
  f.box(0x151719, 0, belt + 0.023, nose + 0.071, out * 1.872, 0.037, 0.057)
  f.box(0x282725, 0, roof - 0.113, nose + 0.249, out * 1.874, 0.065, 0.114)
  f.box(0x524535, -0.627, roof - 0.145, nose + 0.248, 0.66, 0.041, 0.134)
  f.box(0x322d29, -0.623, roof - 0.149, nose + 0.323, 0.614, 0.037, 0.016)
  // Column sleeves, high beam stalk and boots.
  f.rod(0x272621, [x, size.seatY + 0.449, nose + 0.391], [x, size.seatY + 0.858, z], 0.05, 16)
  f.rod(iron, [x, size.seatY + 0.807, z - 0.082], [x, size.seatY + 0.844, z - 0.045], 0.063, 16)
  f.rod(black, [x, size.seatY + 0.844, z - 0.045], [x, size.seatY + 0.867, z - 0.015], 0.062, 16)
  for (const s of [-1, 1]) {
    const h = size.seatY + 0.835
    tube(
      f,
      0x272522,
      [
        [x, h, z - 0.04],
        [x + s * 0.194, h + 0.017, z - 0.106],
        [x + s * 0.228, h + 0.034, z - 0.106],
      ],
      0.008,
      0.01,
      7
    )
    f.rod(
      0x36332b,
      [x + s * 0.191, h + 0.017, z - 0.106],
      [x + s * 0.253, h + 0.043, z - 0.114],
      0.014,
      10,
      0.08,
      0.019
    )
  }
  if (mirror) wingMirror(f, l, -1)
  const dress = driverLegs(f, tipper ? 9 : 10)
  const trim = cast(parent, f, 'Cab trim and switchgear')
  return (summer: boolean) => dress(trim.geometry, summer)
}

function rim(tipper: boolean) {
  const f = new Coach(),
    base = tipper ? 0x3c3933 : 0x423930
  f.grid(
    base,
    84,
    12,
    (u, v) => {
      const a = u * tau,
        c = v * tau
      const r = 0.163 + Math.cos(c) * 0.013
      return [Math.cos(a) * r, Math.sin(a) * r, Math.sin(c) * 0.0145]
    },
    0.08,
    (u, v) => 0.73 + 0.18 * Math.cos(v * tau) + 0.087 * Math.sin(u * 84)
  )
  for (const s of [-1, 1]) {
    const p = (u: number, v: number, z: number): P => [
      s * (0.035 + u * 0.125),
      v * (0.026 - 0.012 * u) - u * 0.025,
      z + u * 0.016,
    ]
    f.grid(0x34332c, 6, 2, (u, v) => p(u, 2 * v - 1, -0.005), 0.052)
    f.grid(0x4a4741, 6, 2, (u, v) => p(u, 2 * v - 1, -0.016))
    for (const e of [-1, 1]) f.grid(black, 6, 1, (u, v) => p(u, e, -0.016 + 0.011 * v))
    f.grid(0x978c77, 6, 1, (u, v) => p(u, (v - 0.5) * 0.35, -0.004))
  }
  if (tipper) f.box(0x383631, 0, -0.1, -0.004, 0.026, 0.123, 0.014)
  f.bezel(0x28251f, 0, 0, -0.027, 0.135, 0.069, 0.054, 0.021)
  f.bezel(0x666054, 0, 0.003, 0.022, 0.103, 0.045, 0.009, 0.012)
  f.bezel(0x1b1b19, 0, 0.003, 0.026, 0.096, 0.039, 0.01, 0.009)
  for (const side of [-1, 1]) {
    f.rod(0x998874, [0.056 * side, 0, 0.021], [0.056 * side, 0, 0.029], 0.004, 10)
    f.box(black, 0.056 * side, 0, 0.029, 0.005, 0.001, 0.001)
  }
  return surface(f)
}

function blades(parent: T.Group, l: Layout) {
  const f = new Coach()
  f.rod(black, [0, 0, -0.004], [-0.367, 0.101, -0.008], 0.007, 7)
  f.rod(0x545450, [0, 0, -0.001], [-0.317, 0.086, -0.005], 0.004, 6)
  f.rod(shadow, [-0.673, 0.094, 0], [-0.091, 0.119, 0], 0.0068, 6)
  tube(
    f,
    0x363631,
    [
      [-0.548, 0.099, 0],
      [-0.483, 0.104, -0.009],
      [-0.301, 0.112, -0.009],
      [-0.239, 0.114, 0],
    ],
    0.004,
    0.01,
    5
  )
  f.rod(black, [0, 0, -0.021], [0, 0, 0.009], 0.016, 10)
  const mesh = surface(f)
  return [-1, 1].map((s) => {
    const arm = new T.Mesh(mesh, cabinPaint)
    arm.name = s < 0 ? 'Driver wiper' : 'Passenger wiper'
    arm.position.set(s * 0.445 + 0.26, l.belt + 0.025, l.nose - 0.022)
    arm.rotation.x = 0.112
    parent.add(arm)
    return arm
  })
}

export function truckCabin(
  style: Style,
  l: Layout,
  body: T.Group,
  helm: T.Mesh,
  panes: T.Mesh[],
  gate: { value: number },
  model: number = style
) {
  const group = new T.Group()
  group.name = 'Cabin'
  group.visible = false
  group.position.set(...cabShift(model))
  body.add(group)
  const windscreen = (clear ??= makeEnamel(0.068, true, undefined, true).mat)
  const street = panes.map((p) => p.material),
    outerWheel = helm.geometry,
    outerSkin = helm.material
  const hub = new TruckMarks()
  hub.flat(l.tipper ? 'DAC' : 'R O M A N', [0, 0.003, 0.0365], l.tipper ? 0.07 : 0.081, l.tipper ? 0.02 : 0.014)
  const badge = new T.Mesh(hub.build(), truckStencil())
  badge.name = 'Horn badge'
  helm.add(badge)
  const wheel = rim(l.tipper)
  const meters = dashboard(group, l, plaques[model])
  const arms = blades(group, l)
  const wet = rainFilm(
    group,
    {
      left: -l.out + 0.091,
      right: l.out - 0.091,
      low: l.belt + 0.05,
      high: l.roof - 0.165,
      glass: (x, y) => l.nose + (y - l.belt) * 0.113 + 0.018 * x * x + 0.004,
    },
    arms.map(({ position: p }) => ({
      x: p.x,
      y: p.y,
      from: [-0.673, 0.094] as const,
      to: [-0.091, 0.119] as const,
      arc: -1.368,
    }))
  )
  const dress = cabinTrim(group, l, !cardOf(model)?.mirrors?.l)
  let gear = 0
  return function cockpit(
    active: boolean,
    speed: number,
    _steer: number,
    time: number,
    load: number,
    summer = false
  ) {
    if (active !== group.visible) {
      group.visible = active
      badge.visible = active && model === style
      gate.value = active ? 1 : 0
      for (let i = 0; i < panes.length; i++) panes[i].material = active ? windscreen : street[i]
      helm.geometry = active ? wheel : outerWheel
      helm.material = active ? cabinPaint : outerSkin
      gear = 0
      // Settle the five-speed diesel immediately when changing views at speed.
      if (active) for (let i = 0; i < 4; i++) gear = engineReading(style, speed, load, gear).gear
    }
    if (!active) return
    dress(summer)
    const engine = engineReading(style, speed, load, gear)
    gear = engine.gear
    meters.speed.rotation.z = -dialAngle(clamp((Math.abs(speed) * 3.6) / 120))
    meters.rpm.rotation.z = -dialAngle(clamp(engine.rpm / 2000))
    // Same half-cosine stroke and park interval as the cab audio.
    wet(time)
    const phase = sweep(time)
    for (const wiper of arms) wiper.rotation.z = -1.368 * phase
  }
}

import * as T from 'three'
import { vanStyle } from '../../fleet.ts'
import { engineReading } from '../../audio/engines.ts'
import { dashboardTrim as trim, dashboardWheel, rearGlass } from './cockpit.ts'
import type { VehicleDamage } from './damage.ts'
import { driverLegs } from './driver-legs.ts'
import { makeEnamel } from './enamel.ts'
import { Coach, black, iron, tube } from './fabrication.ts'
import { dialAngle, dialScale, instruments, tachScale } from './instruments.ts'
import { wingGlass } from './mirrors.ts'
import { rainFilm, sweep } from './rain.ts'
import { vanMirrors } from './service.ts'

const profile = { style: vanStyle }
const ink = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
const glazing = makeEnamel(0.068, true, undefined, true).mat
const enamel = 0x324548,
  vinyl = 0x252b2c,
  alloy = 0xb7ac8e

function dashboard(group: T.Group) {
  const f = new Coach()
  const labels = instruments(profile)
  const x = -0.48,
    y = 1.53,
    z = -1.789
  f.bezel(enamel, 0, 1.34, -2.189, 1.828, 0.313, 0.401, 0.041, 0.17, 3)
  f.bezel(vinyl, 0, 1.48, -2.19, 1.834, 0.087, 0.427, 0.027, 0.045, 3)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) f.box(black, s * 0.44, 1.526, -2.129 + i * 0.012, 0.641, 0.004, 0.007)
    // The stamped A-pillar has a pressed fibre liner facing the driver.
    // Wrap it from the windscreen seal around to the quarter light.
    const jamb = (u: number, v: number): [number, number, number] => [
      s * (0.848 - 0.051 * v + (0.129 + 0.012 * v) * u),
      1.27 + 0.91 * v,
      -2.307 + 0.495 * v + (0.173 + 0.062 * v) * u + 0.026 * Math.sin(Math.PI * u),
    ]
    f.grid(0x3e4543, 6, 6, jamb, 0.038, (u) => 0.6 + 0.4 * Math.sin(Math.PI * u))
    for (const u of [0, 0.82, 1]) {
      f.rod(u === 0.82 ? enamel : black, jamb(u, 0), jamb(u, 1), u === 0.82 ? 0.006 : 0.013, 9, 0.059)
    }
    for (const v of [0.29, 0.847]) {
      const [x, y, z] = jamb(0.61, v)
      f.rod(iron, [x, y, z], [x - s * 0.004, y, z + 0.006], 0.009, 10, 0.17)
      f.box(black, x - s * 0.005, y, z + 0.007, 0.009, 0.0016, 0.001)
    }
    f.bezel(vinyl, s * 0.475, 2.17, -1.828, 0.524, 0.055, 0.183, 0.02, 0.03, 2)
  }
  labels.decal('mot', -0.736, 1.628, -2.131, 0.079, 0.079, true, Math.atan2(0.495, 0.909))
  f.bezel(black, x, y, z - 0.237, 0.484, 0.191, 0.269, 0.04, 0.036, 4)
  f.bezel(alloy, x, y, z + 0.031, 0.448, 0.166, 0.009, 0.016, 0.24, 2)
  f.bezel(vinyl, x, y, z + 0.039, 0.44, 0.157, 0.008, 0.014, 0.05, 2)
  f.box(black, x, y + 0.089, z + 0.021, 0.472, 0.018, 0.086)
  function dial(label: 'speed' | 'tach' | 'fuel', at: number, radius: number) {
    f.rod(iron, [at, y, z + 0.047], [at, y, z + 0.057], radius + 0.005, 26, 0.38)
    f.rod(black, [at, y, z + 0.056], [at, y, z + 0.061], radius + 0.002, 26)
    labels.decal(label, at, y, z + 0.062, radius * 2, radius * 2, true)
    if (label === 'fuel') return
    const arm = new Coach()
    arm.panel(0xff6423, [
      [-0.013, -0.0024, 0],
      [radius * 0.93, -0.0012, 0],
      [radius * 0.93, 0.0012, 0],
      [-0.013, 0.0024, 0],
    ])
    arm.rod(black, [0, 0, 0], [0, 0, 0.005], 0.006, 10)
    arm.rod(alloy, [0, 0, 0.004], [0, 0, 0.006], 0.0028, 10)
    const pointer = new T.Mesh(arm.finalize(), ink)
    pointer.name = label === 'speed' ? 'Speedometer' : 'Tachometer'
    pointer.position.set(at, y, z + 0.063)
    group.add(pointer)
    return pointer
  }
  const speed = dial('speed', x, 0.065)!,
    rpm = dial('tach', x - 0.126, 0.046)!
  dial('fuel', x + 0.126, 0.046)
  for (const s of [-1, 1]) {
    f.rod(black, [x, 1.478, -1.652], [x + 0.213 * s, 1.474, -1.639], 0.007, 8)
    f.rod(vinyl, [x + 0.171 * s, 1.476, -1.642], [x + 0.228 * s, 1.473, -1.638], 0.015, 10)
    for (const d of [-1, 1]) {
      const a = x + s * 0.201,
        b = y + d * 0.061
      f.rod(alloy, [a, b, z + 0.045], [a, b, z + 0.051], 0.0049, 8, 0.28)
      f.box(black, a, b, z + 0.052, 0.006, 0.001, 0.002)
    }
  }

  // Twin-channel dispatch set, press-to-talk handset and its coiled lead.
  f.bezel(0x1b2425, 0, 1.462, -1.886, 0.352, 0.196, 0.185, 0.018, 0.084, 2)
  f.bezel(black, 0, 1.477, -1.702, 0.21, 0.081, 0.014, 0.008, 0.027, 2)
  labels.decal('radio', 0, 1.478, -1.686, 0.202, 0.062)
  for (const s of [-1, 1]) {
    f.rod(alloy, [s * 0.136, 1.477, -1.701], [s * 0.136, 1.477, -1.687], 0.025, 20, 0.34)
    f.rod(black, [s * 0.136, 1.477, -1.687], [s * 0.136, 1.477, -1.665], 0.021, 20)
    f.box(0xebe6d3, s * 0.136, 1.49, -1.664, 0.002, 0.011, 0.003)
  }
  for (let i = 0; i < 8; i++) {
    f.box(i === 0 ? 0xb03727 : 0x626963, 0.028 * (i - 3.5), 1.404, -1.692, 0.022, 0.019, 0.037)
    f.box(black, 0.225, 1.445 + i * 0.009, -1.618, 0.048, 0.004, 0.009)
  }
  f.bezel(vinyl, 0.225, 1.445, -1.773, 0.085, 0.18, 0.152, 0.025, 0.079, 3)
  f.box(0xb03727, 0.18, 1.454, -1.651, 0.017, 0.057, 0.025)
  tube(
    f,
    black,
    Array.from({ length: 108 }, (_, i) => {
      const t = i / 107
      return [
        0.225 - 0.085 * t + 0.01 * Math.cos(i * 1.18),
        1.37 - 0.224 * Math.sin(t * Math.PI) + t * 0.03,
        -1.657 - 0.043 * t + 0.01 * Math.sin(i * 1.18),
      ]
    }),
    0.003,
    0.06,
    5
  )
  f.bezel(black, 0.534, 1.341, -1.791, 0.51, 0.158, 0.018, 0.016, 0.085, 2)
  f.bezel(enamel, 0.534, 1.341, -1.78, 0.496, 0.149, 0.02, 0.016, 0.073, 2)
  f.box(alloy, 0.534, 1.388, -1.748, 0.112, 0.015, 0.024)
  labels.decal('badge', 0.534, 1.329, -1.759, 0.365, 0.053)
  for (const a of [-0.801, 0.836]) {
    f.bezel(vinyl, a, 1.376, -1.789, 0.123, 0.112, 0.022, 0.02, 0.042, 2)
    for (let j = -3; j <= 3; j++) f.box(black, a, 1.376 + j * 0.013, -1.759, 0.108, 0.006, 0.021)
  }
  const mirror = rearGlass(vanStyle)!
  f.rod(iron, [mirror.x, 2.214, -1.73], [mirror.x, mirror.y + 0.019, mirror.z - 0.019], 0.009, 10, 0.23)
  f.bezel(black, mirror.x, mirror.y, mirror.z - 0.036, mirror.w + 0.018, mirror.h + 0.018, 0.034, 0.014, 0.063, 3)
  const dress = driverLegs(f, vanStyle)
  const dash = new T.Mesh(f.finalize(), trim)
  dash.name = 'Dashboard'
  group.add(dash, labels.finish())
  let gear = 0
  return (v: number, load: number, reset: boolean, summer: boolean) => {
    dress(dash.geometry, summer)
    if (reset) {
      gear = 0
      for (let i = 0; i < 3; i++) gear = engineReading(vanStyle, v, load, gear).gear
    }
    const engine = engineReading(vanStyle, v, load, gear)
    gear = engine.gear
    speed.rotation.z = dialAngle((Math.abs(v) * 3.6) / dialScale(profile))
    rpm.rotation.z = dialAngle(engine.rpm / tachScale(profile))
  }
}

function windshield(group: T.Group) {
  const carrier = new T.Group()
  carrier.position.set(0, 1.286, -2.348)
  carrier.rotation.x = Math.atan2(0.495, 0.909)
  group.add(carrier)
  const shape = { from: [0.082, 0.049] as const, to: [0.743, 0.074] as const, arc: 1.385 }
  const blades = [-0.773, 0.051].map((x) => ({ ...shape, x, y: 0 }))
  const f = new Coach()
  f.rod(iron, [0, 0, -0.016], [0, 0, 0], 0.015, 9, 0.19)
  f.rod(black, [0, 0, -0.016], [0.393, 0.062, -0.027], 0.008, 7, 0.086, 0.004)
  f.rod(black, [...shape.from, 0], [...shape.to, 0], 0.006, 7)
  for (const s of [-1, 1]) {
    const j = 0.393 + s * 0.16
    f.rod(iron, [0.393, 0.062, -0.027], [j, 0.062 + s * 0.006, -0.007], 0.004, 6, 0.21)
  }
  const blade = f.finalize()
  const pair = blades.map(({ x }) => {
    const wiper = new T.Mesh(blade, trim)
    wiper.name = 'Wiper'
    wiper.position.x = x
    carrier.add(wiper)
    return wiper
  })
  const film = rainFilm(carrier, { left: -0.8, right: 0.8, low: 0.024, high: 0.995, glass: () => 0.019 }, blades)
  return (time: number) => {
    film(time)
    for (const blade of pair) blade.rotation.z = sweep(time) * shape.arc
  }
}

/** Lazily built only on entering the first-person view. In exterior shots
 * the ordinary body batch owns the fascia, mirrors and parked blades. */
export function vanCabin(body: T.Group, helm: T.Mesh, panes: T.Mesh[], gate: { value: number }) {
  const group = new T.Group()
  group.name = 'Cabin'
  group.visible = false
  body.add(group)
  const gauges = dashboard(group),
    wipe = windshield(group)
  const reflect = wingGlass(vanMirrors, body, group, true)
  const wheel = helm.material,
    outside = panes.map((p) => p.material)
  const simple = helm.geometry,
    detailed = dashboardWheel({ ...profile, vintage: true })
  return (
    active: boolean,
    speed: number,
    _steer: number,
    time: number,
    load: number,
    damage: VehicleDamage,
    summer = false
  ) => {
    const change = active !== group.visible
    if (change) {
      group.visible = active
      gate.value = active ? 1 : 0
      helm.geometry = active ? detailed : simple
      helm.material = active ? trim : wheel
      panes.forEach((g, i) => (g.material = active ? glazing : outside[i]))
    }
    if (!active) return
    gauges(speed, load, change, summer)
    wipe(time)
    reflect(damage)
  }
}

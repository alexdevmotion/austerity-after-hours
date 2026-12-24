import * as T from 'three'
import { engineReading } from '../../audio/engines.ts'
import { Coach, black, iron, tau } from './fabrication.ts'
import { makeEnamel, weathering } from './enamel.ts'
import type { VehicleDamage } from './damage.ts'
import { driverLegs } from './driver-legs.ts'
import { dialAngle, dialScale, instruments } from './instruments.ts'
import { rainFilm, sweep } from './rain.ts'
import { rearGlass } from './cockpit.ts'
import { wingGlass } from './mirrors.ts'
import { mirrorFaces } from './bodies/cabin.ts'
import { cardOf } from './bodies/roster.ts'
import { cabShift, plaques } from './bodies/seat.ts'
import { cream, forestGlass, forestryPaint, gold, green, Labels, mounting, roof, size, wind } from './aro-kit.ts'

const shadow = 0x141718,
  dashGreen = 0x375143,
  worn = 0xa29778,
  brown = 0x37332a
const plastic = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x100c09 })
plastic.onBeforeCompile = (shader) => {
  const vars = 'varying vec3 localTrim; varying float gloss;\n'
  shader.uniforms.wear = { value: weathering() }
  shader.vertexShader =
    vars +
    'attribute float finish;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nlocalTrim=position; gloss=finish;'
    )
  shader.fragmentShader =
    vars +
    'uniform sampler2D wear;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
  vec2 panelUV=localTrim.xy*2.15+localTrim.z*vec2(.659,1.74);
  vec3 scuff=texture2D(wear,panelUV).rgb;
  float grain=fract(sin(dot(floor(panelUV*810.),vec2(23.853,4.8485)))*11237.);
  vec3 v=normalize(vViewPosition);
  float edge=pow(1.-clamp(dot(normal,v),0.,1.),3.);
  vec3 ray=inverseTransformDirection(reflect(-v,normal),viewMatrix);
  float light=1.-smoothstep(.0,.44,abs(ray.y-.215));
  outgoingLight*=.79+.16*grain+.24*scuff.g;
  outgoingLight+=vec3(.019,.013,.008)*scuff.b+vec3(.046,.039,.025)*pow(scuff.r,8.);
  outgoingLight+=vec3(.14,.139,.103)*(.23*edge+gloss*(.31+1.91*pow(light,5.)));
  #include <opaque_fragment>`
    )
}
const ink = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
const glazing = makeEnamel(0.068, true, undefined, true).mat
const mirror = rearGlass(15)!

function rim() {
  const f = new Coach()
  f.grid(
    0x322c25,
    84,
    10,
    (u, v) => {
      const a = tau * u,
        r = 0.163 + 0.016 * Math.cos(tau * v)
      return [r * Math.cos(a), r * Math.sin(a), 0.0174 * Math.sin(tau * v)]
    },
    0.062,
    (u, v) => 0.82 + 0.08 * Math.sin(u * 48) + 0.09 * Math.cos(tau * (v - 0.2))
  )
  for (let i = 0; i < 82; i++) {
    const theta = (i * tau) / 82
    f.grid(
      0x8e7958,
      1,
      1,
      (u, v) => {
        const r = 0.152 + v * 0.0013,
          a = theta + u * 0.039
        return [Math.cos(a) * r, Math.sin(a) * r, 0.0148]
      },
      0.035
    )
  }
  for (const s of [-1, 1]) {
    f.grid(
      brown,
      4,
      1,
      (u, v) => [s * (0.035 + u * 0.127), -0.031 * u + (v - 0.5) * (0.057 - 0.024 * u), -0.003 + 0.008 * u],
      0.06
    )
    f.grid(
      0x923718,
      4,
      1,
      (u, v) => [s * (0.047 + u * 0.114), -0.029 * u + (v - 0.5) * 0.021, 0.001 + 0.008 * u],
      0.17
    )
    f.rod(iron, [s * 0.049, -0.003, -0.012], [s * 0.158, -0.031, -0.006], 0.011, 9, 0.16)
    for (let i = 0; i < 3; i++) {
      const j = 0.081 + 0.025 * i
      const x = j * s,
        y = (-0.025 * (j - 0.037)) / 0.12
      f.rod(shadow, [x, y, 0.005], [x, y, 0.011], 0.0066, 8, 0.01)
    }
  }
  f.bezel(0x242622, 0, 0, -0.038, 0.138, 0.081, 0.052, 0.025, 0.053, 3)
  f.bezel(0x747264, 0, 0, 0.013, 0.087, 0.067, 0.006, 0.02, 0.4, 3)
  f.bezel(0x1b201c, 0, 0, 0.019, 0.082, 0.062, 0.007, 0.019, 0.07, 3)
  return f.finalize()
}

function pine(parent: T.Group) {
  // A cut-paper pine hanging from the mirror. Lateral load winds the string,
  // then a damped pendulum absorbs the motion after the wheel straightens.
  const f = new Coach()
  for (const s of [-1, 1]) f.rod(0xccb985, [s * 0.011, 0.004, 0], [0, -0.038, 0], 0.00072, 5)
  f.box(0x865025, 0, -0.106, 0, 0.009, 0.014, 0.002)
  // Separate contrasting layers give the air freshener an ivory die-cut edge.
  const rows = [
    [0.003, -0.032],
    [0.015, -0.055],
    [0.007, -0.055],
    [0.023, -0.08],
    [0.012, -0.08],
    [0.031, -0.104],
  ]
  for (const [color, d, pad] of [
    [cream, 0, 0],
    [0x3c774c, 0.0008, 0.0018],
  ]) {
    f.grid(
      color,
      1,
      rows.length - 1,
      (u, v) => {
        const [r, h] = rows[Math.round(v * (rows.length - 1))]
        return [(2 * u - 1) * (r - pad), h + (v ? pad : -pad), d]
      },
      0.018
    )
  }
  f.rod(gold, [0, -0.037, 0.001], [0, -0.037, 0.002], 0.0023, 9, 0.096)
  f.rod(shadow, [0, -0.037, 0.002], [0, -0.037, 0.0023], 0.0013, 8)
  f.box(cream, 0, -0.115, 0, 0.03, 0.008, 0.001)
  for (const [i, tint] of [0x345983, 0xeab53a, 0xac3925].entries())
    f.box(tint, (i - 1) * 0.009, -0.115, 0.001, 0.009, 0.006, 0.001)
  const tag = new T.Mesh(f.finalize(), plastic)
  tag.name = 'Brad de protocol'
  tag.position.set(mirror.x, mirror.y - 0.034, mirror.z - 0.011)
  parent.add(tag)
  let t = 0,
    omega = 0
  return (now: number, steer: number, speed: number) => {
    const dt = T.MathUtils.clamp(now - t, 0, 1 / 24)
    t = now
    omega +=
      dt * (-41 * tag.rotation.z - 4.1 * omega + steer * Math.min(12, Math.abs(speed)) + 0.46 * Math.cos(t * 9))
    tag.rotation.z += dt * omega
    tag.rotation.y = 0.27 * Math.sin(t * 1.51) + tag.rotation.z * 0.32
  }
}

function dash(parent: T.Group, name?: string) {
  const profile = { style: 15, vintage: true, name }
  const f = new Coach(),
    faces = instruments(profile),
    decals = new Labels()
  const x = -size.seatX,
    y = size.seatY + 0.91,
    z = size.seatZ - 0.575
  const shelves = 0x33302a,
    veneer = 0x633f25
  // A square pressed-steel dashboard with an unpadded brow and a continuous
  // strip of old wood trim. The controls remain in the cab when looking around.
  f.bezel(dashGreen, 0, y - 0.146, -0.843, 1.59, 0.281, 0.187, 0.024, 0.17, 3)
  f.bezel(shelves, 0, y - 0.051, -0.853, 1.618, 0.081, 0.219, 0.031, 0.047, 3)
  f.bezel(shadow, 0, y - 0.101, z - 0.016, 1.574, 0.052, 0.026, 0.008, 0.052, 2)
  f.box(veneer, 0, y - 0.102, z + 0.011, 1.566, 0.044, 0.011, 0.094)
  f.box(worn, 0, y - 0.071, z + 0.006, 1.546, 0.003, 0.012, 0.33)
  for (let i = 0; i < 7; i++)
    f.grid(
      i % 2 ? 0x593a29 : 0x734b31,
      11,
      1,
      (u, v) => [
        1.558 * (u - 0.5),
        y - 0.117 + i * 0.004 + 0.002 * Math.sin(u * 11 + i * 1.3) + v * 0.001,
        z + 0.017,
      ],
      0.086
    )
  f.bezel(brown, x, y - 0.008, z - 0.121, 0.447, 0.174, 0.144, 0.027, 0.048, 3)
  f.bezel(0x8b7b62, x, y - 0.012, z + 0.018, 0.433, 0.159, 0.012, 0.015, 0.19, 2)
  f.bezel(0x151815, x, y - 0.012, z + 0.026, 0.427, 0.151, 0.009, 0.014, 0.028, 2)
  f.bezel(shadow, x, y + 0.067, z - 0.024, 0.465, 0.023, 0.073, 0.011, 0.047, 3)
  f.box(green, x, y + 0.073, z + 0.011, 0.427, 0.007, 0.021, 0.111)
  const dial = (key: 'speed' | 'tach' | 'fuel', a: number, r: number) => {
    f.rod(worn, [a, y, z + 0.035], [a, y, z + 0.043], r + 0.005, 26, 0.42)
    f.rod(black, [a, y, z + 0.042], [a, y, z + 0.047], r + 0.002, 26, 0.036)
    faces.decal(key, a, y, z + 0.048, r * 2, r * 2, true)
    if (key === 'fuel') return
    const needle = new Coach()
    needle.panel(0xff6a21, [
      [-0.012, -0.0027, 0],
      [r * 0.956, -0.0012, 0],
      [r * 0.956, 0.0012, 0],
      [-0.012, 0.0027, 0],
    ])
    needle.rod(black, [0, 0, 0], [0, 0, 0.004], 0.006, 12)
    needle.rod(worn, [0, 0, 0.004], [0, 0, 0.006], 0.003, 9)
    return new T.Mesh(needle.finalize(), ink)
  }
  const speed = dial('speed', x, 0.061)!,
    rpm = dial('tach', x - 0.116, 0.044)!
  dial('fuel', x + 0.116, 0.044)
  speed.name = 'Speedometer'
  rpm.name = 'Tachometer'
  speed.position.set(x, y, z + 0.049)
  rpm.position.set(x - 0.116, y, z + 0.049)
  parent.add(speed, rpm)
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      const j = x + s * 0.197,
        k = y - 0.01 + 0.052 * d
      f.rod(iron, [j, k, z + 0.034], [j, k, z + 0.041], 0.0053, 7, 0.28)
      f.box(black, j, k, z + 0.042, 0.007, 0.001, 0.001)
    }
    for (let j = 0; j < 5; j++) f.box(shadow, s * 0.416, y - 0.009, -0.797 + j * 0.014, 0.417, 0.007, 0.006)
    f.rod(black, [x, y - 0.084, z + 0.124], [x + s * 0.199, y - 0.066, z + 0.122], 0.007, 8)
    f.rod(iron, [x + s * 0.144, y - 0.072, z + 0.122], [x + s * 0.197, y - 0.064, z + 0.12], 0.013, 10, 0.065)
  }
  f.rod(0x292a26, [x, y - 0.147, z], [x, y - 0.011, z + 0.19], 0.04, 13, 0.022)
  f.bezel(brown, 0, y - 0.118, z - 0.02, 0.241, 0.272, 0.059, 0.014, 0.023, 2)
  f.bezel(iron, 0, y - 0.031, z + 0.036, 0.218, 0.048, 0.009, 0.007, 0.21, 2)
  faces.decal('badge', 0, y - 0.032, z + 0.046, 0.208, 0.035)
  f.bezel(black, 0, y - 0.099, z + 0.036, 0.219, 0.073, 0.016, 0.009, 0.021, 2)
  faces.decal('radio', 0, y - 0.095, z + 0.054, 0.152, 0.04)
  for (const s of [-1, 1]) {
    const bx = s * 0.092
    f.rod(worn, [bx, y - 0.095, z + 0.051], [bx, y - 0.095, z + 0.058], 0.018, 14, 0.41)
    f.rod(black, [bx, y - 0.095, z + 0.057], [bx, y - 0.095, z + 0.078], 0.016, 16, 0.061)
    f.box(cream, bx, y - 0.085, z + 0.079, 0.002, 0.009, 0.001, 0.079)
  }
  for (let j = 0; j < 6; j++) f.box(0x514b38, 0.022 * (j - 2.5), y - 0.125, z + 0.059, 0.018, 0.009, 0.016, 0.072)
  faces.decal('heater', 0, y - 0.161, z + 0.041, 0.201, 0.037)
  for (let j = 0; j < 2; j++)
    f.box(iron, 0.035 * (2 * j - 1), y - 0.149 - j * 0.017, z + 0.052, 0.021, 0.012, 0.026, 0.131)
  f.box(black, -0.144, y - 0.074, z + 0.029, 0.048, 0.057, 0.061, 0.041)
  faces.decal('hazard', -0.144, y - 0.074, z + 0.06, 0.031, 0.031)
  for (const a of [-0.708, 0.196, 0.697]) {
    f.bezel(shelves, a, y - 0.091, z - 0.014, 0.119, 0.114, 0.048, 0.014, 0.041, 2)
    f.bezel(shadow, a, y - 0.091, z + 0.031, 0.109, 0.093, 0.004, 0.013, 0.018, 2)
    for (let j = -3; j <= 3; j++) f.box(0x494941, a, y - 0.091 + j * 0.013, z + 0.04, 0.103, 0.005, 0.021, 0.073)
    f.box(worn, a - 0.017, y - 0.091, z + 0.052, 0.009, 0.026, 0.011, 0.17)
  }
  f.bezel(shadow, 0.438, y - 0.167, z - 0.008, 0.334, 0.15, 0.01, 0.013, 0.037, 2)
  f.bezel(dashGreen, 0.438, y - 0.167, z + 0.002, 0.321, 0.143, 0.012, 0.012, 0.11, 2)
  f.box(shadow, 0.439, y - 0.126, z + 0.014, 0.102, 0.017, 0.024)
  f.box(worn, 0.439, y - 0.122, z + 0.028, 0.095, 0.006, 0.011, 0.27)
  decals.wrap(
    'permit',
    (u, v) => [
      0.426 + (u - 0.5) * 0.263 - 0.009 * v,
      y - 0.205 + (v - 0.5) * 0.131 + (u - 0.5) * 0.019,
      z + 0.037 + 0.008 * (1 - v),
    ],
    2,
    1
  )
  for (const j of [-1, 1]) f.box(0xb39c69, 0.416 + j * 0.096, y - 0.136 + j * 0.007, z + 0.04, 0.037, 0.021, 0.002)
  const paper = new T.Mesh(decals.geometry(), forestryPaint())
  paper.name = 'Foaie de parcurs'
  // Interior mirror and windscreen fittings, in the same frame as the rear pass.
  f.rod(
    iron,
    [mirror.x, roof - 0.047, wind.end + 0.051],
    [mirror.x, mirror.y + 0.031, mirror.z - 0.027],
    0.009,
    9,
    0.26
  )
  f.bezel(
    0x242322,
    mirror.x,
    mirror.y,
    mirror.z - 0.035,
    mirror.w + 0.018,
    mirror.h + 0.018,
    0.033,
    0.011,
    0.037,
    3
  )
  f.bezel(worn, mirror.x, mirror.y, mirror.z - 0.007, mirror.w + 0.005, mirror.h + 0.005, 0.006, 0.004, 0.19, 1)
  f.box(shadow, 0, roof - 0.017, wind.end + 0.096, 1.395, 0.048, 0.165)
  for (const s of [-1, 1]) {
    const a = s * 0.424
    f.bezel(0x413b30, a, roof - 0.056, wind.end + 0.028, 0.414, 0.048, 0.159, 0.016, 0.03, 2)
    f.rod(0x242722, [s * 0.793, wind.low, wind.start + 0.027], [s * 0.713, roof, wind.end + 0.02], 0.033, 9, 0.046)
    f.rod(0x605944, [s * 0.793, wind.low, wind.start + 0.037], [s * 0.71, roof, wind.end + 0.039], 0.017, 9, 0.083)
  }
  faces.decal(
    'mot',
    -0.702,
    wind.low + 0.117,
    forestGlass(wind.low + 0.117) + 0.017,
    0.068,
    0.068,
    true,
    Math.atan2(wind.end - wind.start, roof - wind.low)
  )
  const dress = driverLegs(f, 15)
  const dashboard = new T.Mesh(f.finalize(), plastic)
  dashboard.name = 'Dashboard'
  parent.add(dashboard, faces.finish(), paper)
  const max = dialScale(profile)
  let gear = 0
  return (v: number, load: number, reset: boolean, summer: boolean) => {
    dress(dashboard.geometry, summer)
    if (reset) {
      gear = 0
      for (let i = 0; i < 3; i++) gear = engineReading(15, v, load, gear).gear
    }
    const engine = engineReading(15, v, load, gear)
    gear = engine.gear
    speed.rotation.z = dialAngle((Math.abs(v) * 3.6) / max)
    rpm.rotation.z = dialAngle(engine.rpm / 7000)
  }
}
function windscreen(group: T.Group) {
  const carrier = new T.Group()
  carrier.position.set(0, wind.low + 0.019, wind.start - 0.015)
  carrier.rotation.x = Math.atan2(wind.end - wind.start, wind.high - wind.low)
  group.add(carrier)
  const shape = { from: [0.058, 0.044] as const, to: [0.612, 0.062] as const, arc: 1.393 }
  const blades = [-0.637, 0.028].map((x) => ({ ...shape, x, y: 0 }))
  const f = new Coach()
  f.rod(iron, [0, 0, -0.013], [0, 0, 0.002], 0.014, 9, 0.14)
  f.rod(0x282925, [0, 0, -0.016], [0.332, 0.053, -0.023], 0.007, 7, 0.096, 0.004)
  f.rod(black, [...shape.from, 0], [...shape.to, 0], 0.006, 6, 0.047)
  for (const s of [-1, 1]) {
    const x = 0.332 + s * 0.116
    f.rod(iron, [0.332, 0.053, -0.023], [x, 0.053 + s * 0.004, -0.011], 0.004, 6, 0.18)
    for (const d of [-1, 1])
      f.rod(
        black,
        [x, 0.053 + s * 0.004, -0.012],
        [x + d * 0.078, 0.053 + s * 0.004 + d * 0.002, -0.004],
        0.003,
        5,
        0.05
      )
  }
  const rubber = f.finalize()
  const arms = blades.map((b) => {
    const arm = new T.Mesh(rubber, plastic)
    arm.name = 'Wiper'
    arm.position.x = b.x
    carrier.add(arm)
    return arm
  })
  const wet = rainFilm(
    carrier,
    { left: -0.704, right: 0.704, low: 0.031, high: 0.604, glass: () => 0.019 },
    blades
  )
  return (t: number) => {
    wet(t)
    for (const w of arms) w.rotation.z = sweep(t) * shape.arc
  }
}

export function driverSeat(body: T.Group, helm: T.Mesh, panes: T.Mesh[], gate: { value: number }, style = 15) {
  const [dx, dy, dz] = cabShift(style),
    card = cardOf(style)
  const faces = card?.mirrors && mirrorFaces(card)
  for (const { at } of faces ?? []) at.splice(0, 3, at[0] - dx, at[1] - dy, at[2] - dz)
  const group = new T.Group()
  group.name = 'Cabin'
  group.visible = false
  group.position.set(dx, dy, dz)
  body.add(group)
  const gauges = dash(group, plaques[style]),
    sway = pine(group),
    wipe = windscreen(group)
  const reflect = wingGlass(mounting, body, group, true, faces)
  const road = helm.geometry,
    skin = helm.material,
    outer = panes.map((g) => g.material)
  const wheel = rim()
  const label = new Labels()
  label.flat('crest', [0, 0.001, 0.027], 0.039, 0.044)
  const crest = new T.Mesh(label.geometry(), forestryPaint())
  crest.name = 'ARO crest'
  helm.add(crest)
  return (
    active: boolean,
    speed: number,
    steer: number,
    time: number,
    load: number,
    damage: VehicleDamage,
    summer = false
  ) => {
    const change = active !== group.visible
    if (change) {
      group.visible = active
      crest.visible = active && cardOf(style)?.master !== 'uaz469'
      gate.value = active ? 1 : 0
      helm.geometry = active ? wheel : road
      helm.material = active ? plastic : skin
      for (let i = 0; i < panes.length; i++) panes[i].material = active ? glazing : outer[i]
    }
    if (!active) return
    gauges(speed, load, change, summer)
    sway(time, steer, speed)
    wipe(time)
    reflect(damage)
  }
}

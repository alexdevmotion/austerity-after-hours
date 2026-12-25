import { passengerPattern } from './blades.ts'
import * as T from 'three'
import { vehicles, vehicleFor, vanStyle, Dacia1100, Dacia1310, DaciaRally, Aro10, Tourist } from '../../fleet.ts'
import { classicWheel, classicCluster, classicDash } from './classic-dashboard.ts'
import { engineReading } from '../../audio/engines.ts'
import { Lastun, Trabant, Logan, Volga, W124, Turbo, type Profile } from './profiles.ts'
import { periodWheel, periodCluster, periodTrim } from './period-dashboard.ts'
import { sportsWheel, sportsCluster, sportsTrim } from './sport-dashboard.ts'
import { savingsCharm } from './prize.ts'
import { seaCharm } from './holiday.ts'
import { rallyWheel, rallyDashboard } from './rally-dashboard.ts'
import { edge, sample } from './bodyPanels.ts'
import { makeEnamel, weathering } from './enamel.ts'
import { Coach, black, chrome, iron, tau, tube } from './fabrication.ts'
import { dialAngle, dialScale, tachScale, instruments, type Dash } from './instruments.ts'
import { rainFilm, sweep } from './rain.ts'
import { wingGlass } from './mirrors.ts'
import { driverLegs } from './driver-legs.ts'
import type { VehicleDamage } from './damage.ts'
import { fitCabin, lineCabin, mirrorFaces } from './bodies/cabin.ts'
import type { Card } from './bodies/card.ts'

/** In chassis coordinates, looking down -Z. Positive pitch faces down. */
export function cabinEye(style: number) {
  const size = vehicleFor({ style })
  return { x: -size.seatX + 0.018, y: size.seatY + 1.185, z: size.seatZ + 0.052, pitch: 0.181, fov: 67 }
}

/** Face of the interior mirror in the same frame as the dashboard. */
export function rearGlass(style: number) {
  if (style === vanStyle) return { x: -0.175, y: 2.072, z: -1.802, w: 0.255, h: 0.077 }
  const size = vehicles[style]
  if (!size || size.heavy) return
  return { x: -0.092, y: size.seatY + 1.279, z: size.seatZ - 0.377, w: 0.216, h: 0.062 }
}

const ink = 0x101214,
  ash = 0x323336,
  linen = 0xb3a185,
  alloy = 0x9a9280
const plastic = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
export { plastic as dashboardTrim }
plastic.onBeforeCompile = (shader) => {
  const vars = 'varying float polish; varying vec3 localPanel;\n'
  shader.vertexShader =
    vars +
    'attribute float finish;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n polish=finish; localPanel=position;'
    )
  shader.uniforms.patina = { value: weathering() }
  shader.fragmentShader =
    vars +
    'uniform sampler2D patina;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 eye = normalize(vViewPosition);
    vec3 ray = inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float rim = pow(1.-clamp(dot(normal,eye),0.,1.),3.);
    vec3 grain = fract(floor(localPanel*826.)*vec3(.11369,.13787,.10987));
    grain += dot(grain,grain.yxz+19.19);
    float pebble=fract((grain.x+grain.y)*grain.z)-.5;
    float light = 1.-smoothstep(.0,.62,abs(ray.y-.36+pebble*.05));
    vec3 softbox=mix(vec3(.11,.085,.057),vec3(.685,.725,.75),smoothstep(-.1,.58,ray.y));
    softbox+=light*light*vec3(.65,.39,.2);
    vec2 leather=localPanel.xy*1.7+localPanel.z*vec2(.69,1.34);
    vec3 wear=texture2D(patina,leather).rgb;
    float scuff=smoothstep(.35,.8,wear.b);
    outgoingLight=outgoingLight*.74+diffuseColor.rgb*(.17+pebble*.16+wear.g*.2);
    outgoingLight+=vec3(.013,.009,.005)*(scuff*.78+smoothstep(.655,.91,wear.r));
    outgoingLight+=softbox*(rim*.085+polish*(.076+.28*light*light*light));
    #include <opaque_fragment>`
    )
}

function mirror(f: Coach, p: Profile) {
  const { x, y, z, w, h } = rearGlass(p.style)!
  f.rod(ash, [x, p.eave + 0.013, p.header + 0.06], [x, y + 0.04, z - 0.023], 0.008, 10, 0.09)
  f.ball(black, x, y + 0.04, z - 0.021, 0.011, 0.01, 0.01, 8, 0.067)
  f.bezel(black, x, y, z - 0.039, w + 0.018, h + 0.019, 0.037, 0.012, 0.042)
  f.bezel(iron, x, y, z - 0.005, w + 0.004, h + 0.004, 0.0035, 0.003, 0.15)
  f.bezel(black, x, y - h * 0.5 - 0.011, z - 0.018, 0.04, 0.011, 0.021, 0.005, 0.075)
}

function ribbon(f: Coach) {
  // A thread and the three bands of a frayed ribbon on the release tab.
  f.rod(linen, [0, 0, 0], [0.004, -0.052, -0.008], 0.00095, 5)
  f.ball(0x743c1f, 0.004, -0.052, -0.008, 0.0047, 0.006, 0.0047, 8, 0.078)
  for (const [i, tint] of [0x345786, 0xdfab39, 0xaa3530].entries()) {
    f.grid(
      tint,
      1,
      7,
      (u, v) => [
        (i + u - 1.5) * 0.0063 + 0.005 + v * 0.008,
        -0.054 - (0.046 + 0.006 * Math.cos(i)) * v,
        -0.008 + 0.005 * Math.sin(v * 7) + i * 0.001,
      ],
      0.02
    )
  }
}

function pendant(group: T.Group, body: T.Group, style: number) {
  const f = new Coach()
  if (style === 0) ribbon(f)
  else if (style === Dacia1310) seaCharm(f)
  else savingsCharm(f)
  const m = new T.Mesh(f.finalize(), plastic),
    { x, y, z, h } = rearGlass(style)!
  m.name = style === 0 ? 'Ribbon' : style === Dacia1310 ? 'Lifebuoy' : 'CEC'
  if (style !== 0) m.rotation.y = -0.46
  m.position.set(x, y - h * 0.5 - 0.014, z - 0.01)
  group.add(m)
  let velocity = 0,
    last = 0
  return (time: number) => {
    const dt = Math.max(0, Math.min(1 / 24, time - last))
    last = time
    const target = -body.rotation.z * 3.1 + 0.024 * Math.sin(time * 4)
    velocity += dt * ((target - m.rotation.z) * 39 - velocity * 4)
    m.rotation.z += dt * velocity
    m.rotation.x = body.rotation.x * 3.5 + 0.019 * Math.cos(time * 3.5)
  }
}

function trimCabin(f: Coach, p: Profile, print: ReturnType<typeof instruments>) {
  const { eave, header, frontGlass, back } = p
  const side = p.vintage ? 0.592 : p.roofHalf - 0.012
  const low = p.vintage ? 0.75 : p.half(frontGlass, p.belt(frontGlass)) - 0.005
  const base = p.belt(frontGlass) + 0.008
  const ceiling = p.vintage ? 0x756451 : p.modern ? 0x595858 : 0x57534c
  const liner = p.vintage ? 0x38302a : p.modern ? 0x45484b : 0x353434
  f.grid(
    ceiling,
    14,
    6,
    (u, v) => {
      const x = u * 2 - 1,
        a = 1 - x ** 4
      return [
        side * x,
        eave - 0.03 + 0.023 * a + 0.015 * Math.sin(v * Math.PI),
        header - 0.018 * a + v * (back - header),
      ]
    },
    0.012,
    (u, v) => 0.55 + 0.45 * Math.sin(u * Math.PI) ** 0.35 * Math.sin(v * Math.PI) ** 0.15
  )
  for (const s of [-1, 1]) {
    const bottom = s * (low - 0.024),
      top = s * (side - 0.023)
    if (p.fit) {
      const jamb = (offset: number) =>
        sample(8, (v) => {
          const [x, y, z] = edge(p, s, frontGlass, header, v)
          return [x - s * offset, y - 0.017, z + 0.028]
        })
      tube(f, liner, jamb(0.022), 0.033, 0.041, 10)
      tube(f, ink, jamb(0.05), 0.008, 0.025)
    } else {
      f.rod(
        liner,
        [bottom, base - 0.035, frontGlass + 0.004],
        [top, eave - 0.003, header + 0.027],
        0.026,
        10,
        0.041,
        0.024
      )
      f.rod(
        ink,
        [bottom - s * 0.016, base - 0.034, frontGlass + 0.014],
        [top - s * 0.016, eave - 0.01, header + 0.033],
        0.009,
        8,
        0.025
      )
    }
    f.rod(black, [top, eave - 0.026, header + 0.023], [top, eave - 0.026, back], 0.016, 8, 0.037)
    for (const v of [0.196, 0.844]) {
      const x = bottom * (1 - v) + v * top - s * 0.014
      f.ball(
        ash,
        x,
        base + (eave - base) * v,
        frontGlass + (header - frontGlass) * v + 0.067,
        0.006,
        0.007,
        0.006,
        8,
        0.073
      )
    }
    const a = s * (side - 0.216)
    f.bezel(ceiling, a, eave - 0.026, header + 0.036, 0.343, 0.023, 0.153, 0.011, 0.021)
    for (const c of [-1, 1])
      f.rod(
        black,
        [a + c * 0.149, eave - 0.028, header + 0.029],
        [a + c * 0.149, eave - 0.032, header + 0.071],
        0.0075,
        7,
        0.068
      )
    f.rod(
      iron,
      [a - 0.15, eave - 0.027, header + 0.069],
      [a + 0.15, eave - 0.027, header + 0.069],
      0.0042,
      7,
      0.14
    )
  }
  const t = 0.25
  print.decal(
    'mot',
    -(low * (1 - t) + side * t) + 0.087,
    base + (eave - base) * t,
    frontGlass + (header - frontGlass) * t - 0.009,
    0.048,
    0.048,
    true,
    Math.atan2(header - frontGlass, eave - base)
  )
}

// Tune the chamfer to the projected size of each fitting. The narrow
// ventilation slots and radio keys never need a circular cross section.
class Trim extends Coach {
  override bezel(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth: number,
    r: number,
    finish = 0.07
  ) {
    if (r < 0.0031) this.box(c, x, y, z + depth * 0.5, w, h, depth, finish)
    else super.bezel(c, x, y, z, w, h, depth, r, finish, r < 0.013 ? 1 : r < 0.028 ? 2 : 3)
  }
}

export function dashboardWheel(p: Dash) {
  const f = new Trim(),
    custom = !p.style
  if (p.style >= Dacia1100 && p.style !== vanStyle) {
    if (p.style === DaciaRally) rallyWheel(f)
    else classicWheel(f, p.style)
    return f.finalize()
  }
  const pad = p.club ? 0x41444a : p.modern ? 0x323538 : 0x2a2825
  const rim = (color: number, a: number, b: number, r: number, n: number) => {
    f.grid(
      color,
      n,
      9,
      (u, v) => {
        const theta = a + u * (b - a),
          m = 0.163 + r * Math.cos(v * tau)
        return [m * Math.cos(theta), m * Math.sin(theta), r * Math.sin(v * tau)]
      },
      0.078,
      (u, v) => 0.94 + 0.06 * Math.sin((u + v) * 18)
    )
  }
  const thick =
    p.style === Trabant || p.style === Volga ? 0.0118 : p.style === Lastun ? 0.0132 : p.vintage ? 0.0158 : 0.0178
  rim(p.style === Trabant || p.style === Volga ? 0x191917 : p.vintage ? 0x27221d : 0x28282a, 0, tau, thick, 72)
  if (p.style >= Lastun && p.style !== vanStyle) {
    if (p.fit) sportsWheel(f, p.style, !p.name || p.name.startsWith('DACIA'))
    else periodWheel(f, p.style)
    return f.finalize()
  }
  if (custom) {
    rim(0x674264, 1.421, 1.719, 0.0167, 11)
    rim(0xe0ac45, 1.518, 1.623, 0.017, 6)
  }
  // Seam of the hand-sewn rim cover on the driver's edge.
  for (let i = 0; i < 78; i++) {
    const a = (tau * i) / 78,
      r = 0.163 - thick * 0.72
    f.grid(
      p.vintage ? 0x79614b : 0x525354,
      1,
      1,
      (u, v) => {
        const theta = a + u * 0.045,
          offset = r + 0.0015 * (v - 0.5)
        return [offset * Math.cos(theta), offset * Math.sin(theta), thick * 0.754]
      },
      0.013
    )
  }
  const spokes = p.club ? [-1.88] : p.small ? [0, Math.PI] : [-0.09, Math.PI + 0.09, -Math.PI / 2]
  for (const a of spokes) {
    const spoke = new Trim(),
      r = p.club ? 0.031 : p.vintage ? 0.011 : 0.022
    spoke.bezel(p.vintage ? 0x413b32 : pad, 0.094, 0, -0.024, 0.137, 2 * r, 0.029, 0.009, 0.057)
    if (p.vintage) {
      spoke.bezel(alloy, 0.091, 0, 0.005, 0.099, 0.009, 0.002, 0.004, 0.62)
      for (let i = 0; i < 4; i++)
        spoke.rod(black, [0.058 + i * 0.019, 0, 0.006], [0.058 + i * 0.019, 0, 0.0078], 0.0032, 6, 0.02)
    } else {
      spoke.bezel(black, 0.086, 0, 0.002, 0.048, 0.015, 0.006, 0.005, 0.03)
      for (let i = 0; i < 3; i++) spoke.box(iron, 0.075 + i * 0.011, 0, 0.008, 0.003, 0.008, 0.002, 0.07)
    }
    const c = Math.cos(a),
      s = Math.sin(a)
    f.include(spoke, (x, y, z) => [x * c - y * s, y * c + x * s, z])
  }
  if (p.vintage) {
    f.rod(ink, [0, 0, -0.037], [0, 0, 0.018], 0.039, 28, 0.12, 0.034)
    f.rod(alloy, [0, 0, 0.018], [0, 0, 0.021], 0.032, 28, 0.46)
    f.rod(0x272423, [0, 0, 0.021], [0, 0, 0.024], 0.029, 28, 0.085)
  } else {
    f.bezel(pad, 0, -0.004, -0.043, p.club ? 0.099 : 0.142, p.small ? 0.051 : 0.064, 0.068, 0.025, 0.048)
    f.bezel(black, 0, 0, 0.024, 0.044, 0.03, 0.004, 0.01, 0.03)
  }
  const face = p.vintage ? 0.025 : 0.029
  if (p.small || p.taxi) {
    for (const s of [-1, 1])
      tube(
        f,
        chrome,
        [
          [0, -0.008, face],
          [s * 0.011, -0.005, face],
          [s * 0.016, 0.004, face],
          [s * 0.005, 0.008, face],
          [0, -0.005, face],
        ],
        0.0015,
        0.65
      )
  } else if (p.club) {
    const y = -0.002
    f.grid(
      alloy,
      24,
      1,
      (u, v) => [(0.012 + v * 0.0018) * Math.cos(tau * u), (0.012 + v * 0.0018) * Math.sin(tau * u), face],
      0.46
    )
    if (!p.name)
      tube(
        f,
        alloy,
        [
          [-0.012, y, face],
          [0, y + 0.006, face],
          [0.012, y, face],
        ],
        0.0017,
        0.46
      )
  } else {
    tube(
      f,
      alloy,
      [
        [-0.012, 0.011, face],
        [0.012, 0.011, face],
        [0.011, -0.004, face],
        [0, -0.013, face],
        [-0.011, -0.004, face],
        [-0.012, 0.011, face],
      ],
      0.0015,
      0.54
    )
    f.panel(0x243650, [
      [-0.011, 0.01, face],
      [0.011, 0.01, face],
      [0.01, -0.003, face],
      [0, -0.012, face],
      [-0.01, -0.003, face],
    ])
    tube(
      f,
      linen,
      [
        [-0.006, 0.003, face + 0.001],
        [0, -0.001, face + 0.001],
        [0.006, 0.003, face + 0.001],
      ],
      0.0013,
      0.33
    )
  }
  return f.finalize()
}

const pointerCoat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
function needle(x: number, y: number, z: number, r: number, part: string) {
  const f = new Coach()
  f.panel(0xf5642f, [
    [-r * 0.21, -0.0025, 0],
    [r * 0.89, -0.00076, 0],
    [r * 0.89, 0.00076, 0],
    [-r * 0.21, 0.0025, 0],
  ])
  f.rod(0x181413, [0, 0, -0.001], [0, 0, 0.001], 0.0064, 10)
  f.rod(0xafa081, [0, 0, 0.001], [0, 0, 0.002], 0.0034, 9)
  const hand = new T.Mesh(f.finalize(), pointerCoat)
  hand.position.set(x, y, z)
  hand.name = part
  return hand
}

function fascia(p: Profile, group: T.Group, card?: Card) {
  const f = new Trim(),
    print = instruments(p)
  // Follow the folded roof corners with the headliner, leaving the dials
  // and rear-view mirror in their calibrated positions.
  // These three share the folded roof press, so their lining must follow it too.
  const folded = p.fit || p.classic || p.style === Trabant || p.style === Logan || p.style === Volga
  const liner = folded && !card ? new Trim() : f
  if (card) lineCabin(f, card, p.vintage ? 0x756451 : p.modern ? 0x595858 : 0x57534c)
  else trimCabin(liner, p, print)
  if (liner !== f) f.include(p.press(liner.finalize()))
  const { seatX, seatY, seatZ } = p.size
  const x = -seatX,
    y = 0.932 + seatY,
    z = seatZ - 0.542
  const period = p.style >= Lastun,
    trabi = p.style === Trabant,
    volga = p.style === Volga,
    mini = p.style === Lastun,
    logan = p.style === Logan
  const rally = p.style === DaciaRally,
    tx = p.style === Dacia1310
  const vinyl =
    tx || rally
      ? 0x272d32
      : volga
        ? 0x36302a
        : trabi
          ? 0x55625e
          : mini
            ? 0x514f4c
            : p.vintage
              ? 0x39332c
              : p.club
                ? 0x414047
                : p.pickup
                  ? 0x4c4940
                  : p.modern
                    ? 0x363b40
                    : 0x3c3933
  const trim = volga
    ? 0xb5a991
    : trabi
      ? 0x798683
      : logan
        ? 0xa5aaa7
        : p.vintage
          ? alloy
          : p.club
            ? 0xa66940
            : iron
  const reach = p.wide - 0.076
  const fire = p.frontGlass - 0.028
  const depth = z - fire
  const hood = p.modern ? 0.056 : p.club ? 0.029 : 0.019
  const shelf = y - 0.066
  const top = shelf + 0.022
  f.bezel(vinyl, 0, shelf - 0.091, fire, reach * 2, 0.24, depth, 0.036, 0.034)
  f.bezel(0x282626, 0, shelf - 0.148, z - 0.006, reach * 2 - 0.034, 0.102, 0.017, 0.024, 0.03)
  f.bezel(vinyl, 0, shelf, fire + 0.016, reach * 2 + 0.01, 0.058, depth - 0.018, 0.02, 0.054)
  f.bezel(trim, 0, shelf - 0.031, z + 0.003, reach * 2, 0.006, 0.009, 0.002, p.vintage ? 0.49 : 0.08)
  if (p.classic || tx || rally) classicCluster(f, p.style, x, y, z)
  else if (p.fit) sportsCluster(f, p.style, x, y, z)
  else if (period) periodCluster(f, p.style, x, y, z, vinyl)
  else {
    f.bezel(vinyl, x, y - 0.011, z - 0.127, 0.404, 0.18, 0.124, hood, 0.036)
    f.bezel(trim, x, y - 0.006, z - 0.007, 0.376, 0.158, 0.008, hood * 0.77, p.vintage ? 0.48 : 0.12)
    f.bezel(ink, x, y - 0.006, z, 0.369, 0.15, 0.003, hood * 0.74, 0.021)
    f.bezel(vinyl, x, y + 0.069, z - 0.068, 0.364, 0.022, 0.097, 0.011, 0.051)
    f.bezel(black, x, y + 0.061, z + 0.009, 0.345, 0.009, 0.018, 0.004, 0.018)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      f.bezel(ink, s * 0.329, top + 0.006, fire + 0.059 + i * 0.013, 0.338, 0.004, 0.007, 0.002, 0.029)
    f.rod(black, [x + s * 0.008, y - 0.112, z + 0.154], [x + s * 0.169, y - 0.089, z + 0.088], 0.005, 8, 0.082)
    f.rod(
      ash,
      [x + s * 0.142, y - 0.093, z + 0.096],
      [x + s * 0.193, y - 0.088, z + 0.083],
      0.011,
      9,
      0.096,
      0.014
    )
  }
  f.rod(ink, [x, y - 0.127, z - 0.007], [x, y - 0.036, z + 0.168], 0.041, 16, 0.077, 0.032)
  function vent(a: number, b: number, w: number, h: number) {
    f.bezel(ash, a, b, z + 0.019, w + 0.014, h + 0.017, 0.018, 0.011, 0.082)
    f.bezel(ink, a, b, z + 0.036, w, h, 0.002, 0.004, 0.014)
    for (let j = 0; j < 5; j++)
      f.box(0x444442, a, b + ((j - 2) * (h - 0.011)) / 4, z + 0.042, w - 0.007, 0.0036, 0.012, 0.069)
    f.bezel(0x656159, a - 0.011, b, z + 0.044, 0.026, 0.008, 0.01, 0.003, 0.076)
  }
  function knob(a: number, b: number, r: number) {
    f.rod(trim, [a, b, z + 0.029], [a, b, z + 0.044], r + 0.003, 20, 0.26)
    f.rod(black, [a, b, z + 0.044], [a, b, z + 0.061], r, 20, 0.077)
    for (let i = 0; i < 16; i++) {
      const dx = r * Math.sin((i * tau) / 16),
        dy = r * Math.cos((i * tau) / 16)
      f.rod(iron, [a + dx, b + dy, z + 0.046], [a + dx, b + dy, z + 0.06], 0.0012, 4, 0.063)
    }
    f.rod(linen, [a, b + r * 0.38, z + 0.062], [a, b + r * 0.87, z + 0.062], 0.0013, 4, 0.03)
  }
  const span = p.small || mini ? 0.091 : 0.105
  if (p.classic || tx) classicDash(f, print, p.style, reach, shelf, z)
  else if (p.fit) sportsTrim(f, print, p.style, reach, shelf, z)
  else if (period && !rally) periodTrim(f, print, p.style, reach, shelf, z)
  if (p.fit || !period || mini || trabi)
    for (const s of [-1, 1]) vent(s * (reach - 0.086), shelf - 0.036, 0.112, 0.057)
  if (p.club) {
    for (const s of [-1, 1]) {
      const a = x + s * 0.163
      f.bezel(ash, a, y, z + 0.004, 0.058, 0.159, 0.059, 0.013, 0.067)
      for (let j = 0; j < 4; j++) {
        f.bezel(
          j === 0 && s > 0 ? 0xb33727 : ink,
          a,
          y + 0.051 - j * 0.034,
          z + 0.062,
          0.042,
          0.029,
          0.017,
          0.004,
          0.046
        )
        f.box(linen, a, y + 0.052 - j * 0.034, z + 0.08, 0.011, 0.003, 0.003)
      }
    }
  }
  f.bezel(
    logan ? 0x818584 : volga ? 0x6f3a24 : vinyl,
    0,
    shelf - 0.079,
    z - 0.007,
    span * 2 + 0.062,
    0.242,
    0.043,
    0.019,
    0.066
  )
  if (!p.vintage && !period) {
    for (const s of [-1, 1]) vent(s * (span / 2 + 0.009), shelf + 0.003, span - 0.014, 0.045)
  }
  const chronograph = rally ? rallyDashboard(f, print, group, plastic, shelf, z) : undefined
  if (!rally) {
    const badge = p.vintage || volga ? shelf + 0.005 : shelf - (logan ? 0.061 : 0.046)
    const badgeX = p.vintage || period ? 0 : 0.023
    f.bezel(trim, badgeX, badge, z + 0.034, 0.17, 0.03, 0.006, 0.005, 0.4)
    print.decal('badge', badgeX, badge, z + 0.041, 0.165, 0.027)
    const tune = badge - 0.054
    f.bezel(ink, 0, tune, z + 0.035, 0.223, 0.068, 0.009, 0.006, 0.063)
    print.decal('radio', 0, tune, z + 0.045, 0.137, 0.037)
    for (const s of [-1, 1]) knob(s * 0.09, tune, 0.0125)
    for (let i = 0; i < 6; i++)
      f.bezel(ash, (i - 2.5) * 0.022, tune - 0.026, z + 0.044, 0.019, 0.008, 0.01, 0.002, 0.12)
    print.decal('heater', 0, tune - 0.061, z + 0.037, 0.171, 0.031)
    for (let i = 0; i < 2; i++)
      f.box(black, i ? 0.037 : -0.024, tune - 0.055 - i * 0.013, z + 0.043, 0.016, 0.009, 0.015)
  }
  const hazardX = mini ? -0.106 : p.small ? -0.114 : -0.146
  f.bezel(black, hazardX, shelf - 0.02, z + 0.017, 0.036, 0.039, 0.037, 0.005, 0.063)
  print.decal('hazard', hazardX, shelf - 0.02, z + 0.055, 0.028, 0.029)
  f.bezel(ink, 0.329, shelf - 0.105, z, 0.34, 0.146, 0.014, 0.017, 0.018)
  f.bezel(vinyl, 0.329, shelf - 0.105, z + 0.013, 0.334, 0.14, 0.006, 0.016, 0.047)
  f.bezel(ink, 0.329, shelf - 0.064, z + 0.018, 0.068, 0.022, 0.007, 0.007, 0.042)
  f.bezel(trim, 0.329, shelf - 0.063, z + 0.024, 0.06, 0.008, 0.005, 0.004, 0.32)
  if (!p.style) {
    f.bezel(linen, 0.221, shelf - 0.071, z + 0.019, 0.122, 0.043, 0.003, 0.002, 0.02)
    print.decal('pass', 0.221, shelf - 0.071, z + 0.023, 0.12, 0.041)
    for (const a of [0.177, 0.26]) f.box(0x998365, a, shelf - 0.052, z + 0.024, 0.02, 0.014, 0.001)
  }
  if (p.taxi) {
    f.bezel(ash, 0.02, top + 0.016, z - 0.112, 0.115, 0.021, 0.083, 0.01, 0.066)
    f.bezel(black, 0.02, top + 0.064, z - 0.102, 0.199, 0.09, 0.081, 0.013, 0.065)
    print.decal('meter', 0.01, top + 0.067, z - 0.02, 0.145, 0.05)
    for (let i = 0; i < 3; i++)
      f.bezel(i === 0 ? 0x883623 : iron, 0.1, top + 0.086 - 0.02 * i, z - 0.021, 0.019, 0.012, 0.007, 0.004, 0.053)
  }
  const middle =
    p.vintage ||
    p.small ||
    p.pickup ||
    volga ||
    p.style === W124 ||
    p.style === Dacia1100 ||
    p.style === Aro10 ||
    p.style === Tourist
  const centralTach = p.style === Turbo
  function dial(key: 'speed' | 'tach' | 'fuel', a: number, b: number, r: number) {
    const depth = z + 0.012
    if (mini) f.bezel(0x474744, a, b, z + 0.004, r * 2 + 0.008, r * 2 + 0.008, 0.01, 0.004, 0.094)
    else if (p.club) f.bezel(0xa1663d, a, b, z + 0.004, r * 2 + 0.009, r * 2 + 0.009, 0.01, 0.004, 0.11)
    else {
      f.rod(black, [a, b, z + 0.002], [a, b, depth], r + 0.006, 30, 0.023)
      f.rod(trim, [a, b, depth], [a, b, depth + 0.003], r + 0.003, 30, p.vintage ? 0.49 : 0.17)
      f.rod(ink, [a, b, depth + 0.003], [a, b, depth + 0.004], r + 0.0009, 30, 0.038)
    }
    print.decal(key, a, b, depth + 0.005, r * 2, r * 2, !p.club && !mini)
    if (key === 'fuel') return
    const hand = needle(a, b, depth + 0.006, r, key === 'speed' ? 'Speedometer' : 'Tachometer')
    group.add(hand)
    return hand
  }
  const speed = dial(
    'speed',
    x + (centralTach ? 0.116 : middle || trabi ? 0 : 0.061),
    y,
    centralTach ? 0.043 : trabi ? 0.065 : mini ? 0.05 : 0.055
  )!
  const rev = dial(
    'tach',
    x - (centralTach ? 0 : trabi ? -0.128 : middle ? 0.109 : 0.061),
    y - (trabi ? 0.018 : 0),
    centralTach ? 0.059 : trabi ? 0.038 : middle ? 0.042 : mini ? 0.05 : 0.052
  )!
  if (centralTach) dial('fuel', x - 0.116, y, 0.043)
  else if (middle) dial('fuel', x + 0.109, y, 0.042)
  else if (!p.club && !trabi && !mini) {
    for (const s of [-1, 1]) {
      const a = x + s * 0.142
      f.bezel(ash, a, y, z + 0.006, 0.036, 0.091, 0.008, 0.008, 0.038)
      for (let i = 0; i < 7; i++)
        f.box(
          i < 4 ? (s < 0 ? 0xb1995b : 0x7b9267) : 0x272a29,
          a,
          y - 0.032 + i * 0.0106,
          z + 0.015,
          0.021,
          0.006,
          0.002,
          0.045
        )
    }
  }
  mirror(f, p)
  const dress = driverLegs(f, p.style)
  const dash = new T.Mesh(f.finalize(), plastic)
  dash.name = 'Dashboard'
  group.add(dash, print.finish())
  const maxKmh = dialScale(p)
  const maxRpm = tachScale(p)
  let gear = 0
  return (velocity: number, load: number, activating: boolean, summer: boolean, stageSeconds: number) => {
    chronograph?.(stageSeconds)
    dress(dash.geometry, summer)
    if (activating) {
      gear = 0
      for (let i = 0; i < 4; i++) gear = engineReading(p.style, velocity, load, gear).gear
    }
    const reading = engineReading(p.style, velocity, load, gear)
    gear = reading.gear
    speed.rotation.z = dialAngle((Math.abs(velocity) * 3.6) / maxKmh)
    rev.rotation.z = dialAngle(reading.rpm / maxRpm)
  }
}

function wipers(p: Profile, group: T.Group) {
  const frame = new T.Group()
  const { base, height, rake, left, right, reach, arc } = passengerPattern(p, p.club || p.style === Lastun)
  frame.position.set(0, base + 0.021, p.frontGlass - (p.vintage ? 0.058 : 0.036))
  frame.rotation.x = Math.atan2(rake, height)
  group.add(frame)
  const blades = (left === right ? [left] : [left, right]).map((x) => ({
    x,
    y: 0,
    from: [0.047, 0.042] as const,
    to: [reach, 0.061] as const,
    arc,
  }))
  const wipe = blades.map((b) => {
    const f = new Coach()
    const mid = (b.from[0] + b.to[0]) / 2
    f.rod(iron, [0, 0, -0.024], [0, 0, 0.002], 0.014, 9, 0.14)
    f.rod(0x212322, [0, 0, -0.02], [mid, 0.052, -0.026], 0.0066, 7, 0.097, 0.004)
    f.rod(black, [...b.from, -0.004], [...b.to, -0.004], 0.0052, 6, 0.014)
    for (const s of [-1, 1]) {
      f.rod(iron, [mid, 0.052, -0.026], [mid + s * 0.135, 0.052 + s * 0.005, -0.014], 0.0042, 6, 0.114)
      for (const d of [-1, 1]) {
        const end = s * 0.135 + d * 0.069
        f.rod(
          ash,
          [mid + s * 0.135, 0.052 + s * 0.005, -0.014],
          [mid + end, 0.052 + end * 0.038, -0.007],
          0.0034,
          5,
          0.05
        )
      }
    }
    f.bezel(black, mid, 0.052, -0.029, 0.041, 0.013, 0.024, 0.004, 0.047)
    const arm = new T.Mesh(f.finalize(), plastic)
    arm.name = 'Wiper'
    arm.position.set(b.x, b.y, 0)
    frame.add(arm)
    return arm
  })
  const wet = rainFilm(
    frame,
    {
      left: -p.roofHalf + 0.026,
      right: p.roofHalf - 0.026,
      low: 0.028,
      high: Math.hypot(height, rake) - 0.058,
      glass: () => 0.008,
    },
    blades
  )
  return (time: number) => {
    const stroke = sweep(time)
    for (let i = 0; i < wipe.length; i++) wipe[i].rotation.z = stroke * blades[i].arc
    wet(time)
  }
}

let clear: T.MeshLambertMaterial | undefined
export function makeCabin(
  p: Profile,
  body: T.Group,
  helm: T.Mesh,
  glazing: T.Mesh[],
  driver: { value: number },
  prize = false,
  card?: Card
) {
  if (card) p = fitCabin(p, card)
  const outside = glazing.map((g) => g.material)
  const glass = (clear ??= makeEnamel(0.068, false, undefined, true).mat)
  const group = new T.Group()
  group.name = 'Cabin'
  group.visible = false
  body.add(group)
  const simple = helm.geometry,
    paint = helm.material,
    detailed = dashboardWheel(p)
  const sway = p.style === 0 || p.style === Dacia1310 || prize ? pendant(group, body, p.style) : null
  const gauges = fascia(p, group, card),
    wipe = wipers(p, group),
    reflect = wingGlass(p, body, group, false, card && mirrorFaces(card))
  function cockpit(
    active: boolean,
    speed: number,
    _steer: number,
    time: number,
    load: number,
    damage: VehicleDamage,
    summer = false,
    stageSeconds = 0
  ) {
    const switching = group.visible !== active
    if (switching) {
      group.visible = active
      driver.value = active ? 1 : 0
      helm.geometry = active ? detailed : simple
      helm.material = active ? plastic : paint
      glazing.forEach((g, i) => (g.material = active ? glass : outside[i]))
    }
    if (!active) return
    gauges(speed, load, switching, summer, stageSeconds)
    wipe(time)
    reflect(damage)
    sway?.(time)
  }
  /** Leave the car as it was, for a cabin that fits another body. */
  function strip() {
    if (group.visible) {
      driver.value = 0
      helm.geometry = simple
      helm.material = paint
      glazing.forEach((g, i) => (g.material = outside[i] ?? g.material))
    }
    body.remove(group)
    group.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose()
    })
  }
  return Object.assign(cockpit, { strip })
}

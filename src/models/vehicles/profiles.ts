import type { BufferGeometry } from 'three'
import { vehicles } from '../../fleet.ts'
import { clamp, mix, smooth } from './fabrication.ts'
import type { P } from '../forms.ts'

export const Break = 1,
  Club = 2,
  Nova = 3,
  Cielo = 4,
  Liberta = 5,
  Papuc = 6,
  Tico = 7

// The pillars, curvature, stamped waist line and wheel cuts share one datum.
// Front/rear light locations also drive the bloom and the contact patches.
const bodies = [
  // Colour, front axle, tyre radius, roof limits, roof edge height, bottom of rear glass,
  // front / cowl / rear-quarter / end heights, front and rear bulb centres.
  {
    color: 0xe9af37,
    axle: -1.273,
    radius: 0.31,
    header: -0.438,
    back: 0.655,
    eave: 1.381,
    glass: 1.275,
    lip: 0.755,
    cowl: 0.841,
    quarter: 0.878,
    tail: 0.79,
    low: [0.552, 0.605],
    stop: [0.536, 0.616],
  },
  {
    color: 0x326474,
    axle: -1.306,
    radius: 0.308,
    header: -0.471,
    back: 1.629,
    eave: 1.433,
    glass: 1.982,
    lip: 0.747,
    cowl: 0.838,
    quarter: 0.869,
    tail: 0.817,
    low: [0.565, 0.602],
    stop: [0.679, 0.599],
  },
  {
    color: 0xe66b2b,
    axle: -1.168,
    radius: 0.289,
    header: -0.398,
    back: 0.904,
    eave: 1.344,
    glass: 1.629,
    lip: 0.641,
    cowl: 0.836,
    quarter: 0.89,
    tail: 0.803,
    low: [0.481, 0.531],
    stop: [0.593, 0.579],
  },
  {
    color: 0x8c9ca2,
    axle: -1.246,
    radius: 0.295,
    header: -0.331,
    back: 0.686,
    eave: 1.355,
    glass: 1.618,
    lip: 0.662,
    cowl: 0.836,
    quarter: 0.909,
    tail: 0.855,
    low: [0.505, 0.555],
    stop: [0.579, 0.644],
  },
  {
    color: 0xeeb51a,
    axle: -1.304,
    radius: 0.302,
    header: -0.34,
    back: 0.733,
    eave: 1.329,
    glass: 1.396,
    lip: 0.679,
    cowl: 0.85,
    quarter: 0.922,
    tail: 0.866,
    low: [0.51, 0.566],
    stop: [0.583, 0.686],
  },
  {
    color: 0x842b45,
    axle: -1.255,
    radius: 0.304,
    header: -0.429,
    back: 0.701,
    eave: 1.378,
    glass: 1.687,
    lip: 0.739,
    cowl: 0.837,
    quarter: 0.878,
    tail: 0.816,
    low: [0.523, 0.614],
    stop: [0.562, 0.615],
  },
  {
    color: 0xd9cdac,
    axle: -1.55,
    radius: 0.323,
    header: -0.731,
    back: 0.025,
    eave: 1.448,
    glass: 0.112,
    lip: 0.784,
    cowl: 0.903,
    quarter: 0.992,
    tail: 0.992,
    low: [0.499, 0.683],
    stop: [0.692, 0.626],
  },
  {
    color: 0x147275,
    axle: -1.145,
    radius: 0.262,
    header: -0.412,
    back: 1.122,
    eave: 1.372,
    glass: 1.422,
    lip: 0.639,
    cowl: 0.827,
    quarter: 0.858,
    tail: 0.791,
    low: [0.492, 0.524],
    stop: [0.567, 0.588],
  },
]

export function profile(style: number) {
  const size = vehicles[style],
    t = bodies[style] ?? bodies[0]
  const { color, radius, axle, header, back, eave } = t
  const vintage = style === 0 || style === 8
  const pickup = style === Papuc,
    small = style === Tico,
    club = style === Club,
    taxi = style === Cielo
  const modern = style === Nova || taxi || pickup
  const end = vintage ? 2.063 : size.d * 0.5 - 0.122
  const wide = vintage ? 0.821 : size.w * 0.5 - 0.034
  const hub = {
    x: vintage ? 0.733 : wide - 0.086,
    y: radius,
    front: axle,
    rear: vintage ? 1.245 : axle + size.wheelbase,
  }
  const arch = radius + (pickup ? 0.061 : 0.049)
  const sill = pickup ? 0.333 : small ? 0.226 : club ? 0.256 : 0.263
  const doorStart = vintage ? -0.856 : size.seatZ - (small ? 0.676 : 0.756)
  const doorEnd = vintage ? 0.092 : doorStart + size.doorWidth
  const hingeX = wide - 0.014
  const rearEnd = hub.rear - arch - 0.032
  const frontGlass = doorStart - 0.017
  const roofHalf = wide - (modern ? 0.212 : club ? 0.16 : small ? 0.105 : 0.185)
  const round = taxi
    ? 0.174
    : style === Nova
      ? 0.124
      : pickup
        ? 0.11
        : small
          ? 0.074
          : style === Break
            ? 0.042
            : 0.069
  const belt = (z: number) => {
    if (z < frontGlass) {
      const blend = clamp((frontGlass - z) / (end + frontGlass))
      return mix(t.cowl, t.lip, blend ** (modern ? 1.73 : club ? 1.45 : 2.24))
    }
    if (pickup) return mix(t.cowl, t.tail, smooth((z + 0.36) / 0.39))
    if (z < t.glass) return mix(t.cowl, t.quarter, (z - frontGlass) / (t.glass - frontGlass))
    return mix(t.quarter, t.tail, smooth((z - t.glass) / (end - t.glass)))
  }
  const half = (z: number, y: number) => {
    const v = clamp((y - sill) / (belt(z) - sill))
    const lower = (modern ? 0.102 : 0.056) * (1 - smooth(v / 0.44))
    const waist = (modern ? 0.067 : club ? 0.031 : 0.044) * smooth((v - 0.67) / 0.33)
    const crease = (club ? -0.008 : 0.011) * Math.exp(-((v - 0.66) ** 2) / 0.0019)
    const feather = (modern ? 0.082 : 0.048) * smooth((Math.abs(z) - end + 0.26) / 0.26)
    return wide - lower - waist - feather + crease
  }
  const side = (s: number, z: number, y: number, out = 0): P => [s * (half(z, y) + out), y, z]
  // The press turns the bonnet, lights, badges and bumper together at the
  // corners. The stamped parts keep their joins when viewed in silhouette.
  const contour = (x: number, y: number, z: number) => {
    const over = Math.abs(z) - end + 0.47
    if (over <= 0 || vintage) return z
    const cap = smooth(over / 0.47)
    const arc = Math.min(1, Math.abs(x) / wide)
    const curve = round * (pickup && z > 0 ? 0.39 : 1)
    const bevel = (0.038 + 0.026 * arc) * smooth((y - (z < 0 ? t.lip : t.tail) + 0.09) / 0.126)
    return z - Math.sign(z) * cap * (curve * (0.47 * arc ** 2 + 0.53 * arc ** 5) + bevel * (modern ? 0.74 : 0.238))
  }
  const press = (g: BufferGeometry) => {
    if (vintage) return g
    const { position, finish } = g.attributes
    for (let i = 0; i < position.count; i++) {
      if (finish && finish.getX(i) < -1.5) continue
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      if (Math.abs(z) < end - 0.47 && y < eave - 0.19) continue
      const ends = smooth((header + 0.19 - z) / 0.2) + smooth((z - back + 0.2) / 0.22)
      const corner = Math.min(1, Math.abs(x) / roofHalf)
      const crown =
        (modern ? 0.041 : 0.022) * ends * smooth((y - eave + 0.19) / 0.19) * (0.56 + 0.44 * corner * corner)
      position.setXYZ(i, x, y - crown, contour(x, y, z))
    }
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  const lamp = (s: number, rear: boolean): P => {
    const [x, y] = rear ? t.stop : t.low
    return [s * x, y, contour(x, y, (rear ? 1 : -1) * (vintage ? (rear ? 2.17 : 2.167) : end + 0.084))]
  }
  return {
    style,
    size,
    end,
    wide,
    hub,
    arch,
    sill,
    doorStart,
    doorEnd,
    hingeX,
    rearEnd,
    frontGlass,
    roofHalf,
    press,
    belt,
    half,
    side,
    lamp,
    color,
    radius,
    header,
    back,
    eave,
    glass: t.glass,
    vintage,
    pickup,
    small,
    club,
    taxi,
    modern,
  }
}
export type Profile = ReturnType<typeof profile>

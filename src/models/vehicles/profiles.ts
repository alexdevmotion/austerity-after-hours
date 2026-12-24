import type { BufferGeometry } from 'three'
import {
  Aro10,
  bodyOf,
  Dacia1100,
  Dacia1310,
  DaciaRally,
  Estafette,
  Maluch,
  Moskvich,
  Tourist,
  vehicles,
} from '../../fleet.ts'
import { classics, classicBody } from './classics.ts'
import type { P } from '../forms.ts'
import { boundingSphere, vertexNormals } from '../../render/mesh-math.ts'

// Shared by shell construction and weapon sight lines. Keep this table
// usable by the simulation without loading the renderer.
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x))

export const Break = 1,
  Club = 2,
  Nova = 3,
  Cielo = 4,
  Liberta = 5,
  Papuc = 6,
  Tico = 7,
  Lastun = 11,
  Trabant = 12,
  Logan = 13,
  Volga = 14,
  Sport = 16,
  Vfts = 17,
  R5 = 18,
  W124 = 19,
  M3 = 20,
  Turbo = 21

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
  // Civilian 1300 shares its press with the hero. The lorries have separate profiles.
  undefined,
  undefined,
  undefined,
  {
    color: 0xca5f33,
    axle: -0.988,
    radius: 0.244,
    header: -0.262,
    back: 0.784,
    eave: 1.324,
    glass: 1.329,
    lip: 0.629,
    cowl: 0.804,
    quarter: 0.859,
    tail: 0.843,
    low: [0.456, 0.535],
    stop: [0.512, 0.606],
  },
  {
    color: 0x9ac1b6,
    axle: -1.072,
    radius: 0.277,
    header: -0.451,
    back: 0.824,
    eave: 1.385,
    glass: 1.178,
    lip: 0.725,
    cowl: 0.827,
    quarter: 0.835,
    tail: 0.811,
    low: [0.552, 0.714],
    stop: [0.594, 0.645],
  },
  {
    color: 0xd9dfd9,
    axle: -1.357,
    radius: 0.312,
    header: -0.316,
    back: 0.725,
    eave: 1.471,
    glass: 1.428,
    lip: 0.748,
    cowl: 0.894,
    quarter: 0.995,
    tail: 0.977,
    low: [0.535, 0.645],
    stop: [0.648, 0.706],
  },
  {
    color: 0x171b1f,
    axle: -1.462,
    radius: 0.33,
    header: -0.418,
    back: 0.814,
    eave: 1.452,
    glass: 1.467,
    lip: 0.777,
    cowl: 0.882,
    quarter: 0.897,
    tail: 0.874,
    low: [0.674, 0.643],
    stop: [0.682, 0.658],
  },
  undefined, // The ARO has a dedicated ladder frame and shell.
  {
    color: 0xde2327,
    axle: -1.279,
    radius: 0.294,
    header: -0.342,
    back: 0.54,
    eave: 1.291,
    glass: 1.137,
    lip: 0.721,
    cowl: 0.806,
    quarter: 0.842,
    tail: 0.754,
    low: [0.601, 0.592],
    stop: [0.54, 0.593],
    fit: { roof: 0.587, sill: 0.215, rounding: 0.061, flare: 0.033 },
  },
  {
    color: 0xffc936,
    axle: -1.228,
    radius: 0.304,
    header: -0.454,
    back: 0.785,
    eave: 1.353,
    glass: 1.257,
    lip: 0.767,
    cowl: 0.838,
    quarter: 0.876,
    tail: 0.857,
    low: [0.568, 0.64],
    stop: [0.552, 0.634],
    fit: { roof: 0.633, sill: 0.223, rounding: 0.034, flare: 0.085 },
  },
  {
    color: 0x1759bc,
    axle: -1.272,
    radius: 0.296,
    header: -0.346,
    back: 1.042,
    eave: 1.304,
    glass: 1.574,
    lip: 0.638,
    cowl: 0.801,
    quarter: 0.85,
    tail: 0.829,
    low: [0.533, 0.533],
    stop: [0.64, 0.663],
    fit: { roof: 0.615, sill: 0.185, rounding: 0.08, flare: 0.128 },
  },
  {
    color: 0x2a3445,
    axle: -1.491,
    radius: 0.326,
    header: -0.297,
    back: 0.757,
    eave: 1.352,
    glass: 1.514,
    lip: 0.767,
    cowl: 0.865,
    quarter: 0.918,
    tail: 0.869,
    low: [0.518, 0.636],
    stop: [0.618, 0.663],
    fit: { roof: 0.648, sill: 0.19, rounding: 0.092, flare: 0.029 },
  },
  {
    color: 0xf0f0e2,
    axle: -1.317,
    radius: 0.309,
    header: -0.294,
    back: 0.684,
    eave: 1.282,
    glass: 1.46,
    lip: 0.705,
    cowl: 0.816,
    quarter: 0.887,
    tail: 0.868,
    low: [0.619, 0.58],
    stop: [0.581, 0.654],
    fit: { roof: 0.614, sill: 0.175, rounding: 0.055, flare: 0.056 },
  },
  {
    color: 0xffb512,
    axle: -1.269,
    radius: 0.312,
    header: -0.38,
    back: 0.469,
    eave: 1.235,
    glass: 1.411,
    lip: 0.493,
    cowl: 0.754,
    quarter: 0.766,
    tail: 0.645,
    low: [0.579, 0.648],
    stop: [0.585, 0.554],
    fit: { roof: 0.574, sill: 0.186, rounding: 0.137, flare: 0.118 },
  },
  ...classics,
]

// The TX keeps the four-door 1300 press and its glass, but the lamps
// move outwards to the new mask and its larger two-tier tail clusters.
const tx = { ...bodies[0]!, color: 0x8dbfdd, low: [0.624, 0.607], stop: [0.548, 0.551] }
const racetrack = { ...tx, color: 0xf1eddd }

export function profile(registration: number) {
  const style = bodyOf(registration)
  const size = vehicles[style],
    t = style === Dacia1310 ? tx : style === DaciaRally ? racetrack : (bodies[style] ?? bodies[0]!)
  const { color, radius, axle, header, back, eave } = t
  const fit = 'fit' in t ? t.fit : undefined
  const classic = classicBody(style)
  const vintage = style === 0 || style === 8 || style === Dacia1310 || style === DaciaRally
  const pickup = style === Papuc || style === Estafette,
    small = style === Tico || style === Maluch,
    club = style === Club,
    taxi = style === Cielo
  const modern = style === Nova || taxi || pickup || style === Logan || (style >= W124 && style <= Turbo)
  const twoDoor =
    club ||
    style === Trabant ||
    style === Lastun ||
    style === Sport ||
    style === R5 ||
    style === M3 ||
    style === Turbo ||
    style === Aro10 ||
    style === Maluch ||
    style === Estafette
  const end = vintage ? 2.063 : size.d * 0.5 - 0.122
  const wide = vintage ? 0.821 : size.w * 0.5 - 0.034
  const hub = {
    x: vintage ? 0.733 : wide - (style === Turbo || style === R5 || style === Aro10 ? 0.104 : 0.086),
    y: radius,
    front: axle,
    rear: vintage && style !== Dacia1310 && style !== DaciaRally ? 1.245 : axle + size.wheelbase,
  }
  const arch = radius + (fit ? 0.037 : pickup ? 0.061 : 0.049)
  const sill =
    classic?.sill ??
    fit?.sill ??
    (pickup ? 0.333 : small || style === Lastun ? 0.226 : club ? 0.256 : style === Logan ? 0.301 : 0.263)
  const doorStart = vintage ? -0.856 : size.seatZ - (small || style === Lastun ? 0.676 : 0.756)
  const doorEnd = vintage ? 0.092 : doorStart + size.doorWidth
  const hingeX = wide - 0.014 - (fit?.flare ?? 0)
  const rearEnd = hub.rear - arch - 0.032
  const frontGlass = style === Estafette ? -1.868 : doorStart - 0.017
  const roofHalf =
    classic?.roof ??
    fit?.roof ??
    wide - (modern ? 0.212 : club ? 0.16 : small || style === Lastun ? 0.105 : style === Trabant ? 0.111 : 0.185)
  const round =
    classic?.rounding ??
    fit?.rounding ??
    (style === Lastun
      ? 0.037
      : style === Trabant
        ? 0.059
        : style === Volga
          ? 0.078
          : style === Logan
            ? 0.137
            : taxi
              ? 0.174
              : style === Nova
                ? 0.124
                : pickup
                  ? 0.11
                  : small
                    ? 0.074
                    : style === Break
                      ? 0.042
                      : 0.069)
  const belt = (z: number) => {
    if (z < frontGlass) {
      const blend = clamp((frontGlass - z) / (end + frontGlass))
      if (style === Turbo) {
        // The narrow luggage lid drops between the headlight buckets.
        // Hold the wings above the tyres right up to the leading edge.
        return t.cowl - 0.039 * blend - 0.117 * smooth((blend - 0.627) / 0.373)
      }
      return mix(
        t.cowl,
        t.lip,
        blend **
          (style === Lastun
            ? 1.13
            : style === Volga
              ? 2.72
              : style === Trabant
                ? 1.34
                : modern
                  ? 1.73
                  : club
                    ? 1.45
                    : 2.24)
      )
    }
    if (pickup) return mix(t.cowl, t.tail, smooth((z + 0.36) / 0.39))
    if (z < t.glass) return mix(t.cowl, t.quarter, (z - frontGlass) / (t.glass - frontGlass))
    return mix(t.quarter, t.tail, smooth((z - t.glass) / (end - t.glass)))
  }
  const half = (z: number, y: number) => {
    const v = clamp((y - sill) / (belt(z) - sill))
    if (classic) {
      const shoulder = classic.shoulder * smooth((v - 0.75) / 0.25)
      const rocker = (style === Aro10 ? 0.013 : style === Moskvich ? 0.063 : 0.035) * (1 - smooth(v / 0.34))
      const corner = smooth((Math.abs(z) - end + 0.237) / 0.237)
      const ridge = 0.009 * Math.exp(-(((y - classic.hip) / 0.019) ** 2))
      return wide - shoulder - rocker + ridge - (style === Aro10 ? 0.008 : 0.034) * corner
    }
    if (fit) {
      const gap = Math.min(Math.abs(z - hub.front), Math.abs(z - hub.rear))
      const corner = smooth((Math.abs(z) - end + 0.292) / 0.292)
      const haunch =
        style === Turbo
          ? (z > 0 ? 1 : 0.78) * (1 - smooth((gap - 0.144) / 0.534))
          : 1 - smooth((gap - 0.321) / (style === M3 ? 0.159 : 0.241))
      const shoulder = smooth((v - (style === Turbo ? 0.51 : 0.78)) / (style === Turbo ? 0.49 : 0.22))
      const sidewall = 1 - smooth(v / (style === Turbo ? 0.48 : 0.207))
      const square = style === Vfts || style === M3
      const flare = fit.flare * haunch * (1 - (style === Turbo ? 0.35 : 0.87) * shoulder)
      const crease = square ? 0.01 * Math.exp(-((v - 0.734) ** 2) / 0.001) : 0
      return (
        wide -
        fit.flare +
        flare -
        (square ? 0.017 : 0.044) * shoulder -
        (style === Turbo ? 0.066 : 0.022) * sidewall -
        (style === Turbo ? 0.073 : 0.041) * corner +
        crease
      )
    }
    if (style === Lastun) {
      const rocker = 0.033 * (1 - smooth(v / 0.38))
      const shoulder = 0.035 * smooth((v - 0.8) / 0.2)
      const rib = 0.012 * Math.exp(-((v - 0.416) ** 2) / 0.0011)
      return wide - rocker - shoulder + rib - 0.025 * smooth((Math.abs(z) - end + 0.17) / 0.17)
    }
    if (style === Trabant || style === Volga) {
      const corner = smooth((Math.abs(z) - end + 0.31) / 0.31)
      const taper = style === Trabant ? 0.047 : 0.079
      const roll = 0.061 * (1 - smooth(v / 0.56)) + taper * smooth((v - 0.77) / 0.23)
      const ridge = 0.013 * Math.exp(-((v - 0.755) ** 2) / 0.00093)
      return wide - roll + ridge - 0.046 * corner
    }
    const lower = (modern ? 0.102 : 0.056) * (1 - smooth(v / 0.44))
    const waist = (style === Logan ? 0.047 : modern ? 0.067 : club ? 0.031 : 0.044) * smooth((v - 0.67) / 0.33)
    const crease = (club ? -0.008 : 0.011) * Math.exp(-((v - 0.66) ** 2) / 0.0019)
    const feather = (modern ? 0.082 : 0.048) * smooth((Math.abs(z) - end + 0.26) / 0.26)
    return wide - lower - waist - feather + crease
  }
  const side = (s: number, z: number, y: number, out = 0): P => [s * (half(z, y) + out), y, z]
  // The closing panel and luggage lid must meet even where the bonnet dips
  // below the wings. x is the fraction of body width, v the distance from glass.
  const frontDeck = (x: number, v: number) => {
    const z = mix(frontGlass, -end, v)
    const edge = belt(z)
    const a = Math.abs(x)
    const center = t.cowl + 0.024 - 0.261 * v ** 1.43
    const ridge = 0.024 + v * 0.117
    const bucket = Math.exp(-((a - 0.839) ** 2) / 0.032) * smooth((1 - a) / 0.151)
    return mix(center, edge, smooth((a - 0.51) / 0.277)) + bucket * ridge * smooth(v / 0.593)
  }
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
      if (Math.abs(z) < end - 0.47 && y < eave - (style > Lastun ? 0.39 : 0.19)) continue
      const ends = smooth((header + 0.19 - z) / 0.2) + smooth((z - back + 0.2) / 0.22)
      const corner = Math.min(1, Math.abs(x) / roofHalf)
      const crown =
        (style === Trabant ? 0.007 : style === Logan ? 0.016 : modern ? 0.041 : 0.022) *
        ends *
        smooth((y - eave + 0.19) / 0.19) *
        (0.56 + 0.44 * corner * corner)
      // Round the upper shell as one pressing, including the glazing and
      // gutters, so that the door frame still meets the roof when shut.
      if ((style === Trabant || style === Logan || style === Volga || !!fit || classic) && y > eave - 0.39) {
        const edge = Math.min(1, Math.abs((2 * z - header - back) / (back - header)))
        const amount =
          classic?.crown ??
          (style === Turbo
            ? 0.113
            : style === Vfts
              ? 0.018
              : style === Trabant
                ? 0.089
                : style === Logan
                  ? 0.063
                  : 0.043)
        const pinch = (edge ** 2 * 0.65 + edge ** 6 * 0.35) * smooth((y - eave + 0.39) / 0.415)
        const drop = amount * pinch * (0.26 + 0.74 * corner ** 2)
        const taper =
          style === Dacia1100 || style === Moskvich ? 0.044 : style === Aro10 || style === Tourist ? 0.012 : 0.029
        const narrow = (style === Turbo ? 0.069 : style === Trabant ? 0.041 : taper) * corner ** 3 * pinch
        // The tall van and the 4×4 carry the end curvature up through their
        // glazing. Keep the same press on both sides of the shoulder line.
        position.setXYZ(i, x - Math.sign(x) * narrow, y - crown - drop, classic ? contour(x, y, z) : z)
      } else position.setXYZ(i, x, y - crown, contour(x, y, z))
    }
    vertexNormals(g)
    boundingSphere(g)
    return g
  }
  const lamp = (s: number, rear: boolean): P => {
    const [x, y] = rear ? t.stop : t.low
    if (style === Dacia1310 || style === DaciaRally) return [s * x, y, rear ? 2.122 : -2.146]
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
    frontDeck,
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
    classic,
    fit,
    twoDoor,
  }
}
export type Profile = ReturnType<typeof profile>

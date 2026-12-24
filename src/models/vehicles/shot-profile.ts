import { bodyOf, Estafette, vehicles } from '../../fleet.ts'
import { profile } from './profiles.ts'

/** Piecewise linear upper surface in chassis coordinates, -Z forward.
 * The body below each surface stays solid. Sloped side windows narrow it
 * towards the gutters. Antennas, roof luggage and lights aren't cover. */
function shell(
  shoulder: number,
  waist: number,
  gutter: number,
  eave: number,
  stations: [number, number][],
  crown = 0
) {
  const taper = (shoulder - gutter) / (eave - waist)
  const sections = stations.slice(1).map(([z, y], i) => {
    const [start, base] = stations[i]
    const slope = (y - base) / (z - start)
    // The bowed glass recedes near either pillar. Two bevels meet the
    // centre strip, leaving the full width of the lower panels intact.
    const camber = Math.max(y, base) >= eave ? crown : 0
    return {
      from: i ? start : -Infinity,
      to: i === stations.length - 2 ? Infinity : z,
      slope,
      intercept: base - slope * start,
      normal: Math.hypot(1, slope),
      camber,
      bevel: (camber * gutter) / 3,
      bevelNormal: Math.hypot(1, slope, camber),
    }
  })
  return { sections, taper, side: shoulder + taper * waist, sideNormal: Math.hypot(1, taper) }
}

const cache = new Map<number, ReturnType<typeof shell>>()

export function shotProfile(registration: number) {
  const style = bodyOf(registration)
  const size = vehicles[style]
  if (!size || size.heavy || style === Estafette) return
  let hull = cache.get(style)
  if (hull) return hull
  if (style === 15) {
    // The ARO 244 has a separate, upright shell with a raised bonnet.
    hull = shell(0.82, 1.119, 0.733, 1.758, [
      [-1.988, 1.107],
      [size.seatZ - 0.767, 1.172],
      [-0.535, 1.79],
      [1.779, 1.79],
      [1.855, 1.119],
    ])
  } else {
    const p = profile(style)
    const cowl = p.belt(p.frontGlass)
    const rear = p.belt(p.glass)
    const mid = (p.frontGlass - p.end) / 2
    // Use the glass bow and pressed crown, not the height of a rack.
    hull = shell(
      p.half(0, p.belt(0)),
      (cowl + rear) / 2,
      p.vintage ? 0.613 : p.roofHalf,
      p.eave,
      [
        [-p.end, p.belt(-p.end) + 0.023],
        [mid, p.belt(mid) + 0.032],
        [p.frontGlass - (p.vintage ? 0.065 : 0.03), cowl + 0.03],
        [p.header - 0.031, p.eave + 0.047],
        [(p.header + p.back) / 2, p.eave + 0.069],
        [p.back + 0.031, p.eave + 0.047],
        [p.glass + 0.035, rear + 0.03],
        [p.end, p.belt(p.end) + 0.023],
      ],
      p.vintage ? 0.114 : 0.085
    )
  }
  cache.set(style, hull)
  return hull
}

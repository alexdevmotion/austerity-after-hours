import { arch, nearestPass, terraces, tunnel } from './terrain.ts'
const names = Object.keys(terraces) as (keyof typeof terraces)[]
// The terminal on the lip of the upper terrace is closer in plan to the
// winding road below. Its physical address follows the level it stands on.
export function terraceAt(x: number, z: number) {
  for (const name of names) {
    const t = terraces[name],
      dx = x - t.x,
      dz = z - t.z,
      s = Math.sin(t.yaw),
      c = Math.cos(t.yaw)
    const depth = -dx * s - dz * c
    if (depth >= -12 && depth <= t.d + 10 && Math.abs(dx * c - dz * s) <= t.w / 2 + 10) return name
  }
}
export function passDistrict(x: number, z: number) {
  const plateau = terraceAt(x, z)
  if (plateau === 'gate') return 'Poarta A.C.R.'
  if (plateau === 'dam') return 'Barajul Vidraru'
  if (plateau === 'summit') return 'Bâlea Lac'
  if (plateau === 'falls') return 'Bâlea Cascadă'
  if (plateau === 'village') return 'Cârțișoara'
  const { s } = nearestPass(x, z)
  if (s < 475) return 'Poarta A.C.R.'
  if (s < terraces.dam.s - 100) return 'Cheile Argeșului'
  if (s < arch.end + 60) return 'Barajul Vidraru'
  if (s < 3020) return 'Lacul Vidraru'
  if (s < tunnel.start) return 'Valea Caprei'
  if (s < tunnel.end) return 'Tunelul Capra'
  if (s < 5300) return 'Bâlea Lac'
  if (s < 8500) return 'Serpentinele Bâlii'
  if (s < terraces.falls.s + 400) return 'Bâlea Cascadă'
  if (s < terraces.village.s + 370) return 'Cârțișoara'
  return 'Țara Făgărașului'
}

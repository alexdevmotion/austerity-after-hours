import { borgoLine, bridge, crest, lakeDepth, nearestRoad, strait, yardDistance, yards } from './terrain.ts'

export function borgoDistrict(x: number, z: number) {
  if (yardDistance(x, z, yards.castle) < 20 || yardDistance(x, z, yards.gate) < 12) return 'Castelul Dracula'
  if (yardDistance(x, z, yards.inn) < 26) return 'Hanul Coroana de Aur'
  if (lakeDepth(x, z) > -34) return 'Lacul Colibița'
  const p = nearestRoad(x, z)
  if (p.drive) return 'Piatra Fântânele'
  if (p.s < strait.end - 400) return 'Podul Bârgăului'
  if (p.s < 500) return 'Tiha Bârgăului'
  if (p.s < bridge.s - 60) return 'Prundul Bârgăului'
  if (p.s < crest.s - 90) return 'Piatra Fântânele'
  if (p.s < crest.s + 130) return 'Pasul Bârgăului'
  return p.s < borgoLine.length - 260 ? 'Serpentinele Colibiței' : 'Șoseaua Bistriței'
}

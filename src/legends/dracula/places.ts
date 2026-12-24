import { borgo } from '../../borgo.ts'
import type { Pose } from '../../world.ts'

const { inn, castle } = borgo
export const draculaStations = {
  innkeeper: { x: inn.x + 4, z: inn.z, yaw: -Math.PI / 2 },
  castleGate: { x: castle.x - 34, z: castle.z, yaw: -Math.PI / 2 },
  castleWell: { x: castle.x - 12.3, z: castle.z - 4.1, yaw: 0 },
  count: { x: castle.x + 9.6, z: castle.z + 8.7, yaw: -Math.PI / 2 },
} as const satisfies Record<string, Pose>
export const draculaStops = [
  { id: 'innkeeper', radius: 4.6, verb: 'Hanul Coroana de Aur · Recepție' },
  { id: 'castleGate', radius: 4.6, verb: 'Hotel Castel Dracula · Poarta' },
  { id: 'castleWell', radius: 2.2, verb: 'Fântâna · Cana voievodului' },
  { id: 'count', radius: 4.2, verb: 'Hotel Castel Dracula · Recepție' },
] as const
export const draculaStart = {
  hero: { x: inn.x + 1, z: inn.z, yaw: -Math.PI / 2 },
  car: { x: 987.4, z: inn.z + 9, yaw: 0 },
} as const

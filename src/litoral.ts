import type { Point } from './world.ts'

// The camp lives on a folded-out corner of the city map. The two drives
// continue the existing avenues at Universitate and Satul Nou.
export const coast = {
  obelisk: { x: 1064, z: 936 },
  wreck: { x: 1197, z: 749 },
  key: { x: 1072, z: 761, yaw: -1.6 },
  friend: { x: 1055, z: 934, yaw: Math.PI },
  pickUp: { x: 1055, z: 935.8, yaw: 0 },
  hotel: { x: 1017.5, z: 1052, yaw: Math.PI / 2 },
  porter: { x: 1015, z: 1052, yaw: -Math.PI / 2 },
  decks: { x: 1018, z: 769.475, yaw: Math.PI },
  seaDesk: { x: 1079, z: 836, yaw: -Math.PI / 2 },
  sailor: { x: 1081.2, z: 836, yaw: Math.PI / 2 },
  lakeDesk: { x: 957.5, z: 918, yaw: -Math.PI / 2 },
  cox: { x: 959.98, z: 918, yaw: Math.PI / 2 },
  court: { x: 1069, z: 885 },
  dance: { x: 1018, z: 780 },
  desk: { x: 1016, z: 934, yaw: 0 },
  clerk: { x: 1016, z: 931.7, yaw: Math.PI },
  radio: { x: 1033, z: 844, yaw: 0 },
  dj: { x: 1033, z: 841.75, yaw: Math.PI },
  arrival: { x: 1016, z: 938.5, yaw: 0 },
  car: { x: 989, z: 946, yaw: 0 },
  chess: { x: 906, z: 856, square: 1.04, top: 0.105 },
  board: { x: 906, z: 862, yaw: 0 },
  lake: { x: 903, z: 908 },
} as const
export const beachSpeakers = [736, 804, 850, 899, 956, 1002, 1057].map((z) => ({ x: 1041, z }))

export const resortX = [696, 824, 984] as const
export const resortZ = [690, 838, 984, 1118] as const
export const resortRoadHalf = 6
export const causewayHalf = 11.4

/** Signed metres past the edge of the sand. The lagoon has its own field
 * so no breakers are synthesised under a causeway or in the lake. */
export function seaDepth(x: number, z: number) {
  const u = Math.abs(x - 862) - 145,
    v = Math.abs(z - 894) - 205
  const side = u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v)
  const shore = Math.max(side - 93, (1353 - x - z) * Math.SQRT1_2)
  if (Math.abs(shore) > 32) return shore
  return (
    shore +
    (3.45 * Math.sin(z * 0.031 + x * 0.017) +
      1.62 * Math.sin(z * 0.095 - x * 0.038) +
      0.79 * Math.cos(z * 0.164 + x * 0.148)) *
      Math.min(1, (32 - Math.abs(shore)) * 0.08)
  )
}
export function lakeDepth(x: number, z: number) {
  const dx = (x - coast.lake.x) / 47,
    dz = (z - coast.lake.z) / 43
  if (Math.abs(dx) > 2 || Math.abs(dz) > 2) return -45
  return (
    43 * (1 - Math.hypot(dx, dz)) + 0.81 * Math.sin(0.172 * x + 0.044 * z) + 0.61 * Math.cos(0.142 * z - 0.083 * x)
  )
}

export function resortDepth(x: number, z: number) {
  const approach = Math.min(
    Math.max(Math.abs(x - 984) - causewayHalf, 400 - z, z - 690),
    Math.max(Math.abs(z - 984) - causewayHalf, 400 - x, x - 696)
  )
  return Math.max(lakeDepth(x, z), Math.min(approach, seaDepth(x, z)))
}
export const atSea = (p: Point) => p.x > 520 && p.z > 520 && p.x + p.z > 1338

// Split at every junction. All connecting graph nodes therefore coincide
// even on streets where the block length is not a multiple of eight metres.
export const seasideStreets: { from: Point; to: Point }[] = []
for (const x of resortX) {
  const values = x === 984 ? [400, ...resortZ] : resortZ
  for (let i = 1; i < values.length; i++)
    seasideStreets.push({ from: { x, z: values[i - 1] }, to: { x, z: values[i] } })
}
for (const z of resortZ) {
  const values = z === 984 ? [400, ...resortX] : resortX
  for (let i = 1; i < values.length; i++)
    seasideStreets.push({ from: { x: values[i - 1], z }, to: { x: values[i], z } })
}
export function resortTrack(x: number, z: number) {
  if (x < 390 || z < 390) return Infinity
  const side = Math.max(690 - z, z - 1118)
  const front = Math.max(696 - x, x - 984)
  return Math.min(
    Math.max(side, Math.min(Math.abs(x - 696), Math.abs(x - 824))),
    Math.max(400 - z, z - 1118, Math.abs(x - 984)),
    Math.max(front, Math.min(Math.abs(z - 690), Math.abs(z - 838), Math.abs(z - 1118))),
    Math.max(400 - x, x - 984, Math.abs(z - 984))
  )
}
export function resortPaved(x: number, z: number) {
  return (
    (x > 990 && x < 1043 && z > 653 && z < 1123) ||
    (x > 998 && x < 1078 && Math.abs(z - 936) < 4.2) ||
    (Math.min(x, z) > 400 && Math.min(x, z) < 670 && Math.abs(Math.max(x, z) - 984) < causewayHalf)
  )
}
export function sandy(x: number, z: number) {
  return x > 1043 && z > 596 && z < 1192 && !resortPaved(x, z) && seaDepth(x, z) < -0.15
}
export function resortParking(p: Point) {
  const out = []
  const dist = (q: Point) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2
  for (const { from: a, to: b } of seasideStreets) {
    const alongX = a.x !== b.x
    const x = alongX ? Math.max(a.x + 12, Math.min(p.x, b.x - 12)) : a.x
    const z = alongX ? a.z : Math.max(a.z + 12, Math.min(p.z, b.z - 12))
    if (dist({ x, z }) > 280 ** 2) continue
    for (const dir of [-1, 1])
      for (const u of [0, 6, -6, 12, -12, 20, -20]) {
        out.push(
          alongX
            ? { x: x + u, z: z - 4.77 * dir, yaw: (dir * Math.PI) / 2 }
            : { x: x + 4.77 * dir, z: z + u, yaw: dir === 1 ? 0 : Math.PI }
        )
      }
  }
  return out.sort((a, b) => dist(a) - dist(b))
}

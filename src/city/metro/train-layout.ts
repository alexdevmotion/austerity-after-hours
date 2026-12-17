// All positions here are in metres, relative to the centre of coach 3.
// The train points down −Z. Rotate its root for the opposite track.
export const trainHalfBody = 1.55
export const trainHalfWidth = 1.43
export const trainDoorWidth = 1.4
export const trainPitch = 19
export const trainRail = -1.165
export const trainBogie = 6.15
export const trainWheelbase = 2.2
export const trainCabDoors = [-6.23, -1.98, 2.27, 6.52] as const
export const trainBenches = [
  { z: -4.105, places: 5 },
  { z: 0.145, places: 5 },
  { z: 4.395, places: 5 },
  { z: 8.15, places: 2 },
]
export const seatPitch = 0.482
export type TrainObstacle = { x: number; z: number; w: number; d: number }
export type TrainSeat = { x: number; z: number; side: number; occupied: boolean; available: boolean; seed: number }
export type TrainRider = { x: number; z: number; seed: number }

function coach(z: number, facing: 1 | -1, index: number) {
  const at = (u: number) => z + u * facing
  const obstacles: TrainObstacle[] = []
  const seats: TrainSeat[] = []
  const standing: TrainRider[] = []
  const bay = (index + 1) % 3
  const side = index % 2 ? -1 : 1
  for (const s of [-1, 1]) {
    for (const [k, bench] of trainBenches.entries()) {
      const { places } = bench
      // Include the end screens, armrests and grab poles in the bench footprint.
      obstacles.push({ x: s * 1.104, z: at(bench.z), w: 0.652, d: places * seatPitch + 0.126 })
      for (let i = 0; i < places; i++) {
        const seed = index * 47 + seats.length
        const blocked = s === side && k === bay && i === 0
        const occupied = !blocked && (seed * 7 + k * 3 + i * 4) % 13 < 4
        const u = at(bench.z + (i - (places - 1) / 2) * seatPitch)
        seats.push({ x: s * 1.139, z: u, side: s, occupied, available: !blocked && !occupied, seed })
        if (occupied) obstacles.push({ x: s * 0.716, z: u, w: 0.428, d: 0.46 })
      }
    }
  }
  // Keep the entire threshold on the platform side clear. One rider stands
  // at the closed opposite door. The other holds a bench-end pole.
  standing.push({ x: 1.095, z: at(trainCabDoors[(index + 2) % 4]), seed: 201 + index })
  standing.push({ x: side * 0.58, z: at(trainBenches[bay].z - 0.978), seed: 211 + index })
  for (const p of standing) obstacles.push({ x: p.x, z: p.z, w: 0.481, d: 0.535 })
  return {
    z,
    facing,
    minZ: Math.min(at(-7.23), at(9.12)),
    maxZ: Math.max(at(-7.23), at(9.12)),
    doors: trainCabDoors.map(at).sort((a, b) => a - b),
    obstacles,
    seats,
    standing,
  }
}

// Two permanently paired units, each with a driving cab at both ends.
export const trainCars = [
  coach(-2 * trainPitch, 1, 0),
  coach(-trainPitch, -1, 1),
  coach(0, 1, 2),
  coach(trainPitch, -1, 3),
]
export const trainDoors = trainCars.flatMap((c) => c.doors)
export type TrainCar = (typeof trainCars)[number]

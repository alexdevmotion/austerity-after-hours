// Each crossing is tangent to the north–south roadway. The bends occur between bridges.
export const basins = [-250, -50, 50, 250]
export const halfChannel = 17
export const channelWidth = 75
export function riverZ(x: number) {
  const a = Math.floor(x / 100) * 100
  const atPier = (u: number) => 350 + 6 * Math.sin(u * 0.014)
  const t = Math.max(0, Math.min(1, (x - a - (100 - channelWidth) / 2) / channelWidth))
  return atPier(a) + (atPier(a + 100) - atPier(a)) * t * t * (3 - 2 * t)
}

// The fountain jets are in the channel. Navigate to the nearest dry bank.
export const fountainStops = basins.flatMap((x) =>
  [-1, 1].map((side) => ({ x, z: riverZ(x) + side * (halfChannel + 1.8) }))
)

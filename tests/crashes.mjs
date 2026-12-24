/** A dozen ordinary crashes, in the car space of a saloon 1.71 m wide and
 * 4.34 m long. Tests and pictures share them until the physics sends its own. */
const w = 0.855,
  d = 2.17
const hit = (x, y, z, dx, dz, crush, radius, scrape = 0) => ({ x, y, z, dx, dz, crush, radius, scrape })
export const crashes = {
  wall: [hit(0, 0.52, -d, 0, 1, 0.42, 1.15)],
  offset: [hit(-0.52, 0.52, -d, 0, 1, 0.46, 0.62)],
  pole: [hit(0.12, 0.5, -d, 0, 1, 0.4, 0.24)],
  corner: [hit(0.72, 0.5, -2.02, -0.5, 0.866, 0.15, 0.36)],
  rear: [hit(0.1, 0.52, d, 0, -1, 0.31, 0.85)],
  side: [hit(-w, 0.6, 0.05, 1, 0, 0.29, 0.75)],
  wing: [hit(w, 0.6, -1.42, -1, 0, 0.17, 0.42)],
  rail: [hit(-w, 0.56, -0.2, 1, 0, 0.03, 1.6, 1)],
  kiss: [hit(w, 0.62, -0.7, -1, 0, 0.07, 0.95, 0.75)],
  tail: [hit(-0.62, 0.55, 2.06, 0.4, -0.917, 0.2, 0.42)],
  parking: [
    hit(-w, 0.66, 0.62, 1, 0, 0.05, 0.3),
    hit(0.5, 0.45, d, 0, -1, 0.045, 0.3),
    hit(-0.6, 0.45, -d, 0, 1, 0.055, 0.32, 0.3),
  ],
  wreck: [
    hit(0.1, 0.52, -d, 0, 1, 0.52, 1.1),
    hit(w, 0.62, 0.3, -1, 0, 0.27, 0.8),
    hit(-0.4, 0.52, d, 0, -1, 0.3, 0.7),
    hit(-w, 0.58, -0.6, 1, 0, 0.05, 1.3, 0.9),
  ],
}
/** The four totals those hits add up to. */
export function woundsOf(hits) {
  const total = { front: 0, rear: 0, left: 0, right: 0 }
  for (const h of hits) {
    const zone = Math.abs(h.dz) > Math.abs(h.dx) ? (h.dz > 0 ? 'front' : 'rear') : h.dx > 0 ? 'left' : 'right'
    total[zone] = Math.min(1, total[zone] + h.crush * 1.9 + h.scrape * 0.06)
  }
  return { ...total, hits }
}

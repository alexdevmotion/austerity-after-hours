import { distance, garage, kiosks, sites, start, type Box } from '../world.ts'
import { random } from './atlas.ts'
import { Batch, surface, type Vec } from './batch.ts'
import {
  barrel,
  barrier,
  collapse,
  gutter,
  occupationFence,
  scattered,
  shelter,
  skip,
  weeds,
  wreck,
} from './debris.ts'
import { prints } from './posters.ts'
import { relay } from './transmitters.ts'
import { lampAnchor } from './street.ts'
import { mallMarquee } from './cotroceni.ts'

export type Fire = { x: number; z: number; size: number; prop?: string }
const quarter = Math.PI / 2
const missions = [...kiosks, ...Object.values(sites), garage, start]

function sag(g: Batch, a: Vec, b: Vec, drop: number, thickness = 0.021) {
  let last = a
  for (let i = 1; i <= 16; i++) {
    const t = i / 16
    const p: Vec = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * drop * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ]
    g.strut(last, p, thickness, 0x231e1a)
    last = p
  }
}

// The Ministry checkpoint has spilled onto the pavement. The two travel
// lanes, street-to-car route, stair entrance and AFI service doors stay clear.
function gate(g: Batch, fires: Fire[]) {
  barrier(g, -291.56, 234.71, quarter + 0.08, 2.38)
  scattered(g, -291.32, 233.57, 2.57, 4.35, 57)
  scattered(g, -288.8, 231.54, 5.84, 8.35, 56)
  scattered(g, -289.58, 227.62, 4.64, 4.51, 44)
  scattered(g, -294.24, 229.32, 5.45, 3.8, 45)
  scattered(g, -289.61, 220.66, 6.41, 12.61, 71)
  weeds(g, -291.32, 235.34, 0.52)
  weeds(g, -291.18, 233.57, 0.32)
  weeds(g, -290.82, 232.8, 0.26)
  // Leave the doorway and the short path to the heat meter clear of fire.
  skip(g, -285.63, 233.7, -1.62)
  const drum = barrel(g, -286.21, 230.45)
  fires.push({ x: -286.21, z: 230.45, size: 0.76, prop: drum })
  scattered(g, -286.1, 232.88, 2.18, 4, 43)
  weeds(g, -286.49, 233.55, 0.61)
  const quarantine = barrier(g, -291.52, 219.88, quarter - 0.06, 2.7)
  barrier(g, -291.45, 215.94, quarter + 0.08, 2.34)
  weeds(g, -291.17, 217.91, 0.56)
  weeds(g, -291.29, 215.02, 0.37)
  g.frame(-291.56, 219.82)
  g.beginProp('barrier', quarantine)
  g.surface = surface.metal
  g.box(0, 1.61, 0, 0.074, 1.66, 0.08, 0x654733)
  g.solid(0, 0, 0.078, 0.084, 2.44, 'metal')
  g.surface = surface.canvas
  g.panel(0, 2.01, 0.058, 1.31, 0.53, prints.quarantine)
  g.panel(0, 2.01, -0.058, -1.31, 0.53, prints.quarantine, 0xd7bda0)
  g.surface = surface.render
  g.endProp()
  // Bent sockets on the defaced right-hand façade and the first improvised grid.
  g.frame(-284.43, 233.77, -quarter)
  g.panel(0, 1.19, 0.013, 1.22, 1.74, prints.curfew)
  g.panel(-1.22, 1.13, 0.025, 0.78, 1.12, prints.dissent)
  g.panel(1.34, 1.01, 0.034, 1.04, 1.44, prints.ration)
  g.frame(-284.42, 237.85, -quarter)
  g.panel(0, 1.98, 0.026, 3.02, 1.55, prints.wall)
  g.frame()
  sag(g, [-313, 12.7, 218], [-284.31, 9.43, 215.7], 1.28, 0.022)
  sag(g, [-313, 12.1, 217.6], [-284.31, 9.51, 215.9], 1.85, 0.024)
  sag(g, [-313, 11.99, 217.6], [-284.31, 9.29, 219.2], 0.96, 0.018)
  g.suspend([lampAnchor(-307.91, 216.64)])
  sag(g, [-313, 6.3, 228], [-307.91, 6.39, 216.64], 1.23, 0.019)
  g.endProp()
  g.suspend([lampAnchor(-292.06, 216.64)])
  sag(g, [-292.06, 6.36, 216.64], [-285.8, 7.4, 231.1], 1.04, 0.024)
  g.endProp()
  for (let i = 0; i < 5; i++) {
    const u = -311 + i * 0.36
    g.strut([u, 11.41 - i * 0.11, 217.51], [u + 0.11, 10.82 - i * 0.18, 217.51], 0.019, 0x222522)
  }
  // Burnt commuter cars against the opposite façades and a small salvage fire.
  const car = wreck(g, -308.69, 215.66, 0.093, 0x725244, true)
  fires.push({ x: -308.82, z: 214.06, size: 1.75, prop: car })
  barrier(g, -308.16, 220.2, quarter - 0.22)
  collapse(g, -311.51, 217.13, 0.03, 2.48, 5, 1.48)
  weeds(g, -310.16, 218.11, 0.61)
  g.frame(-312.86, 216.43, quarter)
  g.panel(0, 2.06, 0, 4.21, 1.92, prints.wall)
  g.panel(3.21, 1.72, 0.012, 0.88, 1.26, prints.rationBack)
  g.panel(4.21, 1.66, 0.016, 0.88, 1.26, prints.curfew)
  occupationFence(g, -311.27, 226.18, quarter, 8.31, prints.roadblock)
}

function mall(g: Batch, fires: Fire[]) {
  // AFI's loading court is now a relief queue and temporary power station.
  for (const x of [-266, -259, -233]) {
    const tent = shelter(g, x, 188.03, x === -233 ? -0.055 : 0.02, 5.2, 3.6)
    if (x === -266) {
      g.frame()
      g.beginProp('shelter', tent, 'wire', [mallMarquee])
      sag(g, [-282.81, 6.14, 181.51], [-269, 3.21, 187.47], 1.4)
      g.endProp()
    }
    barrel(g, x - 2.27, 190.41, 0.84, 0.27)
    scattered(g, x, 190, 6.83, 2.76, 31)
  }
  for (const x of [-253, -244.65])
    occupationFence(g, x, 189, 0, 6.3, x === -253 ? prints.relief : prints.quarantine)
  for (let i = 0; i < 4; i++) barrier(g, -270 + i * 3.48, 190.96, i * 0.025)
  skip(g, -278.2, 184.69, 0.13)
  const east = wreck(g, -290.65, 183.65, Math.PI - 0.13, 0x4d635f, true)
  fires.push({ x: -290.85, z: 185.14, size: 1.6, prop: east })
  weeds(g, -289.83, 186.13, 0.63)
  collapse(g, -282.59, 181.6, 0.09, 4, 2.32, 1.09)
  barrier(g, -287.91, 188.43, -0.14)
  // The emergency signage is deliberately lower than the original mall sign.
  g.frame(-283.6, 180.8, -0.35)
  g.beginProp('sign', mallMarquee)
  g.panel(-1.32, 3.28, 0.36, 5.31, 1.38, prints.quarantine)
  g.box(-1.32, 3.28, 0.28, 5.53, 1.55, 0.1, 0x3e322b)
  g.endProp()
  g.frame()
  g.beginProp('sign', mallMarquee, 'wire', ['lamp:' + lampAnchor(-292.04, 183.33)])
  sag(g, [-288.1, 7.44, 179.75], [-292.04, 6.32, 183.33], 1.1)
  g.endProp()
  collapse(g, -311.39, 184.63, -0.17, 3.16, 5.5, 2.62)
  collapse(g, -315.17, 188.5, -0.05, 6.4, 2.73, 2.1)
  weeds(g, -309.33, 188.06, 0.58)
  const west = wreck(g, -319.27, 190.78, -quarter + 0.09, 0x685748, true)
  fires.push({ x: -317.66, z: 190.6, size: 2.38, prop: west })
  barrel(g, -308.78, 179.1, 0.94, 0.33)
  g.frame(-313, 183.6, quarter)
  g.panel(0, 2.38, 0.16, 4.7, 2.21, prints.wall)
}

function refuge(g: Batch, fires: Fire[], x: number, z: number) {
  for (const s of [-1, 1]) {
    shelter(g, x + 21 * s, z - 6, -s * quarter, 5.9, 4)
    shelter(g, x + 21 * s, z + 1, -s * quarter, 5.9, 4)
    occupationFence(g, x + 18 * s, z + 8, -s * quarter, 5.4, prints.cordon)
    const drum = barrel(g, x + 17 * s, z - 6.94)
    if (s > 0) fires.push({ x: x + 17, z: z - 6.94, size: 0.79, prop: drum })
    scattered(g, x + 16 * s, z, 5.13, 13.07, 59)
    for (let i = 0; i < 4; i++) barrier(g, x + s * (8.4 + i * 3.58), z - 14, 0.03 * i)
  }
}

// Lives near the hospital walls, the trolley stops and the river banks have
// different histories. A per-block seed keeps this pass independent of traffic.
export function occupation(g: Batch, solids: Box[], fires: Fire[], cx: number, cz: number) {
  const rnd = random((cx * 11779 + cz * 123.44) | 0)
  relay(g, cx, cz)
  const gutterRng = random((cx * 113 + cz * 91) | 0)
  for (let j = 0; j < 4; j++) {
    const yaw = j * quarter
    const u = -28 + 56 * gutterRng()
    if (cz === 350 && j % 2) continue
    if (cx === -250 && cz === 250 && j === 3) {
      gutter(g, -292, 231.54, -quarter, true)
      gutter(g, -292, 219.11, -quarter, false)
    } else if (gutterRng() < 0.73) {
      gutter(
        g,
        cx + Math.sin(yaw) * 42 + Math.cos(yaw) * u,
        cz + Math.cos(yaw) * 42 - Math.sin(yaw) * u,
        yaw,
        j % 2 === 0
      )
    }
  }
  if (cx === -250 && cz === 250) {
    gate(g, fires)
    return
  }
  if (cx === -250 && cz === 150) {
    mall(g, fires)
    return
  }
  if ((cx === -250 && cz === -50) || (cx === 150 && cz === -150)) {
    refuge(g, fires, cx, cz)
  }
  // Keep authored areas and heavy scenery clear of story interactions and
  // ordinary street furniture. The test only runs during district construction.
  const available = (x: number, z: number, r: number) => {
    const p = { x, z }
    if (missions.some((v) => distance(v, p) < r + 2.35)) return false
    return !solids.some((b) => Math.abs(x - b.x) < b.w * 0.5 + r && Math.abs(z - b.z) < b.d * 0.5 + r)
  }
  for (let side = 0; side < 4; side++) {
    if (cz === 350 && side % 2) continue
    const yaw = side * quarter,
      dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    for (let j = 0; j < 3; j++) {
      const u = j * 24 - 24 + (rnd() - 0.5) * 8
      const px = cx + dx * 38.42 + dz * u,
        pz = cz + dz * 38.42 - dx * u
      if (Math.abs(px + 300) < 22 && pz > 170 && pz < 245) continue
      weeds(g, px, pz, 0.19 + rnd() * 0.69)
      scattered(g, px, pz, 3.9, 4.42, 11)
      if (rnd() < 0.42) {
        const x = cx + dx * 37.24 + dz * u,
          z = cz + dz * 37.24 - dx * u
        g.frame(x, z, yaw)
        if (
          cz !== 350 &&
          available(x, z, 0.11) &&
          solids.some(
            (b) =>
              b.w > 6 &&
              b.d > 6 &&
              Math.abs(b.x - x + dx * 0.5) < b.w * 0.5 &&
              Math.abs(b.z - z + dz * 0.5) < b.d * 0.5
          )
        ) {
          g.panel(0, 1.35, 0, 0.52, 0.79, rnd() < 0.5 ? prints.ration : prints.curfew)
          if (rnd() < 0.48)
            g.panel(0.44, 1.28, 0.016, 0.39, 0.56, rnd() < 0.5 ? prints.rationBack : prints.dissent)
        }
      }
    }
    if (cz === 350) continue
    const u = (rnd() - 0.5) * 63
    const x = cx + dx * 40.84 + dz * u,
      z = cz + dz * 40.84 - dx * u
    if (Math.abs(x + 300) < 20 && z > 170 && z < 245) continue
    const chance = rnd()
    if (chance < 0.21 && available(x, z, 1.63)) {
      const lit = rnd() < 0.37
      const a = yaw + quarter + (rnd() - 0.5) * 0.24
      const prop = wreck(g, x, z, a, [0x614738, 0x444c4c, 0x4e4934, 0x7d653e][side], lit)
      if (lit)
        fires.push({ x: x - 1.42 * Math.sin(a), z: z - 1.42 * Math.cos(a), size: 1.28 + rnd() * 0.61, prop })
    } else if (chance < 0.43 && available(x, z, 1.22)) {
      barrier(g, x, z, yaw + (rnd() - 0.5) * 0.29)
    } else if (chance < 0.54 && available(x, z, 0.58)) {
      const prop = barrel(g, x, z)
      fires.push({ x, z, size: 0.62 + rnd() * 0.31, prop })
    } else if (chance < 0.69 && available(x, z, 1.02)) skip(g, x, z, yaw)
    else if (chance < 0.84) {
      const u = (rnd() - 0.5) * 54
      const ax = cx + dx * 38.29 + dz * u,
        az = cz + dz * 38.29 - dx * u
      if (available(ax, az, 0.89)) collapse(g, ax, az, yaw, 3.52, 1.97, 0.74 + rnd() * 1.04)
    }
  }
}

import * as T from 'three'
import { noise } from '../../carpati/terrain/noise.ts'
import { borgoElevation, yards } from '../../borgo/terrain.ts'
import type { Palette } from './paint.ts'

const { castle } = yards
const ridge = (x: number, y: number) => 1 - Math.abs(noise(x, y)) * 1.7

type Column = { x: number; z: number; nx: number; nz: number; t: number }
/** Stations around the lip, from the gate side by the south to the northeast.
 * At a corner the station stays and the outward direction turns. */
function lip(): Column[] {
  const { x, z, u } = castle
  const columns: Column[] = []
  let t = 0
  const fan = (px: number, pz: number, from: number, to: number, n: number) => {
    for (let i = 0; i < n; i++, t += 1.1) {
      const a = from + ((to - from) * (i + 0.5)) / n
      columns.push({ x: px, z: pz, nx: Math.cos(a), nz: Math.sin(a), t })
    }
  }
  const side = (px: number, pz: number, dx: number, dz: number, nx: number, nz: number) => {
    for (let s = 0; s <= 2 * u; s += 1.05, t += 1.05) columns.push({ x: px + dx * s, z: pz + dz * s, nx, nz, t })
  }
  const right = Math.PI / 2
  fan(x - u, z + u, Math.PI * 0.86, right, 9)
  side(x - u, z + u, 1, 0, 0, 1)
  fan(x + u, z + u, right, 0, 14)
  side(x + u, z + u, 0, -1, 1, 0)
  fan(x + u, z - u, 0, -right, 9)
  return columns
}

/** Bare andesite over the soft ground of the survey: buttresses, gullies and
 * ledges on every side where the rock drops away. */
export function crag(root: T.Group, palette: Palette) {
  const rows = 24
  const grid: T.Vector3[][] = []
  const drops: number[] = []
  for (const c of lip()) {
    const ground = (d: number) => borgoElevation(c.x + c.nx * d, c.z + c.nz * d)
    const foot = ground(17)
    drops.push(castle.y - foot)
    const column: T.Vector3[] = []
    let d = 0.4
    for (let i = 0; i <= rows; i++) {
      const v = i / rows
      const y = castle.y + 0.05 - (castle.y - foot + 1.6) * v
      while (d < 26 && ground(d) > y) d += 0.2
      const body = Math.min(1, v * 7) * Math.min(1, (1.08 - v) * 4)
      const buttress = 4.6 * Math.max(0, ridge(c.t * 0.045, v * 0.4 + 3)) ** 2
      const rib = 1.15 * Math.max(0, ridge(c.t * 0.17 + 0.6 * v, y * 0.05)) ** 2
      const shelf =
        (0.5 + 0.5 * noise(c.t * 0.09, y * 0.1 + 5)) *
        1.5 *
        (1 - (((((y + 1.3 * noise(c.t * 0.05, 9)) / 5.3) % 1) + 1) % 1))
      const chip = 0.55 * (0.5 + 0.5 * noise(c.t * 0.61, y * 0.47))
      const out = d + 0.25 + (buttress + rib + shelf + chip) * body
      column.push(new T.Vector3(c.x + c.nx * out, y, c.z + c.nz * out))
    }
    grid.push(column)
  }
  const xyz: number[] = []
  const face = (...points: T.Vector3[]) => points.forEach((p) => xyz.push(p.x, p.y, p.z))
  for (let i = 1; i < grid.length; i++) {
    // The shoulder runs out into the wood where there is nothing to bare.
    if (Math.max(drops[i], drops[i - 1]) < 13) continue
    for (let j = 0; j < rows; j++) {
      const a = grid[i - 1][j],
        b = grid[i][j],
        c = grid[i][j + 1],
        d = grid[i - 1][j + 1]
      if ((i + j) % 2) face(a, d, b, b, d, c)
      else face(a, d, c, a, c, b)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, palette.boulder)
  mesh.name = 'Stânca castelului'
  mesh.castShadow = mesh.receiveShadow = true
  root.add(mesh)
}

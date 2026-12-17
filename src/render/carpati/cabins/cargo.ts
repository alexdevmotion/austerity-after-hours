import * as T from 'three'
import { entrances, inside } from '../../../carpati/places.ts'
import { terraces } from '../../../carpati/terrain.ts'
import { Batch, surface } from '../../../city/batch.ts'
import { lathe } from '../../../city/litoral/shape.ts'
import type { Simulation } from '../../../simulation.ts'
import { art } from './art.ts'
import { bone, dark, iron } from './fixtures.ts'

function medicalCase(g: Batch, x: number, y: number, z: number) {
  g.surface = surface.canvas
  g.box(x, y + 0.194, z, 0.918, 0.396, 0.397, 0xdd5e20)
  g.box(x, y + 0.347, z, 0.943, 0.026, 0.419, 0xd8995d)
  g.box(x, y + 0.398, z, 0.953, 0.074, 0.429, 0xd95117)
  g.box(x, y + 0.151, z + 0.205, 0.863, 0.228, 0.039, 0xe6782e)
  g.panel(x + 0.08, y + 0.167, z + 0.229, 0.686, 0.172, art.aid)
  g.box(x - 0.342, y + 0.167, z + 0.231, 0.119, 0.037, 0.008, bone)
  g.box(x - 0.342, y + 0.167, z + 0.231, 0.039, 0.127, 0.008, bone)
  for (const s of [-1, 1]) {
    g.box(x + s * 0.254, y + 0.344, z + 0.219, 0.058, 0.094, 0.035, 0xcca260, true)
    g.box(x + s * 0.117, y + 0.466, z, 0.037, 0.103, 0.057, dark)
    g.box(x + s * 0.43, y + 0.192, z - 0.198, 0.048, 0.321, 0.047, 0xbc754d)
  }
  g.box(x, y + 0.529, z, 0.272, 0.045, 0.061, iron, true)
}

function parcel(g: Batch) {
  g.surface = surface.wood
  g.box(0, 0.026, 0, 0.739, 0.052, 0.455, 0x775332)
  for (const s of [-1, 1]) {
    g.box(0, 0.106, s * 0.212, 0.739, 0.146, 0.039, 0xb28145)
    g.box(s * 0.36, 0.116, 0, 0.039, 0.159, 0.403, 0x9b6f3a)
  }
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    const x = s * 0.166,
      y = s > 0 ? 0.436 : 0.403
    lathe(
      g,
      x,
      0,
      [
        [0.048, 0.107],
        [0.112, 0.158],
        [0.263, 0.148],
        [y - 0.068, 0.092],
        [y, 0.039],
        [y + 0.044, 0.066],
        [y + 0.048, 0],
      ],
      s < 0 ? 0xc6a06b : 0xc9a877,
      9
    )
    lathe(
      g,
      x,
      0,
      [
        [y - 0.022, 0.061],
        [y + 0.012, 0.05],
      ],
      0x68472d,
      8
    )
    g.strut([x + 0.081, y - 0.067, 0.062], [x + 0.117, 0.235, 0.093], 0.006, 0x714833)
    g.strut([x - 0.018, y - 0.02, 0.044], [x - 0.083, y - 0.087, 0.087], 0.008, bone)
    for (let i = 0; i < 5; i++)
      g.strut(
        [x + 0.062 + i * 0.01, y - 0.061 - 0.02 * i, 0.067 + i * 0.005],
        [x + 0.099 + i * 0.009, y - 0.084 - 0.02 * i, 0.061 + i * 0.006],
        0.006,
        0x784c2d
      )
  }
  g.box(0.096, 0.126, 0.236, 0.332, 0.091, 0.012, bone)
  for (let i = 0; i < 3; i++)
    g.box(0.075, 0.101 + i * 0.025, 0.244, 0.21 + 0.027 * Math.sin(i * 3.786), 0.008, 0.008, 0x714b31)
}

/** The two handovers are persistent. Each delivery takes its own physical
 * prop off the counter without creating a second copy in the static lot. */
export function errands(parent: T.Group, material: T.Material) {
  const first = new Batch(),
    second = new Batch()
  medicalCase(first, 0, 0, 0)
  const kit = first.emit(parent, material, 'Trusă Salvamont')
  const a = entrances.rescue
  const place = inside(a, 0.541, 5.751)
  kit.position.set(place.x, terraces.falls.y + 1.071, place.z)
  kit.scale.setScalar(0.866)
  kit.rotation.y = a.yaw
  second.frame(1.122, -5.252)
  parcel(second)
  const cheese = second.emit(parent, material, 'Brînză de burduf')
  const b = entrances.workshop
  cheese.position.set(b.x, terraces.village.y + 1.069, b.z)
  cheese.rotation.y = b.yaw
  // The travelling light sits over the appropriate dispatch relay.
  const bulb = new Batch()
  bulb.surface = surface.light
  for (const y of [2.182, 1.46]) bulb.box(y > 2 ? 0 : 0.275, y, -8.712, 0.136, 0.136, 0.101, 0xffd854)
  const call = bulb.emit(parent, material, 'Vidraru / releu')
  const h = entrances.hydro
  call.rotation.y = h.yaw
  call.castShadow = false
  return (g: Simulation, eye: T.Vector3) => {
    const book = g.pocket?.book
    kit.visible = !book?.salvage && kit.position.distanceToSquared(eye) < 42 ** 2
    cheese.visible = !book?.cheese && cheese.position.distanceToSquared(eye) < 41 ** 2
    const index = g.life.mountain?.game?.lamp ?? -1
    call.visible = index >= 0
    if (call.visible) {
      const offset = -2.072 + index * 1.379
      call.position.set(h.x + Math.cos(h.yaw) * offset, terraces.dam.y, h.z - Math.sin(h.yaw) * offset)
    }
  }
}

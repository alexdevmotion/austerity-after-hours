import * as T from 'three'
import { metroStops } from '../../metro-stops.ts'
import { Batch } from '../batch.ts'
import { instructions } from './fixtures.ts'
import { galleries } from './galleries.ts'
import { retainingWalls } from './walls.ts'
import { print } from './printing.ts'
import { egress } from './stairs.ts'
import { finish, linings, iron, nickel, type Lining } from './palette.ts'

function platform(g: Batch, l: Lining) {
  g.surface = finish.stone
  g.box(0, -0.743, 0, 7.63, 1.367, 114, 0x494138)
  g.surface = finish.floor
  g.box(0, -0.066, 0, 7.06, 0.132, 114, l.floor)
  for (const s of [-1, 1]) {
    g.surface = finish.granite
    g.box(s * 3.615, -0.066, 0, 0.17, 0.132, 114, l.band)
    g.box(s * 3.84, -0.082, 0, 0.28, 0.1, 114, 0xb6ab96)
    g.box(s * 3.99, -0.066, 0, 0.02, 0.132, 114, 0xddd4c6)
    // The porcelain warnings are let into the coping, flush with the
    // platform. No decal overlaps the stone at a carriage threshold.
    g.frame(s * 3.84, 0, (-s * Math.PI) / 2)
    const plate = (a: number, b: number, warning = false) => {
      g.quad(
        [a, 0, 0.14],
        [b, 0, 0.14],
        [b, 0, -0.14],
        [a, 0, -0.14],
        warning ? 0xffffff : 0xdacdb8,
        warning ? print.edge : undefined
      )
    }
    let previous = -57
    for (let z = -48; z <= 48; z += 16) {
      plate(previous, z - 1.947)
      plate(z - 1.947, z + 1.947, true)
      previous = z + 1.947
    }
    plate(previous, 57)
    g.frame(0, 0)
    g.surface = finish.metal
    g.box(s * 3.751, -0.317, 0, 0.267, 0.218, 114, iron)
    g.box(s * 3.863, -0.272, 0, 0.136, 0.054, 114, nickel)
  }
}

export function stationHall(index: number, material: T.Material) {
  const root = new T.Group()
  root.name = metroStops[index].name
  const l = linings[index]
  const g = new Batch()
  platform(g, l)
  retainingWalls(g, l, index)
  galleries(g, l, index)
  egress(g, l, index)
  instructions(g, index, l.height)
  g.emit(root, material, 'Metrou / peron')
  return root
}

import * as T from 'three'
import { Batch, surface } from '../city/batch.ts'
import type { Simulation } from '../simulation.ts'
import { venues } from '../night/venues.ts'
import { distance, type Box } from '../world.ts'
import { amber, iron, dark, teal, truss, marquees, type Print } from './billboards.ts'
import { ringside } from './ringside.ts'
import { soundWall } from './sound-wall.ts'

function motorPool(g: Batch, print: Print) {
  const pos = venues.heist.goal
  g.frame(pos.x, pos.z, Math.PI / 2)
  // Recessed call box and paint on the kerb. Keep both van doors accessible.
  for (const s of [-1, 1]) {
    const x = 4.94 * s
    g.box(x, 2.84, -0.22, 0.13, 5.68, 0.13, iron)
    g.solid(x, -0.22, 0.13, 0.13, 5.68, 'metal')
    g.box(x, 1.62, -0.22, 0.23, 0.55, 0.18, 0x2965a8)
    g.surface = surface.beacon
    g.box(x, 5.91, -0.22, 0.21, 0.26, 0.23, amber, true)
    g.surface = surface.metal
    for (let i = 0; i < 5; i++) g.box(x, 0.13 + i * 0.232, -0.22, 0.16, 0.098, 0.16, amber)
    g.box(x - s * 1.14, 0.026, 4.59, 0.094, 0.025, 3.98, amber)
  }
  g.box(0, 5.2, -0.22, 10.07, 1.12, 0.13, iron, true)
  g.overhang(0, 5.2, -0.22, 10.07, 1.12, 0.13)
  print(g, 4, 0, 5.2, -0.144, 10, 1.11)
  print(g, 4, 0, 5.2, -0.296, 10, 1.11, true)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.56
    g.quad([x, 0.049, 2.67], [x + 0.26, 0.049, 2.67], [x + 0.58, 0.049, 3.18], [x + 0.32, 0.049, 3.18], amber)
  }
}

function grandstand(g: Batch, print: Print) {
  const pos = venues.circuit.goal
  g.frame(pos.x, pos.z, pos.yaw)
  const cream = 0xf5eddc
  for (const s of [-1, 1]) {
    const x = 10.72 * s
    truss(g, x, -10.65, 7.88)
    g.box(0, 6.99 + s * 0.91, -10.65, 21.82, 0.18, 0.57, iron, true)
    g.surface = surface.light
    g.box(x, 2.72, -10.37, 0.11, 4.12, 0.048, teal, true)
    g.box(0, 6.99 + s * 0.91, -10.33, 21.62, 0.079, 0.084, teal, true)
    g.surface = surface.canvas
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        g.panel(s * (7.04 + i * 0.99), 6.45 + j * 0.54, -10.36, 0.99, 0.54, undefined, (i + j) % 2 ? dark : cream)
  }
  g.box(0, 6.99, -10.65, 21.5, 1.71, 0.49, dark, true)
  g.overhang(0, 6.99, -10.65, 21.82, 2, 0.56)
  print(g, 3, 0, 6.99, -10.38, 12.79, 1.68)
  print(g, 3, 0, 6.99, -10.92, 12.79, 1.68, true)
  for (let i = -16; i < 16; i++)
    for (let j = -1; j < 2; j++) {
      const x = 0.495 * i,
        z = 0.495 * j - 0.2475
      g.quad(
        [x, 0.052, z],
        [x + 0.495, 0.052, z],
        [x + 0.495, 0.052, z + 0.495],
        [x, 0.052, z + 0.495],
        (i + j) % 2 ? dark : cream
      )
    }
}

export function afterHours(scene: T.Scene, city: { solids: Box[]; overhangs: T.Box3[]; material: T.Material }) {
  const text = marquees(scene)
  const updates = Object.entries(venues).map(([id, site]) => {
    const batch = new Batch(undefined, city.solids, city.overhangs)
    let draw: ((game: Simulation) => void) | undefined
    if (id === 'fight') draw = ringside(scene, batch, text.place)
    if (id === 'gallery') draw = soundWall(scene, batch, text.place)
    if (id === 'heist') motorPool(batch, text.place)
    if (id === 'circuit') grandstand(batch, text.place)
    const mesh = batch.emit(scene, city.material, site.title)
    return (g: Simulation) => {
      mesh.visible = distance(g.player, site.goal) < 260
      draw?.(g)
    }
  })
  text.finish()
  return (g: Simulation) => {
    for (const update of updates) update(g)
  }
}

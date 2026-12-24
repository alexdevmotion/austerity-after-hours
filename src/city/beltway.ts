import * as T from 'three'
import {
  beltway,
  bridgeOffset,
  corner,
  orbitalLength,
  orbitalRoad,
  roadEdge,
  sectorPoint,
  serviceRoad,
} from '../outer.ts'
import { shoreDepth } from '../fringe.ts'
import type { Box } from '../world.ts'
import { facade, flag, foliage, random, shop } from './atlas.ts'
import { Batch, surface, type Vec } from './batch.ts'
import { tree } from './street.ts'
import { crane, factory } from './estuary.ts'
import { capital } from './capital/index.ts'
import { airport } from './aerogara.ts'
import { steelworks } from './red-works.ts'
import { connection, insulators, type WirePost } from './power-lines.ts'
import { glints } from './glints.ts'
import { harbour } from './freeport.ts'
import { fairground } from './luna-park.ts'
import { signs, type Lettering } from './lettering.ts'

const iron = 0x32353a,
  white = 0xe6d9bb
type Patch = (name: string, paint: (g: Batch) => void, skin?: T.Material) => void
export type District = {
  scene: T.Scene
  material: T.Material
  patch: Patch
  auditorium: Patch
  label: Lettering
  update: ((time: number, camera: T.Camera, dusk: number, hour: number, showSeconds?: number) => void)[]
}

function bridge(g: Batch, side: number, u: number, label: Lettering) {
  const { x, z } = sectorPoint(side, u, 490)
  const red = [0x568dac, 0xb34a2c, 0x457876, 0xb0544d][side]
  const steel = 0x80969b
  g.frame(x, z, (side * Math.PI) / 2)
  g.surface = surface.metal
  const arch = u < 0 ? side % 2 === 0 : side % 2 !== 0
  for (const s of [-1, 1]) {
    const edge = s * 9.78
    for (let j = -4; j <= 4; j++) {
      const along = j * 12
      g.beginProp('rail')
      g.solid(edge, along, 0.25, 11.9, 1.04, 'metal')
      for (const q of [-4, 0, 4]) {
        g.box(edge, 0.51, along + q, 0.19, 1.02, 0.16, iron)
        g.box(edge, 0.41, along + q, 0.3, 0.81, 0.26, steel)
      }
      for (const h of [0.48, 1]) g.box(edge, h, along, 0.18, 0.13, 11.99, steel)
      g.surface = surface.light
      g.box(edge - s * 0.095, 0.83, along, 0.091, 0.18, 0.22, s < 0 ? 0xf35634 : 0xffe6ae)
      g.surface = surface.metal
      g.endProp()
    }
    const foot = s * 10.14
    // The sill and cast shoes sit on the deck behind the detachable rail.
    g.box(foot, 0.114, 0, 0.52, 0.268, 108, 0x6a645b)
    if (arch) {
      // The eastern abutments must terminate before the CFR viaduct.
      const half = side === 3 ? 34.12 : 46.32
      const run = (k: number) => 5 + (k * half) / 12
      function pt(k: number, h = 0): Vec {
        return [foot, 1.1 + h + 13.8 * (1 - (k / 12) ** 2), run(k)]
      }
      for (let k = -12; k < 12; k++) {
        g.strut(pt(k), pt(k + 1), 0.29, red)
        g.strut(pt(k, 1.14), pt(k + 1, 1.14), 0.21, red)
        g.strut(pt(k), pt(k + 1, 1.14), 0.084, steel)
        g.strut(pt(k, 1.14), pt(k + 1), 0.063, steel)
        if (k % 2 === 0) g.strut(pt(k), [foot, 0, run(k)], 0.063, iron)
        if (s > 0 && k % 4 === 0 && Math.abs(k) <= 8) {
          const [a, y, v] = pt(k)
          g.strut([-a, y, v], [a, y, v], 0.14, steel)
        }
      }
      for (const end of [-1, 1]) {
        const at = run(end * 12)
        g.solid(foot, at, 0.72, 1.1, 2.4, 'metal')
        g.box(foot, 0.55, at, 0.72, 1.1, 1.1, 0x95877d)
        g.box(foot, 1.11, at, 0.8, 0.21, 1.16, iron)
        g.box(foot, 1.73, at, 0.42, 1.28, 0.57, red)
      }
    } else {
      for (const end of [-1, 1]) {
        const along = 22 * end + 5
        g.box(foot, 13.4, along, 0.86, 26.8, 1.07, red)
        g.solid(foot, along, 0.86, 1.07, 26.8, 'metal')
        g.box(foot, 1.1, along, 1.09, 2.2, 1.65, 0xac9f87)
        g.box(foot, 25.9, along, 1.14, 0.28, 1.32, white)
        g.surface = surface.beacon
        g.box(foot, 27.1, along, 0.32, 0.6, 0.36, 0xc96b36)
        g.surface = surface.metal
        if (s > 0) {
          g.box(0, 22.4, along, 20.45, 0.64, 0.78, red)
          g.box(0, 19.5, along, 20.45, 0.44, 0.77, red)
          for (let j = 0; j < 8; j++) {
            const l = j * 2.5 - 10
            g.strut([l, 19.5, along], [l + 2.5, 22.4, along], 0.14, red)
            g.strut([l, 22.4, along], [l + 2.5, 19.5, along], 0.09, steel)
          }
        }
        for (const wing of [-1, 1]) {
          const span = side === 3 && end < 0 && wing < 0 ? 11.83 : wing === end ? 28 : 21
          for (let j = 1; j <= 6; j++) {
            const run = (span * j) / 6
            const head = 20.5 + 0.81 * j,
              at = along + wing * run
            g.surface = surface.canvas
            g.strut([foot, head, along], [foot, 0.58, at], 0.075, 0xc2b59b)
            g.surface = surface.metal
            g.box(foot, 0.423, at, 0.39, 0.446, 0.63, iron)
            g.strut([foot, 0.58, at], [foot, 1.18, at - (wing * run * 0.6) / (head - 0.58)], 0.124, red)
          }
        }
      }
    }
    for (const along of [-51, 51]) {
      g.box(s * 9.4, 3.54, along, 0.19, 7.08, 0.21, iron)
      g.solid(s * 9.4, along, 0.19, 0.21, 7.08, 'metal')
    }
  }
  // Wayfinding is visible from both ends of a crossing.
  for (const dir of [-1, 1]) {
    g.box(0, 6.99, dir * 51, 19.1, 0.21, 0.23, iron, true)
    g.box(-dir * 4.3, 6.22, dir * 51, 8.2, 1.55, 0.18, 0x39464d, true)
    g.overhang(0, 6.35, dir * 51, 19.1, 1.68, 0.22)
    label(g, dir > 0 ? side : 16, -dir * 4.3, 6.22, dir * 51.104, 8, 1.42, dir < 0)
    g.surface = surface.light
    g.box(-dir * 4.3, 7.11, dir * 51.21, 7.84, 0.086, 0.14, 0xffd792, true)
    g.surface = surface.metal
  }
  g.surface = surface.render
}

// Small curved-arm lights outside the four lanes. Each column and the
// patch of light beneath it share an identity in the scenery solver.
function lamp(g: Batch, at: number, side: number, bulbs: ReturnType<typeof glints>) {
  const p = orbitalRoad(at, side * 10.45)
  if (roadEdge(p.x, p.z) < 1.9 || (Math.abs(p.x + 644) < 4 && Math.abs(p.z + 150) < 12)) return
  if (p.x > 639 && Math.abs(p.z + 78) < 10) return
  if ((p.x > 639 && p.z >= 115 && p.z <= 149) || (p.z > 639 && p.x > -148 && p.x < -104)) return
  g.frame(p.x, p.z, p.yaw - Math.PI / 2)
  const id = g.beginProp('pole')
  g.solid(0, 0, 0.24, 0.24, 7.45, 'metal')
  g.surface = surface.metal
  g.box(0, 0.39, 0, 0.25, 0.78, 0.26, 0x433e38)
  g.box(0, 3.64, 0, 0.132, 7.28, 0.14, 0x5d5c51)
  for (const [a, b, c, d] of [
    [0, 7.16, 0.52, 7.71],
    [0.52, 7.71, 1.26, 7.96],
    [1.26, 7.96, 2.4, 7.96],
  ]) {
    g.strut([0, b, side * a], [0, d, side * c], 0.076, 0x383b38)
  }
  insulators(g)
  g.box(0, 7.96, side * 2.61, 0.39, 0.19, 0.92, iron, true)
  g.surface = surface.light
  g.box(0, 7.84, side * 2.65, 0.35, 0.09, 0.78, 0xffbd66, true)
  bulbs.add(g.point(0, 7.76, side * 2.65), 0xffb467, id)
  g.pool(0, side * 2.8, 10.4, 12.3, 0xb56931)
  g.endProp()
  g.surface = surface.render
  return { p, id }
}

// Worker housing. Long galleries have projecting stairwells, cloth
// awnings and a small shop cut into a recessed ground floor.
function flats(
  g: Batch,
  rng: () => number,
  side: number,
  u: number,
  d: number,
  floors: number,
  w: number,
  front: boolean
) {
  const { x, z } = sectorPoint(side, u, d)
  const yaw = (side * Math.PI) / 2 + (front ? 0 : Math.PI)
  const h = floors * 3.2,
    paint = [0xd5b28a, 0x93a7aa, 0xd78b61, 0xafbabd][Math.floor(rng() * 4)]
  const finish = [0x86563d, 0x4c575c, 0x6a483d][Math.floor(rng() * 3)]
  const variant = Math.floor(rng() * 10)
  g.frame(x, z, yaw)
  g.pool(0, 0, w * 1.72, 31)
  g.solid(0, 0, w, 14, h + 3.45)
  g.box(0, 1.64, 0, w, 3.28, 14, 0x594e43)
  g.box(0, 3.31, 0, w + 1, 0.37, 15.2, finish, true)
  g.box(0, 3.45 + h / 2, 0, w, h, 14, 0x756d68)
  g.box(0, 3.61 + h, 0, w + 0.9, 0.47, 15, 0x615649)
  g.box(w * 0.2, h + 4.49, 0, w * 0.35, 1.72, 7.63, 0x514b44)
  g.box(w * 0.17, h + 7, 0, 0.13, 5.94, 0.13, iron)
  g.box(w * 0.17, h + 9.32, 0, 2.02, 0.092, 0.09, iron)
  for (let i = 0; i < 4; i++) {
    g.frame(x, z, yaw + (i * Math.PI) / 2)
    const length = i % 2 ? 14 : w,
      edge = (i % 2 ? w : 14) * 0.5
    const cols = Math.ceil(length / 20)
    for (let j = 0; j < cols; j++) {
      const a = length * ((j + 0.5) / cols - 0.5)
      const width = length / cols
      for (let k = 0; k < floors; k += 6) {
        const tile = facade((variant + j + i) % 10)
        const span = Math.min(floors - k, 6)
        tile[3] *= span / 6
        g.panel(a, 3.45 + (k + span * 0.5) * 3.2, edge + 0.035, width, span * 3.2, tile, paint)
      }
      if (i) continue
      g.surface = surface.shopfront
      g.panel(a, 1.57, edge + 0.073, width - 0.54, 2.93, shop(Math.floor(rng() * 15)))
      g.surface = surface.render
      g.box(a, 3.14, edge + 0.68, width - 0.36, 0.16, 1.63, finish, true)
      if (j % 2) continue
      for (let k = 0; k < floors; k++) {
        const y = k * 3.2 + 3.59
        g.box(a, y, edge + 0.71, 4.62, 0.16, 1.52, 0xc5ac88, true)
        g.box(a, y + 0.42, edge + 1.36, 4.64, 0.77, 0.15, finish)
        g.box(a, y + 0.95, edge + 1.39, 4.67, 0.091, 0.17, iron)
        if (rng() < 0.24) g.panel(a + 1.32, y + 0.58, edge + 1.483, 0.69, 1.04, flag)
      }
    }
  }
}

function corners(g: Batch, side: number, plots: number[]) {
  const rng = random(23058 + side * 123)
  const start = (side * orbitalLength) / 4 + bridgeOffset + corner
  const span = ((beltway - corner) * Math.PI) / 2
  // Different vegetation profiles on the four bends alternate woodland,
  // reeds and open sight lines over the estuary.
  for (let j = 0; j < 130; j++) {
    const along = start + span * rng()
    const offset = -89 + rng() * 192
    if (Math.abs(offset) < 14 || Math.abs(offset - (serviceRoad - beltway)) < 9) continue
    const p = orbitalRoad(along, offset)
    if (shoreDepth(p.x, p.z) > -5 || Math.abs(p.x - 525) < 6) continue
    if (rng() < [0.67, 0.31, 0.52, 0.36][side]) tree(g, rng, p.x, p.z, true)
    else {
      const h = 1.6 + rng() * 2.2
      g.frame(p.x, p.z, rng() * Math.PI)
      g.panel(0, h * 0.37, 0, h * 1.6, h * 0.86, foliage(1), 0x898649)
    }
  }
  for (let i = 0; i < 6200; i++) {
    const p = orbitalRoad(start + span * rng(), -103 + rng() * 230)
    const depth = shoreDepth(p.x, p.z)
    if (roadEdge(p.x, p.z) < 3.1 || depth > 2.9) continue
    const h = depth > -4 ? 0.96 + rng() * 0.49 : 0.25 + rng() * 0.45
    plots.push(p.x, p.z, h, rng() * 6.28)
  }
  for (let i = 0; i < 10; i++) {
    const p = orbitalRoad(start + (span * (i + 0.48)) / 10, -11.9)
    if (Math.abs(p.x - 525) < 8) continue
    g.frame(p.x, p.z, p.yaw - Math.PI / 2)
    g.beginProp('sign')
    g.solid(0, 0, 0.15, 0.15, 1.83, 'metal')
    g.box(0, 0.81, 0, 0.084, 1.62, 0.13, iron)
    g.box(0, 1.51, 0, 1.6, 0.68, 0.11, iron)
    g.surface = surface.light
    for (const sign of [-1, 1])
      for (const y of [-1, 1])
        g.strut([0, 1.51 + y * 0.23, sign * 0.057], [0.41, 1.51, sign * 0.057], 0.061, 0xffb03f)
    g.endProp()
    g.surface = surface.render
  }
}

export function beltwayScene(
  scene: T.Scene,
  material: T.Material,
  contacts: Batch,
  solids: Box[],
  plots: number[],
  vents: Vec[],
  overhangs?: T.Box3[]
) {
  const parcels: { mesh: T.Mesh; indoor: boolean }[] = []
  const update: District['update'] = []
  const { label, finish } = signs(scene)
  const bulbs = glints()
  const build =
    (indoor: boolean): Patch =>
    (name, paint, skin = material) => {
      const g = new Batch(contacts, solids, overhangs)
      paint(g)
      if (g.count) parcels.push({ mesh: g.emit(scene, skin, name), indoor })
    }
  const patch = build(false)
  const district: District = { scene, material, label, patch, auditorium: build(true), update }
  for (let side = 0; side < 4; side++) {
    for (const u of [-bridgeOffset, bridgeOffset])
      patch('Pod / ' + side + ' / ' + u, (g) => bridge(g, side, u, label))
    patch('Pădure / ' + side, (g) => corners(g, side, plots))
    const supports = new Map<number, WirePost>()
    for (const interval of [-720, -540, -360, -180, 0, 180, 360, 540])
      patch('Centura / ' + side + ' / ' + interval, (g) => {
        const from = Math.max(-corner - bridgeOffset, interval)
        const end = Math.min(interval + 180, orbitalLength / 4 - corner - bridgeOffset)
        for (let i = from + 15; i < end; i += 30) {
          const d = (side * orbitalLength) / 4 + bridgeOffset + i
          for (const s of [-1, 1]) {
            const post = lamp(g, d, s, bulbs)
            if (!post) continue
            const previous = supports.get(s)
            // The feed ends on either side of the illuminated circus arch.
            if (!previous || post.p.x < 639 || (previous.p.z + 78) * (post.p.z + 78) > 0)
              connection(g, previous, post)
            supports.set(s, post)
          }
        }
      })
  }
  patch('Termocentrala', (g) => {
    factory(g, -136, vents)
    factory(g, 66, vents)
  })
  for (const sign of [-1, 1])
    patch('Șantierul de nord / ' + sign, (g) => {
      for (const [u, h] of sign < 0
        ? [
            [-326, 49],
            [-251, 34],
          ]
        : [
            [255, 41],
            [334, 55],
          ])
        crane(g, u, h, u < 0 ? -0.19 : 0.31)
    })
  for (let side = 0; side < 4; side++) {
    const rng = random(4910 + side)
    for (const sign of [-1, 1])
      patch('Blocuri / ' + side + ' / ' + sign, (g) => {
        for (let i = 0; i < 3; i++) {
          const u = (244 + i * 51) * sign
          const d = side === 0 ? 598 : 586 + (rng() - 0.5) * 18
          flats(g, rng, side, u, d, 3 + Math.floor(rng() * 6), 36 + rng() * 7, false)
        }
      })
  }
  harbour(district)
  steelworks(district)
  airport(district)
  fairground(district)
  capital(district, contacts, solids, plots, overhangs)
  const enamel = finish()
  const lights = bulbs.finish(scene, 'Centura / iluminat', 7.4)
  return (time: number, camera: T.Camera, dusk: number, hour = 17 + time / 60, showSeconds?: number) => {
    const seated = showSeconds !== undefined
    const reach = scene.fog instanceof T.Fog ? scene.fog.far : 278
    enamel.visible = !seated && Math.max(Math.abs(camera.position.x), Math.abs(camera.position.z)) > 157
    lights(dusk, enamel.visible)
    // Every audience camera looks into the tent. The opaque canvas hides
    // both exterior geometry and its shadow casters for the entire show.
    for (const { mesh, indoor } of parcels) {
      if (seated && !indoor) {
        mesh.visible = false
        continue
      }
      const { center, radius } = mesh.geometry.boundingSphere!
      const dx = center.x - camera.position.x,
        dz = center.z - camera.position.z
      mesh.visible = dx * dx + dz * dz < (reach + radius) ** 2
    }
    for (const frame of update) frame(time, camera, dusk, hour, showSeconds)
  }
}

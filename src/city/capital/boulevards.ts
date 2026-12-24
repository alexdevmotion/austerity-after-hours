import type * as T from 'three'
import { landmarks, bonusSights, capitalAvenues, capitalLanes } from '../../outer-capital.ts'
import { type Point, type Pose } from '../../world.ts'
import type { District } from '../beltway.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import { connection, insulators, type WirePost } from '../power-lines.ts'
import { glints } from '../glints.ts'
import { site, face, bone, ivory, bronzeTrim } from './masonry.ts'
import { transitStops } from '../../transit-stops.ts'
import { shelter } from '../transit-shelter.ts'
import { forecourts } from './parvis.ts'
import { kerb } from './pavement.ts'
import type { Clearance } from './placement.ts'

const pole = 0x5d645e,
  metal = 0x383432,
  porcelain = 0xb6b1a3,
  iron = 0x27343a
const posts = [...Object.values(landmarks), ...Object.values(bonusSights)]
type Lights = ReturnType<typeof glints>

function reserved(p: Point, r: number) {
  return (
    (p.x > 934 - r && p.x < 970 + r && p.z > -126 - r && p.z < -54 + r) ||
    (p.x > 248 - r && p.x < 356 + r && p.z > 997 - r && p.z < 1092 + r) ||
    posts.some((s) => (p.x - s.x) ** 2 + (p.z - s.z) ** 2 < (r + 3.7) ** 2)
  )
}

function standard(g: Batch, p: Pose, light: Lights, twin: boolean) {
  face(g, p)
  const id = g.beginProp('pole')
  g.solid(0, 0, 0.24, 0.24, 7.61, 'metal')
  g.pool(0, 0, 1.72, 1.98)
  g.surface = surface.canvas
  g.box(0, 0.61, 0, 0.31, 1.22, 0.31, bone)
  g.surface = surface.enamel
  g.box(0, 4.27, 0, 0.149, 6.69, 0.162, pole)
  g.box(0, 6.52, 0, 0.24, 0.32, 0.28, iron)
  const beacon = twin ? 0xffbe6a : 0xffdd94
  if (twin)
    for (const s of [-1, 1]) {
      g.strut([0, 6.97, 0], [0.81 * s, 7.7, 0.67], 0.071, metal)
      g.strut([0.81 * s, 7.7, 0.67], [1.14 * s, 7.83, 1.94], 0.071, metal)
      g.box(1.13 * s, 7.88, 2.14, 0.43, 0.22, 1.04, iron, true)
      g.surface = surface.light
      g.box(1.13 * s, 7.74, 2.17, 0.39, 0.11, 0.86, beacon, true)
      light.add(g.point(1.13 * s, 7.61, 2.17), beacon, id)
      g.surface = surface.enamel
    }
  else {
    insulators(g)
    g.strut([0, 7.14, 0], [0, 7.94, 1.16], 0.065, metal)
    g.strut([0, 7.94, 1.16], [0, 8.07, 2.46], 0.065, metal)
    g.box(0, 8.03, 2.51, 0.48, 0.23, 1.24, pole, true)
    g.surface = surface.light
    g.box(0, 7.89, 2.53, 0.39, 0.1, 0.94, beacon, true)
    light.add(g.point(0, 7.81, 2.53), beacon, id)
  }
  g.pool(0, 3.54, 10.81, 12.41, 0xa65f30)
  g.surface = surface.canvas
  g.endProp()
  return id
}

type Span = { u: number; left: string; right: string }
// Catenary lives in the same prop field as its two supports, including
// the spans crossing a seam between patches. Keep a minimum 5.85 m gap.
function trolley(g: Batch, p: Pose, a: Span, b: Span) {
  face(g, p)
  g.surface = surface.canvas
  g.beginProp('pole', a.left, 'wire', [a.right])
  for (const s of [-1, 1]) {
    g.surface = surface.cable
    g.strut([a.u, 6.81, s * 10.67], [a.u, 6.34, s * 3.31], 0.021, metal)
    g.strut([a.u, 6.34, s * 3.31], [a.u, 6.34, 0], 0.021, metal)
    g.surface = surface.canvas
    for (const j of [2.67, 3.27]) g.box(a.u, 6.24, s * j, 0.22, 0.21, 0.23, porcelain)
  }
  g.endProp()
  g.beginProp('pole', a.left, 'wire', [a.right, b.left, b.right])
  g.surface = surface.cable
  for (const q of [-3.27, -2.67, 2.67, 3.27]) {
    const pt = (t: number): Vec => [a.u + (b.u - a.u) * t, 6.16 - 0.24 * Math.sin(t * Math.PI), q]
    for (let i = 0; i < 4; i++) g.strut(pt(i / 4), pt((i + 1) / 4), 0.024, metal)
  }
  g.endProp()
  g.surface = surface.canvas
}

function boulevard(d: District, material: T.Material, room: Clearance, side: number, lights: Lights) {
  for (const distance of capitalAvenues) {
    let last: Span | undefined
    const row = new Map<number, WirePost>()
    const twin = distance === 984
    for (const block of [-300, -100, 100, 300]) {
      if (distance <= 984)
        d.patch('Borduri / ' + side + ' / ' + distance + ' / ' + block, (g) =>
          kerb(g, site(side, block, distance))
        )
      d.patch(
        'Bulevard / iluminat ' + side + ' / ' + distance + ' / ' + block,
        (g) => {
          for (let i = 0; i < 5; i++) {
            const u = block + (i - 2) * 38
            let left = '',
              right = ''
            for (const s of [-1, 1]) {
              if (!twin && s !== (i % 2 ? 1 : -1)) continue
              const p = site(side, u, distance + s * 10.78, s === 1 ? 0 : Math.PI)
              if (reserved(p, 1) || !room(p, 1.42)) continue
              const id = standard(g, p, lights, twin)
              if (!twin) {
                const next = { p, id }
                connection(g, row.get(s), next)
                row.set(s, next)
              }
              if (s === 1) right = id
              else left = id
            }
            if (!twin || !left || !right) continue
            const next = { u, left, right }
            if (last && u - last.u < 85) trolley(g, site(side, 0, distance), last, next)
            last = next
          }
        },
        material
      )
    }
  }
  for (const u of capitalLanes) {
    d.patch(
      'Strada / ' + side + ' / ' + u,
      (g) => {
        const end = u === 0 ? 957 : 1171
        const row = new Map<number, WirePost>()
        for (let m = 859; m < end; m += 34) {
          if (Math.abs(m - 984) < 18) continue
          const s = (m - 859) % 68 ? 1 : -1
          const p = site(side, u + s * 10.87, m, (-s * Math.PI) / 2)
          if (reserved(p, 1) || !room(p, 1.47)) continue
          const next = { p, id: standard(g, p, lights, false) }
          connection(g, row.get(s), next)
          row.set(s, next)
        }
      },
      material
    )
  }
}

function bridges(d: District, material: T.Material, side: number, lights: Lights) {
  for (const u of side === 0 ? [-200, 0, 200] : [-200, 200]) {
    d.patch(
      'Canal / ' + side + ' / ' + u,
      (g) => {
        const p = site(side, u, 768)
        face(g, p)
        for (const s of [-1, 1]) {
          const x = s * 10.22
          for (let j = -4; j <= 4; j++) {
            g.beginProp('rail')
            const z = j * 8
            g.solid(x, z, 0.29, 7.97, 1.14, 'metal')
            g.surface = surface.canvas
            g.box(x, 0.97, z, 0.21, 0.12, 8.01, pole)
            g.box(x, 0.22, z, 0.23, 0.14, 8.01, iron)
            for (let k = 0; k < 8; k++) {
              const v = z + k - 3.52
              g.strut([x, 0.24, v - 0.45], [x, 0.97, v + 0.45], 0.04, pole)
              g.strut([x, 0.24, v + 0.45], [x, 0.97, v - 0.45], 0.04, pole)
              if (k % 2 === 0) g.box(x, 0.54, v - 0.44, 0.15, 1.07, 0.15, metal)
            }
            g.endProp()
          }
          for (const z of [-35.81, 0, 35.81]) {
            const id = g.beginProp('pole')
            g.solid(x, z, 0.81, 0.82, 3.28, 'metal')
            g.box(x, 0.84, z, 0.76, 1.68, 0.74, ivory)
            g.box(x, 1.69, z, 0.91, 0.17, 0.89, bronzeTrim)
            g.box(x, 2.27, z, 0.27, 1.19, 0.28, iron)
            g.box(x, 3.22, z, 0.59, 0.19, 0.59, iron)
            g.surface = surface.light
            g.box(x, 2.97, z, 0.45, 0.5, 0.47, 0xffcb81)
            lights.add(g.point(x - s * 0.22, 2.97, z), 0xfac074, id)
            g.pool(x - s * 0.71, z, 4.74, 4.86, 0xb57442)
            g.endProp()
            g.surface = surface.canvas
          }
          g.box(s * 10.31, 0.087, 0, 0.67, 0.17, 72.5, bone)
        }
      },
      material
    )
  }
}

export function boulevards(d: District, material: T.Material, room: Clearance) {
  const lamps = glints()
  for (const p of transitStops) if (p.key !== 'afi') d.patch('ITB / ' + p.name, (g) => shelter(g, p), material)
  for (let side = 0; side < 4; side++) {
    boulevard(d, material, room, side, lamps)
    bridges(d, material, side, lamps)
  }
  forecourts(d, material, room, lamps)
  const glow = lamps.finish(d.scene, 'Bulevarde / felinare', 7.9)
  d.update.push((_, camera, dusk, _hour, showSeconds) =>
    glow(
      dusk,
      showSeconds === undefined && Math.max(Math.abs(camera.position.x), Math.abs(camera.position.z)) > 516
    )
  )
}

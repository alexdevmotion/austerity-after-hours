import * as T from 'three'
import { penumbra, type Tile } from './atlas.ts'
import { Batch, surface, tagProp } from './batch.ts'
import { makeWeatheredMaterial } from './surfaces.ts'
import { concessionSheet } from './underground-print.ts'
import { press, video } from './underground-media.ts'
import { crate } from './underground-caches.ts'
import { power, rally, taxi } from './underground-street.ts'
import type { Stand } from '../plan/districts.ts'
import type { Point } from '../world.ts'

const stands = { press, power, video, taxi, rally }
const round: Tile = [0, 0, 4096, 4096]

// Tight cores and a long fall-off from the tubes, independent of the
// directional shadows already projected by the city's lighting pass.
function tubes() {
  const mask = document.createElement('canvas')
  mask.width = mask.height = 96
  const g = mask.getContext('2d')!
  const falloff = g.createRadialGradient(48, 48, 0, 48, 48, 48)
  for (const [i, alpha] of ['cf', '78', '40', '23', '13', '0a', '05', '02', '00'].entries())
    falloff.addColorStop(i / 8, '#ffffff' + alpha)
  g.fillStyle = falloff
  g.fillRect(0, 0, 96, 96)
  return new T.CanvasTexture(mask)
}

/** Street stalls and retrievable cassettes share the city's weathering shader.
 * All coordinates are in metres from the footprint centre, +Z faces the street. */
export function underground(scene: T.Scene, sites: readonly Stand[]) {
  const labels = sites.filter((site) => site.kind === 'cache').map((site) => site.label)
  const material = makeWeatheredMaterial(concessionSheet(labels))
  const drop = new T.MeshBasicMaterial({
    map: penumbra(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  })
  const evening = new T.Color(0xa6a6e2)
  const radiance = tubes()
  let reel = 0
  const parts = sites.map((site) => {
    const { x, z, yaw, kind, id } = site
    const group = new T.Group()
    group.name = 'Planul cincinal · ' + site.label
    group.position.set(x, 0, z)
    group.rotation.y = yaw
    scene.add(group)
    const shade = new Batch()
    const body = new Batch(shade),
      trim = new Batch(),
      motion = new Batch(),
      state = new Batch()
    trim.surface = surface.canvas
    const glow = new Batch()
    const pool = new Batch(glow)
    const light = drop.clone()
    light.map = radiance
    light.side = T.DoubleSide
    light.blending = T.AdditiveBlending
    const stand = kind === 'cache' ? null : stands[kind](body, trim, motion, state)
    if (stand) {
      body.pool(0, 0.172, 4.274, 2.426)
      body.pool(0, -0.343, 3.456, 1.773)
      const power = kind === 'power'
      for (const [x, y, z] of stand.glow) {
        const side = (power || kind === 'video') && Math.abs(x) > 0.9
        glow.panel(x, y, z, side ? 0.794 : 1.26, side ? 2.45 : 0.941, round, power ? 0x999999 : 0xffffff)
      }
      pool.pool(0, 1.129, power ? 8.7 : 4.74, power ? 8.3 : 3.417, 0x9c9c9c)
      if (power) pool.pool(0, 3.25, 14.81, 12.204, 0xa8eaff)
    } else {
      crate(body, reel++)
      body.pool(0, 0, 1.1, 0.884)
      glow.panel(0, 0.364, 0.13, 0.799, 0.547, round)
      pool.pool(0, 0.093, 1.29, 1.197, 0xcacaca)
    }
    function fixed(batch: Batch, label: string) {
      const mesh = batch.emit(group, material, label)
      // The material projects grain by world axis using the incoming normal.
      mesh.geometry.rotateY(yaw)
      mesh.rotation.y = -yaw
      return mesh
    }
    const shell = fixed(body, site.label)
    const rig = stand && {
      ...stand,
      detail: fixed(trim, 'Accesorii'),
      on: fixed(state, 'În funcțiune'),
      mechanism: motion.emit(group, material, 'Mecanism'),
    }
    if (rig) rig.on.castShadow = rig.mechanism.castShadow = false
    const shadow = shade.emit(group, drop, 'Umbră')
    const gleam = glow.emit(group, light, 'Reflexe')
    if (rig) {
      const key = 'job:' + id
      tagProp(shell, key)
      tagProp(rig.detail, key)
      // The moving parts use the original upright pivots while powered.
      for (const mesh of [rig.mechanism, rig.on, shadow, gleam]) tagProp(mesh, key, 'hide')
    }
    return (t: number, p: Point, done: ReadonlySet<string>, active: string | null, dusk: number) => {
      const distance2 = (x - p.x) ** 2 + (z - p.z) ** 2
      const completed = done.has(id)
      group.visible = rig ? distance2 < 144 ** 2 : !completed && distance2 < 48 ** 2
      if (!group.visible) return
      const nearby = distance2 < 11 ** 2
      if (!rig) {
        gleam.visible = nearby
        if (nearby) {
          light.color.setHex(0xff9f48)
          light.opacity = (1 - distance2 / 121) * (0.38 + 0.26 * Math.sin(t * 4.4 + x))
        }
        return
      }
      const running = active === id
      const onNow = kind === 'taxi' ? running : completed || (running && kind !== 'power')
      rig.on.visible = onNow
      rig.detail.visible = distance2 < 46 ** 2
      rig.mechanism.visible = gleam.visible = distance2 < 68 ** 2
      if (!gleam.visible) return
      rig.pose(rig.mechanism, t, running, onNow, nearby)
      const grid = kind === 'power'
      const color = grid && !onNow ? 0xf55c33 : kind === 'rally' && onNow ? 0x44f299 : rig.color
      light.color.setHex(color)
      const strength = grid ? (onNow ? 0.78 : 0.09) : running ? 0.37 : nearby ? 0.234 : 0.132
      light.opacity = strength * (0.65 + 0.65 * dusk) * (0.94 + 0.05 * Math.sin(t * 6.4 + z))
    }
  })
  return {
    update(time: number, player: Point, completed: ReadonlySet<string>, active: string | null, dusk = 0) {
      material.color.setHex(0xffffff).lerp(evening, dusk)
      for (const draw of parts) draw(time, player, completed, active, dusk)
    },
  }
}

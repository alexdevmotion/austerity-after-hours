import * as T from 'three'
import { sunbathers } from './sunbathers.ts'
import { Batch, surface } from '../../city/batch.ts'
import { makePerson } from '../../models/people.ts'
import { coast } from '../../litoral.ts'
import type { Simulation } from '../../simulation.ts'
import type { Point } from '../../world.ts'
import { distance } from '../../world.ts'
import type { Block } from '../life/craft.ts'
import { stepTime, choreography, type Dance } from '../../litoral/ring.ts'
import { garden, landscape } from './checkmate.ts'
import { court, matchShot } from './court.ts'
import { waterline } from './waterline.ts'
import { approach } from './bridges.ts'
import { atlasInk } from '../ink.ts'

type Model = ReturnType<typeof makePerson>

function tag(scene: T.Scene, city: Block) {
  const root = new T.Group()
  root.name = 'Forum • 208'
  root.position.set(coast.key.x, 0.037, coast.key.z)
  root.rotation.y = 0.285
  scene.add(root)
  const g = new Batch()
  g.surface = surface.wood
  g.box(-0.048, 0.024, 0, 0.259, 0.041, 0.134, 0x852d18, true)
  g.box(-0.048, 0.045, 0, 0.226, 0.003, 0.111, 0xdaa32f, true)
  g.box(-0.048, 0.0474, 0, 0.214, 0.003, 0.102, 0x1b6f77, true)
  g.surface = surface.metal
  const gold = 0xf2bc43
  g.box(0.274, 0.018, 0.012, 0.191, 0.014, 0.026, gold)
  for (const x of [0.293, 0.312, 0.338, 0.357])
    g.box(x, 0.018, 0.034, 0.012, 0.014, 0.021 + Math.sin(61 * x) * 0.014, gold)
  const ring = (x: number, y: number, r: number, c: number) => {
    for (let i = 0; i < 20; i++) {
      const t = Math.PI * 0.1 * i,
        u = t + Math.PI * 0.1
      g.strut([x + r * Math.cos(t), y, r * Math.sin(t)], [x + r * Math.cos(u), y, r * Math.sin(u)], 0.01, c)
    }
  }
  ring(0.121, 0.034, 0.072, 0xe8ce97)
  ring(0.179, 0.018, 0.033, gold)
  g.emit(root, city.material, 'Forum · Cheie')
  const stock = document.createElement('canvas')
  stock.width = 512
  stock.height = 224
  const c = atlasInk(stock)
  c.fillStyle = '#ffdf89'
  c.textAlign = 'center'
  c.font = '900 62px Barlow, sans-serif'
  c.fillText('H O T E L    F O R U M', 256, 62, 457)
  c.font = '900 143px Barlow, sans-serif'
  c.fillText('208', 256, 199)
  const label = new T.Mesh(
    new T.PlaneGeometry(0.2, 0.089),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(stock), transparent: true })
  )
  label.position.set(-0.048, 0.05, 0)
  label.rotation.x = -Math.PI * 0.5
  root.add(label)
  const halo = new T.Mesh(
    new T.RingGeometry(0.414, 0.438, 40).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xffe26b, transparent: true, opacity: 0.84, depthWrite: false })
  )
  halo.position.x = 0.074
  root.add(halo)
  const glint = new T.Mesh(
    new T.OctahedronGeometry(0.043),
    new T.MeshBasicMaterial({ color: new T.Color(4.5, 2.4, 0.78) })
  )
  glint.position.x = 0.19
  root.add(glint)
  return (g: Simulation) => {
    root.visible = !g.pocket.book.hotelKey && distance(g.player, coast.key) < 49
    if (!root.visible) return
    const pulse = 1 + 0.09 * Math.sin(g.time * 3.4)
    halo.visible = glint.visible = g.life.panel !== 'lostKey'
    halo.scale.setScalar(pulse)
    glint.position.y = 0.36 + 0.14 * Math.sin(g.time * 2.7)
    glint.scale.set(0.74, 1.56 * pulse, 0.74)
    glint.rotation.y = g.time * 1.9
  }
}

const floor = [
  [-2.31, -0.534, 0.114],
  [2.25, -0.46, -0.13],
  [-4.32, 0.2, 0.624],
  [4.12, -0.2, -0.63],
  [-1.218, -2.61, 0.3],
  [1.317, -2.51, -0.14],
  [-3.61, -2.99, 0.471],
  [3.55, -3.22, -0.44],
  [-3.82, 3.83, -1.62],
  [3.44, 4.35, 1.28],
]
function ringScene(scene: T.Scene) {
  const crowd: Model[] = []
  const { x, z } = coast.dance
  return (cam: T.PerspectiveCamera, hero: Model, time: number, hour: number, dance?: Dance) => {
    const open = !!dance || (hour > 17.88 && hour < 22.02) || (hour >= 13 && hour <= 15.04)
    const live = distance(cam.position, coast.dance) < 55 && open
    if (!live) {
      for (const m of crowd) m.root.visible = false
      return
    }
    const t = dance?.time ?? time,
      beat = t / stepTime,
      phase = beat % 1
    const cue = choreography.find((n) => n.beat === Math.floor(beat))
    const motion = Math.sin(Math.PI * phase) ** 2
    for (let i = 0; i < floor.length + Number(!!dance); i++) {
      const lead = i === floor.length
      const [dx, dz, turn] = lead ? [0, 1.03, 0] : floor[i]
      let m = lead ? hero : crowd[i]
      if (!m) {
        m = crowd[i] = makePerson('citizen', (i * 3 + 2) % 8, 'turist')
        m.root.name = 'Disco Ring / ' + (i + 1)
        scene.add(m.root)
      }
      const next = !!cue && Math.floor(beat) === cue.beat
      const stepHit = dance && dance.lane >= 0 && t - dance.flash <= stepTime && dance.message !== 'Miss'
      const dir =
        lead && dance && stepHit ? dance.lane : next ? cue.lane : Math.floor(beat * 0.5 + (i % 2)) % 2 ? 0 : 3
      const facing = Math.PI + turn
      const move = lead && stepHit ? Math.sin((Math.PI * (t - dance!.flash)) / stepTime) ** 2 : motion
      const u = (dir === 3 ? 0.145 : dir === 0 ? -0.145 : 0) * move,
        v = (dir === 1 ? -0.112 : dir === 2 ? 0.112 : 0) * move
      m.root.visible = true
      m.root.rotation.set(0, facing, 0)
      m.root.position.set(
        x + dx + Math.cos(facing) * u + Math.sin(facing) * v,
        0.053,
        z + dz - Math.sin(facing) * u + Math.cos(facing) * v
      )
      const cycle = lead && stepHit ? (t - dance!.flash) / stepTime : phase
      m.animate(time + i * 0.729, 0, true, false, 0, {
        wardrobe: lead ? 'vacanta' : undefined,
        disco: { direction: dir as 0 | 1 | 2 | 3, phase: cycle },
      })
    }
  }
}
function danceShot(cam: T.PerspectiveCamera, d: Dance) {
  const { x, z } = coast.dance
  const push = Math.sin((d.time * Math.PI) / 7.5)
  const swing = Math.sin(((d.time - 2.14) * Math.PI) / 9.41)
  cam.position.set(x + 1.328 * swing, 1.435 + 0.171 * push, z + 5.96 - 0.366 * push)
  cam.lookAt(x, 1.32, z + 1.11)
  cam.fov = 41 + Math.max(0, 0.8 - cam.aspect) * 23
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}

const wide = (p: Point, cam: T.PerspectiveCamera, eye: number[], height: number, fov: number) => {
  cam.position.set(p.x + eye[0], eye[1], p.z + eye[2])
  cam.lookAt(p.x, height, p.z)
  cam.fov = fov
  cam.rotateY(-Math.atan(Math.tan((Math.PI * fov) / 360) * Math.max(1.05, Math.min(2, cam.aspect)) * 0.37))
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
export function activityCamera(g: Simulation, cam: T.PerspectiveCamera, hero: Model) {
  const h = g.life.holiday,
    p = g.life.panel
  if (h.chess) {
    hero.root.visible = false
    landscape(cam)
  } else if (h.match) matchShot(cam, h.match)
  else if (h.disc) danceShot(cam, h.disc)
  else if (p === 'board' || p === 'beach' || p === 'discoteca') {
    hero.root.visible = false
    if (p === 'board') wide(coast.chess, cam, [-3.66, 6.41, 7.16], 0.24, 52)
    if (p === 'beach') wide(coast.court, cam, [-8.23, 2.11, 9.12], 1.47, 44)
    if (p === 'discoteca') wide(coast.dance, cam, [-5.601, 1.75, 4.63], 1.49, 49)
  }
}

export function resortScenes(scene: T.Scene, city: Block) {
  const water = waterline(scene, city)
  const north = approach(scene, city, true),
    west = approach(scene, city, false)
  const sun = sunbathers(scene),
    courts = court(scene, city),
    disco = ringScene(scene),
    key = tag(scene, city)
  let board: ReturnType<typeof garden> | undefined
  return (g: Simulation, cam: T.PerspectiveCamera, hero: Model) => {
    north(cam.position)
    west(cam.position)
    water(g, cam)
    const h = g.life.holiday,
      time = g.time + h.time
    if (!board && distance(cam.position, coast.chess) < 104) board = garden(scene, city.material)
    board?.(cam, h.chess)
    sun(cam, time)
    key(g)
    courts(cam, hero, time, h.match)
    disco(cam, hero, time, g.life.hour, h.disc)
  }
}

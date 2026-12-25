import * as T from 'three'
import { Batch, surface } from '../../city/batch.ts'
import { lathe } from '../../city/litoral/shape.ts'
import { makePerson } from '../../models/people.ts'
import { swell } from '../../litoral/waters.ts'
import { clamp } from '../../world.ts'
import type { Simulation } from '../../simulation.ts'
import type { Block } from '../life/craft.ts'
import { boatFrame, rowingBoat } from './rowboat.ts'
import { waterWake } from './wake.ts'

type Character = ReturnType<typeof makePerson>

export function waterPosture(root: T.Group, g: Simulation) {
  const w = g.life.aquatics
  const a = g.hero
  if (w.boat) {
    const mount = boatFrame(g)
    root.position.set(mount.x, mount.y, mount.z)
    root.rotation.copy(mount.rotation)
    return { row: w.row }
  }
  const y = swell(a.x, a.z, w.time, w.sea)
  root.position.set(a.x, 0.006 + (y - 0.006) * w.blend - w.under, a.z)
  return { swim: { phase: w.phase, effort: w.effort, fast: w.fast, immersion: w.blend } }
}

function buoy(scene: T.Group, material: T.Material, red: boolean) {
  const b = new Batch()
  b.surface = surface.canvas
  const skin = red ? 0xe63c20 : 0xffbd19
  lathe(
    b,
    0,
    0,
    [
      [-0.23, 0.089],
      [-0.127, 0.254],
      [0.036, 0.283],
      [0.11, 0.26],
      [0.18, 0.196],
      [0.196, 0.08],
    ],
    skin,
    18
  )
  lathe(
    b,
    0,
    0,
    [
      [0.068, 0.28],
      [0.086, 0.278],
      [0.142, 0.251],
      [0.149, 0.236],
    ],
    0xffedc4,
    18
  )
  lathe(
    b,
    0,
    0,
    [
      [0.151, 0.089],
      [0.335, 0.084],
      [0.358, 0.045],
      [0.376, 0],
    ],
    skin,
    12
  )
  b.surface = surface.metal
  lathe(
    b,
    0,
    0,
    [
      [0.241, 0.014],
      [0.958, 0.014],
    ],
    0x262d30,
    8
  )
  b.surface = surface.canvas
  lathe(
    b,
    0,
    0,
    [
      [0.404, 0.083],
      [0.461, 0.048],
      [0.474, 0],
    ],
    0xdab065,
    12
  )
  for (let i = 0; i < 6; i++) {
    const k = i * 0.065,
      t = (i + 1) * 0.065
    const x = (d: number) => 0.054 * Math.sin(13 * d)
    b.quad([k, 0.72, x(k)], [t, 0.72, x(t)], [t, 0.941, x(t)], [k, 0.941, x(k)], i === 0 ? 0xffffeb : skin)
  }
  return b.emit(scene, material, 'Geamandură')
}

function course(scene: T.Scene, material: T.Material) {
  const root = new T.Group()
  root.name = 'Probele nautice'
  scene.add(root)
  const pair = [buoy(root, material, false), buoy(root, material, true)]
  const previews = pair.map((p) => p.clone())
  root.add(...previews)
  const mark = (model: T.Object3D, x: number, z: number, yaw: number, g: Simulation) => {
    const w = g.life.aquatics
    model.position.set(x, swell(x, z, w.time, w.sea), z)
    model.rotation.set(0.072 * Math.sin(w.time + x), yaw, 0.083 * Math.sin(w.time * 1.52 + z))
  }
  const blink = new T.Mesh(
    new T.OctahedronGeometry(0.245, 0),
    new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.47, 0.05), toneMapped: false })
  )
  root.add(blink)
  return (g: Simulation) => {
    const w = g.life.aquatics,
      c = w.course
    root.visible = !!(c && w.mark)
    if (!root.visible || !c) return
    for (const next of [0, 1]) {
      const i = w.index + next
      const n = c.marks[i],
        prev = c.marks[i - 1] ?? c.start
      const models = next ? previews : pair
      for (let j = 0; j < 2; j++) {
        const mesh = models[j]
        mesh.visible = !!n
        if (!n) continue
        const yaw = Math.atan2(prev.x - n.x, prev.z - n.z)
        const d = (j ? 1 : -1) * c.radius * 0.87
        mark(mesh, n.x + Math.cos(yaw) * d, n.z - Math.sin(yaw) * d, 0, g)
        mesh.scale.setScalar((next ? 0.82 : 1) * (w.boat ? 1.49 : 0.89))
      }
    }
    const n = w.mark!
    blink.position.set(n.x, 2.52 + 0.182 * Math.sin(w.time * 3.4), n.z)
    blink.scale.set(0.91, 1.88, 0.91)
    blink.rotation.y = w.time
  }
}

function limitLine(scene: T.Scene, material: T.Material) {
  const b = new Batch()
  b.surface = surface.canvas
  lathe(
    b,
    0,
    0,
    [
      [-0.38, 0.05],
      [-0.21, 0.2],
      [0, 0.269],
      [0.17, 0.179],
      [0.195, 0],
    ],
    0xc12911
  )
  lathe(
    b,
    0,
    0,
    [
      [0.008, 0.27],
      [0.1, 0.23],
    ],
    0xf8dfb8
  )
  b.surface = surface.light
  lathe(
    b,
    0,
    0,
    [
      [0.17, 0.038],
      [0.24, 0.037],
      [0.256, 0],
    ],
    0xe84a16
  )
  const temp = b.emit(new T.Group(), material, 'Salvamar')
  const anchors: number[][] = []
  for (let i = 0; i <= 26; i++) anchors.push([1273, 636 + (509 * i) / 26])
  for (let i = 1; i <= 9; i++) for (const z of [636, 1145]) anchors.push([1273 - 20 * i, z])
  const floats = new T.InstancedMesh(temp.geometry, temp.material, anchors.length)
  floats.name = 'Linia roșie · Salvamar'
  floats.frustumCulled = false
  scene.add(floats)
  const m = new T.Matrix4()
  return (cam: T.PerspectiveCamera, t: number) => {
    floats.visible = cam.position.x > 864 && cam.position.z > 480
    if (!floats.visible) return
    floats.count = 0
    for (const [x, z] of anchors) {
      if ((x - cam.position.x) ** 2 + (z - cam.position.z) ** 2 > 219 ** 2) continue
      floats.setMatrixAt(floats.count++, m.makeTranslation(x, swell(x, z, t), z))
    }
    floats.instanceMatrix.needsUpdate = true
  }
}

function swimmers(scene: T.Scene) {
  const people: (Character | undefined)[] = []
  const lanes = [
    [1111, 951, 9, 2],
    [1116, 987, 12, 3],
    [1117, 766, 7, 3],
    [1119, 812, 9, 2],
    [1110, 882, 8, 2],
    [1117, 890, 15, 3],
    [1128, 924, 16, 2],
    [1115, 740, 11, 2],
    [1116, 1044, 9, 3],
    [1120, 1051, 14, 2],
  ]
  const pool = new T.Group()
  pool.name = 'La scăldat'
  scene.add(pool)
  return (g: Simulation, cam: T.PerspectiveCamera) => {
    const t = g.life.aquatics.time
    pool.visible = cam.position.x > 998 && cam.position.z > 610 && g.life.hour >= 5.74 && g.life.hour < 21.1
    if (!pool.visible) return
    for (let i = 0; i < people.length; i++) if (people[i]) people[i]!.root.visible = false
    let count = 0
    for (const [cx, cz, d, id] of lanes) {
      if ((cx - cam.position.x) ** 2 + (cz - cam.position.z) ** 2 > 67 ** 2 || count === 5) continue
      const r = t * 0.106 + (cx + cz) * 0.44
      const x = cx + d * Math.sin(r) * 0.477,
        z = cz + d * Math.cos(r)
      const dx = x - g.player.x,
        dz = z - g.player.z
      const dist = Math.hypot(dx, dz)
      const giveWay = clamp(4.6 - dist, 0, 4.6) / Math.max(dist, 0.05)
      const j = count++ * 2 + id - 2
      let hero = people[j]
      if (!hero) {
        hero = people[j] = makePerson('citizen', id, 'turist')
        pool.add(hero.root)
      }
      hero.root.visible = true
      const u = x + giveWay * dx,
        v = z + giveWay * dz
      hero.root.position.set(u, swell(u, v, t), v)
      hero.root.rotation.set(0, Math.atan2(-0.477 * Math.cos(r), Math.sin(r)), 0)
      const phase = (t * 0.63 + 0.44 * d) % 1
      hero.animate(t, 1.04, false, false, 0, { swim: { phase, effort: 0.69, immersion: 1 } })
    }
  }
}

export function waterline(scene: T.Scene, city: Block) {
  const limits = limitLine(scene, city.material),
    crowd = swimmers(scene)
  let boat: ReturnType<typeof rowingBoat> | undefined,
    markers: ReturnType<typeof course> | undefined,
    foam: ReturnType<typeof waterWake> | undefined
  return (g: Simulation, cam: T.PerspectiveCamera) => {
    const w = g.life.aquatics
    if (w.active) {
      if (w.boat) boat ??= rowingBoat(scene, city.material)
      if (w.trial) markers ??= course(scene, city.material)
      foam ??= waterWake(scene)
    }
    boat?.(g)
    markers?.(g)
    foam?.(g)
    limits(cam, w.time)
    crowd(g, cam)
  }
}

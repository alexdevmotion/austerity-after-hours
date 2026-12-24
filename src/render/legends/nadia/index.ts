import * as T from 'three'
import type { Simulation } from '../../../simulation.ts'
import { apparatus, beam, door, hall, inside, mats } from '../../../legends/nadia/places.ts'
import type { Box } from '../../../world.ts'
import type { LegendView, Stage } from '../view.ts'
import { dust, glassWall, shade } from './air.ts'
import { gear } from './apparatus.ts'
import { troupe, type Cast } from './cast.ts'
import { Craft } from './craft.ts'
import { director } from './director.ts'
import { eaves, glazing, hallLight, hallMaterial } from './light.ts'
import { plantForest, type Flora } from '../../flora/index.ts'
import { annex, benches, mosaicSheet, outside, streetMaterial, trees } from './outside.ts'
import { boardCase, digits, hang, printSheet } from './prints.ts'
import { parquet, room } from './room.ts'
import { strip } from './strip.ts'

/** Walls first, then everything a person would walk into. */
function obstacles(): Box[] {
  const { x, z, w, d } = hall
  const l = x - w / 2,
    r = x + w / 2,
    n = z - d / 2,
    s = z + d / 2
  const wall = (x: number, z: number, w: number, d: number): Box => ({ x, z, w, d, height: 11, kind: 'concrete' })
  const north = door.z - door.w / 2,
    south = door.z + door.w / 2
  const list = [
    wall(x, n, w, 0.9),
    wall(x, s, w, 0.6),
    wall(r, z, 0.6, d),
    wall(l, (n + north) / 2, 0.6, north - n),
    wall(l, (s + south) / 2, 0.6, s - south),
  ]
  const thing = (o: { x: number; z: number; w: number; d: number }, height: number, kind = 'wood') =>
    list.push({ ...o, height, kind })
  thing({ x: beam.x, z: beam.z, w: beam.half * 2, d: 0.34 }, beam.top)
  thing({ ...apparatus.bars, w: 1.9, d: 2.8 }, 2.4, 'metal')
  thing(apparatus.vault, 1.25)
  thing(apparatus.chalk, 0.84, 'metal')
  thing(apparatus.piano, 1.05)
  thing({ ...apparatus.judges, z: apparatus.judges.z - 0.3, d: 1.5 }, 0.8)
  thing(apparatus.ribbons, 1.6)
  thing(apparatus.benches, 0.5)
  thing(annex, annex.h, 'concrete')
  for (const o of benches) thing(o, 0.45)
  for (const o of trees) thing({ x: o.x, z: o.z, w: 0.3, d: 0.3 }, 3)
  thing({ x: 1096, z: -284.1, w: 1.5, d: 0.7 }, 1.1)
  thing({ x: 1107.2, z: -292.6, w: 0.34, d: 0.34 }, 0.3, 'metal')
  return list
}

/** The sun is only allowed in between the piers. */
function screens() {
  const { x, z, w, d } = hall
  const l = x - w / 2,
    n = z - d / 2
  const boxes: [number, number, number, number, number, number][] = [
    [x, eaves + 0.75, z, w + 0.6, 0.9, d + 0.6],
    [x, 0.5, glazing.z, w, 1.0, 0.3],
    [x, (glazing.head + eaves + 0.6) / 2, glazing.z, w, eaves + 0.6 - glazing.head, 0.3],
    [x + w / 2, 5, z, 0.4, 10.2, d],
    [x, 3.6, z + d / 2, w, 7.2, 0.4],
    [l + 0.28, 5, (n + door.z - door.w / 2) / 2, 0.3, 10.2, door.z - door.w / 2 - n],
    [l + 0.28, 5, (z + d / 2 + door.z + door.w / 2) / 2, 0.3, 10.2, z + d / 2 - door.z - door.w / 2],
    [l + 0.28, 6.6, door.z, 0.3, 7.6, door.w],
    [l - 1.9, 3.38, door.z, 4.1, 0.2, 14.6],
    [annex.x, annex.h / 2, annex.z, annex.w, annex.h, annex.d],
  ]
  for (let i = 1; i < glazing.bays; i++)
    boxes.push([glazing.x0 + i * glazing.bay, 5, glazing.z, glazing.pier * 2 - 0.05, 10, 0.3])
  for (const s of [-1, 1]) boxes.push([x + s * (w / 2 - 0.55), 5, glazing.z, 0.7, 10, 0.3])
  return boxes
}

export function nadiaView({ scene, quality }: Stage): LegendView {
  const root = new T.Group()
  root.name = 'Sala de gimnastică'
  root.visible = false
  scene.add(root)
  const interior = new T.Group()
  root.add(interior)
  const light = hallLight()
  let sun: T.DirectionalLight | undefined, hemi: T.HemisphereLight | undefined
  for (const o of scene.children) {
    if (o instanceof T.HemisphereLight) hemi ??= o
    if (o instanceof T.DirectionalLight) sun ??= o
  }

  function* construction() {
    const joinery = hallMaterial(light, 'joinery')
    const add = (c: Craft, m: T.Material, name: string, cast: boolean) => {
      const mesh = new T.Mesh(c.build(name), m)
      mesh.name = 'Sala de gimnastică · ' + name
      mesh.receiveShadow = true
      mesh.castShadow = cast
      interior.add(mesh)
      return mesh
    }
    root.add(shade(screens()), glassWall(light))
    yield
    const street = new Craft()
    outside(street)
    const front = new T.Mesh(street.build('fațadă'), streetMaterial(light, mosaicSheet()))
    front.name = 'Sala de gimnastică · fațadă'
    // The plain boxes above cast for it: its thin sashes would only crawl.
    front.receiveShadow = true
    root.add(front)
    yield
    flora = yield* plantForest(root, trees, 'Sala de gimnastică · curte')
    const shell = new Craft(),
      paper = new Craft()
    room(shell)
    hang(paper, shell)
    boardCase(shell, paper)
    add(shell, joinery, 'pereți', false)
    yield
    const kit = new Craft()
    gear(kit)
    add(kit, joinery, 'aparate', true)
    yield
    const boards = new Craft()
    parquet(boards, [
      { x: (mats.x0 + mats.x1) / 2, z: beam.z, w: mats.x1 - mats.x0, d: mats.z1 - mats.z0 },
      apparatus.piano,
      apparatus.judges,
      { ...apparatus.benches, w: 1.4 },
      { ...apparatus.bars, w: 6.8, d: 2.6 },
      { x: 1113, z: -286.4, w: 4.6, d: 2 },
      { x: 1096, z: -284.1, w: 1.5, d: 0.7 },
    ])
    add(boards, hallMaterial(light, 'floor'), 'parchet', false)
    yield
    add(paper, hallMaterial(light, 'print', printSheet()), 'tipărituri', false)
    board = digits()
    interior.add(board.mesh)
    yield
    interior.add(dust(light, [260, 620, 1100][quality] ?? 620))
    yield
    cast = yield* troupe(interior)
  }
  let cast: Cast | undefined
  let flora: Flora | undefined
  const direct = director()
  const overlay = strip()
  let clock = 0,
    wall = 0
  let board: ReturnType<typeof digits> | undefined
  const work = construction()
  let ready = false
  const cameraPlace = new T.Vector3()

  function update(g: Simulation, camera: T.PerspectiveCamera, detail: number, dusk: number) {
    const p = cameraPlace.copy(camera.position)
    const away = Math.max(Math.abs(p.x - hall.x) - hall.w / 2, Math.abs(p.z - hall.z) - hall.d / 2)
    let fresh = false
    if (!ready && away < 150)
      do {
        const step = work.next()
        fresh = true
        if (step.done) ready = true
      } while (!ready && away < 30)
    root.visible = ready && away < 260
    if (!root.visible) return fresh
    flora?.update(camera, detail)
    const within = inside(p, 0.1) && p.y < 11
    interior.visible = within || (away < 26 && p.x < hall.x)
    light.uClock.value = g.time + g.life.legends.time
    light.uHaze.value = within ? 1 : 0
    light.uDay.value = 1 - T.MathUtils.smoothstep(dusk, 0.25, 0.8)
    const n = g.life.legends.nadia
    board?.show(n.board)
    if (cast && interior.visible) {
      const t = g.time + g.life.legends.time,
        real = performance.now() / 1000
      // People keep breathing while a conversation has stopped the street.
      const dt = g.life.panel ? real - wall : t - clock
      clock = t
      wall = real
      cast.update(g, T.MathUtils.clamp(dt, 0, 0.1))
    }
    if (sun) light.uSun.value.copy(sun.position).sub(sun.target.position).normalize()
    if (within && hemi && sun) {
      // The street's sky does not reach in here. The windows and the floor do.
      const day = light.uDay.value
      hemi.intensity = 0.42 + 0.12 * day
      hemi.color.setRGB(0.86, 0.92, 1).lerp(warm, 1 - day)
      hemi.groundColor.setRGB(0.62, 0.45, 0.28)
      sun.intensity *= 1 + 0.45 * day
    }
    return fresh
  }
  const warm = new T.Color(1, 0.76, 0.5)
  return {
    solids: obstacles(),
    overhangs: [],
    update,
    camera(g, camera, hero, dt) {
      hero.root.visible = false
      if (!cast) return
      const n = g.life.legends.nadia
      direct(
        n,
        n.run!.shown ? cast.showing.rig : cast.acrobat.rig,
        (n.run!.shown ? cast.showing : cast.acrobat).frame,
        camera,
        dt,
        g.life.legends.time
      )
    },
    hero: () => undefined,
    hud: overlay,
  }
}

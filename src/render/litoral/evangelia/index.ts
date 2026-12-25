import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { list, wreckHull } from '../../../city/litoral/hulls.ts'
import { toShip } from '../../../litoral/epava/frame.ts'
import { bulkheads, hatch, house, level, roomAt, type Zone } from '../../../litoral/epava/plan.ts'
import type { Simulation } from '../../../simulation.ts'
import type { Block } from '../../life/craft.ts'
import { machinery } from './below.ts'
import { quarters } from './cabins.ts'
import { company } from './crew.ts'
import { fitOut } from './fittings.ts'
import { shafts } from './shafts.ts'
import { decks, partitions, rails, shell } from './shell.ts'
import { lines, paints, tide } from './skin.ts'
import { Ship } from './yard.ts'

/** Rooms that show through the doors and hatches of each other. */
const beyond: Record<Zone, readonly Zone[]> = {
  deck: [],
  hold: ['boilers'],
  boilers: ['hold', 'engine'],
  engine: ['boilers', 'main', 'upper'],
  main: ['upper', 'engine'],
  upper: ['main', 'boat', 'engine'],
  boat: ['upper', 'bridge'],
  bridge: ['boat'],
}
const indoors = ['hold', 'boilers', 'engine', 'main', 'upper', 'boat', 'bridge'] as const
/** Dark boxes behind the openings of rooms that are not being drawn. */
const blinds: Record<(typeof indoors)[number], readonly [number, number, number, number, number, number]> = {
  hold: [bulkheads.hold + 0.1, bulkheads.fore - 0.1, -1.5, 5.9, -hatch.z + 0.02, hatch.z - 0.02],
  boilers: [bulkheads.engine + 0.1, bulkheads.hold - 0.1, -1.4, 5.7, -7.9, 7.9],
  engine: [bulkheads.stern + 0.1, bulkheads.engine - 0.1, -1.4, 5.7, -7.9, 7.9],
  main: [house.x0 + 0.09, house.x1 - 0.09, level.main + 0.02, level.upper - 0.16, -house.z + 0.09, house.z - 0.09],
  upper: [
    house.x0 + 0.09,
    house.x1 - 0.09,
    level.upper + 0.02,
    level.boat - 0.22,
    -house.z + 0.09,
    house.z - 0.09,
  ],
  boat: [-0.69, 6.57, level.boat + 0.02, level.bridge - 0.24, -6.19, 6.19],
  bridge: [0.64, 6.8, level.bridge + 0.02, level.monkey - 0.4, -6.38, 6.38],
}
/** How near the lens comes before the walkable ship takes over. */
const near = [72, 92, 110] as const

function* construct(ship: Ship) {
  yield* shell(ship)
  yield* decks(ship)
  yield* partitions(ship)
  yield* rails(ship)
  yield* fitOut(ship)
  yield* machinery(ship)
  yield* quarters(ship)
}

/** The E. Evangelia close up. Nothing is built before the lens is near, and
 * then a slice per frame. The silhouette for the beach stays in the city. */
export function wreckScene(scene: T.Scene, city: Block) {
  const root = new T.Group()
  root.name = 'E. Evangelia'
  root.position.set(wreckHull.x, 0, wreckHull.z)
  root.rotation.set(list, wreckHull.yaw, 0, 'YXZ')
  root.visible = false
  root.updateMatrixWorld()
  scene.add(root)
  const parts = new Map<Zone, T.Group>(),
    dark = new Map<Zone, T.Mesh>()
  /** All the blinds in one draw, for the view from the water. */
  let veil: T.Mesh | undefined
  let crew: ReturnType<typeof company> | undefined
  const sunlight = shafts()
  let builder: Generator<void> | undefined,
    ready = false,
    quality = -1,
    paint = paints(1),
    far: T.Object3D[] | undefined
  function dress(q: number) {
    if (q === quality) return
    quality = q
    paint = paints(q)
    root.traverse((o) => {
      if (!(o instanceof T.Mesh) || !o.userData.finish) return
      ;(o.material as T.Material).dispose()
      o.material = paint(o.userData.finish)
    })
  }
  /** Packs the buffers of one zone at a time. */
  function* launch() {
    const ship = new Ship()
    yield* construct(ship)
    const measure = (r: T.WebGLRenderer) => void (lines.value = r.getRenderTarget()?.height ?? r.domElement.height)
    const black = new T.MeshBasicMaterial({ color: 0x120e0b, side: T.DoubleSide })
    for (const [zone, yard] of ship.zones) {
      const group = new T.Group()
      group.name = 'Evangelia / ' + zone
      for (const [name, geometry] of yard.bake()) {
        const mesh = new T.Mesh(geometry, paint(name))
        mesh.name = group.name + ' / ' + name
        mesh.userData.finish = name
        mesh.castShadow = name !== 'picture' && name !== 'grate'
        mesh.receiveShadow = true
        mesh.onBeforeRender = measure
        if (name === 'picture') mesh.renderOrder = 1
        if (name === 'bilge') mesh.castShadow = false
        group.add(mesh)
        yield
      }
      const rays = sunlight.of(zone)
      if (rays) group.add(rays)
      parts.set(zone, group)
      root.add(group)
    }
    for (const zone of indoors) {
      const [x0, x1, y0, y1, z0, z1] = blinds[zone]
      const box = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), black)
      box.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
      dark.set(zone, box)
      root.add(box)
    }
    const all = [...dark.values()].map((b) =>
      b.geometry.clone().translate(b.position.x, b.position.y, b.position.z)
    )
    veil = new T.Mesh(mergeGeometries(all), black)
    for (const g of all) g.dispose()
    root.add(veil)
    yield
    crew = company(scene, root, city, () => paint)
    root.updateMatrixWorld(true)
  }
  const shown = new Set<Zone>()
  function arrange(x: number, y: number, z: number) {
    const zone = roomAt(x, y, z)?.zone ?? 'deck'
    shown.clear()
    shown.add('deck')
    if (zone !== 'deck') {
      shown.add(zone)
      for (const o of beyond[zone]) shown.add(o)
    }
    if (
      zone === 'deck' ||
      (zone === 'upper' && Math.abs(z) > house.z) ||
      (zone === 'bridge' && Math.abs(z) > 6.4)
    ) {
      const d = Math.hypot(
        Math.max(0, house.x0 - x, x - house.x1),
        Math.max(0, Math.abs(z) - 6),
        Math.max(0, y - 17)
      )
      if (d < 26) for (const o of ['main', 'upper', 'boat', 'bridge'] as const) shown.add(o)
      const h = Math.hypot(Math.max(0, hatch.x0 - x, x - hatch.x1), Math.max(0, Math.abs(z) - hatch.z))
      if (h < (y > 6 ? 16 : 22)) shown.add('hold')
      if (Math.hypot(x - 7.7, z) < 7 && y > 6) shown.add('boilers')
      if (Math.hypot(x + 6, z) < 6 && y > 12) shown.add('engine')
    }
    for (const [z, group] of parts) group.visible = shown.has(z)
    const shut = shown.size === 1
    if (veil) veil.visible = shut
    for (const [z, box] of dark) box.visible = !shut && !shown.has(z)
  }
  return (g: Simulation, cam: T.PerspectiveCamera, detail: number) => {
    const p = cam.position
    const [x, y, z] = toShip(p.x, p.y, p.z)
    const off = Math.hypot(Math.max(0, Math.abs(x) - 60), z)
    const close = off < near[detail] || g.life.aquatics.ship.aboard
    if (close && !ready) {
      dress(detail)
      builder ??= launch()
      const until = performance.now() + (g.life.aquatics.ship.aboard ? 40 : 6)
      while (!ready && performance.now() < until) ready = !!builder.next().done
      if (ready) builder = undefined
    }
    far ??= ['', ' / detalii']
      .map((s) => scene.getObjectByName('Costinești / Epava E. Evangelia' + s))
      .filter((o): o is T.Object3D => !!o)
    root.visible = close && ready
    if (!root.visible) return void crew?.(g, false, false)
    for (const o of far) o.visible = false
    dress(detail)
    tide.value = g.life.aquatics.time
    arrange(x, y, z)
    sunlight.update(scene, g.time)
    crew?.(g, off < 60, Math.hypot(x - 57, z) < 46 || g.life.aquatics.ship.mark !== undefined)
  }
}

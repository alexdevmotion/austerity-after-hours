import * as T from 'three'
import { cells, type Night } from '../../../legends/dracula/night.ts'
import {
  doors,
  extent,
  flames,
  floors,
  heightAt,
  house,
  pieces,
  portrait,
  roomAt,
  shutters,
  slab,
  type Room,
} from '../../../legends/dracula/plan.ts'
import { dragonBanner, tombSlab } from '../../../models/legends/vlad-things.ts'
import { beams, fires, motes, type Beam } from './air.ts'
import { banners, crown } from './court.ts'
import { gear, holder, keyRack, linenOn } from './furniture.ts'
import { allFlames, bulbs, carried, lighting } from './lights.ts'
import { archway, Mason, type V } from './mason.ts'
import { metres, type Palette } from './materials.ts'
import { voivodePortrait } from './vlad-portrait.ts'
import { buildZone, outlook, windows, zoneOf, zones, type ZoneId } from './rooms.ts'

const { PI, max, min } = Math
const dull = new Set(['moonpane', 'dialback', 'puddle', 'page', 'wax', 'ember', 'soot'])

/** Every window that throws a beam, and whether a shutter can close it. */
const rays: (Beam & { shutter?: number; high?: boolean; leak?: boolean; zone: ZoneId })[] = windows.flatMap(
  (p) => {
    if (p.side !== 'e' && p.side !== 'w') return []
    const r = house(p.room)
    if (p.room === 'climb') return []
    return [
      {
        wall: p.side === 'e' ? r.x1 : r.x0,
        into: p.side === 'e' ? (-1 as const) : (1 as const),
        at: p.at,
        w: p.w * 0.94,
        y0: r.y + p.y,
        y1: r.y + p.y + p.h - p.w * 0.3,
        shutter: p.shutter,
        high: p.y > 6,
        zone: zoneOf[p.room],
      },
      // What comes between the leaves of a closed shutter.
      ...(p.shutter === undefined
        ? []
        : [
            {
              wall: r.x1 - 0.1,
              into: -1 as const,
              at: p.at,
              w: 0.09,
              y0: r.y + p.y,
              y1: r.y + p.y + p.h - 0.15,
              shutter: p.shutter,
              leak: true,
              zone: zoneOf[p.room],
            },
          ]),
    ]
  }
)

/** Doorways from one wing to the next. */
const gates = doors
  .filter((d) => zoneOf[d.a] !== zoneOf[d.b])
  .map((d) => {
    const y = heightAt(house(d.a), d.x, d.z)
    const [x, z] = d.along === 'x' ? [d.depth, d.w] : [d.w, d.depth]
    const box = new T.Box3(
      new T.Vector3(d.x - x / 2, y, d.z - z / 2),
      new T.Vector3(d.x + x / 2, y + d.h, d.z + z / 2)
    )
    return { a: zoneOf[d.a], b: zoneOf[d.b], turn: d.along === 'x' ? PI / 2 : 0, box: box.expandByScalar(0.1) }
  })

/** Half of a pointed shutter, hinged at x = 0 and closing towards +X. The
 * planks are butted: what light there is comes between the two leaves. */
function leaf() {
  const p = windows.find((w) => w.shutter === 0)!
  const m = new Mason()
  const w = p.w / 2 + 0.05,
    high = p.h + 0.06,
    rise = p.w * 0.8
  const arch = archway(0, w * 2, high - rise, rise, 'pointed', 8)
  const top = (x: number) => {
    for (let i = 1; i < arch.length; i++)
      if (arch[i][0] >= x) {
        const [a, b] = [arch[i - 1], arch[i]]
        return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1)
      }
    return high
  }
  const n = 5,
    each = (w - 0.012) / n
  for (let i = 0; i < n; i++) {
    const x0 = i * each,
      x1 = (i + 1) * each,
      h0 = top(x0),
      h1 = top(x1)
    const shade = 0.55 + 0.16 * ((i * 0.618) % 1)
    m.dyed([shade * 0.9, shade * 0.78, shade * 0.66], () => {
      for (const [z, flip] of [
        [0.025, false],
        [-0.025, true],
      ] as const) {
        const quad: V[] = [
          [x0, 0, z],
          [x1, 0, z],
          [x1, h1, z],
          [x0, h0, z],
        ]
        m.face('planks', flip ? quad.reverse() : quad)
      }
      if (i === n - 1)
        m.face('planks', [
          [x1, 0, 0.025],
          [x1, 0, -0.025],
          [x1, h1, -0.025],
          [x1, h1, 0.025],
        ])
    })
  }
  for (const y of [0.45, 2.2, 3.95])
    for (const s of [-1, 1]) {
      m.dyed([0.5, 0.44, 0.38], () => m.box('planks', w / 2, y, s * 0.045, w - 0.06, 0.16, 0.035, 0.008))
      m.box('iron', w * 0.42, y + 0.05, s * 0.068, w * 0.8, 0.05, 0.012)
    }
  m.beam('iron', [w - 0.09, 2.0, 0.09], [w - 0.09, 2.6, 0.09], 0.03)
  return m
}
/** The iron crown, with its candles. The wiring came later. */
function chandelier(wired: boolean) {
  const m = new Mason()
  const b = crown
  m.at(b.x, b.y, b.z, 0, () => {
    for (const [r, y] of [
      [1.15, 0.1],
      [0.72, 0.62],
    ]) {
      const n = r > 1 ? 24 : 16
      for (let i = 0; i < n; i++) {
        const a = (PI * 2 * i) / n,
          c = (PI * 2 * (i + 1)) / n
        m.beam('iron', [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(c) * r, y, Math.sin(c) * r], 0.035, 0.07)
      }
      for (let i = 0; i < n; i += 2) {
        const a = (PI * 2 * i) / n
        m.turn(
          'wax',
          Math.cos(a) * r,
          y + 0.03,
          Math.sin(a) * r,
          [
            [0.016, 0],
            [0.016, 0.12 + 0.03 * ((i * 0.37) % 1)],
            [0.002, 0.14],
          ],
          6,
          true
        )
      }
      for (let i = 0; i < 4; i++) {
        const a = (PI * i) / 2
        m.beam('iron', [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * 0.05, 1.5, Math.sin(a) * 0.05], 0.022)
      }
    }
    m.beam('iron', [0, 1.45, 0], [0, 3.8, 0], 0.045)
    if (!wired) return
    // The flex and the one bulb the plan allows.
    m.dyed([0.1, 0.1, 0.1], () => m.beam('polish', [0, 1.5, 0], [0, 0.12, 0], 0.014))
    m.box('brass', 0, 0.05, 0, 0.045, 0.09, 0.045, 0.01)
  })
  if (!wired) return m
  // The others hang from a rose by their own wire, bare.
  for (const f of bulbs.slice(2)) {
    const r = house(f.room)
    m.dyed([0.12, 0.11, 0.1], () => m.beam('polish', [f.x, f.y + 0.05, f.z], [f.x, r.y + r.h - 0.02, f.z], 0.012))
    m.box('brass', f.x, f.y + 0.04, f.z, 0.04, 0.08, 0.04, 0.01)
  }
  const tube = bulbs[1]
  m.box('enamel', tube.x, tube.y + 0.05, tube.z, 0.12, 0.07, 1.3, 0.01)
  return m
}

/** What each flame stands on: the furniture under it, a bracket on the wall
 * beside it, a chain, or a stand of its own. */
function holders(m: Mason, zone: ZoneId) {
  for (const f of flames) {
    if (zoneOf[f.room] !== zone || f.kind === 'fire') continue
    const r = house(f.room)
    const floor = r.y1 === undefined ? r.y : f.y - 1.6
    const under = pieces.find((p) => {
      const e = extent(p)
      return p.room === f.room && Math.abs(f.x - p.x) < e.x && Math.abs(f.z - p.z) < e.z && r.y + p.h < f.y
    })
    if (under) {
      holder(m, f, r.y + under.h)
      continue
    }
    const side = [f.x - r.x0, r.x1 - f.x, f.z - r.z0, r.z1 - f.z]
    const near = side.indexOf(min(...side))
    if (side[near] < 0.5) holder(m, f, floor, [PI / 2, -PI / 2, 0, PI][near])
    else holder(m, f, floor)
    if (f.kind === 'lantern' && side[near] >= 0.5)
      m.beam('iron', [f.x, f.y + 0.48, f.z], [f.x, r.y + r.h * (zone === 'tower' ? 0.86 : 1), f.z], 0.018)
  }
}

/** The rooms of the castle in a scene of their own, in the frame of the
 * plan: origin on the flags of the great hall, +X east, +Z south. */
export function interior(quality: number, look: Palette) {
  const scene = new T.Scene()
  scene.name = 'Castel / interior'
  const light = lighting(scene, quality)
  const groups = new Map<ZoneId, T.Group>()
  const fire = fires(allFlames)
  fire.uniforms.lit.value = light.lit
  const air = beams(rays, quality)
  const dust = motes([90, 260, 420][quality], air, rays)
  scene.add(fire.mesh, air.root, dust.mesh)
  // A wing whose doorway is out of the picture is not drawn. The blind in
  // the doorway keeps the sun from coming in through where it stood.
  const lid = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })
  const blinds = gates.map(({ box, turn }) => {
    const [size, at] = [box.getSize(new T.Vector3()), box.getCenter(new T.Vector3())]
    const blind = new T.Mesh(new T.PlaneGeometry(max(size.x, size.z), size.y).rotateY(turn), lid)
    blind.name = 'Stor'
    blind.position.copy(at)
    blind.castShadow = true
    scene.add(blind)
    return blind
  })
  const shown = new Set<ZoneId>()
  const view = new T.Frustum(),
    lookout = new T.Matrix4()
  function survey(camera: T.PerspectiveCamera, eye: ZoneId, hero: ZoneId) {
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(lookout.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    shown.clear()
    shown.add(eye).add(hero)
    // Until every room has been to the graphics card, hold nothing back.
    for (const { a, b, box } of gates)
      if ((a === eye || b === eye) && (!warm || view.intersectsBox(box))) shown.add(a).add(b)
    gates.forEach(({ a, b }, i) => (blinds[i].visible = shown.has(a) !== shown.has(b)))
  }

  function emit(m: Mason, into: T.Object3D) {
    for (const [name, geometry] of m.build(metres)) {
      const mesh = new T.Mesh(geometry, name === 'skin' ? lid : look.get(name))
      mesh.name = 'Castel / ' + name
      mesh.castShadow = !dull.has(name)
      mesh.receiveShadow = true
      mesh.matrixAutoUpdate = false
      into.add(mesh)
    }
  }
  function raise(zone: ZoneId) {
    if (groups.has(zone)) return
    const group = new T.Group()
    group.name = 'Castel / ' + zone
    groups.set(zone, group)
    scene.add(group)
    const m = buildZone(zone)
    holders(m, zone)
    emit(m, group)
    if (zone === 'tower') movement(group)
    if (zone === 'crypt') {
      const stone = tombSlab()
      stone.position.set(slab.x, floors.cellar + 1.12, slab.z)
      group.add(stone)
    }
    if (zone === 'hall') {
      const founder = voivodePortrait(1.15)
      founder.position.set(portrait.x + 0.03, floors.gallery + 1.72, portrait.z)
      founder.rotation.y = PI / 2
      group.add(founder)
      emit(chandelier(true), group)
      const rack = new Mason()
      rack.at(0, 1.5, 9.85, PI / 2, () => keyRack(rack))
      emit(rack, group)
    }
  }
  /** The great hall of 1462, built when the portrait is touched and struck
   * when the story is over. */
  let court: T.Group | undefined
  let pennant: T.Mesh | undefined
  function raiseCourt() {
    if (court) return
    court = new T.Group()
    court.name = 'Sala mare / 1462'
    court.visible = false
    const m = buildZone('hall', true)
    holders(m, 'hall')
    emit(m, court)
    emit(chandelier(false), court)
    pennant ??= dragonBanner(1, 1.5)
    for (const { x, y, z, yaw, w, h } of banners) {
      const banner = pennant.clone()
      banner.scale.set(w, h / 1.5, 1)
      banner.position.set(x, y, z)
      banner.rotation.y = yaw
      court.add(banner)
    }
    scene.add(court)
  }
  function strikeCourt() {
    court?.traverse((o) => (o as T.Mesh).geometry?.dispose())
    court?.removeFromParent()
    court = undefined
  }
  // The going train: wheels in mesh, so neighbours turn against each other.
  const wheels: { mesh: T.Object3D; rate: number }[] = []
  let bob: T.Group | undefined
  function movement(into: T.Group) {
    const works = pieces.find((p) => p.kind === 'clockwork')!
    const at = (x: number, y: number, z: number) => {
      const g = new T.Group()
      g.position.set(works.x + x, floors.tower + y, works.z + z)
      into.add(g)
      return g
    }
    for (const [x, y, z, r, teeth, rate] of [
      [-0.62, 0.86, 0.34, 0.56, 48, 0.09],
      [0.2, 1.24, 0.34, 0.36, 30, -0.144],
      [0.62, 0.8, 0.24, 0.3, 26, 0.166],
      [-0.08, 1.7, 0.24, 0.24, 20, 0.216],
      [0.42, 1.78, 0.34, 0.2, 18, -0.24],
    ]) {
      const m = new Mason()
      gear(m, r, teeth, r > 0.5 ? 'iron' : 'brass')
      const g = at(x, y, z)
      emit(m, g)
      wheels.push({ mesh: g, rate })
    }
    const m = new Mason()
    m.beam('iron', [0, 0, 0], [0, -1.5, 0], 0.024)
    m.within(new T.Matrix4().makeRotationX(PI / 2).setPosition(0, -1.55, 0), () =>
      m.turn(
        'brass',
        0,
        -0.04,
        0,
        [
          [0.02, 0],
          [0.17, 0.02],
          [0.17, 0.06],
          [0.02, 0.08],
        ],
        18
      )
    )
    bob = at(0, 2, -0.5)
    emit(m, bob)
  }
  // The shutters of the hall: two leaves to a window.
  const leaves: T.InstancedMesh[] = []
  const swing = shutters.map(() => 0)
  let linen: T.Group | undefined
  let packs: T.InstancedMesh | undefined
  function fittings() {
    for (const [name, geometry] of leaf().build(metres)) {
      const mesh = new T.InstancedMesh(geometry, look.get(name), shutters.length * 2)
      mesh.name = 'Obloane'
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      leaves.push(mesh)
      scene.add(mesh)
    }
    // At dawn the high windows look past the sun, into the ridge.
    const brow = new T.Mesh(
      new T.PlaneGeometry(26, 3.4).rotateY(PI / 2).translate(17.3, 8.6, 0),
      new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })
    )
    brow.name = 'Creasta'
    brow.castShadow = true
    scene.add(brow)
    ridge = brow
    const bed = pieces.find((p) => p.kind === 'bed')!
    const m = new Mason()
    m.at(bed.x, floors.gallery, bed.z, bed.yaw, () => linenOn(m, bed.w, bed.d, bed.h))
    linen = new T.Group()
    emit(m, linen)
    scene.add(linen)
    // Batteries come in twos, wrapped by Elba Timișoara.
    const cell = new Mason()
    for (const x of [-0.024, 0.024]) {
      cell.dyed([0.35, 0.05, 0.05], () =>
        cell.turn(
          'polish',
          x,
          0,
          0,
          [
            [0.02, 0],
            [0.02, 0.1],
            [0.004, 0.102],
          ],
          10,
          true
        )
      )
    }
    for (const [name, geometry] of cell.build(metres)) {
      packs = new T.InstancedMesh(geometry, look.get(name), cells.length)
      packs.name = 'Baterii'
      packs.castShadow = true
      packs.frustumCulled = false
      scene.add(packs)
    }
  }
  let ridge: T.Mesh | undefined
  const order: ZoneId[] = ['hall', 'entry', 'library', 'dining', 'guest', 'office', 'tower', 'cellar', 'crypt']
  let ready = false
  const m = new T.Matrix4(),
    turn = new T.Matrix4()
  let warm = false
  scene.onBeforeRender = (renderer, _, camera) => {
    // The crowd's foot shadow is mixed for daylight and shared: borrow it.
    shade ??= footShade(scene)
    if (shade) {
      daylight.copy(shade)
      shade.setRGB(0.002, 0.0015, 0.001)
    }
    renderer.shadowMap.needsUpdate = quality > 0 || (frame = (frame + 1) % 2) === 0
    // Everything is built: compile the rooms nobody has walked into yet.
    if (ready && !warm) {
      warm = true
      ;(renderer as T.WebGLRenderer).compile(scene, camera)
    }
  }
  scene.onAfterRender = () => {
    shade?.copy(daylight)
  }
  const daylight = new T.Color()
  let shade: T.Color | undefined
  let frame = 0
  let zone: ZoneId = 'hall'
  return {
    scene,
    light,
    /** For the flame cards: how far they lean. */
    lean: fire.uniforms.lean,
    get zone() {
      return zone
    },
    raiseCourt,
    /** One room per frame, the great hall first. */
    build() {
      if (ready) return
      const next = order.find((z) => !groups.has(z))
      if (next) raise(next)
      else {
        fittings()
        ready = true
      }
    },
    update(
      n: Night | undefined,
      day: boolean,
      place: Room,
      camera: T.PerspectiveCamera,
      focus: T.Vector3,
      scale: number,
      time: number,
      dt: number,
      cut: boolean,
      held?: { torch: T.Vector3; flame: T.Vector3 }
    ) {
      zone = zoneOf[place.id]
      const then = !!n?.memory
      if (then) raiseCourt()
      else if (court && n?.scene?.name !== 'recall') strikeCourt()
      // Resumed halfway through the night: the room at hand cannot wait.
      raise(zone)
      const eye = camera.position
      const here = roomAt(eye.x, eye.z, eye.y - 1.2)
      survey(camera, here ? zoneOf[here.id] : zone, zone)
      if (then) {
        shown.clear()
        shown.add('hall')
        for (const b of blinds) b.visible = true
      }
      for (const [id, group] of groups) group.visible = !then && shown.has(id)
      if (court) court.visible = then
      if (!ready && zone !== 'hall') for (const id of outlook.get(zone)!) raise(id)
      light.update(n, day, zone, eye, focus, time, dt, cut, held)
      const { now } = light
      const pane = look.get('moonpane')
      pane.emissive.copy(now.pane)
      pane.emissiveIntensity = now.glass
      const face = look.get('dialback')
      face.emissive.copy(now.pane)
      face.emissiveIntensity = now.glass * 0.8
      fire.uniforms.time.value = air.uniforms.time.value = time

      if (n?.candle) fire.move(allFlames.length - 1, carried.x, carried.y, carried.z)

      const shift = n?.mode === 'shift'
      const hall = shown.has('hall')
      for (const mesh of leaves) mesh.visible = hall
      shutters.forEach((z, i) => {
        const open = n ? (shift && !then ? n.open[i] : 1) : 1
        swing[i] += (open - swing[i]) * (cut ? 1 : 1 - Math.exp(-dt * 5))
        const a = swing[i] * 1.95
        for (const s of [-1, 1]) {
          // Hinged on the jambs, folding back into the room.
          m.makeTranslation(15.93, 0.87, z + s * 1).multiply(turn.makeRotationY(s > 0 ? PI / 2 + a : -PI / 2 - a))
          if (s > 0) m.multiply(turn.makeRotationY(0))
          for (const mesh of leaves) mesh.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m)
        }
      })
      for (const mesh of leaves) mesh.instanceMatrix.needsUpdate = true
      if (ridge) ridge.visible = !then && (!!n?.dawn || !!n?.day)

      const { fall, colour, power, ground } = air.uniforms
      fall.value.set(now.rise, now.slope, 15)
      colour.value.copy(now.ray)
      ground.value = place.y1 === undefined ? place.y : min(place.y, place.y1)
      const { reach, strength } = light
      rays.forEach((r, i) => {
        const seen = shown.has(r.zone) && reach.into === r.into && (r.zone === 'hall') === reach.r > 12
        const gap = r.shutter === undefined ? 1 : swing[r.shutter]
        const through = r.leak
          ? 2.4 * max(0, 1 - gap * 3)
          : r.shutter === undefined
            ? Number(!(r.high && ridge?.visible))
            : max(0, gap - 0.25) / 0.75
        power.value[i] = seen ? now.dust * strength * through : 0
      })
      air.update(camera, n && !n.hidden && !n.scene ? (n.memory?.hero ?? n.hero) : undefined)
      dust.uniforms.centre.value.copy(eye)
      dust.uniforms.scale.value = scale

      if (shown.has('tower')) {
        // It stops at eight minutes to ten and waits for Ilie.
        const wound = !shift || n.chapter > 0 || n.step > 0
        const beat = wound ? Math.floor(time) + min(1, (time % 1) * 5) : 0
        for (const w of wheels) w.mesh.rotation.z = beat * w.rate
        if (bob) bob.rotation.z = wound ? 0.11 * Math.sin(time * PI) : 0
      }
      const made = !shift || n.chapter > 1 || (n.chapter === 1 && n.step > 2)
      if (linen) linen.visible = made && !then && shown.has('guest')
      if (packs) {
        packs.visible = !!shift && !then
        cells.forEach((c, i) => {
          const r = house(c.room)
          const top = [0.68, 1.08, 1.32, 0.02][i]
          const dx = -Math.sin(c.yaw) * [0.55, 0.62, 0.7, 0][i],
            dz = -Math.cos(c.yaw) * [0.55, 0.62, 0.7, 0][i]
          m.makeRotationY(0.4 + i)
          m.setPosition(c.x + dx, r.y + (n?.cellLeft(i) ? top : -50), c.z + dz)
          packs!.setMatrixAt(i, m)
        })
        packs.instanceMatrix.needsUpdate = true
      }
      return dust
    },
  }
}
function footShade(scene: T.Scene) {
  const contact = scene.getObjectByName('Foot contact') as T.Mesh | undefined
  return (contact?.material as T.ShaderMaterial | undefined)?.uniforms?.shade?.value as T.Color | undefined
}
export type Interior = ReturnType<typeof interior>
export { flames, zones }

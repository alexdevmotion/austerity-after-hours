import * as T from 'three'
import { borgo } from '../../../borgo.ts'
import { wellFor } from '../../../legends/dracula/night.ts'
import { footing, house, roomAt, type Room } from '../../../legends/dracula/plan.ts'
import { cup } from '../../../models/legends/vlad-things.ts'
import { hostess } from '../../../models/legends/dracula-inn.ts'
import { reception } from '../../borgo/inn.ts'
import { groundY } from '../../carpati/grade.ts'
import type { LegendView, Stage } from '../view.ts'
import { added } from './air.ts'
import { flock, type Flock } from './bats.ts'
import { cast, wellEra } from './cast.ts'
import { rimCup } from './camp.ts'
import { dials, grounds, neon, raiseCastle, weathered, well } from './castle.ts'
import { belongings } from './kit.ts'
import { glimmer, type Glimmer } from './glimmer.ts'
import { inn, type Inn } from './inn.ts'
import { interior, type Interior } from './interior.ts'
import { nightStrip } from './hud.ts'
import { lens } from './lens.ts'
import { Mason } from './mason.ts'
import { metres, palette, type Palette } from './materials.ts'
import { neonSign } from './paint.ts'
import { past, type Past, type Era } from './past.ts'

const { castle } = borgo
const up = new T.Vector3(0, 1, 0)

/** The hotel on its rock, built a wing per frame once it comes over the
 * horizon and drawn from the capital's edge inwards. */
function exterior(stage: Stage, look: Palette) {
  const root = new T.Group()
  root.name = 'Hotel Castel Dracula'
  root.position.set(castle.x, castle.y, castle.z)
  root.visible = false
  stage.scene.add(root)
  const yard = new T.Group()
  root.add(yard)
  const mason = new Mason(weathered),
    garden = new Mason(weathered)
  let work: Generator<unknown> | undefined = build()
  let lights: Glimmer | undefined
  let bats: Flock | undefined, hands: T.InstancedMesh | undefined, tubes: T.MeshBasicMaterial | undefined
  function meshes(m: Mason, into: T.Group) {
    const parts = m.build(metres)
    for (const [name, geometry] of parts) {
      const mesh = new T.Mesh(geometry, look.get(name))
      mesh.name = 'Castel / ' + name
      const pane = ['glass', 'glow', 'stained', 'dial', 'void', 'lampglass', 'cobbles', 'flags'].includes(name)
      mesh.castShadow = !pane
      mesh.receiveShadow = true
      mesh.matrixAutoUpdate = false
      into.add(mesh)
    }
    return parts
  }
  function* build() {
    yield* raiseCastle(mason, garden)
    mason.absorb(garden, 200)
    yield
    const parts = meshes(mason, root)
    // One red smudge for every letter and a half that still lights.
    lights = glimmer(
      parts,
      [0.09, 0.2, 0.32, 0.42, 0.7, 0.8].map(
        (u) => new T.Vector4(neon.x - 0.4, neon.y, neon.z - neon.w / 2 + neon.w * u, 2.6)
      )
    )
    root.add(lights.mesh)
    yield
    meshes(garden, yard)
    const sign = neonSign()
    const plate = new T.PlaneGeometry(neon.w, neon.h).rotateY(-Math.PI / 2).translate(neon.x, neon.y, neon.z)
    const off = new T.Mesh(
      plate,
      new T.MeshLambertMaterial({ map: sign.tube, transparent: true, side: T.DoubleSide, depthWrite: false })
    )
    tubes = new T.MeshBasicMaterial({
      map: sign.glow,
      // Added light takes no colour from the mist: it only fades in it.
      fog: false,
      ...added,
    })
    const on = new T.Mesh(plate.clone().translate(-0.03, 0, 0), tubes)
    root.add(off, on)
    const hand = new T.BufferGeometry()
    hand.setAttribute(
      'position',
      new T.Float32BufferAttribute([-0.09, -0.3, 0, 0.09, -0.3, 0, 0.13, 0.6, 0, -0.13, 0.6, 0, 0, 1, 0], 3)
    )
    hand.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4])
    hand.computeVertexNormals()
    hands = new T.InstancedMesh(
      hand,
      new T.MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.6 }),
      dials.length * 2
    )
    bats = flock(46, 2.6)
    root.add(hands, bats.mesh)
  }
  const m = new T.Matrix4(),
    turn = new T.Matrix4(),
    size = new T.Matrix4()
  /** At the well: whichever cup the county has at the moment. The gold one is
   * turned plain, since nobody out here gets closer than a sip. */
  const plain = new Mason()
  plain.turn(
    'gilt',
    0,
    0,
    0,
    [
      [0.045, 0],
      [0.041, 0.009],
      [0.016, 0.026],
      [0.0105, 0.044],
      [0.02, 0.058],
      [0.012, 0.076],
      [0.036, 0.096],
      [0.0475, 0.13],
      [0.0545, 0.19],
      [0.051, 0.188],
      [0.036, 0.105],
      [0.001, 0.09],
    ],
    20,
    true
  )
  const cups = [cup('aluminium'), ...[...plain.build(metres)].map(([name, g]) => new T.Mesh(g, look.get(name)))]
  for (const c of cups) {
    const [x, y, z] = rimCup
    c.position
      .set(x, y, z)
      .applyAxisAngle(up, well.yaw)
      .add(new T.Vector3(well.x, 0, well.z))
    yard.add(c)
  }
  let shown = -1
  /** Set the tower clock. It is always right. */
  function wind(hour: number) {
    const minute = Math.floor(hour * 60)
    if (!hands || shown === minute) return
    shown = minute
    dials.forEach((d, i) => {
      for (const [k, a, len, w] of [
        [0, (hour % 12) / 12, 1.15, 1.5],
        [1, hour % 1, 1.75, 1],
      ]) {
        m.makeRotationY(d.yaw).setPosition(
          d.x + Math.sin(d.yaw) * (0.34 + 0.03 * k),
          d.y,
          d.z + Math.cos(d.yaw) * (0.34 + 0.03 * k)
        )
        m.multiply(turn.makeRotationZ(-a * Math.PI * 2)).multiply(size.makeScale(w, len, 1))
        hands!.setMatrixAt(i * 2 + k, m)
      }
    })
    hands.instanceMatrix.needsUpdate = true
  }
  return {
    root,
    update(camera: T.PerspectiveCamera, t: number, hour: number, dusk: number, returned: boolean) {
      const far = Math.hypot(camera.position.x - castle.x, camera.position.z - castle.z)
      root.visible = !work && far < 1500
      if (work && far < 1300 && work.next().done) {
        work = undefined
        return true
      }
      if (!root.visible) return
      yard.visible = far < 210
      wind(hour)
      const close = far < 60
      cups.forEach((c, i) => (c.visible = close && Boolean(i) === returned))
      const night = Math.max(0, Math.min(1, (dusk - 0.25) / 0.5))
      look.get('glow').emissiveIntensity = (0.12 + 1.5 * night) * (0.96 + 0.04 * Math.sin(t * 7.3))
      look.get('stained').emissiveIntensity = 0.08 + 0.85 * night
      look.get('lampglass').emissiveIntensity = 0.3 + 4.5 * night
      look.get('doorway').emissiveIntensity = 0.25 + 1.2 * night
      look.get('dial').emissiveIntensity = 0.04 + 0.4 * night
      // The transformer has been humming in B flat since 1974.
      const fault = Math.sin(t * 2.1) + Math.sin(t * 5.7) > 1.7 ? 0.35 + 0.4 * Math.sin(t * 61) ** 2 : 1
      tubes!.color.setScalar((0.25 + 0.75 * night) * fault * Math.exp(-far / 420))
      lights!.uniforms.night.value = night * night
      lights!.uniforms.time.value = t
      const out = night > 0.2 && far < 520
      bats!.mesh.visible = out
      if (out) bats!.circle(t, 27.6, 47, -24.5, 15)
    },
  }
}

const empty = { wrench: false, signal: undefined, signalAim: false, hunting: undefined, punch: 0, aim: 0, fire: 0 }
export function draculaView(stage: Stage): LegendView {
  const look = palette(stage.quality)
  const { solids, overhangs } = grounds()
  const outside = exterior(stage, look)
  const view = lens()
  const focus = new T.Vector3()
  let inside: Interior | undefined
  let players: ReturnType<typeof cast> | undefined
  let away = true
  let taproom: Inn | undefined
  let shown: string | undefined
  let pockets: ReturnType<typeof belongings> | undefined
  let strip: ReturnType<typeof nightStrip> | undefined
  let lastly: T.PerspectiveCamera | undefined
  /** The field and the well of 1462, for as long as somebody remembers. */
  let field: Past | undefined
  /** Hermina at the desk on the porch, for guests who are near enough to see her. */
  let host: ReturnType<typeof hostess> | undefined
  return {
    solids: solids.map((b) => ({ ...b, x: b.x + castle.x, z: b.z + castle.z })),
    overhangs: overhangs.map((b) => b.translate(new T.Vector3(castle.x, castle.y, castle.z))),
    update(g, camera, _detail, dusk) {
      const { x, y, z, yaw } = reception
      const near = Math.hypot(camera.position.x - x, camera.position.z - z) < 70
      if (near && !host) {
        host = hostess()
        host.root.position.set(x, y, z)
        host.root.rotation.y = yaw
        stage.scene.add(host.root)
      }
      if (host) {
        host.root.visible = near
        if (near) host.animate(g.time)
      }
      return outside.update(camera, g.time, g.life.hour, dusk, g.life.legends.dracula.stage > 2)
    },
    room(g, camera, hero, dt) {
      const d = g.life.legends.dracula
      const { place, night } = d
      if (!place) {
        if (!away) {
          away = true
          shown = undefined
          stage.scene.add(hero.root)
          pockets?.hide()
          field?.dispose()
          field = undefined
          camera.focus = 0
        }
        return
      }
      const lit = g.life.hour > 6.5 && g.life.hour < 18.5
      const at = g.time + d.time + g.life.panelTime
      if (place === 'inn') {
        away = false
        lastly = undefined
        hero.root.visible = false
        const fresh = shown !== place
        shown = place
        taproom ??= inn(stage.quality, look)
        if (fresh) taproom.enter()
        taproom.update(camera, at, dt, lit, d.life.panel === 'draculaResult')
        return taproom.scene
      }
      const again = shown !== place
      shown = place
      inside ??= interior(stage.quality, look)
      players ??= cast(inside.scene, stage.quality)
      const { scene } = inside
      const first = away || again
      lastly = camera
      away = false
      inside.build()
      let cut = first
      let stood: Room | undefined
      const memory = night?.memory
      const shot = night?.scene?.name
      // The set goes up behind the black at the end of the look at him, and
      // the well alone while the shutters are being opened.
      const falling = shot === 'recall' && night!.scene!.length - night!.scene!.time < 0.3
      if (memory || falling || (night?.dawn && shot !== 'caught')) {
        field ??= past(stage.quality, look)
        if (field.build(!night?.dawn) && falling) inside.raiseCourt()
      } else if (field && shot !== 'recall') {
        field.dispose()
        field = undefined
      }
      if (night && field) {
        let era: Era | undefined
        if (memory?.scene?.name === 'well') era = wellEra(memory)
        else if (memory && memory.act !== 'hall') era = memory.act
        else if (shot === 'finale' && night.scene!.time < wellFor) era = 'dawn'
        if (era) {
          cut = (memory ? view.relive(memory, camera, dt, at) : view.frame(night, camera, dt, d.time)) || first
          const torch = memory && players.relive(memory, field.scene, at, cut)
          pockets?.hide()
          hero.root.visible = era === 'dawn'
          if (era === 'dawn') {
            // Ilie, on the far side of the well, with one piece of inventory.
            if (hero.root.parent !== field.scene) field.scene.add(hero.root)
            hero.root.position.set(-1.05, 0, -0.75)
            hero.root.rotation.set(0, Math.atan2(-1.5, -1.75), 0)
          }
          field.update(era, camera, at, dt, cut, memory, torch)
          return field.scene
        }
      }
      if (hero.root.parent !== scene) scene.add(hero.root)
      if (memory) {
        cut = view.relive(memory, camera, dt, at) || first
        hero.root.visible = false
        pockets?.hide()
        players.relive(memory, scene, at, cut)
        if (memory.scene) camera.getWorldDirection(focus).multiplyScalar(5).add(camera.position)
        else focus.set(memory.hero.x, 1.2, memory.hero.z)
        stood = house('hall')
      } else if (night) {
        cut = view.frame(night, camera, dt, d.time) || first
        const { scene: act, hero: man } = night
        // The look into the portrait is through his own eyes.
        const unseen = act?.name === 'caught' || act?.name === 'recall'
        hero.root.visible = !night.hidden && (act ? !unseen : view.boom() > 0.7)
        if (act && act.name !== 'caught') {
          // A shot of a room Ilie may be nowhere near.
          camera.getWorldDirection(focus).multiplyScalar(4).add(camera.position)
          stood = roomAt(camera.position.x, camera.position.z, camera.position.y - 1.2)
        } else focus.set(man.x, footing(man) + 1.2, man.z)
        players.update(night, at, dt, true, cut)
        pockets ??= belongings(scene, hero.root, look)
        pockets.update(night, at, dt, cut)
      } else {
        hero.root.visible = false
        pockets?.hide()
        view.still(camera, [5.3, 1.6, 8.5], [1.3, 1.44, 9], 31)
        focus.set(2, 1.4, 9.6)
        players.attend(at, first)
      }
      const where = stood ?? night?.hero.room ?? house('hall')
      const scale = stage.quality ? 620 : 420
      // Every flame in the room feels him change.
      const { flame, lean, cold } = players.frame
      const turning = !memory && players.man.turn > 0 && players.man.turn < 1
      Object.assign(inside.light.draught, turning ? { flame, cold } : { flame: 1, cold: 0 })
      inside.lean.value = turning ? lean : 0
      inside.update(night, lit, where, camera, focus, scale, at, dt, cut, night && pockets)
      if (turning) players.effects.lamp(inside.light.torch, players.man)
      return scene
    },
    camera() {},
    hero(g) {
      const { night } = g.life.legends.dracula
      pockets?.restore()
      if (!night) return
      const { hero } = night
      // The interior lies about the origin of its own scene.
      return {
        pose: { x: hero.x, z: hero.z, yaw: hero.yaw, y: footing(hero) - groundY(hero) },
        speed: hero.speed,
        // His own tools stay in the Dacia.
        action: { indoors: true, ...empty },
      }
    },
    hud(g, map) {
      const d = g.life.legends.dracula
      if (!strip && !d.night) return
      strip ??= nightStrip(document.getElementById('hud')!)
      strip(d, lastly, map)
    },
  }
}

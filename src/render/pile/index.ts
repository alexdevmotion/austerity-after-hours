import * as T from 'three'
import { smallPrint } from '../../photo/album.ts'
import { upstairs } from '../../pile/places.ts'
import { shutterAt, type Scene } from '../../pile/scenes.ts'
import type { Simulation } from '../../simulation.ts'
import type { Performer } from '../legends/view.ts'
import { apartment } from './apartment.ts'
import { dishes } from './dishes.ts'
import { Balcony, skylight } from './balcony.ts'
import { Darkroom } from './darkroom.ts'
import { Company } from './evening.ts'
import { festive, ordinary } from './levels.ts'
import { dishShots, eveningShots, film, type Shot } from './shots.ts'
import { props, Stage } from './stage.ts'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** Everything the player sees at the table of No. 16 while a scene is on. */
export function masaView(renderer: T.WebGLRenderer, quality: () => number, hero: Performer) {
  let stage: Stage | undefined, company: Company | undefined
  let playing: Scene | undefined
  let balcony: Balcony | undefined, darkroom: Darkroom | undefined
  const from = new T.Vector3()
  let shots: Shot[] = []
  let ready = false
  let lens: T.PerspectiveCamera
  /** Build the stage while Ilie is still on the stairs. It holds a frame up, so
   * nobody pays for it in the queue outside. */
  function prepare(camera: T.PerspectiveCamera) {
    stage = new Stage(renderer, quality())
    company = new Company(stage, dishes(), hero)
    for (const o of props()) stage.borrow(o)
    stage.scene.updateMatrixWorld(true)
    stage.mirror()
    stage.light(0, apartment().levels, apartment().flare)
    stage.warm(camera)
    stage.strike()
    ready = true
  }
  function begin(scene: Scene) {
    playing = scene
    for (const o of props()) stage!.borrow(o)
    company!.gather(scene)
    if (scene.kind === 'revelion') {
      darkroom ??= new Darkroom()
      if (!balcony) {
        balcony = new Balcony()
        stage!.plot.add(balcony.root)
        balcony.update(0, new T.Camera())
        balcony.root.updateMatrixWorld(true)
        // Its shaders are built now, not at midnight.
        stage!.warm(lens)
      }
      balcony.root.visible = false
    }
    shots =
      scene.kind === 'dish' ? dishShots(scene.dish!, [6.76, 1.18, -17.1]) : eveningShots(scene, company!.seatOf)
    apartment().rooms.liv.visible = false
  }
  function end() {
    playing = undefined
    company!.dismiss()
    stage!.strike()
    apartment().rooms.liv.visible = true
    apartment().flare.setRGB(0, 0, 0)
    dishes().hot = undefined
    apartment().root.visible = dishes().root.visible = true
    if (balcony) balcony.root.visible = false
  }
  return {
    /** Called every frame. Returns a stage of its own while a scene is on. */
    room(g: Simulation, camera: T.PerspectiveCamera, dt: number): T.Scene | undefined {
      const { scene } = g.life.pile
      const flat = apartment(),
        food = dishes()
      if (!flat.ready || !food.ready) return
      lens = camera
      if (!ready) {
        if (!scene && !upstairs(g.player)) return
        prepare(camera)
      }
      if (playing && playing !== scene) end()
      if (!scene) return
      if (!playing) begin(scene)
      const { levels, flare } = flat
      const t = scene.time
      hero.root.visible = true
      if (scene.kind === 'dish') {
        ordinary(g, levels)
        if (scene.dish === 'lumina') levels.brad = levels.bec > 0 ? T.MathUtils.smoothstep(t, 1.3, 1.5) : 0
        food.serve(g.life.pile.table, g.life.pile.revision)
        company!.dish(scene, dt)
      } else {
        festive(t, g.life.pile.has('lumina'), levels)
        skylight(t, flare, from).multiplyScalar(0.8)
        // The paper goes into the tray as soon as the shutter has closed.
        if (scene.beat === 'photo' && darkroom!.ready && scene.captured && t > shutterAt + 0.2)
          return darkroom!.update(t - shutterAt - 0.2, camera.aspect)
        const out = scene.beat === 'balcony'
        flat.root.visible = food.root.visible = !out
        balcony!.root.visible = out
        film(shots, t, stage!.plot, camera, calm.matches)
        if (out) {
          const star = balcony!.update(t, camera)
          company!.balcony(t, dt, star)
          stage!.open(t, balcony!.colour, star)
          return stage!.scene
        }
        food.serve(g.life.pile.table, g.life.pile.revision)
        company!.revelion(scene, dt)
      }
      film(shots, t, stage!.plot, camera, calm.matches)
      flat.update(t, levels.tv > 0.02)
      food.hot = scene.kind === 'dish' ? scene.dish : t < 60 ? 'all' : undefined
      food.update(t, levels.brad, levels.lumanari, levels.bec)
      stage!.light(t, levels, flare)
      if (scene.shutter && !scene.captured) stage!.flash(camera)
      return stage!.scene
    },
    /** After the frame is on the canvas: the shutter of the family camera. */
    capture(g: Simulation, canvas: HTMLCanvasElement) {
      const { scene } = g.life.pile
      if (!scene?.shutter || scene !== playing || scene.captured || scene.time < shutterAt) return
      try {
        g.life.pile.expose(smallPrint(darkroom!.expose(canvas)))
      } catch (error) {
        console.error(error)
        g.life.pile.failed()
      }
    },
  }
}

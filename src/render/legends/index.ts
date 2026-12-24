import type * as T from 'three'
import type { Simulation } from '../../simulation.ts'
import type { LegendKey } from '../../legends/legend.ts'
import { draculaView } from './dracula/index.ts'
import { hagiView } from './hagi/index.ts'
import { nadiaView } from './nadia/index.ts'
import type { LegendView, Performer, Stage } from './view.ts'

export function legendViews(stage: Stage) {
  const views: Record<LegendKey, LegendView> = {
    hagi: hagiView(stage),
    nadia: nadiaView(stage),
    dracula: draculaView(stage),
  }
  const all = Object.values(views)
  const playing = (g: Simulation) => {
    const l = g.life.legends.active
    return l && views[l.key]
  }
  return {
    solids: all.flatMap((v) => v.solids),
    overhangs: all.flatMap((v) => v.overhangs),
    update(g: Simulation, camera: T.PerspectiveCamera, detail: number, dusk: number) {
      let fresh = false
      for (const v of all) if (v.update(g, camera, detail, dusk)) fresh = true
      return fresh
    },
    camera(g: Simulation, camera: T.PerspectiveCamera, hero: Performer, dt: number) {
      playing(g)?.camera(g, camera, hero, dt)
    },
    room(g: Simulation, camera: T.PerspectiveCamera, hero: Performer, dt: number) {
      for (const v of all) {
        const scene = v.room?.(g, camera, hero, dt)
        if (scene) return scene
      }
    },
    hero: (g: Simulation) => playing(g)?.hero(g),
    hud(g: Simulation, map: boolean) {
      for (const v of all) v.hud(g, map)
    },
  }
}

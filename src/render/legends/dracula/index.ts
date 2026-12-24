import type { LegendView, Stage } from '../view.ts'

export function draculaView(_: Stage): LegendView {
  return {
    solids: [],
    overhangs: [],
    update() {},
    camera() {},
    hero: () => undefined,
    hud() {},
  }
}

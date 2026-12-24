import type { LegendView, Stage } from '../view.ts'

export function hagiView(_: Stage): LegendView {
  return {
    solids: [],
    overhangs: [],
    update() {},
    camera() {},
    hero: () => undefined,
    hud() {},
  }
}

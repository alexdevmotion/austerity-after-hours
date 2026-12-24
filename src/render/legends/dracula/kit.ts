import * as T from 'three'
import { footing } from '../../../legends/dracula/plan.ts'
import type { Night, TaskId } from '../../../legends/dracula/night.ts'
import { porter, type Chore } from '../../../models/legends/dracula-porter.ts'
import { cup } from '../../../models/legends/vlad-things.ts'
import { garlic } from './furniture.ts'
import { Mason } from './mason.ts'
import { metres, type Palette } from './materials.ts'

const { sin, cos, max, PI } = Math
const chores: Record<TaskId, Chore> = {
  clock: 'crank',
  linen: 'fold',
  vent: 'pull',
  bed: 'fold',
  portrait: 'fold',
  ledger: 'search',
  receipts: 'search',
  crate: 'pull',
  shutters: 'push',
  well: 'fold',
}
/** Elba, two R20 cells, chrome over tin. The lens looks along +Y. */
function torch(m: Mason) {
  m.dyed([0.3, 0.3, 0.32], () =>
    m.turn(
      'steel',
      0,
      -0.1,
      0,
      [
        [0.002, 0],
        [0.017, 0.004],
        [0.018, 0.13],
        [0.021, 0.14],
        [0.031, 0.185],
        [0.032, 0.2],
      ],
      14,
      true
    )
  )
  m.turn(
    'lampglass',
    0,
    0.098,
    0,
    [
      [0.029, 0],
      [0.001, 0.004],
    ],
    14
  )
  m.box('enamel', 0.018, 0.01, 0, 0.006, 0.022, 0.009, 0.002)
}
function candle(m: Mason) {
  m.turn(
    'stick',
    0,
    -0.02,
    0,
    [
      [0.002, 0],
      [0.045, 0.004],
      [0.05, 0.014],
      [0.018, 0.016],
      [0.017, 0.034],
    ],
    14,
    true
  )
  m.turn(
    'wax',
    0,
    0.01,
    0,
    [
      [0.0125, 0],
      [0.012, 0.11],
      [0.004, 0.116],
    ],
    9,
    true
  )
}
function linen(m: Mason) {
  for (let i = 0; i < 4; i++)
    m.dyed([1.25 - 0.05 * (i % 2), 1.25 - 0.04 * (i % 2), 1.22], () =>
      m.box('cloth', 0, 0.02 + 0.036 * i, 0, 0.36 - 0.015 * (i % 3), 0.034, 0.26, 0.014)
    )
}
/** Ilie's belongings for the night, in his hands. */
export function belongings(scene: T.Scene, hero: T.Object3D, look: Palette) {
  const make = (draw: (m: Mason) => void) => {
    const m = new Mason()
    draw(m)
    const group = new T.Group()
    for (const [name, geometry] of m.build(metres)) {
      const mesh = new T.Mesh(geometry, look.get(name))
      mesh.castShadow = name !== 'lampglass'
      group.add(mesh)
    }
    group.visible = false
    scene.add(group)
    return group
  }
  const items = { torch: make(torch), candle: make(candle), garlic: make(garlic), linen: make(linen) }
  /** Out of the crate, and on its way back to the well. */
  const prize = cup('gold')
  prize.visible = false
  scene.add(prize)
  const man = porter(hero)
  const ahead = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const { right, left } = man.palms
  let phase = 0
  return {
    restore: man.restore,
    /** Where the light in his hand is, once posed. */
    torch: items.torch.position,
    flame: new T.Vector3(),
    update(n: Night, time: number, dt: number, cut: boolean) {
      const { hero: h, scene: shot, act } = n
      const task = n.task
      const carrying = n.mode === 'shift' && n.chapter === 1 && (n.step === 1 || n.step === 2)
      const beam = n.torch && shot?.name !== 'finale'
      const golden = n.dawn && shot?.name !== 'finale' && n.charm < 0.02
      man.pose(
        {
          crouch: h.crouch,
          torch: beam,
          candle: n.candle && !beam,
          garlic: n.charm,
          bundle: carrying || golden,
          chore: act ? (act.kind === 'cell' ? 'fold' : task && chores[task]) : undefined,
          startled: shot?.name === 'caught',
          yaw: shot ? h.yaw : n.yaw,
          pitch: shot ? 0 : n.pitch,
          time,
        },
        dt,
        cut
      )
      const here = hero.visible
      const yaw = shot ? h.yaw : n.yaw
      ahead.set(-sin(yaw), -0.42 * n.pitch + 0.02, -cos(yaw)).normalize()
      items.torch.visible = here && beam && !act
      items.torch.position.copy(right)
      items.torch.quaternion.setFromUnitVectors(up, ahead)
      items.candle.visible = here && n.candle && !beam && !act
      items.candle.position.copy(right)
      items.candle.position.y += 0.03
      this.flame.copy(items.candle.position)
      this.flame.y += 0.155
      phase += dt * 7
      items.garlic.visible = here && n.charm > 0.02
      items.garlic.position.copy(left)
      items.garlic.rotation.set(0.25 * sin(phase), yaw, 0.3 * sin(phase * 0.83))
      prize.visible = here && golden && !act
      prize.position.copy(left)
      prize.position.y -= 0.02
      prize.rotation.y = yaw
      items.linen.visible = here && carrying && !act
      items.linen.position.copy(left)
      items.linen.position.y -= 0.03
      items.linen.rotation.y = h.yaw + PI * 0.5
      items.linen.position.y = max(items.linen.position.y, footing(h) + 0.3)
    },
    hide() {
      for (const item of Object.values(items)) item.visible = false
      prize.visible = false
    },
  }
}

import * as T from 'three'
import { axeStroke, craft, landing } from '../../borgo/folk.ts'
import { FarmRig, smooth } from '../../models/farm/rig.ts'
import type { Choreography } from '../../models/legends/kit.ts'

/** Handwork for one neighbour. `clock` is street time and `rest` is true
 * while they have stopped to look at the player. */
export type Handwork = { show: Choreography; prop: T.Object3D; clock: number; rest: boolean }

const ash = 0xb08a58,
  steel = 0x8f9694
/** A tool drawn along +Y from the lower hand. */
function tool(name: string, build: (f: FarmRig) => void) {
  const f = new FarmRig()
  f.skin = f.joint('Mâner', [0, 0, 0])
  build(f)
  const root = f.finish(name, 0.3, 0.3)
  // The contact shadow belongs to standing animals.
  root.children[1].visible = false
  return root
}
const up = new T.Vector3(0, 1, 0),
  along = new T.Vector3()

/** Move one hand to a point on the tool, in actor space. */
function hold(stage: Parameters<Choreography>[0], hand: 0 | 1, x: number, y: number, z: number) {
  const { solver, limbs } = stage
  const side = hand ? -1 : 1
  solver.point.set(x + side * 0.035, y, z - 0.05)
  solver.pole.set(side * 0.55, -0.7, -0.35)
  solver.solve(limbs[hand].arm, 1, false)
}
function stand(stage: Parameters<Choreography>[0], spread: number, lead: number) {
  const { solver, limbs } = stage
  for (const i of [0, 1] as const) {
    const side = i ? -1 : 1
    solver.point.set(side * spread, 0.085, side * lead)
    solver.pole.set(side * 0.2, 0.4, 1)
    solver.solve(limbs[i].leg, 1, false)
  }
}

function lean(stage: Parameters<Choreography>[0], prop: T.Object3D, height: number, time: number) {
  const breath = Math.sin(time * 1.4)
  stage.bone('Spine').rotateX(0.13 + 0.012 * breath)
  stage.bone('Head').rotateX(-0.06)
  stage.bone('Head').rotateY(0.22 * Math.sin(time * 0.31))
  prop.position.set(0, 0, 0.34)
  prop.rotation.set(-0.02, 0, 0)
  hold(stage, 0, 0.02, height, 0.34)
  hold(stage, 1, -0.02, height + 0.05, 0.34)
}

function woodcutter(): Handwork {
  const prop = tool('Topor', (f) => {
    f.tube(
      [
        [0, -0.12, 0],
        [0, 0.3, 0.01],
        [0, 0.78, 0],
      ],
      0.019,
      ash,
      0.016,
      6
    )
    f.volume(
      [
        [-0.055, 0.72, 0.017, 0.045],
        [0.03, 0.72, 0.022, 0.04],
        [0.1, 0.715, 0.012, 0.062],
        [0.17, 0.71, 0.002, 0.088],
      ],
      ([, , z]) => (z > 0.13 ? 0xc9cfcc : steel),
      8,
      2,
      false,
      0.4
    )
  })
  const work: Handwork = {
    prop,
    clock: 0,
    rest: false,
    show(stage) {
      const p = work.rest ? -1 : axeStroke(work.clock)
      stand(stage, 0.17, 0.06)
      if (p < 0) {
        lean(stage, prop, 0.92, work.clock)
        // Head down on the ground, hands on the end of the handle.
        prop.position.set(0, 0.79, 0.34)
        prop.rotation.set(Math.PI, 0, 0)
        return
      }
      // 1 above the head, 0 in the log. A slow lift, a short fall and a
      // moment to work the blade free.
      const lift = smooth(p, 0.08, 0.46) * (1 - smooth(p, landing - 0.12, landing) ** 2)
      const angle = -0.32 + 2.9 * lift
      const reach = Math.sin(Math.PI * lift)
      const y = 0.86 + 0.84 * lift,
        z = 0.44 - 0.3 * lift + 0.2 * reach
      stage.bone('Spine').rotateX(0.42 * (1 - lift) - 0.1 * lift)
      stage.bone('Spine2').rotateX(0.12 * (1 - lift) - 0.08 * lift)
      stage.bone('Head').rotateX(0.05 * (1 - lift) - 0.1 * lift)
      along.set(0, Math.sin(angle), Math.cos(angle))
      prop.position.set(0, y, z)
      prop.quaternion.setFromUnitVectors(up, along)
      hold(stage, 0, 0, y, z)
      const slide = 0.16 + 0.24 * lift * (1 - smooth(p, 0.4, landing))
      hold(stage, 1, 0, y + along.y * slide, z + along.z * slide)
    },
  }
  return work
}

function shepherd(): Handwork {
  const prop = tool('Bâtă ciobănească', (f) => {
    f.tube(
      [
        [0, 0, 0],
        [0.01, 0.6, 0.012],
        [-0.008, 1.16, 0],
        [0, 1.36, 0.01],
        [0.03, 1.45, 0.02],
      ],
      0.017,
      0x6d4a2c,
      0.026,
      7
    )
  })
  const work: Handwork = {
    prop,
    clock: 0,
    rest: false,
    show(stage) {
      stand(stage, 0.13, 0.05)
      lean(stage, prop, 1.16, work.clock)
    },
  }
  return work
}

function picker(): Handwork {
  const prop = new T.Group()
  prop.name = 'Coș cu hribi'
  const basket = tool('Coș', (f) => {
    f.volume(
      [
        [0, 0, 0.11, 0.09],
        [0.02, 0, 0.13, 0.105],
        [0.1, 0, 0.155, 0.125],
        [0.19, 0, 0.175, 0.145],
        [0.2, 0, 0.16, 0.13],
        [0.13, 0, 0.15, 0.12],
      ],
      ([, y], u) => ((Math.floor(u * 18) + Math.floor(y * 40)) % 2 ? 0xa98050 : 0x7d5a35),
      18,
      2,
      true
    )
    f.tube(
      [
        [-0.17, 0.18, 0],
        [-0.13, 0.33, 0],
        [0, 0.4, 0],
        [0.13, 0.33, 0],
        [0.17, 0.18, 0],
      ],
      0.011,
      0x8a653c
    )
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 0.035 + 0.075 * Math.sqrt(i / 9)
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r * 0.8
      f.oval([x, 0.205 + 0.02 * (i % 3), z], [0.045, 0.026, 0.043], i % 4 ? 0x8a5a33 : 0xa9723f, 8, 0.2)
    }
  })
  const stick = tool('Băț', (f) =>
    f.tube(
      [
        [0, -0.12, 0],
        [0.012, 0.4, 0.01],
        [0, 0.98, 0],
      ],
      0.013,
      0x6b4c31,
      0.008,
      5
    )
  )
  prop.add(basket, stick)
  const work: Handwork = {
    prop,
    clock: 0,
    rest: false,
    show(stage) {
      const t = work.clock
      const search = work.rest ? 0 : 1
      const sweep = search * (0.26 * Math.sin(t * 1.1) + 0.05 * Math.sin(t * 3.7))
      stand(stage, 0.12, 0.05)
      stage.bone('Spine').rotateX(0.1 + 0.3 * search)
      stage.bone('Spine2').rotateY(-0.35 * sweep)
      stage.bone('Head').rotateX(0.2 * search)
      stage.bone('Head').rotateY(-0.5 * sweep)
      const y = 0.87 - 0.02 * search
      hold(stage, 0, 0.3, y, 0.26)
      basket.position.set(0.3, y - 0.42, 0.27)
      basket.rotation.set(0.03 * Math.sin(t * 1.9), 0.3, 0.02)
      const x = -0.24 - 0.12 * sweep,
        z = 0.36
      hold(stage, 1, x, y + 0.05, z)
      along.set(-0.1 - 0.9 * sweep, -0.86, 0.3 + 0.24 * search + 0.05 * Math.sin(t * 2.3)).normalize()
      stick.position.set(x, y + 0.05, z)
      stick.quaternion.setFromUnitVectors(up, along)
    },
  }
  return work
}

export const crafts: Record<string, (() => Handwork) | undefined> = {
  [craft.cutter]: woodcutter,
  [craft.shepherd]: shepherd,
  [craft.picker]: picker,
}

import * as T from 'three'
import type { Block } from '../../life/craft.ts'
import { makePerson } from '../../../models/people.ts'
import { ch, change, flatten, stance, type Pose } from '../../../models/legends/nadia-pose.ts'
import { Rig } from '../../../models/legends/nadia-rig.ts'
import { campfire as fire } from '../../../litoral/epava/finds.ts'
import { deckAt, pieces } from '../../../litoral/epava/plan.ts'
import type { Simulation } from '../../../simulation.ts'
import { angle, clamp, distance } from '../../../world.ts'
import { atlasInk } from '../../ink.ts'
import { afloat, skiffModel } from '../rowboat.ts'
import { bell, bellCast } from './fittings.ts'
import { telegraphHandle } from './cabins.ts'
import type { Paint } from './skin.ts'
import { Yard } from './yard.ts'

const { sin, cos, PI, abs, exp, atan2, max } = Math
const spots = { bogdan: { x: 57.35, z: -1.35 }, carmen: { x: 55.35, z: -1.3 } } as const
/** Where the jury leans out to see the water. */
const rail = { x: 60.4, z: 4.05 } as const

const seat = change(stance, {
  f: 0,
  u: 0.2,
  pitch: -4,
  bend: 14,
  nod: 6,
  legs: { w: 1, o: 16, heel: 0 },
  ll: { p: [0.52, 0.15, 0], q: 8 },
  rl: { p: [0.47, -0.16, 0], q: -8 },
})
const strumming: Pose = change(seat, {
  la: { w: 1, p: [0.33, 0.44, 0.62], q: 30, k: -10 },
  ra: { w: 1, p: [0.3, -0.06, 0.45], q: 40 },
})
const hugging: Pose = change(seat, {
  bend: 24,
  arms: { w: 1 },
  la: { p: [0.42, 0.05, 0.4], q: -50 },
  ra: { p: [0.42, -0.05, 0.38], q: 50 },
})
const judging: Pose = change(stance, {
  bend: 6,
  nod: 14,
  ll: { p: [0.06, 0.12, 0] },
  rl: { p: [-0.08, -0.12, 0] },
  la: { w: 1, p: [0.34, 0.16, 1.52], q: -20, k: 10 },
  ra: { w: 1, p: [0.34, -0.16, 1.52], q: 20, k: 10 },
})

/** Only the body: the street's own shadow patch belongs on flat ground. */
const bare = (p: ReturnType<typeof makePerson>) => {
  for (const o of p.root.children) if ((o as T.Mesh).isMesh) o.visible = false
}

/** A cheap Reghin guitar, neck to the player's left. */
function guitar(y: Yard) {
  y.sky = 0.9
  y.paint(0xa8662c, 1, () => {
    for (const [u, r] of [
      [-0.13, 0.19],
      [0.12, 0.14],
    ])
      y.lathe(
        'enamel',
        [u, 0, -0.045],
        [0, 0, 1],
        [
          [0, 0],
          [r, 0],
          [r, 0.09],
          [0, 0.09],
        ],
        18
      )
    y.box('enamel', -0.01, -0.12, 0, 0.16, 0.24, 0.088)
  })
  y.paint(0x120c08, 1, () =>
    y.lathe(
      'plain',
      [0.02, 0, 0.046],
      [0, 0, 1],
      [
        [0.045, 0],
        [0, 0.001],
      ],
      14
    )
  )
  y.paint(0x3a2416, 1, () => {
    y.box('plain', 0.43, -0.024, 0.03, 0.44, 0.048, 0.03)
    y.box('plain', 0.7, -0.035, 0.024, 0.13, 0.07, 0.022)
    y.box('plain', -0.16, -0.05, 0.05, 0.025, 0.1, 0.014)
  })
  y.paint(0xd8d2c0, 1, () => {
    for (let i = 0; i < 6; i++)
      y.pipe('plain', [-0.16, -0.021 + i * 0.0084, 0.062], [0.66, -0.018 + i * 0.0072, 0.05], 0.0011, 3)
  })
  y.sky = undefined
}
const flames = (y: Yard) => {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257,
      r = i ? 0.1 : 0
    y.turn(
      'lamp',
      cos(a) * r,
      0,
      sin(a) * r,
      [
        [0.03, 0],
        [0.075 - 0.02 * (i % 2), 0.09],
        [0.04, 0.24],
        [0, i ? 0.32 + 0.06 * (i % 3) : 0.52],
      ] as [number, number][],
      7,
      true
    )
  }
}

/** Everything about the wreck that moves: her bell, the telegraph, two
 * students with a guitar, the boat tied to her and the one that whistles. */
export function company(scene: T.Scene, ship: T.Group, city: Block, paint: () => Paint) {
  function part(name: string, draw: (y: Yard) => void) {
    const y = new Yard()
    draw(y)
    const group = new T.Group()
    group.name = 'Evangelia / ' + name
    for (const [finish, geometry] of y.bake()) {
      const mesh = new T.Mesh(geometry, paint()(finish))
      mesh.userData.finish = finish
      mesh.castShadow = finish !== 'lamp'
      mesh.receiveShadow = true
      group.add(mesh)
    }
    return group
  }
  const clapper = part('clopot', bellCast)
  clapper.position.set(bell.x, bell.y + 0.36, bell.z)
  const t = pieces.find((p) => p.kind === 'telegraph')!
  const handle = part('manetă', telegraphHandle)
  handle.position.set(t.x - 0.09, t.y + 1.02, t.z)
  ship.add(clapper, handle)
  const blaze = part('foc', flames)
  blaze.position.set(fire.x, deckAt(fire.x) + 0.06, fire.z)
  ship.add(blaze)

  let students: ReturnType<typeof troupe> | undefined
  let tied: ReturnType<typeof skiffModel> | undefined, patrol: ReturnType<typeof rescue> | undefined
  let order = -0.9,
    last = 0

  function troupe() {
    const sit = (seed: number, name: string, at: { x: number; z: number }) => {
      const p = makePerson('citizen', seed, 'turist')
      p.root.name = name
      p.root.position.set(at.x, deckAt(at.x), at.z)
      p.root.rotation.y = atan2(at.x - fire.x, at.z - fire.z)
      ship.add(p.root)
      const rig = new Rig(0.95)
      return { p, rig, at }
    }
    const bogdan = sit(2, 'Bogdan', spots.bogdan),
      carmen = sit(5, 'Carmen', spots.carmen)
    const body = part('chitară', guitar)
    // Resting on the right thigh, the neck a little up.
    body.position.set(0.04, 0.38, -0.26)
    body.rotation.set(-0.16, PI, 0.3, 'YXZ')
    bogdan.p.root.add(body)
    const sheet = document.createElement('canvas')
    sheet.width = 256
    sheet.height = 160
    const map = new T.CanvasTexture(sheet)
    map.colorSpace = T.SRGBColorSpace
    const card = new T.Mesh(
      new T.PlaneGeometry(0.42, 0.27),
      new T.MeshStandardMaterial({ map, roughness: 0.9, side: T.DoubleSide })
    )
    card.name = 'Nota'
    card.position.set(0, 1.66, -0.38)
    carmen.p.root.add(card)
    let shown = -1
    const write = (value: number) => {
      if (value === shown) return
      shown = value
      const c = atlasInk(sheet)
      c.fillStyle = '#e9dfc4'
      c.fillRect(0, 0, 256, 160)
      c.fillStyle = '#1d2f4a'
      c.textAlign = 'center'
      c.font = '900 118px Barlow, sans-serif'
      c.fillText((value / 10).toFixed(1).replace('.', ','), 128, 122, 230)
      map.needsUpdate = true
    }
    return { bogdan, carmen, card, write }
  }
  type Troupe = ReturnType<typeof troupe>
  function play(q: Troupe, g: Simulation) {
    const aboard = g.life.aquatics.ship
    const { time } = g
    const w = aboard.walker
    const watch = (s: Troupe['bogdan'], pose: Pose, facing: number) => {
      flatten(pose, 0.95, s.rig.pose)
      // Whoever comes near is worth a look.
      const near = aboard.aboard ? Math.hypot(w.x - s.at.x, w.z - s.at.z) : 99
      if (near < 5) {
        const want = clamp(angle(atan2(s.at.x - w.x, s.at.z - w.z) - facing), -1.1, 1.1)
        s.rig.pose[ch.turn] = want
        s.rig.pose[ch.nod] = -0.24
      }
    }
    const { bogdan, carmen, card, write } = q
    watch(bogdan, strumming, bogdan.p.root.rotation.y)
    const beat = time * 2.1
    bogdan.rig.pose[ch.arm[1] + ch.ap + 2] += 0.05 * sin(beat * PI)
    bogdan.rig.pose[ch.arm[0] + ch.ap + 1] -= 0.09 * max(0, sin((beat * PI) / 4))
    bogdan.rig.pose[ch.side] = 0.05 * sin((beat * PI) / 2)
    const jury = !!aboard.leap?.bow || (!!aboard.mark && aboard.time - aboard.mark.at < 9)
    card.visible = jury && !!aboard.mark && !aboard.leap
    if (aboard.mark) write(aboard.mark.value)
    const { root } = carmen.p
    if (jury) {
      root.position.set(rail.x, deckAt(rail.x), rail.z)
      root.rotation.y = PI
      watch(carmen, card.visible ? judging : { ...judging, la: strumming.la, ra: hugging.ra }, PI)
      if (!card.visible) for (const a of ch.arm) carmen.rig.pose[a + ch.aw] = 0
    } else {
      const { x, z } = spots.carmen
      root.position.set(x, deckAt(x), z)
      root.rotation.y = atan2(x - fire.x, z - fire.z)
      watch(carmen, hugging, root.rotation.y)
      carmen.rig.pose[ch.side] = 0.04 * sin((beat * PI) / 2)
    }
    for (const s of [bogdan, carmen]) {
      s.p.animate(time, 0, false, false, 0, { choreography: s.rig.choreography })
      bare(s.p)
    }
  }
  function rescue() {
    const boat = skiffModel(scene, city.material, 'Salvamar · Romică', 'SALVAMAR', '#a83218')
    const romica = makePerson('citizen', 3, 'turist')
    romica.root.name = 'Romică'
    scene.add(romica.root)
    return { boat, romica }
  }

  /** `near` is true while the lens is close enough to see faces. */
  return (g: Simulation, near: boolean, bow: boolean) => {
    const { ship: visit, time, sea } = g.life.aquatics
    const dt = clamp(g.time - last, 0, 0.1)
    last = g.time
    const swing = visit.ringing
    clapper.rotation.x = 0.62 * swing * sin(visit.time * 6.4)
    if (visit.has('telegraph')) order += (0.9 - order) * (1 - exp(-dt * 6))
    handle.rotation.x = order
    const night = fire.lit(g.life.hour)
    blaze.visible = bow && night
    if (blaze.visible) {
      blaze.scale.set(
        1 + 0.1 * sin(g.time * 13),
        0.85 + 0.2 * abs(sin(g.time * 9.1) * sin(g.time * 5.3)),
        1 + 0.1 * cos(g.time * 11)
      )
      blaze.rotation.y = g.time * 0.7
    }
    if (near && bow) students ??= troupe()
    if (students) {
      for (const s of [students.bogdan, students.carmen]) s.p.root.visible = bow
      if (bow) play(students, g)
    }
    const at = visit.moored
    if (at) tied ??= skiffModel(scene, city.material, 'Barca legată', 'B.T.T.   14')
    if (tied) {
      tied.root.visible = !!at && !!g.life.aquatics.region
      if (tied.root.visible) {
        const f = afloat(at!, { time, sea })
        tied.root.position.set(f.x, f.y, f.z)
        tied.root.rotation.copy(f.rotation)
        tied.row({ phase: 0, effort: 0 })
      }
    }
    const boat = visit.launch
    if (boat) patrol ??= rescue()
    if (patrol) {
      const shown = !!boat && distance(boat, g.hero) < 120
      patrol.boat.root.visible = patrol.romica.root.visible = shown
      if (shown) {
        const row = { phase: (time * 0.62) % 1, effort: 0.9 }
        const f = afloat(boat!, { time, sea }, row.phase, row.effort)
        for (const o of [patrol.boat.root, patrol.romica.root]) {
          o.position.set(f.x, f.y, f.z)
          o.rotation.copy(f.rotation)
        }
        patrol.boat.row(row)
        patrol.romica.animate(time, 0, false, false, 0, { row })
      }
    }
  }
}

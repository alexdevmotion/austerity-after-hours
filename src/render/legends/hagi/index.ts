import * as T from 'three'
import { penumbra } from '../../../city/atlas.ts'
import { lampsLit } from '../../../legends/hagi/places.ts'
import type { Life } from '../../../life/life.ts'
import type { LegendView, Performer, Stage } from '../view.ts'
import { Leather, promise, spray, wake } from './ball.ts'
import { blades } from './blades.ts'
import { boards, tally } from './boards.ts'
import { director } from './camera.ts'
import { crowd, rooms } from './crowd.ts'
import { floodlights, mist, shades } from './flood.ts'
import { goals } from './goals.ts'
import { strip } from './hud.ts'
import { goal, northGoal, pitch } from './layout.ts'
import { pitchGround } from './pitch.ts'
import { players } from './players.ts'
import { behindTheLamps, site, underTheLamps } from './stands.ts'

/** How strongly the north-east rack outshines the moon it stands in for. */
const rack = { intensity: 3, color: new T.Color(0xfff3e2) }
const spill = new T.Color(0x9fb0bd),
  plain = new T.Color(0xffffff)
const crown = new T.Vector3(),
  boots = new T.Vector3(),
  other = new T.Vector3()
const joints = new WeakMap<Performer, T.Object3D[]>()
/** Head and both feet, looked up once a man. */
function points(p: Performer) {
  let list = joints.get(p)
  if (!list) joints.set(p, (list = ['Head', 'LeftFoot', 'RightFoot'].map((n) => p.root.getObjectByName(n)!)))
  return list
}
const { clamp, damp } = T.MathUtils

export function hagiView(stage: Stage): LegendView {
  const root = new T.Group()
  root.name = 'Baza sportivă'
  root.visible = false
  stage.scene.add(root)
  const lights = stage.scene.children
  const sun = lights.find((o) => o instanceof T.DirectionalLight) as T.DirectionalLight | undefined
  const hemi = lights.find((o) => o instanceof T.HemisphereLight) as T.HemisphereLight | undefined
  const lit = { value: 0 },
    clock = { value: 0 }
  const ground = site()
  const homes = behindTheLamps(stage.city.material, lit),
    concrete = underTheLamps(stage.city.material, lit)
  const mood = { value: new T.Vector3() }
  const team = players(root)
  const shots = director()
  let lens: T.PerspectiveCamera | undefined
  let life: Life | undefined
  const captions = strip(() => life?.key('KeyX'))
  let ready = false
  let turf = (_: T.PerspectiveCamera) => {}
  let score: ReturnType<typeof tally> | undefined
  let frames: ReturnType<typeof goals> | undefined
  let ball: Leather | undefined, kids: Leather | undefined
  let hint: ReturnType<typeof promise> | undefined
  let water: ReturnType<typeof spray> | undefined
  let streak: ReturnType<typeof wake> | undefined
  let dark: ReturnType<typeof shades> | undefined
  let last = 0,
    cue = 0,
    kidCue = 0,
    aiming = 0,
    clockWas = 0
  function* construction() {
    pitchGround(root, { lit })
    turf = blades(root, { lit, clock }, stage.quality)
    yield
    yield* ground.build(root, concrete, homes, stage.quality > 0)
    const decal = { vertexColors: true, transparent: true, map: penumbra(), depthWrite: false }
    ground.contacts.emit(root, new T.MeshBasicMaterial(decal), 'Umbre la stadion')
    yield
    frames = goals(root)
    boards(root)
    score = tally(root)
    yield
    floodlights(root, lit, clock)
    mist(root, lit, clock, stage.quality)
    rooms(root, lit, clock)
    crowd(root, { clock, mood, lit }, stage.quality)
    yield
    dark = shades(root, lit, 12)
    ball = new Leather(root, penumbra())
    kids = new Leather(root, penumbra())
    hint = promise(root)
    water = spray(root)
    streak = wake(root)
    yield
    while (!team.build()) yield
  }
  const work = construction()
  let ilie: Performer | undefined
  function silhouette(p: Performer) {
    const [head, left, right] = points(p)
    crown.setFromMatrixPosition(head.matrixWorld)
    boots
      .setFromMatrixPosition(left.matrixWorld)
      .add(other.setFromMatrixPosition(right.matrixWorld))
      .multiplyScalar(0.5)
    boots.y -= 0.1
    crown.y += 0.12
    dark!.add(boots, crown)
  }
  return {
    solids: ground.solids,
    overhangs: [],
    update(g, camera) {
      const away = Math.hypot(camera.position.x - pitch.x, camera.position.z - pitch.z)
      root.visible = away < 260
      let fresh = false
      const legend = g.life.legends.hagi
      if (!ready && away < 420) {
        const here = !!legend.round
        do {
          ready = !!work.next().done
          fresh ||= ready
        } while (here && !ready)
      }
      if (!root.visible) return fresh
      const panel = g.life.panel
      const talking = panel === 'hagi' || panel === 'hagiResult'
      const t = (clock.value = g.time + legend.time + (talking ? g.life.panelTime : 0))
      const dt = clamp(t - last, 0, 0.1)
      last = t
      lit.value = lampsLit(g.life.hour)
      homes.color.copy(stage.city.material.color).lerp(plain, 0.3 * lit.value)
      const r = legend.round
      if (!ball || !kids || !hint || !water || !streak || !frames) return fresh
      const sum = r?.total
      score!('ILIE', 'HAGI', sum?.ilie ?? 0, sum?.hagi ?? 0)
      if (sun && lit.value && away < 90) {
        sun.color.lerp(rack.color, lit.value)
        sun.intensity += (rack.intensity - sun.intensity) * lit.value
      }
      if (hemi && lit.value && away < 90) {
        // Under the lamps the eye forgets the blue of the sky.
        hemi.color.lerp(spill, 0.6 * lit.value)
        hemi.intensity *= 1 - 0.42 * lit.value
      }
      concrete.color.copy(stage.city.material.color).lerp(plain, 0.72 * lit.value)
      mood.value.set(r?.roar ?? 0, r?.sigh ?? 0, r?.tension ?? 0)
      const close = away < 95
      team.update(legend, g.player, talking, t, dt, close)

      // The kids' ball, and the one everybody is looking at.
      const b2 = legend.kickabout.ball
      kids.visible = close && !r
      if (close && !r) {
        kids.place(northGoal.x - b2.x, b2.y, northGoal.z - b2.z)
        kids.spin(b2, dt, true)
      }
      ball.visible = !!r || close
      const [south, north] = frames.swells
      if (r) {
        const a = r.attempt
        const { x, y, z } = a.shown.ball
        const ran = clamp(a.clock - clockWas, 0, 0.1)
        ball.place(goal.x + x, y, goal.z + z)
        if (a.clock > 0) ball.spin(a.ball, ran)
        const loose = a.settled ? a.clock - a.settled : 0
        streak.update(
          goal.x + x,
          y,
          goal.z + z,
          a.clock,
          clamp((a.ball.speed - 6) / 9, 0, 1) * (1 - clamp(loose * 6, 0, 1)) * (r.phase === 'replay' ? 0.4 : 0.8)
        )
        clockWas = a.clock
        if (a.clock < 0) south.depth = 0
        aiming = damp(aiming, r.phase === 'aim' ? 1 : 0, r.phase === 'aim' ? 6 : 16, dt)
        hint.update(r.path, r.pathCount, r.aim, r.blocked ? 2 : r.tight ? 1 : 0, aiming, t)
        water.update(t, stage.quality ? 640 : 480)
        for (const c of r.cues) {
          if (c.id <= cue) continue
          cue = c.id
          if (c.kind === 'kick') water.burst(goal.x + c.x, 0.05, goal.z + c.z, a.ball.vx, a.ball.vz, 1, 46)
          else if (c.kind === 'grass' && c.power > 2)
            water.burst(goal.x + c.x, 0.04, goal.z + c.z, a.ball.vx, a.ball.vz, 0.7, 16)
          else if (c.kind === 'net') {
            south.at.set(x, y, z)
            south.depth = clamp(c.power * 0.035, 0.12, 0.75)
            south.age = 0
          }
        }
        if (a.ball.net && a.ball.speed > 0.4) south.at.set(x, y, z)
        south.age += ran
      } else {
        cue = 0
        clockWas = 0
        aiming = 0
        hint.line.visible = hint.mark.visible = false
        water.points.visible = false
        streak.mesh.visible = false
        ball.place(team.ball.x, team.ball.y, team.ball.z)
        south.age += dt
        for (const c of legend.kickabout.cues) {
          if (c.id <= kidCue) continue
          kidCue = c.id
          if (c.kind !== 'net') continue
          north.at.set(b2.x, b2.y, b2.z)
          north.depth = clamp(c.power * 0.035, 0.1, 0.6)
          north.age = 0
        }
        north.age += dt
        shots.reset()
      }
      water.points.visible = !!r
      dark!.begin()
      if (close) {
        for (const p of team.cast) if (p.root.visible) silhouette(p)
        if (r && ilie) silhouette(ilie)
        const { x, y, z } = ball.mesh.position
        dark!.add(boots.set(x, y - 0.1, z), crown.set(x, y + 0.1, z), 0.15)
      }
      dark!.end()
      frames.update()
      turf(camera)
      return fresh
    },
    camera(g, camera, hero, dt) {
      const r = g.life.legends.hagi.round
      if (!r) return
      ilie = hero
      lens = camera
      shots.update(r, camera, dt)
      hero.root.visible = true
    },
    hero(g) {
      const legend = g.life.legends.hagi
      return legend.round && team.ilie(legend.round, g.time + legend.time)
    },
    hud(g, map) {
      life = g.life
      captions(g.life.legends.hagi, lens, map)
    },
  }
}

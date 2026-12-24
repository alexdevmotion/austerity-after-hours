import * as T from 'three'
import { type Simulation } from '../simulation.ts'
import { clamp, distance } from '../world.ts'
import { signalEffects } from './signal.ts'
import { inductionLight } from './induction.ts'
import { fragments } from './fragments.ts'
import { breakEffects } from './break-effects.ts'
import { tornParts } from './torn.ts'
import { wrecks } from './wrecks.ts'
import { groundY } from './carpati/grade.ts'
import { pace } from '../models/vehicles/damage.ts'

type Piece = {
  p: T.Vector3
  v: T.Vector3
  size: number
  spin: number
  life: number
  floor: number
  color: T.Color
  hot: boolean
}
const sparks = [new T.Color(4, 1.9, 0.26), new T.Color(2.6, 0.47, 0.045)]
const glass = [new T.Color(0.2, 0.41, 0.49), new T.Color(0.63, 0.76, 0.8)]
const flakes = [new T.Color(0.07, 0.057, 0.044), new T.Color(0.21, 0.176, 0.147)]
const colors = {
  pulse: [new T.Color(0.19, 2.1, 3.8), new T.Color(1, 2.4, 3.6)],
  scatter: sparks,
  arc: [new T.Color(1.7, 0.37, 4.6), new T.Color(2.5, 1.1, 4.2)],
}
const up = new T.Vector3(0, 1, 0)

export function impacts(scene: T.Scene, emitter: T.Object3D, grain: T.Texture) {
  pace.budget = 1.5
  const debris = fragments(scene)
  const scenery = breakEffects(scene, grain)
  const wreckage = wrecks(scene, grain, scenery)
  const torn = tornParts(scene)
  const capacity = 300
  const mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), capacity)
  mesh.count = 0
  mesh.name = 'Impact particles'
  mesh.frustumCulled = false
  scene.add(mesh)
  const traces = inductionLight(scene, emitter)
  const signals = signalEffects(scene, grain)
  const line = new T.Vector3()
  let last = 0
  let run: Simulation | undefined
  let lastRound = -1
  const bits: Piece[] = []
  const dummy = new T.Object3D()
  let reuse = 0
  function burst(
    x: number,
    y: number,
    z: number,
    floor: number,
    n: number,
    speed: number,
    colors: T.Color[],
    hot: boolean
  ) {
    for (let i = 0; i < n; i++) {
      const direction = Math.random() * Math.PI * 2
      const power = (Math.random() * 0.93 + 0.07) * speed
      const fragment = {
        p: new T.Vector3(x, y, z),
        v: new T.Vector3(
          Math.sin(direction) * power,
          (Math.random() * 0.7 + 0.32) * power,
          Math.cos(direction) * power
        ),
        size: Math.random() * (hot ? 0.014 : 0.055) + (hot ? 0.008 : 0.022),
        spin: Math.random() * 14 - 7,
        life: hot ? 0.18 + Math.random() * 0.49 : 1 + Math.random() * 1.75,
        floor,
        color: colors[i % colors.length],
        hot,
      }
      if (bits.length < capacity) bits.push(fragment)
      else bits[reuse++ % capacity] = fragment
    }
  }
  return (g: Simulation, camera: T.Camera, cuff?: T.Object3D) => {
    const reset = g !== run || g.time < last
    signals(g, cuff ?? emitter)
    if (reset) {
      bits.length = 0
      lastRound = -1
      run = g
    }
    const dt = clamp(g.time - last, 0, 0.14)
    last = g.time
    debris(g, dt)
    torn(g)
    wreckage(g, dt)
    scenery(g)
    const floor = g.state.upstairs ? 5.1 : 0
    const round = g.traffic?.sidearms.shot
    if (round?.spark && lastRound !== round.time) {
      lastRound = round.time
      const p = round.end
      const ground = groundY(p)
      burst(p.x, ground + p.y, p.z, ground, 13, 4.7, sparks, true)
    }
    if (traces(g, camera, reset, cuff) && g.action.feedback) {
      const { at, result } = g.action.feedback
      if (result !== 'Dodge' && result !== 'Block')
        burst(
          at.x,
          at.y + floor,
          at.z,
          floor,
          result === 'Hit' ? 4 : 9,
          1.87,
          result === 'Parry' ? colors.pulse : sparks,
          true
        )
    }
    for (const ev of g.events) {
      if (ev.type === 'beam' && ev.hit) {
        const p = ev.end
        burst(p.x, p.y + floor, p.z, floor, ev.weapon === 'scatter' ? 8 : 15, 5.6, colors[ev.weapon], true)
      }
      if (
        ev.type !== 'impact' ||
        ev.broken ||
        ev.kind === 'water' ||
        ev.speed < 2.8 ||
        ev.kind === 'person' ||
        distance(g.player, ev.at) > 32 ||
        // The crash model reports the same blow with its energy and direction.
        g.events.some((c) => c.type === 'crash' && Math.hypot(c.x - ev.at.x, c.z - ev.at.z) < 2.5)
      )
        continue
      const { x, z } = ev.at,
        y = groundY(ev.at),
        strength = clamp(ev.speed * 0.37, 1, 9)
      if (!['cone', 'crate', 'drum', 'fence', 'tree'].includes(ev.kind))
        burst(x, y + 0.56, z, y, Math.ceil(strength * 5.2), strength * 1.35, sparks, true)
      if (ev.speed > 8) burst(x, y + 0.58, z, y, Math.ceil(strength * 1.7), strength * 0.73, flakes, false)
      if ((ev.speed > 13 && !['cone', 'crate', 'drum', 'fence', 'tree'].includes(ev.kind)) || ev.kind === 'glass')
        burst(x, y + 1.13, z, y, 15, strength, glass, false)
    }
    mesh.count = 0
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i]
      p.life -= dt
      if (p.life <= 0) {
        bits.splice(i, 1)
        continue
      }
      p.v.y -= 12.5 * dt
      p.p.addScaledVector(p.v, dt)
      if (p.p.y < p.floor + 0.025) {
        p.p.y = p.floor + 0.025
        p.v.y = Math.abs(p.v.y) * 0.31
        p.v.x *= 0.57
        p.v.z *= 0.57
        p.spin *= 0.58
      }
      dummy.position.copy(p.p)
      const scale = p.size * clamp(p.life * 7, 0, 1)
      if (p.hot) {
        dummy.quaternion.setFromUnitVectors(up, line.copy(p.v).normalize())
        dummy.scale.set(scale, scale * clamp(p.v.length() * 1.4, 1.8, 14), scale)
      } else {
        dummy.rotation.set(p.spin * p.life, p.life * 6.28, p.spin * 0.4)
        dummy.scale.set(scale, scale * 0.33, scale * 1.72)
      }
      dummy.updateMatrix()
      mesh.setMatrixAt(mesh.count, dummy.matrix)
      mesh.setColorAt(mesh.count++, p.color)
    }
    if (mesh.count) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    }
  }
}

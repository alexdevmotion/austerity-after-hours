import * as T from 'three'
import { type Simulation } from '../simulation.ts'
import { clamp, distance } from '../world.ts'
import { fragments } from './fragments.ts'
import { breakEffects } from './break-effects.ts'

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
const arc = [new T.Color(0.19, 2.1, 3.8), new T.Color(1, 2.4, 3.6)]
const up = new T.Vector3(0, 1, 0)

export function impacts(scene: T.Scene, emitter: T.Object3D, grain: T.Texture) {
  const debris = fragments(scene)
  const scenery = breakEffects(scene, grain)
  const capacity = 300
  const mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), capacity)
  mesh.count = 0
  mesh.name = 'Impact particles'
  mesh.frustumCulled = false
  scene.add(mesh)
  const glow = new T.MeshBasicMaterial({
    color: new T.Color(0.21, 1.6, 3),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const streak = new T.Mesh(new T.CylinderGeometry(0.012, 0.024, 1, 5), glow)
  const bloom = new T.Mesh(new T.CylinderGeometry(0.056, 0.097, 1, 5), glow.clone())
  const flash = new T.Mesh(new T.IcosahedronGeometry(0.098, 1), glow)
  const halo = new T.Mesh(new T.RingGeometry(0.87, 1, 32), glow.clone())
  halo.material.side = T.DoubleSide
  scene.add(streak, bloom, flash, halo)
  const line = new T.Vector3(),
    start = new T.Vector3(),
    stop = new T.Vector3()
  let last = 0,
    beam = 0
  let run: Simulation | undefined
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
  return (g: Simulation, camera: T.Camera) => {
    if (g !== run || g.time < last) {
      bits.length = 0
      beam = 0
      run = g
    }
    const dt = clamp(g.time - last, 0, 0.14)
    last = g.time
    debris(g, dt)
    scenery(g)
    beam = Math.max(0, beam - dt)
    const floor = g.state.upstairs ? 5.1 : 0
    for (const ev of g.events) {
      if (ev.type === 'beam') {
        if (g.action.aim > 0.34) emitter.getWorldPosition(start)
        else start.set(ev.origin.x, ev.origin.y + floor, ev.origin.z)
        stop.set(ev.end.x, ev.end.y + floor, ev.end.z)
        line.subVectors(stop, start)
        const len = line.length()
        for (const m of [streak, bloom]) {
          m.position.copy(start).lerp(stop, 0.5)
          m.scale.y = len
          m.quaternion.setFromUnitVectors(up, line.normalize())
        }
        flash.position.copy(start)
        halo.position.copy(stop)
        beam = 0.138
        if (ev.hit) burst(stop.x, stop.y, stop.z, floor, 17, 5.6, arc, true)
      }
      if (
        ev.type !== 'impact' ||
        ev.broken ||
        ev.kind === 'water' ||
        ev.speed < 2.8 ||
        ev.kind === 'person' ||
        distance(g.player, ev.at) > 32
      )
        continue
      const { x, z } = ev.at,
        strength = clamp(ev.speed * 0.37, 1, 9)
      if (!['cone', 'crate', 'drum', 'fence', 'tree'].includes(ev.kind))
        burst(x, 0.56, z, 0, Math.ceil(strength * 5.2), strength * 1.35, sparks, true)
      if (ev.speed > 8) burst(x, 0.58, z, 0, Math.ceil(strength * 1.7), strength * 0.73, flakes, false)
      if ((ev.speed > 13 && !['cone', 'crate', 'drum', 'fence', 'tree'].includes(ev.kind)) || ev.kind === 'glass')
        burst(x, 1.13, z, 0, 15, strength, glass, false)
    }
    streak.visible = bloom.visible = flash.visible = halo.visible = beam > 0
    if (beam) {
      glow.opacity = beam / 0.138
      bloom.material.opacity = 0.29 * glow.opacity
      halo.material.opacity = glow.opacity * 0.62
      halo.scale.setScalar(0.05 + (0.138 - beam) * 2.87)
      halo.quaternion.copy(camera.quaternion)
      flash.scale.setScalar(glow.opacity * 1.4)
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

import * as T from 'three'
import { devices, type Beam } from '../combat/arsenal.ts'
import type { Simulation } from '../simulation.ts'
import { groundY } from './carpati/grade.ts'

const up = new T.Vector3(0, 1, 0)
const palette = {
  pulse: new T.Color(devices.pulse.color),
  arc: new T.Color(devices.arc.color),
  scatter: new T.Color(devices.scatter.color),
}
const ice = new T.Color(0.55, 0.96, 1)
const brass = new T.Color(1, 0.79, 0.38)
type Trail = { a: T.Vector3; b: T.Vector3; kind: Beam['weapon']; hit: boolean; link: boolean; start: number }

/** All lobes and relays are drawn together. A single shared segment pool
 * means that even a branching discharge needs only three draws. */
export function inductionLight(scene: T.Scene, emitter: T.Object3D) {
  function pool(geometry: T.BufferGeometry, name: string, capacity: number) {
    const m = new T.InstancedMesh(
      geometry,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      }),
      capacity
    )
    m.material.forceSinglePass = true
    m.frustumCulled = false
    m.name = name
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.count = 0
    scene.add(m)
    return m
  }
  const lines = pool(new T.CylinderGeometry(0.63, 1, 1, 6, 1, true), 'Induction / threads', 512)
  const rings = pool(new T.RingGeometry(0.935, 1, 36), 'Induction / wave fronts', 48)
  const lights = pool(new T.IcosahedronGeometry(1, 1), 'Induction / spark', 32)
  const trails: Trail[] = []
  const matrix = new T.Object3D(),
    tint = new T.Color(),
    direction = new T.Vector3()
  const u = new T.Vector3(),
    v = new T.Vector3(),
    p = new T.Vector3()
  let previous: Simulation['action']['feedback']
  function add(mesh: T.InstancedMesh, color: T.Color, brightness: number) {
    if (mesh.count >= mesh.instanceMatrix.count) return
    matrix.updateMatrix()
    mesh.setMatrixAt(mesh.count, matrix.matrix)
    mesh.setColorAt(mesh.count++, tint.copy(color).multiplyScalar(brightness))
  }
  function line(a: T.Vector3, b: T.Vector3, width: number, color: T.Color, opacity: number) {
    direction.subVectors(b, a)
    const length = direction.length()
    if (length < 0.0001) return
    matrix.quaternion.setFromUnitVectors(up, direction.normalize())
    matrix.position.copy(a).lerp(b, 0.5)
    matrix.scale.set(width, length * 1.03, width)
    add(lines, color, opacity * 2.35)
    matrix.scale.set(width * 3.85, length, width * 3.85)
    add(lines, color, opacity * 0.19)
  }
  function wave(pos: T.Vector3, scale: number, color: T.Color, power: number, camera: T.Camera) {
    matrix.quaternion.copy(camera.quaternion)
    matrix.scale.setScalar(scale)
    matrix.position.copy(pos)
    add(rings, color, power)
  }
  function lightning(a: T.Vector3, b: T.Vector3, phase: number, color: T.Color, opacity: number) {
    const parts = Math.min(17, Math.max(4, Math.ceil(a.distanceTo(b) * 1.75)))
    u.copy(a)
    for (let i = 1; i <= parts; i++) {
      const k = i / parts
      const amplitude = Math.sin(Math.PI * k) * 0.21
      v.lerpVectors(a, b, k)
      v.x += amplitude * Math.sin(i * 1.95 + phase)
      v.y += amplitude * Math.sin(i * 2.43 + phase * 1.14)
      v.z += amplitude * Math.cos(i * 2.77 + phase)
      line(u, v, 0.026, color, opacity)
      if (i % 5 === 3) {
        p.copy(v)
        p.y += Math.sin(i + phase) * 0.36
        p.x += Math.cos(i + phase) * 0.32
        line(v, p, 0.009, color, opacity * 0.58)
      }
      u.copy(v)
    }
  }
  return (g: Simulation, camera: T.Camera, reset: boolean, cuff?: T.Object3D) => {
    if (reset) {
      trails.length = 0
      previous = null
    }
    const floor = g.state.upstairs ? 5.1 : 0
    for (const ev of g.events) {
      if (ev.type !== 'beam') continue
      const a = new T.Vector3(ev.origin.x, ev.origin.y + floor, ev.origin.z)
      const b = new T.Vector3(ev.end.x, ev.end.y + floor, ev.end.z)
      if (!ev.link && (cuff || g.action.aim > 0.34)) (cuff ?? emitter).getWorldPosition(a)
      if (trails.length >= 12) trails.shift()
      trails.push({ a, b, kind: ev.weapon, hit: ev.hit, link: ev.link, start: g.time })
    }
    lines.count = rings.count = lights.count = 0
    const round = g.traffic?.sidearms.shot
    if (round && g.time - round.time < 0.145 && !g.state.upstairs) {
      const { start, end } = round
      const age = (g.time - round.time) / 0.145
      u.set(start.x, groundY(start) + start.y, start.z)
      v.set(end.x, groundY(end) + end.y, end.z)
      const span = u.distanceTo(v)
      if (span > 1) {
        // Start at the outstretched pistol and let the tail burn away.
        u.lerp(v, 0.77 / span + (1 - 0.77 / span) * age)
        line(u, v, 0.009 * (1 - age), brass, 0.72 * (1 - age))
      }
    }
    for (let i = trails.length - 1; i >= 0; i--) {
      const { a, b, kind, hit, link, start } = trails[i]
      const age = (g.time - start) / (kind === 'arc' ? 0.213 : kind === 'pulse' ? 0.142 : 0.178)
      if (age >= 1) {
        trails.splice(i, 1)
        continue
      }
      const tail = 1 - age,
        color = palette[kind]
      if (kind === 'arc') lightning(a, b, Math.floor(g.time * 32) * 0.37 + i, color, tail)
      else line(a, b, kind === 'pulse' ? 0.023 : 0.017, color, tail)
      if (!link) {
        matrix.position.copy(a)
        matrix.scale.setScalar((kind === 'scatter' ? 0.062 : 0.088) * tail)
        add(lights, color, tail * 1.61)
      }
      if (kind === 'scatter') {
        p.lerpVectors(a, b, 0.12 + age * 0.88)
        wave(p, 0.039 + age * 0.58, color, 0.85 * tail, camera)
      }
      if (hit) {
        wave(b, 0.087 + age * (kind === 'scatter' ? 0.68 : 0.43), color, tail, camera)
        matrix.position.copy(b)
        matrix.scale.setScalar(0.091 * tail)
        add(lights, color, tail * 2)
      }
    }
    const fb = g.action.feedback
    if (fb && fb.result !== 'Dodge') {
      const age = (0.59 - (fb.until - g.time)) / 0.165
      if (age < 1) {
        const color = fb.result === 'Block' || fb.result === 'Parry' ? ice : brass
        const large = fb.result !== 'Hit' && fb.result !== 'Block'
        const strength = (1 - age) * (large ? 1 : 0.6)
        const { x, y, z } = fb.at
        p.set(x, y + floor, z).lerp(camera.position, 0.075)
        wave(p, (large ? 0.48 : 0.31) * (0.27 + age), color, strength, camera)
        for (let j = 0; j < 7; j++) {
          const theta = j * 2.399 + fb.until
          const length = (0.18 + 0.3 * age) * (1 + Math.cos(j * 2.187) * 0.36)
          const axis = direction.set(Math.sin(theta), Math.cos(theta), 0).applyQuaternion(camera.quaternion)
          u.copy(p).addScaledVector(axis, length * 0.77)
          v.copy(p).addScaledVector(axis, length * (large ? 1.56 : 1.04))
          line(u, v, 0.01, color, strength)
        }
      }
    }
    const changed = !!fb && fb !== previous
    previous = fb
    for (const m of [lines, rings, lights]) {
      m.visible = !!m.count
      if (!m.visible) continue
      m.instanceMatrix.needsUpdate = true
      m.instanceColor!.needsUpdate = true
    }
    return changed
  }
}

import * as T from 'three'
import { snowCover } from '../life/weather.ts'
import type { Simulation } from '../simulation.ts'
import { groundY } from './carpati/grade.ts'
import { fitment } from './fitment.ts'
import { wheelGround } from './pavement.ts'

const capacity = 960
/** Rear wheels first, the order the ruts are pressed in. */
const order = [2, 3, 0, 1]
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/** Rubber on the asphalt and ruts in the verge, one strip per wheel. A locked
 * or spinning wheel draws a narrow line, one that slides sideways a wide one,
 * as dark as the tread is loaded and hot. All of it is one draw call. */
export function tireMarks(scene: T.Scene) {
  const tread = [0, 98, 227, 247, 215, 83, 238, 242, 138, 242, 238, 83, 215, 247, 227, 98, 0]
  const profile = new T.DataTexture(new Uint8Array(tread.flatMap((v) => [0, v, 0, 255])), tread.length, 1)
  profile.magFilter = profile.minFilter = T.LinearFilter
  profile.needsUpdate = true
  const geometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  // Strength at the two ends of a strip, so a skid fades in and out.
  const ends = new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2)
  ends.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('ends', ends)
  const material = new T.MeshBasicMaterial({
    alphaMap: profile,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 ends;\nvarying float vPressed;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPressed = mix(ends.y, ends.x, uv.y);')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPressed;')
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= vPressed;')
  }
  const mesh = new T.InstancedMesh(geometry, material, capacity)
  const asphalt = new T.Color(0x100d1a),
    slush = new T.Color(0x475861),
    earth = new T.Color(0x30200f),
    gravel = new T.Color(0x59402a)
  mesh.name = 'Tyre tracks'
  mesh.setColorAt(0, asphalt)
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)

  const last = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, strength: 0, known: false }))
  const matrix = new T.Matrix4()
  const ahead = new T.Vector3(),
    right = new T.Vector3(),
    up = new T.Vector3()
  const spot = { x: 0, z: 0 }
  const heightAt = (x: number, z: number) => {
    spot.x = x
    spot.z = z
    return groundY(spot)
  }
  const forget = () => {
    for (const p of last) p.known = false
  }
  let run: Simulation | undefined
  let index = 0

  return (g: Simulation) => {
    if (run !== g) {
      run = g
      forget()
      index = mesh.count = 0
    }
    const chassis = g.motor.chassis
    if (!g.state.driving || g.car.immersion > 0 || !chassis) return forget()
    const car = g.state.car
    const tires = fitment[g.state.style]
    const wide = tires.tread > 0.9 ? 0.34 : 0.19
    const c = Math.cos(car.yaw),
      s = Math.sin(car.yaw)
    const before = index
    for (const k of order) {
      const wheel = chassis.wheels[k],
        q = last[k]
      const side = k % 2 ? tires.tread : -tires.tread,
        along = k < 2 ? tires.front : tires.rear
      const x = car.x + side * c + along * s,
        z = car.z - side * s + along * c
      const soil = wheelGround(x, z)
      const dirt = soil > 0.08
      const slide = Math.hypot(wheel.slideX, wheel.slideZ)
      const scrub = smooth((wheel.slip - 1.05) / 0.9) * Math.min(1, slide / 2.6)
      const strength = !wheel.grounded
        ? 0
        : dirt
          ? // The rear wheels roll in the ruts of the front ones.
            Math.max(k > 1 ? 0.72 : 0, scrub)
          : scrub * (1 - 0.72 * Math.min(1, wheel.wet * 1.4))
      if (soil < 0 || (strength < 0.05 && (!q.known || q.strength < 0.05))) {
        q.known = false
        continue
      }
      const dx = x - q.x,
        dz = z - q.z
      const length = Math.hypot(dx, dz)
      if (q.known && length < (scrub > 0.05 ? 0.13 : 0.34)) continue
      const y = heightAt(x, z)
      if (q.known && length < 12) {
        const mx = (x + q.x) / 2,
          mz = (z + q.z) / 2
        ahead.set(dx, y - q.y, dz)
        // Seen from above a sideways tyre is as wide as its footprint is long.
        const across = Math.abs(dx * c - dz * s) / length
        const width = (wide * (1 - across) + 0.27 * across) * (dirt ? 1.28 : 1)
        right.set(dz / length, 0, -dx / length)
        right.y =
          (heightAt(mx + right.x * 0.4, mz + right.z * 0.4) - heightAt(mx - right.x * 0.4, mz - right.z * 0.4)) /
          0.8
        up.crossVectors(ahead, right).normalize()
        right.normalize().multiplyScalar(width)
        ahead.multiplyScalar(1 + 0.025 / length)
        matrix.makeBasis(right, up, ahead)
        matrix.setPosition(mx, (y + q.y) / 2 + 0.016, mz)
        mesh.setMatrixAt(index, matrix)
        mesh.setColorAt(index, dirt ? (snowCover(x, z) > 0.55 ? slush : soil > 0.65 ? earth : gravel) : asphalt)
        ends.setXY(index, q.strength, strength)
        mesh.count = Math.max(mesh.count, index + 1)
        index = (index + 1) % capacity
      }
      q.x = x
      q.y = y
      q.z = z
      q.strength = strength
      q.known = true
    }
    if (index !== before)
      mesh.instanceColor!.needsUpdate = mesh.instanceMatrix.needsUpdate = ends.needsUpdate = true
  }
}

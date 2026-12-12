import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { lamps } from '../obstacles.ts'
import { lean, type FallenPole, type PoleField } from '../poles.ts'
import type { Simulation } from '../simulation.ts'

// One shared steel assembly, both upright and torn out. The painted sleeve,
// tapered tube, brace and unpowered lens stay attached through the fall.
function mast() {
  const parts: T.BufferGeometry[] = []
  function add(shape: T.BufferGeometry, x: number, y: number, tint: number) {
    const c = new T.Color(tint)
    const colors = new T.Float32BufferAttribute(new Float32Array(shape.attributes.position.count * 3), 3)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b)
    shape.setAttribute('color', colors)
    parts.push(shape.translate(x, y, 0))
  }
  add(new T.CylinderGeometry(0.102, 0.133, 0.91, 8), 0, 0.46, 0x443c44)
  add(new T.CylinderGeometry(0.126, 0.133, 0.079, 8), 0, 0.75, 0xc1894e)
  add(new T.CylinderGeometry(0.075, 0.118, 0.1, 8), 0, 0.91, 0x726a65)
  add(new T.CylinderGeometry(0.047, 0.068, 5.63, 8), 0, 3.757, 0x615e65)
  add(new T.BoxGeometry(0.185, 0.2, 0.17), 0, 6.45, 0x484248)
  add(new T.BoxGeometry(2.4, 0.09, 0.11), 1.17, 6.5, 0x544d52)
  add(new T.BoxGeometry(0.95, 0.045, 0.06).rotateZ(0.69), 0.38, 6.186, 0x453e45)
  add(new T.BoxGeometry(1.22, 0.159, 0.44), 2.22, 6.436, 0x322d36)
  add(new T.BoxGeometry(0.93, 0.086, 0.36), 2.22, 6.543, 0x5c5758)
  add(new T.BoxGeometry(1.11, 0.042, 0.407), 2.22, 6.36, 0x837467)
  add(new T.BoxGeometry(1.08, 0.054, 0.369), 2.22, 6.32, 0x585453)
  return mergeGeometries(parts)
}

export function streetLights(scene: T.Scene) {
  const matrix = new T.Matrix4(),
    dummy = new T.Object3D()
  const body = new T.InstancedMesh(mast(), new T.MeshLambertMaterial({ vertexColors: true }), lamps.length)
  const glass = new T.InstancedMesh(
    new T.BoxGeometry(1.1, 0.07, 0.39),
    new T.MeshBasicMaterial({ color: 0xffedb5 }),
    lamps.length
  )
  body.name = 'Streetlight'
  glass.name = 'Lamp glass'
  lamps.forEach(([x, z, dx, dz], i) => {
    dummy.rotation.y = Math.atan2(-dz, dx)
    dummy.position.set(x, 0, z)
    dummy.updateMatrix()
    body.setMatrixAt(i, dummy.matrix)
    dummy.position.set(x + dx * 2.22, 6.32, z + dz * 2.22)
    dummy.updateMatrix()
    glass.setMatrixAt(i, dummy.matrix)
  })
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(5, 5),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 v; varying float intensity;
    void main(){v=uv-.5; vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    intensity=1.-smoothstep(20.,134.,-p.z);
    p.xy+=position.xy; p.z+=.28; gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 v; varying float intensity;
    void main(){float r=length(v);gl_FragColor=vec4(1.,.51,.19,intensity*(.67*exp(-r*13.)+.64*exp(-r*49.)));}`,
    }),
    lamps.length
  )
  lamps.forEach(([x, z, dx, dz], i) =>
    halos.setMatrixAt(i, matrix.makeTranslation(x + dx * 2.22, 6.31, z + dz * 2.22))
  )
  halos.name = 'Lamp halos'
  scene.add(body, glass, halos)
  const batches = [body, glass, halos].map((m) => ({ m, source: new Float32Array(m.instanceMatrix.array) }))

  // One byte per lamp gates the procedural wet-pavement glow.
  const active = new Uint8Array(lamps.length)
  const lampMask = new T.DataTexture(active, 96, 9, T.RedFormat)
  let previous: PoleField | undefined
  let revision = -1
  let wrecks: ReturnType<typeof debris> | undefined
  let lx = Infinity,
    lz = Infinity

  function updateLamps(cam: T.PerspectiveCamera, { poles, time }: Simulation) {
    const { x, z } = cam.position
    const changed = poles !== previous || revision !== poles.revision
    const compact = changed || (x - lx) ** 2 + (z - lz) ** 2 >= 121
    if (changed) {
      previous = poles
      revision = poles.revision
      active.fill(255)
      for (const index of poles.fallen.keys()) active[index] = 0
      lampMask.needsUpdate = true
      if (poles.fallen.size && !wrecks) wrecks = debris(scene, body)
    }
    wrecks?.(poles, time, x, z, compact)
    if (!compact) return
    lx = x
    lz = z
    let count = 0
    for (let i = 0; i < lamps.length; i++) {
      const lamp = lamps[i]
      if (!active[i] || (lamp[0] - x) ** 2 + (lamp[1] - z) ** 2 > 247 ** 2) continue
      for (const { m, source } of batches) {
        m.instanceMatrix.array.set(source.subarray(16 * i, 16 * i + 16), count * 16)
      }
      count++
    }
    for (const { m } of batches) {
      m.count = count
      upload(m)
    }
  }
  return { updateLamps, lampMask }
}

function upload(m: T.InstancedMesh) {
  m.frustumCulled = false
  m.visible = m.count > 0
  if (!m.visible) return
  m.instanceMatrix.clearUpdateRanges()
  m.instanceMatrix.addUpdateRange(0, m.count * 16)
  m.instanceMatrix.needsUpdate = true
  if (m.instanceColor) {
    m.instanceColor.clearUpdateRanges()
    m.instanceColor.addUpdateRange(0, m.count * 3)
    m.instanceColor.needsUpdate = true
  }
}

// A detached head swivels on its clamp as the mast tips, laying the arm
// across the road instead of driving it through the road surface.
function debris(scene: T.Scene, body: T.InstancedMesh) {
  const geo = new T.BoxGeometry()
  const hardware = new T.InstancedMesh(geo, new T.MeshLambertMaterial(), lamps.length * 7)
  const fallen = new T.InstancedMesh(body.geometry, body.material, lamps.length)
  hardware.name = 'Torn anchors'
  fallen.name = 'Fallen masts'
  fallen.castShadow = fallen.receiveShadow = true
  const sparks = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    384
  )
  sparks.name = 'Lamp sparks'
  scene.add(fallen, hardware, sparks)
  const dummy = new T.Object3D()
  const color = new T.Color()
  const tilt = new T.Quaternion()
  const origin = new T.Vector3(),
    axis = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const direction = new T.Vector3()
  function part(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    dummy.position.set(x, y, z).applyQuaternion(dummy.quaternion).add(origin)
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    hardware.setColorAt(hardware.count, color.setHex(tint))
    hardware.setMatrixAt(hardware.count++, dummy.matrix)
  }

  // A deterministic ballistic spray means a paused or replayed frame is stable.
  function burst(age: number, seed: number, count: number, power: number) {
    if (age < 0 || age > 0.88) return
    for (let i = 0; i < count && sparks.count < sparks.instanceMatrix.count; i++) {
      const t = age - ((i * 31) % 13) * 0.009
      if (t < 0 || t > 0.75) continue
      const angle = i * 2.39996 + seed
      const speed = (1.87 + ((i * 11) % 23) * 0.237) * power
      const dx = Math.cos(angle) * speed,
        dz = Math.sin(angle) * speed
      const dy = (1.3 + ((i * 17) % 19) * 0.323) * power
      const y = origin.y + t * (dy - 11 * t)
      if (y < 0.016) continue
      dummy.position.set(origin.x + dx * t, y, origin.z + dz * t)
      direction.set(dx, dy - 22 * t, dz)
      dummy.scale.set(0.017, 0.018 * direction.length(), 0.017)
      dummy.quaternion.setFromUnitVectors(up, direction.normalize())
      dummy.updateMatrix()
      color.setHex(i % 5 === 0 ? 0xa4fcff : i % 3 === 0 ? 0xffd758 : 0xff7c28)
      color.multiplyScalar((1 - t / 0.75) ** 2 * 4.8)
      sparks.setColorAt(sparks.count, color)
      sparks.setMatrixAt(sparks.count++, dummy.matrix)
    }
  }

  function pose(id: number, { base, dx, dz, duration, travel, lateral }: FallenPole, age: number) {
    const [, , ax, az] = lamps[id]
    // The wider lamp housing comes to rest just before the tube goes flat.
    const angle = lean(age, duration) * 0.991
    const turn = Math.sin(angle) ** 2
    const side = dz * ax - dx * az >= 0 ? 1 : -1
    const yaw = Math.atan2(dx * turn * side - az * (1 - turn), dz * turn * side + ax * (1 - turn))
    origin.set(base.x, 0.136, base.z)
    dummy.quaternion.identity()
    part(0, -0.066, 0, 0.315, 0.142, 0.315, 0x443b39)
    part(0, 0.019, 0, 0.217, 0.092, 0.218, 0x776451)
    burst(age, id, 35, 1.22)
    origin.set(base.x + ax * 2.22, 6.31, base.z + az * 2.22)
    burst(age, id + 1, 19, 0.68)

    // The vehicle has already crossed the contact during this physics tick.
    const u = Math.min(1, (age + 1 / 60) / duration),
      v = Math.min(1, age / (0.42 * duration))
    const along = travel * (1 - (1 - u) ** 2.2),
      across = lateral * v * (2 - v)
    origin.set(base.x + dx * along + dz * across, 0.136, base.z + dz * along - dx * across)
    tilt.setFromAxisAngle(axis.set(dz, 0, -dx), angle)
    dummy.quaternion.setFromAxisAngle(up, yaw).premultiply(tilt)
    dummy.scale.setScalar(1)
    dummy.position.set(0, -0.136, 0).applyQuaternion(dummy.quaternion).add(origin)
    dummy.updateMatrix()
    fallen.setMatrixAt(fallen.count++, dummy.matrix)
    if (age < duration) return

    // The impact scatters dull glass fragments around the dead lamp.
    origin.set(2.22, 6.32, 0).applyMatrix4(dummy.matrix)
    const { x, z } = origin
    origin.y = 0.052
    burst(age - duration, id, 24, 0.75)
    const t = Math.min(1, (age - duration) / 0.54)
    for (let i = 0; i < 5; i++) {
      const spin = id + i * 2.39996
      const r = (0.57 + i * 0.17) * t
      const h = t * (1 - t) * (0.56 + i * 0.13)
      dummy.rotation.set(t < 1 ? t * 6.28 : 0, spin, t < 1 ? t * 12.56 : 0)
      origin.set(x + Math.sin(spin) * r, h + 0.02, z + Math.cos(spin) * r)
      part(0, 0, 0, 0.053 + i * 0.011, 0.022, 0.104, i % 2 ? 0xa6a7a5 : 0x695447)
    }
  }

  let animating = false,
    last = -1
  return (poles: PoleField, time: number, x: number, z: number, compact: boolean) => {
    if (!compact && (!animating || time === last)) return
    fallen.count = hardware.count = sparks.count = 0
    animating = false
    last = time
    for (const [id, p] of poles.fallen) {
      if ((p.base.x - x) ** 2 + (p.base.z - z) ** 2 > 183 ** 2) continue
      const age = Math.max(0, time - p.at)
      pose(id, p, age)
      if (age < p.duration + 0.9) animating = true
    }
    upload(fallen)
    upload(hardware)
    upload(sparks)
  }
}

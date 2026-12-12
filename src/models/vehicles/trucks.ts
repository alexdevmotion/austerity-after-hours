import * as T from 'three'
import { contact, glow } from '../forms.ts'
import { Coach, clamp } from './fabrication.ts'
import { clean, DamageRig, displace, type VehicleDamage } from './damage.ts'
import { makeEnamel, roadLight } from './enamel.ts'
import { steeringWheel } from './runningGear.ts'
import { truckCabin } from './truck-cockpit.ts'
import { buildCab } from './truck-cab.ts'
import { cargo } from './truck-cargo.ts'
import { chassis, layout, Section, tyre, type Style, type Layout } from './truck-frame.ts'
import { truckStencil } from './truck-decals.ts'

function fabricate(spec: Layout, detailed: boolean) {
  const f = new Section(detailed)
  chassis(f, spec)
  const doors = buildCab(f, spec)
  cargo(f, spec)
  const wheels = []
  if (detailed)
    for (const s of [-1, 1]) {
      const make = (z: number) => {
        const part = new Coach()
        tyre(part, spec, s, z)
        return part.finalize()
      }
      const dual = make(spec.hub.rear)
      for (const z of spec.axles) wheels.push({ s, z, geometry: z < 0 ? make(z) : dual })
    }
  return { body: f.bake(), doors, wheels }
}
const cache = new Map<number, ReturnType<typeof fabricate>>()
const glazing = makeEnamel(0.339, true)
let steering: T.BufferGeometry | undefined

function lamps(parent: T.Group, l: Layout, s: number, atRear: boolean) {
  const x = s * (atRear ? 0.758 : l.lampX),
    y = atRear ? 0.77 : l.lampY,
    z = atRear ? l.rear + 0.057 : l.nose - 0.134
  const halo = glow(parent, atRear ? 0xf6260e : 0xffdd9b, x, y, z, atRear ? 1.09 : 1.55, atRear ? 0.495 : 0.681)
  const eye = new T.Vector3(),
    behind = new T.Vector3()
  let opacity = 0
  halo.onBeforeRender = (_renderer, _scene, camera) => {
    eye.setFromMatrixPosition(halo.matrixWorld).sub(camera.position).normalize()
    behind.setFromMatrixColumn(parent.matrixWorld, 2)
    halo.material.opacity = opacity * clamp((atRear ? -1 : 1) * eye.dot(behind) * 1.55)
  }
  return (value: number, d: VehicleDamage) => {
    opacity = value
    displace(halo.position, x, y, z, d, 'van', l.size)
  }
}

/** Traffic uses three batches plus a contact shadow. On takeover the glass,
 * opening doors and dual wheels articulate without changing the cab profile. */
export function makeTruck(style: Style, detailed: boolean) {
  const spec = layout(style),
    { size, hub } = spec
  const root = new T.Group(),
    body = new T.Group()
  const key = style * 2 + Number(detailed)
  if (!cache.has(key)) cache.set(key, fabricate(spec, detailed))
  const source = cache.get(key)!
  const finish = makeEnamel(0, true, hub)
  const rig = new DamageRig('van', size)
  root.name = size.name
  root.add(body)
  const panes: T.Mesh[] = []
  function attach(parent: T.Group, label: string, parts: typeof source.body) {
    function mount(id: string, geo: T.BufferGeometry, material: T.Material) {
      const m = new T.Mesh(geo, material)
      m.name = label + ' / ' + id
      m.castShadow = id === 'steel'
      m.receiveShadow = id !== 'glazing'
      if (id === 'glazing') panes.push(m)
      rig.register(m)
      parent.add(m)
    }
    mount('steel', parts.steel, finish.mat)
    mount('glazing', parts.glass, glazing.mat)
    mount('transfers', parts.marks, truckStencil())
  }
  attach(body, root.name, source.body)
  const doors = source.doors.map(({ s, parts }) => {
    const hinge = new T.Group(),
      panel = new T.Group()
    hinge.position.set(s * spec.out, spec.floor, spec.hinge)
    panel.position.copy(hinge.position).negate()
    attach(panel, s < 0 ? 'driver door' : 'passenger door', parts)
    hinge.add(panel)
    body.add(hinge)
    return { s, hinge }
  })
  const wheels = source.wheels.map(({ s, z, geometry }) => {
    const m = new T.Mesh(geometry, finish.mat)
    m.name =
      (s < 0 ? 'Left ' : 'Right ') + (z < 0 ? 'front' : hub.rear2 && z === hub.rear ? 'middle' : 'rear') + ' wheel'
    m.position.set(s * hub.x, hub.y, z)
    m.rotation.order = 'YZX'
    m.castShadow = m.receiveShadow = true
    root.add(m)
    return m
  })
  const helm = detailed ? new T.Mesh((steering ??= steeringWheel()), finish.mat) : null
  const stop: ReturnType<typeof lamps>[] = [],
    beams: ReturnType<typeof lamps>[] = []
  let patch: T.Vector2 | undefined
  if (helm) {
    helm.name = 'Steering wheel'
    helm.position.set(-size.seatX, size.seatY + 0.863, size.seatZ - 0.39)
    helm.rotation.x = -0.83
    helm.scale.setScalar(1.303)
    body.add(helm)
    patch = roadLight(root, hub, size.w, size.d, 0.758)
    for (const s of [-1, 1]) {
      stop.push(lamps(body, spec, s, true))
      beams.push(lamps(body, spec, s, false))
    }
  } else contact(root, size.w * 1.67, size.d * 1.54)
  let lastTime = 0,
    velocity = 0
  function animate(
    time: number,
    speed: number,
    steer: number,
    braking: boolean,
    damage: VehicleDamage = clean,
    occupied = false,
    door = 0
  ) {
    rig.update(damage)
    const dt = clamp((time - lastTime) * 10) * 0.1
    lastTime = time
    const easing = 1 - Math.exp(-dt * 7)
    finish.brake.value = braking ? 1 : 0
    finish.headlights.value = occupied || !detailed ? 1 : 0.16
    finish.axle.x -= (speed * dt) / hub.y
    finish.axle.y += (-steer * 0.46 - finish.axle.y) * easing
    if (!helm) return
    const acceleration = dt > 0 ? T.MathUtils.clamp((speed - velocity) / dt, -12, 8) : 0
    velocity = speed
    body.rotation.z += (clamp(Math.abs(speed) / 8) * steer * 0.029 - body.rotation.z) * easing
    body.rotation.x += (acceleration * 0.00115 - body.rotation.x) * easing
    body.position.x = 0.75 * Math.sin(body.rotation.z)
    helm.rotation.z += (-steer * 2.15 - helm.rotation.z) * easing
    for (const { hinge, s } of doors) hinge.rotation.y = 1.152 * s * clamp(door * s)
    for (const m of wheels) {
      const s = Math.sign(m.position.x),
        front = m.position.z < 0
      const load = Math.max(s < 0 ? damage.left : damage.right, front ? damage.front : damage.rear)
      const bent = s * clamp((load - 0.43) * 1.35)
      m.rotation.x = finish.axle.x
      m.rotation.y = (front ? finish.axle.y : 0) + bent * 0.077
      m.rotation.z = bent * (-0.119 + 0.026 * Math.sin(m.rotation.x))
    }
    for (let i = 0; i < stop.length; i++) {
      const offset = (i * 2 - 1) * 0.08
      const light = 1 - clamp((damage.rear + offset - 0.19) * 4.52)
      patch!.setComponent(i, (braking ? 0.52 : occupied ? 0.13 : 0) * light)
      stop[i]((braking ? 0.92 : occupied ? 0.22 : 0.043) * light, damage)
      beams[i]((occupied ? 0.589 : 0.04) * (1 - clamp((damage.front + offset - 0.19) * 4.52)), damage)
    }
  }
  let inside: ReturnType<typeof truckCabin> | undefined
  function cockpit(active: boolean, speed: number, steer: number, time: number, load: number) {
    if (!helm || (!active && !inside)) return
    inside ??= truckCabin(style, spec, body, helm, panes, finish.cabin)
    inside(active, speed, steer, time, load)
  }
  return { root, body, helm, animate, cockpit }
}

import * as T from 'three'
import { glow } from '../forms.ts'
import { Coach, clamp } from './fabrication.ts'
import { bendWheel, clean, displace, lampLeft, type VehicleDamage } from './damage.ts'
import { makeEnamel, roadLight } from './enamel.ts'
import { Ride } from './ride.ts'
import { steeringWheel } from './runningGear.ts'
import { truckCabin } from './truck-cockpit.ts'
import { buildCab } from './truck-cab.ts'
import { cargo } from './truck-cargo.ts'
import { chassis, layout, Section, tyre, type Style, type Layout } from './truck-frame.ts'
import { truckStencil } from './truck-decals.ts'
import { haze } from './bodies/haze.ts'
import { cabShift } from './bodies/seat.ts'
import { Outfit } from './bodies/outfit.ts'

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
    eye.setFromMatrixPosition(halo.matrixWorld).sub(camera.position)
    const veil = haze(eye.length())
    eye.normalize()
    behind.setFromMatrixColumn(parent.matrixWorld, 2)
    halo.material.opacity = opacity * veil * clamp((atRear ? -1 : 1) * eye.dot(behind) * 1.55)
  }
  const home = new T.Vector3(x, y, z)
  const shine = (value: number, d: VehicleDamage) => {
    opacity = value
    displace(halo.position, home.x, home.y, home.z, d, 'van', l.size)
  }
  return Object.assign(shine, { home })
}

/** Traffic uses three batches plus a contact shadow. On takeover the glass,
 * opening doors and dual wheels articulate without changing the cab profile. */
export function makeTruck(style: Style, detailed: boolean, model: number = style) {
  const spec = layout(style),
    { size } = spec,
    hub = { ...spec.hub }
  const root = new T.Group(),
    body = new T.Group()
  const key = style * 2 + Number(detailed)
  if (!cache.has(key)) cache.set(key, fabricate(spec, detailed))
  const source = cache.get(key)!
  const finish = makeEnamel(0, true, hub)
  finish.lamps.set(spec.lampX, spec.lampY, 0.758, 0.77)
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
      parent.add(m)
      return m
    }
    return {
      parent,
      steel: mount('steel', parts.steel, finish.mat),
      glazing: mount('glazing', parts.glass, glazing.mat),
      transfers: mount('transfers', parts.marks, truckStencil()),
    }
  }
  const hull = attach(body, root.name, source.body)
  const doors = source.doors.map(({ s, parts }) => {
    const hinge = new T.Group(),
      panel = new T.Group()
    hinge.position.set(s * spec.out, spec.floor, spec.hinge)
    panel.position.copy(hinge.position).negate()
    const leaf = attach(panel, s < 0 ? 'driver door' : 'passenger door', parts)
    hinge.add(panel)
    body.add(hinge)
    return { s, hinge, panel, leaf }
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
    helm.position.set(-size.seatX, size.seatY + 0.863, size.seatZ - 0.39).add(new T.Vector3(...cabShift(model)))
    helm.rotation.x = -0.83
    helm.scale.setScalar(1.303)
    body.add(helm)
    patch = roadLight(root, hub, size.w, size.d, 0.758)
    for (const s of [-1, 1]) {
      stop.push(lamps(body, spec, s, true))
      beams.push(lamps(body, spec, s, false))
    }
  } else roadLight(root, hub, size.w, size.d)
  const ride = new Ride(body, finish, hub, 'freight', !detailed, model)
  const outfit = new Outfit(
    {
      root,
      body,
      kind: 'van',
      size,
      finish,
      hub,
      hull,
      doors,
      wheels,
      lights: beams,
      brakes: stop,
      glass: glazing.mat,
    },
    model,
    detailed ? 'near' : 'street'
  )
  function animate(
    time: number,
    speed: number,
    steer: number,
    braking: boolean,
    damage: VehicleDamage = clean,
    occupied = false,
    door = 0
  ) {
    outfit.update(damage)
    ride.update(time, speed, steer, braking, occupied)
    finish.brake.value = braking ? 1 : 0
    finish.headlights.value = occupied || !detailed ? 1 : 0.16
    if (!helm) return
    helm.rotation.z = -ride.steer * 2.15
    for (const { hinge, s } of doors) hinge.rotation.y = 1.152 * s * clamp(door * s)
    for (const m of wheels) {
      ride.wheel(m)
      bendWheel(m, damage, outfit.kind, outfit.size)
    }
    for (let i = 0; i < stop.length; i++) {
      const s = i * 2 - 1
      const light = lampLeft(damage, s, true, outfit.kind, outfit.size)
      patch!.setComponent(i, (braking ? 0.52 : occupied ? 0.13 : 0) * light)
      stop[i]((braking ? 0.92 : occupied ? 0.22 : 0.043) * light, damage)
      beams[i]((occupied ? 0.589 : 0.04) * lampLeft(damage, s, false, outfit.kind, outfit.size), damage)
    }
  }
  let inside: ReturnType<typeof truckCabin> | undefined
  function cockpit(
    active: boolean,
    speed: number,
    steer: number,
    time: number,
    load: number,
    _portrait?: string,
    summer = false
  ) {
    if (!helm || (!active && !inside)) return
    inside ??= truckCabin(style, spec, body, helm, panes, finish.cabin, model)
    inside(active, speed, steer, time, load, summer)
  }
  return { root, body, helm, animate, cockpit, dressing: () => outfit.dressing }
}

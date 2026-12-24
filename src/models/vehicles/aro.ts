import * as T from 'three'
import { glow } from '../forms.ts'
import { Coach, clamp } from './fabrication.ts'
import { bendWheel, clean, displace, lampLeft, type VehicleDamage } from './damage.ts'
import { makeEnamel, roadLight } from './enamel.ts'
import { Ride } from './ride.ts'
import { steeringWheel } from './runningGear.ts'
import { axle, forestryPaint, hinge, mounts, size, wide } from './aro-kit.ts'
import { assemble } from './aro-body.ts'
import { tyre } from './aro-running.ts'
import { driverSeat } from './aro-cab.ts'
import { haze } from './bodies/haze.ts'
import { cabShift } from './bodies/seat.ts'
import { Outfit, type Leaf } from './bodies/outfit.ts'

const factory = new Map<boolean, ReturnType<typeof assemble>>()
const glass = makeEnamel(0.43, true)
let kit: ReturnType<typeof mechanicals> | undefined
function mechanicals() {
  return {
    steering: steeringWheel(),
    treads: [-1, 1].map((s) => {
      const f = new Coach()
      tyre(f, s, 0, true)
      return { s, geometry: f.finalize() }
    }),
  }
}
function lamp(body: T.Group, s: number, back: boolean) {
  const [x, y, z] = mounts(s, back)
  const bulb = glow(body, back ? 0xfc290f : 0xffe6a1, x, y, z, back ? 0.93 : 1.215, back ? 0.396 : 0.575)
  const pos = new T.Vector3(),
    axis = new T.Vector3()
  let strength = 0
  bulb.onBeforeRender = (_renderer, _scene, camera) => {
    pos.setFromMatrixPosition(bulb.matrixWorld).sub(camera.position)
    const veil = haze(pos.length())
    pos.normalize()
    axis.setFromMatrixColumn(body.matrixWorld, 2)
    bulb.material.opacity = strength * veil * clamp((back ? -1 : 1) * pos.dot(axis) * 1.61)
  }
  const home = new T.Vector3(x, y, z)
  const shine = (value: number, d: VehicleDamage) => {
    strength = value
    displace(bulb.position, home.x, home.y, home.z, d, 'van', size)
  }
  return Object.assign(shine, { home })
}

/** ARO 244. The tall greenhouse and quarter lights need the
 * high-cab deformation field. Physics and controls still use passenger-car mass. */
export function makeAro(detailed: boolean, style = 15) {
  if (!factory.has(detailed)) factory.set(detailed, assemble(detailed))
  const source = factory.get(detailed)!
  const root = new T.Group(),
    body = new T.Group()
  root.name = detailed ? 'dacia' : 'traffic'
  root.add(body)
  const hub = { ...axle }
  const finish = makeEnamel(0, true, hub),
    panes: T.Mesh[] = []
  finish.lamps.set(mounts(1, false)[0], mounts(1, false)[1], mounts(1, true)[0], mounts(1, true)[1])
  function attach(group: T.Group, label: string, shell: typeof source.shell) {
    const leaf: Partial<Leaf> & Pick<Leaf, 'parent'> = { parent: group }
    for (const key of ['steel', 'glazing', 'transfers'] as const) {
      const skin = key === 'steel' ? finish.mat : key === 'glazing' ? glass.mat : forestryPaint()
      const mesh = new T.Mesh(shell[key], skin)
      mesh.name = label + ' / ' + key
      mesh.castShadow = key === 'steel'
      mesh.receiveShadow = key !== 'glazing'
      if (key === 'glazing') panes.push(mesh)
      leaf[key] = mesh
      group.add(mesh)
    }
    return leaf as Leaf
  }
  const hull = attach(body, root.name, source.shell)
  const doors = source.doors.map(({ s, shell }) => {
    const pivot = new T.Group(),
      panel = new T.Group()
    pivot.position.set(s * wide, 0.461, hinge)
    panel.position.copy(pivot.position).negate()
    const leaf = attach(panel, s < 0 ? 'driver door' : 'passenger door', shell)
    pivot.add(panel)
    body.add(pivot)
    return { s, hinge: pivot, panel, leaf }
  })
  const wheels: T.Mesh[] = [],
    lamps: ReturnType<typeof lamp>[] = []
  const gear = detailed ? (kit ??= mechanicals()) : null
  const helm = gear ? new T.Mesh(gear.steering, finish.mat) : null
  const patch = detailed ? roadLight(root, axle, size.w, size.d, 0.743) : null
  if (helm && gear) {
    helm.name = 'Steering wheel'
    helm.position.set(-size.seatX, size.seatY + 0.899, size.seatZ - 0.365).add(new T.Vector3(...cabShift(style)))
    helm.rotation.x = -0.442
    body.add(helm)
    for (const { s, geometry } of gear.treads) {
      for (const z of [axle.front, axle.rear]) {
        const w = new T.Mesh(geometry, finish.mat)
        w.position.set(s * axle.x, axle.y, z)
        w.rotation.order = 'YZX'
        w.name = (s < 0 ? 'Left' : 'Right') + (z < 0 ? ' front wheel' : ' rear wheel')
        w.castShadow = w.receiveShadow = true
        wheels.push(w)
        root.add(w)
      }
      lamps.push(lamp(body, s, false), lamp(body, s, true))
    }
  } else roadLight(root, hub, size.w, size.d)
  const ride = new Ride(body, finish, hub, 'utility', !detailed, style)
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
      lights: lamps.filter((_, i) => i % 2 === 0),
      brakes: lamps.filter((_, i) => i % 2 === 1),
      glass: glass.mat,
    },
    style,
    detailed ? 'near' : 'street'
  )
  let damage = clean
  function animate(
    time: number,
    speed: number,
    steer: number,
    braking: boolean,
    hit: VehicleDamage = clean,
    occupied = false,
    door = 0
  ) {
    outfit.update(hit)
    damage = hit
    ride.update(time, speed, steer, braking, occupied)
    finish.brake.value = braking ? 1 : 0
    finish.headlights.value = occupied || !detailed ? 1 : 0.13
    if (!helm || !patch) return
    helm.rotation.z = -ride.steer * 1.86
    for (const { s, hinge } of doors) hinge.rotation.y = s * 1.152 * clamp(s * door)
    for (const w of wheels) {
      ride.wheel(w)
      bendWheel(w, hit, outfit.kind, outfit.size)
    }
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1
      const rear = lampLeft(hit, s, true, outfit.kind, outfit.size)
      patch.setComponent(i, (braking ? 0.52 : occupied ? 0.13 : 0) * rear)
      lamps[i * 2]((occupied ? 0.59 : 0.05) * lampLeft(hit, s, false, outfit.kind, outfit.size), hit)
      lamps[i * 2 + 1]((braking ? 0.99 : occupied ? 0.29 : 0.043) * rear, hit)
    }
  }
  let cabin: ReturnType<typeof driverSeat> | undefined
  function cockpit(
    active: boolean,
    speed: number,
    steer: number,
    time: number,
    load: number,
    _portrait?: string,
    summer = false
  ) {
    if (!helm || (!active && !cabin)) return
    cabin ??= driverSeat(body, helm, panes, finish.cabin, style)
    cabin(active, speed, steer, time, load, damage, summer)
  }
  return { root, body, helm, animate, cockpit, dressing: () => outfit.dressing }
}

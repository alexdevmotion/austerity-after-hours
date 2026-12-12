import * as T from 'three'
import { contact, glow } from '../forms.ts'
import { Coach, clamp } from './fabrication.ts'
import { clean, DamageRig, displace, type VehicleDamage } from './damage.ts'
import { makeEnamel, roadLight } from './enamel.ts'
import { steeringWheel } from './runningGear.ts'
import { axle, forestryPaint, hinge, mounts, size, wide } from './aro-kit.ts'
import { assemble } from './aro-body.ts'
import { tyre } from './aro-running.ts'
import { driverSeat } from './aro-cab.ts'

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
    pos.setFromMatrixPosition(bulb.matrixWorld).sub(camera.position).normalize()
    axis.setFromMatrixColumn(body.matrixWorld, 2)
    bulb.material.opacity = strength * clamp((back ? -1 : 1) * pos.dot(axis) * 1.61)
  }
  return (value: number, d: VehicleDamage) => {
    strength = value
    displace(bulb.position, x, y, z, d, 'van', size)
  }
}

/** ARO 244. The tall greenhouse and quarter lights need the
 * high-cab deformation field. Physics and controls still use passenger-car mass. */
export function makeAro(detailed: boolean) {
  if (!factory.has(detailed)) factory.set(detailed, assemble(detailed))
  const source = factory.get(detailed)!
  const root = new T.Group(),
    body = new T.Group(),
    rig = new DamageRig('van', size)
  root.name = detailed ? 'dacia' : 'traffic'
  root.add(body)
  const finish = makeEnamel(0, true, axle),
    panes: T.Mesh[] = []
  function attach(group: T.Group, label: string, shell: typeof source.shell) {
    for (const key of ['steel', 'glazing', 'transfers'] as const) {
      const skin = key === 'steel' ? finish.mat : key === 'glazing' ? glass.mat : forestryPaint()
      const mesh = new T.Mesh(shell[key], skin)
      mesh.name = label + ' / ' + key
      mesh.castShadow = key === 'steel'
      mesh.receiveShadow = key !== 'glazing'
      if (key === 'glazing') panes.push(mesh)
      rig.register(mesh)
      group.add(mesh)
    }
  }
  attach(body, root.name, source.shell)
  const doors = source.doors.map(({ s, shell }) => {
    const pivot = new T.Group(),
      panel = new T.Group()
    pivot.position.set(s * wide, 0.461, hinge)
    panel.position.copy(pivot.position).negate()
    attach(panel, s < 0 ? 'driver door' : 'passenger door', shell)
    pivot.add(panel)
    body.add(pivot)
    return { s, pivot }
  })
  const wheels: T.Mesh[] = [],
    lamps: ReturnType<typeof lamp>[] = []
  const gear = detailed ? (kit ??= mechanicals()) : null
  const helm = gear ? new T.Mesh(gear.steering, finish.mat) : null
  const patch = detailed ? roadLight(root, axle, size.w, size.d, 0.743) : null
  if (helm && gear) {
    helm.name = 'Steering wheel'
    helm.position.set(-size.seatX, size.seatY + 0.899, size.seatZ - 0.365)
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
  } else contact(root, size.w * 1.72, size.d * 1.52)
  let last = 0,
    velocity = 0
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
    rig.update(hit)
    damage = hit
    const dt = clamp((time - last) * 10) * 0.1
    last = time
    const decay = 1 - Math.exp(-dt * 8)
    const accel = dt ? T.MathUtils.clamp((speed - velocity) / dt, -15, 11) : 0
    velocity = speed
    const lean = clamp(Math.abs(speed) / 10) * steer * (detailed ? 0.065 : 0.022)
    body.rotation.z += (lean - body.rotation.z) * decay
    body.rotation.x += ((braking ? -Math.sign(speed) * 0.028 : accel * 0.00135) - body.rotation.x) * decay
    body.position.x = 0.67 * Math.sin(body.rotation.z)
    body.position.y =
      clamp(Math.abs(speed) / 15) * Math.sin(time * 16.5) * 0.0046 + Math.abs(body.rotation.z) * 0.22
    finish.axle.x -= (speed * dt) / axle.y
    finish.axle.y += (-steer * 0.475 - finish.axle.y) * decay
    finish.brake.value = braking ? 1 : 0
    finish.headlights.value = occupied || !detailed ? 1 : 0.13
    if (!helm || !patch) return
    helm.rotation.z += (-steer * 1.86 - helm.rotation.z) * decay
    for (const { s, pivot } of doors) pivot.rotation.y = s * 1.152 * clamp(s * door)
    for (const w of wheels) {
      const s = Math.sign(w.position.x),
        front = w.position.z < 0
      const load = Math.max(s < 0 ? hit.left : hit.right, front ? hit.front : hit.rear)
      const bent = s * clamp((load - 0.37) * 1.5)
      w.rotation.x = finish.axle.x
      w.rotation.y = (front ? finish.axle.y : 0) + bent * 0.095
      w.rotation.z = bent * (-0.147 + 0.025 * Math.sin(w.rotation.x))
    }
    for (let i = 0; i < 2; i++) {
      const shift = (i * 2 - 1) * 0.071
      const rear = 1 - clamp((hit.rear + shift - 0.18) * 5.5)
      patch.setComponent(i, (braking ? 0.52 : occupied ? 0.13 : 0) * rear)
      lamps[i * 2]((occupied ? 0.59 : 0.05) * (1 - clamp((hit.front + shift - 0.18) * 5.5)), hit)
      lamps[i * 2 + 1]((braking ? 0.99 : occupied ? 0.29 : 0.043) * rear, hit)
    }
  }
  let cabin: ReturnType<typeof driverSeat> | undefined
  function cockpit(active: boolean, speed: number, steer: number, time: number, load: number) {
    if (!helm || (!active && !cabin)) return
    cabin ??= driverSeat(body, helm, panes, finish.cabin)
    cabin(active, speed, steer, time, load, damage)
  }
  return { root, body, helm, animate, cockpit }
}

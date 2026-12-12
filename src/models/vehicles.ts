import * as T from 'three'
import { contact, glow } from './forms.ts'
import { Coach, clamp } from './vehicles/fabrication.ts'
import { DamageRig, clean, displace, type Kind, type VehicleDamage } from './vehicles/damage.ts'
import { makeEnamel, roadLight } from './vehicles/enamel.ts'
import { Markings, stencil } from './vehicles/markings.ts'
import { steeringWheel, wheel, rimFor, type Rim } from './vehicles/runningGear.ts'
import { tyreWidth, sportRims } from './vehicles/sport-rims.ts'
import { saloon } from './vehicles/saloon.ts'
import { profile, Sport, type Profile } from './vehicles/profiles.ts'
import { coachwork } from './vehicles/coachwork.ts'
import { makeCabin } from './vehicles/cockpit.ts'
import { patrolBeacon } from './vehicles/cruiser.ts'
import { makeTruck } from './vehicles/trucks.ts'
import { makeAro } from './vehicles/aro.ts'
import { fleetCount as fleetSize, registration as roadRegistration } from '../fleet.ts'
import { ministry, tramBody } from './vehicles/service.ts'

const glazing = makeEnamel(0.44)
const tint = makeEnamel(0.69)
const patrolGlass = makeEnamel(0.58, true)
function fabricate(kind: Kind, p: Profile, patrol: boolean) {
  const drivable = kind === 'dacia'
  if (kind === 'dacia' || kind === 'traffic') {
    const { f, panes, marks, doors } = p.vintage ? saloon(drivable, p, patrol) : coachwork(p, drivable)
    return {
      steel: p.press(f.finalize()),
      glass: p.press(panes.finalize()),
      lettering: p.press(marks.build()),
      doors: doors.map((door) => ({
        s: door.s,
        steel: p.press(door.shell.finalize()),
        glass: p.press(door.glass.finalize()),
        lettering: door.labels ? p.press(door.labels.build()) : null,
      })),
    }
  }
  const f = new Coach(),
    labels = new Markings(),
    panes = new Coach()
  if (kind === 'van') ministry(f, labels, panes)
  else tramBody(f, labels)
  return {
    steel: f.finalize(),
    glass: kind === 'van' ? panes.finalize() : null,
    lettering: labels.build(),
    doors: [],
  }
}
const cache = new Map<string, ReturnType<typeof fabricate>>()

/** Keep a rear lamp from appearing to shine through the bonnet (or vice versa).
 * Recompute for the reflected camera, which sees the lamp at another angle. */
function flare(parent: T.Group, s: number, rear: boolean, p: Profile) {
  const [x, y, z] = p.lamp(s, rear)
  const halo = rear
    ? glow(parent, 0xff290d, x, y, z, 0.962, 0.423, 0.31)
    : glow(parent, 0xffdb94, x, y, z, 1.253, 0.62, 0.48)
  const eye = new T.Vector3(),
    ahead = new T.Vector3()
  let strength = 0
  halo.onBeforeRender = (_renderer, _scene, camera) => {
    eye.setFromMatrixPosition(halo.matrixWorld).sub(camera.position).normalize()
    ahead.setFromMatrixColumn(parent.matrixWorld, 2)
    halo.material.opacity = strength * clamp((rear ? -1 : 1) * eye.dot(ahead) * 1.48)
  }
  return (value: number, damage: VehicleDamage) => {
    strength = value
    displace(halo.position, x, y, z, damage, 'dacia', p.vintage ? undefined : p.size)
  }
}

function runningGear(rim: Rim) {
  const tyres = [-1, 1].map((s) => {
    const f = new Coach()
    wheel(f, s, 0, 0, 0, 0.31, true, false, rim)
    return { s, geometry: f.finalize() }
  })
  return { helm: (sharedHelm ??= steeringWheel()), tyres }
}
let sharedHelm: T.BufferGeometry | undefined
const gearCache = new Map<Rim, ReturnType<typeof runningGear>>()
const profiles = new Map<number, Profile>()
function getGear(style: number) {
  const rim = rimFor(style)
  if (!gearCache.has(rim)) gearCache.set(rim, runningGear(rim))
  return gearCache.get(rim)!
}

/** Dacia 0 is the Builders car. Dacia n+1 is the articulated, player-ready
 * version of traffic n. Build only on demand and share immutable geometry. */
export function makeCar(kind: Kind, seed = 0) {
  const drivable = kind === 'dacia'
  const index = Math.abs(Math.floor(seed))
  const registration = kind === 'traffic' ? roadRegistration(index) : drivable && index <= fleetSize ? index : 0
  if (registration === 9 || registration === 10) return makeTruck(registration, drivable)
  if (registration === 15) return makeAro(drivable)
  return roadVehicle(kind, registration, seed, false)
}

/** Bind the visible street fleet to the physics registrations, including
 * the second copy of a model in the traffic pool. */
export function makeStreetCars(slots: readonly { actor: { style: number } }[]) {
  return slots.map(({ actor }) => makeCar('traffic', actor.style - 1))
}

/** The patrol car is built from the traffic 1300, with its own immutable
 * buffers and an independently switchable rotating beacon. */
export function makeCruiser() {
  const car = roadVehicle('traffic', 8, 7, true)
  const { beacon, update } = patrolBeacon(car.body)
  return {
    ...car,
    beacon,
    animate(...args: Parameters<typeof car.animate>) {
      car.animate(...args)
      update(args[0])
    },
  }
}

function roadVehicle(kind: Kind, registration: number, seed: number, patrol: boolean) {
  const drivable = kind === 'dacia',
    van = kind === 'van',
    tram = kind === 'tram'
  if (!profiles.has(registration)) profiles.set(registration, profile(registration))
  const p = profiles.get(registration)!
  const key = patrol ? 'militia' : kind + registration
  if (!cache.has(key)) cache.set(key, fabricate(kind, p, patrol))
  const source = cache.get(key)!
  const root = new T.Group(),
    body = new T.Group(),
    rig = new DamageRig(kind, p.vintage ? undefined : p.size)
  root.name = kind
  root.add(body)
  // The protocol fleet lives under cover. The Lăstun lives on the kerb.
  const age = patrol
    ? 0.482
    : p.fit
      ? registration >= 19
        ? 0.11
        : 0.28
      : registration === 14
        ? 0.21
        : registration === 13
          ? 0.39
          : registration === 12
            ? 0.53
            : 1
  const finish = makeEnamel(0, van, van || tram ? undefined : p.hub, false, age)
  const glass: T.Mesh[] = []
  const assemble = (
    parent: T.Group,
    label: string,
    pieces: { steel: T.BufferGeometry; glass: T.BufferGeometry | null; lettering: T.BufferGeometry | null }
  ) => {
    const mount = (geometry: T.BufferGeometry, mat: T.Material, id: string) => {
      const mesh = new T.Mesh(geometry, mat)
      mesh.name = label + ' / ' + id
      if (drivable && id === 'glazing') glass.push(mesh)
      mesh.castShadow = id === 'steel'
      mesh.receiveShadow = id !== 'glazing'
      parent.add(mesh)
      rig.register(mesh)
    }
    mount(pieces.steel, finish.mat, 'steel')
    if (pieces.glass)
      mount(pieces.glass, drivable && !registration ? glazing.mat : van ? patrolGlass.mat : tint.mat, 'glazing')
    if (pieces.lettering) mount(pieces.lettering, stencil(), 'transfers')
  }
  assemble(body, kind, source)
  const doors = source.doors.map((parts) => {
    const hinge = new T.Group(),
      panel = new T.Group()
    hinge.position.set(parts.s * p.hingeX, 0.38, p.doorStart)
    panel.position.copy(hinge.position).negate()
    assemble(panel, parts.s < 0 ? 'driver door' : 'passenger door', parts)
    hinge.add(panel)
    body.add(hinge)
    return { hinge, s: parts.s }
  })
  const glowOnRoad = drivable ? roadLight(root, p.hub, p.size.w, p.size.d, p.lamp(1, true)[0]) : null
  if (!drivable) contact(root, tram ? 4.7 : van ? 3.7 : p.size.w * 1.9, tram ? 21 : van ? 7.95 : p.size.d * 1.52)
  const wheels: T.Mesh[] = [],
    brakes: ReturnType<typeof flare>[] = [],
    lights: ReturnType<typeof flare>[] = [],
    flash: T.Sprite[] = []
  const gear = drivable ? getGear(registration) : null
  const helm = gear ? new T.Mesh(gear.helm, finish.mat) : null
  if (helm && gear) {
    helm.name = 'Steering wheel'
    helm.position.set(-p.size.seatX, 0.899 + p.size.seatY, p.size.seatZ - 0.365)
    helm.rotation.x = -0.442
    body.add(helm)
    for (const { s, geometry } of gear.tyres) {
      for (const z of [p.hub.front, p.hub.rear]) {
        const mesh = new T.Mesh(geometry, finish.mat)
        mesh.name = (s < 0 ? 'Left' : 'Right') + (z < 0 ? ' front wheel' : ' rear wheel')
        mesh.position.set(s * p.hub.x, p.radius + 0.001, z)
        mesh.scale.setScalar(p.radius / 0.31)
        if (p.fit) mesh.scale.x *= tyreWidth(sportRims[registration - Sport], z > 0)
        mesh.rotation.order = 'YZX'
        wheels.push(mesh)
        root.add(mesh)
      }
      brakes.push(flare(body, s, true, p))
      lights.push(flare(body, s, false, p))
    }
  }
  if (van) {
    for (const s of [-1, 1]) {
      const color = s === 1 ? 0x136bff : 0xff1622
      const light = new T.Mesh(new T.BoxGeometry(0.59, 0.157, 0.306), new T.MeshBasicMaterial({ color }))
      light.position.set(s * 0.34, 2.47, -1.117)
      body.add(light)
      flash.push(glow(body, color, s * 0.39, 2.57, -1.108, 3.83, 1.818))
    }
  }
  let lastTime = 0,
    lastSpeed = 0,
    suspension = seed * 0.5
  /** Door travel is signed (-1 fully open at the left, +1 at the right).
   * Damage zones are cumulative and normalized. Zero restores the original panels. */
  let panelDamage: VehicleDamage = clean
  function animate(
    time: number,
    speed: number,
    steer: number,
    braking: boolean,
    damage: VehicleDamage = clean,
    occupied = false,
    door = 0
  ) {
    panelDamage = damage
    rig.update(damage)
    if (tram) return
    const dt = Math.max(0, Math.min(0.1, time - lastTime))
    lastTime = time
    const damping = 1 - Math.exp(-dt * 9)
    const lean = Math.min(1, Math.abs(speed) * 0.084) * steer * (drivable ? 0.061 : 0.021)
    const acceleration = dt > 0 ? T.MathUtils.clamp((speed - lastSpeed) / dt, -15, 12) : 0
    lastSpeed = speed
    const dive =
      (braking && Math.abs(speed) > 1 ? -0.024 * Math.sign(speed) : acceleration * 0.0012) * (drivable ? 1 : 0.35)
    body.rotation.z += (lean - body.rotation.z) * damping
    body.rotation.x += (dive - body.rotation.x) * damping
    suspension += dt * (11 + Math.abs(speed))
    body.position.x = 0.64 * Math.sin(body.rotation.z)
    body.position.y =
      (0.0015 + clamp(Math.abs(speed) / 15) * 0.006) * Math.sin(suspension) + Math.abs(body.rotation.z) * 0.18
    finish.brake.value = braking ? 1 : 0
    if (kind === 'traffic' || van) {
      finish.axle.x -= (speed * dt) / (van ? 0.355 : p.radius)
      finish.axle.y += (-T.MathUtils.clamp(steer, -1, 1) * 0.46 - finish.axle.y) * damping
    }
    if (helm) {
      helm.rotation.z += (-steer * 1.72 - helm.rotation.z) * damping
      finish.headlights.value = occupied ? 1 : 0.13
      for (const { hinge, s } of doors) hinge.rotation.y = 1.152 * s * clamp(door * s)
      for (const w of wheels) {
        const s = Math.sign(w.position.x),
          front = w.position.z < 0
        const suspensionDamage = Math.max(
          s < 0 ? damage.left : damage.right,
          (front ? damage.front : damage.rear) * 0.84
        )
        const bent = clamp((suspensionDamage - 0.38) * 1.6)
        w.rotation.x -= (speed * dt) / p.radius
        w.rotation.z = s * bent * (-0.163 + 0.032 * Math.sin(w.rotation.x))
        w.rotation.y += ((front ? -steer * 0.48 : 0) + s * bent * 0.12 - w.rotation.y) * damping
      }
      for (let i = 0; i < 2; i++) {
        const s = i * 2 - 1
        const glow = 1 - clamp((damage.rear + s * 0.078 - 0.21) * 5.5)
        glowOnRoad!.setComponent(i, (braking ? 0.42 : occupied ? 0.109 : 0) * glow)
        brakes[i]((braking ? 0.98 : occupied ? 0.31 : 0.04) * glow, damage)
        lights[i]((occupied ? 0.56 : 0.06) * (1 - clamp((damage.front + s * 0.078 - 0.21) * 5.5)), damage)
      }
    }
    for (let i = 0; i < flash.length; i++)
      flash[i].material.opacity = !occupied ? 0 : (Math.floor(time * 8) + i) % 2 ? 0.73 : 0.037
  }
  let cabin: ReturnType<typeof makeCabin> | undefined
  function cockpit(active: boolean, speed: number, steer: number, time: number, load: number) {
    if (!helm || (!active && !cabin)) return
    cabin ??= makeCabin(p, body, helm, glass, finish.cabin)
    cabin(active, speed, steer, time, load, panelDamage)
  }
  return { root, animate, body, helm, cockpit }
}

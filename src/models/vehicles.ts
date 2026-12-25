import * as T from 'three'
import { contact, glow } from './forms.ts'
import { Coach, clamp, tau, vacantShell } from './vehicles/fabrication.ts'
import {
  bendWheel,
  DamageRig,
  clean,
  displace,
  lampLeft,
  type Kind,
  type VehicleDamage,
} from './vehicles/damage.ts'
import { makeEnamel, roadLight, turnSignals } from './vehicles/enamel.ts'
import './vehicles/emblems/wear.ts'
import { Ride } from './vehicles/ride.ts'
import { Markings, stencil } from './vehicles/markings.ts'
import { steeringWheel, wheel, rimFor, type Rim } from './vehicles/runningGear.ts'
import { casting, tyreWidth, sportRims } from './vehicles/sport-rims.ts'
import { saloon, type Edition } from './vehicles/saloon.ts'
import { profile, Sport, type Profile } from './vehicles/profiles.ts'
import { coachwork, seats } from './vehicles/coachwork.ts'
import { dashboardTrim, makeCabin } from './vehicles/cockpit.ts'
import { keepsake } from './vehicles/keepsake.ts'
import { patrolBeacon } from './vehicles/cruiser.ts'
import { makeTruck } from './vehicles/trucks.ts'
import { makeAro } from './vehicles/aro.ts'
import {
  Dacia1310,
  DaciaRally,
  Estafette,
  ministryVan,
  vanStyle,
  bodyFit,
  bodyOf,
  isCivilian,
  registration as roadRegistration,
  roadSlot,
  vehicles,
} from '../fleet.ts'
import { ministry, tramBody, vanMirrors } from './vehicles/service.ts'
import { vanCabin } from './vehicles/van-cab.ts'
import { haze } from './vehicles/bodies/haze.ts'
import { Outfit } from './vehicles/bodies/outfit.ts'
import { plaques, seated } from './vehicles/bodies/seat.ts'
import type { pecoStyles } from '../peco-site.ts'

const glazing = makeEnamel(0.44)
const tint = makeEnamel(0.69)
const patrolGlass = makeEnamel(0.58, true)
function fabricate(kind: Kind, p: Profile, edition?: Edition) {
  const drivable = kind === 'dacia'
  if (kind === 'dacia' || kind === 'traffic') {
    const { f, panes, marks, doors } = p.vintage ? saloon(drivable, p, edition) : coachwork(p, drivable)
    marks.fix(f)
    for (const door of doors) door.labels?.fix(door.shell)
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
  const doors = kind === 'van' ? ministry(f, labels, panes, edition === 'patrol') : []
  if (kind === 'tram') tramBody(f, labels)
  return {
    steel: f.finalize(),
    glass: kind === 'van' ? panes.finalize() : null,
    lettering: labels.build(),
    doors: doors.map(({ s, shell, glass }) => ({
      s,
      steel: shell.finalize(),
      glass: glass.finalize(),
      lettering: null,
    })),
  }
}
const cache = new Map<string, ReturnType<typeof fabricate>>()

/** Keep a rear lamp from appearing to shine through the bonnet (or vice versa).
 * Recompute for the reflected camera, which sees the lamp at another angle. */
function flare(parent: T.Group, s: number, rear: boolean, p: Profile, van: boolean) {
  const [x, y, z] = van ? (rear ? [s * 0.848, 0.972, 2.49] : [s * 0.627, 0.745, -2.539]) : p.lamp(s, rear)
  const halo = rear
    ? glow(parent, 0xff290d, x, y, z, 0.962, 0.423, 0.31)
    : glow(parent, 0xffdb94, x, y, z, 1.253, 0.62, 0.48)
  const eye = new T.Vector3(),
    ahead = new T.Vector3(),
    home = new T.Vector3(x, y, z)
  let strength = 0
  halo.onBeforeRender = (_renderer, _scene, camera) => {
    eye.setFromMatrixPosition(halo.matrixWorld).sub(camera.position)
    const veil = haze(eye.length())
    eye.normalize()
    ahead.setFromMatrixColumn(parent.matrixWorld, 2)
    halo.material.opacity = strength * veil * clamp((rear ? -1 : 1) * eye.dot(ahead) * 1.48)
  }
  const shine = (value: number, damage: VehicleDamage) => {
    strength = value
    displace(halo.position, home.x, home.y, home.z, damage, van ? 'van' : 'dacia', p.vintage ? undefined : p.size)
  }
  return Object.assign(shine, { home })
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

/** Dacia 0 is the Scara B car. Dacia n+1 is the articulated, player-ready
 * version of traffic n. Build only on demand and share immutable geometry. */
export function makeCar(kind: Kind, seed = 0) {
  const drivable = kind === 'dacia'
  const index = Math.abs(Math.floor(seed))
  const style = kind === 'traffic' ? roadRegistration(index) : drivable && isCivilian(index) ? index : 0
  const registration = bodyOf(style)
  const car =
    registration === 9 || registration === 10
      ? makeTruck(registration, drivable, style)
      : registration === 15
        ? makeAro(drivable, style)
        : roadVehicle(kind, registration, undefined, style)
  if (registration !== style) {
    const { x, z } = bodyFit(style)
    car.root.scale.set(x, 1, z)
  }
  return car
}

/** The family's CEC car shares the civilian 1300 chassis and registration slot.
 * Its body, glass and plates stay independent of the street and police cars. */
export function makePrizeCar() {
  return roadVehicle('dacia', 8, 'prize')
}

/** Bind the visible street fleet to the physics registrations, including
 * the second copy of a model in the traffic pool. */
export function makeStreetCars(slots: readonly { actor: { style: number } }[]) {
  return slots.map(({ actor }) => makeCar('traffic', roadSlot(actor.style)))
}

/** The patrol car is built from the traffic 1300, with its own immutable
 * buffers and an independently switchable rotating beacon. */
export function makeCruiser(drivable = false) {
  const car = roadVehicle(drivable ? 'dacia' : 'traffic', 8, 'patrol')
  const { beacon, update } = patrolBeacon(car.body, car.signal)
  return {
    ...car,
    beacon,
    animate(...args: Parameters<typeof car.animate>) {
      if (drivable) beacon(!!args[5])
      car.animate(...args)
      update(args[0])
    },
  }
}
export function makePatrolVan() {
  return roadVehicle('van', 0, 'patrol')
}

/** PECO needs a real cabin, lamps and an animated driver, but can keep the
 * city's batched wheels and reuse the exterior already in graphics memory. */
export function makeQueueCar(style: (typeof pecoStyles)[number], plate: string, detailed = true) {
  const car = roadVehicle('traffic', bodyOf(style), detailed ? 'queue' : undefined, style, plate)
  function move(time: number, speed: number, steer: number, brake: boolean, running: boolean, metres: number) {
    car.animate(time, speed, steer, brake, clean, running, 0, metres)
  }
  return { ...car, move }
}

/** `registration` picks the body built in code, `style` the baked one that replaces it. */
function roadVehicle(
  kind: Kind,
  registration: number,
  edition?: Edition | 'queue',
  style = registration,
  plate?: string
) {
  const patrol = edition === 'patrol',
    prize = edition === 'prize',
    freshTX = registration === Dacia1310 || registration === DaciaRally,
    queue = edition === 'queue',
    van = kind === 'van',
    drivable = kind === 'dacia' || (van && patrol),
    tram = kind === 'tram'
  if (!profiles.has(registration)) profiles.set(registration, profile(registration))
  const p = profiles.get(registration)!
  const { seatX, seatY, seatZ } = vehicles[seated(style)] ?? p.size
  /** The cabin of a borrowed body, at the seat of the car that wears it. */
  const room =
    style === registration ? p : { ...p, name: plaques[style], size: { ...p.size, seatX, seatY, seatZ } }
  const shell = queue ? undefined : edition
  const key = (shell ?? '') + kind + registration
  if (!cache.has(key)) cache.set(key, fabricate(kind, p, shell))
  const source = cache.get(key)!
  const root = new T.Group(),
    body = new T.Group()
  root.name = kind
  root.add(body)
  // The protocol fleet lives under cover. The Lăstun lives on the kerb.
  const age = patrol
    ? 0.482
    : (p.classic?.weather ??
      (p.fit
        ? registration >= 19
          ? 0.11
          : 0.28
        : registration === 14
          ? 0.21
          : registration === 13
            ? 0.39
            : registration === 12
              ? 0.53
              : 1))
  const hub = van ? { x: 0.982, y: 0.356, front: -1.593, rear: 1.591 } : { ...p.hub }
  const finish = makeEnamel(0, van, hub, false, prize ? 0 : freshTX ? 0.102 : age)
  if (van) finish.lamps.set(0.627, 0.745, 0.848, 0.972)
  else {
    const [x, y] = p.lamp(1, false),
      [u, v] = p.lamp(1, true)
    finish.lamps.set(x, y, u, v)
  }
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
      return mesh
    }
    const steel = mount(pieces.steel, finish.mat, 'steel')
    const pane =
      pieces.glass &&
      mount(
        pieces.glass,
        van ? patrolGlass.mat : drivable && (!registration || prize || freshTX) ? glazing.mat : tint.mat,
        'glazing'
      )
    const transfers = pieces.lettering && mount(pieces.lettering, stencil(), 'transfers')
    return { parent, steel, glazing: pane, transfers }
  }
  let upholstery: T.Mesh | undefined
  const hull = assemble(body, kind, queue ? { ...source, steel: vacantShell(source.steel) } : source)
  if (queue) {
    const chairs = new Coach()
    seats(p, chairs)
    upholstery = new T.Mesh(p.press(chairs.finalize()), finish.mat)
    upholstery.name = 'Seats'
    body.add(upholstery)
  }
  const doors = source.doors.map((parts) => {
    const hinge = new T.Group(),
      panel = new T.Group()
    if (van) hinge.position.set(parts.s * 1.012, 0.827, vanMirrors.doorStart)
    else hinge.position.set(parts.s * p.hingeX, 0.38, p.doorStart)
    panel.position.copy(hinge.position).negate()
    const leaf = assemble(panel, parts.s < 0 ? 'driver door' : 'passenger door', parts)
    hinge.add(panel)
    body.add(hinge)
    return { hinge, panel, leaf, s: parts.s, at: hinge.position.clone() }
  })
  const glowOnRoad =
    !drivable && !queue
      ? null
      : van
        ? roadLight(root, hub, ministryVan.w, ministryVan.d, 0.848)
        : roadLight(root, p.hub, p.size.w, p.size.d, p.lamp(1, true)[0])
  if (!drivable && !queue) {
    if (tram) contact(root, 4.7, 21)
    else roadLight(root, hub, van ? ministryVan.w : p.size.w, van ? ministryVan.d : p.size.d)
  }
  const wheels: T.Mesh[] = [],
    brakes: ReturnType<typeof flare>[] = [],
    lights: ReturnType<typeof flare>[] = [],
    flash: T.Sprite[] = []
  const gear = drivable ? getGear(van ? 1 : registration) : null
  const wheel = drivable && p.fit ? casting[sportRims[registration - Sport]] : undefined
  const shutter = wheel ? wheel.spokes / (100 * tau * p.radius) : 0
  if (wheel) {
    const c = new T.Color(wheel.color)
    finish.rotor.set(c.r, c.g, c.b, 0)
  }
  const helmGeometry = queue ? (sharedHelm ??= steeringWheel()) : gear?.helm
  const helm = helmGeometry ? new T.Mesh(helmGeometry, finish.mat) : null
  if (helm) {
    const size = van ? ministryVan : room.size
    helm.name = 'Steering wheel'
    helm.position.set(-size.seatX, 0.899 + size.seatY, size.seatZ - 0.365)
    helm.rotation.x = -0.442
    body.add(helm)
  }
  if (gear) {
    for (const { s, geometry } of gear.tyres) {
      for (const z of [hub.front, hub.rear]) {
        const mesh = new T.Mesh(geometry, finish.mat)
        mesh.name = (s < 0 ? 'Left' : 'Right') + (z < 0 ? ' front wheel' : ' rear wheel')
        const radius = van ? 0.355 : p.radius
        mesh.position.set(s * hub.x, radius + 0.001, z)
        mesh.scale.setScalar(radius / 0.31)
        if (p.fit) mesh.scale.x *= tyreWidth(sportRims[registration - Sport], z > 0)
        mesh.rotation.order = 'YZX'
        wheels.push(mesh)
        root.add(mesh)
      }
    }
  }
  if (helm) {
    for (const s of [-1, 1]) {
      brakes.push(flare(body, s, true, p, van))
      lights.push(flare(body, s, false, p, van))
    }
  }
  if (van) {
    for (const s of [-1, 1]) {
      const color = s === 1 ? 0x136bff : 0xff1622
      const lamp = glow(body, color, s * 0.366, 2.536, -1.108, 2.91, 1.513)
      lamp.name = s < 0 ? 'Red beacon flare' : 'Blue beacon flare'
      flash.push(lamp)
    }
  }
  const ride = new Ride(
    body,
    finish,
    hub,
    van || p.pickup || (!p.vintage && p.size.height > 1.72)
      ? 'utility'
      : p.fit || registration === DaciaRally
        ? 'sport'
        : 'saloon',
    !drivable,
    van ? vanStyle : style
  )
  /** Door travel is signed (-1 fully open at the left, +1 at the right).
   * Damage zones are cumulative and normalized. Zero restores the original panels. */
  let panelDamage: VehicleDamage = clean
  let signalled = { side: 0, until: 0 }
  const outfit = new Outfit(
    {
      root,
      body,
      kind,
      size: p.vintage ? undefined : p.size,
      finish,
      hub,
      hull,
      doors,
      wheels,
      lights,
      brakes,
      spare: [upholstery],
      glass: tint.mat,
    },
    van || tram ? NaN : style,
    drivable ? 'near' : queue ? 'queue' : 'street',
    patrol || prize ? edition : undefined,
    plate
  )
  function animate(
    time: number,
    speed: number,
    steer: number,
    braking: boolean,
    damage: VehicleDamage = clean,
    occupied = false,
    door = 0,
    metres?: number
  ) {
    panelDamage = damage
    outfit.update(damage)
    if (tram) return
    ride.update(time, speed, steer, braking, occupied, metres)
    if (!drivable && !van) {
      // Traffic indicates through a corner and for a moment past it.
      const side = Math.abs(steer) > 0.3 ? Math.sign(steer) : 0
      if (side) signalled = { side, until: time + 0.8 }
      const live = time < signalled.until && time > signalled.until - 2
      turnSignals(finish.turn, time, live ? signalled.side : 0)
    }
    // Fraction of a spoke interval covered during a 1/100 s exposure.
    // Dampen the high frequencies before they alias into backwards motion.
    if (shutter) finish.rotor.w = 1 - Math.exp(-2.25 * (shutter * speed) ** 2)
    finish.brake.value = braking ? 1 : 0
    if (helm || metres !== undefined) finish.headlights.value = occupied ? 1 : 0.13
    if (helm) {
      helm.rotation.z = -ride.steer * 1.72
      for (const { hinge, s, at } of doors) {
        const open = clamp(door * s)
        if (registration === Estafette && s === -1) {
          // Lift clear of the coachwork, then travel down the guide rail.
          hinge.position.x = at.x - 0.145 * clamp(open * 5)
          hinge.position.z = at.z + 1.018 * clamp((open - 0.12) / 0.88)
        } else hinge.rotation.y = 1.152 * s * open
      }
      for (const w of wheels) {
        ride.wheel(w)
        bendWheel(w, damage, outfit.kind, outfit.size)
      }
      for (let i = 0; i < 2; i++) {
        const s = i * 2 - 1
        const glow = lampLeft(damage, s, true, outfit.kind, outfit.size)
        glowOnRoad!.setComponent(i, (braking ? 0.42 : occupied ? 0.109 : 0) * glow)
        brakes[i]?.((braking ? 0.98 : occupied ? 0.31 : 0.04) * glow, damage)
        lights[i]?.((occupied ? 0.56 : 0.06) * lampLeft(damage, s, false, outfit.kind, outfit.size), damage)
      }
    }
    if (van) {
      const phase = time * Math.PI * 4.12
      finish.signal.z = Math.sin(phase)
      for (let i = 0; i < flash.length; i++) {
        const pulse = occupied ? (0.5 + 0.5 * Math.cos(phase + i * Math.PI)) ** 2 : 0
        finish.signal.setComponent(i, pulse)
        flash[i].visible = occupied
        flash[i].material.opacity = 0.036 + pulse * 0.79
      }
    }
  }
  const photograph = prize ? keepsake(body, dashboardTrim) : undefined
  let cabin: ReturnType<typeof makeCabin> | ReturnType<typeof vanCabin> | undefined
  let measured: typeof outfit.card
  function cockpit(
    active: boolean,
    speed: number,
    steer: number,
    time: number,
    load: number,
    portrait?: string,
    summer = false,
    stageSeconds = 0
  ) {
    photograph?.(active, portrait)
    if (!drivable || !helm || (!active && !cabin)) return
    if (cabin && measured !== outfit.card) {
      if ('strip' in cabin) cabin.strip()
      cabin = undefined
    }
    measured = outfit.card
    cabin ??= van
      ? vanCabin(body, helm, glass, finish.cabin)
      : makeCabin(room, body, helm, glass, finish.cabin, prize, measured)
    cabin(active, speed, steer, time, load, panelDamage, summer, stageSeconds)
  }
  return { root, animate, body, helm, cockpit, signal: finish.signal, dressing: () => outfit.dressing }
}

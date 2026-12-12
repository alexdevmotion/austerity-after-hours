import { recordEscape, storage } from './storage.ts'
import * as T from 'three'
import { createView } from './atmosphere.ts'
import type { Sound } from './audio.ts'
import { createCity } from './city.ts'
import { createQueues } from './city/queues.ts'
import { createHouse } from './house.ts'
import { houseWalls } from './obstacles.ts'
import { effects } from './effects.ts'
import { Hud } from './hud.ts'
import { makeCar, makePerson } from './models.ts'
import { holdDuration, Simulation } from './simulation.ts'
import { createStreets } from './streets.ts'
import { afi, angle, clamp, distance, forward, local, sites } from './world.ts'
import { vehicleFor, type DriveMode } from './fleet.ts'
import type { Actor } from './physics.ts'
import { impacts } from './render/impacts.ts'
import { weather } from './render/weather.ts'
import { Driver } from './render/driver.ts'
import { bindControls } from './controls.ts'
import { roadSound } from './render/pavement.ts'
import { broadcastLength, type Transmission } from './render/telecast.ts'

const tick = 1 / 60
// The canopy hangs above the public entrance. Only the camera boom needs
// to stop here, since the path through the lobby is open below it.
const soffit = afi(14.07, 20.82)
const canopy = new T.Box3(
  new T.Vector3(soffit.x - 0.16, 3.46, soffit.z - 0.16),
  new T.Vector3(soffit.x + 2.55, 5.4, soffit.z + 10.52)
)
const boom = new T.Ray(),
  edge = new T.Vector3()
const introLength = 6 + broadcastLength
const aerialEnd = 3.86 + broadcastLength
const smooth = (t: number) => t * t * (3 - 2 * t)
export class Game {
  view = createView(document.querySelector<HTMLCanvasElement>('#world')!)
  readonly city
  readonly queues
  readonly house
  readonly streets
  hud = new Hud()
  fx = effects(this.view.scene, this.view.grain)
  establishing = 0
  hero = makePerson('ilie')
  impacts = impacts(this.view.scene, this.hero.emitter)
  dacia = makeCar('dacia')
  private driver = new Driver()
  private ride = this.dacia
  driverView = false
  private saloons = new Map<number, ReturnType<typeof makeCar>>()
  sim: Simulation
  private campaign?: { sim: Simulation; opening: number; nextSave: number; driverView: boolean }
  keys = new Set<string>()
  paused = true
  photo = false
  private priorView?: Pick<Simulation, 'pitch' | 'viewYaw' | 'orbit'>
  zoom = 1
  last = 0
  nextSave = 0
  carry = 0
  private clearance = 1
  sensitivity = Number(storage.getItem('sensitivity') || 1)
  release: () => void
  climate: ReturnType<typeof weather>
  private readonly hudNode = document.querySelector<HTMLElement>('#hud')!
  constructor(
    readonly audio: Sound,
    readonly menu: () => void,
    readonly saveKey: string,
    quality: number,
    style?: number,
    mode?: DriveMode
  ) {
    this.city = createCity(this.view.scene, quality)
    this.queues = createQueues(this.view.scene)
    this.city.solids.push(...this.queues.solids)
    this.house = createHouse(this.view.scene, this.view.cloud)
    this.quality(quality)
    this.climate = weather(this.view.scene, this.view.grain, this.city.fires, this.audio)
    this.view.scene.add(this.hero.root, this.dacia.root)
    this.sim = this.newRun(style === undefined ? storage.getItem(saveKey) : null, style, mode)
    this.streets = createStreets(this.view.scene, this.sim.traffic!)
    this.audio.onNotice = (text, seconds) => this.hud.bulletin(text, seconds, this.sim)
    this.release = bindControls(this)
    requestAnimationFrame(this.frame)
    if (import.meta.env.DEV) Object.assign(window, { game: this })
  }
  newRun(raw: string | null, style?: number, mode?: DriveMode) {
    const g: Simulation = new Simulation(
      [...this.city.solids, ...houseWalls],
      (event) => this.audio.cue(event, g.state.style),
      (s) => storage.setItem(this.saveKey, JSON.stringify(s))
    )
    g.dragMode = !this.view.renderer.domElement.requestPointerLock
    if (style === undefined) g.load(raw)
    else g.driveFromGarage(style, mode)
    this.establishing = raw || g.testDrive ? 0 : introLength
    g.lineEnd += this.establishing
    this.nextSave = 3
    this.clearance = 1
    return g
  }
  testDrive(style: number, mode: DriveMode | undefined, keepCampaign: boolean) {
    if (keepCampaign && !this.sim.testDrive) {
      this.campaign = {
        sim: this.sim,
        opening: this.establishing,
        nextSave: this.nextSave,
        driverView: this.driverView,
      }
    }
    this.sim = this.newRun(null, style, mode)
  }
  endDrive() {
    if (!this.sim.testDrive) return
    this.driverView = this.campaign?.driverView ?? false
    if (!this.campaign) {
      this.sim = this.newRun(storage.getItem(this.saveKey))
      return
    }
    this.sim = this.campaign.sim
    this.establishing = this.campaign.opening
    this.nextSave = this.campaign.nextSave
    this.clearance = 1
    this.campaign = undefined
  }
  quality(q: number) {
    this.city.setQuality(q)
    this.view.resize(q)
  }
  resume(reset: boolean) {
    if (reset) {
      storage.removeItem(this.saveKey)
      this.driverView = false
      this.sim = this.newRun(null)
    }
    this.last = performance.now()
    this.hudNode.hidden = false
    this.carry = 0
    this.paused = false
  }
  endIntro() {
    this.establishing = 0
    this.sim.lineEnd = this.sim.time + 6.6
    document.getElementById('intro')!.hidden = true
    this.hudNode.hidden = false
  }
  skipCredits() {
    const g = this.sim
    if (g.winEnd - g.time <= 5.2 - broadcastLength) return
    g.winEnd = g.time + 5.2 - broadcastLength
    g.lineEnd = g.winEnd + 5
    this.hudNode.classList.remove('cutaway')
  }
  get transmission(): Transmission | undefined {
    if (this.photo || this.hud.map) return
    if (this.establishing > 6) return { seconds: introLength - this.establishing, ending: false }
    const g = this.sim
    const seconds = g.time - (g.winEnd - 5.2)
    if (g.state.stage === 'free' && g.state.upstairs && seconds >= 0 && seconds < broadcastLength)
      return { seconds, ending: true }
  }
  get lookingBack() {
    return this.sim.state.driving && !this.sim.transfer && !this.photo && this.keys.has('KeyB')
  }
  get inCabin() {
    return this.driverView && this.sim.state.driving && !this.sim.transfer && !this.photo && !this.lookingBack
  }
  changeView() {
    const g = this.sim
    if (!g.state.driving || g.transfer) return
    this.driverView = !this.driverView
    g.viewYaw = g.car.yaw
    g.pitch = 0.155
    g.orbit = 0
    this.clearance = 1
  }
  togglePhoto() {
    const g = this.sim
    if (!this.photo) this.priorView = { pitch: g.pitch, viewYaw: g.viewYaw, orbit: g.orbit }
    else if (this.priorView) {
      Object.assign(g, this.priorView)
      this.priorView = undefined
    }
    this.photo = !this.photo
    this.zoom = 1
    this.clearance = 1
    this.hudNode.hidden = this.photo
    if (!this.paused) this.audio.update(0, g.time, 0, false, false, 0, false, this.photo)
  }
  pause() {
    if (this.paused) return
    if (this.establishing > 0) this.endIntro()
    this.paused = true
    this.release()
    this.hud.map = false
    if (this.photo) this.togglePhoto()
    this.hudNode.hidden = true
    this.sim.save(this.sim.state)
    this.audio.update(0, this.sim.time, 0, false, false, 0, false, true)
    this.menu()
  }
  drawHud() {
    const result = this.sim.chaseResult
    if (result?.escaped && result.record === undefined)
      result.record = recordEscape(this.sim.startStyle, result.seconds)
    this.hud.update(this.sim, this.view.camera, this.sim.pursuers, this.audio.station())
  }
  camera(dt: number) {
    const g = this.sim,
      s = g.state,
      act = g.action,
      cam = this.view.camera
    if (this.inCabin) {
      this.hero.root.visible = false
      this.driver.aim(cam, g, this.ride)
      return
    }
    this.driver.hide()
    cam.near = 0.065
    const boarding = g.transfer && !g.transfer.approaching ? g.transfer : null
    const position = boarding ? boarding.pose(g.car) : g.player
    const body = vehicleFor(g.car)
    const boost = s.driving ? Math.min(1, Math.abs(g.speed) / 36) : 0
    const yaw = this.lookingBack ? g.car.yaw + Math.PI : g.viewYaw,
      pitch = this.lookingBack ? 0.14 : g.pitch
    const drive = boarding ? smooth(boarding.seat) : s.driving ? 1 : 0
    if (boarding) {
      position.x += (s.car.x - position.x) * drive
      position.z += (s.car.z - position.z) * drive
    }
    const aim = this.photo ? 0 : act.aim
    const height = s.upstairs ? 5.1 : 0
    const shoulder = this.photo ? 0 : (1 - drive) * (0.43 + 0.2 * aim)
    // At road speed keep the sight line above the roof. A photograph
    // orbits the body itself so a close view can still include the wheels.
    const pivot = this.photo ? body.height * 0.49 : body.heavy ? body.height + 0.65 : 2.02
    const onFoot = this.photo ? 1 + g.hero.lift : 1.51 + g.hero.lift * 0.62
    const anchor = (1 - drive) * (onFoot - 0.64 * g.hero.down) + drive * pivot - 0.07 * act.kick
    const back =
      (3.41 + drive * (2.96 + boost + (body.d - 4.42) * 0.88 + (body.heavy ? 1.79 : 0)) - 1.58 * aim) * this.zoom
    const camTarget = local({ x: position.x, z: position.z, yaw }, shoulder, back * Math.cos(pitch))
    const y = clamp(anchor + Math.sin(pitch) * back, 0.44, height ? 4.44 : 42)
    const obstruction = g.space.trace(
      { x: position.x, z: position.z, y: anchor },
      { ...camTarget, y },
      +s.upstairs,
      (a) => a.person || ((s.driving || boarding !== null) && a === g.car),
      0.17
    )
    // Retract on contact. Ease back out after passing a lamp, pillar or wall.
    let limit = obstruction.actor ? Math.max(0.01, obstruction.t - 0.009) : 1
    if (
      !s.upstairs &&
      Math.max(anchor, y) >= canopy.min.y &&
      Math.abs(position.x - soffit.x) < back + 3 &&
      Math.abs(position.z - soffit.z) < back + 11
    ) {
      boom.origin.set(position.x, anchor, position.z)
      boom.direction.set(camTarget.x - position.x, y - anchor, camTarget.z - position.z)
      const length = boom.direction.length()
      boom.direction.normalize()
      if (length > 0 && boom.intersectBox(canopy, edge)) {
        limit = Math.min(limit, Math.max(0.01, edge.distanceTo(boom.origin) / length - 0.009))
      }
    }
    const t = (this.clearance = Math.min(limit, 1 - (1 - this.clearance) * Math.exp(-dt * 8.6)))
    cam.position.set(
      position.x + (camTarget.x - position.x) * t,
      height + anchor + (y - anchor) * t,
      position.z + (camTarget.z - position.z) * t
    )
    const roll = g.shake * Math.sin(g.time * 51) * 0.14 - g.steer * boost * 0.029
    cam.rotation.set(-pitch + g.shake * Math.cos(g.time * 37) * 0.13 + act.recoil * 0.016, yaw, roll, 'YXZ')
    cam.fov += (56 + boost * 13 + drive * 6 - aim * 15 - cam.fov) * (1 - Math.exp(-dt * 12.5))
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    act.camera = { x: cam.position.x, y: cam.position.y - height, z: cam.position.z }
    this.hero.root.visible = back * t > 0.67
    if (this.establishing > 0) {
      const elapsed = introLength - this.establishing
      if (elapsed < aerialEnd) {
        const f = elapsed / aerialEnd
        cam.position.set(-343 + 34 * f, 44 - 21 * f, 192 + 10.5 * f)
        cam.lookAt(-273, 18 - f * 6, 232 - 6 * f)
      } else {
        const f = smooth((elapsed - aerialEnd) / (introLength - aerialEnd))
        const look = cam.position.clone().addScaledVector(cam.getWorldDirection(new T.Vector3()), 13)
        cam.position.lerp(new T.Vector3(-295.9, 3.76, 235.7), 1 - f)
        cam.lookAt(look.lerp(new T.Vector3(-289, 1.39, 223), 1 - f))
      }
      cam.updateMatrixWorld()
    }
  }
  actors() {
    const g = this.sim,
      s = g.state,
      t = g.transfer,
      a = g.action
    const seated = s.driving && !t
    const seat = seated ? 1 : (t?.seat ?? 0)
    const v = vehicleFor(g.car)
    const p =
      t && !t.approaching
        ? t.pose(g.car)
        : seated
          ? { ...local(s.car, -v.seatX, v.seatZ), yaw: s.car.yaw, y: v.seatY }
          : { ...s.hero, y: 0.009 }
    this.hero.root.position.set(p.x, (s.upstairs ? 5.1 : 0) + p.y + g.hero.lift, p.z)
    this.hero.root.rotation.set(0, p.yaw, g.hero.fall?.roll ?? 0, 'YXZ')
    this.hero.animate(
      g.time,
      g.hero.active ? g.hero.speed : 0,
      s.stage === 'free' && s.upstairs && g.speed < 0.08 && !a.aiming,
      s.stage === 'load' && !seat,
      g.hero.reaction,
      {
        jump: a.hop,
        punch: a.punch,
        aim: a.aim,
        fire: a.recoil,
        down: g.hero.down,
        seat,
        side: t?.side ?? -1,
        vehicle: s.style,
        doorPhase: t && !t.approaching ? t.t : undefined,
        doorAngle: t ? t.opening * 1.152 : 0,
        pitch: g.pitch,
        forward: g.hero.longitudinal,
        strafe: Math.cos(p.yaw) * g.hero.velocity.x - Math.sin(p.yaw) * g.hero.velocity.y,
      }
    )
    const drawCar = (model: ReturnType<typeof makeCar>, car: Actor) => {
      const selected = car === g.car
      if (selected) this.ride = model
      const occupied = selected && (s.driving || !!g.traffic?.leaving)
      model.root.visible = distance(car, g.player) < 165 && !s.upstairs
      if (!model.root.visible) return
      model.root.position.set(car.x, 0, car.z)
      model.root.rotation.y = car.yaw
      const door = selected ? (g.traffic?.leaving?.exit ?? t) : null
      model.animate(
        g.time,
        car.longitudinal,
        selected ? g.steer : 0,
        selected && g.braking && s.driving,
        car.damage,
        occupied,
        door?.opening ?? 0
      )
      model.cockpit(selected && this.inCabin, car.longitudinal, g.steer, g.time, g.motor.load)
    }
    drawCar(this.dacia, g.dacia)
    for (const model of this.saloons.values()) model.root.visible = false
    g.traffic?.cars.forEach(({ actor: car }, index) => {
      if (!car.reserved || !car.active) return
      let model = this.saloons.get(index)
      if (!model) {
        model = makeCar('dacia', car.style)
        this.saloons.set(index, model)
        this.view.scene.add(model.root)
      }
      drawCar(model, car)
    })
    this.house(g.time, s.stage, s.hacked, g.cast, s.upstairs)
    if (g.traffic) this.streets(g.time, g.player, g.traffic, g.cargo)
  }
  playAudio(dt: number) {
    const g = this.sim,
      s = g.state
    for (const ev of g.events) {
      if (ev.type === 'beam' || ev.type === 'debris') continue
      const d = distance(ev.at, g.player)
      const right = forward(g.viewYaw - Math.PI / 2, 1)
      const pan = ((ev.at.x - g.player.x) * right.x + (ev.at.z - g.player.z) * right.z) / Math.max(1, d)
      if (ev.type === 'impact') this.audio.impact(ev.kind, ev.speed, pan, d)
      else this.audio.action(ev.kind, pan, d)
    }
    this.audio.update(
      dt,
      g.time,
      g.speed,
      s.driving,
      g.skid,
      s.stars,
      s.stage === 'free' && distance(g.player, sites.desk) < 28,
      false,
      {
        player: g.player,
        yaw: g.viewYaw,
        vehicle: s.style,
        surface: roadSound(g.player, s.style, s.driving),
        cabin: this.inCabin,
        fires: this.city.fires,
        traffic: g.traffic?.engines,
        patrols: g.traffic?.dispatch.units,
        searching: g.searching,
        pedestrians: g.space.actors,
        integrity: s.integrity,
        indoors: s.upstairs || distance(g.player, sites.lift) < 9,
        liberated: s.stage === 'free',
        stage: s.stage,
        airborne: g.action.airborne,
        intro: this.establishing > 0,
        dialogue: g.lineEnd > g.time || g.tuning >= 0 || (g.receipt?.until ?? 0) > g.time,
        aircraft: g.air.active ? g.air : undefined,
      }
    )
  }
  draw(dt: number) {
    const g = this.sim,
      s = g.state
    this.actors()
    this.camera(dt)
    const live = ['gate', 'lift', 'desk'].includes(s.stage)
    const dusk = live || g.driveMode !== 'Sunset' ? 1 : s.stage === 'hold' ? s.signal / holdDuration : 0
    this.view.light(dusk)
    this.city.update(g.time, s.stage === 'free', live, dusk, this.view.camera)
    this.queues.update(g)
    this.fx(g)
    this.impacts(g, this.view.camera)
    const broadcast = this.transmission
    if (this.establishing > 0) document.getElementById('intro')!.classList.toggle('onAir', !!broadcast)
    this.hudNode.classList.toggle('cutaway', !!broadcast?.ending)
    if (!this.photo && this.establishing <= 0 && !broadcast) this.drawHud()
    this.view.render(g, this.city.fires, this.climate(g), this.inCabin ? this.driver.rear : undefined, broadcast)
  }
  frame = (now: number) => {
    requestAnimationFrame(this.frame)
    const dt = clamp((now - this.last) / 1000, 0, 0.14)
    this.last = now
    if (this.paused || this.hud.map) return
    const g = this.sim
    const first = this.establishing === introLength
    if (this.establishing > 0) {
      this.hudNode.hidden = true
      document.getElementById('intro')!.hidden = false
      this.establishing -= dt
      if (this.establishing <= 0) this.endIntro()
    }
    if (!this.photo) {
      this.carry += dt
      while (this.carry >= tick) {
        const yaw = g.car.yaw
        g.step(this.keys, tick)
        if (this.inCabin) {
          // A head turned towards a side window follows the rotating car.
          const glance = clamp(angle(g.viewYaw - yaw), -1.49, 1.49)
          g.viewYaw = g.car.yaw + glance * (g.orbit > 0 ? 1 : Math.exp(-tick * 7.5))
          if (g.orbit <= 0) g.pitch += (0.155 - g.pitch) * tick * 4
        }
        this.carry -= tick
      }
      this.playAudio(dt)
      if (!g.testDrive && g.time > this.nextSave && this.establishing <= 0 && !g.transfer) {
        g.save(g.state)
        if (!storage.persistent && this.nextSave === 3) g.notice('Saving unavailable in this browser', 6)
        this.nextSave = g.time + 3
      }
    }
    this.draw(dt)
    if (first) this.audio.ident()
    g.events.length = 0
  }
}

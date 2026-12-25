import { passSummer } from './life/weather.ts'
import { specials } from './render/carpati/special.ts'
import { buildCabins } from './render/carpati/cabins/index.ts'
import { buildRange } from './render/carpati/land/index.ts'
import { clearSlope, followRoad, groundY, sitOnRoad } from './render/carpati/grade.ts'
import { aquaticCamera } from './render/litoral/view.ts'
import { atSea } from './litoral.ts'
import { boardRise } from './render/footing.ts'
import { waterPosture } from './render/litoral/waterline.ts'
import { ShipLens } from './render/litoral/evangelia/lens.ts'
import { Sailor } from './render/litoral/evangelia/sailor.ts'
import { activityCamera, resortScenes } from './render/litoral/resort.ts'
import { twilight } from './render/sky.ts'
import { buildLitoral } from './city/litoral/index.ts'
import { PlayerKeys } from './controller/input.ts'
import { recordEscape, storage } from './storage.ts'
import { checkpointWriter } from './checkpoint-writer.ts'
import { achievements } from './achievements/index.ts'
import { PhotoMode } from './photo/finder.ts'
import { undergroundView } from './metro/view.ts'
import { Pocket, pocketKey } from './life/pocket.ts'
import { outingKey, resumeOuting, saveOuting, type Bookmark } from './life/outing.ts'
import { circusShot } from './city/trapeze.ts'
import { coldAir } from './render/life/breath.ts'
import { cityPigeons } from './city/capital/pigeons.ts'
import { circus } from './outer.ts'
import { soundPlaces, type Outing } from './life/places.ts'
import type { Challenge } from './night/venues.ts'
import * as T from 'three'
import { createView } from './atmosphere.ts'
import type { Sound } from './audio.ts'
import { createCity } from './city.ts'
import { papered } from './city/walls.ts'
import { createQueues } from './city/queues.ts'
import { underground } from './city/underground.ts'
import { obor } from './city/obor.ts'
import { Archive, archiveKey } from './plan/archive.ts'
import { stands, officeWalls, projector, type Job } from './plan/districts.ts'
import { createHouse } from './house.ts'
import { houseWalls } from './obstacles.ts'
import { effects } from './effects.ts'
import { Hud } from './hud.ts'
import { makeCar, makePerson } from './models.ts'
import { passingBy } from './models/bystander.ts'
import { roofed } from './render/reflect.ts'
import { setCastQuality } from './models/people.ts'
import { makeCruiser, makePatrolVan, makePrizeCar } from './models/vehicles.ts'
import { followChassis } from './models/vehicles/ride.ts'
import { holdDuration, newsTime, phoneTime, Simulation } from './simulation.ts'
import { createStreets } from './streets.ts'
import { angle, clamp, distance, forward, inLobby, sites } from './world.ts'
import { behindWheel } from './motor.ts'
import { vehicleFor, type DriveMode } from './fleet.ts'
import type { Actor } from './physics.ts'
import { bowInfo } from './combat/hunting.ts'
import { arrows } from './render/arrows.ts'
import { wildBears } from './render/carpati/bears.ts'
import { Jolt } from './render/jolt.ts'
import { wreckOf } from './models/vehicles/wreckage.ts'
import { impacts } from './render/impacts.ts'
import { fallingScenery } from './render/scenery.ts'
import { paceCar } from './render/rally.ts'
import { passengers } from './render/fares.ts'
import { districts } from './render/life/districts.ts'
import { concertShot, concertLobby } from './render/life/concert.ts'
import { familyScene } from './render/life/homecoming.ts'
import { conversation, valveShot } from './render/life/conversation.ts'
import { afterHours } from './render/venues.ts'
import { gates } from './render/gates.ts'
import { rumours } from './render/rumours.ts'
import { cinema, screeningShot } from './render/cinema.ts'
import { rainfall, seaAir } from './life/weather.ts'
import { weather } from './render/weather.ts'
import { Driver } from './render/driver.ts'
import { CameraArm } from './render/camera-arm.ts'
import { PedestrianCamera, atEyeLevel } from './render/on-foot.ts'
import { footPhase } from './models/footwork.ts'
import { firstPersonHands } from './models/first-person.ts'
import { bindControls } from './controls.ts'
import { roadSound } from './render/pavement.ts'
import { buildBorgo } from './render/borgo/index.ts'
import { legendViews } from './render/legends/index.ts'
import { masaView } from './render/pile/index.ts'
import { broadcastLength, type Transmission } from './render/telecast.ts'
import { Sharpness } from './render/sharpness.ts'

const tick = 1 / 60
const introLength = 6 + broadcastLength
const aerialEnd = 3.86 + broadcastLength
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const smooth = (t: number) => t * t * (3 - 2 * t)
export class Game {
  view = createView(document.querySelector<HTMLCanvasElement>('#world')!)
  readonly city
  readonly queues
  readonly underground
  private station?: ReturnType<typeof undergroundView>
  readonly block
  readonly pocket = Pocket.open()
  readonly archive = new Archive(
    storage.getItem(archiveKey),
    (raw) => storage.setItem(archiveKey, raw),
    () => storage.getItem(archiveKey)
  )
  private lastBlock = -1
  readonly house
  readonly streets
  hud = new Hud()
  fx = effects(this.view.scene, this.view.grain)
  private readonly debris = fallingScenery(this.view.scene)
  private pace = paceCar(this.view.scene)
  private fares = passengers(this.view.scene)
  private readonly venues
  private readonly litoral
  private readonly range
  private readonly cabins
  private readonly borgo
  private readonly legends
  private readonly masa
  private detail = 1
  private readonly resort
  private readonly districts
  private readonly breath = coldAir(this.view.scene, this.view.grain)
  private readonly pigeons = cityPigeons(this.view.scene)
  private readonly bears = wildBears(this.view.scene)
  private readonly arrows = arrows(this.view.scene)
  private roadTrials = specials(this.view.scene)
  private checkpoints = gates(this.view.scene)
  private rumours = rumours(this.view.scene)
  private cinema = cinema(this.view.scene)
  establishing = 0
  hero = makePerson('ilie')
  impacts = impacts(this.view.scene, this.hero.emitter, this.view.grain)
  dacia = makeCar('dacia')
  private driver = new Driver()
  private ride = this.dacia
  driverView = false
  private jolt = new Jolt()
  private saloons = new Map<number, ReturnType<typeof makeCar>>()
  sim: Simulation
  private campaign?: { sim: Simulation; opening: number; nextSave: number; driverView: boolean }
  keys = new PlayerKeys()
  paused = true
  /** Draw once more behind the menu or the map, after a change to the picture or a resize cleared it. */
  repaint = false
  photo = false
  readonly club = new PhotoMode()
  private priorView?: Pick<Simulation, 'pitch' | 'viewYaw' | 'orbit'>
  zoom = 1
  last = 0
  nextSave = 0
  private warned = false
  carry = 0
  readonly sharpness = new Sharpness()
  private share = 1
  private readonly arm: CameraArm
  private readonly eyes: PedestrianCamera
  private readonly shoreEye = new T.Vector3()
  private readonly shoreAim = new T.Quaternion()
  private hands?: ReturnType<typeof firstPersonHands>
  private onFootView = false
  private readonly deckLens = new ShipLens()
  private readonly sailor = new Sailor()
  release!: () => void
  climate: ReturnType<typeof weather>
  private familyScene?: ReturnType<typeof familyScene>
  private readonly hudNode = document.querySelector<HTMLElement>('#hud')!
  constructor(
    readonly audio: Sound,
    readonly menu: () => void,
    readonly saveKey: string,
    quality: number,
    savedStory: string | null,
    style?: number,
    mode?: DriveMode,
    job?: Job | Challenge | Outing,
    bookmark?: Bookmark
  ) {
    this.city = createCity(this.view.scene, quality)
    this.venues = afterHours(this.view.scene, this.city)
    this.districts = districts(this.view.scene, this.city, this.view.camera, this.breath)
    this.litoral = buildLitoral(this.view.scene, this.city.material, this.city.solids, this.city.overhangs)
    this.range = buildRange(this.view.scene, quality)
    this.cabins = buildCabins(this.view.scene, quality, this.city.material, makePerson)
    this.borgo = buildBorgo(this.view.scene, quality)
    this.legends = legendViews({ scene: this.view.scene, city: this.city, quality })
    this.masa = masaView(this.view.renderer, () => this.detail, this.hero)
    for (const area of [this.range, this.cabins, this.borgo, this.legends]) {
      for (const b of area.solids) this.city.solids.push(b)
      for (const b of area.overhangs) this.city.overhangs.push(b)
    }
    this.resort = resortScenes(this.view.scene, this.city)
    this.breath.add(this.hero.root, 0)
    this.arm = new CameraArm(this.city.overhangs)
    this.eyes = new PedestrianCamera(this.city.overhangs)
    this.block = obor(this.view.scene)
    this.queues = createQueues(this.view.scene)
    this.underground = underground(this.view.scene, stands)
    this.city.solids.push(...this.queues.solids, ...officeWalls, projector)
    this.house = createHouse(this.view.scene, this.view.cloud)
    this.quality(quality)
    this.climate = weather(this.view.scene, this.view.grain, this.city.fires, this.audio, this.hero)
    this.view.scene.add(this.hero.root, this.dacia.root)
    this.sim = this.newRun(savedStory, style, mode, job, bookmark)
    this.streets = createStreets(this.view.scene, this.sim.traffic!)
    this.audio.onNotice = (text, seconds, source) => this.hud.bulletin(text, seconds, this.sim, source)
  }
  /** What still has to be unpacked for the first frame. */
  settled = () => papered
  /** Show the real opening frame behind the card before starting any mission timers. */
  begin() {
    this.sim.life.tick(0)
    this.draw(1 / 60)
    this.view.warm()
    this.release = bindControls(this)
    window.addEventListener('resize', () => (this.repaint = true))
    requestAnimationFrame(this.frame)
  }
  newRun(
    raw: string | null,
    style?: number,
    mode?: DriveMode,
    job?: Job | Challenge | Outing,
    bookmark?: Bookmark
  ) {
    const g: Simulation = new Simulation(
      [...this.city.solids, ...houseWalls],
      (event) => this.audio.cue(event, g.state.style),
      checkpointWriter(this.saveKey, raw, () =>
        g.notice('Story changed in another tab   /   Here for this session only', 6)
      ),
      true,
      this.archive,
      this.pocket
    )
    g.onFeat = achievements.earn
    g.dragMode = !this.view.renderer.domElement.requestPointerLock
    if (bookmark) {
      this.driverView = bookmark.cab === true
      resumeOuting(g, bookmark)
    } else if (style === undefined) g.load(raw)
    else g.driveFromGarage(style, mode, job)
    if (g.life.quick) g.onOuting = saveOuting(g, () => this.driverView, bookmark)
    this.audio.pirate(this.archive.radio)
    this.lastBlock = -1
    this.establishing = raw || g.testDrive ? 0 : introLength
    g.lineEnd += this.establishing
    this.nextSave = 3
    this.arm.reset()
    return g
  }
  testDrive(
    style: number,
    mode: DriveMode | undefined,
    keepCampaign: boolean,
    job?: Job | Challenge | Outing,
    bookmark?: Bookmark
  ) {
    if (keepCampaign && !this.sim.testDrive) {
      this.campaign = {
        sim: this.sim,
        opening: this.establishing,
        nextSave: this.nextSave,
        driverView: this.driverView,
      }
    }
    this.driverView = false
    this.sim = this.newRun(null, style, mode, job, bookmark)
  }
  endDrive() {
    if (!this.sim.testDrive) return
    this.driverView = this.campaign?.driverView ?? false
    if (!this.campaign) {
      this.sim = this.newRun(storage.getItem(this.saveKey))
      return
    }
    this.sim = this.campaign.sim
    this.sim.plan.refresh()
    this.sim.life.refresh()
    this.establishing = this.campaign.opening
    this.nextSave = this.campaign.nextSave
    this.arm.reset()
    this.campaign = undefined
  }
  quality(q: number) {
    this.detail = q
    setCastQuality(q)
    this.city.setQuality(q)
    this.sharpness.reset()
    this.view.resize(q, (this.share = 1))
    this.repaint = true
  }
  resume(reset: boolean) {
    if (reset) {
      storage.removeItem(this.saveKey)
      this.driverView = false
      this.sim = this.newRun(null)
    }
    this.last = performance.now()
    this.hudNode.hidden = this.establishing > 0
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
    if (g.winEnd - g.time <= newsTime - broadcastLength) return
    g.winEnd = g.time + newsTime - broadcastLength
    g.lineEnd = g.winEnd + phoneTime
    this.hudNode.classList.remove('cutaway')
  }
  get transmission(): Transmission | undefined {
    if (this.photo || this.hud.map) return
    if (this.establishing > 6) return { seconds: introLength - this.establishing, ending: false }
    const g = this.sim
    const seconds = g.time - (g.winEnd - newsTime)
    if (g.flowing && g.state.upstairs && seconds < broadcastLength) return { seconds, ending: true }
  }
  get lookingBack() {
    return this.sim.state.driving && !this.sim.transfer && !this.photo && this.keys.has('KeyB')
  }
  get inCabin() {
    return (
      this.driverView &&
      !this.sim.life.family.active &&
      this.sim.life.panel !== 'waybill' &&
      this.sim.state.driving &&
      !this.sim.transfer &&
      !this.photo &&
      !this.lookingBack
    )
  }
  changeView() {
    const g = this.sim
    if (g.transfer) return
    if (!g.state.driving) {
      g.firstPerson = !g.firstPerson
      g.action.camera = null
      this.eyes.reset()
      this.arm.reset()
      if (g.night.bout) {
        const rival = g.night.bout.opponent
        g.viewYaw = Math.atan2(g.hero.x - rival.x, g.hero.z - rival.z) + (g.firstPerson ? 0 : 1.07)
        g.pitch = g.firstPerson ? 0.067 : 0.135
        g.orbit = 0
      } else if (!g.firstPerson) g.pitch = clamp(g.pitch, -0.89, 0.94)
      return
    }
    this.driverView = !this.driverView
    g.viewYaw = g.car.yaw
    g.pitch = 0.155
    g.orbit = 0
    this.arm.reset()
  }
  togglePhoto() {
    const g = this.sim
    if (!this.photo) this.priorView = { pitch: g.pitch, viewYaw: g.viewYaw, orbit: g.orbit }
    else if (this.priorView) {
      Object.assign(g, this.priorView)
      this.priorView = undefined
    }
    this.photo = !this.photo
    this.keys.clear()
    if (this.photo) this.club.open(g)
    else this.club.close()
    this.zoom = 1
    this.arm.reset()
    this.hudNode.hidden = this.photo
    if (!this.paused) this.audio.update(0, g.time, 0, false, false, 0, false, this.photo)
  }
  pause() {
    if (this.paused) return
    if (this.establishing > 0) this.endIntro()
    this.paused = true
    if (this.sim.plan.cinema.watching) {
      this.sim.plan.cinema.leave()
      this.audio.endTape()
    }
    this.release()
    if (this.hud.map) {
      this.hud.book.close()
      this.audio.endTape()
    }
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
    this.legends.hud(this.sim, this.hud.map)
  }
  private swimView() {
    const g = this.sim,
      cam = this.view.camera
    const weight = g.life.aquatics.dive
    if (!weight) return
    if (weight === 1) return aquaticCamera(g, cam, this.hero)
    const field = cam.fov,
      near = cam.near
    this.shoreEye.copy(cam.position)
    this.shoreAim.copy(cam.quaternion)
    aquaticCamera(g, cam, this.hero)
    cam.position.lerp(this.shoreEye, 1 - weight)
    cam.quaternion.slerp(this.shoreAim, 1 - weight)
    cam.fov = field + weight * (cam.fov - field)
    cam.near = near + weight * (cam.near - near)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  camera(dt: number) {
    const g = this.sim,
      s = g.state,
      act = g.action,
      cam = this.view.camera
    cam.focus = 0
    passingBy.value = 0
    roofed.value = Number(g.life.aquatics.ship.sheltered)
    const lift = g.life.mountain.ride
    if (lift) {
      this.driver.hide()
      this.eyes.reset()
      this.arm.reset()
      this.onFootView = false
      this.hero.root.visible = false
      this.cabins.ride(cam, lift.t, lift.ascending, lift.view, lift.look, lift.pitch)
      return
    }
    if (this.photo) this.club.move(g, this.keys, dt)
    if (g.life.aquatics.ship.aboard) {
      this.driver.hide()
      this.eyes.reset()
      this.arm.reset()
      this.onFootView = this.deckLens.update(g, cam, this.hero.root, this.photo, this.photo ? this.club.lift : 0)
      if (this.photo) this.club.compose(g, cam, this.hero.root)
      return
    }
    this.deckLens.leave()
    this.onFootView =
      !this.photo &&
      this.establishing <= 0 &&
      !g.life.holiday.active &&
      !g.life.legends.active &&
      !g.life.aquatics.boat &&
      atEyeLevel(g)
    if (this.onFootView) {
      this.driver.hide()
      this.hero.root.visible = false
      if (g.life.aquatics.dive < 1) this.eyes.update(cam, g, this.hero.gait)
      this.swimView()
      return
    }
    this.eyes.reset()
    if (this.inCabin) {
      this.hero.root.visible = false
      this.driver.aim(cam, g, this.ride)
      return
    }
    this.driver.hide()
    if (g.life.aquatics.dive === 1 && !this.photo) {
      aquaticCamera(g, cam, this.hero)
      return
    }
    cam.near = 0.065
    passingBy.value = Number(!this.photo)
    const boarding = g.transfer && !g.transfer.approaching ? g.transfer : null
    const car = g.doorCar
    const position = boarding ? boarding.pose(car) : g.player
    const body = vehicleFor(car)
    const pull = boarding && g.traffic?.takeover
    const focus = pull ? smooth(Math.sin(Math.PI * pull.phase)) : 0
    const boost = s.driving ? Math.min(1, Math.abs(g.speed) / 36) : 0
    const yaw = this.lookingBack ? g.car.yaw + Math.PI : g.viewYaw,
      pitch = this.lookingBack ? 0.14 : g.pitch
    const drive = boarding ? smooth(boarding.seat) : s.driving ? 1 : 0
    if (boarding) {
      position.x += (car.x - position.x) * drive
      position.z += (car.z - position.z) * drive
      if (pull && focus) {
        const a = pull.hero(boarding),
          b = pull.driver()
        position.x += ((a.x + b.x) * 0.5 - position.x) * focus
        position.z += ((a.z + b.z) * 0.5 - position.z) * focus
      }
    }
    const aim = this.photo ? 0 : act.aim
    const fighter = !this.photo && !boarding && !s.driving ? g.night.bout?.opponent : undefined
    const span = fighter ? distance(position, fighter) : 0
    const centre = fighter ? Math.min(0.5, 2.45 / Math.max(span, 0.001)) : 0
    const height = s.upstairs ? 5.1 : groundY(position)
    const crossing = g.transfer?.detour && g.transfer.approaching && g.orbit <= 0
    const shoulder =
      this.photo || fighter
        ? 0
        : (1 - drive) * (0.43 + 0.2 * aim - 0.34 * focus) * (crossing ? Math.cos(pitch) : 1)
    // At road speed keep the sight line above the roof. A photograph
    // orbits the body itself so a close view can still include the wheels.
    const pivot = this.photo ? body.height * 0.49 : body.heavy ? body.height + 0.65 : 2.02
    const onFoot = this.photo ? 1 + g.hero.lift : 1.51 + g.hero.lift - Math.min(1, g.hero.lift) * 0.38
    const anchor =
      (1 - drive) * (onFoot + boardRise(g.hero) - 0.64 * g.hero.down) +
      drive * pivot -
      0.07 * act.kick +
      (body.heavy ? 0.14 : -0.43) * focus
    const back =
      (3.41 +
        (fighter ? 0.16 + Math.max(0, span - 1.6) * 0.52 : 0) +
        drive * (2.96 + boost + (body.d - 4.42) * 0.88 + (body.heavy ? 1.79 : 0)) -
        1.58 * aim -
        (body.heavy ? 0.15 : 0.65) * focus) *
      this.zoom
    const eye = this.arm.resolve(
      g.space,
      {
        x: position.x + (fighter ? (fighter.x - position.x) * centre : 0),
        z: position.z + (fighter ? (fighter.z - position.z) * centre : 0),
        y: fighter ? 1.12 - 0.24 * (fighter.down + g.hero.down) : anchor + (this.photo ? this.club.lift : 0),
        floor: +s.upstairs,
        yaw,
        pitch: pitch - (this.photo ? 0 : drive * followRoad(position, yaw)),
        shoulder,
        back,
        vehicle: s.driving || boarding ? car : null,
        follow: s.driving && !boarding && !this.photo && (this.lookingBack || g.orbit <= 0),
      },
      dt
    )
    clearSlope(position, height, eye)
    cam.position.set(eye.x, height + eye.y, eye.z)
    const roll = g.shake * Math.sin(g.time * 51) * 0.14 - g.steer * boost * 0.029
    cam.rotation.set(-eye.pitch + g.shake * Math.cos(g.time * 37) * 0.13 + act.recoil * 0.016, yaw, roll, 'YXZ')
    if (g.life.aquatics.active) cam.fov = 56
    cam.fov += (56 - (fighter ? 6 : 0) + boost * 13 + drive * 6 - aim * 15 - cam.fov) * (1 - Math.exp(-dt * 12.5))
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    act.camera = { x: cam.position.x, y: cam.position.y - height, z: cam.position.z }
    const compressed = !boarding && !s.driving && !this.photo && !fighter
    this.hero.root.visible = back * eye.clearance > (compressed ? 0.96 : 0.67)
    if (compressed && !g.life.active) {
      act.sight.shoulder(g, eye)
      // When a wall shortens the boom inside Ilie's jacket, show the
      // same hands and muzzle as the eye-level camera until he clears it.
      if (!this.hero.root.visible && act.ready && (act.aiming || act.fighting || act.wrench))
        this.onFootView = true
    }
    if (g.life.aquatics.active && !this.photo) return this.swimView()
    if (this.photo) {
      this.club.compose(g, cam, this.hero.root)
      return
    }
    // The first restoration lights eight storeys that are out of frame at
    // the switchboard. Cut back immediately on movement or a look input.
    const reveal = g.plan.reveal
    if (reveal) {
      const t = g.time - reveal.start
      if (
        t >= 4.4 ||
        this.keys.size ||
        this.photo ||
        s.driving ||
        g.transfer ||
        g.plan.panel ||
        g.hero.down ||
        act.aiming ||
        Math.abs(g.viewYaw - reveal.yaw) > 0.003 ||
        Math.abs(g.pitch - reveal.pitch) > 0.003
      ) {
        g.plan.reveal = undefined
      } else {
        const f = smooth(Math.min(t / 3.64, 1))
        cam.position.set(203 + 5.2 * f, 3.54 + 0.16 * f, 59 - 3 * f)
        cam.lookAt(187, 5.9 + 6.8 * f, 51.7 - 1.7 * f)
        cam.fov = 61 + 9 * f
        cam.updateProjectionMatrix()
        this.hero.root.visible = true
      }
    }
    if (g.life.audience !== undefined) {
      const { camera, target, fov } = circusShot(g.life.audience, cam.aspect)
      cam.position.copy(camera)
      cam.lookAt(target.x, target.y, target.z)
      cam.fov = fov
      cam.updateProjectionMatrix()
      this.hero.root.visible = true
    }
    if (!this.photo && g.life.sunday.phase === 'pump' && !this.lookingBack && g.orbit <= 0) {
      // Frame the active rollers and attendant together from the window.
      cam.position.set(-672.54, 1.583, 358.715)
      cam.lookAt(-674.23, 1.34, 357.26)
      cam.fov = 45
      cam.focus = 0
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
    }
    if (!this.photo && (g.life.panel || g.life.shift || g.life.queue)) conversation(g, cam, this.hero.root)
    if (!this.photo && s.stage === 'free' && !g.flowing) valveShot(g, cam, this.hero.root)
    if (!this.photo) activityCamera(g, cam, this.hero)
    if (!this.photo) this.legends.camera(g, cam, this.hero, dt)
    if (g.life.concert) concertShot(g.life.concert, cam, this.hero)
    if (g.life.panel === 'concert' || g.life.panel === 'review') concertLobby(cam, this.hero)
    if (g.plan.cinema.watching) {
      screeningShot(g, cam)
      this.hero.root.visible = true
    }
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
    const seated = s.driving && (!t || t.braking)
    const seat = seated ? 1 : (t?.seat ?? 0)
    // Animate the other character first so the grip can follow the actual
    // shoulder bones, including different builds and the taller truck cab.
    const pull = g.traffic?.takeover
    const nearby = g.availableCar
    const close = pull?.car ?? (nearby && nearby !== g.dacia && !nearby.reserved ? nearby : null)
    const coast = atSea(g.player)
    const period = !!g.life.quick || coast || g.life.winter > 0.5
    this.view.scene.userData.vehicles1989 = !!g.life.quick
    const driver = g.traffic
      ? this.streets(
          g.time,
          g.player,
          g.traffic,
          g.cargo,
          close,
          g.life.family.active || g.life.audience !== undefined,
          period,
          period && !coast
        )
      : undefined
    const car = g.doorCar
    const p =
      t && !t.approaching
        ? pull
          ? pull.hero(t)
          : t.pose(car)
        : seated
          ? behindWheel(car)
          : { ...s.hero, y: 0.009 + boardRise(s.hero) }
    const sink = (1 - seat) * g.hero.sink + seat * car.sink
    this.hero.root.position.set(p.x, (s.upstairs ? 5.1 : groundY(p)) + p.y + g.hero.lift - sink, p.z)
    this.hero.root.rotation.set(seat * followRoad(p, p.yaw), p.yaw, g.hero.fall?.roll ?? 0, 'YXZ')
    const guest = this.legends.hero(g) ?? this.sailor.pose(g)
    if (guest) {
      const { x, y, z, yaw } = guest.pose
      this.hero.root.position.set(x, groundY(guest.pose) + y, z)
      this.hero.root.rotation.set(0, yaw, 0)
    }
    const { aquatics } = g.life
    const aquatic = aquatics.active && !aquatics.ship.aboard ? waterPosture(this.hero.root, g) : undefined
    const fitting = g.life.panel === 'clothes'
    this.hero.animate(
      g.time + g.life.legends.time + (fitting ? g.life.panelTime : 0),
      guest ? (guest.speed ?? 0) : !fitting && g.hero.active ? g.hero.speed : 0,
      g.flowing && s.upstairs && g.speed < 0.08 && !a.aiming && !a.wrench,
      s.stage === 'load' && !seat && (!t || t.approaching) && !a.wrench && !a.sidearm,
      g.hero.reaction,
      {
        jump: a.hop,
        beachKick: g.life.beach.kick,
        immersion: (1 - seat) * g.hero.immersion,
        punch: a.punch,
        fighting: a.fighting,
        ring: !!g.night.bout,
        ringTarget: g.night.bout
          ? {
              gap: distance(g.hero, g.night.bout.opponent),
              guard: g.night.bout.guard,
              seed: [6, 5, 4][g.night.bout.round],
            }
          : undefined,
        task: g.life.task ?? (g.life.queue && g.hero.speed < 0.25 ? 'queue' : undefined),
        plate: !a.wrench && !a.sidearm && (g.life.plate >= 0 || (g.life.home.flat && g.pocket.book.packed)),
        bag:
          !a.wrench &&
          !a.sidearm &&
          (!!g.life.queue ||
            (g.life.currentLot === 'line' &&
              !g.life.home.flat &&
              !g.life.holding &&
              (g.pocket.count > 0 || g.pocket.book.empties > 0))),
        taskPhase: g.life.phase,
        audience: g.life.audience !== undefined,
        clapping: (g.life.audience ?? 0) >= circus.duration - 3,
        hardHat: !!g.life.shift,
        indoors: g.life.indoors || s.upstairs,
        wardrobe: aquatic ? 'vacanta' : g.life.wardrobe,
        cargo: g.life.mountain.cargo,
        ...aquatic,
        combo: a.combo,
        heavy: a.heavy,
        guard: a.guard,
        wrench: a.wrench,
        signal: a.signal,
        signalAim: a.holdAim,
        signalReload: a.signalReload,
        hunting: a.carrying,
        nock: a.bow.wait / bowInfo.recharge,
        riposte: a.riposte,
        dodge: a.dodge,
        dodgeSide: -Math.sin(a.dodgeYaw - p.yaw),
        dodgeForward: Math.cos(a.dodgeYaw - p.yaw),
        landing: a.kick,
        weapon: a.weapon,
        recharge: a.reload / a.info.recharge,
        aim: a.aim,
        fire: a.recoil,
        down: g.hero.down,
        seat,
        side: t?.side ?? -1,
        vehicle: car.style,
        steer: g.steer,
        takeover: pull,
        driver,
        doorPhase: t && !t.approaching ? t.t : undefined,
        doorAngle: t ? t.opening * 1.152 : 0,
        pitch: g.pitch,
        forward: g.hero.longitudinal,
        strafe: Math.cos(p.yaw) * g.hero.velocity.x - Math.sin(p.yaw) * g.hero.velocity.y,
        ...guest?.action,
      }
    )
    const drawCar = (model: ReturnType<typeof makeCar>, car: Actor) => {
      const selected = car === g.car
      if (selected) this.ride = model
      const occupied = (selected && s.driving) || car === close
      model.root.visible = distance(car, g.player) < 165 && !s.upstairs
      if (!model.root.visible) return
      sitOnRoad(model.root, car, -car.sink)
      followChassis(model.root, selected ? g.motor.chassis : undefined)
      const door = car === g.doorCar ? (t ?? g.plan.cab.transfer) : null
      model.animate(
        g.time,
        car.longitudinal,
        selected ? g.steer : 0,
        (selected && g.braking && s.driving) || (car === close && !!t?.braking),
        car.damage,
        occupied,
        door?.opening ?? 0
      )
      const stage = selected && g.life.mountain.rally
      model.cockpit(
        selected && this.inCabin,
        car.longitudinal,
        g.steer,
        g.time,
        g.motor.load,
        car === g.prizeCar && g.pocket.book.passbook === 4 ? g.life.family.portrait : undefined,
        g.life.wardrobe === 'vacanta',
        stage ? stage.seconds + stage.penalty : 0
      )
    }
    drawCar(this.dacia, g.dacia)
    for (const model of this.saloons.values()) model.root.visible = false
    g.traffic?.roadVehicles.forEach((car, index) => {
      if ((!car.reserved && car !== close) || !car.active) return
      // The awarded 1300 borrows a traffic slot. Keep its rack and
      // registration on the family car when the slot goes back to work.
      const key = car === g.prizeCar ? -1 : index
      let model = this.saloons.get(key)
      if (!model) {
        model =
          car === g.prizeCar
            ? makePrizeCar()
            : car.kind === 'van'
              ? makePatrolVan()
              : g.traffic!.patrolType(car)
                ? makeCruiser(true)
                : makeCar('dacia', car.style)
        this.saloons.set(key, model)
        this.view.scene.add(model.root)
      }
      drawCar(model, car)
    })
    this.house(g.time, s.stage, s.hacked, g.cast, s.upstairs, s.supply, g.flowing)
  }
  playAudio(dt: number) {
    const g = this.sim,
      s = g.state
    const metro = g.life.metro
    if (metro) {
      this.audio.update(dt, g.time + metro.time, metro.walk, false, false, 0, false, metro.peek, {
        player: metro.person,
        yaw: g.viewYaw,
        indoors: true,
        metro: metro.audio,
        portable: g.life.broadcast,
      })
      return
    }
    const cinema = g.plan.cinema
    if (cinema.audio !== undefined) {
      if (cinema.audio) this.audio.activity('tape', cinema.audio)
      else this.audio.endTape()
      cinema.audio = undefined
    }
    for (const id of g.plan.sounds) {
      this.audio.activity(id, g.plan.panel?.kind === 'cache' ? g.plan.panel.tape.n : undefined)
      if (id === 'tape' && this.archive.radio) this.audio.pirate(true, true)
    }
    g.plan.sounds.length = 0
    const wall = g.roadblock
    if (wall && this.lastBlock !== wall.started && this.audio.roadblock(wall.side)) this.lastBlock = wall.started
    // Mama only calls once the banner is down and her subtitle is up.
    const speaking = g.lineEnd > g.time && g.winEnd <= g.time
    this.audio.update(
      dt,
      g.time,
      g.speed,
      s.driving,
      g.skid,
      s.stars,
      g.flowing && distance(g.player, sites.desk) < 28,
      false,
      {
        player: g.player,
        legends: g,
        venue: g.night.active,
        hacked: s.hacked,
        places: soundPlaces,
        feast: g.pocket.book.ignat,
        flat: g.life.home.flat,
        tv: g.life.home.power,
        wireless: g.life.home.listening,
        atWireless: g.life.panel === 'wireless',
        tvSignal: g.life.home.signal,
        tvHour: g.life.hour,
        blackout: g.life.home.blackout,
        portable: g.life.broadcast,
        shift: g.life.shift,
        concert: g.life.concert,
        peco: g.life.sunday.sound,
        family: g.life.family.sound,
        keyReturned: g.pocket.book.hotelKey === 2,
        waterSport: g.life.aquatics.audio,
        ship: g.life.aquatics.ship.audible,
        mountain: {
          rally: g.life.mountain.rally,
          ride: g.life.mountain.ride,
          grade: g.motor.grade,
          gear: g.motor.gear,
          game: g.life.mountain.game,
        },
        beach: !!g.life.holiday.match,
        disc: g.life.holiday.disc,
        dedication: g.life.holiday.dedication,
        line: speaking ? g.dialogue : undefined,
        counter: g.life.form?.text,
        snow: g.life.winter > 0.53,
        rain: rainfall(g),
        speaker: g.life.form?.speaker ?? (speaking ? g.dialogue.split('|', 1)[0] : undefined),
        yaw: g.viewYaw,
        vehicle: s.style,
        load: g.motor.load,
        chassis: s.driving ? g.motor.chassis : undefined,
        surface: g.wading > 0 ? { water: 1, pan: 0 } : roadSound(g.player, s.style, s.driving),
        cabin: this.inCabin,
        open: g.life.convertible.open,
        fires: this.city.fires,
        traffic: g.traffic?.engines,
        patrols: g.traffic?.dispatch.units,
        siren: g.siren,
        searching: g.searching,
        pedestrians: g.space.actors,
        integrity: s.integrity,
        wreck: s.driving ? wreckOf(g.car) : undefined,
        indoors: g.life.indoors || s.upstairs || inLobby(g.player),
        liberated: s.stage === 'free',
        stage: s.stage,
        airborne: g.action.airborne,
        gait: footPhase(this.hero.gait),
        intro: this.establishing > 0,
        dialogue:
          !!g.life.form?.speaker || g.lineEnd > g.time || g.tuning >= 0 || (g.receipt?.until ?? 0) > g.time,
        aircraft: g.air.active ? g.air : undefined,
      }
    )
  }
  draw(dt: number, posed = false) {
    const g = this.sim,
      s = g.state
    const train = g.life.metro
    if (train) {
      passingBy.value = 0
      this.station ??= undergroundView()
      if (this.photo) this.club.move(g, this.keys, dt)
      const scene = this.station.show(train, this.view.camera)
      if (this.photo) this.club.compose(g, this.view.camera, this.hero.root)
      else this.drawHud()
      this.view.interior(scene, train.time, g.hero.hp, this.photo ? this.club.settings : undefined)
      if (this.photo) this.club.capture(g, this.view.renderer.domElement)
      this.arm.reset()
      return
    }
    if (!posed) this.actors()
    const room = this.legends.room(g, this.view.camera, this.hero, posed ? 0 : dt)
    if (room) {
      this.onFootView = false
      passingBy.value = 0
      this.driver.hide()
      this.eyes.reset()
      this.arm.reset()
      this.drawHud()
      return this.view.interior(room, g.time + g.life.legends.time, g.hero.hp)
    }
    const table = this.masa.room(g, this.view.camera, posed ? 0 : dt)
    if (table) {
      this.onFootView = false
      passingBy.value = 0
      this.driver.hide()
      this.eyes.reset()
      this.arm.reset()
      this.drawHud()
      this.view.interior(table, g.life.pile.scene!.time, g.hero.hp)
      return this.masa.capture(g, this.view.renderer.domElement)
    }
    const family = g.life.family
    if (family.active) {
      this.onFootView = false
      passingBy.value = 0
      this.driver.hide()
      this.eyes.reset()
      if (!this.familyScene) {
        this.familyScene = familyScene(this.view.scene, this.hudNode)
        this.breath.add(this.familyScene.father, 89)
      }
      this.familyScene.show(g, this.view.camera, this.hero, this.ride)
    } else {
      this.familyScene?.hide()
      // Every view reads the shake from the simulation, which must keep its own.
      const { shake } = g
      if (calm.matches) g.shake = 0
      this.camera(dt)
      g.shake = shake
      if (calm.matches) this.jolt.rest()
      else {
        this.jolt.update(g, dt)
        this.jolt.apply(this.view.camera)
      }
    }
    if (this.onFootView) this.hands ??= firstPersonHands(this.view.scene)
    this.hands?.update(g, this.view.camera, this.onFootView, dt, this.hero.gait)
    this.city.transit(this.view.camera, g.life.moving)
    this.city.peco(g.life.sunday.litres)
    if (g.life.moving?.kind === 'bus') this.hero.root.visible = false
    const live = ['gate', 'lift', 'desk'].includes(s.stage)
    const hour = family.active ? 16.15 : g.life.hour
    const summer = Math.max(seaAir(g.player.x, g.player.z), 0.87 * passSummer(g.player.x, g.player.z))
    const evening = twilight(hour, summer)
    const dusk = family.active
      ? 0
      : live || g.driveMode !== 'Sunset'
        ? 1
        : s.stage === 'hold'
          ? s.signal / holdDuration
          : g.life.quick || g.life.home.flat
            ? evening
            : 0
    this.view.light(dusk, family.active || g.life.quick || g.life.home.flat ? hour : 16.29, g.life.winter, summer)
    this.city.update(
      g.time,
      s.supply === 'city',
      live || s.stage === 'hold',
      dusk,
      this.view.camera,
      this.archive.done.has('press'),
      this.archive.done.has('anexa-zero'),
      g.space.scenery.broken,
      g.life.hour,
      g.life.audience
    )
    this.underground.update(
      g.time,
      g.player,
      this.archive.done,
      g.plan.ride?.id ?? g.plan.panel?.kind ?? null,
      dusk
    )
    this.block.update(g.time, g.player, this.archive.done.has('power'), dusk)
    this.queues.update(g)
    this.fares(g)
    this.pace(g)
    this.roadTrials(g)
    this.checkpoints(g)
    this.venues(g)
    this.districts(g, dusk)
    this.litoral(this.view.camera, g.time + g.life.holiday.time, dusk)
    if (this.range.update(g, this.view.camera, this.detail)) this.view.warm()
    this.cabins.update(g, this.view.camera, this.detail)
    if (this.borgo.update(g, this.view.camera, this.detail)) this.view.warm()
    this.resort(g, this.view.camera, this.hero, this.detail)
    if (this.legends.update(g, this.view.camera, this.detail, dusk)) this.view.warm()
    this.breath.update(g, this.view.camera, this.photo ? 0 : dt)
    this.pigeons(g, this.view.camera)
    this.bears(g, this.view.camera)
    this.arrows(g)
    this.rumours(g)
    this.cinema(g)
    this.debris(g.space.scenery, g.time, this.view.camera)
    this.fx(g)
    this.impacts(g, this.view.camera, this.onFootView ? this.hands?.emitter : undefined)
    const broadcast = this.transmission
    if (this.establishing > 0) document.getElementById('intro')!.classList.toggle('onAir', !!broadcast)
    this.hudNode.classList.toggle('cutaway', !!broadcast?.ending)
    if (!this.photo && this.establishing <= 0 && !broadcast) this.drawHud()
    this.view.render(
      g,
      this.city.fires,
      this.climate(g),
      this.inCabin ? this.driver.rear : undefined,
      broadcast,
      this.photo
        ? this.club.settings
        : family.active
          ? { exposure: 1, stock: family.stock, aperture: 14 }
          : undefined,
      this.onFootView && this.hands ? { body: this.hero.root, arms: this.hands.root } : undefined
    )
    if (this.photo) this.club.capture(g, this.view.renderer.domElement)
    if (family.active) this.familyScene?.capture(family, this.view.renderer.domElement)
  }
  frame = (now: number) => {
    requestAnimationFrame(this.frame)
    const elapsed = Math.max(0, (now - this.last) / 1000)
    const dt = Math.min(elapsed, 0.14)
    this.last = now
    if (this.paused || this.hud.map) {
      if (this.repaint) this.draw(tick, true)
      this.repaint = false
      return
    }
    const g = this.sim
    // Cinema is a promise of full detail, and so is a photograph.
    if (this.detail < 2 && !this.photo && !g.plan.panel && this.establishing <= 0) this.sharpness.sample(elapsed)
    const first = this.establishing === introLength
    if (this.establishing > 0) {
      this.hudNode.hidden = true
      document.getElementById('intro')!.hidden = false
      this.establishing -= dt
      if (this.establishing <= 0) this.endIntro()
    }
    if (!this.photo) {
      // Dialogue follows the score even below seven rendered frames per
      // second. Street physics stays paused for the entire portrait.
      if (g.life.family.active && elapsed > dt) g.life.family.tick(elapsed - dt)
      if (g.life.holiday.disc && elapsed > dt) g.life.holiday.tick(this.keys, elapsed - dt)
      const hadPanel = !!g.life.panel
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
      if (g.noticeDue) {
        g.epilogue = false
        g.life.show('aviz')
      }
      if (!hadPanel && g.life.panel) this.release()
      if (!g.plan.panel && !g.life.metro) this.actors()
      this.playAudio(dt)
      if (this.establishing <= 0) achievements.update(g, dt, this.audio)
      if ((!g.testDrive || g.life.quick) && g.time > this.nextSave && this.establishing <= 0 && !g.transfer) {
        g.save(g.state)
        this.nextSave = g.time + 3
      }
      const failed =
        g.life.quick && !storage.saved(outingKey)
          ? 'Outing'
          : !storage.saved(this.saveKey)
            ? 'Story'
            : !storage.saved(archiveKey)
              ? 'Street records'
              : !storage.saved(pocketKey)
                ? 'Wallet'
                : ''
      if (failed && !this.warned && !g.plan.panel && this.establishing <= 0) {
        this.warned = true
        g.notice(failed + ' saved for this session only', 6)
      } else if (!failed) this.warned = false
    }
    // The street stands still behind a plan panel. Only a resized window wipes it.
    if (g.plan.panel && !this.repaint) this.drawHud()
    else {
      this.repaint = false
      const share = this.photo ? 1 : this.sharpness.share
      if (share !== this.share) this.view.resize(undefined, (this.share = share))
      this.draw(dt, !this.photo)
    }
    if (first) this.audio.ident()
    // The plaza birds can take flight during the camera pass. Dispatch
    // their wingbeats with the events from this same physics frame.
    if (!this.photo)
      for (const ev of g.events) {
        if (ev.type === 'beam' || ev.type === 'debris') continue
        const at = ev.type === 'crash' ? ev : ev.at
        const d = distance(at, g.player)
        const right = forward(g.viewYaw - Math.PI / 2, 1)
        const pan = ((at.x - g.player.x) * right.x + (at.z - g.player.z) * right.z) / Math.max(1, d)
        if (ev.type === 'crash') this.audio.crash(ev, pan, d)
        else if (ev.type === 'impact') this.audio.impact(ev.kind, ev.speed, pan, d, ev.broken)
        else this.audio.action(ev.kind, pan, d)
      }
    g.events.length = 0
  }
}

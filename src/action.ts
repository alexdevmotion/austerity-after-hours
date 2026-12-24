import { StreetFocus } from './combat/focus.ts'
import { direction } from './controller/input.ts'
import type { Crash } from './dynamics/contract.ts'
import { hostile, type Actor } from './physics.ts'
import type { Broken } from './scenery.ts'
import { angle, clamp, distance, forward, type Point, type PropKind } from './world.ts'
import type { Simulation } from './simulation.ts'
import { devices, discharge, weapons, type Beam, type Weapon, type Position } from './combat/arsenal.ts'
import { bearing, nearestTarget, reachable } from './combat/footwork.ts'
import { SignalPistol, signalInfo } from './combat/signal.ts'
import { Bow, BearSpray, bowInfo, sprayInfo } from './combat/hunting.ts'
import { inPass } from './carpati.ts'

export type CueKind =
  | 'wings'
  | 'bottles'
  | 'returns'
  | 'serveBall'
  | 'setBall'
  | 'spikeBall'
  | 'sandBall'
  | 'beachPoint'
  | 'pushboat'
  | 'landboat'
  | 'lifeguard'
  | 'buoy'
  | 'jump'
  | 'land'
  | 'swing'
  | 'ironDraw'
  | 'ironSwing'
  | 'ironHit'
  | 'ironGuard'
  | 'patrolAim'
  | 'patrolFire'
  | 'patrolImpact'
  | 'flareDraw'
  | 'flareFire'
  | 'flareBloom'
  | 'flareLoad'
  | 'bearRoar'
  | 'bearSnarl'
  | 'bearSwipe'
  | 'bearHurt'
  | 'bowDraw'
  | 'bowShot'
  | 'arrowHit'
  | 'spray'
  | 'punch'
  | Weapon
  | 'parry'
  | 'block'
  | 'dodge'
  | 'heavy'
  | 'bell'
  | 'switch'
  | 'shock'
  | 'empty'
  | 'charge'
  | 'glass'
  | 'repair'
  | 'hurt'
  | 'doorOpen'
  | 'scuffle'
  | 'doorShut'
export type CueEvent =
  | { type: 'action'; kind: CueKind; at: Point }
  | {
      type: 'impact'
      kind: string
      at: Point
      speed: number
      broken?: PropKind
      dx?: number
      dz?: number
      part?: Broken
    }
  /** Once per blow, and about ten times a second while metal keeps rubbing. */
  | ({ type: 'crash' } & Crash)
  | { type: 'debris'; kind: 'crate' | 'fence'; at: Point; yaw: number; vx: number; vz: number }
  | Beam
export const cellSize = devices.pulse.cells
export const rechargeTime = devices.pulse.recharge
/** Belt slots after the spanner, in order. */
export const holsters = ['signal', 'bow', 'spray'] as const
export type Sidearm = (typeof holsters)[number]
const sidearms = { signal: signalInfo, bow: bowInfo, spray: sprayInfo }
const slot = (ammo: number) => ({ ammo, reload: 0 })
type Result = 'Block' | 'Parry' | 'Dodge' | 'Counter' | 'Heavy' | 'Finish' | 'Guard break' | 'Hit' | 'Sweep'

export class Action {
  weapon: Weapon = 'pulse'
  readonly launcher = new SignalPistol()
  readonly bow = new Bow()
  readonly spray = new BearSpray()
  private holster: Sidearm | undefined
  private get drawn() {
    return !!this.holster
  }
  /** Mountain rescue lends the bow and the spray. Both stay on the pass. */
  get huntingKit() {
    return inPass(this.sim.player)
  }
  /** What is in hand from the last three slots, when free to use it. */
  get sidearm(): Sidearm | undefined {
    const held = this.holster
    const owned = held === 'signal' ? this.sim.pocket.book.signal : this.huntingKit
    return owned &&
      this.ready &&
      !this.sim.night.bout &&
      !this.sim.night.gallery &&
      !this.punch &&
      !this.dodge &&
      !this.guarding
      ? held
      : undefined
  }
  /** The bow or the can stays in hand through a stagger, ready or not. */
  get carrying() {
    const held = this.holster
    if (held !== 'bow' && held !== 'spray') return undefined
    return this.huntingKit && !this.sim.state.driving && !this.punch && !this.dodge && !this.guarding
      ? held
      : undefined
  }
  get signal() {
    return this.sidearm === 'signal'
  }
  get signalReload() {
    const remaining = this.launcher.wait
    return this.signal && remaining <= signalInfo.recharge ? remaining / signalInfo.recharge : 0
  }
  private spanner = false
  private swingingIron = false
  get wrench() {
    const g = this.sim
    return (
      (this.punch ? this.swingingIron : this.spanner && !this.holdAim && !this.tool) &&
      g.pocket.hasSpanner &&
      this.ready &&
      !g.night.bout &&
      !g.night.gallery
    )
  }
  private readonly packs = {
    pulse: slot(cellSize),
    scatter: slot(devices.scatter.cells),
    arc: slot(devices.arc.cells),
  }
  private guarding = false
  private guardPressed?: number
  private heldFists = false
  private parryUntil = 0
  private nextParry = 0
  private counterUntil = 0
  private nextDodge = 0
  private sequenceUntil = 0
  private stanceUntil = 0
  private connected = false
  private buffered?: { heavy: boolean; expires: number }
  private counter = false
  private swingTime = 0
  private opponent: Actor | null = null
  readonly sight = new StreetFocus()
  frameOpponent(keys: ReadonlySet<string>, dt: number) {
    this.sight.step(this.sim, keys, this.guarding, dt)
  }
  feedback: { result: Result; until: number; at: Position } | null = null
  showBeltUntil = 0
  get info() {
    const { sidearm } = this
    return sidearm ? sidearms[sidearm] : devices[this.weapon]
  }
  get ammo() {
    const { sidearm } = this
    if (sidearm === 'bow') return this.bow.wait ? 0 : 1
    if (sidearm === 'spray') return this.spray.charge
    return sidearm ? this.sim.pocket.book.flares : this.packs[this.weapon].ammo
  }
  get reload() {
    const { sidearm } = this
    if (sidearm === 'bow') return this.bow.wait
    if (sidearm === 'spray') return this.spray.refill
    return sidearm ? Math.min(signalInfo.recharge, this.launcher.wait) : this.packs[this.weapon].reload
  }
  get fighting() {
    return (
      this.ready &&
      !this.aiming &&
      (this.stanceUntil > this.sim.time || this.guarding || !!this.sim.night.bout || !!this.sight.marked)
    )
  }
  get riposte() {
    return this.counterUntil > this.sim.time
  }
  get evading() {
    return this.dodge > 0.035 && this.dodge < 0.84
  }
  get locked() {
    return this.opponent
  }
  get slot() {
    if (this.holster) return 5 + holsters.indexOf(this.holster)
    return this.wrench ? weapons.length + 1 : this.tool || this.holdAim ? weapons.indexOf(this.weapon) + 1 : 0
  }
  combo: 1 | 2 | 3 = 1
  heavy = false
  guard = 0
  dodge = 0
  dodgeYaw = 0
  focusYaw: number | null = null
  focusDistance = Infinity
  heightSpeed = 0
  airborne = false
  flight = 0
  punch = 0
  aim = 0
  recoil = 0
  recovery = 0
  hitTime = 0
  nextShot = 0
  nextSwing = 0
  flash = 0
  kick = 0
  tool = false
  holdAim = false
  firing = false
  hitConfirm = 0
  camera: Position | null = null
  constructor(readonly sim: Simulation) {}
  get ready() {
    return this.enabled && !this.sim.hero.stunned
  }
  get enabled() {
    const g = this.sim
    return (
      !g.state.driving &&
      !g.transfer &&
      !g.plan.panel &&
      !g.life.active &&
      g.tuning < 0 &&
      !g.hero.down &&
      !g.hero.fall &&
      g.hero.hp > 0 &&
      !g.plan.cinema.watching
    )
  }
  get primaryFires() {
    return !this.sim.night.bout && !this.guarding && (this.tool || this.holdAim || this.drawn)
  }
  get aiming() {
    return (
      this.ready &&
      !this.sim.night.bout &&
      !this.guarding &&
      !this.punch &&
      !this.dodge &&
      (this.tool || this.holdAim || this.drawn || this.recoil > 0.15)
    )
  }
  get hop() {
    return this.airborne ? clamp(this.flight / 0.8, 0.01, 0.99) : 0
  }
  clear() {
    this.sight.clear()
    this.releaseInputs()
  }
  private releaseInputs() {
    this.guardPressed = undefined
    this.holdAim = this.firing = this.heldFists = this.guarding = false
    this.buffered = undefined
    this.parryUntil = 0
  }
  ground() {
    this.heightSpeed = this.flight = this.punch = this.aim = this.recoil = this.kick = 0
    this.holster = undefined
    this.spanner = this.swingingIron = this.tool = this.airborne = this.connected = false
    this.guard = this.dodge = this.stanceUntil = this.counterUntil = this.sequenceUntil = 0
    this.opponent = this.feedback = null
    this.focusYaw = null
    this.focusDistance = Infinity
    this.sim.hero.lift = 0
    this.clear()
  }
  jump() {
    if (
      !this.ready ||
      this.sim.hero.fall ||
      this.airborne ||
      this.punch ||
      this.dodge ||
      this.guarding ||
      this.recovery > 0
    )
      return
    this.airborne = true
    this.flight = 0
    this.heightSpeed = 5.82
    this.sim.sound('jump')
  }
  vertical(dt: number) {
    const g = this.sim,
      h = g.hero
    if (!h.active || (!this.airborne && h.lift === 0)) return
    const support = g.space.support(h, h.lift)
    if (!this.airborne && h.lift - support <= 0.19) {
      h.lift = support
      return
    }
    if (!this.airborne && support < h.lift - 0.01) {
      this.airborne = true
      this.flight = 0.4
    }
    if (!this.airborne) return
    this.flight += dt
    this.heightSpeed -= 14.55 * dt
    h.lift += this.heightSpeed * dt
    if (h.lift <= support && this.heightSpeed < 0) {
      h.lift = support
      this.kick = clamp(-this.heightSpeed / 6, 0.1, 1)
      this.airborne = false
      this.heightSpeed = 0
      this.recovery = 0.13
      g.sound('land')
    }
  }
  toggle() {
    this.equip(this.tool || this.spanner || this.drawn ? 0 : weapons.indexOf(this.weapon) + 1)
  }
  equip(index: number) {
    if (!this.ready || index < 0 || index > 7 || !Number.isInteger(index)) return
    if (index && this.sim.night.bout) {
      this.sim.notice('Fists only   /   X to leave the ring', 1.5)
      return
    }
    const iron = index === weapons.length + 1
    const sidearm = holsters[index - 5]
    const signal = sidearm === 'signal'
    if ((iron || sidearm) && this.sim.night.gallery) {
      this.sim.notice('Sound check   /   2 · 3 · 4   Use the emitters', 1.8)
      return
    }
    if (iron && !this.sim.pocket.hasSpanner) {
      this.sim.notice('Spanner   /   Finish a perfect shift or visit Tehnometal at Universitate', 3.3)
      return
    }
    if (signal && !this.sim.pocket.book.signal) {
      this.sim.notice('Signal pistol   /   Take a patrol car or visit Tehnometal', 3.3)
      return
    }
    if (sidearm && !signal && !this.huntingKit) {
      this.sim.notice('Bow and bear spray   /   Only on the Transfăgărășan', 3.3)
      return
    }
    const tool = !!index && !iron && !sidearm
    const next = tool ? weapons[index - 1] : this.weapon
    // The emitters use residual zoom to blend the wrist back to idle.
    // The signal pistol has a separate holster, so it leaves no wrist pose.
    if (this.drawn && !sidearm && !tool) this.aim = 0
    if (this.holster !== sidearm) this.sim.sound(sidearm === 'bow' ? 'bowDraw' : 'flareDraw')
    else if (this.spanner !== iron) this.sim.sound('ironDraw')
    else if (this.weapon !== next || this.tool !== tool) this.sim.sound('switch')
    this.weapon = next
    this.tool = tool
    this.spanner = iron
    this.holster = sidearm
    this.showBeltUntil = this.sim.time + 2.65
    this.recoil = 0
    this.releaseInputs()
  }
  cycle(direction: number) {
    if (!direction) return
    let slot = this.slot
    do {
      slot = (slot + Math.sign(direction) + 8) % 8
    } while (
      (slot === 4 && !this.sim.pocket.hasSpanner) ||
      (slot === 5 && !this.sim.pocket.book.signal) ||
      (slot > 5 && !this.huntingKit) ||
      (slot >= 4 && this.sim.night.gallery)
    )
    this.equip(slot)
  }
  charge() {
    if (this.drawn) {
      if (this.holster === 'spray') this.spray.shake(this.sim)
      else if (this.ready && !this.reload && this.holster === 'signal')
        this.sim.notice(
          this.ammo ? 'Single shot   /   Loads automatically' : 'Find flares at Tehnometal or in a patrol car',
          2.8
        )
      return
    }
    if (this.ready && this.ammo < this.info.cells && !this.reload) {
      this.packs[this.weapon].reload = this.info.recharge
      this.sim.sound('charge')
    }
  }
  block(held: boolean) {
    const g = this.sim
    if (!held || !this.enabled) {
      this.guardPressed = undefined
      this.guarding = false
      this.parryUntil = 0
      return
    }
    if (this.guarding) return
    // Keep a held guard through the landing/recovery. The parry window
    // belongs to the physical press, even if the hands can't rise yet.
    const pressed = (this.guardPressed ??= g.time)
    if (!this.ready || this.airborne || this.dodge) return
    this.guardPressed = undefined
    this.guarding = true
    this.buffered = undefined
    this.stanceUntil = g.time + 1.25
    if (pressed >= this.nextParry && pressed + 0.23 > g.time && (!this.punch || this.punch > 0.66)) {
      this.parryUntil = pressed + 0.23
      this.nextParry = pressed + 0.41
      this.punch = 0
    }
    this.track(nearestTarget(g, 4.7, true))
  }
  evade(keys: ReadonlySet<string>) {
    const g = this.sim
    if (!this.ready || this.airborne || g.time < this.nextDodge || (this.punch && this.punch < 0.46)) return
    this.nextDodge = g.time + 0.63
    this.stanceUntil = g.time + 1.3
    this.buffered = undefined
    this.punch = 0
    this.dodge = 0.001
    const { x, z } = direction(keys)
    this.track(nearestTarget(g, 4.5, true))
    this.dodgeYaw = x || z ? g.viewYaw - Math.atan2(x, z) : (this.focusYaw ?? g.viewYaw) + Math.PI
    g.sound('dodge')
  }
  press() {
    this.firing = true
    this.heldFists = !(this.tool || this.holdAim || this.drawn) || !!this.sim.night.bout
    this.attack()
  }
  attack(heavy = false) {
    const g = this.sim
    if (!this.ready || this.dodge || (g.night.bout && !g.night.bout.live)) return
    if (!heavy && this.primaryFires) {
      // The emergency pistol fires once per squeeze, including a hip shot.
      if (this.drawn) {
        this.firing = false
        if (!this.sidearm) return
      }
      if (g.time < this.nextShot || this.reload || this.punch) return
      if (this.sidearm) {
        const device = this.holster === 'bow' ? this.bow : this.holster === 'spray' ? this.spray : this.launcher
        if (!device.fire(g, this.camera)) return
        this.nextShot = g.time + 0.23
        this.flash = this.signal ? 0.15 : 0
        this.recoil = 1
        g.hero.yaw = g.viewYaw
        return
      }
      if (!this.ammo) {
        g.sound('empty')
        this.charge()
        return
      }
      this.packs[this.weapon].ammo--
      this.nextShot = g.time + devices[this.weapon].delay
      this.flash = this.weapon === 'scatter' ? 0.15 : 0.092
      this.recoil = 1
      g.hero.yaw = g.viewYaw
      discharge(g, this.weapon, this.camera)
      if (!this.ammo) this.charge()
    } else if (!this.airborne) {
      if (this.punch || g.time < this.nextSwing) {
        this.buffered = { heavy, expires: g.time + 0.34 }
        return
      }
      this.begin(heavy)
    }
  }
  private track(target: Actor | null) {
    this.opponent = target
    this.focusYaw = target ? bearing(this.sim.hero, target) : null
    this.focusDistance = target ? distance(this.sim.hero, target) : Infinity
  }
  private begin(heavy: boolean) {
    const g = this.sim
    this.counter = this.riposte
    this.counterUntil = 0
    this.combo = this.connected && g.time < this.sequenceUntil && this.combo !== 3 ? (this.combo === 1 ? 2 : 3) : 1
    this.heavy = heavy || this.counter
    this.connected = false
    this.buffered = undefined
    // The blow belongs to the hand that started it, even if a different
    // slot is selected before the contact frame.
    this.swingingIron = this.wrench
    this.punch = 0.001
    this.swingTime = this.swingingIron
      ? this.counter
        ? 0.41
        : this.heavy
          ? 0.67
          : [0, 0.46, 0.44, 0.56][this.combo]
      : this.counter
        ? 0.38
        : this.heavy
          ? 0.54
          : [0, 0.35, 0.33, 0.47][this.combo]
    this.nextSwing = g.time + this.swingTime + (this.heavy || this.combo === 3 ? 0.11 : 0)
    this.stanceUntil = g.time + 1.65
    this.track(nearestTarget(g, this.heavy ? 3.2 : 2.76))
    g.sound(this.swingingIron ? 'ironSwing' : 'swing')
  }
  private tell(result: Result, target: Point, height = 1.3) {
    this.feedback = { result, until: this.sim.time + 0.59, at: { x: target.x, y: height, z: target.z } }
  }
  /** Intercept only melee blows. Dodging cannot negate a vehicle collision. */
  defend(loss: number, source: Actor) {
    const g = this.sim,
      h = g.hero
    if (!h.active || !h.hp || h.fall || h.down || h.floor !== source.floor) return
    if (this.evading) {
      this.tell('Dodge', h)
      this.counterUntil = g.time + 0.54
      g.pressure = Math.max(0, g.pressure - 0.12)
      return
    }
    const facing = Math.abs(angle(bearing(h, source) - h.yaw)) < 1.99
    if (this.guarding && !this.punch && !this.dodge && !h.stunned && facing) {
      this.track(source)
      const perfect = this.parryUntil > g.time
      this.tell(perfect ? 'Parry' : 'Block', source)
      g.sound(this.wrench ? 'ironGuard' : perfect ? 'parry' : 'block')
      g.shake = Math.max(g.shake, perfect ? 0.065 : 0.032)
      if (perfect) {
        this.parryUntil = this.nextSwing = 0
        this.counterUntil = g.time + 0.9
        source.punch = 0
        source.reaction = 1
        source.stunned = 1.06
        source.shove(source.x - h.x, source.z - h.z, 1.54)
        g.pressure = Math.max(0, g.pressure - 0.3)
        g.onFeat?.('parry')
      } else {
        h.shove(h.x - source.x, h.z - source.z, 1.48)
        if (g.time >= this.hitTime) {
          this.hitTime = g.time + 0.24
          g.state.health = h.hp = Math.max(1, h.hp - Math.ceil(loss * 0.16))
        }
      }
      return
    }
    this.hurt(loss, source)
  }
  shock(target: Actor, dx: number, dz: number, damage: number, force: number, at: Point) {
    const g = this.sim
    if (target.dead || (target.kind === 'wall' && !target.scenery)) return
    target.reaction = 1
    target.stunned = target.person ? 0.48 : 1.75
    if (target.person) {
      const sparring = g.night.bout?.opponent === target
      target.injure(damage)
      target.panic = 4.5
      target.punch = 0
      if (!target.hp) target.fallen = 0.3
      if (target.kind === 'bear') {
        g.sound('bearHurt', target)
        g.bears.provoke(target, g.time)
      } else if (!target.floor && !sparring) g.heat(Math.max(target.kind === 'inspector' ? 3 : 2, g.state.stars))
      target.shove(dx, dz, force)
      if (target.kind === 'inspector') g.pressure = Math.max(0, g.pressure - (target.hp ? 0.12 : 0.36))
    } else if (target.motor) {
      g.damageVehicle(target, at, damage / 200)
      target.shove(dx, dz, force * 0.17)
      if (target !== g.car) g.heat(Math.max(target.kind === 'van' ? 3 : 1, g.state.stars))
    } else if (target.prop) {
      target.shove(dx, dz, force * 1.7)
      g.damageProp(target, force * 1.7)
    } else if (target.scenery) {
      g.strikeProp(target, at, dx, dz, force > 4 ? 2.5 : 1)
      this.hitConfirm = 0.16
    }
    if (target.person || target.motor) this.hitConfirm = 0.22
    if (!g.state.upstairs && !g.night.bout) g.panic(at, 8)
  }
  private strike() {
    const g = this.sim,
      h = g.hero
    const iron = this.wrench
    const reach = (this.heavy || this.combo === 3 ? 2.17 : 1.94) + (iron ? 0.31 : 0)
    const best = this.opponent && reachable(g, this.opponent, reach) ? this.opponent : nearestTarget(g, reach)
    const powerful = this.heavy || this.combo === 3
    if (best && g.firstPerson && !g.night.bout && Math.abs(angle(bearing(h, best) - g.viewYaw)) > 0.76) return
    if (!best) {
      if (g.night.bout) return
      const axis = forward(g.viewYaw, (powerful ? 1.79 : 1.55) + (iron ? 0.31 : 0))
      for (const height of [1.1, 0.48]) {
        const y = h.lift + height
        const hit = g.space.trace(
          { x: h.x, y, z: h.z },
          { x: h.x + axis.x, y, z: h.z + axis.z },
          h.floor,
          (a) => a === h,
          0.16
        )
        if (!hit.actor) continue
        if (hit.actor.scenery) {
          g.sound(iron ? 'ironHit' : powerful ? 'heavy' : 'punch', hit)
          this.shock(hit.actor, axis.x, axis.z, 45, (powerful ? 5.8 : 3.8) * (iron ? 1.2 : 1), hit)
          g.shake = Math.max(g.shake, 0.05)
        }
        break
      }
      return
    }
    const bout = g.night.bout
    if (bout && !bout.live) return
    if (bout?.blocked(this.heavy, this.combo, this.counter)) {
      g.sound('block', best)
      this.tell('Block', best)
      bout.onBlock()
      return
    }
    if (bout && bout.guard > 0.5 && !this.counter) this.tell('Guard break', best)
    else
      this.tell(
        this.counter ? 'Counter' : this.heavy ? (iron ? 'Sweep' : 'Heavy') : this.combo === 3 ? 'Finish' : 'Hit',
        best
      )
    this.connected = best.person
    this.sequenceUntil = g.time + (powerful ? 0 : 0.87)
    this.track(best)
    const damage = bout
      ? bout.landed(this.heavy, this.combo, this.counter)
      : iron
        ? this.counter
          ? 102
          : this.heavy
            ? 93
            : this.combo === 3
              ? 78
              : this.combo === 2
                ? 54
                : 57
        : this.counter
          ? 99
          : this.heavy
            ? 73
            : this.combo === 3
              ? 64
              : this.combo === 2
                ? 32
                : 45
    const force = (powerful ? 6.28 : this.combo === 2 ? 1.77 : 2.35) * (iron ? 1.2 : 1)
    g.sound(iron ? 'ironHit' : powerful ? 'heavy' : 'punch', best)
    this.shock(best, best.x - h.x, best.z - h.z, damage, force, best)
    if (iron && this.heavy && !this.counter) {
      // Only the primary blow can hit a bystander. Each enemy in the
      // arc needs their own clear line through the crowd and street props.
      const yaw = bearing(h, best)
      const targets = g.space.actors.filter(
        (a) => a !== best && hostile(a) && Math.abs(angle(bearing(h, a) - yaw)) <= 1.06 && reachable(g, a, reach)
      )
      targets.sort((a, b) => distance(h, a) - distance(h, b))
      for (const a of targets.slice(0, 2)) this.shock(a, a.x - h.x, a.z - h.z, 53, force * 0.67, a)
    }
    if (bout && (this.heavy || this.combo === 3)) best.stunned = 0.33
    if (this.combo === 3 && best.person) g.onFeat?.('combo')
    g.shake = Math.max(g.shake, powerful ? 0.105 : 0.054)
  }
  hurt(loss: number, src: Point) {
    const g = this.sim,
      h = g.hero
    if (g.time < this.hitTime || h.floor || !h.active) return
    this.buffered = undefined
    this.punch = this.sequenceUntil = 0
    this.connected = false
    this.hitTime = g.time + 0.9
    g.state.health = h.hp = Math.max(0, h.hp - loss)
    h.reaction = 1
    h.stunned = 0.22
    h.shove(h.x - src.x, h.z - src.z, 2.4)
    this.recovery = 0.38
    g.shake = Math.max(g.shake, 0.11)
    g.sound('hurt')
    if (!h.hp) {
      h.fallen = 1.9
      const bear = 'kind' in src && src.kind === 'bear'
      if (bear) g.bears.struck(h)
      if (!g.night.bout) g.notice(bear ? 'Down  /  Salvamont on the way' : 'Down  /  Neighbours on the way', 2)
    }
  }
  update(dt: number) {
    const g = this.sim,
      h = g.hero
    this.hitConfirm = Math.max(0, this.hitConfirm - dt)
    this.recoil = Math.max(0, this.recoil - 5.8 * dt)
    this.kick = Math.max(0, this.kick - 4 * dt)
    this.recovery = Math.max(0, this.recovery - dt)
    this.flash = Math.max(0, this.flash - dt)
    this.launcher.update(g, dt)
    this.bow.update(g, dt)
    this.spray.update(g, dt)
    if (this.holster && this.holster !== 'signal' && !this.huntingKit) {
      this.holster = undefined
      this.aim = 0
    }
    const zoom = this.aiming ? (this.sidearm && !this.holdAim ? 0.18 : 1) : 0
    this.aim += (zoom - this.aim) * (1 - Math.exp(-dt * 17))
    for (const id of weapons) {
      const pack = this.packs[id]
      if (!pack.reload) continue
      pack.reload = Math.max(0, pack.reload - dt)
      if (!pack.reload) pack.ammo = devices[id].cells
    }
    if (this.dodge) {
      this.dodge += dt / 0.36
      if (this.dodge >= 1) this.dodge = 0
    }
    if (this.guardPressed !== undefined) this.block(true)
    const shielding = this.guarding && this.ready && !this.punch && !this.dodge && !this.airborne
    this.guard = clamp(this.guard + (shielding ? 10 : -13) * dt, 0, 1)
    if (this.punch) {
      const prev = this.punch,
        contact = this.heavy ? 0.52 : 0.43
      this.punch += dt / this.swingTime
      if (prev < contact && this.punch >= contact && this.ready) this.strike()
      if (this.punch >= 1) this.punch = 0
    }
    if (this.buffered && (g.time > this.buffered.expires || (g.night.bout && !g.night.bout.live)))
      this.buffered = undefined
    if (this.buffered && this.ready && !this.punch && g.time >= this.nextSwing) this.begin(this.buffered.heavy)
    else if (this.firing && !this.punch && !this.guarding && (this.tool || this.holdAim || this.heldFists)) {
      if (!this.heldFists || g.time >= this.nextSwing) this.attack()
    }
    if (this.punch && this.punch >= (this.heavy ? 0.52 : 0.43)) {
      // Keep the contact bearing until the hand or foot is back in guard.
      this.focusDistance = Infinity
    } else if (this.fighting || this.dodge || this.punch) {
      const target = this.opponent
      if (!this.punch && this.sight.marked && reachable(g, this.sight.marked, 32)) this.track(this.sight.marked)
      else if (target && reachable(g, target, 4.9)) this.track(target)
      else this.track(nearestTarget(g, 4.5, true))
    } else if (this.opponent) this.track(null)
    if (this.feedback && this.feedback.until < g.time) this.feedback = null
    if (!g.night.bout && !h.hp && !h.fallen && h.down > 0) {
      g.recover(true)
      h.hp = 100
    }
    if (!g.night.bout && h.hp > 0 && g.time > this.hitTime + 5) h.hp = Math.min(100, h.hp + 7.5 * dt)
    g.state.health = h.hp
    if (!h.fall) this.vertical(dt)
  }
}

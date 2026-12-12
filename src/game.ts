import { storage } from './storage.ts'
import * as T from 'three'
import { createView } from './atmosphere.ts'
import type { Sound } from './audio.ts'
import { createCity } from './city.ts'
import { createHouse, houseWalls } from './house.ts'
import { effects } from './effects.ts'
import { Hud } from './hud.ts'
import { makeCar, makePerson } from './models.ts'
import { holdDuration, Simulation } from './simulation.ts'
import { createStreets } from './streets.ts'
import { blocked, clamp, distance, forward, offset, pos, sites, street } from './world.ts'

export class Game {
  view = createView(document.querySelector<HTMLCanvasElement>('#world')!)
  city = createCity(this.view.scene)
  house = createHouse(this.view.scene)
  streets = createStreets(this.view.scene)
  hud = new Hud()
  fx = effects(this.view.scene)
  establishing = 0
  hero = makePerson('ilie')
  dacia = makeCar('dacia')
  sim: Simulation
  keys = new Set<string>()
  paused = true
  photo = false
  zoom = 1
  last = 0
  nextSave = 0
  private readonly hudNode = document.querySelector<HTMLElement>('#hud')!
  constructor(
    readonly audio: Sound,
    readonly menu: () => void,
    readonly saveKey: string,
    quality: number
  ) {
    this.quality(quality)
    this.view.scene.add(this.hero.root, this.dacia.root)
    this.sim = this.newRun(storage.getItem(saveKey))
    this.bind()
    requestAnimationFrame(this.frame)
    if (import.meta.env.DEV) Object.assign(window, { game: this })
  }
  newRun(raw: string | null) {
    const g = new Simulation(
      [...this.city.solids, ...houseWalls],
      (event) => this.audio.cue(event),
      (s) => storage.setItem(this.saveKey, JSON.stringify(s)),
      this.streets.reset
    )
    g.load(raw)
    this.establishing = raw ? 0 : 6
    g.lineEnd += this.establishing
    this.nextSave = 3
    return g
  }
  quality(q: number) {
    this.view.resize(q)
  }
  resume(reset: boolean) {
    if (reset) {
      storage.removeItem(this.saveKey)
      this.sim = this.newRun(null)
    }
    this.last = performance.now()
    this.hudNode.hidden = false
    this.paused = false
  }
  endIntro() {
    this.establishing = 0
    this.sim.lineEnd = this.sim.time + 6.6
    document.getElementById('intro')!.hidden = true
    this.hudNode.hidden = false
  }
  pause() {
    if (this.paused) return
    if (this.establishing > 0) this.endIntro()
    this.paused = true
    this.keys.clear()
    this.hud.map = false
    this.photo = false
    this.zoom = 1
    this.hudNode.hidden = true
    this.sim.save(this.sim.state)
    this.audio.update(0, this.sim.time, 0, false, false, 0, false, true)
    this.menu()
  }
  bind() {
    const node = this.view.renderer.domElement
    let dragging = false
    node.addEventListener('pointerdown', (e) => {
      if (this.paused || this.hud.map) return
      node.setPointerCapture(e.pointerId)
      dragging = true
    })
    node.addEventListener('lostpointercapture', () => (dragging = false))
    node.addEventListener('pointermove', (e) => {
      if (!dragging || this.paused || this.hud.map) return
      const g = this.sim
      g.viewYaw -= e.movementX * 0.005
      g.pitch = clamp(g.pitch + e.movementY * 0.004, -0.21, this.photo ? 1.26 : 0.63)
      g.orbit = 1.6
    })
    node.addEventListener('wheel', (e) => {
      if (this.photo) this.zoom = clamp(this.zoom + e.deltaY * 0.004, 0.6, 5)
    })
    const map = document.querySelector<HTMLCanvasElement>('#cityMap')!
    map.onclick = (e) => {
      const r = map.getBoundingClientRect()
      const v = street(
        pos(
          clamp(((e.clientX - r.left) / r.width) * 900 - 450, -400, 400),
          clamp(((e.clientY - r.top) / r.height) * 900 - 450, -400, 400)
        )
      )
      if (this.sim.raceIndex >= 0) return
      this.sim.waypoint = v
      this.audio.cue('ping')
      this.drawHud()
    }
    map.oncontextmenu = (e) => {
      e.preventDefault()
      this.sim.waypoint = null
      this.drawHud()
    }
    window.addEventListener('blur', () => this.keys.clear())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause()
    })
    window.addEventListener('pagehide', () => this.sim.save(this.sim.state))
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('keydown', (e) => {
      if (this.paused || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      const g = this.sim,
        k = e.code
      if (this.establishing > 0) {
        this.endIntro()
        return
      }
      if (k === 'Escape' && g.tuning >= 0) {
        g.tuning = -1
        return
      }
      if ((k === 'KeyM' || (k === 'Escape' && this.hud.map)) && !this.photo && g.tuning < 0) {
        this.hud.map = !this.hud.map
        this.keys.clear()
        this.drawHud()
        this.audio.update(0, g.time, 0, false, false, 0, false, this.hud.map)
        return
      }
      if (this.hud.map) return
      if ((k === 'KeyP' || (k === 'Escape' && this.photo)) && g.tuning < 0) {
        this.photo = !this.photo
        this.keys.clear()
        this.zoom = 1
        this.hudNode.hidden = this.photo
        if (!this.photo) g.pitch = 0.14
        this.audio.update(0, g.time, 0, false, false, 0, false, this.photo)
        return
      }
      if (this.photo) return
      if (k === 'Escape') {
        this.pause()
        return
      }
      if (k === 'KeyE') {
        g.interact()
        return
      }
      if (g.tuning >= 0) return
      if (k === 'KeyF') g.vehicle()
      if (k === 'KeyT' && !g.state.upstairs) {
        if (g.state.driving && Math.abs(g.speed) > 1) g.notice('Stop first to recover the car')
        else g.recover()
      }
      if (k === 'KeyR' && g.state.driving) g.notice(this.audio.radio())
      if (k === 'KeyH' && g.state.driving) this.audio.cue('horn')
      if (k === 'Space') e.preventDefault()
      this.keys.add(k)
    })
  }
  drawHud() {
    this.hud.update(this.sim, this.view.camera, this.streets.pursuers, this.audio.station())
  }
  camera(dt: number) {
    const g = this.sim,
      s = g.state,
      p = g.player,
      cam = this.view.camera
    const boost = s.driving ? Math.abs(g.speed) / 36 : 0
    const yaw = g.viewYaw,
      pitch = g.pitch
    const heading = forward(yaw, 1),
      height = s.upstairs ? 5.1 : 0
    const focus = offset(p, forward(yaw - Math.PI / 2, s.driving ? 0 : 0.32))
    let back = (s.driving ? 6.6 + boost : 4.37) * this.zoom
    const near = distance(p, sites.gate) < 32 ? g.walls : this.city.solids
    for (let i = 0.4; i <= back; i += 0.28) {
      const look = pos(focus.x - heading.x * i, focus.z - heading.z * i)
      if (blocked(look, 0.18, near)) {
        back = Math.max(0.31, i - 0.32)
        break
      }
    }
    const y = height + (s.driving ? 1.73 : 1.55) + Math.tan(pitch) * back + (s.driving ? 0.25 : 0.12)
    cam.position.set(
      focus.x - heading.x * back,
      clamp(y, height + 0.47, s.upstairs ? height + 4.4 : 34),
      focus.z - heading.z * back
    )
    const roll = g.shake * Math.sin(g.time * 51) * 0.17 + (s.driving ? -g.steer * boost * 0.034 : 0)
    cam.rotation.set(-pitch + g.shake * Math.cos(g.time * 37) * 0.12, yaw, roll, 'YXZ')
    cam.fov += (56 + boost * 13 + (s.driving ? 4 : 0) - cam.fov) * Math.min(1, dt * 6.5)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.hero.root.visible = !s.driving && back > 0.82
  }
  draw(dt: number) {
    const g = this.sim,
      s = g.state
    this.camera(dt)
    if (this.establishing > 0) {
      const cam = this.view.camera
      const t = 1 - this.establishing / 6
      cam.position.set(-343 + 41 * t, 43 - 31 * t, 192 + 16 * t)
      cam.lookAt(-273, 17 - t * 11, 232 - 6 * t)
      cam.updateMatrixWorld()
    }
    this.hero.root.position.set(s.hero.x, s.upstairs ? 5.1 : 0, s.hero.z)
    this.hero.root.rotation.y = s.hero.yaw
    this.hero.animate(g.time, g.speed, s.stage === 'free' && s.upstairs && g.speed === 0, s.stage === 'load')
    this.dacia.root.position.set(s.car.x, 0, s.car.z)
    this.dacia.root.rotation.y = s.car.yaw
    this.dacia.animate(g.time, s.driving ? g.speed : 0, g.steer, g.braking && s.driving)
    this.house(g.time, s.stage, s.hacked)
    const live = ['gate', 'lift', 'desk'].includes(s.stage)
    const dusk = live ? 1 : s.stage === 'hold' ? s.signal / holdDuration : 0
    this.view.light(dusk)
    this.city.update(g.time, s.stage === 'free', live, dusk)
    this.fx(g, this.view.camera)
    if (!this.photo && this.establishing <= 0) this.drawHud()
    this.view.render(g.time, s.car, s.driving)
  }
  frame = (now: number) => {
    requestAnimationFrame(this.frame)
    const dt = clamp((now - this.last) / 1000, 0, 0.1)
    this.last = now
    if (this.paused || this.hud.map) return
    const g = this.sim,
      s = g.state
    if (this.establishing > 0) {
      this.hudNode.hidden = true
      document.getElementById('intro')!.hidden = false
      this.establishing -= dt
      if (this.establishing <= 0) this.endIntro()
    }
    if (!this.photo) {
      const steps = Math.ceil(dt * 60)
      for (let i = 0; i < steps; i++) g.step(this.keys, dt / steps)
      const incident = this.streets.update(
        dt,
        g.time,
        { ...g.player, speed: g.speed, driving: s.driving, car: s.car },
        s.stars,
        s.stage === 'free'
      )
      g.respond(dt, incident.impact, incident.pressure, this.streets.pursuers, incident.push)
      this.audio.update(
        dt,
        g.time,
        g.speed,
        s.driving,
        g.skid,
        s.stars,
        s.stage === 'free' && distance(g.player, sites.desk) < 28,
        false
      )
      if (g.time > this.nextSave && this.establishing <= 0) {
        g.save(s)
        if (!storage.persistent && this.nextSave === 3) g.notice('Saving unavailable in this browser', 6)
        this.nextSave = g.time + 3
      }
    }
    this.draw(dt)
  }
}

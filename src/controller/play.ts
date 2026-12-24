import type { Game } from '../game.ts'
import type { Action } from '../action.ts'
import { preferences, tilt } from '../preferences.ts'
import { clamp } from '../world.ts'
import { tap, typewriter, map } from './menu.ts'
import { A, B, X, Y, LB, RB, LT, RT, Menu, LS, RS, Up, Down, Left, Right, type Buttons } from './pad.ts'

function modal(game: Game, p: Buttons) {
  const g = game.sim,
    l = g.life
  // Escape cancels a shift or a performance. Menu must leave the clock
  // and the player's score intact for Resume.
  if (p.hit(Menu)) return game.pause()
  if (p.hit(B)) return tap('Escape')
  const guest = l.legends?.active
  if (guest) return guest.pad(p, game.keys)
  const holiday = l.holiday
  if (holiday?.active) {
    if (holiday.match) {
      game.keys.x = p.movement.x
      game.keys.z = -p.movement.y
      if (p.hit(A) || p.hit(RT)) return tap('KeyJ')
      if (p.hit(X) || p.hit(RB)) return tap('KeyV')
    } else if (holiday.chess) {
      if (p.hit(A)) return tap('KeyE')
      if (p.hit(X)) return tap('KeyH')
      if (p.hit(Y)) return tap('KeyR')
      if (p.arrow) tap(p.arrow)
    } else if (holiday.disc) {
      for (const [button, code] of [
        [Left, 'ArrowLeft'],
        [Up, 'ArrowUp'],
        [Down, 'ArrowDown'],
        [Right, 'ArrowRight'],
      ] as const)
        if (p.hit(button)) tap(code)
    }
    return
  }
  if (l.concert) {
    const lanes = ['KeyA', 'KeyS', 'KeyD', 'Space']
    ;[LT, LB, RB, RT].forEach((button, lane) => {
      if (p.hit(button)) tap(lanes[lane])
    })
    return
  }
  if (l.family.active) {
    if (p.hit(A)) return tap('Space')
    if (p.hit(X)) return tap('KeyF')
    if (p.hit(Y)) return tap('KeyR')
    if (p.hit(RB)) return tap('Enter')
  } else if (l.shift) {
    if (l.shift.line === 'inspection') {
      if (p.hit(Left) || p.hit(LB)) tap('ArrowLeft')
      if (p.hit(Right) || p.hit(RB)) tap('ArrowRight')
    } else if (p.hit(A)) tap('Space')
    return
  } else if (l.moving) {
    if (p.hit(A)) tap('Space')
    return
  } else if (l.panel === 'broadcast') {
    if (p.hit(A)) return tap('Space')
    if (p.hit(Y)) return tap('KeyR')
  } else if (g.plan.panel?.kind === 'press') return typewriter(p)
  else if (p.hit(A)) return tap('KeyE')
  else if (l.panel && p.hit(X)) return tap('KeyG')
  if (p.arrow) tap(p.arrow)
}

function shortcut(p: Buttons) {
  if (p.hit(A)) tap('KeyB')
  else if (p.hit(Y)) tap('KeyH')
  else if (p.hit(X)) tap('KeyP')
  else if (p.hit(B)) tap('KeyX')
  else if (p.hit(LB)) tap('KeyK')
  else if (p.hit(RB)) tap('KeyR')
  else if (p.hit(Left)) tap('Tab')
  else if (p.hit(Right)) tap('KeyH', true)
  else if (p.hit(Up)) tap('KeyU')
  else if (p.hit(Down)) tap('KeyY')
}

function look(game: Game, p: Buttons, dt: number) {
  const { x, y } = p.look
  if (!x && !y) return
  const g = game.sim
  const scale =
    preferences.lookSpeed * dt * (game.photo ? 0.033 * game.view.camera.fov : g.action.aiming ? 1.99 : 3.58)
  const eye = !g.state.driving && (g.firstPerson || !!g.life.metro)
  g.viewYaw -= x * scale
  g.pitch = clamp(
    g.pitch + y * scale * 0.72 * tilt(),
    eye || game.photo ? -1.23 : -0.89,
    eye || game.photo ? 1.3 : 0.94
  )
  g.orbit = 2.1
}

function photo(game: Game, p: Buttons, dt: number) {
  if (p.hit(B) || p.hit(Menu)) return tap('Escape')
  if (p.hit(Up) && !game.club.album) return tap('KeyI')
  if (game.club.album) {
    if (p.arrow) tap(p.arrow)
    if (p.hit(Y)) return tap('Tab')
    if (p.hit(X)) return tap('KeyG')
    if (p.hit(A)) tap('KeyI')
    return
  }
  look(game, p, dt)
  if (p.supply || p.reverse) game.club.wheel((p.reverse - p.supply) * dt * 804, game.sim)
  game.keys.z = -p.movement.y
  if (p.hit(A)) tap('Space')
  if (p.hit(X)) tap('KeyR')
  if (p.hit(Y)) tap('KeyF')
  if (p.hit(RS)) tap('KeyC')
  if (p.hit(RB)) tap('Enter')
  if (p.hit(LB)) tap('KeyA')
  if (p.hit(Down)) tap('KeyH')
  if (p.hit(Left) || p.hit(Right)) tap(p.hit(Left) ? 'Minus' : 'Equal')
}

export function padMode(game?: Game) {
  if (!game || game.paused) return 'menu'
  const g = game.sim,
    l = g.life
  if (game.hud.map) return 'map'
  if (game.photo) return 'photo'
  if (game.establishing > 0 || game.transmission?.ending) return 'intro'
  if (g.plan.panel || l.busy || g.plan.cinema.watching) return 'modal'
  if (l.aquatics?.active) return 'water'
  if (l.metro?.peek) return 'diagram'
  if (l.metro) return 'platform'
  if (g.tuning >= 0) return 'tuning'
  if (g.transfer) return 'door'
  return g.state.driving ? 'car' : 'street'
}

export class Controller {
  private attack?: Action
  private aim?: Action
  private guard?: Action
  release() {
    if (this.attack) this.attack.firing = false
    if (this.aim) this.aim.holdAim = false
    this.guard?.block(false)
    this.attack = this.aim = this.guard = undefined
  }
  play(game: Game, p: Buttons, dt: number, mode = padMode(game)) {
    const { keys, sim: g } = game,
      l = g.life,
      a = g.action
    keys.neutral()
    const street = mode === 'street'
    const drive = mode === 'car'
    const underground = mode === 'platform'
    if (!street || p.shortcuts) this.release()
    if (mode === 'map') return map(game, p, dt)
    if (mode === 'photo') return photo(game, p, dt)
    if (mode === 'modal' && l.mountain?.ride) {
      const speed = preferences.lookSpeed * dt
      l.mountain.look(-p.look.x * speed * 2.7, p.look.y * speed * 2.2 * tilt())
      if (p.hit(B) || p.hit(Menu)) return tap('KeyX')
      if (p.hit(A) || p.hit(RS)) tap('KeyC')
      return
    }
    if (mode === 'modal' && l.mountain?.game) {
      if (p.hit(B) || p.hit(Menu)) return tap('KeyX')
      if (p.hit(A)) return tap('Space')
      if (p.arrow) tap(p.arrow)
      return
    }
    if (mode === 'modal') return modal(game, p)
    if (mode === 'intro') {
      if (p.mask || p.movement.x || p.movement.y) tap('Enter')
      return
    }
    if (mode === 'diagram') {
      if (p.hit(B) || p.map || p.hit(Menu) || p.hit(A)) tap('KeyM')
      return
    }
    if (p.hit(Menu)) return tap('Escape')
    if (mode === 'tuning') {
      if (p.hit(A)) tap('KeyE')
      if (p.hit(B)) tap('Escape')
      return
    }
    if (mode === 'door') {
      if (p.hit(Y) && g.transfer?.approaching) tap('KeyF')
      return
    }
    if (p.map) return tap('KeyM')
    if (p.shortcuts) {
      if (underground) {
        if (p.hit(X)) tap('KeyP')
        if (p.hit(Y) || p.hit(Right)) tap('KeyH', p.hit(Right))
      } else if (drive) {
        if (p.hit(X)) tap('KeyP')
        if (p.hit(B)) tap('KeyX')
        if (p.hit(Y) || p.hit(Right)) tap('KeyR', p.hit(Right))
        if (p.hit(LB)) tap('KeyK')
        if (p.hit(RB) && g.policeCar) tap('KeyH', true)
      } else shortcut(p)
      return
    }
    look(game, p, dt)
    keys.x = p.movement.x
    keys.z = drive ? p.supply - p.reverse : -p.movement.y
    keys.sprint = !drive && p.down(LS)
    if (mode === 'water') {
      keys.sprint ||= p.down(RT)
      if (l.aquatics.ship.aboard) {
        keys.brake = p.down(X)
        if (p.hit(RB)) return tap('KeyV')
      }
      keys.brake = p.down(LT)
      if (p.hit(RB)) return tap('KeyJ')
      if (p.hit(A)) return tap('KeyE')
      if (p.hit(B)) return tap('KeyX')
      if (p.hit(X) && !l.aquatics.ship.aboard) return tap('KeyR')
      if (p.hit(Y) || p.hit(RS)) return tap('KeyC')
      return
    }
    if (underground) {
      if (p.hit(A)) return tap('KeyE')
      if (p.hit(X)) return tap('Space')
      if (p.hit(Y)) return tap('KeyC')
      if (p.hit(B)) return tap('KeyX')
      return
    }
    // The finish card overlays a live street. Preserve steering, braking
    // and movement even while a quick event offers a replay.
    if (p.hit(A)) return tap(g.canRetry || g.night.canRetry || g.plan.retry ? 'Enter' : 'KeyE')
    if (g.night.canRetry && p.hit(B)) return tap('Escape')
    if (p.hit(Y)) return tap('KeyF')
    if (p.hit(RS)) tap('KeyC')
    keys.repair = p.down(Down)
    if (p.hit(Down)) tap('KeyT')
    if (drive) {
      keys.brake = p.down(X)
      keys.glance = p.down(B)
      if (p.hit(X) && l.sunday.phase === 'queue') tap('Space')
      if (p.hit(RB)) tap('KeyH')
      if (p.hit(LB) || p.hit(LS)) tap('KeyR', p.hit(LS))
      return
    }
    if (!p.down(RT) && this.attack) {
      this.attack.firing = false
      this.attack = undefined
    }
    if (!p.down(LT) && this.aim) {
      this.aim.holdAim = false
      this.aim = undefined
    }
    if (!p.down(LB) && this.guard) {
      this.guard.block(false)
      this.guard = undefined
    }
    if (p.hit(Up)) return tap('KeyI')
    if (p.hit(Left) || p.hit(Right)) a.cycle(p.hit(Left) ? -1 : 1)
    if (p.hit(X)) tap('Space')
    if (p.hit(B)) tap(l.queue || l.plate >= 0 ? 'KeyX' : 'KeyZ')
    if (p.hit(LT)) {
      a.holdAim = true
      this.aim = a
    }
    if (p.hit(LB)) {
      a.block(true)
      this.guard = a
    }
    if (p.hit(RB)) a.attack(true)
    if (p.hit(RT)) {
      a.press()
      this.attack = a
    }
  }
}

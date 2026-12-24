import { storage } from '../storage.ts'
import type { Simulation } from '../simulation.ts'

const key = 'controllerVibration'
export const vibrations = {
  on: storage.getItem(key) !== 'off',
  toggle() {
    this.on = !this.on
    storage.setItem(key, this.on ? 'on' : 'off')
  },
}

type Motors = Pick<GamepadHapticActuator, 'playEffect' | 'reset'>
/** One pulse per physical contact. Keep cues short enough to distinguish
 * a timed block from its counter, even on a controller with slow motors. */
export class Haptics {
  private game?: Simulation
  private device?: Motors
  private muted = false
  private until = 0
  private hp = 100
  private integrity = 100
  private shot = 0
  private hit?: Simulation['action']['feedback']
  private rolling = false
  private jump = false
  private shift?: Simulation['life']['shift']
  private part = 0
  stop() {
    if (this.game && this.device && this.until && !this.muted) {
      try {
        void this.device.reset().catch(() => {})
      } catch {
        /* already disconnected */
      }
    }
    this.game = undefined
    this.until = 0
  }
  update(motor: Motors | undefined, g: Simulation, now: number) {
    if (!motor || !vibrations.on) return this.stop()
    if (this.device !== motor) {
      this.stop()
      this.device = motor
      this.muted = false
    }
    if (this.muted) return
    const a = g.action,
      feedback = a.feedback,
      car = g.state.driving,
      shift = g.life.shift
    const punch = (strongMagnitude: number, weakMagnitude: number, duration: number) => {
      try {
        const result = motor.playEffect('dual-rumble', { duration, strongMagnitude, weakMagnitude })
        this.until = now + duration
        void result.catch(() => {
          if (this.device === motor) this.muted = true
        })
      } catch {
        this.muted = true
      }
    }
    if (g === this.game) {
      const drop = car && this.rolling ? this.integrity - g.state.integrity : this.hp - g.hero.hp
      if (feedback && feedback !== this.hit && feedback.result === 'Parry') punch(0.31, 0.89, 65)
      else if (drop > 1.3) punch(Math.min(0.89, 0.22 + drop * 0.029), 0.32, Math.min(154, 58 + drop * 3))
      // Paint going a little at a time, along a wall or a rail.
      else if (car && drop > 0.004 && now > this.until) punch(0.06, 0.27, 72)
      else if (feedback && feedback !== this.hit) {
        const hard = ['Heavy', 'Counter', 'Finish', 'Sweep', 'Guard break'].includes(feedback.result)
        if (feedback.result !== 'Dodge') punch(hard ? 0.71 : 0.24, a.wrench ? 0.73 : 0.45, hard ? 98 : 57)
      } else if (a.nextShot > this.shot && (a.flash > 0 || a.sidearm)) {
        if (a.signal) punch(0.82, 0.65, 129)
        else if (a.sidearm) punch(0.34, 0.41, a.sidearm === 'bow' ? 62 : 118)
        else if (a.weapon === 'scatter') punch(0.58, 0.68, 92)
        else if (a.weapon === 'arc') punch(0.2, 0.83, 108)
        else punch(0.14, 0.46, 48)
      } else if (shift && shift === this.shift && shift.transfer > 0 && this.part === 0) punch(0.36, 0.19, 81)
      else if (this.rolling !== car) punch(0.21, 0.11, 64)
      else if (this.jump && !a.airborne && g.hero.active && now > this.until) punch(0.19, 0.07, 54)
    }
    this.game = g
    this.hp = g.hero.hp
    this.integrity = g.state.integrity
    this.shot = a.nextShot
    this.hit = feedback
    this.rolling = car
    this.jump = a.airborne
    this.shift = shift
    this.part = shift?.transfer ?? 0
  }
}

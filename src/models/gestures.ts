import { clamp } from '../world.ts'
import type { Outfit, Task, Resident } from './residents.ts'
import type { Object3D, Quaternion } from 'three'

const duration: Record<Task, number> = { work: 2.5, serve: 3.72, greet: 3.5, queue: 7.6, chat: 4.15, cheer: 2.96 }
const tau = Math.PI * 2
function ramp(t: number, a: number, b: number) {
  const x = clamp((t - a) / (b - a), 0, 1)
  return x * x * (3 - 2 * x)
}

class Palm {
  x = 0
  y = 0
  z = 0
  weight = 0
  grip = 0
  lift = 0
  set(x: number, y: number, z: number, weight = 1, grip = 0, lift = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.weight = weight
    this.grip = grip
    this.lift = lift
  }
}

/** A conversation or cheer can interrupt any part of the previous gesture.
 * Save that pose once, before the mixer restores the underlying animation.
 * Only the upper body trails the change. Never delay a step or a reaction. */
export class GestureBlend {
  private joints?: { bone: Object3D; pose: Quaternion }[]
  private last = -Infinity
  private start = -Infinity
  private task?: Task | null
  private manual = false
  prepare(root: Object3D, time: number, task: Task | undefined | null, phase?: number) {
    const elapsed = time - this.last
    const manual = phase !== undefined
    if (task === null || this.task === null || elapsed < 0 || elapsed > 0.205) this.start = -Infinity
    else if (task !== this.task || manual !== this.manual) {
      this.start = elapsed > 0 ? this.last : -Infinity
      if (elapsed > 0) {
        this.joints ??= [
          'Spine',
          'Spine2',
          'Head',
          'LeftArm',
          'LeftForeArm',
          'LeftHand',
          'RightArm',
          'RightForeArm',
          'RightHand',
        ].map((name) => {
          const bone = root.getObjectByName(name)!
          return { bone, pose: bone.quaternion.clone() }
        })
        for (const { bone, pose } of this.joints) pose.copy(bone.quaternion)
      }
    }
    this.task = task
    this.manual = manual
    this.last = time
    const weight = 1 - ramp(time - this.start, 0, manual ? 0.178 : 0.279)
    // Both palms must be at the parcel by the time it is lifted.
    return manual ? weight * (1 - ramp(phase, 0.051, 0.145)) : weight
  }
  apply(weight: number) {
    if (this.joints && weight > 0) for (const { bone, pose } of this.joints) bone.quaternion.slerp(pose, weight)
  }
}

/** Hand positions are in metres in the rig's +Z-forward frame. A hand
 * tucked against a garment uses the upper chest's frame. The delivery
 * and press converge on the counter at phase .55. A specified phase also
 * eases in from, and returns to, the free pose for a single interaction. */
export class Gesture {
  hands = [new Palm(), new Palm()]
  pitch = 0
  roll = 0
  twist = 0
  look = 0
  nod = 0
  speak = 0
  parcel = 0
  tucked = -1
  clasp = false
  inviting = false
  wave = 0
  ledger = false
  presenting = false
  ticket = false
  bag = false
  plate = false
  phase = 0
  wrist = 0
  attention = 0
  private reply = 0
  private lastQueue = -Infinity

  update(
    time: number,
    seed: number,
    outfit: Outfit | undefined,
    move: number,
    cycle: number,
    task?: Task,
    phase?: number,
    plate = false,
    elder?: Resident['elder'],
    // Both neighbours have a gaze target. Only one has the floor.
    conversation?: 'listen' | 'speak'
  ) {
    const clock = time * (0.94 + (seed % 9) * 0.018)
    const period = task === 'work' && outfit === 'peco' ? 4.65 : task && duration[task]
    const p = (this.phase =
      phase === undefined ? (period ? (clock / period + seed * 0.38197) % 1 : 0) : clamp(phase, 0, 1))
    const once = phase === undefined ? 1 : ramp(p, 0, 0.17) * (1 - ramp(p, 0.8, 1))
    const idle = 1 - move
    const sway = Math.sin(clock * 1.35)
    const breath = Math.sin(clock * 2.15)
    const stride = Math.sin(cycle * tau)
    const [left, right] = this.hands
    left.weight = right.weight = 0
    this.speak = this.parcel = 0
    this.presenting = plate || task === 'serve'
    this.tucked = -1
    this.clasp = false
    this.inviting = false
    this.wave = this.wrist = 0
    if (task !== 'queue') {
      this.lastQueue = -Infinity
      this.attention = this.reply = 0
    }
    this.ledger = false
    this.plate = plate
    this.bag = !plate && outfit === 'shopper' && task !== 'work' && task !== 'serve' && task !== 'cheer'
    this.ticket = this.bag && task === 'queue' && seed % 3 !== 2
    this.roll = idle * 0.011 * sway
    this.pitch = idle * (0.01 + 0.009 * breath)
    this.twist = idle * 0.023 * sway
    this.look = idle * (0.067 * Math.sin(clock * 0.91) + 0.056 * Math.cos(clock * 0.45))
    this.nod = idle * (0.023 * breath - 0.027)

    if (outfit === 'tata' && (!task || task === 'greet' || task === 'chat')) {
      // He straightens a little as he recognises Ilie. Keep the wave
      // beside the shoulder, clear of both faces in a family portrait.
      const greeting = task === 'greet'
      const lift = ramp(p, 0.072, 0.328) * (1 - ramp(p, 0.63, 0.94))
      const beat = Math.sin(tau * (p - 0.27) * 2.92)
      const weight = once * idle
      this.pitch += idle * (0.076 - 0.046 * lift)
      this.roll += idle * (0.029 + 0.013 * sway)
      this.nod += idle * (-0.043 + 0.045 * lift * Math.sin(tau * p * 2))
      this.twist += idle * (0.064 * lift - 0.032)
      this.look -= idle * 0.034 * lift
      if (task === 'chat') {
        this.speak = weight * (0.22 + 0.48 * lift)
        this.tucked = 0
        this.inviting = true
        left.set(0.115, 0.057 + 0.009 * breath, 0.226, weight)
        right.set(-0.219 - 0.087 * lift, 1.01 + 0.201 * lift + 0.034 * beat, 0.264 + 0.145 * lift, weight)
      } else {
        left.set(0.252, 0.974 + 0.013 * breath, 0.189, 0.78 * idle)
        if (greeting) {
          this.wave = 0.226 + 0.19 * beat
          right.set(-0.355 + 0.051 * beat, 1.504 + 0.024 * beat, 0.335 + 0.012 * breath, weight * lift)
        } else right.set(-0.287, 0.908 + 0.009 * breath, 0.113, 0.78 * idle)
      }
      return
    }

    if (elder) {
      this.pitch += (elder === 'village' ? 0.133 : 0.092) * idle
      this.nod -= 0.063 * idle
      if (elder === 'apartment' && (task === 'chat' || task === 'greet' || task === 'serve')) {
        // The door opens into conversation. Use one continuous beat
        // through the greeting so the hand doesn't jump between clips.
        const beat = phase === undefined ? (clock / 4.41 + seed * 0.38197) % 1 : p
        const invite = ramp(beat, 0.12, 0.343) * (1 - ramp(beat, 0.516, 0.93))
        this.presenting = false
        this.speak = 0.33 + 0.43 * invite
        this.tucked = 0
        this.inviting = true
        this.roll += 0.039 * sway * idle
        this.twist += 0.063 * invite * idle
        this.nod += 0.063 * breath * idle
        left.set(0.094, 0.121 + 0.014 * breath, 0.219, once * idle)
        right.set(-0.191 - 0.153 * invite, 1.022 + 0.152 * invite, 0.296 + 0.131 * invite, once * idle)
        return
      }
      if (task === 'chat' || task === 'work' || task === 'serve') {
        const motion = ramp(p, 0.064, 0.378) * (1 - ramp(p, 0.563, 0.914))
        const hand = elder === 'village' ? right : left
        const quiet = elder === 'village' ? left : right
        const s = elder === 'village' ? -1 : 1
        this.presenting = false
        this.twist += s * (0.169 * motion - 0.058)
        this.look -= s * 0.165 * motion
        this.nod += 0.057 * (1 - motion) * Math.sin(p * tau * 2)
        this.speak = task === 'work' ? 0 : 0.24 + 0.59 * motion
        this.tucked = elder === 'village' ? 0 : 1
        const village = elder === 'village'
        quiet.set(-0.102 * s, (village ? 0.021 : 0.002) + 0.013 * breath, village ? 0.224 : 0.203, once * idle)
        hand.set(
          s * (0.193 + 0.083 * motion),
          0.928 + 0.218 * motion + 0.022 * breath,
          0.162 + 0.181 * motion,
          0.86 * once * idle,
          0,
          0.083 * motion
        )
        return
      }
    }
    if (plate) {
      const offer = task === 'serve' ? ramp(p, 0.16, 0.53) * (1 - ramp(p, 0.62, 0.97)) : 0
      this.pitch += 0.041 + 0.15 * offer
      const level = 1.071 + 0.026 * breath * idle + 0.015 * move * Math.sin(cycle * 2 * tau)
      const reach = 0.389 + 0.207 * offer
      left.set(0.15 + 0.009 * stride, level + 0.004 * sway, reach, 1, 0.35)
      right.set(-0.15 + 0.009 * stride, level - 0.004 * sway, reach, 1, 0.35)
      this.nod += 0.093 * idle
      return
    }
    if (outfit === 'peco' && (task === 'work' || task === 'serve')) {
      // Check the pump, beckon the next car, then turn the palm up for a chit.
      const offer = task === 'serve'
      const weight = once * idle
      const lift = ramp(p, 0.12, 0.43) * (1 - ramp(p, 0.61, 0.92))
      const read = ramp(p, 0.032, 0.18) * (1 - ramp(p, 0.27, 0.54))
      const wave = lift * (0.5 - 0.5 * Math.cos(tau * p * 2.7))
      this.tucked = 0
      this.inviting = !offer
      this.look += weight * (offer ? -0.053 * read : -0.416 * read + 0.334 * lift)
      this.twist += weight * (-0.129 * read + 0.101 * lift)
      this.nod += weight * (offer ? 0.066 + 0.116 * wave : 0.162 * read - 0.054 * lift)
      this.pitch += weight * (0.038 + (offer ? 0.106 * lift : 0.052 * read))
      this.speak = offer ? weight * (0.19 + 0.51 * lift) : 0
      left.set(0.129, -0.013 + 0.011 * breath, 0.228, weight)
      if (offer) right.set(-0.22 + 0.055 * lift, 1.04 + 0.095 * lift + 0.014 * breath, 0.27 + 0.175 * lift, weight)
      else
        right.set(
          -0.231 - 0.152 * lift,
          1.016 + 0.359 * lift + 0.073 * wave,
          0.246 + 0.188 * lift - 0.088 * wave,
          weight
        )
      return
    }
    if ((outfit === 'office' || outfit === 'btt') && (task === 'serve' || task === 'work' || task === 'chat')) {
      const read = task === 'work'
      const lift = ramp(p, 0.07, 0.29) * (1 - ramp(p, 0.63, 0.94))
      const beat = 0.5 - 0.5 * Math.cos(tau * p * 3)
      const point = ramp(p, 0.32, 0.49) * (1 - ramp(p, 0.59, 0.79))
      const weight = once * idle
      this.ledger = true
      const ticket = outfit === 'btt'
      this.presenting = !read && !ticket
      this.look += weight * (read ? 0.231 + 0.097 * beat : -0.068 + 0.147 * point)
      this.nod += weight * (read ? 0.303 + 0.079 * beat : 0.056 * beat - 0.043 + 0.123 * point)
      this.pitch += weight * (read ? 0.134 : 0.033 + 0.071 * lift)
      this.twist += weight * (read ? 0.108 : -0.076 + 0.116 * lift)
      this.speak = read ? 0 : weight * (0.17 + 0.572 * lift)
      const x = 0.119 + 0.029 * sway,
        y = (ticket ? 1.041 : 1.135) + 0.047 * lift + 0.014 * breath,
        z = 0.352 + 0.068 * lift
      left.set(x, y, z, weight)
      if (read) right.set(x - 0.085, y + 0.069 + 0.014 * beat, z - 0.055 + 0.041 * beat, weight)
      else if (ticket)
        right.set(
          -0.178 + (x + 0.072) * point,
          (1.005 + 0.085 * lift) * (1 - point) + (y + 0.072 + 0.005 * beat) * point,
          0.247 + 0.069 * lift + 0.075 * point,
          weight
        )
      else
        right.set(
          -0.172 - 0.067 * lift + 0.061 * point,
          1.114 + 0.076 * lift + 0.031 * beat,
          0.28 + 0.111 * lift,
          weight
        )
      return
    }
    if (this.bag) {
      // Keep the loaded bag clear of the knee even while stepping forward.
      left.set(0.342 + 0.012 * sway, 0.837 + 0.022 * breath + 0.019 * move, 0.048 + 0.118 * move * stride, 1, 0.9)
      this.roll -= 0.023
    } else if (outfit === 'postman') {
      left.set(0.327, 0.974 + 0.011 * breath, 0.218 + 0.033 * move * stride, 0.94)
      this.roll -= 0.041
    }
    if (outfit === 'farmer') {
      this.pitch += 0.083
      this.nod -= 0.045
      left.set(0.222, 0.991 + 0.012 * breath, 0.167, 0.69 * idle)
    }

    if (task === 'queue') {
      const dt = time - this.lastQueue
      this.lastQueue = time
      if (conversation || this.attention) {
        const step = dt < 0 || dt > 0.36 ? 1 : dt * 3.34
        this.attention = clamp(this.attention + (conversation ? step : -step), 0, 1)
        this.reply = clamp(this.reply + (conversation === 'speak' ? step : -step), 0, 1)
      }
      const watching = ramp(this.attention, 0, 1)
      const peek = (1 - watching) * ramp(p, 0.014, 0.132) * (1 - ramp(p, 0.23, 0.365))
      const read = (1 - watching) * ramp(p, 0.34, 0.52) * (1 - ramp(p, 0.63, 0.81))
      const weight = once * idle
      const side = seed % 2 === 0 ? 1 : -1
      this.look += weight * (side * 0.73 * peek - 0.24 * read)
      this.nod += weight * (0.38 * read - 0.06 * peek)
      this.twist += weight * (0.21 * side * peek - 0.095 * read)
      this.roll += weight * (0.035 * side * peek - 0.03 * read)
      this.pitch += weight * (0.092 * read + 0.043 * peek)
      // The bag pulls the shoulder down. The unloaded arm makes the point,
      // then falls back towards the coat while the other neighbour answers.
      let accent = 0
      if (watching) {
        const telling = ramp(this.reply, 0, 1)
        const beat = 0.5 + 0.5 * Math.sin(clock * 3.04 + seed + 0.58 * breath)
        accent = telling * (0.27 + 0.73 * beat)
        this.twist += weight * (0.106 * accent - 0.036 * watching)
        this.nod += weight * (watching - telling) * (0.014 + 0.058 * Math.sin(4.08 * clock))
        this.pitch += weight * (0.019 * watching + 0.031 * accent)
        this.roll += weight * (0.021 * watching - 0.041 * accent)
      }
      if (this.bag) left.z += weight * (0.043 + 0.018 * breath + 0.026 * accent)
      if (this.ticket) {
        right.set(
          -0.287 + 0.18 * read + 0.071 * accent + 0.015 * sway,
          0.887 - 0.014 * breath + 0.413 * read + 0.16 * accent,
          0.167 + 0.232 * read + 0.141 * accent + 0.012 * sway,
          0.94,
          0.46
        )
        this.wrist = 0.14 * breath * watching - 0.29 * accent
      } else {
        right.set(
          -0.246 + 0.105 * read - 0.041 * accent + 0.021 * sway,
          0.924 + 0.15 * read + 0.203 * accent + 0.032 * breath,
          0.149 + 0.066 * read + 0.231 * accent + 0.026 * sway,
          0.89 * weight,
          0.22,
          0.21 * accent
        )
        this.wrist = 0.078 * sway * watching + 0.92 * accent
      }
    } else if (task === 'work' || task === 'serve') {
      const serve = task === 'serve'
      const weight = once * (1 - 0.82 * move)
      const reach = ramp(p, 0.19, 0.54) * (1 - ramp(p, 0.596, 0.872))
      const contact = ramp(p, 0.407, 0.551) * (1 - ramp(p, 0.596, 0.755))
      const lift = ramp(p, 0.042, 0.28) * (1 - ramp(p, 0.29, 0.551))
      const withdraw = ramp(p, 0.553, 0.684) * (1 - ramp(p, 0.731, 0.997))
      const arc = lift + withdraw
      const nod = serve ? ramp(p, 0.57, 0.694) * (1 - ramp(p, 0.699, 0.85)) : contact
      this.pitch += weight * (0.074 + 0.15 * reach + 0.052 * contact)
      this.twist += weight * (0.17 * reach - 0.129 * arc)
      this.roll += weight * (0.057 * reach - 0.018 * arc)
      this.look += weight * (0.08 - 0.34 * lift - 0.17 * reach)
      this.nod += weight * (serve ? 0.084 + 0.19 * lift + 0.113 * nod : 0.237 - 0.12 * reach + 0.108 * nod)
      this.speak = serve ? weight * (reach * 0.31 + withdraw * 0.58) : 0
      if (serve) {
        // Pick the parcel up below the counter, then offer it on both
        // palms. Keep the two handholds rigid until the customer takes it.
        const x = -0.085 * lift + 0.023 * reach
        const raise = ramp(p, 0.17, 0.312) * (1 - ramp(p, 0.741, 0.955))
        const height = 0.807 + 0.252 * raise + 0.054 * reach + 0.06 * arc
        const z = 0.315 + 0.232 * reach
        right.set(x - 0.092, height, z, weight, 0.15)
        left.set(x + 0.092, height, z, weight, 0.15)
        this.parcel = weight * ramp(p, 0.147, 0.21) * (1 - ramp(p, 0.595, 0.64))
      } else {
        // Stabilise the piece with the left palm and lower the other hand
        // onto the jig. The return is an arc rather than a reversed press.
        left.set(
          0.192 - 0.087 * reach,
          1.033 + 0.042 * lift + 0.036 * withdraw,
          0.372 + 0.157 * reach,
          weight,
          0.46
        )
        right.set(
          -0.28 + 0.195 * reach + 0.049 * withdraw,
          1.091 + 0.202 * lift + 0.163 * withdraw - 0.056 * contact,
          0.254 + 0.293 * reach + 0.146 * withdraw,
          weight,
          0.74
        )
      }
    } else if (task === 'chat') {
      const sweep = ramp(p, 0.094, 0.36) * (1 - ramp(p, 0.532, 0.86))
      const weight = idle * once
      const beat = Math.sin(tau * p * 3)
      this.twist += weight * (0.18 * sweep - 0.087)
      this.look += weight * (0.16 - 0.37 * sweep)
      this.nod += weight * (0.086 * beat * sweep - 0.021)
      this.speak = weight * (0.34 + 0.44 * sweep)
      right.set(
        -0.245 - 0.108 * beat * sweep,
        0.929 + 0.29 * sweep + 0.04 * beat,
        0.173 + 0.241 * sweep,
        weight * 0.87
      )
      if (!this.bag && outfit !== 'postman')
        left.set(0.227 - 0.094 * sweep, 1.038 + 0.08 * sweep, 0.178 + 0.082 * sweep, 0.71 * weight)
    } else if (task === 'greet') {
      const rise = ramp(p, 0.012, 0.27) * (1 - ramp(p, 0.675, 0.96))
      const wave = Math.sin(tau * (p - 0.27) * 4.1)
      this.nod += 0.123 * Math.sin(tau * p * 2) * rise
      this.twist += 0.1 * rise
      this.speak = 0.52 * rise
      right.set(-0.382 + 0.127 * wave * rise, 1.59 + 0.049 * wave * rise, 0.281 + 0.05 * breath, rise, 0, 0.66)
    } else if (task === 'cheer') {
      const cheer = Math.sin(tau * p * 3)
      const punch = 0.5 - 0.5 * Math.cos(tau * p * 2)
      const weight = once * (1 - 0.72 * move)
      this.nod += weight * (-0.19 + 0.106 * cheer)
      this.roll += weight * (0.063 * cheer)
      this.pitch += weight * (-0.082 + 0.052 * cheer)
      this.speak = 0.71 * weight
      if (seed % 3 === 0) {
        const open = (1 - Math.cos(tau * p * 6)) * 0.5
        for (let i = 0; i < 2; i++)
          this.hands[i].set(
            (i === 0 ? 1 : -1) * (0.039 + 0.221 * open),
            1.351 + 0.06 * cheer,
            0.352 + 0.034 * open,
            weight
          )
      } else {
        right.set(-0.37 + 0.133 * cheer, 1.683 + 0.241 * punch, 0.28 - 0.086 * punch, weight, 0.54)
        left.set(
          0.396 + 0.089 * cheer,
          seed % 3 === 1 ? 1.81 - 0.119 * cheer : 1.074 + 0.111 * cheer,
          0.261 + 0.097 * punch,
          weight,
          0.56
        )
      }
    }
  }

  /** While waiting, let the shoulders follow a glance or a shift in
   * weight. Keep a free right hand low for passengers carrying luggage. */
  wait(time: number, seed: number, move: number, key: string, outfit?: Outfit) {
    const rest = 1 - ramp(move, 0.002, 0.82)
    if (rest <= 0) return
    const p = time * (0.41 + 0.034 * (seed % 6)) + seed * 2.176
    const hold = ramp(Math.sin(p), -0.68, 0.51)
    const glance = ramp(Math.sin(p * 1.41), 0.45, 0.95)
    const side = seed % 2 === 0 ? 1 : -1
    const change = side * (hold - 0.51)
    this.twist += rest * (0.115 * change - 0.064 * side * glance)
    this.roll += rest * (0.071 * change + 0.023 * side)
    this.pitch += rest * (0.027 + 0.026 * hold)
    this.look += rest * (0.185 * change - 0.294 * side * glance)
    this.nod += rest * (0.048 * hold + 0.023 * Math.sin(p * 3.09))
    const [left, right] = this.hands
    const variant = (seed + Math.floor(seed / 4)) % 6
    const free = left.weight < 0.001
    // Keep the side of the palm outside bulky aprons and overcoats.
    const layered = outfit === 'clerk' || outfit === 'neighbour'
    const waist =
      key === 'anton'
        ? 0.274
        : layered
          ? 0.249
          : key === 'commuter'
            ? 0.236
            : key === 'worker'
              ? 0.225
              : key === 'ema'
                ? 0.224
                : 0.208
    if (free && outfit && (variant === 1 || variant === 4)) {
      this.clasp = true
      const height = 0.936 + 0.037 * hold + 0.017 * Math.sin(p * 1.57)
      left.set(0.043, height, 0.245, rest)
      right.set(-0.031, height + 0.056, 0.239, rest)
      this.nod += rest * 0.17 * glance
      return
    }
    if (free) {
      if (variant === 1 || variant === 3) {
        this.tucked = 0
        const depth = key === 'ana' ? 0.203 : key === 'doru' || key === 'anton' ? 0.237 : 0.225
        left.set(0.112, 0.04 + 0.06 * hold, depth, rest)
      } else if (variant === 0 || variant === 4) {
        left.set(waist + 0.008 * hold, 0.973 + 0.032 * hold, 0.091 + 0.027 * hold, rest)
      } else left.set(0.213, 0.838 + 0.013 * hold, 0.104 + 0.039 * hold, 0.53 * rest)
    }
    if (!right.weight) {
      const high = variant === 2 || variant === 5
      right.set(
        high ? -waist : -0.247,
        high ? 0.965 + 0.031 * hold : 0.821 + 0.014 * hold,
        high ? 0.104 : 0.116 - 0.041 * hold,
        (high ? 0.91 : 0.58) * rest
      )
    }
  }
}

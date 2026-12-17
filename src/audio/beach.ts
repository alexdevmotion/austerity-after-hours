import { beachSpeakers, causewayHalf, coast, seaDepth } from '../litoral.ts'
import type { SoundScene } from '../audio.ts'
import type { Field, Loop } from './field.ts'
import { Take } from './program.ts'
import { wreckPan } from './water.ts'
import { refrain, summerScript } from './summer-lines.ts'
import cuts from './summer.json' with { type: 'json' }

const unit = (value: number) => Math.min(1, Math.max(0, value))
type Spot = { x: number; z: number }

/** One feed reaches every pole. Sum directions, not volumes, so a walk
 * between two loudspeakers never doubles the programme or flips the pan. */
export function beachMix({ x, z }: Spot, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const dx = coast.dance.x - x,
    dz = coast.dance.z - z
  const floor = Math.hypot(dx, dz)
  const ring = unit((25 - floor) / 17)
  const floorPan = (dx * c - dz * s) / Math.max(16, floor)
  let distance = Infinity,
    side = 0,
    sum = 0
  for (const p of beachSpeakers) {
    const d = Math.hypot(p.x - x, p.z - z)
    distance = Math.min(d, distance)
    const weight = 1 / (1 + (d / 14) ** 3)
    side += (weight * ((p.x - x) * c - (p.z - z) * s)) / Math.max(7, d)
    sum += weight
  }
  const pa =
    (unit((x - 988) / 28) * unit((82 - distance) / 25) * unit((floor - 23) / 12)) / (1 + (distance / 45) ** 1.8)
  const pan = (0.75 * side) / sum
  // The sea is outside the island's signed distance field. Its gradient
  // keeps the breakers on the correct side even around the two headlands.
  const depth = seaDepth(x, z)
  const bridge = (z < 601 && Math.abs(x - 984) < causewayHalf) || (x < 629 && Math.abs(z - 984) < causewayHalf)
  const near = bridge ? 0 : unit((78 + depth) / 72) * unit((14 - depth) / 12)
  const east = near && seaDepth(x + 2, z) - seaDepth(x - 2, z)
  const south = near && seaDepth(x, z + 2) - seaDepth(x, z - 2)
  const length = Math.max(0.01, Math.hypot(east, south))
  const facing = -(east * s + south * c) / length
  const waterPan = (east * c - south * s) / length
  const sea = near ** 1.55 * (0.72 + 0.28 * facing)
  return { pa, pan, ring, floorPan, sea, waterPan, facing }
}

type Link = keyof typeof summerScript
type Slot = { from: number; to: number; text: string; clip?: Link }
function announcement(from: number, clip: Link): Slot {
  const [, duration, rate] = cuts[clip]
  return { from, to: from + duration / rate, text: summerScript[clip][0], clip }
}
const lost = announcement(8.35, 'summerLost')
const replies = [8.35, 32.28, 40.28, 48.28, 56.1, 80.28].map((at) => announcement(at, 'summerFound'))
const dedication = announcement(56, 'summerDana')
const slots: Slot[] = [announcement(0.5, 'summerID'), announcement(48.28, 'summerCourt')]
for (const start of [16, 64]) {
  const hook = [0, 1, 0, 2]
  for (let i = 0; i < hook.length; i++) {
    const from = start + i * 4
    slots.push({ from, to: from + 3.45, text: refrain[hook[i]][0] })
  }
}

/** Times are measured on the song's playhead, including after a pause.
 * A slow frame can skip a whole link without queuing it over the chorus. */
export function beachSlot(time: number, returned = false, thanked = false) {
  if (!returned && time >= lost.from && time < lost.to) return lost
  // Thank the finder in the next instrumental break. A hand-in can
  // pre-empt the call for a player, but never a sung line.
  if (returned && !thanked) for (const reply of replies) if (time >= reply.from && time < reply.to) return reply
  for (const slot of slots) if (time >= slot.from && time < slot.to) return slot
}

/** Radio Vacanța Costinești is a local wired relay, independent of the
 * dial. The dance floor and the street PA crossfade at the club entrance. */
export class Summer {
  private surf: Loop
  private wash: Loop
  private disco: Loop
  private club: BiquadFilterNode
  private dance: Take
  private take?: number
  private pan: StereoPannerNode
  private treble: BiquadFilterNode
  private pa: GainNode
  private bed: GainNode
  private song: Take
  private host: Take
  private slot?: Slot
  private called = false
  private thanked = false
  private served = 0
  private onAir = false
  private paidChorus = false
  private nextBird = 0
  private gull?: AudioBufferSourceNode
  private visiting = false
  private playing = false
  audible = false

  constructor(
    private f: Field,
    private caption: (text: string, duration: number) => void
  ) {
    this.surf = f.loop('summerSea', f.outside)
    this.wash = f.loop('summerSea', f.outside)
    this.club = f.ctx.createBiquadFilter()
    this.club.Q.value = -3
    this.club.connect(f.outside)
    this.disco = f.loop('summerRing', this.club)
    this.dance = new Take(f, f.bus(this.club, 0.82), 0.003)
    this.pan = f.ctx.createStereoPanner()
    this.pan.connect(f.outside)
    this.treble = f.ctx.createBiquadFilter()
    this.treble.Q.value = -2
    this.treble.connect(this.pan)
    // A second horn further down the strand gives the dry feed a short,
    // very quiet reflection. Both paths close before we leave the beach.
    const echo = f.ctx.createDelay(0.1)
    echo.delayTime.value = 0.057
    this.treble.connect(echo)
    echo.connect(f.bus(this.pan, 0.115))
    const bass = f.ctx.createBiquadFilter()
    bass.type = 'highpass'
    bass.frequency.value = 192
    bass.connect(this.treble)
    this.pa = f.bus(bass, 0)
    this.bed = f.bus(this.pa, 0.8)
    this.song = new Take(f, this.bed)
    const mic = f.ctx.createBiquadFilter()
    mic.type = 'peaking'
    mic.frequency.value = 2810
    mic.gain.value = 2.4
    mic.Q.value = 0.82
    mic.connect(this.pa)
    this.host = new Take(f, mic, 0.009)
  }

  private clear() {
    if (this.called) {
      this.host.stop(true)
      this.caption('', 0)
      this.called = false
    }
    this.slot = undefined
  }

  /** Release the subtitle immediately, before a priority dispatch claims it. */
  interrupt() {
    this.onAir = false
    this.clear()
  }

  private finishLink() {
    if (!this.called || !this.slot || this.song.elapsed < this.slot.to) return
    if (this.slot.clip === 'summerFound') this.thanked = true
    if (this.slot === dedication) {
      this.served++
      this.onAir = false
      this.paidChorus = this.song.elapsed < 80
    }
    this.clear()
  }

  private off() {
    if (!this.playing) return
    this.finishLink()
    this.pa.gain.setTargetAtTime(0, this.f.ctx.currentTime, 0.016)
    this.song.stop(this.song.ended)
    this.clear()
    this.playing = false
  }

  pause() {
    if (!this.visiting) return
    this.off()
    this.surf(0, 1, 0, 0.017)
    this.wash(0, 1, 0, 0.017)
    this.disco(0, 1, 0, 0.017)
    this.endDance()
    this.gull?.stop()
    this.gull = undefined
    this.visiting = this.audible = false
  }

  private endDance() {
    if (this.take === undefined) return
    this.dance.stop(true)
    this.take = undefined
  }

  /** The free-running room loop has a random head. For the judged dance
   * cut to beat zero, then follow the simulation across seeks and pauses. */
  private challenge(disc: NonNullable<SoundScene['disc']>) {
    this.off()
    this.disco(0, 1, 0, 0.008)
    this.audible = true
    const time = Math.max(0, disc.time)
    if (time >= cuts.summerRing[1]) return this.endDance()
    if (this.take !== disc.take || Math.abs(this.dance.elapsed - time) > 0.075) {
      this.endDance()
      this.take = disc.take
      this.club.frequency.setTargetAtTime(11000, this.f.ctx.currentTime, 0.003)
    }
    this.dance.play('summerRing', time)
  }

  /** A paid request borrows the foreground, without touching either
   * receiver's tuning. The personal set comes back at the last downbeat. */
  sponsored(scene: SoundScene) {
    if (this.paidChorus && this.song.elapsed >= 80) this.paidChorus = false
    if (!this.f.summerReady || (!this.paidChorus && (scene.dedication ?? 0) <= this.served)) return false
    return beachMix(scene.player, scene.yaw).pa > 0.16
  }

  private broadcast(volume: number, pan: number, busy: boolean, scene: SoundScene) {
    const now = this.f.ctx.currentTime
    this.finishLink()
    if (busy) this.onAir = false
    if (this.song.ended) {
      this.song.stop(true)
      this.clear()
    }
    const resume = !this.playing
    let slot = beachSlot(this.song.elapsed, scene.keyReturned, this.thanked)
    // Drop the needle on the eight-second pickup to the second chorus.
    // A request waits out the current sung phrase or DJ link. Count it
    // only when the spoken dedication has actually finished.
    if (this.song.elapsed >= 80) this.paidChorus = false
    const waiting = (scene.dedication ?? 0) > this.served && !this.paidChorus
    if (waiting && !this.onAir && !busy && !this.called && (!slot || slot.clip) && volume > 0.16) {
      this.clear()
      this.song.stop(true)
      this.onAir = true
      this.f.burst(now + 0.001, 710, 0.059, 0.22, 0, this.pa, 0.001)
      this.f.burst(now + 0.029, 2810, 0.04, 0.16, 0, this.pa, 0.001)
      this.song.play('summerTrain', dedication.from)
    } else this.song.play('summerTrain')
    this.playing = true
    const time = this.song.elapsed
    if (this.onAir) slot = dedication
    if (slot !== this.slot || (busy && this.called)) {
      this.clear()
      this.slot = slot
      if (slot && !busy && (resume || !slot.clip || time - slot.from < 0.45)) {
        if (slot.clip) {
          this.f.burst(now + 0.003, 3130, 0.06, 0.075, 0, this.pa, 0.001)
          this.f.burst(now + 0.024, 1640, 0.04, 0.036, 0, this.pa, 0.001)
          this.host.play(slot.clip, Math.max(0, time - slot.from))
        }
        this.called = true
        this.caption(slot.text, slot.to - time)
      }
    }
    this.pan.pan.setTargetAtTime(pan, now, 0.07)
    this.treble.frequency.setTargetAtTime(2950 + 3040 * volume, now, 0.12)
    this.pa.gain.setTargetAtTime(0.92 * volume, now, 0.066)
    const talking = this.called && slot?.clip
    this.bed.gain.setTargetAtTime(busy ? 0.25 : talking ? 0.17 : 0.83, now, talking || busy ? 0.032 : 0.17)
  }

  /** Return the amount of room to leave in the background score. */
  update(scene: SoundScene, music: boolean, busy: boolean) {
    const { f } = this
    const now = f.ctx.currentTime
    if (!scene.keyReturned) this.thanked = false
    if (scene.dedication !== undefined && scene.dedication < this.served + Number(this.onAir)) {
      this.interrupt()
      this.served = 0
      this.paidChorus = false
    }
    if (!this.visiting) {
      this.visiting = true
      this.nextBird = now + 3 + Math.random() * 4
      if (!f.summerReady) void f.prepareSummer()
    }
    if (!f.summerReady) return 0
    const mix = beachMix(scene.player, scene.yaw)
    const { sea, waterPan, ring, pa } = mix
    const breakers = scene.waterSport ? 0.63 * sea : sea
    this.surf(breakers * 0.36, 0.92, 0.53 * waterPan - 0.26, 0.21)
    this.wash(breakers * 0.19, 1.09, 0.48 * waterPan + 0.37, 0.21)
    // At sea the birds are roosting on the wreck. Their position follows
    // the hull as the camera turns, even beyond earshot of the breakers.
    const wreck = scene.waterSport?.wreck ?? 0
    const birds = wreck > 0.3 ? 0.74 * wreck : mix.facing > 0.14 ? sea : 0
    if (birds > 0.22 && now >= this.nextBird && f.radioReady && !busy) {
      const voices: AudioBufferSourceNode[] = []
      f.shot(
        'gulls',
        now + 0.015,
        0.22 * birds,
        (wreck > 0.3 ? wreckPan(scene.player, scene.yaw) : waterPan) * 0.68,
        0.9 + Math.random() * 0.2,
        f.outside,
        Infinity,
        voices
      )
      this.gull = voices[0]
      this.nextBird = now + 14 + Math.random() * 12
    }
    if (scene.disc) {
      this.challenge(scene.disc)
      return 1
    }
    this.endDance()
    const floor = music ? ring : 0
    if (floor) this.club.frequency.setTargetAtTime(650 + floor ** 2 * 9200, now, 0.11)
    this.disco((busy ? 0.26 : 0.8) * floor, 1, mix.floorPan * 0.6)
    // Let the arrival receipt finish so the first station ID can play whole.
    const ready = this.playing || !busy || scene.beach
    // Close the relay before it is masked by close splashes. A distant
    // half-word and its subtitle shouldn't follow a swimmer out to sea.
    const request = this.paidChorus || (scene.dedication ?? 0) > this.served
    let threshold = this.playing ? 0.036 : 0.07
    if (scene.waterSport) threshold = this.playing ? 0.23 : 0.27
    if (this.onAir || (scene.waterSport && request)) threshold = 0.16
    const level = scene.waterSport && !request ? pa * unit((pa - 0.23) / 0.112) : pa
    if (music && ready && pa > threshold) this.broadcast(level, mix.pan, busy, scene)
    else this.off()
    this.audible = this.playing || floor > 0.025
    return Math.max(this.playing ? pa : 0, floor, sea * 0.58)
  }
}

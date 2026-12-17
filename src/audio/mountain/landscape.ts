import { entrances, inside } from '../../carpati/places.ts'
import { elevation, terraces } from '../../carpati/terrain.ts'
import { waters } from '../../carpati/terrain/shore.ts'
import { lineAt, rope } from '../../render/carpati/cabins/line.ts'
import type { Point } from '../../world.ts'
import type { SoundScene } from '../../audio.ts'
import type { Field, Loop } from '../field.ts'
import { Take } from '../program.ts'
import { crossingAt, type Ride } from './calls.ts'
import { underRock } from './portal.ts'
import { Track } from './track.ts'

const anchors = {
  waterfall: { ...waters.cataract, z: waters.cataract.z + 27 },
  pen: inside(terraces.village, -28, 52),
  steeple: inside(terraces.village, -48, 78),
  stove: inside(entrances.chalet, -4.25, 8.35),
  drill: inside(entrances.workshop, 4.55, 5.75),
  panel: inside(entrances.hydro, 0, 9.25),
  desk: inside(entrances.control, 1.5, 0),
}
const unit = (t: number) => Math.max(0, Math.min(1, t))

export function ear(player: Point, yaw: number, ride?: Ride | null) {
  const pos = ride ? crossingAt(ride) : undefined
  const p = pos === undefined ? player : lineAt(pos)
  const y = pos === undefined ? elevation(p.x, p.z) : rope(pos)
  if (ride) yaw = entrances.cableLow.yaw + (ride.ascending ? 0 : Math.PI) + (ride.look ?? 0)
  const right = Math.cos(yaw),
    front = -Math.sin(yaw)
  const listen = (target: Point, reach: number, height = 0) => {
    const dx = target.x - p.x,
      dz = target.z - p.z
    const d = Math.hypot(dx, dz, height)
    return { gain: unit(1 - d / reach) ** 1.37, pan: (0.89 * (dx * right + dz * front)) / Math.max(1.7, d) }
  }
  return { p, y, yaw, listen }
}

/** The hero remains by the ticket window until landing. Street sounds
 * must leave that window behind, including footsteps and passing cars. */
export function aboard(scene: SoundScene, ride: Ride): SoundScene {
  const { p, yaw } = ear(scene.player, scene.yaw, ride)
  return {
    ...scene,
    player: p,
    yaw,
    traffic: undefined,
    pedestrians: undefined,
    patrols: undefined,
    fires: undefined,
  }
}

export class Landscape {
  private wind: Loop
  private cataract: Loop
  private spray: Loop
  private stove: Loop
  private machinery: Loop
  private calls: Track
  private tape: Take
  private volume: GainNode
  private pan: StereoPannerNode
  private birds = 0
  private sheep = 0
  private peal = 0
  private tools = 0
  private nextSong = 0
  private desk = false
  constructor(private f: Field) {
    this.wind = f.loop('passWind', f.outside)
    this.cataract = f.loop('passFalls', f.outside)
    this.spray = f.loop('passFalls', f.outside)
    this.stove = f.loop('fire', f.outside)
    this.machinery = f.loop('mill', f.outside)
    this.calls = new Track(f, f.outside)
    const radio = f.ctx.createBiquadFilter()
    radio.type = 'bandpass'
    radio.frequency.value = 1470
    radio.Q.value = 0.49
    this.pan = f.ctx.createStereoPanner()
    this.volume = f.bus(this.pan, 0)
    this.pan.connect(f.music)
    radio.connect(this.volume)
    this.tape = new Take(f, radio)
  }

  pause() {
    this.calls.stop()
    this.tape.stop(true)
    for (const sound of [this.wind, this.cataract, this.spray, this.stove, this.machinery]) sound(0, 1, 0, 0.027)
    this.desk = false
  }

  update(p: Point, yaw: number, ride: Ride | null | undefined, desk: boolean) {
    const now = this.f.ctx.currentTime
    const earshot = ear(p, yaw, ride),
      listen = earshot.listen
    const height = unit(earshot.y / 226)
    const shelter = 1 - underRock(p)
    const gust = Math.sin(0.68 * now) + 0.45 * Math.sin(now * 1.9)
    const wind = ride ? (ride.view ? 0.212 : 0.067) : 0.055 + 0.112 * height
    this.wind(
      wind * (1 + 0.12 * gust) * shelter,
      0.79 + 0.2 * height + 0.011 * gust,
      0.53 * Math.sin(earshot.yaw + 0.24 * gust),
      0.23
    )
    const { cataract } = waters
    const falls = listen(anchors.waterfall, 275, cataract.y - earshot.y)
    this.cataract(0.263 * falls.gain, 0.85, falls.pan, 0.21)
    this.spray(0.19 * falls.gain ** 2, 1.073 + 0.028 * gust, falls.pan * 0.75, 0.18)
    const stove = listen(anchors.stove, 19)
    this.stove(0.266 * stove.gain, 0.98, stove.pan, 0.13)
    const hydro = listen(anchors.panel, 32)
    this.machinery(0.149 * hydro.gain, 0.7, hydro.pan, 0.24)
    const drill = listen(anchors.drill, 22)
    if (drill.gain && now >= this.tools) {
      this.calls.shot('lathe', drill.gain * 0.287, drill.pan, 1.11)
      this.calls.shot('clang', drill.gain * 0.128, drill.pan, 0.84, 1.66)
      this.tools = now + 5 + Math.random() * 5
    }
    if (now > this.birds && shelter > 0.93) {
      const high = height > 0.57
      const close = Math.random() < 0.58
      const pan = (Math.random() > 0.5 ? 1 : -1) * (0.33 + 0.44 * Math.random())
      const who = high ? 'passHawk' : close ? 'passThrush' : 'passCuckoo'
      const gain = (high ? 0.073 : 0.11) * (ride ? 0.48 : 1)
      this.calls.shot(who, gain, pan, 0.91 + 0.19 * Math.random())
      if (!high)
        this.calls.shot(who, close ? 0.051 : 0.088, close ? -pan : pan, close ? 1.18 : 0.984, close ? 1.51 : 0.888)
      this.birds = now + (high ? 9 : 5) + Math.random() * 8
    }
    const pen = listen(anchors.pen, 51)
    if (pen.gain && now > this.sheep) {
      this.calls.shot('passBell', 0.24 * pen.gain, pen.pan, 0.83 + 0.4 * Math.random())
      this.calls.shot('passBell', 0.113 * pen.gain, pen.pan * 0.82, 1.21, 0.43)
      this.sheep = now + 1.57 + Math.random() * 3.84
    }
    const tower = listen(anchors.steeple, 178)
    if (tower.gain > 0.21 && now > this.peal) {
      this.calls.shot('passSteeple', 0.225 * tower.gain, tower.pan, 0.92)
      this.calls.shot('passSteeple', 0.156 * tower.gain, tower.pan, 0.91, 1.23)
      this.peal = now + 73
    }
    const speaker = listen(anchors.desk, 33)
    const playing = desk && speaker.gain > 0
    if (this.desk || playing) {
      this.volume.gain.setTargetAtTime(playing ? speaker.gain * 0.62 : 0, now, 0.064)
      this.pan.pan.setTargetAtTime(speaker.pan, now, 0.09)
      if (!playing) this.tape.stop()
      else if (this.tape.ended) {
        this.tape.stop(true)
        this.nextSong = now + 27
      } else if (now > this.nextSong) this.tape.play('passSong')
      this.desk = playing
    }
  }
}

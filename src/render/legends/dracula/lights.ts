import * as T from 'three'
import { sunSlope, type Night } from '../../../legends/dracula/night.ts'
import { flames, footing, type Flame } from '../../../legends/dracula/plan.ts'
import { torches } from './court.ts'
import { outlook, zoneOf, type ZoneId } from './rooms.ts'

const { sin, cos, max, min, hypot, exp } = Math
/** Electric light, while the county has any to spare: one bulb of forty
 * watts in a chandelier for twenty-four, and the tube over reception. */
export const bulbs: readonly Flame[] = [
  { room: 'hall', x: 9.2, y: 6.02, z: 1.2, power: 13, reach: 15, kind: 'bulb' },
  { room: 'hall', x: 0.9, y: 4.1, z: 9.85, power: 4.2, reach: 7, kind: 'bulb' },
  { room: 'vestibule', x: -8, y: 3.7, z: 4.7, power: 2.6, reach: 7, kind: 'bulb' },
  { room: 'library', x: -7, y: 3.6, z: -3.4, power: 4.4, reach: 8, kind: 'bulb' },
  { room: 'dining', x: 10, y: 3.4, z: 20.2, power: 5, reach: 9, kind: 'bulb' },
  { room: 'gallery', x: 1.5, y: 8.7, z: 2, power: 3, reach: 8, kind: 'bulb' },
  { room: 'guest', x: -7, y: 8.3, z: 7.6, power: 3.4, reach: 8, kind: 'bulb' },
  { room: 'office', x: -7, y: 8.3, z: -3.6, power: 3.4, reach: 8, kind: 'bulb' },
  { room: 'cellar', x: -17, y: -1.4, z: -8.4, power: 3, reach: 8, kind: 'bulb' },
]
/** Moonlight through the clock faces, and what gets into the cellar. */
const pale: readonly Flame[] = [
  { room: 'tower', x: -1.2, y: 13.6, z: -27.2, power: 2.6, reach: 7, kind: 'moon' },
  { room: 'tower', x: 4.4, y: 13.6, z: -27.2, power: 2.6, reach: 7, kind: 'moon' },
  { room: 'cellar', x: -10.4, y: -2.3, z: -4.8, power: 0.6, reach: 6, kind: 'moon' },
]
/** The candle Ilie carries once the batteries are gone. It moves. */
export const carried: Flame = { room: 'hall', x: 0, y: 0, z: 0, power: 0.85, reach: 6, kind: 'candle' }
export const allFlames: readonly (Flame & { size?: number })[] = [
  ...flames,
  ...bulbs,
  ...pale,
  ...torches,
  carried,
]
const old = new Set<Flame>(torches)

type Hour = 'evening' | 'night' | 'dawn' | 'day' | 'morning' | 'court'
type Air = {
  /** Sun or moon, and how it falls: tangent of its height, drift south. */
  ray: number
  power: number
  rise: number
  slope: number
  sky: number
  ground: number
  ambient: number
  /** Window glass, from inside. */
  pane: number
  glass: number
  haze: number
  far: number
  dust: number
}
const airs: Record<Hour, Air> = {
  evening: {
    ray: 0x7f9ccc,
    power: 0.5,
    rise: 0.62,
    slope: 0.3,
    sky: 0x6a6f80,
    ground: 0x3a2f28,
    ambient: 0.9,
    pane: 0x31405c,
    glass: 0.75,
    haze: 0x14151a,
    far: 52,
    dust: 0.02,
  },
  night: {
    ray: 0x9db8ec,
    power: 3.1,
    rise: 0.62,
    slope: 0.3,
    sky: 0x5f76a4,
    ground: 0x24242c,
    ambient: 1.05,
    pane: 0x4a6aa4,
    glass: 0.95,
    haze: 0x0e1522,
    far: 42,
    dust: 0.042,
  },
  // 1462: a moon that knows its business, and pitch pine.
  court: {
    ray: 0x9db8ec,
    power: 2.4,
    rise: 0.62,
    slope: 0.3,
    sky: 0x6c6a80,
    ground: 0x553420,
    ambient: 1.15,
    pane: 0x4a6aa4,
    glass: 0.95,
    haze: 0x17110e,
    far: 56,
    dust: 0.036,
  },
  dawn: {
    ray: 0xffbd82,
    power: 11,
    rise: 0.516,
    slope: sunSlope,
    sky: 0x8a8aa0,
    ground: 0x5a4030,
    ambient: 0.55,
    pane: 0xffc496,
    glass: 2.1,
    haze: 0x2a2020,
    far: 60,
    dust: 0.085,
  },
  day: {
    ray: 0xffe6c0,
    power: 9,
    rise: 0.75,
    slope: 0.12,
    sky: 0xb8c4d4,
    ground: 0x6a5a48,
    ambient: 1.05,
    pane: 0xdfe8f0,
    glass: 1.9,
    haze: 0x3a3c40,
    far: 70,
    dust: 0.06,
  },
  // Coffee at the desk. The sun falls to either side of the porter.
  morning: {
    ray: 0xffcf98,
    power: 22,
    rise: 0.44,
    slope: 0.1,
    sky: 0xaab2c4,
    ground: 0x8a7258,
    ambient: 8,
    pane: 0xffe2b8,
    glass: 2,
    haze: 0x2c2926,
    far: 66,
    dust: 0.3,
  },
}
/** Rooms with windows the light comes through, and the box its shadows
 * are drawn in. Those on the west side borrow the moon for themselves. */
type Reach = { x: number; y: number; z: number; r: number; into: 1 | -1 }
const reaches: Partial<Record<ZoneId, Reach>> = {
  hall: { x: 8, y: 3.4, z: 0, r: 16.4, into: -1 },
  dining: { x: 9, y: 2, z: 20, r: 9.6, into: -1 },
  guest: { x: -7, y: 7, z: 7.6, r: 8.4, into: 1 },
  office: { x: -7, y: 7, z: -3.6, r: 8.4, into: 1 },
}

/** The torch's pool of light, or the plain round one of a tin shade. */
export function cookie(plain = false) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, 256, 256)
  const spill = g.createRadialGradient(128, 128, 0, 128, 128, 126)
  for (const [at, v] of [
    [0, 255],
    [0.2, 236],
    [0.36, 150],
    [0.5, 118],
    [0.62, 128],
    [0.72, 82],
    [0.9, 26],
    [1, 0],
  ])
    spill.addColorStop(at, `rgb(${v},${v},${v})`)
  g.fillStyle = spill
  g.fillRect(0, 0, 256, 256)
  if (plain) {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 256, 256)
    return new T.CanvasTexture(c)
  }
  // A scratched reflector from the ironmonger's in Bistrița.
  g.strokeStyle = 'rgba(0,0,0,.16)'
  g.lineWidth = 5
  g.beginPath()
  g.ellipse(120, 134, 44, 39, 0.5, 0.4, 3.6)
  g.stroke()
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

/** A fixed set of lamps, so no shader is ever compiled twice. Flames share
 * a few point lights between them: the ones that matter from here. */
export function lighting(scene: T.Scene, quality: number) {
  const soft = new T.HemisphereLight(0xffffff, 0x000000, 0.4)
  const ray = new T.DirectionalLight(0xffffff, 0)
  const size = [768, 1536, 2048][quality]
  ray.castShadow = true
  ray.shadow.mapSize.set(size, size)
  ray.shadow.bias = -0.0004
  ray.shadow.normalBias = 0.035
  ray.shadow.radius = 2.4
  const torch = new T.SpotLight(0xffe2b4, 0, 28, 0.54, 0.9, 1.75)
  torch.castShadow = true
  torch.shadow.mapSize.setScalar(quality ? 1024 : 512)
  torch.shadow.bias = -0.0012
  torch.shadow.normalBias = 0.02
  torch.shadow.camera.near = 0.25
  torch.map = cookie()
  const pool = Array.from({ length: quality ? 5 : 3 }, () => ({
    light: new T.PointLight(0xffa355, 0, 9, 1.9),
    flame: -1,
    weight: 0,
  }))
  scene.add(soft, ray, ray.target, torch, torch.target, ...pool.map((p) => p.light))
  const fog = new T.Fog(0x000000, 3, 46)
  scene.fog = fog
  scene.background = new T.Color()
  /** Shadow casters over the roofs: beams alone leave cracks of light. */
  const lid = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })
  for (const [x, y, z, w, d] of [
    [8, 10.7, 0, 19, 28.6],
    [9.8, 4.75, 20, 14, 13.6],
    [-7, 9.15, 1.5, 14, 23],
    [-7, 4.8, -3.5, 14, 13],
  ]) {
    const roof = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(x, y, z), lid)
    roof.name = 'Acoperiș'
    roof.castShadow = true
    scene.add(roof)
  }
  const now = {
    ...airs.night,
    ray: new T.Color(),
    sky: new T.Color(),
    ground: new T.Color(),
    pane: new T.Color(),
    haze: new T.Color(),
  }
  const tone = new T.Color(),
    chill = new T.Color(0x3f5f9a)
  /** What the change at midnight does to the flames and to the air. */
  const draught = { flame: 1, cold: 0 }
  let fresh = true
  let reach: Reach = reaches.hall!
  let strength = 1
  const taken = new Set<number>()
  const worth = new Float32Array(allFlames.length)
  const lit = new Array(allFlames.length).fill(1) as number[]

  function hourOf(n: Night | undefined, day: boolean): Hour {
    if (n?.memory) return 'court'
    if (!n) return day ? 'morning' : 'evening'
    if (n.mode === 'visit') return n.day ? 'day' : 'evening'
    if (n.scene?.name === 'finale' || (n.dawn && n.scene?.name !== 'caught')) return 'dawn'
    return n.power ? 'evening' : 'night'
  }
  return {
    ray,
    torch,
    now,
    lit,
    draught,
    get reach() {
      return reach
    },
    /** How much of the ray's strength is up, for the beams of dust. */
    get strength() {
      return strength
    },
    /** `cut` settles everything at once: a new scene has begun. */
    update(
      n: Night | undefined,
      day: boolean,
      zone: ZoneId,
      eye: T.Vector3,
      focus: T.Vector3,
      time: number,
      dt: number,
      cut: boolean,
      held?: { torch: T.Vector3; flame: T.Vector3 }
    ) {
      const hour = hourOf(n, day)
      const to = airs[hour]
      const k = fresh || cut ? 1 : 1 - exp(-dt * (hour === 'night' ? 5 : 1.4))
      now.ray.lerp(tone.setHex(to.ray), k)
      now.sky.lerp(tone.setHex(to.sky), k)
      now.ground.lerp(tone.setHex(to.ground), k)
      now.pane.lerp(tone.setHex(to.pane), k)
      now.haze.lerp(tone.setHex(to.haze), k)
      for (const key of ['power', 'rise', 'slope', 'ambient', 'glass', 'far', 'dust'] as const)
        now[key] += (to[key] - now[key]) * k
      const { flame, cold } = draught
      soft.color.copy(now.sky).lerp(chill, 0.7 * cold)
      soft.groundColor.copy(now.ground)
      // Cellars never see the sky.
      const under = zone === 'cellar' || zone === 'crypt'
      soft.intensity = now.ambient * (under ? 0.62 : zone === 'entry' || zone === 'library' ? 0.8 : 1)
      // His eyes get used to the dark in there.
      if (n?.hidden) soft.intensity *= 1.9
      fog.color.copy(now.haze)
      ;(scene.background as T.Color).copy(now.haze)
      fog.far = now.far

      // Moving the ray to another wing happens in the dark between two.
      const want = reaches[zone] ?? reach
      if (want !== reach) {
        strength = fresh || cut ? 0 : max(0, strength - dt * 4)
        if (!strength) reach = want
      } else strength = min(1, fresh || cut ? 1 : strength + dt * 2.5)
      const { x, y, z, r, into } = reach
      ray.color.copy(now.ray)
      ray.intensity = now.power * strength * (reaches[zone] || zone === 'library' || zone === 'entry' ? 1 : 0)
      ray.target.position.set(x, y, z)
      const far = 27
      const len = hypot(1, now.rise, now.slope)
      ray.position.set(x - (into * far) / len, y + (now.rise * far) / len, z - (now.slope * far) / len)
      const c = ray.shadow.camera
      if (c.right !== r) {
        Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: far + r + 6 })
        c.updateProjectionMatrix()
      }

      if (n) {
        const { hero } = n
        const s = sin(n.yaw),
          c = cos(n.yaw),
          y = footing(hero) + 1.18 - 0.42 * hero.crouch
        const turning = n.scene?.name === 'midnight' || n.scene?.name === 'finale'
        torch.intensity = n.torch && !n.hidden && !n.act && !turning ? 360 : 0
        torch.color.setHex(0xffe2b4)
        const lens = held?.torch
        if (lens) torch.position.set(lens.x - 0.24 * s, lens.y, lens.z - 0.24 * c)
        else torch.position.set(hero.x + 0.24 * c - 0.42 * s, y, hero.z - 0.24 * s - 0.42 * c)
        // Where the middle of the picture is, some way ahead.
        const reach = 9 * cos(n.pitch)
        torch.target.position.set(
          hero.x + 0.3 * c - reach * s,
          y + 0.35 - 9 * sin(n.pitch),
          hero.z - 0.3 * s - reach * c
        )
        if (n.scene?.name === 'caught') {
          // Dropped, still burning, and unkind to everybody's chin.
          const { count } = n
          const f = footing(count)
          torch.intensity = 13 * min(1, max(0, 3.1 - n.scene.time) * 1.4)
          torch.position.set(
            count.x - 0.95 * sin(count.yaw - 0.35),
            f + 0.45,
            count.z - 0.95 * cos(count.yaw - 0.35)
          )
          torch.target.position.set(count.x, f + 1.62, count.z)
        }
        if (n.scene?.name === 'wake') {
          // The candle by the frame, on the face next to it.
          const { count } = n
          const f = footing(count)
          torch.color.setHex(0xffc486)
          torch.intensity = 7
          torch.position.set(count.x + 1.9, f + 1.95, count.z + 0.75)
          torch.target.position.set(count.x, f + 1.5, count.z)
        }
        if (n.scene?.name === 'finale') {
          // The sun finds him while he turns back, and he stays where he is.
          const { count } = n
          const risen = 1 - count.turn
          soft.intensity *= 1 + risen
          torch.color.setHex(airs.dawn.ray)
          torch.intensity = 150 * risen
          torch.position.set(count.x + 9.8, 4.6, count.z - 9.8 * sunSlope)
          torch.target.position.set(count.x, 1.2, count.z)
        }
        carried.room = hero.room.id
        const wick = held?.flame ?? torch.position
        carried.x = wick.x
        carried.y = wick.y
        carried.z = wick.z
        if (n.memory) {
          // The hearth throws the council's shadows across the hall.
          torch.color.setHex(0xff8a40)
          torch.intensity = 150 * (0.88 + 0.07 * sin(time * 8.3) + 0.05 * sin(time * 14.1))
          torch.position.set(1.25, 1.15, -1)
          torch.target.position.set(9.2, 1.25, -0.6)
        }
      } else torch.intensity = 0

      // Flames: the bright, the close and the visible.
      const power = !n?.memory && (n ? n.power && !n.day : !day)
      const near = outlook.get(zone)!
      for (let i = 0; i < allFlames.length; i++) {
        const f = allFlames[i]
        lit[i] =
          f === carried
            ? Number(!!n?.candle && !n.hidden && !n.memory)
            : old.has(f)
              ? Number(!!n?.memory)
              : f.kind === 'bulb'
                ? power
                  ? i === flames.length && sin(time * 31) > 0.985
                    ? 0.4
                    : 1
                  : 0
                : flame
        const own = zoneOf[f.room]
        const d = min(
          hypot(f.x - focus.x, f.y - focus.y, f.z - focus.z),
          1.4 * hypot(f.x - eye.x, f.y - eye.y, f.z - eye.z)
        )
        worth[i] = lit[i] && near.has(own) ? ((own === zone ? 1 : 0.4) * f.power) / (1.5 + d * d * 0.12) : 0
      }
      taken.clear()
      for (const p of pool) if (p.flame >= 0) taken.add(p.flame)
      for (const p of pool) {
        let better = -1
        const mine = p.flame >= 0 ? worth[p.flame] : 0
        for (let i = 0; i < worth.length; i++)
          if (!taken.has(i) && worth[i] > max(mine * 1.3, better < 0 ? 0 : worth[better])) better = i
        // Give up the weakest first: only one slot may covet each flame.
        if (better >= 0 || !mine) {
          p.weight = fresh || cut ? 0 : max(0, p.weight - dt * 5)
          if (!p.weight) {
            p.flame = better
            if (better >= 0) taken.add(better)
          }
        } else p.weight = min(1, fresh || cut ? 1 : p.weight + dt * 4)
        if ((fresh || cut) && p.flame >= 0) p.weight = 1
        const { light } = p
        const f = allFlames[p.flame]
        if (!f) {
          light.intensity = 0
          continue
        }
        const s = p.flame * 7.3
        const flicker =
          f.kind === 'moon'
            ? 1
            : f.kind === 'bulb'
              ? lit[p.flame]
              : 0.86 +
                0.07 * sin(time * 9.1 + s) +
                0.05 * sin(time * 15.7 + s * 2) +
                0.04 * sin(time * 23.9 + s * 3)
        const sway = f.kind === 'bulb' || f.kind === 'moon' ? 0 : 0.012
        light.position.set(
          f.x + sway * sin(time * 7.7 + s),
          f.y + (f.kind === 'fire' ? 0.35 : 0.07),
          f.z + sway * sin(time * 6.1 + s)
        )
        if (f.kind === 'fire') light.position.x += f.x > 8 ? -0.55 : 0.55
        if (f === carried && n) {
          // Held at arm's length: it lights the room before his nose.
          light.position.x -= 0.4 * sin(n.yaw)
          light.position.y += 0.22
          light.position.z -= 0.4 * cos(n.yaw)
        }
        if (f.kind === 'moon') light.color.copy(now.pane)
        else light.color.setHex(f.kind === 'bulb' ? 0xffd29a : f.kind === 'fire' ? 0xff8a40 : 0xffaa60)
        light.distance = f.reach * 1.9
        light.intensity = 7.4 * f.power * flicker * p.weight * (f.kind === 'bulb' || f.kind === 'moon' ? 1 : flame)
      }
      fresh = false
    },
  }
}
export type Lighting = ReturnType<typeof lighting>

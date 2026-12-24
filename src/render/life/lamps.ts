import { groundY } from '../carpati/grade.ts'
import { lamps as borgoLamps } from '../../borgo/sites.ts'
import { mountainClerks } from '../../carpati/places.ts'
import type * as T from 'three'
import { place, type Lot } from '../../life/places.ts'
import { distance, type Point } from '../../world.ts'
import type { Life } from '../../life/life.ts'
import { floodlit, lampsLit } from '../../legends/hagi/places.ts'
import { unireaFloor } from '../../outer-capital.ts'
import { borgo } from '../../borgo.ts'
import { lamps as lanterns } from '../legends/dracula/castle.ts'
import { campfire } from '../../litoral/epava/finds.ts'
import { boom } from '../../litoral/epava/boom.ts'
import { deckAt } from '../../litoral/epava/plan.ts'
import { toWorld } from '../../litoral/epava/frame.ts'

type Lamp = Point & { y: number; color: number; strength: number; distance: number; shimmer: number }
function bulb(at: Point, y: number, color: number, strength: number, shimmer = 0): Lamp {
  return { ...at, y, color, strength, distance: 0, shimmer }
}
export function localLights() {
  const fixtures: Lamp[] = [
    ...Object.values(mountainClerks).map((p) => bulb(p, groundY(p) + 2.69, 0xffd69f, 8.05)),
    ...borgoLamps.map((p) => bulb(p, groundY(p) + p.up, 0xffb964, p.power)),
    bulb({ x: 1016.5, z: 932.76 }, 2.68, 0xffddb5, 9.5),
    bulb({ x: 1014.25, z: 931.7 }, 2.47, 0x98bdff, 4.54),
    bulb({ x: 1033, z: 843.14 }, 2.92, 0xffd074, 13),
    bulb({ x: 1016.12, z: 1052.27 }, 2.74, 0xffce98, 13.2),
    bulb({ x: 1015.6, z: 1049.24 }, 2.58, 0xffbc8b, 9),
    bulb({ x: 1018.6, z: 1056 }, 3.21, 0x93d4ff, 19),
    bulb({ x: -673, z: 347.2 }, 2.5, 0xffd498, 17),
    bulb({ x: -674, z: 358.7 }, 4.18, 0xc0eaff, 38),
    bulb({ x: -674, z: 361.65 }, 4.18, 0xffe6be, 34),
    bulb({ x: -1038, z: -274.8 }, 4.18, 0xffddb4, 38),
    bulb({ x: -1034.1, z: -273.9 }, 4.51, 0xffad73, 32),
    bulb({ x: -1041.9, z: -273.9 }, 4.51, 0x93d4ff, 41),
    // Sala de gimnastică: the pendants over the beam, and the window wall behind it.
    bulb({ x: 1096.6, z: -299.4 }, 4.7, 0xffd9a6, 30),
    bulb({ x: 1099.4, z: -309.6 }, 4.4, 0xdce8ff, 34),
    bulb({ x: 1085.4, z: -301.5 }, 4.7, 0xffd9a6, 26),
  ]
  const add = (id: Lot, x: number, z: number, y: number, color: number, power: number, shimmer = 0) =>
    fixtures.push(bulb(place(id, x, z), y, color, power, shimmer))
  add('alimentara', -6.65, 14.46, 3.8, 0xc0e9fa, 32)
  add('alimentara', -9.78, 10.51, 3.15, 0xffd69a, 27)
  add('alimentara', -5.89, 17.71, 3.8, 0xffcf99, 29)
  add('alimentara', -15.01, 16.69, 3.83, 0xd1ffec, 43)
  add('alimentara', -19.595, 11.365, 2.358, 0xffe6bb, 8.8)
  add('alimentara', -20.114, 16.055, 3.038, 0xacebdf, 31)
  add('alimentara', 9.2, 10.28, 3.08, 0xffe6be, 31)
  add('alimentara', 2.2, 5.51, 4.55, 0xebbc79, 21)
  add('factory', -9.75, 13.26, 4.55, 0xf5bd74, 69, 0.04)
  add('factory', 7.53, 13.11, 4.32, 0xffce88, 69)
  add('factory', -5.35, 16.35, 3.39, 0x6acbff, 39)
  add('factory', 11.38, 17.43, 3.79, 0x62d9ff, 43, 0.07)
  add('factory', -16.55, 20.44, 2.77, 0xff7121, 109, 0.24)
  add('factory', 0.02, 6.52, 5.43, 0xffe9ad, 67)
  add('factory', -0.81, 26.67, 5.81, 0xffd58f, 78)
  add('promenade', -20.3, 15.92, 3.49, 0xffbc8c, 34)
  add('promenade', -17.14, 18.15, 3.77, 0xd8fff4, 19)
  add('promenade', -17.2, 9.21, 3.73, 0xff7c70, 28)
  add('promenade', -1.7, 8.38, 3.26, 0xffefb5, 22)
  add('promenade', 7.8, 11.31, 3.97, 0xa2e9ff, 36)
  add('promenade', 19.7, 14.32, 3.51, 0xffe4aa, 35)
  add('promenade', 28.26, 16.27, 3.47, 0xe5f9ff, 37)
  add('village', -8.29, 17.83, 3.24, 0xffb565, 22, 0.12)
  add('village', -3.85, 13.95, 3.68, 0xffbd66, 27)
  add('village', 4.61, 21.13, 3.94, 0xffc284, 36, 0.094)
  add('village', -1.19, 27.93, 1.42, 0xff7e24, 24, 0.23)
  add('village', 12.77, 30.37, 3.06, 0xffc46a, 21)
  fixtures.push(
    bulb(unireaFloor.clothes, 3.96, 0xffdeac, 48),
    bulb(unireaFloor.fitting, 3.55, 0xbde4ec, 32),
    bulb(unireaFloor.entry, 4.5, 0xf6d395, 47),
    bulb({ x: 7, z: 1068 }, 4.33, 0xf3dcaa, 62),
    bulb({ x: 0, z: 1081 }, 4.38, 0xc5efff, 61)
  )
  const { castle } = borgo
  for (const l of lanterns)
    fixtures.push(bulb({ x: castle.x + l.x, z: castle.z + l.z }, castle.y + l.y, 0xffb46a, l.power, 0.05))
  const ring = [
    bulb({ x: 1016.11, z: 779.4 }, 2.05, 0xff3d1d, 12),
    bulb({ x: 1020.41, z: 780.3 }, 2.53, 0x1568ff, 21),
    bulb({ x: 1018, z: 783.76 }, 2.94, 0xffd5a5, 27),
  ]
  // The rooms of No. 16 carry their own baked light. These fall on whoever
  // walks about in them, so each hangs where its bulb or candle is drawn.
  const living = [
    bulb(place('alimentara', 21.2, 16.3), 2.93, 0xffc488, 21),
    bulb(place('alimentara', 20.5, 24.7), 2.82, 0xedc28c, 23),
    bulb(place('alimentara', 4.95, 17.1), 2.05, 0xffc27c, 12),
    bulb(place('alimentara', 5, 24.4), 2.27, 0xffc27c, 13),
    bulb(place('alimentara', 12.5, 21.5), 2.4, 0xffc27c, 17),
    bulb(place('alimentara', 15.21, 23.89), 2.48, 0xff9f65, 7),
    bulb(place('alimentara', 7.05, 16.3), 0.9, 0x86b4ff, 1.2, 0.12),
  ]
  const candles = [
    bulb(place('alimentara', 16.65, 24.601), 1.179, 0xff9d40, 3.2, 0.15),
    bulb(place('alimentara', 4.95, 17.1), 1.08, 0xff9a45, 4.6, 0.11),
    bulb(place('alimentara', 7.42, 18.86), 1.27, 0xff9a45, 2.3, 0.13),
    bulb(place('alimentara', 13.99, 26.795), 1.108, 0xff973e, 2.08, 0.16),
    bulb(place('alimentara', 10.124, 26.772), 1.108, 0xff973e, 2.29, 0.21),
    bulb(place('alimentara', 5.2, 27.3), 1.05, 0x7f9cff, 1.1, 0.05),
    bulb(place('alimentara', 20.474, 25.79), 1.186, 0x789fd8, 1.63),
    bulb(place('alimentara', 21.317, 14.124), 2.019, 0x8be4ff, 2.85),
  ]
  const screen = bulb(place('alimentara', 11.926, 26.182), 1.337, 0x87d9ff, 5.67, 0.121)
  const [fx, fy, fz] = toWorld(campfire.x, deckAt(campfire.x) + 0.62, campfire.z)
  const camp = bulb({ x: fx, z: fz }, fy, 0xff8a35, 15, 0.16)
  const torch = bulb({ x: 0, z: 0 }, 0, 0xffe2b0, 9)
  const aboard = [camp, torch]
  const nearby: Lamp[] = []
  const spans: Lamp[] = []
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 5; i++) spans.push(bulb({ x: 984 + 8.08 * s, z: 548.5 + i * 16.8 }, 5.7, 0xffcf85, 58))
    for (let i = -4; i <= 4; i++)
      if (i !== -1) spans.push(bulb({ x: 548.5 + i * 21.6, z: 984 + 6.37 * s }, 6.6, 0xffd69f, 71))
  }
  return (p: Point, lights: T.PointLight[], t: number, life: Life) => {
    nearby.length = 0
    // The three masts on the ground that do not carry the shadow light.
    const flood = lampsLit(life.hour) > 0 && floodlit(p)
    lights.forEach((lamp, i) => {
      lamp.distance = flood ? 190 : 13
      if (!flood) return
      lamp.position.set(flood[i].x, 25, flood[i].z)
      lamp.color.setHex(0xfff1de)
      lamp.intensity = flood[i].power * lampsLit(life.hour)
    })
    if (flood) return 3
    const inside = life.home.flat
    const club =
      life.holiday?.disc ||
      (life.hour >= 18 && life.hour <= 22 && Math.abs(p.x - 1018) < 12 && Math.abs(p.z - 780) < 14)
    if (club) {
      const theta = ((life.holiday?.disc?.time ?? t) * Math.PI) / 0.46875
      ring[0].x = 1015.82 + 0.84 * Math.cos(theta * 0.5)
      ring[1].z = 780.14 + 1.39 * Math.sin(theta * 0.25)
      ring[0].strength = 13 + 4.4 * Math.cos(theta)
      ring[1].strength = 24 - 6 * Math.cos(theta)
    }
    const { ship } = life.aquatics
    const night = life.hour < 6.1 || life.hour > 19.4
    if (ship.aboard) {
      const { x, y, z, yaw } = ship.walker
      // Held out in front, short of whatever stands there.
      const sx = -Math.sin(yaw),
        sz = -Math.cos(yaw)
      const reach = Math.max(0.24, boom(x, y + 1.2, z, sx, 0, sz, 1) - 0.12)
      ;[torch.x, torch.y, torch.z] = toWorld(x + sx * reach, y + 1.2, z + sz * reach)
      torch.strength = night ? 7 * Math.max(0.3, reach) : 0
      camp.strength = campfire.lit(life.hour) ? 15 : 0
    }
    const crossing = Math.abs(Math.min(p.x, p.z) - 548.5) < 117 && Math.abs(Math.max(p.x, p.z) - 984) < 24
    const local = crossing
      ? spans
      : ship.aboard
        ? aboard
        : club
          ? ring
          : inside
            ? life.home.blackout
              ? candles
              : living
            : fixtures
    for (const f of local) {
      if (Math.abs(f.x - p.x) > 25 || Math.abs(f.z - p.z) > 25) continue
      f.distance = distance(f, p)
      if (f.distance < 24) nearby.push(f)
    }
    if (inside && !life.home.blackout && life.home.power) {
      screen.distance = distance(screen, p) - 2.4
      nearby.push(screen)
    }
    nearby.sort((a, b) => a.distance - b.distance)
    for (let i = 0; i < Math.min(nearby.length, 3); i++) {
      const f = nearby[i],
        lamp = lights[i]
      lamp.position.set(f.x, f.y, f.z)
      lamp.color.setHex(f.color)
      lamp.intensity = f.strength * (1 + Math.sin(11.9 * t + f.x) * f.shimmer)
      if (crossing)
        lamp.intensity *=
          Math.min(1, Math.max(0, Math.abs(life.hour - 12) - 6.42)) *
          Math.min(1, Math.max(0, (14 - f.distance) / 4))
    }
    return Math.min(3, nearby.length)
  }
}

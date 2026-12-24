import { fightPlaza, heistSpot, orbitalLength, orbitalRoad, outerStops, portGallery } from '../outer.ts'
import type { Pose } from '../world.ts'
import { storage } from '../storage.ts'

export const challenges = ['fight', 'heist', 'gallery', 'circuit'] as const
export type Challenge = (typeof challenges)[number]
export const isChallenge = (id: string): id is Challenge => challenges.some((v) => v === id)

export const venues = {
  fight: {
    title: 'The night shift',
    site: 'Luna Park',
    goal: fightPlaza,
    style: 16,
    sport: 'Boxing',
    sub: 'Outlast three challengers under the big wheel.',
    keys: [
      ['J', 'Combo'],
      ['V', 'Heavy'],
      ['G', 'Guard'],
      ['Z', 'Dodge'],
    ],
  },
  heist: {
    title: 'Motorcade',
    site: 'Uzinele Roșii',
    goal: heistSpot,
    style: 0,
    sport: 'Pursuit',
    sub: 'Take the Ministry van and lose the patrols with it intact.',
    keys: [
      ['F', 'Take van'],
      ['W S', 'Drive'],
      ['A D', 'Steer'],
      ['Space', 'Handbrake'],
    ],
  },
  gallery: {
    title: 'Sound check',
    site: 'Portul Liber',
    goal: portGallery,
    style: 18,
    sport: 'Light show',
    sub: 'Light up the harbour. Clear three banks of floating speakers.',
    keys: [
      ['2 3 4', 'Weapons'],
      ['J', 'Fire'],
      ['R', 'Recharge'],
    ],
  },
  circuit: {
    title: 'Outer circuit',
    site: 'Aeroportul Băneasa',
    goal: outerStops[0],
    style: 20,
    sport: 'Time trial',
    sub: 'Four districts. One flying lap of the ring road.',
    keys: [
      ['W S', 'Drive'],
      ['A D', 'Steer'],
      ['Space', 'Handbrake'],
    ],
  },
} as const

export function nightStart(id: Challenge): { hero: Pose; car: Pose; driving: boolean } {
  const start = venues[id].goal
  const heading = id === 'heist' ? -Math.PI * 0.47 : id === 'fight' ? 0 : Math.PI
  return {
    hero: { x: start.x, z: start.z + (id === 'fight' ? 1.6 : 0), yaw: heading },
    car:
      id === 'circuit'
        ? orbitalRoad(0, 2.1)
        : id === 'fight'
          ? { x: 637.7, z: 144, yaw: 0 }
          : id === 'gallery'
            ? { x: -113, z: 637.6, yaw: -Math.PI / 2 }
            : { x: -626.4, z: -172, yaw: 0 },
    driving: id === 'circuit',
  }
}

// Divide the lap into evenly spaced timing gates. The same poses are
// used by the race judge, the map and the luminous markers over the lanes.
export const lapGates: Pose[] = Array.from({ length: 32 }, (_, i) => orbitalRoad(((i + 1) * orbitalLength) / 32))
export function clockText(s: number) {
  const ticks = Math.round(s * 100)
  return (
    Math.floor(ticks / 6000) +
    ':' +
    String(Math.floor(ticks / 100) % 60).padStart(2, '0') +
    '.' +
    String(ticks % 100).padStart(2, '0')
  )
}
const recordKey = (id: Challenge) => 'after-hours:night:v1:' + id
export function record(id: Challenge) {
  const value = Number(storage.getItem(recordKey(id)))
  return Number.isFinite(value) && value > 0 ? value : 0
}
export function score(id: Challenge, seconds: number) {
  const old = record(id),
    value = Math.round(seconds * 100) / 100
  if (!Number.isFinite(value) || value <= 0 || (old && old <= value)) return false
  storage.setItem(recordKey(id), String(value))
  return true
}

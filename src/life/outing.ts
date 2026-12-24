import { inBorgo } from '../borgo.ts'
import { inPass } from '../carpati.ts'
import { validCheckpoint, validPose } from '../checkpoint.ts'
import { checkpointWriter, written } from '../checkpoint-writer.ts'
import { atSea } from '../litoral.ts'
import { metroStops } from '../metro-stops.ts'
import { isChallenge } from '../night/venues.ts'
import type { Simulation, Save } from '../simulation.ts'
import { storage } from '../storage.ts'
import { distance, district, type Point } from '../world.ts'
import { homecoming } from './homecoming.ts'
import type { Pocket } from './pocket.ts'
import { bottleSites, isOuting, outings, routes, stations, stops, type Outing, type Station } from './places.ts'
import type { Ticket } from './queue.ts'
import { Shift, type Timecard } from './shift.ts'

export const outingKey = 'after-hours:outing:v1'
type Pin =
  { glass: number } | { station: Station } | { stop: string } | { venue: string } | Point | 'homecoming' | 'car'
export type Bookmark = {
  start: Outing
  state: Save
  hour: number
  look: number
  pitch: number
  firstPerson: boolean
  strolling: boolean
  cab: boolean
  broadcast: boolean
  energy: number
  plate: number
  tv: boolean
  dial: number
  receiver?: { channel: number; time: number }
  pin?: Pin
  metro?: number
  ration?: Ticket
  fruit?: Ticket
  shift?: Timecard
  slot: number
}
export type OutingSummary = Pick<Bookmark, 'start' | 'state' | 'hour' | 'metro' | 'ration' | 'fruit' | 'shift'>

export function outingSummary(g: Simulation, state: Save = g.state): OutingSummary | undefined {
  const l = g.life
  if (!l.quick) return
  return {
    start: l.quick,
    state,
    hour: l.hour,
    metro: l.metro?.station,
    ration: l.lines[0].ticket,
    fruit: l.lines[1].ticket,
    shift: l.shift?.timecard,
  }
}

const stationKeys = Object.keys(stations) as Station[]

function address(g: Simulation): Pin | undefined {
  const p = g.life.moving?.onward ?? g.waypoint
  if (!p) return
  if (p === g.state.car) return 'car'
  if (p === homecoming) return 'homecoming'
  if (g.life.tracked) return { stop: g.life.tracked.key }
  if (g.life.trackedMetro) return { stop: 'metro-' + g.life.trackedMetro.key }
  if (g.night.tracked) return { venue: g.night.tracked }
  const glass = bottleSites.findIndex((s) => p === s.at)
  if (glass >= 0) return { glass }
  const station = stationKeys.find((s) => stations[s] === p)
  if (station) return { station }
  // An errand aimed at the end of a queue moves as the shop empties.
  if (g.life.errand)
    return { station: distance(p, stations.fruit) < distance(p, stations.ration) ? 'fruit' : 'ration' }
  return { x: p.x, z: p.z }
}

function restorePin(g: Simulation, pin?: Pin) {
  if (pin === 'homecoming') g.waypoint = homecoming
  else if (pin === 'car') g.waypoint = g.state.car
  else if (pin && typeof pin === 'object') {
    if ('station' in pin && stationKeys.includes(pin.station)) g.life.trackStation(pin.station)
    else if ('glass' in pin && Number.isInteger(pin.glass) && bottleSites[pin.glass]) {
      g.waypoint = bottleSites[pin.glass].at
      g.life.bottles.refresh()
    } else if ('venue' in pin && isChallenge(pin.venue)) g.night.pin(pin.venue)
    else if ('stop' in pin && typeof pin.stop === 'string') g.life.pin(pin.stop)
    else if ('x' in pin && validPose({ x: pin.x, z: pin.z, yaw: 0 })) g.waypoint = { x: pin.x, z: pin.z }
  }
}

export function readOuting(raw = storage.getItem(outingKey)): Bookmark | undefined {
  if (!raw) return
  try {
    const b: Bookmark = JSON.parse(raw)
    if (
      !isOuting(b.start) ||
      !validCheckpoint(b.state) ||
      b.state.stage !== 'alex' ||
      b.state.upstairs ||
      !Number.isFinite(b.hour) ||
      b.hour < 0 ||
      b.hour >= 24
    )
      return
    return b
  } catch {
    // A bad coordinate must never displace a campaign or household save.
    return
  }
}

/** The origin decides which game to restore. The picture and season follow
 * the traveller, who may now be on a different side of the country. */
export function chapterOf(b: OutingSummary): Outing | 'metro' | 'capital' {
  if (b.metro !== undefined && Number.isInteger(b.metro) && metroStops[b.metro]) return 'metro'
  const p = b.state.driving ? b.state.car : b.state.hero
  if (inPass(p)) return 'pass'
  if (atSea(p)) return 'sea'
  if (inBorgo(p)) return 'dracula'
  if (distance(p, stations.peco) < 45) return 'works'
  return outings.find((id) => id !== 'sea' && distance(p, routes[id].hero) < 90) ?? 'capital'
}

const holidayLocations = [
  ['camp', 'B.T.T. Costinești'],
  ['forum', 'Hotel Forum'],
  ['discoteca', 'Disco Ring'],
  ['beach', 'Plaja Tineretului'],
  ['loudspeaker', 'Radio Vacanța'],
  ['catalin', 'Obeliscul'],
  ['board', 'Grădina de șah'],
  ['lakeClub', 'Debarcaderul'],
  ['seaClub', 'Salvamar'],
] as const

export function activityOf(b: OutingSummary, pocket: Pocket) {
  if (chapterOf(b) === 'metro') return 'metro'
  if (b.state.driving) return 'car'
  if (b.shift?.sequence === pocket.book.shifts && (b.shift.line === 'press' || b.shift.line === 'inspection'))
    return b.shift.line
  let held = false
  for (const id of ['ration', 'fruit'] as const) {
    const line = b[id]
    if (!line || line.cycle !== pocket.book.shifts || pocket.book[id]) continue
    if (line.status === 'held') held = true
    else if (line.status === 'waiting' && Number.isInteger(line.ahead)) return id
  }
  return held ? 'held' : 'onFoot'
}

export function locationOf(b: OutingSummary) {
  if (b.metro !== undefined && Number.isInteger(b.metro) && metroStops[b.metro]) return metroStops[b.metro].name
  const p = b.state.driving ? b.state.car : b.state.hero
  if (atSea(p)) return holidayLocations.find(([id]) => distance(p, stations[id]) < 14)?.[1] ?? 'Costinești'
  if (distance(p, stations.peco) < 30) return 'PECO'
  if (distance(p, stations.stove) < 12 || distance(p, stations.neighbour) < 6) return 'Scara B'
  return stops.find((s) => distance(p, s.landing) < 42)?.name ?? district(p)
}

/** The street state and the household ledger have different lifetimes.
 * Keep enough information to resume a trip without snapshotting or
 * rewinding wages, groceries, achievements or album entries. */
export function saveOuting(g: Simulation, cab: () => boolean, loaded?: Bookmark) {
  // Continue can spend several seconds loading the city. Compare against
  // the selected bookmark even if another tab saved while it was loading.
  const previous = loaded ? written(loaded) : storage.getItem(outingKey)
  const write = checkpointWriter(outingKey, previous, () =>
    g.notice('Outing saved in another tab   /   Here for this session only', 6)
  )
  return (state: Save) => {
    const l = g.life
    // A door animation leaves state.driving and both street poses at
    // their last committed values. A pause can safely resume from there.
    const summary = outingSummary(g, state)
    if (!g.testDrive || !summary) return
    const lift = l.mountain.ride && l.mountain.landing(l.mountain.ride)
    const trip = l.moving?.kind === 'bus' ? l.moving : undefined
    const b: Bookmark = {
      ...summary,
      firstPerson: g.firstPerson,
      strolling: g.strolling,
      cab: cab(),
      look: lift?.pose.yaw ?? trip?.place.yaw ?? l.aquatics.home?.yaw ?? g.viewYaw,
      pitch: lift ? 0.095 : l.aquatics.active ? 0.081 : g.pitch,
      broadcast: l.broadcast,
      energy: Math.max(0, l.energy - g.time),
      plate: l.plate,
      tv: l.home.power,
      dial: l.home.dial,
      receiver: l.home.wireless.channel
        ? { channel: l.home.wireless.channel, time: l.home.wireless.time }
        : undefined,
      pin: lift?.target ? { station: lift.target } : address(g),
      slot: g.action.slot,
    }
    write(b)
  }
}

export function resumeOuting(g: Simulation, b: Bookmark) {
  g.testDrive = true
  g.driveMode = 'Sunset'
  g.startStyle = routes[b.start].style
  g.load(JSON.stringify(b.state), b.start)
  const l = g.life
  l.setClock(b.hour)
  l.home.power = b.tv === true
  if (Number.isInteger(b.dial) && b.dial >= 0 && b.dial <= 10) l.home.dial = b.dial
  if (!l.home.power && b.receiver) l.home.wireless.tune(b.receiver.channel, b.receiver.time)
  l.broadcast = b.broadcast === true && g.pocket.book.radio
  if (Number.isFinite(b.energy) && b.energy > 0 && b.energy <= 65) l.energy = g.time + b.energy
  g.lineEnd = 0
  g.firstPerson = b.firstPerson === true
  g.strolling = b.strolling === true
  if (Number.isFinite(b.look)) g.viewYaw = b.look
  if (Number.isFinite(b.pitch) && Math.abs(b.pitch) < 1.5) g.pitch = b.pitch
  if (l.sunday.phase) return
  if (g.state.driving) g.cue('enter')
  if (!g.state.driving && !g.state.stars && g.hero.hp > 0) {
    if (l.resumeMetro(b.metro)) return
    const shift = b.shift && Shift.resume(b.shift, g.pocket.book.shifts)
    if (shift && distance(g.hero, stations[shift.line]) < 1.3) {
      l.shift = shift
      return
    }
    l.lines[0].restore(b.ration)
    l.lines[1].restore(b.fruit)
    if (
      Number.isInteger(b.plate) &&
      b.plate >= 0 &&
      b.plate < 3 &&
      g.pocket.book.ignat &&
      !(g.pocket.book.portions & (1 << b.plate))
    ) {
      l.plate = b.plate
    }
  }
  restorePin(g, b.pin)
  l.pile.recall()
  if (!g.state.driving && !l.queue && Number.isInteger(b.slot) && b.slot > 0) g.action.equip(b.slot)
}

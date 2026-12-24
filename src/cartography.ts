import { symbols as glyphs, type PlaceMark } from './life/places.ts'
import { drawInserts, inserts, sheets, sheetAt } from './life/atlas.ts'
import { seasideStreets } from './litoral.ts'
import { atlasInk } from './render/ink.ts'
import { halfChannel, riverZ } from './city/riverPath.ts'
import { perimeterLimit, terrainFields, terrainSize } from './fringe.ts'
import { drawRelief, drawPass, rangeNames } from './carpati/map.ts'
import { borgoNames, drawBorgo } from './borgo/map.ts'
import { passLimit } from './carpati.ts'
import { mapCenter, mapSpan, mapUnit, mapWaypoint } from './trails.ts'
import { bonusSights, capitalStreets } from './outer-capital.ts'
import { apron, beltway, bridgeOffset, corner, junctions, sectorPoint, serviceRoad } from './outer.ts'
import { clamp, kiosks, race, sites, type Box, type Point } from './world.ts'
import { venues } from './night/venues.ts'
import { labelPositions, type PinLabel } from './outer-labels.ts'
import { windows } from './paperwork.ts'
import { booth, jobs, offices, routes, type Job } from './plan/districts.ts'
import type { Plan } from './plan/activity.ts'
import type { Bear } from './carpati/bears.ts'
import type { Intercept } from './streets/intercept.ts'

type MapData = {
  capital?: readonly CapitalPin[]
  /** People who can help with the New Year's table. */
  leads?: readonly Point[]
  layer?: 'metro' | 'capital' | 'night' | 'city' | 'plan' | 'tapes' | 'protocol'
  player: Point
  car: Point
  yaw: number
  driving: boolean
  route: Point[]
  goal: Point | null
  pursuers: Point[]
  bears: readonly Bear[]
  solids: Box[]
  broken: ReadonlyMap<string, unknown>
  hacked: number[]
  raceIndex: number
  waypoint: Point | null
  file: number
  search?: Point
  plan: Plan
  block: Intercept | null
}

type Pen = CanvasRenderingContext2D
const ink = '#081113',
  cream = '#fff8e6',
  gold = '#ffca68',
  cyan = '#80e3cc',
  red = '#ff5836',
  peach = '#fda17b',
  bruin = '#c98a55'
const districts: [number, number, string][] = [
  [-180, -343, 'GARA DE NORD'],
  [178, -343, 'DOROBANȚI'],
  [-260, -117, 'PIAȚA VICTORIEI'],
  [-39, -147, 'UNIVERSITATE'],
  [267, -43, 'OBOR'],
  [-69, -40, 'LIPSCANI'],
  [87, 147, 'PIAȚA UNIRII'],
  [-185, 260, 'COTROCENI'],
  [174, 260, 'TINERETULUI'],
]
const atlas = new WeakMap<Box[], { image: HTMLCanvasElement; count: number }>()
const challenges = [
  { id: 'circuit', at: venues.circuit.goal, icon: 'race' },
  { id: 'heist', at: venues.heist.goal, icon: 'siren' },
  { id: 'gallery', at: venues.gallery.goal, icon: 'target' },
  { id: 'fight', at: venues.fight.goal, icon: 'glove' },
] as const
type Target<K> = { x: number; y: number; id: K }
type Viewport = Point & { zoom: number; u: number; v: number }
const frames = new WeakMap<HTMLCanvasElement, Viewport>()
function frame(canvas: HTMLCanvasElement) {
  let view = frames.get(canvas)
  if (!view) {
    view = { x: mapCenter, z: mapCenter, zoom: 1, u: 0.5, v: 0.5 }
    frames.set(canvas, view)
  }
  return view
}

function shift(view: Viewport, x: number, z: number) {
  const half = mapSpan / (2 * view.zoom)
  view.x = clamp(x, -passLimit + half, perimeterLimit - half)
  view.z = clamp(z, -passLimit + half, perimeterLimit - half)
}

/** The coordinates supplied by DOM events are normalized to the canvas
 * box, independent of pixel ratio. Keep the point under the cursor fixed. */
export function zoomMap(canvas: HTMLCanvasElement, factor: number, u = 0.5, v = 0.5) {
  const view = frame(canvas)
  const before = mapSpan / view.zoom
  view.zoom = clamp(view.zoom * factor, 1, 9)
  const delta = before - mapSpan / view.zoom
  shift(view, view.x + (u - 0.5) * delta, view.z + (v - 0.5) * delta)
}
export function panMap(canvas: HTMLCanvasElement, dx: number, dy: number) {
  const view = frame(canvas)
  if (view.zoom === 1) return false
  shift(view, view.x - (dx * mapSpan) / view.zoom, view.z - (dy * mapSpan) / view.zoom)
  return true
}
/** On a controller the pointer travels across the paper. Once it reaches
 * the margin it pushes the zoomed map underneath, up to the world edge. */
export function paperCursor(canvas: HTMLCanvasElement, dx = 0, dy = 0, home = false) {
  const view = frame(canvas)
  if (home) {
    view.u = view.v = 0.5
    zoomMap(canvas, 0)
  }
  const u = view.u + dx,
    v = view.v + dy
  view.u = clamp(u, 0.021, 0.979)
  view.v = clamp(v, 0.021, 0.979)
  if (u !== view.u || v !== view.v) panMap(canvas, view.u - u, view.v - v)
  return { u: view.u, v: view.v }
}
/** Open on the streets around the player, close enough to read, with the
 * destination in the same frame. Without a player it shows the whole sheet.
 * Returns the square of ground in view. */
export function frameMap(canvas: HTMLCanvasElement, player?: Point, goal?: Point | null) {
  const view = frame(canvas)
  view.u = view.v = 0.5
  if (player) {
    const to = goal ?? player
    const reach = Math.max(Math.abs(player.x - to.x), Math.abs(player.z - to.z))
    view.zoom = clamp(mapSpan / (420 + 1.45 * reach), 1, 5)
    shift(view, (player.x + to.x) / 2, (player.z + to.z) / 2)
  } else zoomMap(canvas, 0)
  return { x: view.x, z: view.z, span: mapSpan / view.zoom }
}
export function mapPoint(canvas: HTMLCanvasElement, u: number, v: number) {
  const view = frame(canvas)
  return mapWaypoint(mapUnit(view.x) + (u - 0.5) / view.zoom, mapUnit(view.z) + (v - 0.5) / view.zoom)
}
type CapitalPin = Point & { label: string; key: string; name?: string; mark?: PlaceMark; zoom?: number }
const inserted = new WeakSet<HTMLCanvasElement>()

export function focusSheet(canvas: HTMLCanvasElement, index: number) {
  const view = frame(canvas)
  const sheet = sheets[index]
  view.u = view.v = 0.5
  if (!sheet) {
    zoomMap(canvas, 0)
    return
  }
  view.zoom = sheet.zoom
  shift(view, sheet.x, sheet.z)
}
export function sheetClick(canvas: HTMLCanvasElement, u: number, v: number) {
  if (!inserted.has(canvas)) return false
  const i = sheetAt(u, v)
  if (i < 0) return false
  focusSheet(canvas, i)
  return true
}
export function nextSheet(canvas: HTMLCanvasElement) {
  const view = frame(canvas)
  const i = sheets.findIndex((s) => Math.abs(s.zoom - view.zoom) < 0.01)
  focusSheet(canvas, (i + 1) % (sheets.length + 1))
}
type Hit = Target<string> & { w: number; h: number }
const stops = new WeakMap<HTMLCanvasElement, Hit[]>()
export function mapCapital(canvas: HTMLCanvasElement, x: number, y: number) {
  return stops
    .get(canvas)
    ?.find((p) => Math.abs(p.x - x * canvas.width) < p.w && Math.abs(p.y - y * canvas.height) < p.h)?.id
}

const targets = new WeakMap<HTMLCanvasElement, Target<Job | 'cinema'>[]>()
const events = new WeakMap<HTMLCanvasElement, Target<(typeof challenges)[number]['id']>[]>()
const nightLabels = new WeakMap<
  HTMLCanvasElement,
  (Target<(typeof challenges)[number]['id']> & { w: number; h: number })[]
>()
export function mapChallenge(canvas: HTMLCanvasElement, x: number, y: number) {
  return (
    events.get(canvas)?.find((p) => Math.hypot(p.x - x * canvas.width, p.y - y * canvas.height) < 39)?.id ??
    nightLabels
      .get(canvas)
      ?.find((p) => Math.abs(p.x - x * canvas.width) < p.w && Math.abs(p.y - y * canvas.height) < p.h)?.id
  )
}
export function mapJob(canvas: HTMLCanvasElement, x: number, y: number) {
  const buttons = targets.get(canvas)
  return buttons?.find((p) => Math.hypot(p.x - x * canvas.width, p.y - y * canvas.height) < 39)?.id
}

function disk(c: Pen, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}

function lines(c: Pen, p: Point[]) {
  c.beginPath()
  for (const point of p) c.lineTo(point.x, point.z)
}

function stroke(c: Pen, width: number, color: string) {
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}

// Read the same depth and trail texels as the ground shader once. A harbour
// curve on the radar should line up with the current wheel tracks.
function banks(c: Pen) {
  const sheet = document.createElement('canvas')
  const n = (sheet.width = sheet.height = terrainSize)
  const ctx = atlasInk(sheet),
    ink = ctx.createImageData(n, n)
  const fields = terrainFields()
  for (let j = 0; j < n; j++) {
    const z = j + 0.5 - n / 2
    for (let i = 0; i < n; i++) {
      const x = i + 0.5 - n / 2
      if (Math.max(Math.abs(x), Math.abs(z)) < 408) continue
      const k = j * n + i
      const depth = (fields[k * 2] * 64) / 255 - 32,
        rut = (fields[k * 2 + 1] * 16) / 255
      const tint =
        depth > 13
          ? 0x173641
          : depth > 5
            ? 0x1b4453
            : depth > 0
              ? 0x295664
              : depth > -2.35
                ? 0x548478
                : z < -410 && z > -426 && Math.abs(x) < 93
                  ? 0x303838
                  : apron(x, z)
                    ? 0x263336
                    : rut < 1.6
                      ? 0xa99874
                      : rut < 3
                        ? 0x726952
                        : depth > -8
                          ? 0x34554b
                          : 0x233d34
      ink.data[k * 4] = tint >> 16
      ink.data[k * 4 + 1] = (tint >> 8) & 255
      ink.data[k * 4 + 2] = tint & 255
      ink.data[k * 4 + 3] = 255
    }
  }
  ctx.putImageData(ink, 0, 0)
  c.drawImage(sheet, -n / 2, -n / 2)
}

// Streets and building footprints are shared by both views. The live overlay
// stays separate so changing a waypoint doesn't rasterize every block again.
function basemap(solids: Box[]) {
  const cached = atlas.get(solids)
  if (cached?.count === solids.length) return cached.image
  const image = document.createElement('canvas')
  image.width = image.height = 3328
  const c = atlasInk(image)
  const scale = image.width / mapSpan
  c.setTransform(scale, 0, 0, scale, passLimit * scale, passLimit * scale)
  c.fillStyle = '#173641'
  c.fillRect(-passLimit, -passLimit, mapSpan, mapSpan)
  c.fillStyle = '#162329'
  c.fillRect(-411, -411, 822, 822)
  banks(c)
  drawRelief(c)
  drawBorgo(c)
  c.beginPath()
  for (let i = -mapSpan - passLimit; i < perimeterLimit; i += 9) {
    c.moveTo(i, -passLimit)
    c.lineTo(i + mapSpan, perimeterLimit)
  }
  stroke(c, 1, '#66797e16')
  for (const [x, z] of [
    [-250, -50],
    [150, -150],
  ]) {
    c.fillStyle = '#234238'
    c.fillRect(x - 37, z - 37, 74, 74)
    c.strokeStyle = '#4d705f'
    c.lineWidth = 1.2
    c.strokeRect(x - 31, z - 31, 62, 62)
    for (const r of [12, 17]) {
      c.beginPath()
      c.arc(x, z, r, 0, Math.PI * 2)
      c.stroke()
    }
  }
  c.lineJoin = 'round'
  for (const { x, z, w, d, floor, height, prop, yaw } of solids) {
    if (prop || floor === 1 || w * d < 4 || (height ?? 5) < 1.9) continue
    c.save()
    c.translate(x, z)
    if (yaw) c.rotate(-yaw)
    const l = -w / 2,
      t = -d / 2
    c.fillStyle = '#131c1c'
    c.fillRect(l + 1.3, t + 2.5, w, d)
    c.fillStyle = x > -288 && x < -245 && z > 212 && z < 248 ? '#866941' : '#334143'
    c.fillRect(l, t, w, d)
    c.strokeStyle = '#4b5a58'
    c.lineWidth = 0.75
    c.strokeRect(l, t, w, d)
    c.restore()
  }
  // The two terminal decks join the river to the floodplain.
  c.beginPath()
  for (let x = -412.5; x <= 412.5; x += 5) c.lineTo(x, riverZ(x))
  stroke(c, halfChannel * 2 + 5, '#428279')
  stroke(c, halfChannel * 2, '#1b4453')
  stroke(c, halfChannel * 2 - 7, '#295664')
  c.fillStyle = '#b8e3e3'
  c.font = 'bold 9px Arial, sans-serif'
  c.textAlign = 'center'
  for (const x of [-150, 150]) c.fillText('DÂMBOVIȚA', x, riverZ(x) + 3)
  c.lineCap = 'square'
  c.beginPath()
  for (let i = -400; i <= 400; i += 100) {
    c.moveTo(-400, i)
    c.lineTo(400, i)
    c.moveTo(i, -400)
    c.lineTo(i, 400)
  }
  stroke(c, 22, '#0d181b')
  stroke(c, 18, '#a8b2a7')
  stroke(c, 15, '#788681')
  c.beginPath()
  c.moveTo(0, -400)
  c.lineTo(0, 400)
  c.moveTo(-400, 100)
  c.lineTo(400, 100)
  stroke(c, 16, '#afaea0')
  c.setLineDash([3, 5])
  stroke(c, 1.3, '#535955')
  c.setLineDash([])
  for (const v of [98, 102]) {
    c.beginPath()
    c.moveTo(-396, v)
    c.lineTo(396, v)
    stroke(c, 0.9, '#495952')
  }
  // Two continuous roads. The airfield straight doubles as the runway.
  for (const radius of [serviceRoad, beltway]) {
    const express = radius === beltway
    c.beginPath()
    c.roundRect(-radius, -radius, 2 * radius, 2 * radius, radius - corner)
    for (let side = 0; side < 4; side++)
      for (const u of junctions) {
        if (express && Math.abs(u) !== bridgeOffset) continue
        const a = sectorPoint(side, u, express ? 400 : beltway)
        const b = sectorPoint(side, u, radius)
        c.moveTo(a.x, a.z)
        c.lineTo(b.x, b.z)
      }
    stroke(c, express ? 23 : 15, '#0f1b1e')
    stroke(c, express ? 19 : 12, express ? '#e5c889' : '#93a19a')
    stroke(c, express ? 15 : 9, express ? '#9a845e' : '#657778')
    c.setLineDash([6, 8])
    stroke(c, 1.2, express ? '#fae2ad' : '#9aada6')
    c.setLineDash([])
  }
  c.beginPath()
  for (const { from, to } of [...capitalStreets, ...seasideStreets]) {
    c.moveTo(from.x, from.z)
    c.lineTo(to.x, to.z)
  }
  stroke(c, 19, '#101c20')
  stroke(c, 16, '#a8b2a7')
  stroke(c, 12, '#74837f')
  c.setLineDash([6, 7])
  stroke(c, 1.2, '#b5c3b9')
  c.setLineDash([])
  drawPass(c)
  c.fillStyle = '#b7c1bc'
  c.fillRect(-388, -716, 776, 24)
  c.fillStyle = '#617170'
  c.fillRect(-385, -714, 770, 20)
  c.fillStyle = '#e0eddf'
  for (let i = -360; i <= 360; i += 28) c.fillRect(i, -705, 16, 2)
  for (const sign of [-1, 1])
    for (let j = -4; j <= 4; j++) if (j) c.fillRect(sign * 372 - 8, -705 + j * 2, 16, 1.4)
  c.beginPath()
  c.moveTo(525, -744)
  c.lineTo(525, 744)
  stroke(c, 7, '#132124')
  c.setLineDash([2, 4])
  stroke(c, 6, '#819994')
  c.setLineDash([])
  atlas.set(solids, { image, count: solids.length })
  return image
}

function caption(c: Pen, x: number, z: number, text: string, size: number, color: string) {
  c.save()
  c.translate(x, z)

  c.font = '900 ' + size + 'px "Barlow Condensed", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = size * 0.27
  c.strokeStyle = '#091214ed'
  c.strokeText(text, 0, 0)
  c.fillStyle = color
  c.fillText(text, 0, 0)
  c.restore()
}

type Icon =
  | PlaceMark
  | 'stop'
  | 'M'
  | 'glove'
  | 'siren'
  | 'target'
  | 'kiosk'
  | 'done'
  | 'race'
  | 'car'
  | 'tower'
  | 'A'
  | 'N'
  | 'B'
  | 'G'
  | 'II'
function badge(c: Pen, icon: Icon, x: number, y: number, size: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(size / 20, size / 20)
  disk(c, 0, 2, 22, ink)
  disk(c, 0, 0, 18, color)
  c.fillStyle = ink
  if (Object.hasOwn(glyphs, icon)) {
    c.fill(new Path2D(glyphs[icon as PlaceMark]), 'evenodd')
  } else if (icon === 'stop') {
    c.beginPath()
    c.roundRect(-9.4, -12, 18.8, 20, 3.8)
    c.fill()
    c.fillRect(-8, 6, 3.6, 5.4)
    c.fillRect(4.4, 6, 3.6, 5.4)
    c.fillStyle = color
    c.fillRect(-6.5, -7.2, 13, 6.8)
    for (const s of [-1, 1]) disk(c, s * 5.2, 4, 1.76, color)
  } else if (icon === 'kiosk' || icon === 'tower') {
    disk(c, 0, -2, 3.2, ink)
    for (const a of [0, Math.PI]) {
      c.beginPath()
      c.arc(0, -2, 10.6, a - 0.76, a + 0.76)
      stroke(c, 3.5, ink)
    }
    c.beginPath()
    c.moveTo(-4, 10)
    c.lineTo(0, -1)
    c.lineTo(4, 10)
    stroke(c, 3, ink)
  } else if (icon === 'car') {
    c.beginPath()
    c.moveTo(-11, 6)
    c.lineTo(-11, -1)
    c.lineTo(-7, -9)
    c.lineTo(7, -9)
    c.lineTo(11, -1)
    c.lineTo(11, 6)
    c.fill()
    for (const side of [-1, 1]) c.fillRect(6 * side - (side < 0 ? 4 : 0), 4, 4, 5)
    c.fillStyle = cream
    c.fillRect(-5, -6, 10, 5)
    for (const side of [-1, 1]) disk(c, 7 * side, 2.5, 1.6, cream)
  } else if (icon === 'race') {
    c.fillRect(-10, -10, 3, 21)
    for (let row = 0; row < 3; row++)
      for (let col = row % 2; col < 4; col += 2) c.fillRect(-7 + col * 4.5, -10 + row * 4.5, 4.5, 4.5)
  } else if (icon === 'glove') {
    c.rotate(-0.3)
    c.beginPath()
    c.moveTo(-7, 5)
    c.quadraticCurveTo(-14, -4, -10, -6)
    c.quadraticCurveTo(-8, -8, -6, -3)
    c.lineTo(-5, -9)
    c.quadraticCurveTo(-4, -13, 4, -12)
    c.quadraticCurveTo(13, -11, 10, -3)
    c.lineTo(7, 5)
    c.fill()
    c.fillRect(-7, 7, 14, 4)
  } else if (icon === 'target') {
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      c.beginPath()
      c.arc(0, 0, 9, a + 0.23, a + Math.PI / 2 - 0.23)
      stroke(c, 3.8, ink)
    }
    disk(c, 0, 0, 3.1, ink)
  } else if (icon === 'siren') {
    c.fillRect(-11, 7, 22, 3.5)
    c.beginPath()
    c.roundRect(-7.3, -5, 14.6, 11, [5, 5, 0, 0])
    c.fill()
    for (const a of [-0.9, 0, 0.9]) {
      c.save()
      c.rotate(a)
      c.fillRect(-1.35, -13, 2.7, 5)
      c.restore()
    }
    c.fillStyle = color
    c.fillRect(2, -2, 2.3, 5)
  } else if (icon === 'done') {
    c.beginPath()
    c.moveTo(-8, 0)
    c.lineTo(-2, 6)
    c.lineTo(9, -6)
    stroke(c, 4, ink)
  } else {
    c.font = '900 29px "Barlow Condensed", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(icon, 0, 1)
  }
  c.restore()
}

export function drawMap(canvas: HTMLCanvasElement, data: MapData, full: boolean) {
  const c = canvas.getContext('2d')!
  const w = canvas.width,
    half = w / 2
  const selected = data.waypoint ?? data.goal
  const range = selected ? Math.hypot(data.player.x - selected.x, data.player.z - selected.z) : 60
  const span = 129 + 66 * Math.min(1, Math.max(0, (range - 12) / 42))
  const view = frame(canvas),
    zoom = full ? view.zoom : 1
  const tourist = full && (data.layer === 'capital' || data.layer === 'metro')
  const towns = tourist && zoom === 1
  if (towns) inserted.add(canvas)
  else if (full) inserted.delete(canvas)
  const scale = w / (full ? mapSpan / zoom : span)
  const angle = full ? 0 : data.yaw,
    sin = Math.sin(angle),
    cos = Math.cos(angle)
  const center = full ? view : data.player
  const unit = w / (full ? 1440 : 420)
  const project = (p: Point) => {
    const dx = (p.x - center.x) * scale,
      dz = (p.z - center.z) * scale
    return { x: half + dx * cos - dz * sin, y: half + dx * sin + dz * cos }
  }
  const user = project(data.player)
  const plan = data.plan,
    r = plan.ride,
    tracked = plan.tracking
  const color = r?.id === 'taxi' ? gold : data.waypoint ? cyan : gold

  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = '#173641'
  c.fillRect(0, 0, w, w)
  c.lineCap = c.lineJoin = 'round'
  c.save()
  c.translate(half, half)
  c.rotate(angle)
  c.scale(scale, scale)
  c.translate(-center.x, -center.z)
  c.drawImage(basemap(data.solids), -passLimit, -passLimit, mapSpan, mapSpan)
  if (full) {
    const font = Math.min(1.7, 1.74 / zoom)
    rangeNames.forEach(([x, z, text], i) => {
      if (tourist && i !== 2 && i !== 6 && i !== 7) return
      if (i < 4 || zoom > 1.55)
        caption(c, x, z, text, (i < 4 ? 25 : 18) * font, i === 2 || i === 7 ? '#8ec1cb' : '#dfdcc5')
    })
    borgoNames.forEach(([x, z, text], i) => {
      if (tourist && (!i || i > 1)) return
      if (!i || zoom > 2.4) caption(c, x, z, text, (i ? 32 : 26) * font, i === 1 ? '#8ec1cb' : '#dfdcc5')
    })
    if (zoom > 1.45) for (const [x, z, text] of districts) caption(c, x, z, text, 24 * font, '#eeeadd')
    if (zoom > 2.65) {
      caption(c, -231, 220 - 21 * font, 'MINISTERUL', 19 * font, peach)
      caption(c, -231, 220, 'AFI PARK 1', 19 * font, peach)
      caption(c, -245, 150, 'AFI COTROCENI', 19 * font, cream)
    }
    if (zoom > 1.35) {
      caption(c, 0, -458, 'PALATUL PARLAMENTULUI', 17 * font, '#c5cec2')
      caption(c, 312, -480, 'ȘANTIERUL DE NORD', 19 * font, '#96bcb5')
      caption(c, -39, 488, 'LUNCA DE SUD', 19 * font, '#96bcb5')
      c.save()
      c.rotate(-Math.PI / 2)
      caption(c, -130, -487, 'TERMOCENTRALA', 17 * font, '#96bcb5')
      caption(c, 0, 490, 'TRIAJ', 17 * font, '#96bcb5')
      c.restore()
    }
  }
  if (data.raceIndex >= 0) {
    lines(c, race)
    c.setLineDash([5, 6])
    stroke(c, 4.2, peach)
    c.setLineDash([])
  }
  if (tracked && typeof tracked !== 'string' && data.waypoint === tracked.near) {
    disk(c, tracked.near.x, tracked.near.z, 35, '#83ecdf26')
    c.setLineDash([6, 3])
    stroke(c, 2, cyan)
    c.setLineDash([])
  }
  if (r && r.index < routes[r.id].length) {
    const path = routes[r.id]
    c.setLineDash([6, 5])
    if (r.id !== 'taxi') {
      lines(c, path.slice(r.index))
      stroke(c, 3, peach)
    }
    c.setLineDash([])
    for (const [i, v] of path.entries()) {
      if (i <= r.index) continue
      disk(c, v.x, v.z, full ? 8 : 3, ink)
      disk(c, v.x, v.z, full ? 5 : 1.75, peach)
    }
  }
  if (data.route.length > 1) {
    lines(c, data.route)
    stroke(c, (15 * unit) / scale, '#112023ec')
    stroke(c, (9 * unit) / scale, color)
  }
  c.restore()

  // Keep the true route endpoint and the player's exact map location. Fan out
  // nearby pins with short leaders when several objectives share a doorway.
  const occupied = [user]
  const names: PinLabel[] = []
  const fontSize = unit * (tourist ? 30 : zoom > 1.45 ? 28 : 25)
  function label(x: number, y: number, title: string, tint: string, key?: string, current = false) {
    if (!full || x < 0 || y < 0 || x > w || y > w) return
    c.save()
    c.font = '900 ' + fontSize + 'px "Barlow Condensed", sans-serif'
    const text = title.toLocaleUpperCase('ro')
    names.push({
      x,
      y,
      key,
      selected: current,
      text,
      tint: current ? ink : tint,
      ink: current ? cyan : '#061617ed',
      w: Math.min((zoom > 1.45 ? 283 : 236) * unit, c.measureText(text).width) * 0.5 + 10 * unit,
      h: fontSize * 0.7,
    })
    c.restore()
  }
  function place(x: number, y: number, tint: string) {
    const start = { x, y }
    for (let i = 0; i < occupied.length; i++) {
      const other = occupied[i]
      const dx = x - other.x,
        dy = y - other.y
      const separation = unit * (full ? 59 : 53)
      if (dx * dx + dy * dy >= separation ** 2) continue
      const bearing = dx || dy ? Math.atan2(dy, dx) : -Math.PI / 2
      let best = Infinity
      for (let k = 0; k < 18; k++) {
        const a = bearing + (k * Math.PI) / 9
        const u = other.x + Math.cos(a) * separation,
          v = other.y + Math.sin(a) * separation
        if (!full && Math.hypot(u - half, v - half) > half - 22) continue
        if (full && Math.min(u, v, w - u, w - v) < 26 * unit) continue
        if (occupied.some((p, j) => j !== i && Math.hypot(p.x - u, p.y - v) < separation - 1)) continue
        const cost = Math.hypot(u - start.x, v - start.y)
        if (cost < best) {
          best = cost
          x = u
          y = v
        }
      }
    }
    if (x !== start.x || y !== start.y) {
      c.beginPath()
      c.moveTo(start.x, start.y)
      c.lineTo(x, y)
      stroke(c, 9 * unit, ink)
      stroke(c, 4 * unit, tint)
    }
    const result = { x, y }
    occupied.push(result)
    return result
  }

  function mark(at: Point, kind: Icon, tint: string) {
    const { x, y } = project(at)
    if (!full && Math.hypot(x - half, y - half) > half - 12) return
    if (selected && Math.hypot(at.x - selected.x, at.z - selected.z) * scale < unit * (kind === 'car' ? 5 : 42))
      return
    if (kind !== 'car' && Math.hypot(x - user.x, y - user.y) < unit * 42) return
    const location = kind === 'car' ? place(x, y, tint) : { x, y }
    if (kind !== 'car') occupied.push(location)
    badge(c, kind, location.x, location.y, unit * (full ? 25 : 19), tint)
  }
  if (!tourist) {
    mark(sites.gate, 'B', peach)
    mark(sites.tower, 'tower', cream)
    mark(sites.alex, 'A', cream)
    mark(sites.nicu, 'N', cream)
    if (!full || zoom > 1.45)
      kiosks.forEach((point, i) =>
        mark(point, data.hacked.includes(i) ? 'done' : 'kiosk', data.hacked.includes(i) ? '#4a766e' : cyan)
      )
    if (!r) mark(race[0], 'race', peach)
  }
  const pace = plan.pace
  if (pace) {
    const p = project(pace)
    if (full || Math.hypot(p.x - half, p.y - half) < half - 13) {
      c.save()
      c.translate(p.x, p.y)
      c.rotate(angle - pace.yaw)
      c.scale(unit, unit)
      c.fillStyle = ink
      c.fillRect(-10, -16, 20, 32)
      c.fillStyle = cyan
      c.fillRect(-7, -13, 14, 26)
      c.fillStyle = ink
      c.fillRect(-6, -7, 12, 5)
      c.restore()
    }
  }
  if (!tourist && data.file < 3 && data.raceIndex < 0) {
    const window = windows[data.file === 1 ? 1 : 0]
    const { x, y } = project(window)
    if ((full || Math.hypot(x - half, y - half) < half - 23) && selected !== window) {
      const pt = place(x, y, cyan)
      badge(c, 'G', pt.x, pt.y, unit * (full ? 24 : 18), cyan)
    }
  }
  if (full) {
    events.set(canvas, [])
    nightLabels.set(canvas, [])
    targets.set(canvas, [])
  }
  if (!tourist)
    for (const { id, at, icon } of challenges) {
      const p = project(at)
      if (!full && (Math.hypot(p.x - half, p.y - half) > half - 24 || Math.hypot(p.x - user.x, p.y - user.y) < 38))
        continue
      const { x, y } = place(p.x, p.y, gold)
      if (full) events.get(canvas)!.push({ id, x, y })
      label(x, y, venues[id].site, gold)
      badge(c, icon, x, y, unit * (full ? 29 : 21), gold)
    }
  if (!tourist && data.raceIndex < 0 && !r && plan.archive.found) {
    const p = project(booth)
    if (full || (Math.hypot(p.x - half, p.y - half) < half - 23 && Math.hypot(p.x - user.x, p.y - user.y) > 35)) {
      const { x, y } = place(p.x, p.y, peach)
      badge(c, 'II', x, y, unit * (full ? 24 : 18), plan.cinema.pinned ? cyan : peach)
      if (full) targets.get(canvas)!.push({ id: 'cinema', x, y })
    }
  }
  if (!tourist && data.raceIndex < 0 && !r)
    jobs.forEach((id, i) => {
      const at = offices[id].goal,
        p = project(at),
        running = tracked === id,
        done = plan.archive.done.has(id)
      if (
        !full &&
        (running || Math.hypot(p.x - half, p.y - half) > half - 24 || Math.hypot(p.x - user.x, p.y - user.y) < 34)
      )
        return
      // Click targets follow fanned-out markers rather than their anchors.
      const { x, y } = place(p.x, p.y, peach)
      if (full) targets.get(canvas)!.push({ id, x, y })
      c.save()
      c.translate(x, y)
      c.scale(unit * (full ? 1 : 0.73), unit * (full ? 1 : 0.73))
      c.rotate(-0.08)
      if (running) {
        c.fillStyle = cyan
        c.fillRect(-32, -32, 64, 64)
      }
      c.fillStyle = ink
      c.fillRect(-28, -28, 56, 56)
      c.fillStyle = running ? cyan : done ? '#5c7972' : gold
      c.fillRect(-23, -23, 46, 46)
      c.fillStyle = ink
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '900 33px "Barlow Condensed", sans-serif'
      c.fillText('0' + (i + 1), 0, 1.3)
      c.restore()
    })

  if (full) stops.set(canvas, [])
  for (const stop of data.capital ?? []) {
    const current = !!selected && Math.hypot(stop.x - selected.x, stop.z - selected.z) < 1.5
    const metro = stop.key.startsWith('metro-')
    if (!current && full) {
      if (stop.mark && (!tourist || zoom < (stop.zoom ?? 1))) continue
      if (metro && zoom < 1.6 && data.layer !== 'metro') continue
      if (data.layer === 'metro' && !metro) continue
    }
    const p = project(stop)
    if (!full && (Math.hypot(p.x - half, p.y - half) > half - 24 || Math.hypot(p.x - user.x, p.y - user.y) < 38))
      continue
    if (p.x < 0 || p.y < 0 || p.x > w || p.y > w) continue
    const color = metro ? '#89baff' : stop.mark ? gold : cyan
    const { x, y } = place(p.x, p.y, color)
    if (full && current) disk(c, x, y, unit * 33, cream)
    badge(c, stop.mark ?? (metro ? 'M' : 'stop'), x, y, unit * (full ? (tourist ? 27 : 24) : 20), color)
    if (!full) continue
    stops.get(canvas)!.push({ id: stop.key, x, y, w: 29 * unit, h: 29 * unit })
    if (!metro || zoom > 1.45 || current || data.layer === 'metro')
      label(x, y, zoom > 1.45 ? (stop.name ?? stop.label) : stop.label, color, stop.key, current)
  }
  if (full && zoom > 1.52)
    for (const p of Object.values(bonusSights)) {
      const d = project(p)
      if (d.x < 0 || d.y < 0 || d.x > w || d.y > w) continue
      if (occupied.some((q) => Math.hypot(q.x - d.x, q.y - d.y) < 44 * unit)) continue
      occupied.push(d)
      disk(c, d.x, d.y, 12 * unit, ink)
      disk(c, d.x, d.y, 7 * unit, cream)
      label(d.x, d.y, p.name, cream)
    }

  if (data.search) {
    const { x, y } = project(data.search)
    c.save()
    disk(c, x, y, scale * 22, '#ff70462d')
    c.setLineDash([9 * unit, 7 * unit])
    stroke(c, 3 * unit, peach)
    c.restore()
  }
  for (const at of full ? (data.leads ?? []) : []) {
    const p = project(at)
    const { x, y } = place(p.x, p.y, gold)
    badge(c, 'pila', x, y, unit * 23, gold)
  }
  // A paw print for each bear about. The ones on the hunt are ringed in red.
  for (const { actor, mood } of data.bears) {
    if (!actor.hp) continue
    const { x, y } = project(actor)
    const hunting = mood === 'warn' || mood === 'charge'
    disk(c, x, y, unit * (hunting ? 15 : 11), hunting ? red : ink)
    disk(c, x, y + 2 * unit, unit * 6, bruin)
    for (const toe of [-1, 0, 1]) disk(c, x + toe * 5.5 * unit, y - (toe ? 5 : 7.5) * unit, unit * 2.7, bruin)
  }
  for (const pursuer of data.pursuers) {
    const { x, y } = project(pursuer)
    disk(c, x, y, unit * 13, ink)
    disk(c, x, y, unit * 9, red)
  }
  if (data.block) {
    const b = data.block,
      p = project(b)
    c.save()
    c.translate(p.x, p.y)
    c.rotate(angle - b.yaw)
    c.scale(unit, unit)
    c.fillStyle = ink
    c.fillRect(-35, -12, 70, 24)
    c.fillStyle = red
    c.fillRect(b.side === 1 ? -31 : -11, -8, 42, 16)
    c.fillStyle = cyan
    c.fillRect(b.side === 1 ? 16 : -31, -8, 15, 16)
    c.restore()
  }

  function pin(at: Point, tint: string, waypoint: boolean) {
    if (full && data.capital?.some((p) => Math.hypot(p.x - at.x, p.z - at.z) < 1.5)) return
    let { x, y } = project(at)
    const r = Math.hypot(x - half, y - half)
    const north = (x - half) * sin - (y - half) * cos > r * 0.97
    const radius = half - (north ? 64 : 30) * unit
    if (!full && r > radius) {
      x = half + ((x - half) * radius) / r
      y = half + ((y - half) * radius) / r
    }
    const marker = place(x, y, tint)
    c.save()
    c.translate(marker.x, marker.y)
    c.scale(unit, unit)
    if (waypoint) {
      disk(c, 0, 0, 20, ink)
      disk(c, 0, 0, 15, tint)
      disk(c, 0, 0, 7, ink)
    } else {
      c.rotate(Math.PI / 4)
      c.fillStyle = ink
      c.fillRect(-19, -19, 38, 38)
      c.fillStyle = tint
      c.fillRect(-15, -15, 30, 30)
      c.fillStyle = ink
      c.fillRect(-5, -5, 10, 10)
    }
    c.restore()
  }
  if (
    data.goal &&
    !tourist &&
    (!data.waypoint || Math.hypot(data.waypoint.x - data.goal.x, data.waypoint.z - data.goal.z) > 1)
  )
    pin(data.goal, gold, false)
  if (data.waypoint && !(full && tracked)) pin(data.waypoint, color, true)
  if (!data.driving) mark(data.car, 'car', cream)
  if (!full) caption(c, half + sin * (half - 19), half - cos * (half - 19), 'N', 27, cream)

  if (full) {
    const symbols = occupied.map((q) => ({ ...q, w: 33 * unit, h: 33 * unit }))
    if (towns) {
      for (const q of inserts) symbols.push({ x: q.x * unit, y: q.y * unit, w: q.w * unit, h: q.h * unit })
      c.save()
      c.scale(unit, unit)
      drawInserts(c, data.player)
      c.restore()
    }
    // Leave room for the compass and the key at the bottom of the map.
    symbols.push(
      { x: 1380 * unit, y: 59 * unit, w: 34 * unit, h: 61 * unit },
      { x: 192 * unit, y: 1391 * unit, w: 184 * unit, h: 39 * unit },
      { x: 1206 * unit, y: 1391 * unit, w: 219 * unit, h: 39 * unit }
    )
    for (const q of data.pursuers) symbols.push({ ...project(q), w: 16 * unit, h: 16 * unit })
    if (data.block) symbols.push({ ...project(data.block), w: 37 * unit, h: 37 * unit })
    c.save()
    c.font = '900 ' + fontSize + 'px "Barlow Condensed", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const placements = labelPositions(names, symbols, w, unit)
    for (const { box, label } of placements) {
      const dx = clamp(label.x, box.x - box.w, box.x + box.w) - label.x
      const dy = clamp(label.y, box.y - box.h, box.y + box.h) - label.y
      const gap = Math.hypot(dx, dy)
      if (gap < 51 * unit) continue
      c.beginPath()
      c.moveTo(label.x + (dx * 28 * unit) / gap, label.y + (dy * 28 * unit) / gap)
      c.lineTo(label.x + dx, label.y + dy)
      stroke(c, 6 * unit, ink)
      stroke(c, 2 * unit, label.selected ? cyan : label.tint)
    }
    for (const { box, label } of placements) {
      const { x, y, w: ww, h: hh } = box
      c.fillStyle = label.ink
      c.beginPath()
      c.roundRect(x - ww, y - hh, ww * 2, hh * 2, 3 * unit)
      c.fill()
      c.fillStyle = label.tint
      c.fillText(label.text, x, y + unit, ww * 2 - 17 * unit)
      if (label.key) stops.get(canvas)!.push({ id: label.key, ...box })
      else {
        const event = events.get(canvas)?.find((p) => p.x === label.x && p.y === label.y)
        if (event) nightLabels.get(canvas)!.push({ id: event.id, ...box })
      }
    }
    c.restore()
    // Scale and compass belong to the paper, not the panning landscape.
    c.save()
    c.scale(unit, unit)
    const metres = zoom < 1.6 ? 200 : zoom < 3 ? 100 : 50
    const pixels = (metres * scale) / unit
    c.fillStyle = '#0c191fe6'
    c.fillRect(20, 1358, pixels + 136, 61)
    c.fillStyle = cream
    c.fillRect(40, 1392, pixels, 3)
    for (const tick of [0, 0.5, 1]) c.fillRect(40 + tick * pixels, 1380, 3, 15)
    caption(c, pixels + 93, 1388, metres + ' M', 25, cream)
    caption(c, 1382, 84, 'N', 31, cream)
    c.beginPath()
    c.moveTo(1368, 63)
    c.lineTo(1382, 20)
    c.lineTo(1396, 63)
    c.lineTo(1382, 54)
    c.fillStyle = red
    c.fill()
    c.fillStyle = '#0c191fe6'
    c.fillRect(993, 1358, 426, 61)
    const pad = typeof document !== 'undefined' && document.documentElement?.hasAttribute('data-pad')
    caption(
      c,
      1206,
      1388,
      pad
        ? 'LT / RT   ZOOM   •   LS   FIT'
        : zoom === 1
          ? 'SCROLL OR + / − TO ZOOM'
          : 'DRAG TO PAN   •   HOME TO FIT',
      25,
      cream
    )
    if (pad) {
      c.translate(view.u * 1440, view.v * 1440)
      c.beginPath()
      c.arc(0, 0, 20, 0, Math.PI * 2)
      for (let i = 0; i < 4; i++) {
        c.moveTo(11, 0)
        c.lineTo(32, 0)
        c.rotate(Math.PI / 2)
      }
      stroke(c, 10, ink)
      stroke(c, 4, cream)
      c.fillStyle = gold
      c.fillRect(-3, -3, 6, 6)
    }
    c.restore()
  }
  c.translate(user.x, user.y)
  if (full) c.rotate(-data.yaw)
  c.scale(unit, unit)
  c.beginPath()
  c.moveTo(0, -25)
  c.lineTo(18, 19)
  c.lineTo(0, 11)
  c.lineTo(-18, 19)
  c.closePath()
  stroke(c, 10, ink)
  c.fillStyle = cream
  c.fill()
  c.restore()
}

// Draw furniture and the sealed lobby separately from the district grid.
export function floorPlan(canvas: HTMLCanvasElement, data: MapData, reception: boolean) {
  const c = canvas.getContext('2d')!,
    mid = canvas.width / 2
  c.save()
  c.fillStyle = ink
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.translate(mid, mid)
  c.rotate(data.yaw)
  const scale = canvas.width / 28
  c.scale(scale, scale)
  c.translate(-data.player.x, -data.player.z)
  c.fillStyle = '#455a57'
  c.fillRect(-284, 214, 18, 26)
  for (const b of data.solids) {
    if (!b.floor || (b.prop && data.broken.has(b.prop.id))) continue
    c.fillStyle = b.floor === 1 ? '#253536' : '#9ba696'
    c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
  }
  for (const [point, colour] of [
    [sites.down, cyan],
    [sites.desk, reception ? gold : cream],
  ] as const) {
    disk(c, point.x, point.z, 0.92, ink)
    disk(c, point.x, point.z, 0.65, colour)
  }
  c.restore()
  c.save()
  c.translate(mid, mid)
  c.beginPath()
  c.moveTo(0, -23)
  c.lineTo(17, 17)
  c.lineTo(0, 10)
  c.lineTo(-17, 17)
  c.closePath()
  stroke(c, 9, ink)
  c.fillStyle = cream
  c.fill()
  c.restore()
}

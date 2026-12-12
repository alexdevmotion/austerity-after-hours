import { halfChannel, riverZ } from './city/riverPath.ts'
import { perimeterLimit, terrainFields, terrainSize } from './fringe.ts'
import { mapSpan } from './trails.ts'
import { kiosks, race, sites, type Box, type Point } from './world.ts'
import { windows } from './paperwork.ts'
import { booth, jobs, offices, routes, type Job } from './plan/districts.ts'
import type { Plan } from './plan/activity.ts'
import type { Intercept } from './streets/intercept.ts'

type MapData = {
  player: Point
  car: Point
  yaw: number
  driving: boolean
  route: Point[]
  goal: Point | null
  pursuers: Point[]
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
  peach = '#fda17b'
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
const targets = new WeakMap<HTMLCanvasElement, { x: number; y: number; id: Job | 'cinema' }[]>()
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
  const ctx = sheet.getContext('2d')!,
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
  image.width = image.height = 1440
  const c = image.getContext('2d')!
  const scale = image.width / mapSpan
  c.setTransform(scale, 0, 0, scale, 720, 720)
  c.fillStyle = '#173641'
  c.fillRect(-perimeterLimit, -perimeterLimit, mapSpan, mapSpan)
  c.fillStyle = '#162329'
  c.fillRect(-411, -411, 822, 822)
  banks(c)
  c.beginPath()
  for (let i = -mapSpan; i < mapSpan; i += 9) {
    c.moveTo(i, -perimeterLimit)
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

type Icon = 'kiosk' | 'done' | 'race' | 'car' | 'tower' | 'A' | 'N' | 'B' | 'G' | 'II'
function badge(c: Pen, icon: Icon, x: number, y: number, size: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(size / 20, size / 20)
  disk(c, 0, 2, 22, ink)
  disk(c, 0, 0, 18, color)
  c.fillStyle = ink
  if (icon === 'kiosk' || icon === 'tower') {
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
  const scale = w / (full ? mapSpan : span)
  const angle = full ? 0 : data.yaw,
    sin = Math.sin(angle),
    cos = Math.cos(angle)
  const center = full ? { x: 0, z: 0 } : data.player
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
  c.drawImage(basemap(data.solids), -perimeterLimit, -perimeterLimit, mapSpan, mapSpan)
  if (full) {
    for (const [x, z, text] of districts) caption(c, x, z, text, 20, '#eeeadd')
    caption(c, -231, 220, 'AFI PARK 1', 13, peach)
    caption(c, -245, 150, 'AFI COTROCENI', 13, cream)
    caption(c, 0, -458, 'PALATUL PARLAMENTULUI', 13.5, '#c5cec2')
    caption(c, 228, -480, 'ȘANTIERUL DE NORD', 13, '#96bcb5')
    caption(c, -39, 488, 'LUNCA DE SUD', 13, '#96bcb5')
    c.save()
    c.rotate(-Math.PI / 2)
    caption(c, -130, -487, 'TERMOCENTRALA', 13, '#96bcb5')
    caption(c, 0, 490, 'TRIAJ', 13, '#96bcb5')
    c.restore()
    caption(c, 478, -478, 'N', 17, cream)
    c.beginPath()
    c.moveTo(458, -471)
    c.lineTo(463, -487)
    c.lineTo(468, -471)
    c.lineTo(463, -475)
    c.fillStyle = red
    c.fill()
    c.fillStyle = cream
    c.fillRect(-486, 488, 100, 2)
    for (const x of [-486, -436, -386]) c.fillRect(x, 484, 2, 6)
    caption(c, -359, 488, '100 M', 13, cream)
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
  mark(sites.gate, 'B', peach)
  mark(sites.tower, 'tower', cream)
  mark(sites.alex, 'A', cream)
  mark(sites.nicu, 'N', cream)
  kiosks.forEach((point, i) =>
    mark(point, data.hacked.includes(i) ? 'done' : 'kiosk', data.hacked.includes(i) ? '#4a766e' : cyan)
  )
  if (!r) mark(race[0], 'race', peach)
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
  if (data.file < 3 && data.raceIndex < 0) {
    const window = windows[data.file === 1 ? 1 : 0]
    const { x, y } = project(window)
    if ((full || Math.hypot(x - half, y - half) < half - 23) && selected !== window) {
      const pt = place(x, y, cyan)
      badge(c, 'G', pt.x, pt.y, unit * (full ? 24 : 18), cyan)
    }
  }
  if (full) targets.set(canvas, [])
  if (data.raceIndex < 0 && !r && plan.archive.found) {
    const p = project(booth)
    if (full || (Math.hypot(p.x - half, p.y - half) < half - 23 && Math.hypot(p.x - user.x, p.y - user.y) > 35)) {
      const { x, y } = place(p.x, p.y, peach)
      badge(c, 'II', x, y, unit * (full ? 24 : 18), plan.cinema.pinned ? cyan : peach)
      if (full) targets.get(canvas)!.push({ id: 'cinema', x, y })
    }
  }
  if (data.raceIndex < 0 && !r)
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

  if (data.search) {
    const { x, y } = project(data.search)
    c.save()
    disk(c, x, y, scale * 22, '#ff70462d')
    c.setLineDash([9 * unit, 7 * unit])
    stroke(c, 3 * unit, peach)
    c.restore()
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
    (!data.waypoint || Math.hypot(data.waypoint.x - data.goal.x, data.waypoint.z - data.goal.z) > 1)
  )
    pin(data.goal, gold, false)
  if (data.waypoint && !(full && tracked)) pin(data.waypoint, color, true)
  if (!data.driving) mark(data.car, 'car', cream)
  if (!full) caption(c, half + sin * (half - 19), half - cos * (half - 19), 'N', 27, cream)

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

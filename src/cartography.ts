import { halfChannel, riverZ } from './city/riverPath.ts'
import { kiosks, race, sites, type Box, type Point } from './world.ts'

type MapData = {
  player: Point
  car: Point
  yaw: number
  driving: boolean
  route: Point[]
  goal: Point | null
  pursuers: Point[]
  solids: Box[]
  hacked: number[]
  raceIndex: number
  waypoint: Point | null
}

type Pen = CanvasRenderingContext2D
const ink = '#120e21',
  cream = '#fff6e2',
  gold = '#ffda4b',
  cyan = '#5bfbd5',
  red = '#ff385e',
  violet = '#c78aff'
const districts: [number, number, string][] = [
  [-180, -343, 'GARA DE NORD'],
  [178, -343, 'DOROBANȚI'],
  [-260, -117, 'PIAȚA VICTORIEI'],
  [-39, -147, 'UNIVERSITATE'],
  [267, -43, 'OBOR'],
  [-69, -40, 'LIPSCANI'],
  [30, 147, 'PIAȚA UNIRII'],
  [-185, 260, 'COTROCENI'],
  [174, 260, 'TINERETULUI'],
]
const atlas = new WeakMap<Box[], { image: HTMLCanvasElement; count: number }>()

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

// Streets and building footprints are shared by both views. The live overlay
// stays separate so changing a waypoint doesn't rasterize every block again.
function basemap(solids: Box[]) {
  const cached = atlas.get(solids)
  if (cached?.count === solids.length) return cached.image
  const image = document.createElement('canvas')
  image.width = image.height = 1440
  const c = image.getContext('2d')!
  c.setTransform(1.6, 0, 0, 1.6, 720, 720)
  c.fillStyle = ink
  c.fillRect(-450, -450, 900, 900)
  c.fillStyle = '#30253e'
  c.fillRect(-411, -411, 822, 822)
  c.beginPath()
  for (let i = -900; i < 900; i += 9) {
    c.moveTo(i, -450)
    c.lineTo(i + 900, 450)
  }
  stroke(c, 1, '#7b529b27')
  for (const [x, z] of [
    [-250, -50],
    [150, -150],
  ]) {
    c.fillStyle = '#27504f'
    c.fillRect(x - 37, z - 37, 74, 74)
    c.strokeStyle = '#548580'
    c.lineWidth = 1.2
    c.strokeRect(x - 31, z - 31, 62, 62)
    for (const r of [12, 17]) {
      c.beginPath()
      c.arc(x, z, r, 0, Math.PI * 2)
      c.stroke()
    }
  }
  c.lineJoin = 'round'
  for (const { x, z, w, d } of solids) {
    const l = x - w / 2,
      t = z - d / 2
    c.fillStyle = '#1f162e'
    c.fillRect(l + 1.3, t + 2.5, w, d)
    c.fillStyle = x > -288 && x < -245 && z > 212 && z < 248 ? '#9263a9' : '#534263'
    c.fillRect(l, t, w, d)
    c.strokeStyle = '#80688a'
    c.lineWidth = 0.75
    c.strokeRect(l, t, w, d)
  }
  // Paint water over the collision strips, then draw the road decks on top.
  c.beginPath()
  for (let x = -410; x <= 410; x += 5) c.lineTo(x, riverZ(x))
  stroke(c, halfChannel * 2 + 5, '#52908c')
  stroke(c, halfChannel * 2, '#155576')
  stroke(c, halfChannel * 2 - 7, '#136686')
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
  stroke(c, 22, '#242038')
  stroke(c, 18, '#b39bb1')
  stroke(c, 15, '#8e7d9c')
  c.beginPath()
  c.moveTo(0, -400)
  c.lineTo(0, 400)
  c.moveTo(-400, 100)
  c.lineTo(400, 100)
  stroke(c, 16, '#c3adaf')
  c.setLineDash([3, 5])
  stroke(c, 1.3, '#674e6c')
  c.setLineDash([])
  for (const v of [98, 102]) {
    c.beginPath()
    c.moveTo(-396, v)
    c.lineTo(396, v)
    stroke(c, 0.9, '#644d72')
  }
  atlas.set(solids, { image, count: solids.length })
  return image
}

function caption(c: Pen, x: number, z: number, text: string, size: number, color: string) {
  c.save()
  c.translate(x, z)
  c.transform(1, 0, -0.115, 1, 0, 0)
  c.font = '900 ' + size + 'px "Barlow Condensed", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = size * 0.27
  c.strokeStyle = '#160f23e6'
  c.strokeText(text, 0, 0)
  c.fillStyle = color
  c.fillText(text, 0, 0)
  c.restore()
}

type Icon = 'kiosk' | 'done' | 'race' | 'car' | 'tower' | 'A' | 'N' | 'B'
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
  const scale = w / (full ? 900 : span)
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
  const color = data.waypoint ? cyan : gold

  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = ink
  c.fillRect(0, 0, w, w)
  c.lineCap = c.lineJoin = 'round'
  c.save()
  c.translate(half, half)
  c.rotate(angle)
  c.scale(scale, scale)
  c.translate(-center.x, -center.z)
  c.drawImage(basemap(data.solids), -450, -450, 900, 900)
  if (full) {
    for (const [x, z, text] of districts) caption(c, x, z, text, 20, '#f7ddee')
    caption(c, -256, 200, 'AFI PARK 1', 11, violet)
    caption(c, -250, 150, 'AFI COTROCENI', 11, cream)
    caption(c, 0, -429, 'PALATUL PARLAMENTULUI', 13.5, '#be9fc2')
    caption(c, 409, -428, 'N', 17, cream)
    c.beginPath()
    c.moveTo(391, -421)
    c.lineTo(395, -436)
    c.lineTo(399, -421)
    c.lineTo(395, -425)
    c.fillStyle = red
    c.fill()
    c.fillStyle = cream
    c.fillRect(-408, 429, 100, 2)
    for (const x of [-408, -358, -308]) c.fillRect(x, 425, 2, 6)
    caption(c, -282, 429, '100 M', 13, cream)
  }
  if (data.raceIndex >= 0) {
    lines(c, race)
    c.setLineDash([5, 6])
    stroke(c, 4.2, violet)
    c.setLineDash([])
  }
  if (data.route.length > 1) {
    lines(c, data.route)
    stroke(c, (15 * unit) / scale, '#1d132ce3')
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
  mark(sites.gate, 'B', violet)
  mark(sites.tower, 'tower', cream)
  mark(sites.alex, 'A', cream)
  mark(sites.nicu, 'N', cream)
  kiosks.forEach((point, i) =>
    mark(point, data.hacked.includes(i) ? 'done' : 'kiosk', data.hacked.includes(i) ? '#729b9d' : cyan)
  )
  mark(race[0], 'race', violet)

  for (const pursuer of data.pursuers) {
    const { x, y } = project(pursuer)
    disk(c, x, y, unit * 13, ink)
    disk(c, x, y, unit * 9, red)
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
  if (data.waypoint) pin(data.waypoint, cyan, true)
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

import * as T from 'three'
import { detailInterior } from './interior'
import { Batch } from './city/batch'
import { makePerson } from './models'
import { afi, kiosks, sites, type Box } from './world.ts'
import { type Stage, pirate } from './story.ts'

const wall = 0x9b8281,
  dark = 0x241d35,
  steel = 0x403548,
  coral = 0xff3752,
  violet = 0x923cf6,
  light = 0xffdfac
const localWalls: Box[] = [
  { x: 16.5, z: 19, w: 1, d: 10 },
  { x: 16.5, z: 34, w: 1, d: 12 },
  { x: 25, z: 14.5, w: 18, d: 1 },
  { x: 25, z: 39.5, w: 18, d: 1 },
  { x: 33.5, z: 27, w: 1, d: 26 },
  { x: 28, z: 26, w: 1.55, d: 6 },
  { x: 24, z: 19, w: 3, d: 4 },
  { x: 22, z: 36, w: 6, d: 1.5 },
]
export const houseWalls = localWalls.map((b) => ({ ...b, ...afi(b.x, b.z) }))
function sign(
  scene: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  text: string,
  bg: string,
  fg: string,
  yaw = -Math.PI / 2
) {
  const c = document.createElement('canvas')
  c.width = h > w ? 320 : 1024
  c.height = Math.round((c.width * h) / w)
  const ctx = c.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.strokeStyle = fg
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20)
  ctx.font = '900 ' + Math.min(c.height, c.width) * 0.88 + 'px "Barlow Condensed",sans-serif'
  ctx.fillStyle = fg
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, c.width / 2, c.height * 0.47, c.width * 0.94)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, side: T.DoubleSide }))
  mesh.rotation.y = yaw
  mesh.position.set(x, y, z)
  scene.add(mesh)
  return mesh
}
export function createHouse(scene: T.Scene) {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const campus = new T.Group()
  campus.position.set(-300, 0, 200)
  scene.add(campus)
  const office = new T.Group()
  office.position.y = 5.1
  campus.add(office)
  const house = new Batch(),
    gateBatch = new Batch(),
    server = new Batch(),
    party = new Batch()
  let b = house.box.bind(house)
  for (const a of localWalls.slice(0, 5)) b(a.x, 2.4, a.z, a.w, 4.8, a.d, steel)
  b(25, 4.87, 27, 18, 0.3, 26, dark, true)
  b(25, 25, 27, 18, 30, 26, 0x29304d)
  for (const band of [4.88, 15, 25, 35]) b(25, band, 27, 18.79, 0.27, 26.8, 0xd3d9ec)
  b(25, 40.4, 27, 18.55, 0.65, 26.55, 0xd4cdd9)
  b(25, 41.6, 27, 11, 2.4, 19, steel)
  for (let i = 0; i < 10; i++) {
    const y = 6.9 + 3.33 * i
    for (let n = 0; n < 13; n++) {
      const z = 15 + n * 2
      const glass = [0x243b59, 0x545e85, 0x66829d, 0x589ac1, 0x5184b3]
      const tint =
        (i * 17 + n * 7) % 19 === 1
          ? 0xf8c893
          : glass[Math.min(4, Math.max(0, Math.floor(i * 0.42 + Math.sin(n * 0.8) * 0.55 + 0.46)))]
      b(15.96, y, z, 0.14, 3.24, 2.01, 0x20243b)
      b(15.85, y, z, 0.12, 2.71, 1.93, tint)
      b(15.77, y + 0.58, z, 0.1, 0.049, 1.95, 0xb2abbd)
      if (n < 9)
        for (const side of [-1, 1]) {
          b(17 + n * 2, y, 27 + side * 13, 1.99, 3.33, 0.15, dark)
          b(17 + n * 2, y, 27 + side * 13.1, 1.9, 2.71, 0.1, (n + i) % 7 ? tint : light)
        }
    }
    b(15.73, y + 1.49, 27, 0.56, 0.11, 26.1, 0x98a0bd)
  }
  for (const z of [14.4, 18, 35.6, 39.6]) b(15.55, 22.58, z, 0.9, 35.55, 0.79, 0xdeddec)
  for (const z of [16.7, 37.4]) {
    b(15.15, 35.65, z, 0.56, 8.85, 4.27, 0xf5f2e9)
    sign(campus, 14.84, 37.38, z, 4.14, 4.22, 'AFI', '#f5f2e9', '#106794')
    sign(campus, 14.84, 33.38, z, 3.54, 3.52, '1', '#bc1435', '#fff9ea')
  }
  sign(campus, 15.04, 7.05, 26, 11, 1.75, '01    /    BUILDERS HOUSE', '#20152e', '#ffde64')
  const flags: T.Mesh[] = []
  for (const z of [19.9, 32.1]) {
    const flag = sign(campus, 15, 12, z, 3.55, 10, '★', '#bc1938', '#ffce50')
    flags.push(flag)
  }
  for (const z of [14.3, 20, 23.9, 28.1, 32, 36, 39.7]) {
    b(15.84, 2.35, z, 0.52, 4.7, 0.45, wall)
    b(15.55, 2.25, z, 0.08, 4.4, 0.09, violet)
  }
  for (const z of [17.2, 21.95, 30, 34, 37.9]) {
    b(15.94, 1.96, z, 0.17, 3.54, 3.5, 0x211d35)
    for (let i = 0; i < 13; i++) b(15.8, 0.46 + i * 0.247, z, 0.136, 0.07, 3.5, steel)
  }
  b(15.25, 3.78, 26, 2.36, 0.24, 10.36, dark, true)
  b(14.13, 3.68, 26, 0.1, 0.116, 10.3, 0xfd3f79)
  b(14.27, 4.52, 26, 0.22, 1.46, 10.3, dark)
  sign(campus, 14.145, 4.51, 26, 10, 1.37, 'A F I    P A R K    1', '#1b102c', '#ffd995')
  for (const z of [21.2, 30.8]) b(14.47, 1.84, z, 0.14, 3.68, 0.14, steel)
  flags.push(sign(campus, 15.61, 1.94, 30, 3.26, 1.27, '★  M.N.D.  001', '#b32237', '#ffedb9'))
  flags.push(sign(campus, 15.61, 2.48, 34, 3.39, 0.86, 'CONSTRUCȚIA INTERZISĂ', '#eac390', '#421329'))
  flags.push(sign(campus, 15.61, 1.51, 34, 3.39, 0.86, 'PRIN ORDIN PREZIDENȚIAL', '#eac390', '#421329'))
  for (let i = 0; i < 17; i++) b(14.97, 1.55 + i * 0.19, 15.2 + i * 0.26, 1.45, 0.1, 0.32, steel, true)
  house.strut([14.25, 2.46, 15.2], [14.25, 5.5, 19.36], 0.05, steel)
  for (const z of [15.2, 17.28, 19.36]) b(14.25, 2.02 + (z - 15.2) * 0.73, z, 0.06, 1, 0.06, steel)
  server.box(14.2, 0.53, 17, 0.83, 1.06, 1.34, dark)
  for (let i = 0; i < 5; i++) {
    server.box(13.77, 0.15 + i * 0.19, 17, 0.05, 0.164, 1.25, 0x675483)
    server.box(13.73, 0.15 + i * 0.19, 16.56, 0.04, 0.05, 0.19, 0x31ffbe)
  }
  const rack = server.emit(scene, mat, 'The Last Server')
  gateBatch.box(16, 1.93, 26, 0.16, 3.86, 4, 0x221f34)
  for (let i = 0; i < 21; i++) gateBatch.box(15.87, 0.11 + i * 0.18, 26, 0.18, 0.12, 4, 0x534659)
  for (const z of [24.5, 27.5]) gateBatch.box(15, 0.66, z, 0.22, 1.32, 0.16, dark)
  for (let i = 0; i < 16; i++) gateBatch.box(15, 1, 24.125 + i * 0.25, 0.23, 0.46, 0.25, i % 2 ? coral : light)
  const barricade = gateBatch.emit(scene, mat, 'Ministry barricade')
  const seal = sign(campus, 15.68, 2.26, 26, 3.57, 1.17, '★  SIGILAT  ★', '#a10e2a', '#fff3c1')
  const front = house
  b(25, 0.008, 27, 16, 0.014, 24, 0x302a3e)
  for (const z of [19, 33, 36]) b(25, 4.54, z, 15, 0.05, 0.1, 0xe3b7a7)
  b(28.1, 2.3, 26, 1.55, 4.6, 6, 0x564762)
  for (const z of [25.27, 26.73]) b(27.27, 1.62, z, 0.13, 3.24, 1.42, 0xa9a4ac)
  sign(campus, 27.15, 3.8, 26, 5.7, 0.74, '↑   01    BUILDERS HOUSE', '#170f23', '#ffcf71')
  for (const z of [21.5, 30.5]) {
    b(22, 2.32, z, 0.62, 4.64, 0.62, 0x98869c)
    b(21.67, 2.32, z, 0.06, 4.55, 0.11, 0xfabf74)
  }
  b(24, 0.5, 19, 3, 1, 4, 0x43354f)
  b(22, 0.6, 36, 6, 1.2, 1.51, 0x534563)
  const room = new Batch()
  b = room.box.bind(room)
  for (const a of localWalls.slice(0, 5)) b(a.x, 2.4, a.z, a.w, 4.8, a.d, steel)
  b(16.6, 2.4, 26, 1, 4.8, 4, 0x34293f)
  for (const z of [25.24, 26.76]) b(17.16, 1.6, z, 0.11, 3.2, 1.48, 0x978da5)
  sign(office, 17.26, 3.75, 26, 5.7, 0.74, '↓   P    AFI PARK 1', '#170f23', '#ffcf71', Math.PI / 2)
  b(25, 4.87, 27, 18, 0.3, 26, dark, true)
  // Reception, work benches and ceiling strips share the same space before and after the power cut.
  b(25, 0.008, 27, 16, 0.014, 24, 0x32283e)
  b(22, 0.027, 26, 10, 0.015, 3.6, 0x672c49)
  for (const z of [24.3, 27.7]) b(22, 0.037, z, 10, 0.002, 0.058, 0xf2bc84)
  b(28, 0.61, 26, 1.55, 1.22, 6, 0x46344a)
  b(28, 1.24, 26, 1.7, 0.1, 6.16, 0xc7836d)
  b(27.2, 0.78, 26, 0.06, 0.12, 6, coral)
  b(27.88, 1.58, 26, 0.22, 0.59, 1, dark)
  b(27.753, 1.6, 26, 0.025, 0.44, 0.85, 0xf4305e)
  sign(office, 32.4, 2.81, 26, 5.83, 1.35, 'BUILDERS HOUSE', '#20132d', '#dbaea2')
  for (const z of [16, 20, 22, 30, 32, 36, 38]) {
    b(25, 4.71, z, 15, 0.08, 0.2, 0x54465b)
    party.box(25, 4.63, z, 15, 0.06, 0.16, z % 8 ? 0xff59c1 : 0x82ffef)
    party.box(32.9, 2.23, z, 0.09, 4.4, 0.23, z % 8 ? 0xff59c1 : 0x82ffef)
  }
  for (const z of [18, 20, 36]) {
    const x = z === 36 ? 22 : 24
    b(x, 0.46, z, 3, 0.92, 1.36, 0x534053)
    for (const dx of [-0.9, 0.8]) {
      b(x + dx, 1.23, z, 0.73, 0.6, 0.16, dark)
      party.box(x + dx, 1.25, z + 0.09, 0.66, 0.43, 0.04, 0x42ebbf)
    }
  }
  for (let i = 0; i < 50; i++) {
    b(18 + ((i * 3.13) % 11), 0.038 + i * 0.0002, 16 + ((i * 7.57) % 22), 0.21, 0.005, 0.29, 0xb7a3a4)
    party.box(
      18 + ((i * 7.23) % 13),
      1.75 + Math.sin(i) * 1.5,
      16 + ((i * 7.15) % 21),
      0.1,
      0.13,
      0.06,
      [coral, violet, light, 0x5cffe1][i % 4]
    )
  }
  const detail = detailInterior(campus, office, front, room, party)
  const lit = party.emit(scene, mat, 'Power restored')
  const open = sign(office, 27.11, 0.78, 26, 4.36, 0.71, '★   ONLINE   ★', '#64228e', '#75ffe1')
  const partyLamp = new T.PointLight(0xff3f98, 58, 14)
  partyLamp.position.set(25, 3, 26)
  office.add(partyLamp)
  const roomPaint = mat.clone()
  room.emit(scene, roomPaint, 'Builders House 01').position.set(-300, 5.1, 200)
  front.emit(scene, mat, 'AFI Park 1').position.set(-300, 0, 200)
  for (const mesh of [rack, barricade, lit]) mesh.position.set(-300, mesh === lit ? 5.1 : 0, 200)
  const terminal = new Batch()
  b = terminal.box.bind(terminal)
  const tower = sites.tower
  b(tower.x, 1, tower.z, 1.65, 2, 0.75, dark)

  for (const side of [-1, 1]) {
    sign(
      scene,
      tower.x,
      2.38,
      tower.z + 0.035 * side,
      3.39,
      0.77,
      'TELEVIZIUNEA DE STAT',
      '#ac1231',
      '#ffecaf',
      side > 0 ? 0 : Math.PI
    )
    for (let i = 0; i < 9; i++) b(tower.x, 0.25 + i * 0.074, tower.z + 0.394 * side, 1.37, 0.039, 0.025, steel)
    b(tower.x, 1.37, tower.z + 0.39 * side, 1.37, 0.75, 0.06, 0x48f8c5)
    b(tower.x, 2.1, tower.z + 0.51 * side, 0.12, 0.27, 0.12, coral)
  }
  terminal.emit(scene, mat, 'TVR')
  const terminals = kiosks.map(({ x, z }, i) => {
    const g = new Batch()
    g.box(x, 1.2, z, 1.34, 2.4, 0.76, dark)
    g.box(x, 2.52, z, 1.5, 0.24, 0.84, 0x50ffdf)
    g.emit(scene, mat, 'Relay ' + i)
    return sign(scene, x, 1.8, z + 0.4, 1.27, 0.65, pirate[i], '#881833', '#fff8dc', 0)
  })
  const people = [
    { p: makePerson('builder', 28), at: sites.brief, yaw: 2.45 },
    { p: makePerson('alex'), at: sites.alex, yaw: -Math.PI / 2 },
    { p: makePerson('nicu'), at: sites.nicu, yaw: Math.PI / 2 },
    ...Array.from({ length: 10 }, (_, i) => ({
      p: makePerson('builder', i + 11),
      at: afi(19 + (i % 5) * 1.72, i < 5 ? 22.5 + Math.sin(i) : 30.5 + Math.sin(i)),
      yaw: i < 5 ? Math.PI : 0,
    })),
  ]
  people.forEach(({ p, at, yaw }, i) => {
    p.root.position.set(at.x, i >= 3 ? 5.1 : 0, at.z)
    p.root.rotation.y = yaw
    scene.add(p.root)
  })
  return (time: number, stage: Stage, hacked: number[]) => {
    const free = stage === 'free'
    seal.visible = barricade.visible = stage !== 'lift' && stage !== 'desk' && !free
    for (const flag of flags) flag.visible = !free
    detail(time, free)
    roomPaint.color.set(free ? 0xffffff : 0x967faa)
    lit.visible = open.visible = partyLamp.visible = free
    if (free) {
      partyLamp.color.setHSL((time * 0.28) % 1, 0.93, 0.6)
      lit.position.y = 5.1 + Math.sin(time * 2.1) * 0.025
    }
    rack.visible = stage === 'brief' || stage === 'server'
    people.forEach(({ p }, i) => {
      p.root.visible = i !== 0 || stage === 'brief' || stage === 'server'
      p.animate(time + i * 0.21, 0, free && i >= 3, false)
    })
    terminals.forEach((s, i) => s.material.color.set(hacked.includes(i) ? 0x22ed94 : 0xffffff))
  }
}

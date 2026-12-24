import { waterMeter } from './models/meter.ts'
import { atlasInk } from './render/ink.ts'
import * as T from 'three'
import { dispatchRoom, lobbyFittings, paperwork } from './render/dispatch-room.ts'
import { joinery, workstation } from './render/workspace.ts'
import { headquarters } from './render/park.ts'
import { detailInterior } from './interior'
import { penumbra } from './city/atlas.ts'
import { Batch, surface, tagProp } from './city/batch'
import { makeWeatheredMaterial } from './city/surfaces'
import { facade, contacts } from './obstacles.ts'
import type { Actor } from './physics.ts'
import { makePerson } from './models'
import { kiosks, sites } from './world.ts'
import { type Stage, type WaterSupply, pirate, meterSerial } from './story.ts'

const wall = 0x9b8281,
  dark = 0x241d35,
  steel = 0x403548,
  coral = 0xff3752,
  violet = 0x449a98,
  light = 0xffdfac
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
  const ctx = atlasInk(c)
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
export function createHouse(scene: T.Scene, clouds: T.Texture) {
  const mat = makeWeatheredMaterial()
  const campus = new T.Group()
  campus.position.set(-300, 0, 200)
  scene.add(campus)
  const office = new T.Group()
  office.position.y = 5.1
  campus.add(office)
  const house = new Batch(),
    gateBatch = new Batch(),
    plinth = new Batch(),
    party = new Batch()
  house.surface = surface.render
  let b = house.box.bind(house)
  for (const a of facade) b(a.x, 2.4, a.z, a.w, 4.8, a.d, steel)
  b(25, 4.87, 27, 18, 0.3, 26, dark, true)
  b(25, 25, 27, 18, 30, 26, 0x29304d)
  for (const band of [4.88, 15, 25, 35]) b(25, band, 27, 18.79, 0.27, 26.8, 0xd3d9ec)
  b(25, 40.4, 27, 18.55, 0.65, 26.55, 0xd4cdd9)
  b(25, 41.6, 27, 11, 2.4, 19, steel)
  for (let i = 0; i < 10; i++) {
    const y = 6.9 + 3.33 * i
    for (let n = 0; n < 13; n++) {
      const z = 15 + n * 2
      b(15.96, y, z, 0.14, 3.24, 2.01, 0x20243b)
      b(15.85, y, z, 0.12, 2.71, 1.93, 0x1a2328)
      b(15.77, y + 0.58, z, 0.1, 0.049, 1.95, 0xb2abbd)
      if (n < 9)
        for (const side of [-1, 1]) {
          b(17 + n * 2, y, 27 + side * 13, 1.99, 3.33, 0.15, dark)
          b(17 + n * 2, y, 27 + side * 13.1, 1.9, 2.71, 0.1, 0x1a2328)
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
  sign(campus, 14.93, 6.56, 26, 10.96, 1.64, '01    /    DISPECERAT TERMIC', '#132229', '#ffcc61')
  const flags: T.Mesh[] = []
  const towerDetails = headquarters(campus, house, clouds)
  for (const z of [14.3, 20, 23.9, 28.1, 32, 36, 39.7]) {
    b(15.84, 2.35, z, 0.52, 4.7, 0.45, wall)
    b(15.55, 2.25, z, 0.08, 4.4, 0.09, violet)
  }
  house.surface = surface.metal
  for (const z of [17.2, 21.95, 30, 34, 37.9]) {
    b(15.94, 1.96, z, 0.17, 3.54, 3.5, 0x211d35)
    for (let i = 0; i < 13; i++) b(15.8, 0.46 + i * 0.247, z, 0.136, 0.07, 3.5, steel)
  }
  house.surface = surface.render
  b(15.25, 3.78, 26, 2.36, 0.24, 10.36, dark, true)
  b(14.13, 3.68, 26, 0.1, 0.116, 10.3, 0xff9f58)
  b(14.27, 4.52, 26, 0.22, 1.46, 10.3, dark)
  sign(campus, 14.145, 4.51, 26, 10, 1.37, 'A F I    P A R K    1', '#1b102c', '#ffd995')
  for (const z of [21.2, 30.8]) {
    house.beginProp('pole', 'afi:canopy:' + z)
    b(14.47, 1.84, z, 0.14, 3.68, 0.14, steel)
    house.endProp()
  }
  flags.push(sign(campus, 15.61, 1.94, 30, 3.26, 1.27, '★  M.N.D.  2039', '#b32237', '#ffedb9'))
  flags.push(sign(campus, 15.61, 2.48, 34, 3.39, 0.86, 'APA CALDĂ SE DĂ', '#eac390', '#421329'))
  flags.push(sign(campus, 15.61, 1.51, 34, 3.39, 0.86, 'NUMAI PE CARTELĂ', '#eac390', '#421329'))
  for (let i = 0; i < 17; i++) b(14.97, 1.55 + i * 0.19, 15.2 + i * 0.26, 1.45, 0.1, 0.32, steel, true)
  house.strut([14.25, 2.46, 15.2], [14.25, 5.5, 19.36], 0.05, steel)
  for (const z of [15.2, 17.28, 19.36]) b(14.25, 2.02 + (z - 15.2) * 0.73, z, 0.06, 1, 0.06, steel)
  plinth.surface = surface.metal
  plinth.box(14.28, 0.32, 17, 0.66, 0.64, 1.28, 0x304443)
  plinth.box(14.28, 0.63, 17, 0.71, 0.07, 1.34, 0xaf7d4d)
  for (const side of [-1, 1]) {
    const z = 17 + side * 0.51
    plinth.strut([14.18, 0.62, z], [14.18, 0.94, z], 0.079, 0x887151)
    plinth.strut([14.18, 0.92, z], [14.18, 0.92, 17 + side * 0.39], 0.08, 0xb17841)
  }
  const rack = plinth.emit(scene, mat, 'Punct termic')
  const meter = waterMeter()
  meter.rotation.y = Math.PI / 2
  meter.position.set(14.18, 0.92, 17)
  meter.scale.setScalar(1.6)
  rack.add(meter)
  sign(rack, 13.94, 0.34, 17, 1.09, 0.28, 'SERIA   ' + meterSerial, '#f4dfaa', '#382221')
  gateBatch.box(16, 1.93, 26, 0.16, 3.86, 4, 0x221f34)
  for (let i = 0; i < 21; i++) gateBatch.box(15.87, 0.11 + i * 0.18, 26, 0.18, 0.12, 4, 0x534659)
  for (const z of [24.5, 27.5]) gateBatch.box(15, 0.66, z, 0.22, 1.32, 0.16, dark)
  for (let i = 0; i < 16; i++) gateBatch.box(15, 1, 24.125 + i * 0.25, 0.23, 0.46, 0.25, i % 2 ? coral : light)
  const barricade = gateBatch.emit(scene, mat, 'Ministry barricade')
  const seal = sign(campus, 15.68, 2.26, 26, 3.57, 1.17, '★  SIGILAT  ★', '#a10e2a', '#fff3c1')
  const lobbyShade = new Batch()
  const front = new Batch(lobbyShade)
  b = front.box.bind(front)
  b(25, 0.008, 27, 16, 0.014, 24, 0x302a3e)
  for (const z of [19, 33, 36]) b(25, 4.54, z, 15, 0.05, 0.1, 0xe3b7a7)
  b(28.1, 2.3, 26, 1.55, 4.6, 6, 0x272d2c)
  for (const z of [25.27, 26.73]) b(27.27, 1.62, z, 0.13, 3.24, 1.42, 0x788080)
  sign(campus, 27.15, 3.8, 26, 5.7, 0.74, '↑   01    DISPECERAT TERMIC', '#170f23', '#ffcf71')
  for (const z of [21.5, 30.5]) {
    b(22, 2.32, z, 0.62, 4.64, 0.62, 0x98869c)
    b(21.67, 2.32, z, 0.06, 4.55, 0.11, 0xfabf74)
  }
  const paper = paperwork()
  lobbyFittings(campus, front, paper)
  const roomShade = new Batch()
  const room = new Batch(roomShade)
  party.surface = surface.light
  b = room.box.bind(room)
  for (const a of facade) b(a.x, 2.4, a.z, a.w, 4.8, a.d, steel)
  b(16.6, 2.4, 26, 1, 4.8, 4, 0x34293f)
  for (const z of [25.24, 26.76]) b(17.16, 1.6, z, 0.11, 3.2, 1.48, 0x978da5)
  sign(office, 17.26, 3.75, 26, 5.7, 0.74, '↓   P    AFI PARK 1', '#170f23', '#ffcf71', Math.PI / 2)
  b(25, 4.87, 27, 18, 0.3, 26, dark, true)
  // Work benches and ceiling strips share the same space before and after the power cut.
  b(25, 0.008, 27, 16, 0.014, 24, 0x32283e)
  b(22, 0.027, 26, 10, 0.015, 3.6, 0x523c33)
  for (const z of [24.3, 27.7]) b(22, 0.037, z, 10, 0.002, 0.058, 0xb38a5a)
  for (const z of [16, 20, 22, 30, 32, 36, 38]) {
    b(25, 4.71, z, 15, 0.08, 0.2, 0x54465b)
    party.box(25, 4.63, z, 15, 0.06, 0.16, z % 8 ? 0xffce80 : 0x75dfef)
    party.box(32.9, 2.23, z, 0.09, 4.4, 0.23, z % 8 ? 0xffce80 : 0x75dfef)
  }
  const dispatch = dispatchRoom(office, room, party, paper)
  for (let i = 0; i < 50; i++) {
    b(18 + ((i * 3.13) % 11), 0.038 + i * 0.0002, 16 + ((i * 7.57) % 22), 0.21, 0.005, 0.29, 0xb7a3a4)
  }
  const station = workstation(campus, office, front, room)
  const detail = detailInterior(campus, office, front, room, party)
  // Place removable contact shadows just above the carpet at 0.016 m.
  const shadows = new T.MeshBasicMaterial({
    map: penumbra(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  })
  lobbyShade.emit(campus, shadows, 'Umbre • P').position.y = 0.006
  roomShade.emit(office, shadows, 'Umbre • 01').position.y = 0.006
  const lit = party.emit(
    office,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    'Power restored'
  )
  const roomPaint = joinery()
  room.emit(office, roomPaint, 'Dispecerat termic 01')
  front.emit(campus, joinery(), 'AFI Park lobby')
  house.emit(campus, mat, 'AFI Park 1')
  for (const mesh of [rack, barricade]) mesh.position.set(-300, 0, 200)
  tagProp(rack, 'meter')
  const terminal = new Batch()
  b = terminal.box.bind(terminal)
  const tower = sites.tower
  b(tower.x, 1, tower.z, 1.65, 2, 0.75, dark)

  for (const side of [-1, 1]) {
    const label = sign(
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
    tagProp(label, 'tvr')
    for (let i = 0; i < 9; i++) b(tower.x, 0.25 + i * 0.074, tower.z + 0.394 * side, 1.37, 0.039, 0.025, steel)
    b(tower.x, 1.37, tower.z + 0.39 * side, 1.37, 0.75, 0.06, 0x48f8c5)
    b(tower.x, 2.1, tower.z + 0.51 * side, 0.12, 0.27, 0.12, coral)
  }
  tagProp(terminal.emit(scene, mat, 'TVR'), 'tvr')
  const terminals = kiosks.map(({ x, z }, i) => {
    const g = new Batch()
    g.box(x, 1.2, z, 1.34, 2.4, 0.76, dark)
    g.box(x, 2.52, z, 1.5, 0.24, 0.84, 0x50ffdf)
    for (const side of [-1, 1]) {
      for (let k = 0; k < 9; k++) {
        g.box(x, 0.25 + k * 0.074, z + 0.394 * side, 1.1, 0.039, 0.025, steel)
        g.box(x + 0.684 * side, 0.25 + k * 0.074, z, 0.025, 0.039, 0.5, steel)
      }
      g.box(x, 1.14, z + 0.39 * side, 1.1, 0.42, 0.06, 0x48f8c5)
    }
    const id = 'relay:' + i
    tagProp(g.emit(scene, mat, 'Relay ' + i), id)
    const label = sign(scene, x, 1.8, z + 0.4, 1.27, 0.65, pirate[i], '#881833', '#fff8dc', 0)
    // Both signs share a material, so a pirated relay turns green on each side.
    const back = label.clone()
    back.position.z = z - 0.4
    back.rotation.y = Math.PI
    scene.add(back)
    tagProp(label, id)
    tagProp(back, id)
    return label
  })
  const people = contacts.map((_, i) =>
    i === 0
      ? makePerson('builder', 28)
      : i === 1
        ? makePerson('alex')
        : i === 2
          ? makePerson('nicu')
          : makePerson('builder', i + 8)
  )
  for (const p of people) scene.add(p.root)
  return (
    time: number,
    stage: Stage,
    hacked: number[],
    cast: Actor[],
    upstairs: boolean,
    supply?: WaterSupply,
    free = stage === 'free'
  ) => {
    seal.visible = barricade.visible = !['lift', 'desk', 'free'].includes(stage)
    for (const flag of flags) flag.visible = !free
    detail(time, free)
    towerDetails(time, free)
    station(time, free, upstairs, stage === 'free' ? supply : undefined)
    if (upstairs) dispatch(free, supply)
    roomPaint.color.set(free ? 0xffffff : 0xcfbbad)
    lit.visible = free
    rack.visible = stage === 'brief' || stage === 'meter'
    people.forEach((p, i) => {
      const a = cast[i]
      p.root.visible = a.active && (a.floor === 0 || upstairs)
      if (!p.root.visible) return
      p.root.position.set(a.x, a.floor * 5.1 + a.lift, a.z)
      p.root.rotation.set(0, a.yaw, a.fall?.roll ?? 0, 'YXZ')
      p.animate(time + i * 0.21, a.speed, free && i >= 3, false, a.reaction, { down: a.down })
    })
    terminals.forEach((s, i) => s.material.color.set(hacked.includes(i) ? 0x22ed94 : 0xffffff))
  }
}

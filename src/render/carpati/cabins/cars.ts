import * as T from 'three'
import type { makePerson, Wardrobe } from '../../../models/people.ts'
import { riders } from './riders.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { elevation } from '../../../carpati/terrain.ts'
import { entrances } from '../../../carpati/places.ts'
import { art } from './art.ts'
import { crossing, gauge, grip, lineAt, lineLength, rope, saddles, smooth, tangent } from './line.ts'

const red = 0xc33127,
  paint = 0xee4930,
  iron = 0x273136,
  trim = 0xeee2ba,
  seal = 0x191f24,
  steel = 0x94a2a3
const end = 2.035,
  side = 1.435,
  bevel = 0.256
const yaw = entrances.cableLow.yaw

// Chamfered corners, rolled sills and a stepped cap are continuous around the
// car. The low skirt leaves the two central side panels for the door pocket.
function band(g: Batch, y: number, x: number, top: number, r: number, tint: number, cut = false) {
  function outline(y: number, d: number) {
    const a = side - d,
      b = end - d
    return [
      [-a + bevel, y, b],
      [a - bevel, y, b],
      [a, y, b - bevel],
      [a, y, -b + bevel],
      [a - bevel, y, -b],
      [-a + bevel, y, -b],
      [-a, y, -b + bevel],
      [-a, y, b - bevel],
    ] as Vec[]
  }
  const low = outline(y, x),
    high = outline(top, r)
  for (let k = 0; k < 8; k++) {
    const i = (k + 1) % 8
    if (cut && (k === 2 || k === 6)) {
      const sign = k === 2 ? 1 : -1
      g.quad(low[k], [low[k][0], y, sign * 0.69], [high[k][0], top, sign * 0.69], high[k], tint)
      g.quad([low[k][0], y, -sign * 0.69], low[i], high[i], [high[k][0], top, -sign * 0.69], tint)
    } else g.quad(low[k], low[i], high[i], high[k], tint)
  }
}

function shell(g: Batch, panes: Batch, index: number) {
  g.surface = surface.metal
  g.box(0, -0.084, 0, 2.59, 0.168, 3.79, iron, true)
  g.surface = surface.canvas
  band(g, -0.137, 0.13, 0.065, 0.012, 0x672b27)
  band(g, 0.065, 0.012, 0.74, 0, red, true)
  band(g, 0.74, 0, 0.785, 0, trim, true)
  band(g, 0.785, 0, 0.87, -0.013, paint, true)
  band(g, 0.87, -0.013, 0.92, 0, steel, true)
  band(g, 0.92, 0, 0.955, 0.008, seal, true)
  band(g, 2.337, 0.008, 2.38, 0, seal)
  band(g, 2.38, 0, 2.505, 0, red)
  band(g, 2.505, 0, 2.54, -0.055, iron)
  band(g, 2.54, -0.055, 2.64, 0.075, trim)
  band(g, 2.64, 0.075, 2.69, 0.195, 0xc3b69a)
  g.box(0, 2.58, 0, 2.55, 0.22, 3.77, trim, true)
  g.box(0, 2.714, 0, 1.47, 0.074, 1.95, iron)
  g.box(0, 2.76, 0, 1.32, 0.06, 1.79, steel)
  for (let i = -4; i <= 4; i++) g.box(i * 0.123, 2.795, 0, 0.035, 0.031, 1.48, trim)
  g.box(0, 0.011, 0, 2.698, 0.046, 3.962, 0x3c3931)
  g.box(0, 2.425, 0, 2.72, 0.128, 3.826, 0xcdbb95, true)
  for (const s of [-1, 1]) {
    const turn = s < 0 ? Math.PI : 0
    g.frame(0, 0, turn)
    panes.frame(0, 0, turn)
    for (const j of [-1, 1]) {
      g.box(j * (side - bevel), 1.653, end - 0.041, 0.104, 1.467, 0.091, red, true)
      g.box(j * (side - bevel - 0.068), 1.653, end - 0.039, 0.032, 1.467, 0.067, seal)
      g.box(j * (side - bevel), 1.653, end - 0.098, 0.073, 1.472, 0.025, trim)
      g.box(j * (side - 0.049), 1.653, end - bevel, 0.108, 1.444, 0.09, red, true)
      g.box(j * (side - 0.045), 1.653, end - bevel - 0.059, 0.09, 1.444, 0.031, seal)
      g.box(j * 1.1, 1.132, end - 0.145, 0.036, 0.377, 0.051, steel)
      g.box(j * 1.01, 2.431, end - 0.029, 0.139, 0.068, 0.074, trim)
      const mid = j * (side - bevel / 2)
      g.strut([mid, 0.926, end - bevel / 2], [mid, 2.36, end - bevel / 2], 0.038, red)
      panes.quad(
        [j * (side - bevel), 0.928, end - 0.013],
        [j * (side - 0.013), 0.928, end - bevel],
        [j * (side - 0.013), 2.372, end - bevel],
        [j * (side - bevel), 2.372, end - 0.013],
        0xb8d4cd
      )
    }
    panes.panel(0, 1.643, end - 0.032, 2.295, 1.455, undefined, 0xaccbd0)
    // A slim transom, dark inside gasket and bright inside handrail frame
    // the real view. The window has no opaque backing.
    g.box(0, 2.259, end - 0.028, 2.33, 0.035, 0.054, steel, true)
    g.box(0, 0.944, end - 0.044, 2.33, 0.041, 0.096, seal, true)
    g.box(0, 0.907, end - 0.099, 2.36, 0.033, 0.146, trim, true)
    g.box(0, 1.036, end - 0.158, 2.308, 0.034, 0.033, steel, true)
    g.box(0, 1.052, end - 0.158, 2.31, 0.009, 0.031, trim)
    g.box(0, 0.452, end - 0.104, 2.379, 0.831, 0.071, 0x9a663e, true)
    for (let k = -4; k <= 4; k++) g.box(k * 0.247, 0.389, end - 0.147, 0.023, 0.652, 0.023, 0x67452e)
    for (const j of [-1, 1]) {
      g.box(j * 1.011, 0.454, end + 0.007, 0.057, 0.463, 0.024, 0xeb4c32)
      g.box(j * 0.958, 0.454, end + 0.006, 0.021, 0.463, 0.023, 0x842e29)
    }
    g.panel(0, 0.443, end + 0.011, 1.72, 0.429, art.cabin(index))
    g.panel(0.743, 0.631, end - 0.173, -0.59, 0.148, art.noSmoking)
    g.frame(0, 0, (s * Math.PI) / 2)
    panes.frame(0, 0, (s * Math.PI) / 2)
    panes.panel(0, 1.64, side - 0.04, 3.54, 1.43, undefined, 0xa1c6cb)
    for (const j of [-1, 1]) {
      g.box(j * 0.708, 1.215, side - 0.047, 0.083, 2.367, 0.101, red, true)
      g.box(j * 0.779, 1.62, side - 0.033, 0.039, 1.442, 0.05, seal)
      g.box(j * 1.244, 2.153, side - 0.028, 0.968, 0.036, 0.066, steel, true)
      g.box(j * 1.227, 1.036, side - 0.148, 0.972, 0.038, 0.033, steel, true)
      g.box(j * 1.247, 1.034, side - 0.042, 0.036, 1.944, 0.034, trim)
      g.box(j * 1.236, 0.473, side - 0.091, 1.039, 0.8, 0.084, 0x98633e, true)
      // Short return benches on either side of the double sliding doors.
      g.box(j * 1.18, 0.427, side - 0.337, 0.956, 0.089, 0.453, 0x613a28, true)
      g.box(j * 1.18, 0.478, side - 0.331, 0.948, 0.038, 0.435, 0xb87e43)
      for (const r of [-1, 1]) g.box(j * 1.18 + 0.365 * r, 0.219, side - 0.453, 0.041, 0.426, 0.042, iron)
      g.box(j * 1.18, 0.686, side - 0.169, 0.947, 0.135, 0.036, 0xc68a44)
    }
    g.box(0, 2.313, side - 0.141, 1.739, 0.15, 0.142, 0x746e5a, true)
    g.box(0, 2.296, side - 0.242, 0.674, 0.091, 0.064, 0xd3c897, true)
    g.surface = surface.light
    g.box(0, 2.294, side - 0.267, 0.56, 0.052, 0.044, 0xffcb76, true)
    g.surface = surface.canvas
  }
  g.frame()
  for (const s of [-1, 1]) {
    // Steel safety frame up to the pivot above the roof.
    for (const k of [-1, 1]) {
      g.strut([s * 0.695, 2.71, k * 0.91], [s * 0.308, 3.535, k * 0.19], 0.071, iron)
      g.strut([s * 0.281, 3.48, k * 0.193], [s * 0.218, 5.861, k * 0.132], 0.068, steel)
    }
    g.box(s * 0.214, 5.862, 0, 0.121, 0.211, 0.692, iron, true)
    g.box(s * 0.238, 5.864, 0, 0.146, 0.119, 0.166, trim, true)
    g.box(s * 0.712, 2.246, 0, 0.036, 0.038, 3.646, steel, true)
    g.box(s * 0.712, 1.143, -s * 0.657, 0.038, 2.232, 0.038, steel, true)
    for (const y of [0.077, 2.22]) g.box(s * 0.712, y, -s * 0.657, 0.112, 0.067, 0.112, iron, true)
    for (const z of [-1.251, 1.251]) {
      const x = 0.712 * s
      g.box(x, 2.078, z, 0.024, 0.313, 0.056, 0x6a462e, true)
      for (const a of [-1, 1]) g.strut([x, 1.954, z], [x, 1.786, z + a * 0.104], 0.019, 0x765034)
      g.box(x, 1.786, z, 0.049, 0.051, 0.243, 0xd3be86, true)
    }
    for (const z of [-1.46, 0, 1.46]) g.box(s * 0.712, 2.311, z, 0.04, 0.196, 0.041, iron)
  }
  g.box(0, 3.474, 0, 0.794, 0.161, 0.614, iron, true)
  g.box(0, 4.379, 0, 0.461, 1.793, 0.168, 0x384043, true)
  g.box(0, 4.381, 0.104, 0.134, 1.751, 0.068, 0xc8be9f, true)
  g.box(0, 5.77, 0, 0.786, 0.226, 0.488, iron, true)
}

function leaf(g: Batch, s: number) {
  g.surface = surface.canvas
  g.frame(0, 0, (s * Math.PI) / 2)
  g.box(0, 0.493, side + 0.025, 0.69, 0.894, 0.071, red, true)
  g.box(0, 0.761, side + 0.029, 0.689, 0.048, 0.077, trim, true)
  g.box(0, 0.908, side + 0.031, 0.69, 0.065, 0.09, seal, true)
  g.box(0, 2.34, side + 0.028, 0.69, 0.09, 0.08, red, true)
  for (const x of [-0.314, 0.314]) {
    g.box(x, 1.211, side + 0.033, 0.058, 2.34, 0.075, red, true)
    g.box(x * 0.87, 1.627, side + 0.024, 0.027, 1.396, 0.042, seal, true)
  }
  g.box(0, 1.033, side - 0.029, 0.669, 0.036, 0.031, steel, true)
}

function roller(b: Batch) {
  b.surface = surface.metal
  for (const s of [-1, 1]) {
    b.box(0.173 * s, 0.118, 0, 0.063, 0.151, 2.346, iron, true)
    b.box(0.164 * s, -0.174, 0, 0.091, 0.492, 0.354, steel, true)
    for (const z of [-1.038, -0.632, 0.632, 1.038]) {
      b.box(0, 0.157, z, 0.353, 0.239, 0.226, iron, true)
      b.box(0.204 * s, 0.157, z, 0.093, 0.092, 0.099, trim, true)
    }
    b.strut([0.131 * s, -0.185, 0], [0.144 * s, 0.114, 0.846], 0.052, steel)
    b.strut([0.131 * s, -0.185, 0], [0.144 * s, 0.114, -0.846], 0.052, steel)
  }
}

function makeCar(parent: T.Group, material: T.Material, glass: T.Material, index: number) {
  const carrier = new T.Group(),
    swing = new T.Group(),
    body = new T.Group()
  carrier.name = 'Telecabină / ' + (index + 1)
  carrier.rotation.y = yaw
  parent.add(carrier)
  carrier.add(swing)
  swing.add(body)
  body.position.y = -grip
  const g = new Batch(),
    panes = new Batch(),
    running = new Batch()
  shell(g, panes, index)
  g.emit(body, material, 'Cutie')
  panes.emit(body, glass, 'Geam')
  roller(running)
  const bogie = running.emit(carrier, material, 'Cărucior')
  const doors: { panel: T.Mesh; direction: number }[] = []
  for (const direction of [-1, 1]) {
    const door = new Batch()
    for (const s of [-1, 1]) leaf(door, s)
    const panel = door.emit(body, material, 'Ușă')
    doors.push({ panel, direction })
  }
  const lane = index ? gauge : -gauge
  function move(t: number, seconds: number, motion: number, open: number) {
    const p = lineAt(t, lane)
    carrier.position.set(p.x, rope(t), p.z)
    bogie.rotation.x = tangent(t)
    let pulse = 0
    for (let k = 1; k < saddles.length - 1; k++) {
      const delta = (t - saddles[k].t) * lineLength
      pulse += Math.exp(-0.044 * delta * delta) * Math.sin(delta * 2.45)
    }
    swing.rotation.z = (0.013 * Math.sin(seconds * 1.18 + index * 3.61) + pulse * 0.003) * motion
    swing.rotation.x = (0.008 * Math.cos(seconds * 1.46 + index * 1.7) + pulse * 0.009) * motion
    for (const { panel, direction } of doors) panel.position.z = direction * (0.348 + 0.706 * open)
  }
  return { carrier, body, move, lane }
}

export function lift(parent: T.Group, material: T.Material, create?: typeof makePerson) {
  const cast = riders(create)
  let trip: Parameters<typeof cast>[0]
  const glass = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.093,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const cars = [makeCar(parent, material, glass, 0), makeCar(parent, material, glass, 1)]
  const target = new T.Vector3(),
    right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
  const forward = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
  let aHigh = false,
    running = false,
    requested = false
  function park() {
    cars[0].move(aHigh ? 1 : 0, 0, 0, 1)
    cars[1].move(aHigh ? 0 : 1, 0, 0, 1)
  }
  park()

  function ride(
    camera: T.PerspectiveCamera,
    t: number,
    ascending: boolean,
    view: number,
    look: number,
    pitch: number
  ) {
    requested = running = true
    const u = crossing(t),
      end = Math.min(t, 1 - t),
      secs = t * 46
    const moving = smooth(0.023, 0.079, end),
      open = 1 - smooth(0.001, 0.021, end)
    cars[0].move(aHigh ? 1 - u : u, secs, moving, open)
    cars[1].move(aHigh ? u : 1 - u, secs, moving, open)
    const picked = ascending !== aHigh ? 0 : 1
    const car = cars[picked]
    trip = { car: car.body, other: cars[1 - picked].body, ascending, external: view !== 0, time: secs }
    const direction = ascending ? 1 : -1,
      track = ascending ? u : 1 - u
    const tilt = tangent(track)
    car.body.updateWorldMatrix(true, false)
    camera.focus = 0
    if (view === 0) {
      // The eye stays on the sprung cabin, about one metre behind the
      // leading glass. Keep the horizon steadier than the outer frame.
      camera.position.set(0.044 * direction, 1.614, -0.869 * direction).applyMatrix4(car.body.matrixWorld)
      const slope = tilt * direction * 0.32
      camera.rotation.set(
        slope - 0.081 - pitch,
        yaw + (ascending ? 0 : Math.PI) + look,
        0.004 * Math.sin(secs * 1.18) * moving,
        'YXZ'
      )
      camera.near = 0.032
      camera.fov = 69
    } else {
      target.set(0, 2.33, 0).applyMatrix4(car.body.matrixWorld)
      // Stay outside the running tracks so the lattice supports pass
      // behind the car. Approach both stations from their open ends.
      const along = 12.5 - 19.1 * smooth(0, 0.22, track) - 5.2 * smooth(0.84, 1, track)
      const away = smooth(0, 0.039, Math.min(track, 1 - track))
      const lateral = Math.sign(car.lane) * (away * (7.2 + Math.sin(track * Math.PI) * 2.45) - 1.65 * (1 - away))
      camera.position.copy(target).addScaledVector(right, lateral).addScaledVector(forward, along)
      camera.position.y += 1.64 + away * (1.91 + Math.cos(track * 7.25) * 1.8)
      camera.position.y = Math.max(camera.position.y, elevation(camera.position.x, camera.position.z) + 2.75)
      target.addScaledVector(forward, direction * 0.88 * moving)
      camera.lookAt(target)
      camera.rotateY(look * 0.48)
      camera.rotateX(-pitch * 0.57)
      camera.near = 0.07
      camera.fov = 43.5 + 6.5 * Math.sin(track * Math.PI)
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function update(p: T.Vector3, wardrobe: Wardrobe) {
    // The simulation can skip the rest of a crossing. Commit one exchange
    // on the first parked frame even if no sample reached t=1.
    if (!requested && running) {
      running = false
      aHigh = !aHigh
      trip = undefined
      park()
    }
    for (const car of cars) car.carrier.visible = car.carrier.position.distanceToSquared(p) < 374 ** 2
    cast(trip, p, wardrobe)
    requested = false
  }
  return { ride, update }
}

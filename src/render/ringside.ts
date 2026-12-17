import * as T from 'three'
import { makePerson } from '../models/people.ts'
import { fightPlaza as pit } from '../outer.ts'
import { distance } from '../world.ts'
import { Batch, surface, type Vec } from '../city/batch.ts'
import type { Simulation } from '../simulation.ts'
import { amber, dark, iron, scarlet, teal, festoon, floods, truss, type Print } from './billboards.ts'

const tau = Math.PI * 2
const canvas = 0x285069,
  ivory = 0xefdbaf
const polar = (a: number, r: number, y: number): Vec => [Math.sin(a) * r, y, Math.cos(a) * r]

function mat(g: Batch) {
  g.surface = surface.canvas
  for (let i = 0; i < 96; i++) {
    const a = (i * tau) / 96,
      b = ((i + 1) * tau) / 96
    const band = (r: number, s: number, tint: number) =>
      g.quad(polar(a, r, 0.034), polar(a, s, 0.034), polar(b, s, 0.034), polar(b, r, 0.034), tint)
    band(0, 2.52, canvas)
    band(2.52, 2.61, ivory)
    band(2.61, 2.79, scarlet)
    band(2.79, 2.83, ivory)
    band(2.83, 7.99, canvas)
    band(7.99, 8.05, ivory)
    band(8.05, 8.44, Math.floor(i / 12) % 2 ? 0x246ca5 : scarlet)
    band(8.44, 8.6, ivory)
    if (i % 3 === 0)
      g.quad(polar(a, 7.65, 0.038), polar(a, 7.87, 0.038), polar(b, 7.87, 0.038), polar(b, 7.65, 0.038), ivory)
  }
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10 + Math.PI,
      b = a + tau / 10
    const vertex = (t: number, r: number): Vec => polar(t, r, 0.04)
    g.quad(
      vertex(0, 0),
      vertex(a, i % 2 ? 1.14 : 2.33),
      vertex(b, i % 2 ? 2.33 : 1.14),
      vertex(0, 0),
      i % 2 ? ivory : amber
    )
  }
  g.surface = surface.render
}
type Fan = { x: number; z: number; yaw: number; seat: number }
function seating(g: Batch, print: Print) {
  const fans: Fan[] = []
  for (const i of [1, 3, 4, 5, 6, 7]) {
    const yaw = (i * Math.PI) / 4
    g.frame(pit.x, pit.z, yaw)
    g.solid(0, -11.16, 6.94, 2.55, 1.48, 'wood')
    g.box(0, 0.29, -11.1, 6.94, 0.58, 2.53, iron)
    g.box(0, 0.7, -11.76, 6.84, 0.49, 1.15, dark)
    for (const end of [-1, 1]) g.box(end * 3.4, 0.74, -9.98, 0.125, 1.48, 0.15, iron)
    g.box(0, 1.48, -9.98, 6.9, 0.095, 0.15, ivory)
    g.box(0, 0.81, -9.97, 6.9, 1.21, 0.085, i % 2 ? scarlet : canvas)
    print(g, i % 2 ? 5 : 1, 0, 0.81, -9.919, 6.86, 1.08)
    for (const j of [-2, -1, 0, 1, 2]) {
      const [x, , z] = g.point(1.33 * j, 0, j % 2 ? -11.6 : -10.64)
      fans.push({ x, z, yaw: yaw + Math.PI, seat: j % 2 ? 0.945 : 0.58 })
    }
  }
  return fans
}

function floodlights(g: Batch, print: Print) {
  g.frame(pit.x, pit.z)
  const h = 7.85
  for (const s of [-1, 1]) {
    const x = s * 8.98
    for (const v of [-1, 1]) {
      const z = 8.98 * v
      truss(g, x, z, h)
      g.frame(pit.x + x, pit.z + z, Math.atan2(-x, -z))
      floods(g, 0, 0, h - 0.3, s === 1 ? 0xff945d : 0x9fe0ff)
      g.frame(pit.x, pit.z)
    }
    festoon(g, [x, h - 0.97, -8.98], [x, h - 0.97, 8.98], 1.29, 20, true)
    festoon(g, [x, h - 0.71, -8.98], [x, h - 0.71, 8.98], 1.24, 28)
    festoon(g, [-8.98, h - 0.92, s * 8.98], [8.98, h - 0.92, s * 8.98], 1.73, 28)
    const xx = s * 5.24
    g.box(xx, 2.52, -12.92, 0.17, 5.04, 0.2, iron)
    g.solid(xx, -12.92, 0.17, 0.2, 5.04, 'metal')
    g.box(0, 3.98 + s * 0.947, -12.84, 11.76, 0.18, 0.3, dark)
  }
  g.box(0, 3.98, -12.84, 11.56, 1.87, 0.23, scarlet, true)
  g.overhang(0, 3.98, -12.84, 11.76, 2.08, 0.31)
  print(g, 0, 0, 3.98, -12.718, 11.5, 1.79)
  print(g, 0, 0, 3.98, -12.962, 11.5, 1.79, true)
  g.surface = surface.light
  for (let i = -14; i <= 14; i++)
    for (const v of [-1, 1])
      g.box(i * 0.4, 3.98 + v * 0.95, -12.65, 0.105, 0.105, 0.13, i % 3 ? amber : teal, true)
  g.surface = surface.render
}

function spectator(scene: T.Scene, f: Fan, seed: number) {
  const model = makePerson('citizen', seed + 19)
  const root = model.root
  root.name = 'Tribună / ' + seed
  root.position.set(f.x, f.seat, f.z)
  root.rotation.y = f.yaw + Math.sin(seed * 0.5) * 0.24
  scene.add(root)
  return model
}

export function ringside(scene: T.Scene, g: Batch, print: Print) {
  g.frame(pit.x, pit.z)
  mat(g)
  floodlights(g, print)
  const fans = seating(g, print)
  const people: ReturnType<typeof spectator>[] = []
  const boxers: ReturnType<typeof makePerson>[] = []
  let last = -1,
    next = 0
  return (game: Simulation) => {
    const bout = game.night.bout,
      range = distance(game.player, pit),
      t = game.time
    if (range < 58 && !people.length) {
      fans.forEach((f, i) => people.push(spectator(scene, f, i)))
    }
    // A bank of spectators only needs a fraction of the fighters' animation
    // rate. Split them across frames and let ringside react to the last blow.
    const all = t < last || t - last > 1 || last < 0
    const cheering = !!bout && (!bout.opponent.hp || !!game.action.feedback)
    for (const [i, p] of people.entries()) {
      if (!(p.root.visible = range < 64)) continue
      if (!all && i % 4 !== next) continue
      const lively = i % 4 === 0 || (cheering && i % 3 !== 0)
      p.animate(t + i * 1.263, 0, false, false, 0, { task: lively ? 'cheer' : undefined })
    }
    next = (next + 1) % 4
    last = range > 64 ? -1 : t
    for (const b of boxers) if (b) b.root.visible = false
    if (!bout) return
    const a = bout.opponent
    let boxer = boxers[bout.round]
    if (!boxer) {
      boxer = boxers[bout.round] = makePerson('citizen', [6, 5, 4][bout.round])
      boxer.root.name = bout.rival.name
      scene.add(boxer.root)
    }
    boxer.root.visible = true
    boxer.root.position.set(a.x, a.lift, a.z)
    boxer.root.rotation.y = a.yaw
    boxer.animate(t, a.speed, false, false, a.reaction, {
      ringTarget: { gap: distance(a, game.hero), guard: game.action.guard },
      ring: true,
      fighting: true,
      combo: bout.combo,
      heavy: bout.heavy,
      guard: bout.guard,
      punch: a.punch,
      down: a.down,
      forward: a.longitudinal,
      strafe: Math.cos(a.yaw) * a.velocity.x - Math.sin(a.yaw) * a.velocity.y,
    })
  }
}

import * as T from 'three'
import { flag, random } from './atlas.ts'
import { Batch, surface, type Vec } from './batch.ts'
import { turned } from './estuary.ts'
import { glints } from './glints.ts'
import { fairCounter } from './midway.ts'
import { carouselHorses } from './carousel.ts'
import { bigTop } from './big-top.ts'
import { bench, tree } from './street.ts'
import type { District } from './beltway.ts'
import type { Lettering } from './lettering.ts'

const vermilion = 0xc8443b,
  crimson = 0x952739,
  ivory = 0xf2daac,
  brass = 0xe7a43a
const indigo = 0x323346,
  petrol = 0x237178,
  bulb = 0xffc36a
const colors = [crimson, petrol, vermilion, 0x434a74]
const tau = Math.PI * 2

function canopy(g: Batch, x: number, z: number, base: number, tip: number, r: number, n: number) {
  function pt(angle: number, t: number): Vec {
    const spread = r * (1 - t * 0.89)
    return [x + Math.cos(angle) * spread, base + (tip - base) * t * t, z + Math.sin(angle) * spread]
  }
  g.surface = surface.canvas
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      b = ((i + 1) * tau) / n
    const stripe = i % 2 ? ivory : vermilion
    for (let k = 0; k < 4; k++) g.quad(pt(a, k / 4), pt(b, k / 4), pt(b, (k + 1) / 4), pt(a, (k + 1) / 4), stripe)
    const p = pt(a, 0),
      q = pt(b, 0),
      f = pt((a + b) * 0.5, 0)
    f[1] -= r * 0.087
    const doorway = r > 20 && Math.cos((a + b) * 0.5) < -0.87
    if (!doorway) g.quad(p, q, f, f, i % 2 ? brass : crimson)
    g.surface = surface.light
    g.strut(p, q, 0.055, bulb)
    g.box(f[0], base - 0.09, f[2], 0.18, 0.18, 0.18, 0xffac58, true)
    g.surface = surface.canvas
  }
  turned(
    g,
    x,
    z,
    [
      [tip - 0.25, r * 0.12],
      [tip + 0.31, r * 0.12],
      [tip + 0.56, r * 0.04],
    ],
    brass
  )
  g.strut([x, tip, z], [x, tip + 2.6, z], 0.085, indigo)
  g.surface = surface.fabric
  g.panel(x + 1.23, tip + 1.94, z, 2.4, 1.27, flag)
  g.surface = surface.render
}

function tickets(g: Batch, label: Lettering, x: number, z: number, yaw: number, plate: number) {
  g.frame(x, z, yaw)
  const paint = colors[plate % 4]
  g.pool(0, 0.15, 9, 7)
  g.solid(0, 0, 5.6, 3.8, 3.1, 'wood')
  g.surface = surface.wood
  g.box(0, 0.49, 0, 5.6, 0.98, 3.8, paint)
  g.box(0, 1.84, -1.02, 5.6, 1.82, 1.76, indigo)
  g.surface = surface.canvas
  for (let i = -5; i <= 5; i++) {
    const px = i * 0.52
    g.box(px, 0.5, 1.92, 0.17, 0.97, 0.061, ivory)
    g.quad(
      [px - 0.26, 2.47, 2.45],
      [px + 0.26, 2.47, 2.45],
      [px + 0.26, 2.95, 0.35],
      [px - 0.26, 2.95, 0.35],
      i % 2 ? ivory : paint
    )
    g.box(px, 2.39, 2.45, 0.52, 0.16, 0.09, i % 2 ? ivory : paint, true)
  }
  g.box(0, 1.03, 1.57, 5.91, 0.13, 1.36, brass, true)
  g.box(0, 2.91, 0, 5.93, 0.29, 4.15, paint, true)
  g.box(0, 3.61, 1.938, 5.45, 1.12, 0.23, indigo)
  label(g, plate, 0, 3.61, 2.067, 5.2, 0.97)
  for (const s of [-1, 1]) {
    g.box(2.69 * s, 1.73, 1.87, 0.14, 2.12, 0.14, brass)
    g.box(2.69 * s, 1.73, -1.7, 0.14, 2.12, 0.14, brass)
  }
  fairCounter(g, plate, x, z)
  g.surface = surface.light
  for (let i = -6; i <= 6; i++) g.box(i * 0.438, 2.25, 2.44, 0.093, 0.13, 0.087, bulb, true)
  g.surface = surface.render
}

function ferrisWheel({ scene, material, patch, label, update }: District) {
  const x = 666,
    z = 60,
    y = 32.6,
    yaw = -0.83,
    radius = 29.2
  const spokes = 24
  patch('Luna Park / peron', (g) => {
    g.frame(x, z, yaw)
    g.pool(0, 0, 46, 32)
    g.solid(0, 0, 15, 12, 0.89, 'metal')
    g.box(0, 0.44, 0, 15, 0.88, 12, crimson)
    g.box(0, 0.9, 0, 15.2, 0.09, 12.2, ivory)
    for (const side of [-1, 1]) {
      const v = side * 4.64
      for (const wing of [-1, 1]) {
        const a = wing * 11
        g.box(a, 1, v * 1.34, 2, 2, 2.2, indigo)
        g.solid(a, v * 1.34, 2, 2.2, 2, 'metal')
        g.strut([a, 0.2, v * 1.34], [0, y, v], 0.65, ivory)
        g.strut([a + wing * 1.7, 0.2, v * 1.34], [0, y, v], 0.36, crimson)
        for (let i = 0; i < 17; i++) {
          const t = i / 17,
            rise = 1 - (i + 1) / 17
          g.strut(
            [a * (1 - t), t * y, v * (1.34 - 0.34 * t)],
            [(a + wing * 1.7) * rise, (1 - rise) * y, v * (1 + 0.34 * rise)],
            0.124,
            indigo
          )
        }
      }
      g.box(0, y, v, 2.72, 2.71, 1.6, side > 0 ? vermilion : brass, true)
      g.strut([-10.5, 2, v * 1.34], [10.5, 2, v * 1.34], 0.21, brass)
      g.strut([-8.1, 8.4, v * 1.25], [8.1, 8.4, v * 1.25], 0.21, ivory)
      for (let j = 0; j < 14; j++) g.box(j - 6.5, 1.52, 5.88 * side, 0.052, 1.24, 0.052, ivory)
      g.box(0, 2.1, 5.88 * side, 13.2, 0.067, 0.067, ivory)
    }
    g.box(0, y, 0, 1.73, 1.73, 10.15, indigo, true)
    g.box(0, 4.1, 6.6, 14, 2.7, 0.42, crimson, true)
    label(g, 13, 0, 4.1, 6.82, 13.4, 2.22)
    tickets(g, label, x - 12, z + 19, yaw, 12)
  })
  const group = new T.Group()
  group.name = 'Roata Mare'
  group.position.set(x, y, z)
  group.rotation.y = yaw
  scene.add(group)
  const frame = new Batch()
  const sparkles = glints()
  const at = (a: number, r: number, v: number): Vec => [Math.cos(a) * r, Math.sin(a) * r, v]
  const n = spokes * 2
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      b = ((i + 1) * tau) / n
    for (const side of [-1, 1]) {
      const v = side * 2.15
      frame.surface = surface.canvas
      for (const r of [radius, radius - 1.6]) frame.strut(at(a, r, v), at(b, r, v), 0.155, ivory)
      frame.strut(at(a, radius, v), at(b, radius - 1.6, v), 0.116, vermilion)
      frame.strut(at(a, radius - 1.6, v), at(b, radius, v), 0.11, vermilion)
      frame.strut(at(a, 1.9, v), at(a, radius - 1.6, v), 0.079, i % 4 ? indigo : ivory)
      frame.strut(at(a, 11, v), at(b, 11, v), 0.097, brass)
      frame.surface = surface.light
      const palette = [0xf05a3e, 0xffb937, 0x53dbd0, 0xffde9b]
      const tint = palette[Math.floor(i / 4) % 4]
      frame.strut(at(a, radius - 0.785, v * 1.04), at(b, radius - 0.785, v * 1.04), 0.102, tint)
      if (i % 4 === 0) frame.strut(at(a, 3, v), at(a, 27.56, v), 0.098, tint)
      for (const r of [11, 23, radius + 0.13]) {
        const p = at(a, r, v)
        if (r !== 23 || i % 4 === 0) sparkles.add(at(a, r, v + side * 0.19), tint)
        frame.box(...p, 0.33, 0.32, 0.35, tint, true)
      }
      const ri = i % 2 ? 2.45 : 3.88
      frame.quad(at(a, ri, v), at(b, 6.4 - ri, v), [0, 0, v], [0, 0, v], i % 4 ? 0xffba57 : 0xfc4858)
    }
    frame.surface = surface.metal
    if (i % 2 === 0) frame.strut(at(a, radius, -2.16), at(a, radius, 2.16), 0.15, indigo)
    frame.strut(at(a, radius - 1.6, -2.15), at(b, radius - 1.6, 2.15), 0.065, brass)
  }
  const rotor = frame.emit(group, material, 'Roata Mare / spițe')
  const bulbs = sparkles.finish(rotor, 'Roata Mare / becuri', 4.4)
  // Level each suspended cabin independently from its axle. One draw
  // covers the entire set, including the opening front and back bars.
  const cabin = new Batch()
  cabin.surface = surface.canvas
  cabin.box(0, -1.93, 0, 2.1, 0.79, 2.94, vermilion, true)
  cabin.box(0, -2.37, 0, 2.16, 0.11, 3.02, brass, true)
  cabin.box(0, -0.52, 0, 2.27, 0.14, 3.15, ivory, true)
  for (const side of [-1, 1]) {
    cabin.strut([0, 0.04, side * 1.46], [0.82, -0.5, side * 1.46], 0.065, indigo)
    cabin.strut([0, 0.04, side * 1.46], [-0.82, -0.5, side * 1.46], 0.065, indigo)
    cabin.box(0, -1.36, side * 1.46, 2.08, 0.071, 0.075, brass)
    cabin.box(side * 1.03, -1.4, 0, 0.079, 0.081, 2.93, ivory)
    for (const end of [-1, 1]) cabin.box(side * 1.02, -1.2, end * 1.46, 0.091, 1.55, 0.091, ivory)
  }
  cabin.surface = surface.light
  for (const side of [-1, 1]) cabin.box(0, -1.78, side * 1.48, 2.01, 0.094, 0.069, bulb)
  const source = cabin.emit(new T.Group(), material, 'Nacelă')
  const seats = new T.InstancedMesh(source.geometry, material, spokes)
  seats.name = 'Roata Mare / nacelă'
  seats.castShadow = seats.receiveShadow = true
  seats.boundingSphere = new T.Sphere(new T.Vector3(), radius + 4)
  group.add(seats)
  const pose = new T.Object3D()
  let previous = -1
  update.push((time, camera, dusk, _hour, showSeconds) => {
    bulbs(dusk)
    group.visible = showSeconds === undefined && Math.hypot(camera.position.x - x, camera.position.z - z) < 300
    if (!group.visible || previous === time) return
    previous = time
    rotor.rotation.z = time * 0.103
    for (let i = 0; i < spokes; i++) {
      const a = rotor.rotation.z + (i * tau) / spokes
      pose.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0)
      pose.rotation.z = 0.057 * Math.sin(1.7 * time + i * 0.69)
      pose.updateMatrix()
      seats.setMatrixAt(i, pose.matrix)
    }
    seats.instanceMatrix.needsUpdate = true
  })
}

function carousel(d: District) {
  const { patch } = d
  const x = 584,
    z = 94
  patch('Luna Park / carusel', (g) => {
    g.frame(x, z)
    g.pool(0, 0, 34, 32)
    g.surface = surface.canvas
    turned(
      g,
      0,
      0,
      [
        [0, 11],
        [0.146, 11],
        [0.224, 11.02, brass],
        [0.472, 11.02],
        [0.551, 10.91, brass],
        [0.68, 10.71, ivory],
      ],
      crimson,
      32
    )
    g.surface = surface.boarding
    turned(
      g,
      0,
      0,
      [
        [0.68, 10.71],
        [0.68, 0],
      ],
      0xb07751,
      32
    )
    g.surface = surface.canvas
    for (const angle of [0, Math.PI / 4]) {
      g.frame(x, z, angle)
      g.solid(0, 0, 15.4, 15.4, 3.4, 'metal')
    }
    g.frame(x, z)
    g.surface = surface.canvas
    turned(
      g,
      0,
      0,
      [
        [0, 2.3],
        [0.89, 2.3],
        [1.27, 2.13, crimson],
        [4.36, 2.13, petrol],
        [5.41, 2.3],
        [5.68, 3],
      ],
      brass,
      24
    )
    for (let i = 0; i < 24; i++) {
      const t = (i * tau) / 24
      const p = (a: number, h: number): Vec => [Math.cos(a) * 2.145, h, Math.sin(a) * 2.145]
      const b = t + tau / 48
      g.quad(p(t, 2.79), p(b, 4.14), p(t + tau / 24, 2.79), p(b, 1.45), i % 2 ? ivory : brass)
    }
    canopy(g, 0, 0, 5.34, 11.55, 11.91, 32)
    for (let k = 0; k < 16; k++) {
      const a = (k * tau) / 16
      const dx = 10.4 * Math.cos(a),
        dz = 10.4 * Math.sin(a)
      g.strut([0, 5.34, 0], [dx, 5.34, dz], 0.15, brass)
      g.strut([dx, 0.38, dz], [dx, 5.4, dz], 0.091, ivory)
      g.surface = surface.light
      g.strut([dx, 3.42, dz], [dx, 5.13, dz], 0.087, bulb)
      g.surface = surface.canvas
    }
  })
  carouselHorses(d, x, z)
}

export function fairground(d: District) {
  ferrisWheel(d)
  carousel(d)
  const { patch, label } = d
  bigTop(d, canopy)
  patch('Luna Park / intrare', (g) => {
    g.frame(665, 176)
    for (const side of [-1, 1]) {
      const x = side * 14
      g.box(x, 4.9, 0, 0.79, 9.8, 1.25, vermilion)
      g.solid(x, 0, 0.79, 1.25, 9.8, 'metal')
      for (let i = 0; i < 9; i++) g.box(x, i + 0.4, 0, 0.83, 0.31, 1.31, ivory)
    }
    g.box(0, 9.34, 0, 29, 5.23, 0.82, vermilion, true)
    g.overhang(0, 9.34, 0, 29, 5.23, 0.82)
    label(g, 3, 0, 9.34, 0.425, 28.28, 4.54)
    label(g, 3, 0, 9.34, -0.425, 28.28, 4.54, true)
    for (let i = -20; i <= 20; i++) {
      g.surface = i % 3 ? surface.light : surface.beacon
      for (const up of [-1, 1])
        g.box(i * 0.7, 9.34 + 2.43 * up, 0.42, 0.19, 0.19, 0.21, i % 2 ? bulb : 0xfe696d, true)
    }
    g.surface = surface.render
    for (const s of [-1, 1]) tickets(g, label, 665 + s * 18.6, 173, 0, s === 1 ? 12 : 15)
  })
  swings(d)
  midway(d)
}
function swings({ scene, material, patch, update }: District) {
  const x = 667,
    z = -279
  patch('Luna Park / lanțuri', (g) => {
    g.frame(x, z)
    g.pool(0, 0, 41, 38)
    turned(
      g,
      0,
      0,
      [
        [0, 11.45],
        [0.42, 11.45],
        [0.51, 11.36, brass],
        [0.53, 0],
      ],
      crimson,
      32
    )
    turned(
      g,
      0,
      0,
      [
        [0.5, 3.7],
        [1.3, 3.12],
        [4.3, 2.41],
        [13.2, 1.27],
        [14.5, 1.83],
      ],
      petrol,
      24
    )
    g.solid(0, 0, 5.6, 5.6, 15.1, 'metal')
    for (let i = 0; i < 20; i++) {
      const a = (i * tau) / 20,
        b = ((i + 1) * tau) / 20
      const pt = (t: number, h: number): Vec => [Math.sin(t) * 12.95, h, Math.cos(t) * 12.95]
      g.frame(x, z)
      g.strut(pt(a, 0.03), pt(a, 1.2), 0.097, indigo)
      g.strut(pt(a, 1.15), pt(b, 1.15), 0.066, brass)
      g.strut(pt(a, 0.45), pt(b, 0.45), 0.066, ivory)
      const mid = (a + b) * 0.5
      g.frame(x + Math.sin(mid) * 12.81, z + Math.cos(mid) * 12.81, mid)
      g.solid(0, 0, 4, 0.21, 1.2, 'metal')
    }
  })
  const g = new Batch()
  const bulbs = glints()
  canopy(g, 0, 0, 13.2, 18.3, 7.95, 32)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    g.frame(0, 0, a)
    const tint = colors[i % 4]
    g.surface = surface.canvas
    for (const s of [-1, 1]) {
      g.strut([s * 0.72, 13.23, 7.82], [s * 0.69, 3.74, 11.43], 0.052, indigo)
      g.strut([s * 0.69, 3.74, 11.43], [s * 0.69, 2.88, 10.94], 0.043, brass)
      g.strut([s * 0.69, 3.74, 11.43], [s * 0.69, 2.88, 11.91], 0.042, brass)
    }
    g.box(0, 2.88, 11.43, 1.54, 0.18, 1.1, tint, true)
    g.box(0, 3.34, 11.91, 1.54, 1.02, 0.16, tint, true)
    g.box(0, 3.36, 10.96, 1.46, 0.071, 0.097, brass)
    g.box(0, 3.59, 12.02, 1.43, 0.14, 0.08, ivory)
    g.surface = surface.light
    g.box(0, 3.03, 12.02, 1.42, 0.099, 0.063, bulb)
    bulbs.add(g.point(0, 13.23, 7.91), i % 2 ? 0xff6345 : bulb)
  }
  const rotor = g.emit(scene, material, 'Luna Park / scaune')
  const glow = bulbs.finish(rotor, 'Luna Park / coroana', 3.6)
  rotor.position.set(x, 0, z)
  update.push((time, camera, dusk, _hour, showSeconds) => {
    rotor.visible = showSeconds === undefined && Math.hypot(camera.position.x - x, camera.position.z - z) < 234
    rotor.rotation.y = time * 0.561
    glow(dusk)
  })
}

function stringLights(g: Batch, x: number, z: number, span: number, rise: number, n: number) {
  for (const a of [x, x + span]) {
    g.box(a, rise * 0.5, z, 0.15, rise, 0.15, indigo)
    g.solid(a, z, 0.15, 0.15, rise, 'metal')
  }
  for (let i = 0; i < n; i++) {
    const p = (j: number): Vec => [x + (j * span) / n, rise - 1.42 + 1.42 * ((2 * j) / n - 1) ** 2, z]
    const q = p(i),
      r = p(i + 1)
    g.strut(q, r, 0.032, indigo)
    g.surface = surface.light
    const hue = [bulb, 0x52d7c8, 0xff6655, 0xffe6a3][i % 4]
    g.box(...q, 0.17, 0.24, 0.17, hue, true)
    g.surface = surface.canvas
    if (i % 2 === 0) {
      const u = p(i + 0.5)
      u[1] -= 0.98
      g.quad(q, r, u, u, [crimson, petrol, brass][i % 3])
    }
  }
  g.surface = surface.render
}

function midway({ patch, label }: District) {
  const rng = random(64490)
  patch('Luna Park / aleea de seară', (g) => {
    for (const x of [608, 654]) {
      const yaw = x < 632 ? Math.PI / 2 : -Math.PI / 2
      for (let i = 0; i < 10; i++) {
        const u = 227 + i * 15
        if (i % 3 === 0) {
          tree(g, rng, x, u)
          bench(g, x + (x < 632 ? 4 : -4), u, yaw)
        } else tickets(g, label, x + 1.8 * Math.sin(i), u, yaw, [15, 21, 12, 22][i % 4])
      }
    }
    g.frame()
    for (let k = 0; k < 6; k++) stringLights(g, 600, 219 + k * 31, 61, 10.3, 32)
    for (const z of [242, 304, 352]) {
      g.frame(680, z)
      g.solid(0, 0, 12.3, 12.3, 5.72, 'wood')
      g.pool(0, 0, 24, 24)
      g.box(0, 2.84, 0, 12.3, 5.68, 12.3, indigo)
      canopy(g, 0, 0, 5.74, 12.51, 9.12, 16)
    }
  })
  patch('Luna Park / rotondă', (g) => {
    // Frame the fight ring with stalls and string lights. Leave the west
    // entrance clear so a player arriving by road can walk straight in.
    for (const x of [648, 684]) {
      for (const z of [98, 157]) {
        tickets(g, label, x, z, (x < 660 ? 0.76 : -0.76) + (z > 130 ? Math.PI : 0), z < 130 ? 21 : 15)
      }
    }
    for (const z of [87, 111, 132, 152, 183]) {
      tree(g, rng, 691, z)
      if (z !== 183) bench(g, 688, z, -Math.PI / 2)
    }
    for (const x of [647, 685])
      for (const z of [21, 38, 61]) {
        tree(g, rng, x, z)
        bench(g, x + (x < 660 ? 2 : -2), z, x < 660 ? Math.PI / 2 : -Math.PI / 2)
      }
    for (const z of [106, 151]) stringLights(g.frame(), 646, z, 41, 7.42, 24)
    for (const z of [60, 92, 128, 169]) {
      tree(g, rng, 611, z)
      bench(g, 614, z, Math.PI / 2)
    }
    for (const z of [53, 128]) {
      for (const side of [-1, 1]) {
        g.frame(579 + 17 * side, z)
        turned(
          g,
          0,
          0,
          [
            [0, 0.54],
            [0.16, 0.54],
            [0.21, 0.19],
            [2.67, 0.092],
          ],
          ivory,
          8
        )
        g.solid(0, 0, 0.98, 0.98, 2.71, 'metal')
        canopy(g, 0, 0, 2.62, 3.84, 3.24, 12)
        bench(g, 579 + 17 * side, z + 2.01, Math.PI)
      }
    }
  })
  for (const [x, z, count] of [
    [608, -145, 8],
    [661, -362, 4],
    [657, -245, 2],
    [663, -30, 2],
  ]) {
    patch('Luna Park / chioșcuri / ' + z, (g) => {
      const yaw = x < 632 ? Math.PI / 2 : -Math.PI / 2
      for (let i = 0; i < count; i++) {
        const u = z + i * 14
        tickets(g, label, x + 1.8 * Math.sin(i), u, yaw, [15, 21, 12, 22][i % 4])
        tree(g, rng, x, u + 6.46)
      }
    })
  }
  patch('Luna Park / circ', (g) => {
    for (const z of [-340, -315, -257, -221, -151, -131, -103, -74, -33]) {
      for (const x of [589, 688]) {
        if (x > 620 && z >= -112 && z <= -41) continue
        tree(g, rng, x, z)
      }
    }
  })
}

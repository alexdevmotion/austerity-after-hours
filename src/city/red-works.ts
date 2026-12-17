import { Batch, surface, type Vec } from './batch.ts'
import { flag, grate, notice, service, workshop } from './atlas.ts'
import { turned } from './estuary.ts'
import type { District } from './beltway.ts'
import type { Lettering } from './lettering.ts'

const oxide = 0x9d3a26,
  brick = 0xc67c5a,
  iron = 0x383538,
  ivory = 0xd9c298,
  yellow = 0xe59035,
  ash = 0x4f4f4d

// The mill's sawtooth roofs have an exposed truss at either end. Every
// third bay has an open furnace behind a half-drawn metal curtain.
function mill(g: Batch, label: Lettering, z: number, bays: number, plant: number) {
  const pitch = 11.6,
    w = pitch * bays
  g.frame(-597, z, -Math.PI / 2)
  g.solid(0, 0, w, 22, 14.4)
  g.pool(0, 1, w * 1.52, 42)
  g.surface = surface.brick
  g.box(0, 6.52, 0, w, 13.04, 22, brick)
  g.surface = surface.metal
  g.box(0, 0.26, 0, w + 0.3, 0.52, 22.63, iron)
  g.box(0, 13.18, 0, w + 0.7, 0.33, 23, iron, true)
  for (let i = 0; i < bays; i++) {
    const u = pitch * (i + 0.5 - bays * 0.5),
      a = u - pitch * 0.5,
      b = u + pitch * 0.5,
      c = b - 2.45
    g.surface = surface.canvas
    g.quad([a, 13.21, 11.46], [c, 18, 11.46], [c, 18, -11.46], [a, 13.21, -11.46], ash)
    g.quad([c, 18, 11.46], [b, 13.21, 11.46], [b, 13.21, -11.46], [c, 18, -11.46], 0x526266)
    for (const s of [-1, 1]) {
      const v = s * 11.38
      g.surface = surface.brick
      g.quad([a, 13.23, v], [b, 13.23, v], [c, 18, v], [c, 18, v], brick)
      g.strut([a, 13.16, v], [c, 18, v], 0.183, iron)
      g.strut([b, 13.16, v], [c, 18, v], 0.183, iron)
      g.strut([c, 13.16, v], [c, 18, v], 0.13, iron)
      g.box(a, 6.64, v, 0.57, 13.31, 0.86, 0xa05d4a)
      g.box(u, 10.36, v, 10.22, 3.98, 0.17, iron)
      for (let j = 0; j < 8; j++) {
        const warm = (i * 17 + j * 7 + plant) % 13 < 5
        g.surface = warm ? surface.light : surface.canvas
        g.panel(u + (j - 3.5) * 1.25, 10.4, v + s * 0.105, 1.14, 3.62, undefined, warm ? 0xe27e35 : 0x435356)
      }
      g.surface = surface.metal
      g.box(u, 10.7, v + s * 0.13, 10.2, 0.11, 0.14, iron)
      if (s < 0) continue
      const open = (i + plant) % 3 === 1
      g.box(u, 3.77, 11.26, 8.52, 7.53, 0.39, iron)
      g.panel(u, 3.54, 11.49, 8.05, 7.05, workshop, 0xaaa18d)
      if (open) {
        g.surface = surface.light
        g.panel(u, 1.6, 11.53, 7.76, 3.02, undefined, 0xea5319)
        g.panel(u, 1.4, 11.55, 7.34, 2.38, undefined, 0xff8826)
        g.panel(u, 1.12, 11.58, 6.96, 1.8, undefined, 0xffdc5d)
        g.surface = surface.metal
        for (let j = -3; j <= 3; j++) {
          const x = u + 1.02 * j
          g.box(x, 1.56, 11.72, 0.24, 3.14, 0.28, iron)
        }
        g.box(u, 3.11, 11.71, 7.92, 0.17, 0.16, iron)
        g.pool(u, 13.41, 19, 14, 0xe36e27)
      }
      g.box(u, 7.7, 12.58, 10.64, 0.24, 3.73, ash, true)
      g.surface = surface.light
      g.box(u, 7.49, 13.78, 4.92, 0.12, 0.19, 0xffb05e, true)
      g.surface = surface.canvas
      for (const wing of [-1, 1]) {
        const x = u + 4.83 * wing
        g.strut([x, 7.77, 14.33], [x, 8.66, 11.41], 0.048, iron)
        g.box(x, 0.65, 11.71, 0.32, 1.3, 0.33, yellow)
        g.panel(x, 2.04, 11.431, 0.84, 1.32, wing > 0 ? notice : service(0))
      }
    }
  }
  g.surface = surface.render
  for (const s of [-1, 1]) {
    const x = s * w * 0.5
    g.box(x, 6.52, 11.38, 0.49, 13.04, 0.59, 0x8c7c72)
    for (let i = -1; i <= 1; i++) {
      g.box(x, 9.42, i * 6.8, 0.26, 3.9, 6.18, iron)
      g.box(x, 9.48, i * 6.8, 0.4, 3.55, 5.87, 0x5c6969)
      g.box(x, 9.3, i * 6.8, 0.51, 0.12, 6.21, iron)
    }
  }
  g.box(0, 15.66, 11.91, 23.6, 4.3, 0.68, iron, true)
  label(g, plant, 0, 15.66, 12.28, 23.12, 3.84)
  g.surface = surface.light
  g.box(0, 17.92, 12.16, 23.3, 0.084, 0.3, 0xff9958, true)
  g.surface = surface.render
}

// The two steam lines follow the brick frontage and cross the loop
// above the traffic. All railings and cross-bracing sit on the high deck.
function conveyor(g: Batch, z: number) {
  g.frame(-632, z)
  g.surface = surface.metal
  for (const x of [-23, 17]) {
    g.solid(x, 0, 1.96, 3.41, 11.36, 'metal')
    g.box(x, 0.87, 0, 2.02, 1.74, 3.52, ash)
    for (const side of [-1, 1]) {
      g.box(x, 6.4, side * 1.4, 0.51, 12.8, 0.56, oxide)
      for (let k = 0; k < 4; k++)
        g.strut([x, k * 2.8 + 1.7, side * 1.4], [x, k * 2.8 + 4.45, -side * 1.4], 0.17, iron)
    }
  }
  g.box(-5, 11.43, 0, 68, 0.49, 3.94, ash, true)
  g.overhang(-5, 13.04, 0, 68, 3.71, 4.27)
  for (const s of [-1, 1]) {
    const v = s * 1.82
    g.surface = surface.canvas
    g.box(-5, 14.64, v, 68, 0.35, 0.32, oxide)
    g.box(-5, 13.99, v, 68, 0.15, 0.13, yellow)
    g.box(-5, 12.57, v * 0.56, 68, 1.03, 1.04, s > 0 ? 0x66544a : 0x734330, true)
    for (let i = 0; i < 17; i++) {
      const u = -39 + i * 4
      g.strut([u, 11.65, v], [u + 2, 14.6, v], 0.15, oxide)
      g.strut([u + 2, 14.6, v], [u + 4, 11.65, v], 0.15, oxide)
      g.box(u, 12.57, v * 0.56, 0.23, 1.28, 1.27, iron, true)
    }
    g.surface = surface.light
    for (const a of [-16, 0, 16]) g.box(a, 11.12, v, 2.69, 0.13, 0.31, 0xffb468, true)
  }
  g.surface = surface.render
}

function tank(g: Batch, x: number, z: number, r: number, h: number, tint: number) {
  g.frame(x, z)
  g.pool(0, 0, 3.63 * r, 3.63 * r)
  for (const a of [0, Math.PI / 4]) g.frame(x, z, a).solid(0, 0, 1.42 * r, 1.42 * r, h, 'metal')
  g.frame(x, z)
  g.surface = surface.metal
  turned(
    g,
    0,
    0,
    [
      [0, r],
      [0.91, r],
      [0.99, r * 0.98],
      [h * 0.71, r * 0.98, tint],
      [h * 0.82, r * 0.98, ivory],
      [h, r * 0.98, tint],
      [h + 0.26, r],
      [h + 0.34, r * 0.95],
      [h + 1.6, 0.41 * r],
      [h + 1.6, 0],
    ],
    ash,
    18
  )
  for (let i = 0; i < 18; i++) {
    const a = (2 * Math.PI * i) / 18
    g.frame(x, z, a)
    g.box(0, h + 0.84, r * 0.96, 0.061, 1.23, 0.061, iron)
    g.box(0, h + 1.47, r * 0.95, r * 0.35, 0.063, 0.071, yellow)
  }
  g.frame(x, z, Math.PI / 2)
  for (const s of [-1, 1]) g.box(s * 0.48, h * 0.5 + 0.66, r + 0.08, 0.096, h + 1.32, 0.081, iron)
  for (let i = 0; i < h / 0.54 + 2; i++) g.box(0, i * 0.54, r + 0.08, 0.97, 0.061, 0.084, yellow)
  g.surface = surface.render
}

function gate(g: Batch, label: Lettering) {
  g.frame(-615, -151, -Math.PI / 2)
  for (const s of [-1, 1]) {
    const u = s * 9
    g.box(u, 4.68, 0, 1.17, 9.36, 1.2, 0xa95840)
    g.solid(u, 0, 1.17, 1.2, 9.36)
    g.box(u, 0.73, 0, 1.54, 1.46, 1.48, 0xb49675)
    g.box(u, 9.46, 0, 1.51, 0.35, 1.42, ivory)
    g.box(u, 11.25, 0, 0.063, 3.62, 0.079, iron)
    g.surface = surface.fabric
    g.panel(u + s * 1.19, 12.11, 0.12, s * 2.32, 1.5, flag)
    g.surface = surface.render
    g.box(u, 2.28, 0.627, 0.67, 0.91, 0.06, 0x56352e)
    g.panel(u, 2.28, 0.669, 0.59, 0.79, notice)
  }
  g.box(0, 7.96, 0, 17.4, 3.08, 0.54, iron, true)
  label(g, 1, 0, 7.96, 0.29, 16.9, 2.72)
  g.overhang(0, 7.96, 0, 17.4, 3.08, 0.54)
  g.surface = surface.light
  g.box(0, 6.42, 0.09, 16.14, 0.13, 0.49, 0xffb14e, true)
  g.surface = surface.render
  for (const v of [-1, 1]) {
    g.frame(-616, -151 + v * 14.68, -Math.PI / 2)
    g.solid(0, 0, 6.78, 4.71, 4.15)
    g.pool(0, 0, 11.82, 10.42)
    g.box(0, 1.9, 0, 6.78, 3.8, 4.71, 0xcc9466)
    g.box(0, 2.3, 0.14, 6.86, 1.72, 4.8, 0x374649)
    for (let i = -3; i <= 3; i++) {
      g.box(i, 2.29, 2.59, 0.094, 1.86, 0.13, iron)
      g.box(i, 2.26, 2.6, 0.89, 1.58, 0.073, i % 3 ? 0x785643 : 0xc08545)
    }
    g.box(0, 3.94, 0, 7.31, 0.39, 5.57, 0x785e4c, true)
    label(g, v < 0 ? 7 : 9, 0, 3.39, 2.392, 6.53, 0.7)
    g.panel(0, 0.64, 2.38, 2.01, 0.67, grate)
  }
}

function flywheel({ scene, material, update }: District) {
  const g = new Batch()
  const at = (i: number, r: number, z: number): Vec => [
    Math.sin((i * Math.PI) / 24) * r,
    Math.cos((i * Math.PI) / 24) * r,
    z,
  ]
  g.surface = surface.metal
  for (let i = 0; i < 48; i++) {
    for (const s of [-1, 1]) {
      g.quad(at(i, 5.5, s), at(i + 1, 5.5, s), at(i + 1, 6.4, s), at(i, 6.4, s), oxide)
      if (i % 4 === 0) g.strut(at(i, 0, s * 0.71), at(i, 5.79, s * 0.71), 0.37, oxide)
    }
    g.quad(at(i, 6.4, -1), at(i + 1, 6.4, -1), at(i + 1, 6.4, 1), at(i, 6.4, 1), iron)
    if (i % 2 === 0) g.strut(at(i, 6.53, -1.03), at(i, 6.53, 1.03), 0.36, ash)
  }
  g.box(0, 0, 0, 2.64, 2.64, 2.28, yellow, true)
  const wheel = g.emit(scene, material, 'Laminor / volant')
  wheel.position.set(-611, 9.85, -84)
  update.push((time, camera) => {
    wheel.visible = Math.hypot(camera.position.x + 611, camera.position.z + 84) < 245
    wheel.rotation.set(0, -Math.PI / 2, time * 0.67, 'YXZ')
  })
}

export function steelworks(d: District) {
  d.patch('Uzinele Roșii / poartă', (g) => {
    gate(g, d.label)
    mill(g, d.label, -150, 6, 8)
    mill(g, d.label, -69.4, 7, 23)
    g.frame(-611, -84, -Math.PI / 2)
    g.box(0, 9.85, -2.36, 2.3, 2.16, 5.28, iron, true)
    g.box(0, 4.87, -1.86, 3.26, 9.74, 1.59, ash)
    g.solid(0, -1.86, 3.26, 1.59, 9.74, 'metal')
    g.overhang(0, 9.85, 0, 13.44, 13.44, 2.3)
    conveyor(g, -111)
  })
  d.patch('Uzinele Roșii / turnătorie', (g) => {
    mill(g, d.label, 64, 7, 9)
    mill(g, d.label, 139, 5, 8)
    conveyor(g, 53)
    conveyor(g, 156)
  })
  for (const end of [-1, 1])
    d.patch('Uzinele Roșii / rezervoare ' + end, (g) => {
      for (let i = 0; i < 4; i++) {
        const z = end * (31 + i * 45)
        for (const col of [0, 1])
          tank(g, -661 - col * 19.5, z, 8.1 + col, 12.2 + col * 4.9, (i + col) % 2 ? oxide : 0x627774)
        g.frame(-670, z)
        g.box(0, 8.76, 0, 20.23, 0.93, 1.22, 0x5a4541, true)
        g.overhang(0, 8.76, 0, 20.23, 0.93, 1.22)
      }
    })
  flywheel(d)
}

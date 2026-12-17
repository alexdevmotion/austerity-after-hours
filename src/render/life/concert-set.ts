import * as T from 'three'
import { Batch, surface, type Vec } from '../../city/batch.ts'
import { penumbra, random } from '../../city/atlas.ts'
import { charcoal, enamel, gold, lit } from './craft.ts'
import { Cloth } from './weaving.ts'
import { beat, finale, type Concert } from '../../life/concert.ts'

export const deck = 1.02
const red = 0xb01e27,
  wine = 0x620c20,
  navy = 0x12283e,
  brass = 0xe7a350
const iron = 0x394147,
  pale = 0xffe6a1,
  ink = 0x111921
const pi = Math.PI
const lights = [-5.62, -3.73, -1.84, 0, 1.84, 3.73, 5.62]
const gels = [0xf8a65d, 0xff7350, 0xffbf5d, 0xffe5a3, 0xffc05c, 0x74cfeb, 0x739cfa]

/** Painted rostrum board. An original sunburst and two embroidered flowers
 * frame the name of the workers’ club. */
function playbill(stage: T.Group) {
  const panel = document.createElement('canvas')
  panel.width = 1536
  panel.height = 420
  const p = panel.getContext('2d')!,
    grain = random(723)
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    p.fillStyle = c
    p.fillRect(x, y, w, h)
  }
  const polygon = (c: string, ...points: [number, number][]) => {
    p.beginPath()
    for (const [x, y] of points) p.lineTo(x, y)
    p.closePath()
    p.fillStyle = c
    p.fill()
  }
  const yellow = '#f9c663',
    ivory = '#fff0bd',
    carmine = '#af2026',
    blue = '#132e40'
  rect(0, 0, 1536, 420, carmine)
  for (let i = 0; i < 44; i++) {
    const a = (i * pi) / 22,
      b = a + 0.079
    polygon(
      '#c72e24',
      [768, 285],
      [768 + 960 * Math.cos(a), 285 + 960 * Math.sin(a)],
      [768 + 960 * Math.cos(b), 285 + 960 * Math.sin(b)]
    )
  }
  for (const s of [1, -1]) {
    const x = s > 0 ? 1387 : 149
    const y = 201
    polygon(blue, [x, 38], [x + 124, y], [x, 364], [x - 124, y])
    polygon(yellow, [x, 51], [x + 113, y], [x, 351], [x - 113, y])
    polygon(carmine, [x, 64], [x + 102, y], [x, 338], [x - 102, y])
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      p.save()
      p.translate(x, y)
      p.rotate(a)
      polygon(ivory, [0, -11], [-16, -51], [0, -92], [16, -51])
      polygon(blue, [0, -39], [-5, -54], [0, -69], [5, -54])
      p.restore()
    }
    for (const j of [-1, 1]) {
      const u = x + j * 99
      polygon(blue, [u, 63], [u + 14, 84], [u, 105], [u - 14, 84])
      polygon(yellow, [u, 296], [u + 14, 317], [u, 338], [u - 14, 317])
    }
  }
  const text = (words: string, y: number, size: number, width: number, colour: string, x = 768) => {
    p.fillStyle = colour
    p.font = '900 ' + size + 'px "Barlow Condensed", sans-serif'
    p.textAlign = 'center'
    p.fillText(words, x, y, width)
  }
  text('F E S T I V A L U L   N A Ț I O N A L', 110, 50, 785, yellow)
  rect(298, 91, 156, 4, yellow)
  rect(1082, 91, 156, 4, yellow)
  text('CÎNTAREA ROMÂNIEI', 244, 139, 948, '#72131f', 772)
  text('CÎNTAREA ROMÂNIEI', 236, 139, 948, ivory)
  rect(304, 267, 928, 72, blue)
  text('ORCHESTRA   I.T.B.      •      BUCUREȘTI      •      1989', 319, 46, 865, ivory)
  for (let i = 0; i < 3; i++) rect(0, 376 + i * 12, 1536, 12, ['#124778', '#ffcc57', '#e93c25'][i])
  for (let i = 0; i < 18000; i++)
    rect(grain() * 1536, grain() * 420, grain() * 4, 1, i % 2 ? '#39141b22' : '#fff7dd20')
  for (const y of [10, 361]) rect(6, y, 1524, 4, yellow)
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const sign = new T.Mesh(new T.PlaneGeometry(10.21, 2.79), new T.MeshBasicMaterial({ map, color: 0xf1dfcf }))
  sign.position.set(0, 4.355, -5.855)
  sign.name = 'Foaia de concurs / Cîntarea României'
  stage.add(sign)
}

function lattice(g: Batch, a: Vec, b: Vec, steps: number) {
  const [x, y, z] = a,
    [u, v] = b
  const at = (i: number, s: number, k: number): Vec => [
    x + ((u - x) * i) / steps + (x === u ? s * 0.119 : 0),
    y + ((v - y) * i) / steps + (x === u ? 0 : s * 0.119),
    z + k * 0.119,
  ]
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) g.strut(at(0, s, k), at(steps, s, k), 0.029, iron)
    for (let i = 0; i < steps; i++) {
      const k = i % 2 ? 1 : -1
      g.strut(at(i, s, k), at(i + 1, s, -k), 0.016, iron)
      g.strut(at(i, k, s), at(i + 1, -k, s), 0.016, 0x697577)
    }
  }
}

function drapes(g: Batch) {
  g.surface = surface.canvas
  for (let i = 0; i < 112; i++) {
    const top = (j: number, y: number): Vec => [
      -6.93 + (13.86 * j) / 112,
      y,
      -6.173 + 0.074 * Math.sin(j * pi * 0.47),
    ]
    g.quad(
      top(i, deck),
      top(i + 1, deck),
      top(i + 1, 5.92),
      top(i, 5.92),
      navy,
      undefined,
      0.79 + 0.2 * Math.cos(i * 1.5)
    )
  }
  g.box(0, 5.863, -5.992, 13.89, 0.473, 0.041, wine)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 28; i++) {
      const vertex = (k: number, t: number): Vec => [
        s * (6.941 - (1 - k / 28) * (2.351 - (1 - t) * 0.33 - 1.052 * Math.sin(pi * (1 - t) * 0.857))),
        deck + 4.98 * t,
        -5.7 + 0.109 * Math.cos(k * 1.014) + 0.13 * Math.sin(t * pi),
      ]
      for (let j = 0; j < 10; j++) {
        const a = j / 10,
          b = (j + 1) / 10
        g.quad(
          vertex(i, a),
          vertex(i + 1, a),
          vertex(i + 1, b),
          vertex(i, b),
          i % 4 ? red : wine,
          undefined,
          0.72 + 0.26 * Math.cos(i)
        )
        if (i === 1 || i === 3) g.strut(vertex(i, a), vertex(i, b), i === 1 ? 0.021 : 0.008, gold)
      }
    }
    g.box(s * 6.265, 2.52, -5.362, 1.24, 0.19, 0.09, brass)
    g.box(s * 6.324, 3.54, -6.03, 0.22, 5.19, 0.25, iron)
    // Swags across the valance and a knot of gold cord at each end.
    for (let i = 0; i < 26; i++) {
      const lip = (u: number, h = 0): Vec => [s * u * 0.265, 6.03 + h - 0.439 * Math.sin((u * pi) / 26), -5.45]
      const a = lip(i),
        b = lip(i + 1)
      g.quad(a, b, [b[0], 6.1, b[2]], [a[0], 6.1, a[2]], red, undefined, 0.75 + 0.2 * Math.sin(i * 3.1))
      g.strut(lip(i), lip(i + 1), 0.027, brass)
      g.strut(lip(i, 0.065), lip(i + 1, 0.065), 0.011, gold)
    }
  }
}

function speaker(g: Batch, x: number, z: number) {
  const base = deck + 0.04
  g.surface = enamel
  g.box(x, base + 1.08, z, 1.07, 2.16, 0.93, ink)
  g.box(x, base + 1.08, z + 0.467, 1.011, 2.09, 0.034, 0x282929)
  for (const y of [0.51, 1.353]) {
    for (const [r, d, c] of [
      [0.375, 0, 0x151619],
      [0.338, 0.006, 0x484145],
      [0.302, 0.008, 0x221f23],
      [0.144, 0.012, ink],
    ]) {
      const point = (k: number): Vec => [
        x + r * Math.cos((k * pi) / 9),
        base + y + r * Math.sin((k * pi) / 9),
        z + 0.49 + d,
      ]
      const centre: Vec = [x, base + y, z + 0.49 + d]
      for (let k = 0; k < 18; k++) g.quad(centre, point(k), point(k + 1), centre, c)
    }
  }
  g.box(x, base + 1.898, z + 0.497, 0.723, 0.207, 0.04, 0x0c1012)
  g.box(x, base + 1.898, z + 0.52, 0.51, 0.026, 0.015, 0x918a7a)
  for (const dx of [-0.511, 0.511]) g.box(x + dx, base + 1.08, z + 0.493, 0.026, 2.155, 0.017, 0x978573)
  for (const dy of [0.033, 1.02, 2.135]) g.box(x, base + dy, z + 0.5, 1.063, 0.033, 0.02, 0x776a5d)
}

function platform(g: Batch) {
  g.surface = surface.wood
  g.box(0, 0.485, -3.2, 14, 0.97, 6.4, 0x40312a)
  for (let k = 0; k < 26; k++)
    g.box(0, deck - 0.031, (-(k + 0.5) * 6.4) / 26, 14, 0.062, 0.243, k % 3 ? 0xa5724d : 0x986346)
  g.surface = surface.canvas
  g.box(0, 0.51, 0, 13.98, 0.83, 0.035, 0x5d111a)
  for (let k = 0; k < 7; k++) {
    for (let j = 0; j < 20; j++) {
      const rope = (i: number, dy = 0): Vec => [
        k * 2 - 7 + i * 0.1,
        0.842 + dy - 0.56 * Math.sin((i * pi) / 20),
        0.037 + 0.02 * Math.sin(i * 1.7),
      ]
      const a = rope(j),
        b = rope(j + 1)
      g.quad(a, b, [b[0], 0.931, b[2]], [a[0], 0.931, a[2]], red, undefined, 0.85 + 0.15 * Math.sin(j * 2.7))
      g.strut(a, b, 0.021, brass)
      if (j % 2 === 0) g.strut(a, rope(j, -0.078), 0.008, brass)
    }
  }
  for (let k = 0; k < 8; k++) g.box(k * 1.98 - 6.93, 0.649, 0.047, 0.088, 0.44, 0.07, brass)
  g.box(0, 0.937, 0.021, 14, 0.085, 0.097, brass)
  g.box(0, 0.115, 0.021, 14, 0.088, 0.06, 0x7d4a2d)
  g.surface = enamel
  g.box(-1.042, deck + 0.157, -4.47, 1.62, 0.309, 1.788, navy)
  g.box(-1.042, deck + 0.292, -4.47, 1.68, 0.062, 1.82, brass)
  for (const s of [-1, 1]) {
    const x = s * 6.74
    lattice(g, [x, deck, -0.362], [x, 6.1, -0.362], 16)
    lattice(g, [x, deck, -6.21], [x, 6.1, -6.21], 16)
    g.box(x, 6.072, -3.24, 0.15, 0.15, 6.2, iron, true)
    speaker(g, 6.014 * s, -1.06)
    g.box(s * 3.68, deck + 0.174, -0.52, 1.302, 0.348, 0.674, ink)
    g.box(s * 3.68, deck + 0.186, -0.177, 1.161, 0.26, 0.02, 0x39383a)
    for (let k = -4; k <= 4; k++) g.box(s * 3.68 + k * 0.112, deck + 0.192, -0.155, 0.016, 0.248, 0.01, 0x222020)
  }
  lattice(g, [-6.76, 6.1, -0.362], [6.76, 6.1, -0.362], 34)
  for (const [i, x] of lights.entries()) {
    g.surface = enamel
    g.box(x, 5.932, -0.36, 0.096, 0.382, 0.121, iron)
    g.box(x, 5.616, -0.36, 0.332, 0.417, 0.368, charcoal, true)
    g.surface = lit
    g.box(x, 5.409, -0.4, 0.267, 0.018, 0.291, gels[i], true)
    g.panel(x, 5.501, -0.173, 0.243, 0.095, undefined, gels[i])
  }
  for (let i = 0; i < 29; i++) {
    const x = (i - 14) * 0.46
    g.surface = enamel
    g.box(x, deck + 0.083, -0.114, 0.221, 0.163, 0.18, 0x443b32)
    g.surface = lit
    g.panel(x, deck + 0.087, -0.018, 0.153, 0.082, undefined, i % 2 ? pale : 0xffac4d)
  }
}

function microphones(g: Batch) {
  for (const x of [-4.25, -2.16, 0, 2.13, 4.27]) {
    const side = x > 0 ? 1 : -1,
      z = (Math.abs(x) > 3 ? -2.56 : -1.42) + (x === 0 ? 0.37 : 0),
      u = x + 0.57 * side
    const y = deck + (x === 0 ? 0.929 : 1.061)
    g.surface = enamel
    for (let j = 0; j < 3; j++) {
      g.strut(
        [u, deck + 0.26, z],
        [u + 0.255 * Math.sin((2 * pi * j) / 3), deck + 0.023, z + 0.255 * Math.cos((2 * pi * j) / 3)],
        0.018,
        ink
      )
    }
    g.strut([u, deck + 0.07, z], [u, y, z], 0.014, 0x675e55)
    g.strut([u + side * 0.208, y - 0.089, z + 0.081], [x, y + 0.19, z - 0.48], 0.012, ink)
    g.strut([x, y + 0.19, z - 0.48], [x - 0.03 * side, y + 0.18, z - 0.59], 0.041, 0xc0ad9a)
    const cable = (t: number): Vec => [
      u + (6 * side - u) * t + 0.34 * Math.sin(2 * pi * t),
      deck + 0.017,
      z - (z + 1.38) * t + 0.329 * Math.sin(t * pi * 3),
    ]
    for (let k = 0; k < 17; k++) g.strut(cable(k / 17), cable((k + 1) / 17), 0.011, ink)
  }
}

/** A single translucent draw for the seven pools and their shafts of light.
 * No extra dynamic lights or full-screen passes are needed. */
function beams(stage: T.Group) {
  const g = new Batch()
  for (let i = 0; i < lights.length; i++) {
    const x = lights[i],
      cx = x * 0.78,
      z = -2.24
    const mask: [number, number, number, number] = [0, 0, 4096, 4096]
    const spot = (u: number, v: number): Vec => [cx + u * 1.72, deck + 0.025, z + v * 1.88]
    g.quad(spot(-1, 1), spot(1, 1), spot(1, -1), spot(-1, -1), gels[i], mask, 1.85)
    g.quad(
      [cx - 1.79, deck + 0.025, z],
      [cx + 1.79, deck + 0.025, z],
      [x + 0.174, 5.405, -0.43],
      [x - 0.174, 5.405, -0.43],
      gels[i],
      [0, 890, 4096, 2010],
      0.72
    )
  }
  const mat = new T.MeshBasicMaterial({
    map: penumbra(),
    vertexColors: true,
    transparent: true,
    opacity: 0.091,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  g.emit(stage, mat, 'Reflectoare cu filtre de culoare')
  return (time: number, show?: Concert) => {
    const pulse = 0.5 + 0.5 * Math.cos((time * pi * 2) / beat)
    const wave = show ? Math.max(...show.struck) : -10
    const hit = show && time >= wave && time - wave < 0.37 ? Math.exp((wave - time) * 9) : 0
    mat.opacity = show ? 0.082 + 0.025 * pulse + 0.035 * hit + (time > finale - 0.99 ? 0.042 : 0) : 0.044
  }
}

export function setPieces(stage: T.Group, material: T.Material) {
  const g = new Batch()
  platform(g)
  drapes(g)
  microphones(g)
  g.emit(stage, material, 'Estrada în aer liber')
  const rug = new Cloth()
  rug.cover('scoarta', 0, deck + 0.009, -2.629, 10.56, 3.853)
  rug.furnish(stage)
  const shadows = new Batch()
  for (const x of [-5.98, -4.25, -2.16, 0, 2.13, 4.27, 5.98]) {
    const z = Math.abs(x) > 5 ? -1.03 : Math.abs(x) > 3 ? -3.43 : -2.36
    shadows.quad(
      [x - 1.11, deck + 0.019, z + 0.93],
      [x + 1.11, deck + 0.019, z + 0.93],
      [x + 1.11, deck + 0.019, z - 0.93],
      [x - 1.11, deck + 0.019, z - 0.93],
      0x190b0b,
      [0, 0, 4096, 4096]
    )
  }
  shadows.emit(
    stage,
    new T.MeshBasicMaterial({
      map: penumbra(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    'Umbre pe scoarță'
  )
  playbill(stage)
  return beams(stage)
}

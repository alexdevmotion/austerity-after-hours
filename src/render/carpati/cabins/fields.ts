import * as T from 'three'
import { terraces } from '../../../carpati/terrain.ts'
import { random } from '../../../city/atlas.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { turn } from '../../../city/litoral/shape.ts'
import { art } from './art.ts'
import { dark, oak } from './fixtures.ts'
import type { Lot } from './lots.ts'

const t = terraces.village
const radius = 74,
  front = 11.66,
  back = 94.46

/** A field painted in metres keeps the tramlines, furrows and yard entrances
 * aligned with the scenery. Gravel grain comes from the shared city shader. */
function fields() {
  const page = document.createElement('canvas')
  const scale = 11
  page.width = radius * 2 * scale
  page.height = Math.ceil((back - front) * scale)
  const p = page.getContext('2d')!,
    rng = random(7189)
  p.scale(scale, -scale)
  p.translate(radius, -back)
  function rect(x: number, d: number, w: number, h: number, fill: string) {
    p.fillStyle = fill
    p.fillRect(x, d, w, h)
  }
  rect(-radius, front, 2 * radius, back - front, '#7f864d')
  for (let i = 0; i < 3200; i++) {
    const x = (rng() - 0.5) * 148,
      d = front + rng() * (back - front)
    const w = 2 + rng() * 6.6
    const pad = p.createRadialGradient(x, d, 0, x, d, w)
    pad.addColorStop(0, ['#48663950', '#ab984c4e', '#56633746', '#ad8a4b46'][i % 4])
    pad.addColorStop(1, '#66743600')
    p.fillStyle = pad
    p.fillRect(x - w, d - w, 2 * w, 2 * w)
  }
  type Track = [number, number][]
  function lane(points: Track, width: number, tint: string, amount = 1.2) {
    p.beginPath()
    p.moveTo(...points[0])
    for (const a of points.slice(1)) p.lineTo(...a)
    p.lineJoin = p.lineCap = 'round'
    p.strokeStyle = tint
    for (let i = 0; i < 8; i++) {
      p.lineWidth = width + (amount * i) / 8
      p.globalAlpha = 0.263 - i * 0.019
      p.stroke()
    }
    p.globalAlpha = 1
  }
  const main: Track = [
    [-63.5, 19.5],
    [-42, 20],
    [-11, 19.6],
    [7, 19.354],
    [33, 19.46],
    [61, 20.411],
  ]
  lane(main, 6.52, '#a1937e', 2.52)
  lane(
    [
      [-24, 11.44],
      [-1, 11.63],
      [25, 11.54],
    ],
    4.86,
    '#a79c8c',
    1
  )
  lane(
    [
      [0, 12.41],
      [0.208, 24.163],
      [-0.187, 37.924],
    ],
    15.814,
    '#a28564',
    1.731
  )
  for (const x of [-51.011, -41.061, -33.5, -17.35, 14.875, 31.12, 39.07, 48.986, 56.318])
    lane(
      [
        [x + 0.42, 19.38],
        [x, 29.61],
      ],
      4.639,
      '#ac9476'
    )
  lane(
    [
      [-62.71, 26.391],
      [-41.06, 26.151],
      [-18, 26.95],
    ],
    3.69,
    '#99846d'
  )
  lane(
    [
      [14.63, 26.6],
      [38.135, 25.79],
      [60.43, 27.063],
    ],
    3.823,
    '#99846d'
  )
  const track: Track = [
    [8.47, 20.835],
    [11.638, 29.338],
    [12.443, 38.85],
    [12.017, 49.452],
    [14.683, 53.647],
    [23.177, 58.192],
    [23.612, 69],
  ]
  const path: Track = [
    [-11.26, 20.531],
    [-11.216, 36.03],
    [-12.4, 47.26],
    [-15.765, 56.932],
    [-21.45, 62.272],
    [-37.946, 65.152],
    [-48.297, 69.61],
  ]
  lane(track, 4.811, '#aa8e69', 1.624)
  lane(path, 3.682, '#a19072', 2.114)
  lane(
    [
      [24, 58.372],
      [34.407, 55.44],
      [43.723, 56.095],
      [48.068, 63.747],
    ],
    3.428,
    '#ad8e72',
    1.931
  )
  lane(
    [
      [-15.278, 46.419],
      [-5.151, 46.792],
      [12.354, 48.064],
    ],
    3.765,
    '#947e61'
  )
  for (const s of [-1, 1]) {
    for (const [k, p] of [main, track, path].entries()) {
      const offset = p.map(([x, z], i): [number, number] => [
        x + (k ? s * 0.826 : 0) + 0.091 * Math.cos(i),
        z + (k ? 0 : s * 0.884) + 0.089 * Math.sin(i),
      ])
      lane(offset, 0.182, '#88765a', 0.391)
      lane(
        offset.map(([u, v]) => [u + 0.101, v + 0.126]),
        0.069,
        '#b4a081',
        0.173
      )
    }
  }
  for (const [x, d, w, h, n] of [
    [-60.736, 45.46, 14.64, 14.347, 13],
    [-5.643, 62.19, 16.279, 26.84, 16],
    [34.45, 45.871, 22.991, 5.97, 16],
  ]) {
    rect(x, d, w, h, '#68573b')
    for (let j = 0; j < n; j++) {
      const u = x + ((j + 0.53) * w) / n
      lane(
        [
          [u, d + 0.63],
          [u - 0.129, d + h * 0.477],
          [u + 0.044, d + h - 0.579],
        ],
        0.572,
        '#85924a',
        0.184
      )
      lane(
        [
          [u + 0.396, d + 0.313],
          [u + 0.356, d + h - 0.33],
        ],
        0.154,
        '#a38a59',
        0.084
      )
    }
  }
  const flecks = ['#463d2a35', '#e7c88845', '#b4af6448', '#fbdeb330', '#553e2236', '#36332634']
  for (let i = 0; i < 96013; i++)
    rect(
      (rng() - 0.5) * 148,
      front + rng() * (back - front),
      0.024 + 0.207 * rng(),
      0.036 + 0.113 * rng(),
      flecks[i % 6]
    )
  const tex = new T.CanvasTexture(page)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function homestead(parent: T.Group, city?: T.MeshLambertMaterial) {
  let ground: T.Mesh | undefined
  return (p: T.Vector3) => {
    const visible = (p.x - t.x) ** 2 + (p.z - t.z) ** 2 < 534 ** 2
    if (visible && !ground) {
      const g = new Batch().frame(t.x, t.z, t.yaw)
      g.surface = surface.render
      g.quad(
        [-radius, 0.017, -front],
        [radius, 0.017, -front],
        [radius, 0.017, -back],
        [-radius, 0.017, -back],
        0xffffff,
        [0, 0, 4096, 4096]
      )
      const mat = city?.clone() ?? new T.MeshLambertMaterial({ vertexColors: true })
      if (city) mat.onBeforeCompile = city.onBeforeCompile
      if (typeof document !== 'undefined') mat.map = fields()
      ground = g.emit(parent, mat, 'Cîrțișoara / livezi')
      ground.castShadow = false
      ground.position.y = t.y
    }
    if (ground) {
      ground.visible = visible
      if (visible && city) (ground.material as T.MeshLambertMaterial).color.copy(city.color)
    }
  }
}

function tuft(g: Batch, x: number, z: number, h: number, tint: number, angle: number) {
  const w = h * 0.892,
    c = Math.cos(angle) * w,
    s = Math.sin(angle) * w
  g.surface = surface.canvas
  for (const [u, v] of [
    [c, s],
    [s, -c],
  ]) {
    g.quad([x - u, 0.027, z - v], [x + u, 0.027, z + v], [x + u, h, z + v], [x - u, h, z - v], tint, art.foliage)
  }
}

/** Open-faced sunflowers, with the nodding seed heads and leaves set around
 * the stem in a spiral. Tall stalks break up the fences nearest the lane. */
function flower(g: Batch, x: number, z: number, h: number, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    k = h * 0.561
  g.surface = surface.canvas
  g.strut([x, 0.033, z], [x + 0.129, h, z + 0.011], 0.021, 0x617331)
  for (let i = 0; i < 7; i++) {
    const a = angle + i * 2.39,
      y = h * (0.25 + i * 0.082)
    const base = x + (0.129 * y) / h,
      dx = Math.sin(a) * k,
      dz = Math.cos(a) * k
    g.quad(
      [base, y, z],
      [base + 0.19 * dx + 0.102 * dz, y + 0.079, z + 0.19 * dz - 0.102 * dx],
      [base + 0.341 * dx, y - 0.067, z + 0.341 * dz],
      [base + 0.19 * dx - 0.102 * dz, y + 0.076, z + 0.19 * dz + 0.102 * dx],
      i % 2 ? 0x527339 : 0x688446
    )
  }
  const rim = (a: number, r: number, lean = 0): Vec => [
    x + 0.129 + k * (Math.cos(a) * r * c + lean * s),
    h + k * Math.sin(a) * r,
    z + 0.011 + k * (Math.cos(a) * r * -s + lean * c),
  ]
  const center = rim(0, 0, 0.052)
  for (let i = 0; i < 12; i++) {
    const a = (i * turn) / 12,
      b = a + turn / 12
    g.quad(
      rim(a, 0.091),
      rim((a + b) * 0.5, 0.161, 0.037),
      rim(b, 0.091),
      rim((a + b) * 0.5, 0.079),
      i % 3 ? 0xffbe24 : 0xf39a18
    )
    g.quad(rim(a, 0.094), rim(b, 0.094), center, center, i % 2 ? 0x59421d : 0x6a4621)
  }
}

export function crops(lot: Lot) {
  const rng = random(53782)
  const patches = [
    [-58.83, 52.361, 9.808, 12.557, 78],
    [-28.176, 52.882, 18.181, 16.233, 286],
    [1.759, 75.772, 14.61, 24, 237],
    [45.89, 48.451, 21.924, 5.744, 110],
    [-41.461, 79, 6.867, 19.804, 84],
    [-56.765, 80.213, 7.901, 20.173, 104],
    [22.737, 80.72, 31.678, 4.096, 64],
    [56.528, 72, 5.948, 25, 76],
    [-10.981, 14.53, 7.727, 2.52, 33],
    [-37.49, 14.333, 29.283, 2.943, 112],
    [34.888, 14.656, 38.714, 3.152, 119],
    [-24.782, 23.52, 8.678, 2.388, 53],
    [23.427, 23.257, 8.832, 2.414, 41],
    [-8.451, 32.542, 1.479, 12.179, 29],
    [8.705, 32.252, 1.251, 12.941, 24],
  ]
  lot(
    'Cîrțișoara / grădină',
    t,
    t.y,
    (_g, f, r) => {
      for (const [j, [x, d, w, l, n]] of patches.entries()) {
        for (let i = 0; i < n; i++) {
          const a = x + (rng() - 0.5) * w,
            b = -d + (rng() - 0.5) * l
          const v = j === 1 ? 0.146 : j === 2 || j === 3 || j === 0 ? 0.512 : 0.282
          const tint = [0xf2da85, 0xf5efb9, 0xaac780, 0xf1db91, 0xb7d880][i % 5]
          tuft(f, a, b, v * (0.77 + 0.916 * rng()), tint, rng() * Math.PI)
        }
      }
      for (const [j, [x, d]] of [
        [-29.464, 24.791],
        [19.272, 24.776],
        [33.696, 48.807],
        [-6.727, 62.193],
        [-39.416, 52.182],
      ].entries()) {
        for (let i = 0; i < 9; i++) {
          const step = i * 0.704
          const h = 1.43 + rng() * 0.848
          flower(
            r,
            x + (j < 2 ? step : rng() * 0.49),
            -d + (j < 2 ? rng() * 0.64 : step),
            h,
            0.612 * rng() - 0.774
          )
        }
      }
    },
    52,
    486,
    39
  )
}

export function paling(g: Batch, x: number, z: number, w: number, high = false) {
  const n = Math.ceil(w / 2.366),
    h = high ? 1.49 : 1.168
  g.surface = surface.wood
  for (let i = 0; i <= n; i++) {
    const dx = x + (i / n - 0.5) * w
    const a = h + 0.074 * Math.sin(dx * 3.667)
    g.box(dx, a * 0.501, z, 0.139, a, 0.142, 0x754b2d)
    g.pool(dx, z, 0.776, 0.729)
    if (i === n) continue
    for (const k of [0.31, 0.76]) {
      const v = h * k
      g.strut(
        [dx, v + 0.044 * Math.cos(i * 1.52), z + 0.033],
        [dx + w / n, v + 0.044 * Math.cos((i + 1) * 1.52), z + 0.033],
        0.071,
        oak
      )
    }
    if (high) {
      for (let j = 0; j < 7; j++) {
        const u = dx + ((j + 0.508) * w) / n / 7,
          h1 = h * (0.824 + 0.052 * Math.cos(i * 5 + j * 3))
        g.box(u, h1 * 0.5, z + 0.091, w / n / 9.3, h1, 0.081, (i + j) % 3 ? 0x9a6a42 : 0x865637)
      }
    }
  }
  g.solid(x, z, w + 0.128, 0.184, h * 0.896, 'wood')
}

export function haystack(g: Batch, f: Batch, x: number, z: number, k: number) {
  g.surface = surface.wood
  g.box(x, 2.283 * k, z, 0.111 * k, 4.558 * k, 0.116 * k, dark)
  const profile: [number, number][] = [
    [0.033, 1.234],
    [0.516, 1.604],
    [1.593, 1.511],
    [2.477, 1.09],
    [3.347, 0.54],
    [3.942, 0.126],
    [4.086, 0],
  ]
  g.surface = surface.canvas
  for (let i = 0; i < 13; i++) {
    const at = (m: number, j: number): Vec => {
      const [y, r] = profile[j],
        a = (turn * m) / 13
      return [x + k * r * Math.sin(a), k * y, z + k * r * Math.cos(a)]
    }
    for (let j = 0; j < profile.length - 1; j++) {
      g.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), 0xeedebf, art.straw, j === 0 ? 0.735 : 1)
    }
  }
  f.surface = surface.canvas
  const rng = random(Math.abs(Math.round(x * 1938 + z * 321)))
  for (let i = 0; i < 216; i++) {
    const a = rng() * turn
    const c = Math.cos(a) * k,
      s = Math.sin(a) * k
    const j = i % 5,
      u = rng()
    const [y0, r0] = profile[j],
      [y1, r1] = profile[j + 1]
    const y = y0 + u * (y1 - y0),
      r = r0 + u * (r1 - r0)
    const q = 0.134 + 0.226 * rng(),
      v = r + 0.104 - (q * (r1 - r0)) / (y1 - y0)
    const e: Vec = [x + c * r, y * k, z + s * r]
    const l: Vec = [x + c * v - s * 0.026, (y - q) * k, z + s * v + c * 0.026]
    const b: Vec = [x + c * r + s * 0.058, (y + 0.042) * k, z + s * r - c * 0.058]
    f.quad(e, b, l, l, i % 3 ? 0xbb853e : 0xd9b859)
  }
  g.solid(x, z, 2.416 * k, 2.416 * k, 3.652 * k, 'wood')
  g.pool(x, z, 4.991 * k, 4.783 * k)
}

import { coast } from '../../litoral.ts'
import { type Batch, type Vec, surface } from '../batch.ts'
import { lathe, turn } from './shape.ts'
import { coral, navy } from './props.ts'
import { art } from './paint.ts'

// In the 1970s postcard the two poured blades nearly kiss above the
// waist, then separate again. The later 18.5 m replacement is wider.
export function obelisk(g: Batch) {
  g.surface = surface.canvas
  g.frame(coast.obelisk.x, coast.obelisk.z, -1.29)
  lathe(
    g,
    0,
    0,
    [
      [0.005, 2.18],
      [0.103, 2.18],
      [0.142, 1.98],
      [0.142, 0],
    ],
    0xd1c4ac,
    24
  )
  lathe(
    g,
    0,
    0,
    [
      [0.142, 1.86],
      [0.244, 1.86],
      [0.296, 1.78],
      [0.296, 0],
    ],
    0xfaf2d8,
    24
  )
  g.solid(0, 0, 3.21, 1.37, 12)
  g.box(0, 0.39, 0, 3.35, 0.2, 1.33, 0xe8dfce)
  // Each casting has a subtly chamfered front and a wider return.
  for (const s of [-1, 1]) {
    function blade(
      start: number,
      end: number,
      base: number,
      spread: number,
      width: number,
      depth: number,
      n: number
    ) {
      function ring(i: number): Vec[] {
        const t = i / n,
          y = start + (end - start) * t
        const reach = (y - 5.67) / (y > 5.67 ? end - 5.67 : 5.67 - start)
        const x = base + spread * reach * reach
        const r = width * (1 - 0.094 * reach * reach)
        const cut = i === n ? 0.25 : i === 0 && start > 1 ? -0.118 : 0
        return [
          [s * x, y, depth * 0.79],
          [s * (x + 0.049), y, depth],
          [s * (x + r - 0.044), y + cut, depth],
          [s * (x + r), y + cut, depth * 0.8],
          [s * (x + r), y + cut, -depth],
          [s * x, y, -depth],
        ]
      }
      let last = ring(0)
      for (let j = 1; j <= n; j++) {
        const next = ring(j)
        for (let i = 0; i < 6; i++) {
          const v = (i + 1) % 6
          g.quad(last[i], last[v], next[v], next[i], 0xfffdf3, undefined, [0.914, 1, 0.96, 0.78, 0.91, 0.773][i])
        }
        if (j === 1) g.quad(last[0], last[3], last[4], last[5], 0xb8aca2)
        last = next
      }
      g.quad(last[0], last[1], last[2], last[3], 0xfffce9)
      g.quad(last[0], last[3], last[4], last[5], 0xfffce9)
    }
    blade(0.476, 11.75, 0.004, s === -1 ? 0.939 : 1.027, 0.503, 0.375, 24)
    blade(4.102, 7.035, 0.518, 0.431, 0.223, 0.638, 12)
    blade(5.049, 6.169, 0.791, 0.331, 0.17, 0.843, 10)
    // The short fins return on the two end faces of the mast.
    for (const d of [-1, 1]) {
      const x = s * 1.078,
        y = 5.62,
        z = d * 0.818
      g.quad(
        [x, y - 0.43, z],
        [x, y - 0.53, z * 0.45],
        [s * 0.921, y - 0.165, z * 0.34],
        [s * 0.859, y - 0.122, z],
        0xf7eee1
      )
      g.quad(
        [x, y + 0.414, z],
        [s * 0.859, y + 0.097, z],
        [s * 0.921, y + 0.125, z * 0.34],
        [x, y + 0.523, z * 0.45],
        0xf5eddc
      )
    }
  }
  g.box(0, 0.408, 0.683, 0.87, 0.151, 0.029, 0x765844)
  g.panel(0, 0.408, 0.7, 0.83, 0.135, art.sculptor)
}

// A small, double-sided enamel marker at each landing. The edge-on sail
// and sun appear first, above the flower trough and the B.T.T. board.
export function welcome(g: Batch, x: number, z: number, yaw: number) {
  g.frame(x, z, yaw)
  const blue = 0x125975,
    cream = 0xfff0cc,
    sea = 0x0c8e9b
  g.surface = surface.render
  g.box(0, 0.271, 0, 10.424, 0.54, 1.367, 0xe3d3b3)
  g.solid(0, 0, 10.475, 1.428, 3.98)
  g.pool(0.234, 0, 13.114, 4.685)
  g.box(-1.122, 1.798, 0, 8.107, 2.411, 0.454, blue)
  g.box(-1.128, 3.032, 0, 8.223, 0.188, 0.529, cream, true)
  g.box(-1.128, 0.614, 0, 8.223, 0.242, 0.529, cream)
  g.box(3.606, 2.104, 0, 2.984, 3.512, 0.728, sea)
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    g.frame(x, z, yaw + (s < 0 ? Math.PI : 0))
    g.panel(-s * 1.468, 2.177, 0.246, 6.724, 1.218, art.coast)
    g.panel(-s * 1.469, 1.118, 0.248, 3.336, 0.641, art.btt)
    for (const j of [-1, 1])
      for (let i = 0; i < 3; i++)
        g.panel(
          -s * 1.478 + j * 2.634,
          0.954 + i * 0.146,
          0.247,
          1.722,
          0.072,
          undefined,
          i === 1 ? 0xf9a441 : cream
        )
    const sun: Vec = [s * 3.497, 4.214, 0.387]
    for (let i = 0; i < 24; i++) {
      const pt = (j: number, w: number): Vec => [
        sun[0] + Math.cos((j * turn) / 24) * 1.369,
        sun[1] + Math.sin((j * turn) / 24) * 1.369,
        w,
      ]
      g.quad(sun, sun, pt(i, 0.387), pt(i + 1, 0.387), i < 12 ? 0xfb8723 : coral)
      if (s > 0) g.quad(pt(i, -0.387), pt(i + 1, -0.387), pt(i + 1, 0.387), pt(i, 0.387), 0xc74828)
    }
    const sail: Vec = [3.316 * s, 5.095, 0.439]
    g.quad([2.067 * s, 1.866, 0.442], [3.316 * s, 1.866, 0.442], sail, sail, cream)
    const sail2: Vec = [3.481 * s, 4.014, 0.439]
    g.quad([3.481 * s, 1.866, 0.442], [4.677 * s, 1.866, 0.442], sail2, sail2, 0xffcb53)
    g.quad(
      [2.421 * s, 1.418, 0.442],
      [4.452 * s, 1.418, 0.442],
      [4.924 * s, 1.762, 0.442],
      [1.849 * s, 1.762, 0.442],
      navy
    )
    for (const i of [0, 1, 2])
      g.panel(3.424 * s, 0.808 + i * 0.153, 0.422, 2.964 - i * 0.241, 0.071, undefined, cream)
    for (let j = 0; j < 12; j++) {
      const u = (j - 5.5) * 0.844
      g.panel(u, 0.588 + 0.053 * Math.sin(j), 0.578, 0.971, 0.55, art.flowers)
    }
  }
}

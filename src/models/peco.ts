import { Forms, type P } from './forms.ts'

const navy = 0x1b355e,
  ink = 0x132740,
  brass = 0xbb8443,
  red = 0xb8281a,
  ivory = 0xf5ebca
const gold = 0xffc333

/** Peaked service cap, with a round enamel fuel-drop badge and six seams
 * running into the button on the crown. Coordinates follow the head. */
export function stationCap(f: Forms, cloth: number) {
  // Keep the ears clear of the salt-and-pepper hair under the visor.
  const hair = (j: number, t: number): P => {
    const f = j / 16,
      a = f * 2.29
    const base = -0.003 + 0.026 * f * f + 0.037 * Math.exp(-Math.pow((Math.abs(f) - 0.68) / 0.17, 2))
    return [
      (0.076 + 0.006 * t) * Math.sin(a),
      base * (1 - t) + 0.086 * t,
      0.006 - (0.089 + 0.015 * t) * Math.cos(a),
    ]
  }
  for (let i = -16; i < 16; i++) {
    const c = i % 4 ? 0x46382f : 0x54473e
    f.panel(c, [hair(i, 0), hair(i, 1), hair(i + 1, 1), hair(i + 1, 0)], -3)
    if (i % 2 !== 0) f.rod(0x736054, hair(i, 0.06), hair(i + 0.1, 0.57), 0.0014, 5)
  }
  f.loft(
    ink,
    0,
    [
      [0.061, 0.096, 0.112],
      [0.073, 0.099, 0.117],
    ],
    24
  )
  f.loft(
    cloth,
    0,
    [
      [0.063, 0.098, 0.116, 0, 0.68],
      [0.07, 0.1, 0.118],
      [0.088, 0.103, 0.124, 0.001],
      [0.114, 0.099, 0.119, 0.001],
      [0.141, 0.088, 0.103],
      [0.158, 0.063, 0.071],
      [0.165, 0.03, 0.036],
      [0.166, 0.006, 0.007],
    ],
    24,
    0.94,
    -1
  )
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI) / 3
    const p = (y: number, x: number, z: number): P => [Math.sin(a) * x, y, Math.cos(a) * z]
    f.path(
      cloth,
      [
        p(0.074, 0.101, 0.121),
        p(0.088, 0.103, 0.124),
        p(0.114, 0.1, 0.119),
        p(0.141, 0.088, 0.104),
        p(0.158, 0.064, 0.071),
        [0, 0.167, 0],
      ],
      0.0016
    )
  }
  f.ball(cloth, 0, 0.168, 0, 0.011, 0.005, 0.012, 10)
  f.loft(
    navy,
    0,
    [
      [0.066, 0.099, 0.119],
      [0.075, 0.102, 0.121],
    ],
    24,
    0.94
  )
  for (const side of [-1, 1]) {
    f.rod(brass, [0.096 * side, 0.074, 0.029], [0.104 * side, 0.074, 0.03], 0.006, 9, 0.51)
    f.rod(ink, [0.094 * side, 0.107, -0.048], [0.096 * side, 0.107, -0.049], 0.004, 7)
  }
  f.rod(ink, [0, 0.111, 0.112], [0, 0.113, 0.126], 0.026, 20)
  f.rod(ivory, [0, 0.113, 0.126], [0, 0.1133, 0.128], 0.0228, 20)
  f.panel(red, [
    [0, 0.133, 0.125],
    [-0.012, 0.11, 0.13],
    [0.012, 0.11, 0.13],
  ])
  f.rod(red, [0, 0.108, 0.125], [0, 0.109, 0.131], 0.012, 13)
  f.rod(gold, [-0.006, 0.104, 0.131], [-0.001, 0.102, 0.132], 0.0026, 7)
}

// Individual enamel tiles echo the red italic lettering on the forecourt.
function tiles(f: Forms) {
  const marks = [
    [
      [0, 0],
      [0, 1],
      [0.64, 1],
      [0.87, 0.77],
      [0.76, 0.49],
      [0, 0.47],
    ],
    [
      [0.86, 1],
      [0, 1],
      [0, 0],
      [0.86, 0],
    ],
    [
      [0.86, 0.846],
      [0.703, 1],
      [0.196, 1],
      [0, 0.796],
      [0, 0.197],
      [0.192, 0],
      [0.651, 0],
      [0.878, 0.161],
    ],
    [
      [0.237, 1],
      [0, 0.759],
      [0, 0.222],
      [0.253, 0],
      [0.607, 0],
      [0.868, 0.219],
      [0.868, 0.783],
      [0.636, 1],
      [0.237, 1],
    ],
  ]
  const at = (x: number, y: number, d = 0): P => [x, y, 0.186 - 1.42 * x * x - 0.088 * (y - 0.114) + d]
  marks.forEach((g, i) => {
    const x = (i - 1.5) * 0.034
    function tile(width: number, height: number, z: number) {
      return [
        at(x - width, 0.114 - height, z),
        at(x + width, 0.114 - height, z),
        at(x + width, 0.114 + height, z),
        at(x - width, 0.114 + height, z),
      ]
    }
    const back = tile(0.017, 0.024, -0.011),
      front = tile(0.017, 0.024, 0)
    f.panel(ink, front)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      f.panel(ink, [back[i], back[j], front[j], front[i]])
    }
    f.panel(ivory, tile(0.016, 0.019, 0.001))
    const p = (u: number, v: number) => at(x - 0.0104 + 0.019 * u + 0.0045 * v, 0.101 + 0.026 * v, 0.0025)
    f.path(
      red,
      g.map(([u, v]) => p(u, v)),
      0.00225
    )
    if (i === 1) f.rod(red, p(0, 0.52), p(0.75, 0.52), 0.00218, 6)
  })
}

/** Use the worker's own bib and braces. Add a folded cotton collar above
 * the straps, a pen, and two ration slips in the front ticket pocket. */
export function stationUniform(f: Forms, shirt: number) {
  f.loft(
    gold,
    0,
    [
      [0.272, 0.104, 0.104, -0.004, 0.79],
      [0.3, 0.101, 0.091, 0.001, 0.89],
      [0.325, 0.087, 0.085, 0.001],
      [0.341, 0.08, 0.08, 0.003],
      [0.344, 0.079, 0.077, 0.003, 0.91],
    ],
    24,
    0.96
  )
  for (const s of [-1, 1]) {
    const collar: P[] = [
      [s * 0.004, 0.275, 0.13],
      [s * 0.022, 0.316, 0.122],
      [s * 0.067, 0.342, 0.092],
      [s * 0.105, 0.305, 0.106],
      [s * 0.073, 0.238, 0.16],
      [s * 0.027, 0.254, 0.146],
    ]
    f.panel(
      0x94642a,
      collar.map(([x, y, z]) => [x, y - 0.005, z - 0.005])
    )
    f.panel(shirt, collar, 0, [0.84, 1, 1.06, 1.16, 1.06, 0.96])
    f.path(0xffdf7c, collar.slice(2), 0.0027)
  }
  const placket = [
    [0.184, 0.168],
    [0.213, 0.154],
    [0.244, 0.137],
    [0.278, 0.129],
  ]
  for (let i = 1; i < placket.length; i++) {
    const point = (j: number, x: number): P => [x, placket[j][0], placket[j][1]]
    f.panel(gold, [point(i - 1, -0.013), point(i, -0.013), point(i, 0.013), point(i - 1, 0.013)])
    f.rod(0xb4852c, point(i - 1, 0.013), point(i, 0.013), 0.0016, 5)
  }
  for (const [y, z] of placket.slice(1, 3)) f.ball(ivory, 0, y, z + 0.003, 0.0056, 0.0056, 0.003, 8, 0.27)
  tiles(f)
  for (const side of [-1, 1]) {
    f.ball(brass, side * 0.098, 0.162, 0.169, 0.006, 0.006, 0.004, 9, 0.45)
    const rim: P[] = [
      [0, 0.06, 0.195],
      [side * 0.081, 0.059, 0.183],
      [side * 0.078, -0.011, 0.195],
      [0, -0.038, 0.207],
    ]
    f.panel(0x233d59, rim, -0.93)
    f.path(0xad9969, rim, 0.0014)
    for (let i = 1; i < rim.length; i++) {
      const tuck = ([x, y, z]: P): P => [x, y, z - 0.014]
      f.panel(ink, [rim[i - 1], rim[i], tuck(rim[i]), tuck(rim[i - 1])])
    }
  }
  f.box(0xdac99b, 0.019, 0.071, 0.184, 0.076, 0.022, 0.003)
  f.box(0xece0b7, 0.013, 0.0665, 0.187, 0.078, 0.021, 0.003)
  f.box(red, 0.026, 0.067, 0.189, 0.028, 0.005, 0.0015)
  f.box(navy, -0.009, 0.067, 0.189, 0.027, 0.002, 0.0015)
  f.rod(ink, [-0.054, 0.05, 0.184], [-0.049, 0.085, 0.183], 0.0048, 8, 0.17)
  f.rod(brass, [-0.054, 0.056, 0.191], [-0.049, 0.084, 0.189], 0.0024, 7, 0.54)
}

import { doors, heightAt, house, type Flame, type RoomId } from '../../../legends/dracula/plan.ts'
import { oathSpot, table } from '../../../legends/dracula/memory.ts'
import { grainAt, type Mason, type V } from './mason.ts'

const { PI, sin, cos } = Math
/** The iron crown over the table, wherever the electrician has been since. */
export const crown = { x: 9.2, y: 6.02, z: 1.2 } as const
const posts = [-8.7, -4.2, 2.2, 7.2, 12.5]
const shafts = [-5.65, 1.35, 8.35]

type Light = Flame & { size: number }
const light = (x: number, y: number, z: number, size: number, power: number, kind: Flame['kind']): Light => ({
  room: 'hall',
  x,
  y,
  z,
  power,
  reach: 7,
  kind,
  size,
})
const torchAt: V[] = [...posts.map((z): V => [3.62, 2.72, z]), ...shafts.map((z): V => [15.36, 2.92, z])]
/** What lit the hall in 1462. Twenty candles in the crown share one lamp. */
export const torches: readonly Light[] = [
  ...torchAt.map(([x, y, z]) => light(x, y + 0.2, z, 0.44, 2, 'fire')),
  { ...light(crown.x, crown.y + 0.1, crown.z, 0.001, 9, 'candle'), reach: 15 },
  ...[
    [1.15, 0.1, 12],
    [0.72, 0.62, 8],
  ].flatMap(([r, y, n]) =>
    Array.from({ length: n }, (_, i) => {
      const a = (PI * 2 * i) / n
      return light(crown.x + cos(a) * r, crown.y + y + 0.21, crown.z + sin(a) * r, 0.3, 0, 'candle')
    })
  ),
]
/** Banners of the Order: hung from here, `yaw` 0 facing south. */
export const banners: readonly { x: number; y: number; z: number; yaw: number; w: number; h: number }[] = [
  ...[-6.45, 4.7, 9.85].map((z) => ({ x: 3.2, y: 5.16, z, yaw: PI / 2, w: 1.35, h: 2.1 })),
  { x: 9.2, y: 8.9, z: -12.9, yaw: 0, w: 2.6, h: 3.7 },
  { x: 5.4, y: 5.1, z: 12.9, yaw: PI, w: 1.7, h: 2.7 },
  { x: 12.4, y: 5.1, z: 12.9, yaw: PI, w: 1.7, h: 2.7 },
]

const wine: V = [0.5, 0.05, 0.05],
  linen: V = [1.2, 1.12, 0.94]

/** A pine torch in an iron basket, on an arm out of the stone. */
function basket(m: Mason, [x, y, z]: V) {
  const out = x > 8 ? 1 : -1
  m.beam('iron', [x + out * 0.4, y - 0.42, z], [x, y - 0.16, z], 0.035)
  m.beam('stick', [x + out * 0.06, y - 0.5, z], [x, y + 0.1, z], 0.05)
  for (let i = 0; i < 6; i++) {
    const a = (PI * 2 * i) / 6
    m.beam(
      'iron',
      [x + cos(a) * 0.05, y - 0.17, z + sin(a) * 0.05],
      [x + cos(a) * 0.12, y + 0.1, z + sin(a) * 0.12],
      0.014
    )
  }
  m.turn(
    'iron',
    x,
    y + 0.08,
    z,
    [
      [0.12, 0],
      [0.13, 0.015],
      [0.12, 0.03],
    ],
    10
  )
}
/** Heater shield, two colours to the pale, hung on its strap. */
function shield(m: Mason, seed: number) {
  const hues: V[] = [
    [0.62, 0.06, 0.05],
    [1.1, 0.78, 0.26],
    [0.1, 0.1, 0.12],
    [1.15, 1.1, 0.98],
    [0.1, 0.2, 0.34],
  ]
  const own = [hues[seed % 5], hues[(seed * 3 + 1) % 5]]
  const n = 8
  const edge = (t: number) => (t < 0.45 ? 0.27 : 0.27 * Math.sqrt(1 - ((t - 0.45) / 0.55) ** 2))
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n]
    const y = (t: number) => 0.3 - 0.68 * t
    for (const s of [-1, 1] as const)
      m.dyed(own[Number(s > 0)], () => {
        const quad: V[] = [
          [0, y(b), 0.09],
          [s * edge(b), y(b), 0.03],
          [s * edge(a), y(a), 0.03],
          [0, y(a), 0.09],
        ]
        m.face('enamel', s > 0 ? quad : quad.reverse())
      })
  }
  m.turnFace('brass', 0, 0.02, 0.085, 0.06, 0.05, false, 10)
}
function throne(m: Mason) {
  m.box('wood', 0, 0, 0, 0.86, 0.14, 0.8, 0.02)
  for (const s of [-1, 1]) {
    m.box('wood', s * 0.36, 0.14, -0.28, 0.09, 1.78, 0.09, 0.015)
    m.box('wood', s * 0.36, 0.14, 0.28, 0.09, 0.62, 0.09, 0.015)
    m.box('wood', s * 0.36, 0.72, 0.02, 0.11, 0.06, 0.7, 0.02)
    m.turn(
      'gilt',
      s * 0.36,
      1.92,
      -0.28,
      [
        [0.03, 0],
        [0.065, 0.05],
        [0.05, 0.11],
        [0.005, 0.16],
      ],
      8,
      true
    )
  }
  m.box('wood', 0, 0.42, 0, 0.66, 0.07, 0.62, 0.015)
  m.dyed(wine, () => {
    m.box('cloth', 0, 0.49, 0.02, 0.62, 0.09, 0.56, 0.035)
    m.box('cloth', 0, 0.72, -0.25, 0.6, 0.98, 0.05, 0.02)
  })
  m.box('wood', 0, 0.62, -0.3, 0.7, 1.2, 0.04, 0.01)
  m.cone(0, 1.82, -0.28, 0.4, 0.24, 4, 0.03, 'wood')
}
function board(m: Mason) {
  const { x, z, w, d } = table
  m.at(x, 0, z, 0, () => {
    m.box('planks', 0, 0.72, 0, w, 0.08, d, 0.015)
    for (const s of [-1, 1])
      for (const e of [-1, 0, 1]) {
        m.beam('planks', [s * 0.5, 0, e * 2.1 - 0.12], [s * 0.36, 0.74, e * 2.1], 0.09, 0.09, 0.01)
        m.beam('planks', [s * 0.5, 0, e * 2.1 + 0.12], [s * 0.36, 0.74, e * 2.1], 0.09, 0.09, 0.01)
      }
    // Linen down the middle, over both ends.
    m.dyed(linen, () => {
      m.box('cloth', 0, 0.8, 0, 0.74, 0.008, d + 0.01, 0.002)
      for (const e of [-1, 1]) m.box('cloth', 0, 0.5, e * (d / 2 + 0.006), 0.74, 0.3, 0.008, 0.002)
    })
    m.dyed(wine, () => {
      for (const s of [-1, 1]) m.box('cloth', s * 0.33, 0.806, 0, 0.04, 0.005, d, 0.001)
    })
    // Pewter in front of everybody, bread, apples and two jugs of Cotnari.
    for (const e of [-1.6, 0.2, 2])
      for (const s of [-1, 1])
        m.dyed([0.5, 0.52, 0.56], () =>
          m.turn(
            'enamel',
            s * 0.54,
            0.8,
            e,
            [
              [0.08, 0],
              [0.13, 0.024],
              [0.152, 0.028],
              [0.15, 0.02],
              [0.1, 0.01],
              [0.004, 0.009],
            ],
            16
          )
        )
    for (const [bx, bz, r] of [
      [0.1, -0.35, 0.13],
      [-0.14, 1.75, 0.15],
      [0.56, 1.1, 0.11],
      [-0.52, -0.6, 0.1],
    ])
      m.dyed([1.15, 0.78, 0.42], () =>
        m.turn(
          'clay',
          bx,
          0.805,
          bz,
          [
            [r * 0.8, 0],
            [r, 0.035],
            [r * 0.82, 0.085],
            [r * 0.35, 0.115],
            [0.004, 0.12],
          ],
          12,
          true
        )
      )
    for (const [jx, jz] of [
      [-0.2, -0.1],
      [0.22, 2.25],
    ]) {
      m.turn(
        'clay',
        jx,
        0.805,
        jz,
        [
          [0.055, 0],
          [0.1, 0.07],
          [0.095, 0.16],
          [0.045, 0.24],
          [0.055, 0.29],
          [0.045, 0.29],
        ],
        12,
        false
      )
      m.beam('clay', [jx + 0.09, 0.93, jz], [jx + 0.13, 1.02, jz], 0.018)
      m.beam('clay', [jx + 0.13, 1.02, jz], [jx + 0.05, 1.08, jz], 0.018)
    }
    m.turn(
      'gilt',
      0.05,
      0.805,
      0.95,
      [
        [0.06, 0],
        [0.02, 0.03],
        [0.02, 0.07],
        [0.19, 0.12],
        [0.2, 0.13],
        [0.02, 0.09],
      ],
      16,
      true
    )
    for (let i = 0; i < 9; i++)
      m.dyed(i % 3 ? [1.2, 0.22, 0.12] : [0.95, 0.95, 0.2], () =>
        m.turn(
          'polish',
          0.05 + 0.1 * sin(i * 2.4) * (i ? 1 : 0),
          0.91 + (i > 5 ? 0.05 : 0),
          0.95 + 0.1 * cos(i * 2.4) * (i ? 1 : 0),
          [
            [0.012, 0],
            [0.036, 0.03],
            [0.02, 0.062],
            [0.002, 0.056],
          ],
          7,
          true
        )
      )
  })
}
/** Iron-bound leaves in every doorway the hotel would later knock through. */
function shut(m: Mason, hall: ReadonlySet<RoomId>) {
  for (const d of doors) {
    if (hall.has(d.a) === hall.has(d.b)) continue
    const y = heightAt(house(hall.has(d.a) ? d.a : d.b), d.x, d.z)
    m.at(d.x, y, d.z, d.along === 'x' ? PI / 2 : 0, () => {
      const n = 6,
        w = d.w / n
      for (let i = 0; i < n; i++) {
        const k = 0.6 + 0.3 * grainAt(i * 1.3, d.x, d.z)
        m.dyed([k, k * 0.88, k * 0.74], () =>
          m.box('planks', -d.w / 2 + w * (i + 0.5), 0, 0, w - 0.008, d.h, 0.07, 0.006)
        )
      }
      for (const h of [0.24, 0.78]) m.box('iron', 0, d.h * h, 0, d.w, 0.07, 0.1, 0.01)
    })
  }
}
/** Everything the great hall had before it was a hotel. */
export function dressCourt(m: Mason, hall: ReadonlySet<RoomId>) {
  board(m)
  m.at(oathSpot.x, 0, oathSpot.z - 1, 0, () => throne(m))
  for (const x of [6.72, 11.68]) {
    m.box('planks', x, 0.4, 1.4, 0.34, 0.06, 4.8, 0.012)
    for (const z of [-0.6, 1.4, 3.4]) m.box('planks', x, 0, z, 0.28, 0.4, 0.07, 0.01)
  }
  torchAt.forEach((t) => basket(m, t))
  // Arms along the front of the gallery, and over the way in.
  let i = 0
  for (let z = -8.2; z < 12.6; z += 1.45) {
    if (banners.some((b) => b.x < 4 && Math.abs(b.z - z) < 0.98)) continue
    m.at(3.1, 5.0, z, PI / 2, () => shield(m, i++))
  }
  for (const z of [-5.6, 8.4])
    m.at(0.06, 2.5, z, PI / 2, () => {
      for (const s of [-1, 1]) {
        m.beam('stick', [s * -0.9, -1.1, 0.05], [s * 0.72, 0.9, 0.05 + s * 0.02], 0.035)
        m.beam('steel', [s * 0.72, 0.9, 0.05], [s * 0.86, 1.08, 0.05], 0.05, 0.02)
      }
      m.at(0, 0, 0.07, 0, () => shield(m, i++))
    })
  // Rushes on the flags, thicker where people sit.
  for (let k = 0; k < 420; k++) {
    const a = grainAt(k, 1.7, 3) * PI * 3,
      l = 0.12 + 0.2 * grainAt(k, 9, 2)
    const x = 4 + 11 * ((k * 0.754877) % 1),
      z = -8.6 + 20.6 * ((k * 0.56984) % 1)
    const dx = cos(a) * l,
      dz = sin(a) * l,
      y = 0.008 + 0.01 * (k % 3),
      w = 0.007
    m.dyed(k % 4 ? [1.25, 1.02, 0.56] : [0.85, 0.72, 0.4], () =>
      m.face('rope', [
        [x - dx - dz * (w / l), y, z - dz + dx * (w / l)],
        [x + dx - dz * (w / l), y, z + dz + dx * (w / l)],
        [x + dx + dz * (w / l), y, z + dz - dx * (w / l)],
        [x - dx + dz * (w / l), y, z - dz - dx * (w / l)],
      ])
    )
  }
  shut(m, hall)
}

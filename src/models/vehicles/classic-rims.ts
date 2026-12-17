import { black, chrome, iron, tau, trim, type Coach } from './fabrication.ts'

export const classicRims = ['1100', 'estafette', '10.4', '126p', '353', '412', '120L', '1310', 'acr'] as const
export type ClassicRim = (typeof classicRims)[number]
const stamp = {
  '1100': { vents: 8, centre: 0.122, slots: 0.124, enamel: 0xa39e91, cap: 0xcac5b9, bolts: 0 },
  estafette: { vents: 3, centre: 0.079, slots: 0.393, enamel: 0xd7cfad, cap: iron, bolts: 3 },
  '10.4': { vents: 5, centre: 0.046, slots: 0.291, enamel: 0x7d8174, cap: black, bolts: 5 },
  '126p': { vents: 4, centre: 0.091, slots: 0.274, enamel: 0xbeb9b1, cap: chrome, bolts: 4 },
  '353': { vents: 8, centre: 0.065, slots: 0.184, enamel: 0x999e97, cap: iron, bolts: 4 },
  '412': { vents: 10, centre: 0.139, slots: 0.151, enamel: 0xdfd5bd, cap: chrome, bolts: 0 },
  '120L': { vents: 12, centre: 0.051, slots: 0.12, enamel: 0xaca694, cap: 0x444442, bolts: 4 },
  '1310': { vents: 3, centre: 0.043, slots: 0.178, enamel: 0xc6c8c0, cap: 0x212529, bolts: 3 },
  acr: { vents: 9, centre: 0.032, slots: 0.147, enamel: 0xefebd5, cap: 0x24262a, bolts: 3 },
}

/** Pressed steel with an independent number of punched slots and wheel
 * studs. All ambient metal uses the same rotating axle as the tyre. */
export function classicHub(
  f: Coach,
  rim: ClassicRim,
  s: number,
  offset: number,
  y: number,
  z: number,
  size: number,
  detail: boolean,
  motorized: boolean,
  lathe: (tint: number, profile: number[][], finish?: number) => void
) {
  const { vents, centre, slots, enamel, cap, bolts } = stamp[rim]
  lathe(
    enamel,
    [
      [0.089, 0.198],
      [0.103, 0.192],
      [0.101, 0.181],
      [0.079, 0.166],
      [0.082, 0.132],
      [0.098, 0.095],
      [0.093, 0],
    ],
    0.36
  )
  const hole = rim === '412' ? 0.159 : 0.146
  const depth = rim === '10.4' ? 0.027 : rim === 'estafette' ? 0.021 : rim === '412' ? 0.009 : 0.015
  for (let n = 0; n < vents; n++) {
    const a = (tau * (n + 0.5)) / vents
    // The triangular 1310 pressing has a deep radial opening between
    // studs, with a second short slit at the foot of each boss.
    if (rim === '1310') {
      for (const outer of [true, false]) {
        f.grid(
          0x171a1c,
          3,
          5,
          (u, v) => {
            const r = outer ? 0.143 + 0.02 * v : 0.069 + 0.086 * v
            const t = outer ? a + Math.PI / 3 + (u - 0.5) * 0.439 : a + slots * (u * 2 - 1)
            const x = outer ? 0.088 : 0.102 - 0.017 * Math.max(0, (v - 0.35) / 0.65)
            return [s * (offset + x * size), y + size * r * Math.sin(t), z + size * r * Math.cos(t)]
          },
          motorized ? -2 : 0.039
        )
      }
      continue
    }
    f.grid(
      0x171a1a,
      detail ? 14 : 6,
      1,
      (u, v) => {
        const r = hole + v * depth * Math.cos(u * tau),
          t = a + v * slots * Math.sin(u * tau)
        return [s * (offset + 0.089 * size), y + size * r * Math.sin(t), z + size * r * Math.cos(t)]
      },
      motorized ? -2 : 0.02
    )
  }
  lathe(
    iron,
    [
      [0.095, centre + 0.013],
      [0.106, centre + 0.004],
      [0.101, 0],
    ],
    0.152
  )
  lathe(
    cap,
    [
      [0.103, centre + 0.004],
      [0.117, centre],
      [0.131, centre * 0.68],
      [0.134, 0],
    ],
    bolts === 0 || rim === '126p' ? trim : 0.239
  )
  if (!detail) return
  lathe(
    chrome,
    [
      [0.101, 0.191],
      [0.106, 0.186],
      [0.105, 0.183],
    ],
    trim
  )
  lathe(
    rim === '412' ? steelTone : iron,
    [
      [0.132, centre * 0.673],
      [0.136, centre * 0.618],
      [0.134, centre * 0.593],
    ],
    0.46
  )
  if (rim === '10.4') {
    lathe(
      black,
      [
        [0.127, 0.043],
        [0.153, 0.038],
        [0.155, 0],
      ],
      0.131
    )
    lathe(
      0xac6537,
      [
        [0.155, 0.024],
        [0.158, 0.021],
        [0.158, 0],
      ],
      0.245
    )
  }
  for (let n = 0; n < bolts; n++) {
    const a = (tau * n) / bolts,
      r = Math.max(0.078, centre + 0.016)
    const b = r * Math.sin(a),
      c = r * Math.cos(a)
    f.rod(black, [s * 0.092, b, c], [s * 0.103, b, c], 0.014, 8, 0.061)
    f.rod(steelTone, [s * 0.1, b, c], [s * 0.112, b, c], 0.0105, 6, 0.384)
  }
}
const steelTone = 0x787c77

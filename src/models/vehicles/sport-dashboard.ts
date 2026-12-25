import type { P } from '../forms.ts'
import { Coach, black, chrome, iron, mix, tau, tube } from './fabrication.ts'
import type { instruments } from './instruments.ts'
import { M3, R5, Sport, Turbo, Vfts, W124 } from './profiles.ts'

const cloth = 0x222328,
  leather = 0x393736,
  red = 0xbb2c24,
  brass = 0xd7ad53,
  linen = 0xe7dcb6
const flashes = [0x2d98c5, 0x283e8d, red]

/** Hands follow the same 326 mm rim and column across the fleet. Only the
 * metal spokes, thumb pads, horn push and wheel stitching are changed. */
/** `crest`: the Dacia shield on the horn, which a borrowed cabin leaves blank. */
export function sportsWheel(f: Coach, style: number, crest = true) {
  const rally = style <= R5,
    saloon = style === W124,
    flat = style === Turbo
  const rim = (a: number, r: number, d: number): P => [r * Math.cos(a), r * Math.sin(a), d]
  const hub = (c: number, r: number, d: number) => f.rod(c, [0, 0, d - 0.006], [0, 0, d], r, 28, 0.143)
  const marker = style === R5 ? red : style === Sport ? linen : brass
  if (!saloon) {
    for (const [i, c] of (style === M3 ? flashes : [marker]).entries()) {
      f.grid(
        c,
        5,
        9,
        (u, v) => {
          const a = style === M3 ? Math.PI / 2 + (u + i - 1.5) * 0.064 : Math.PI / 2 + (u - 0.5) * 0.127
          return rim(a, 0.163 + 0.0186 * Math.cos(v * tau), 0.0186 * Math.sin(v * tau))
        },
        0.094
      )
    }
  }
  const arms = saloon ? [0.087, Math.PI - 0.087, -0.989, Math.PI + 0.989] : [0.058, Math.PI - 0.058, -Math.PI / 2]
  for (const a of arms) {
    const color = saloon ? leather : style === Sport ? 0x6a6862 : style === R5 ? 0x842820 : cloth
    const width = saloon ? 0.043 : rally ? 0.019 : 0.034
    f.grid(
      color,
      8,
      7,
      (u, v) => {
        const r = mix(0.022, 0.161, u),
          y = Math.cos(v * tau) * width * (1.12 - 0.39 * u + 0.299 * u ** 5)
        const depth = 0.012 * Math.sin(v * tau) - u * 0.003
        return [r * Math.cos(a) - y * Math.sin(a), r * Math.sin(a) + y * Math.cos(a), depth]
      },
      rally ? 0.253 : 0.072
    )
    if (rally && style !== R5)
      for (let j = 0; j < 3; j++) {
        const radius = 0.0083 - j * 0.0014,
          r = 0.066 + j * 0.026
        f.rod(black, rim(a, r, 0.01), rim(a, r, 0.013), radius, 10, 0.027)
      }
  }
  f.rod(black, [0, 0, -0.053], [0, 0, 0.003], 0.046, 20, 0.054)
  if (saloon || flat) {
    const w = flat ? 0.224 : 0.195,
      h = flat ? 0.082 : 0.117
    f.bezel(black, 0, -0.012, -0.011, w, h, 0.031, 0.019, 0.041)
    f.bezel(saloon ? leather : cloth, 0, -0.01, 0.018, w - 0.006, h - 0.008, 0.018, 0.014, 0.078)
    if (saloon) {
      const outline = Array.from({ length: 29 }, (_, i) => rim((tau * i) / 28, 0.021, 0.038))
      tube(f, chrome, outline, 0.0015, 0.437, 5)
      for (let j = 0; j < 3; j++)
        f.rod(chrome, [0, 0, 0.039], rim(Math.PI / 2 + (j * tau) / 3, 0.021, 0.039), 0.0019, 6, 0.469, 0.001)
      for (const s of [-1, 1]) f.bezel(0x252326, s * 0.075, 0.003, 0.036, 0.028, 0.042, 0.004, 0.006, 0.061)
    } else {
      const shield: P[] = [
        [-0.017, 0.013, 0.038],
        [0.017, 0.013, 0.038],
        [0.012, -0.012, 0.038],
        [0, -0.021, 0.038],
        [-0.012, -0.012, 0.038],
      ]
      f.panel(brass, shield, 0.405)
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++) f.box(red, s * 0.009, 0.008 - j * 0.006, 0.039, 0.009, 0.003, 0.001, 0.162)
    }
    return
  }
  const inner = style === M3 ? 0.036 : 0.027
  hub(iron, 0.051, 0.016)
  hub(black, 0.047, 0.02)
  hub(style === M3 ? chrome : marker, inner, 0.022)
  hub(style === Sport && crest ? 0x192f75 : cloth, inner - 0.003, 0.024)
  if (style === M3) {
    for (let i = 0; i < 4; i++)
      f.grid(i % 2 ? 0x3371b2 : linen, 8, 1, (u, v) => rim(((i + u) * tau) / 4, 0.022 * v, 0.026), 0.241)
    for (const [i, c] of flashes.entries()) f.box(c, (i - 1) * 0.009, -0.111, 0.013, 0.008, 0.016, 0.003, 0.164)
  } else if (style === R5) {
    const points: P[] = [
      [0, 0.019, 0.025],
      [0.012, 0, 0.025],
      [0, -0.019, 0.025],
      [-0.012, 0, 0.025],
      [0, 0.019, 0.025],
    ]
    tube(f, chrome, points, 0.0025, 0.434, 5)
  } else {
    for (let i = 0; i < 6; i++)
      f.rod(chrome, rim((i * tau) / 6, 0.039, 0.02), rim((i * tau) / 6, 0.039, 0.022), 0.0036, 6, 0.484)
    if (style === Sport && crest)
      f.panel(
        linen,
        [
          [-0.013, 0.011, 0.025],
          [0.013, 0.011, 0.025],
          [0.009, -0.008, 0.025],
          [0, -0.015, 0.025],
          [-0.009, -0.008, 0.025],
        ],
        0.271
      )
    else if (style !== Sport) f.box(red, 0, 0, 0.026, 0.031, 0.018, 0.004, 0.174)
  }
}

export function sportsCluster(f: Coach, style: number, x: number, y: number, z: number) {
  const formal = style === W124,
    renault = style === R5,
    coupe = style === Turbo
  const cover = renault ? 0x802524 : formal ? leather : 0x303235
  const w = coupe ? 0.451 : formal ? 0.431 : 0.39
  f.bezel(cover, x, y - 0.011, z - 0.159, w + 0.023, 0.183, 0.155, formal ? 0.054 : 0.019, 0.046)
  f.bezel(black, x, y - 0.009, z - 0.004, w, 0.165, 0.006, formal ? 0.047 : 0.016, 0.023)
  f.grid(
    cover,
    22,
    4,
    (u, v) => [x + w * (u - 0.5), y + 0.061 + 0.035 * (1 - (u * 2 - 1) ** 6) + v * 0.004, z - 0.117 + 0.157 * v],
    0.071
  )
  if (style === Vfts || style === Sport || style === M3) {
    const colors = style === M3 ? flashes : [0x4c617a, 0xb79a4d, 0x823226]
    for (const [i, c] of colors.entries())
      f.box(c, x + (i - 1) * 0.026, y + 0.065, z + 0.005, 0.02, 0.006, 0.004, 0.096)
  }
  if (coupe) {
    for (const s of [-1, 1]) {
      const a = x + s * 0.185
      f.rod(iron, [a, y, z], [a, y, z + 0.015], 0.034, 22, 0.143)
      f.rod(black, [a, y, z + 0.015], [a, y, z + 0.017], 0.031, 22, 0.048)
      f.rod(red, [a, y, z + 0.019], [a + s * 0.018, y + 0.015, z + 0.019], 0.0016, 5, 0.083)
      for (let j = 0; j < 7; j++) {
        const theta = (Math.PI * j) / 6
        f.rod(
          linen,
          [a + 0.025 * Math.cos(theta), y + 0.025 * Math.sin(theta), z + 0.019],
          [a + 0.029 * Math.cos(theta), y + 0.029 * Math.sin(theta), z + 0.019],
          0.00087,
          4,
          0.064
        )
      }
    }
  }
}

export function sportsTrim(
  f: Coach,
  print: ReturnType<typeof instruments>,
  style: number,
  reach: number,
  shelf: number,
  z: number
) {
  const formal = style === W124
  const stain = formal
    ? 0x803e22
    : style === R5
      ? 0x83272a
      : style === M3
        ? 0x23252a
        : style === Turbo
          ? 0x7d492a
          : 0x474849
  const width = reach - 0.16
  f.grid(
    stain,
    27,
    6,
    (u, v) => [0.145 + u * width, shelf - 0.075 + v * 0.101, z + 0.022],
    formal ? 0.174 : 0.076,
    (u, v) =>
      formal ? 0.71 + 0.18 * Math.sin(v * 15 + u * 6) + 0.085 * Math.sin(33 * v + 22 * u) : 0.79 + 0.22 * v
  )
  for (const s of [-1, 1]) {
    const x = s * 0.061
    f.bezel(black, x, shelf + 0.006, z + 0.038, 0.108, 0.055, 0.012, 0.007, 0.026)
    for (let i = -2; i <= 2; i++)
      f.box(0x505054, x, shelf + 0.006 + i * 0.009, z + 0.052, 0.097, 0.003, 0.009, 0.082)
    f.box(iron, x - 0.016, shelf + 0.006, z + 0.059, 0.018, 0.006, 0.008, 0.115)
  }
  if (formal || style === Turbo) {
    f.box(chrome, 0.145 + 0.5 * width, shelf - 0.041, z + 0.024, width, 0.004, 0.006, 0.352)
  } else if (style === Sport || style === Vfts) {
    for (let i = 0; i < 5; i++) {
      const x = 0.39 + i * 0.038
      f.bezel(black, x, shelf - 0.027, z + 0.024, 0.028, 0.058, 0.015, 0.004, 0.058)
      f.rod(chrome, [x, shelf - 0.029, z + 0.04], [x, shelf - (i % 2 ? 0.018 : 0.041), z + 0.052], 0.0038, 6, 0.47)
      f.box(i === 2 ? red : linen, x, shelf - 0.01, z + 0.041, 0.014, 0.004, 0.002, 0.071)
    }
  } else if (style === M3) {
    for (const [i, c] of flashes.entries()) {
      f.panel(
        c,
        [
          [0.456 + i * 0.014, shelf - 0.051, z + 0.026],
          [0.468 + i * 0.014, shelf - 0.051, z + 0.026],
          [0.488 + i * 0.014, shelf - 0.006, z + 0.026],
          [0.476 + i * 0.014, shelf - 0.006, z + 0.026],
        ],
        0.13
      )
    }
  }
  // The competition book and ministry permits carry different punch lines.
  const x = formal ? 0.294 : 0.254
  const y = shelf - 0.01
  f.bezel(0x504630, x, y, z + 0.023, 0.196, 0.071, 0.012, 0.004, 0.049)
  print.decal('pass', x, y, z + 0.036, 0.187, 0.062)
  for (const s of [-1, 1]) f.box(0xa09778, x + s * 0.081, y + 0.029, z + 0.038, 0.017, 0.009, 0.002, 0.104)
}

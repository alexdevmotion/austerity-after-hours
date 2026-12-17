import { Batch, surface, type Vec } from '../batch.ts'
import { unireaFloor } from '../../outer-capital.ts'
import {
  type Architecture,
  site,
  face,
  ivory,
  bone,
  bronzeTrim,
  glass,
  red,
  gold,
  white,
  slate,
  plinth,
  lettering,
} from './masonry.ts'
import { detail, entrance, rose, ironwork, hotelGlass, linen, vintage } from './skin.ts'

const stone = 0xd6c6ab,
  teal = 0x456367,
  wood = 0x844934,
  aluminium = 0xaea395,
  mahogany = 0x702e26
const colors = [0xb17150, 0x283850, 0xe6d6ad, 0x67706a, 0x802137, 0x7f7880, 0x305865, 0x865130, 0x94856b]
const foyer = unireaFloor.entry

function logo(g: Batch, x: number, y: number, z: number, size: number) {
  g.surface = surface.canvas
  g.box(x, y, z, 5.46 * size, 5.46 * size, 0.38, copper, true)
  const p = (a: number, b: number, q = 0): Vec => [x + a * size, y + b * size, z + 0.41 + q]
  for (const s of [-1, 1]) {
    g.box(x + s * 1.53 * size, y + 0.61 * size, z + 0.34, 0.72 * size, 3.33 * size, 0.33, white, true)
    for (let i = 0; i < 5; i++) {
      const a = ((i / 5) * Math.PI) / 2,
        b = (((i + 1) / 5) * Math.PI) / 2
      const angle = (a: number, d: number) => p(Math.cos(a) * d * s, -0.93 - Math.sin(a) * d * 0.81, 0.11)
      g.quad(angle(a, 1.22), angle(a, 1.91), angle(b, 1.91), angle(b, 1.22), white)
    }
    for (let j = 0; j < 3; j++) {
      const h = -3.48 - j * 1.14
      g.quad(p(0, h), p(s * 1.82, h + 0.95), p(s * 1.82, h + 1.63), p(0, h + 0.66), copper)
    }
  }
}

const copper = 0x917156
function departmentFacade(g: Batch, w: number, z: number, h: number, n: number, near: boolean) {
  g.surface = surface.canvas
  const dx = w / n
  g.box(0, h - 1.6, z + 0.21, w, 3.21, 1.07, ivory, true)
  g.box(0, 5.61, z + 0.67, w, 0.67, 2.52, stone, true)
  g.box(0, 6.32, z + 0.33, w, 0.39, 1.71, bone, true)
  const top = h - 3.13
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) * 0.5) * dx
    g.panel(x, (top + 6.46) * 0.5, z + 0.091, dx - 0.21, top - 6.46, hotelGlass, 0xaec5c8)
    g.box(x - dx / 2, (top + 6.12) * 0.5, z + 0.39, 0.51, top - 5.98, 0.93, ivory)
    if (near) {
      g.box(x, (top + 6.21) * 0.5, z + 0.14, 0.12, top - 6.13, 0.37, aluminium)
      for (let j = 1; j < 5; j++)
        g.box(x, 6.49 + (j * (top - 6.49)) / 5, z + 0.26, dx - 0.23, 0.16, 0.28, bronzeTrim)
    }
  }
  g.box(w * 0.5, (top + 6.12) * 0.5, z + 0.39, 0.51, top - 5.98, 0.93, ivory)
}

// A recessed shopping floor sits inside the upper block. Three sets
// of openings are genuinely clear from the street into the centre aisle.
function hall(g: Batch, near: boolean) {
  face(g, foyer)
  g.surface = surface.canvas
  g.pool(0, -28, 173, 92)
  // Office and stockroom behind the counters.
  g.solid(0, -54.1, 130, 27.8, 31.9)
  g.box(0, 15.95, -54.1, 130, 31.9, 27.8, stone)
  g.box(0, 18.62, -19.09, 130, 26.61, 42.22, stone, true)
  g.overhang(0, 18.62, -19.09, 130, 26.61, 42.22)
  g.box(0, 31.94, -33, 131.6, 0.41, 71.8, white, true)
  g.box(0, 33.69, -31, 97, 3.27, 43, bronzeTrim)
  g.box(0, 35.35, -31, 98, 0.51, 44, bone, true)
  for (const u of [-48.44, 48.44]) {
    g.solid(u, -20.01, 33, 40.02, 5.54)
    g.box(u, 2.72, -20.01, 33, 5.43, 40.02, teal)
    for (let i = -3; i <= 3; i++) {
      const x = u + 4.32 * i
      g.panel(x, 2.73, 0.11, 4.11, 4.83, Math.abs(i) === 1 ? detail(31 + (Math.abs(i) % 5)) : hotelGlass)
      g.box(x + 2.06, 2.71, 0.19, 0.19, 5.39, 0.27, bronzeTrim)
    }
  }
  departmentFacade(g, 125.5, 2.02, 31.91, 28, near)
  for (const s of [-1, 1]) {
    const x = 61.66 * s
    g.box(x, 18.68, 2.38, 6.33, 26.23, 1.29, ivory)
    logo(g, x, 25.75, 3.15, 0.84)
    g.box(x, 2.63, 2.8, 1.15, 5.26, 1.15, bone)
    g.solid(x, 2.8, 1.15, 1.15, 5.31)
  }
  // Lit letters and their bronze rails sit on the shop canopy.
  for (let i = -5; i <= 5; i++) g.box(2.62 * i, 7.53, 4.36, 0.1, 3.2, 0.09, bronzeTrim)
  for (const y of [6.68, 8.63]) g.box(0, y, 4.39, 29, 0.11, 0.11, bronzeTrim)
  lettering(g, 'UNIREA', 0, 7.99, 4.61, 4.01, 0xffd57a, true)
  g.box(0, 5.47, 2.52, 126.8, 0.53, 5.64, ivory, true)
  for (const s of [-1, 1]) {
    const x = s * 19.98
    g.solid(x, 0, 24.01, 0.36, 5.37)
    g.box(x, 2.68, 0, 24.01, 5.34, 0.34, glass)
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 4.68
      g.panel(u, 2.43, 0.21, 4.61, 4.11, i % 2 ? hotelGlass : detail(31 + Math.abs(i)))
      g.panel(u, 2.43, -0.21, 4.61, 4.11, i % 2 ? hotelGlass : detail(31 + Math.abs(i)))
      g.box(u + 2.32, 2.61, 0, 0.19, 5.11, 0.48, aluminium)
    }
    for (const u of [3.62, 7.68]) {
      g.solid(s * u, 0, 0.33, 0.41, 5.3)
      g.box(s * u, 2.66, 0, 0.33, 5.31, 0.41, bronzeTrim)
    }
    // The glass door leaves are folded flat against the jambs.
    g.box(s * 7.61, 1.73, 0.89, 0.16, 3.43, 1.94, bronzeTrim)
    g.solid(s * 7.61, 0.89, 0.16, 1.94, 3.43)
    g.box(s * 7.46, 1.07, 1.53, 0.14, 0.53, 0.11, gold)
  }
  g.box(0, 4.37, 0, 16.12, 1.91, 0.54, teal, true)
  g.overhang(0, 4.37, 0, 16.12, 1.91, 0.54)
  lettering(g, 'INTRARE', 0, 4.38, 0.36, 0.78, 0xf6d8af, true)
  for (const s of [-1, 1]) {
    const q = site(2, 82.01 * s, 1096)
    face(g, q)
    plinth(g, 34.21, 34.72, 62, stone, near)
    for (const r of [0, s, 2]) {
      face(g, q, 0, 0, (r * Math.PI) / 2)
      const w = r === s ? 62 : 34.21,
        z = r === s ? 17.105 : 31
      departmentFacade(g, w - 0.64, z, 34.65, r === s ? 11 : 7, near)
      for (let j = 0; j < 7; j++)
        g.panel(((j - 3) * w) / 7, 2.71, z + 0.09, w / 7 - 0.32, 4.68, j % 2 ? hotelGlass : entrance)
    }
    face(g, q)
    g.box(0, 36.16, -5.51, 25.49, 3.43, 34.71, slate)
    g.box(0, 37.94, -5.52, 26.13, 0.49, 35.32, ivory, true)
    g.box(-s * 6, 39.12, 8.61, 8.17, 8.8, 7.14, bone)
    logo(g, -s * 6, 40.79, 12.41, 0.89)
    face(g, foyer, 0, -8.7, (s * Math.PI) / 2)
    departmentFacade(g, 20.32, 65, 31.93, 4, near)
    g.panel(0, 2.66, 65.11, 16.6, 4.78, hotelGlass)
    face(g, foyer, 0, -59.13, (s * Math.PI) / 2)
    departmentFacade(g, 17.92, 65, 31.93, 4, near)
  }
  face(g, foyer, 0, -68, Math.PI)
  departmentFacade(g, 129.91, 0, 31.92, 23, near)
  for (let i = -7; i <= 7; i++) g.panel(i * 8.01, 2.69, 0.13, 7.74, 4.98, ironwork)
}

function department(g: Batch, x: number, z: number, title: string, w: number, tint: number) {
  g.surface = surface.canvas
  for (const s of [-1, 1]) g.box(x + w * s * 0.4, 4.46, z, 0.06, 1.76, 0.065, bronzeTrim)
  g.box(x, 3.56, z, w, 1.12, 0.22, tint, true)
  g.box(x, 3.06, z, w + 0.14, 0.069, 0.29, bone, true)
  g.box(x, 4.08, z, w + 0.14, 0.069, 0.29, bone)
  lettering(g, title, x, 3.62, z + 0.14, Math.min(0.62, w / (title.length + 1)), 0xffd9a3, true)
}

function counter(g: Batch, x: number, z: number, w: number) {
  g.solid(x, z, w, 1.08, 1.06, 'wood')
  g.pool(x, z, w + 2.44, 2.4)
  g.surface = surface.canvas
  g.box(x, 0.46, z, w, 0.92, 1.03, wood)
  g.box(x, 0.99, z, w + 0.17, 0.18, 1.16, 0xc0ad81)
  for (const s of [-1, 1]) {
    g.box(x, 0.57, z + s * 0.54, w - 0.14, 0.54, 0.041, glass)
    g.panel(x, 0.57, z + s * 0.57, w - 0.18, 0.51, vintage)
  }
  for (const s of [-1, 1]) g.box(x + s * (w / 2 - 0.16), 0.56, z, 0.07, 0.63, 1.19, gold)
}

function cashRegister(g: Batch, x: number, z: number) {
  g.box(x, 1.18, z, 0.76, 0.22, 0.79, slate)
  g.box(x, 1.38, z - 0.1, 0.68, 0.32, 0.53, 0x849795)
  g.box(x, 1.54, z - 0.26, 0.73, 0.11, 0.34, bone)
  g.box(x, 1.48, z + 0.18, 0.53, 0.127, 0.14, 0x2b3130)
  for (let i = -3; i <= 3; i++) g.box(x + i * 0.067, 1.34, z + 0.23, 0.045, 0.086, 0.084, i < 1 ? bone : red)
  g.box(x + 0.24, 1.62, z - 0.1, 0.12, 0.19, 0.04, ivory)
}

function garment(g: Batch, x: number, z: number, j: number) {
  const tint = colors[(j * 43 + 2) % colors.length],
    y = 1.54 + (j % 3) * 0.039
  g.surface = surface.canvas
  const p = (dx: number, dy: number, q = 0): Vec => [x + dx, y + dy, z + 0.08 + q]
  for (const s of [-1, 1]) {
    g.strut(p(0, 0.27, -0.11), p(s * 0.24, 0.08, -0.13), 0.017, slate)
    g.quad(
      p(0, -0.8),
      p(s * 0.261, -0.8, 0.026),
      p(s * 0.208, 0.07),
      p(0, 0.19),
      tint,
      undefined,
      s < 0 ? 0.84 : 1
    )
    g.quad(
      p(s * 0.25, -0.6),
      p(s * 0.41, -0.49, -0.051),
      p(s * 0.29, 0.09, -0.03),
      p(s * 0.177, 0.16),
      tint,
      undefined,
      0.8
    )
    g.quad(
      p(0, 0.066, 0.029),
      p(s * 0.074, -0.07, 0.041),
      p(s * 0.18, 0.12, 0.022),
      p(s * 0.104, 0.19, 0.024),
      j % 3 ? tint : bone,
      undefined,
      1.28
    )
  }
  g.strut(p(0, 0.071, 0.061), p(0, -0.78, 0.061), 0.009, gold)
}
function rack(g: Batch, x: number, z: number, near: boolean) {
  g.solid(x, z, 5.36, 0.81, 1.87, 'metal')
  g.pool(x, z, 6.62, 1.36)
  for (const s of [-1, 1]) {
    g.box(x + 2.61 * s, 0.91, z, 0.084, 1.82, 0.09, aluminium)
    g.box(x + 2.61 * s, 0.08, z, 0.19, 0.16, 0.86, slate)
  }
  g.box(x, 1.82, z, 5.36, 0.091, 0.092, aluminium)
  if (near) for (let j = 0; j < 7; j++) garment(g, x + (j - 3) * 0.723, z, j + Math.abs(Math.floor(z)))
  else g.box(x, 1.23, z, 5, 0.9, 0.28, teal)
}

function dressingRoom(g: Batch, near: boolean) {
  // West-facing wall mirror with a folded curtain and a bench inside.
  for (const s of [-1, 1]) {
    const x = 15 + s * 2.08
    g.solid(x, -16.43, 0.16, 4.59, 2.61, 'wood')
    g.box(x, 1.3, -16.43, 0.16, 2.61, 4.59, teal)
    g.box(x, 2.64, -16.43, 0.28, 0.13, 4.62, bone)
  }
  g.solid(15, -18.68, 4.32, 0.14, 2.61, 'wood')
  g.box(15, 1.3, -18.68, 4.32, 2.61, 0.14, teal)
  g.box(15, 1.29, -18.53, 1.89, 2.22, 0.13, bronzeTrim)
  g.box(15, 1.31, -18.44, 1.76, 2.1, 0.07, 0x86a2a3)
  g.box(15, 2.64, -14.19, 4.32, 0.12, 0.12, bronzeTrim)
  g.solid(16.42, -16.99, 0.64, 1.73, 0.51, 'wood')
  g.box(16.42, 0.27, -16.99, 0.64, 0.51, 1.71, wood)
  if (near) {
    for (let i = 0; i < 9; i++) {
      const x = 15.99 + i * 0.1
      g.box(x, 1.29, -14.23, 0.11, 2.49, 0.18, i % 2 ? 0xad5042 : 0xb76e54)
    }
    g.solid(16.41, -14.23, 0.94, 0.18, 2.49, 'wood')
  }
}

function radio(g: Batch, x: number, y: number, z: number, j: number) {
  g.box(x, y, z, 0.82, 0.55, 0.44, j % 2 ? wood : slate)
  g.box(x - 0.082, y, z + 0.23, 0.56, 0.47, 0.064, 0x282728)
  g.surface = j % 3 ? surface.canvas : surface.light
  g.box(x - 0.08, y, z + 0.28, 0.5, 0.38, 0.07, j % 3 ? 0x5c7069 : 0x9ca99e)
  g.surface = surface.canvas
  g.panel(x + 0.31, y + 0.058, z + 0.234, 0.14, 0.14, rose)
  for (const s of [-1, 1]) g.strut([x, y + 0.26, z], [x + s * 0.32, y + 0.57, z], 0.009, slate)
}

function salesFloor(g: Batch, near: boolean) {
  face(g, foyer)
  g.surface = surface.canvas
  g.box(0, 0.021, -20.02, 64, 0.039, 40.7, 0xa99c82)
  g.box(0, 5.22, -20.02, 64, 0.2, 40.57, 0xddcdb6, true)
  g.box(0, 2.69, -40.12, 63.96, 5.38, 0.17, 0xc8b59a)
  g.solid(0, -40.12, 63.96, 0.17, 5.38)
  for (const s of [-1, 1]) {
    g.box(31.87 * s, 2.67, -19.99, 0.14, 5.34, 40, stone)
    g.box(31.78 * s, 0.49, -19.99, 0.09, 0.98, 39.98, wood)
    for (let i = 0; i < 4; i++) {
      const x = s * 21.84,
        z = -5 - i * 10
      g.box(x, 2.56, z, 0.69, 5.14, 0.69, stone)
      g.solid(x, z, 0.69, 0.69, 5.13)
      g.box(x, 1.18, z, 0.77, 0.24, 0.77, wood)
    }
  }
  for (let j = 0; j < 4; j++) {
    const z = -5 - j * 9.72
    g.box(0, 4.99, z, 63.94, 0.39, 0.87, stone, true)
    for (let i = -4; i <= 4; i++) {
      const x = i * 6.79
      g.box(x, 4.76, z, 3.89, 0.16, 0.68, slate, true)
      g.surface = surface.light
      g.box(x, 4.65, z, 3.68, 0.09, 0.54, 0xf9d894, true)
      g.surface = surface.canvas
      g.pool(x, z, 6.39, 6.22, 0x685833)
    }
  }
  for (let k = -15; k <= 15; k++) g.box(k * 2, 0.044, -20, 0.028, 0.004, 40, 0x7d695b)
  for (let k = 1; k <= 20; k++) g.box(0, 0.044, -k * 2, 64, 0.004, 0.03, 0x7d695b)
  // The actual counter edge sits halfway between the two gameplay anchors.
  const x = -unireaFloor.clothes.x,
    z = foyer.z - (unireaFloor.clothes.z + unireaFloor.clerk.z) / 2
  department(g, x, z + 0.29, 'CONFECȚII', 6.73, red)
  counter(g, x, z, 5.47)
  cashRegister(g, x - 1.71, z)
  for (let j = 0; j < 4; j++) g.box(x + 1.63, 1.12 + j * 0.077, z, 0.91, 0.078, 0.58, colors[j])
  dressingRoom(g, near)
  department(g, 15, -14.21, 'PROBĂ', 4.01, teal)
  for (const u of [9, 16, 26]) {
    rack(g, u, -21.76, near)
    rack(g, u, -26.91, near)
  }
  department(g, 14.18, -25.72, 'ETOFE', 5.66, mahogany)
  for (const u of [7.6, 17.2, 26.42]) {
    counter(g, u, -33.16, 6.43)
    for (let i = 0; i < 5; i++) {
      g.box(u + (i - 2) * 1.13, 1.42, -33.19, 0.92, 0.72, 0.56, colors[i + 2])
      if (near) g.panel(u + (i - 2) * 1.13, 1.41, -32.88, 0.96, 0.72, linen)
    }
  }
  // Electronics and household wares opposite the changing rooms.
  department(g, -11.72, -15.08, 'ELECTRICE', 7.9, teal)
  for (const u of [-11.72, -26.96]) {
    counter(g, u, -15, 6.52)
    if (near) for (let i = -2; i <= 2; i++) radio(g, u + i * 1.14, 1.37, -15, i + 3)
    const z = -19.64
    g.solid(u, z, 7.53, 1.11, 2.44, 'wood')
    g.box(u, 1.11, z - 0.41, 7.51, 2.22, 0.28, mahogany)
    for (let i = 0; i < 3; i++) {
      const y = 0.43 + i * 0.82
      g.box(u, y, z, 7.54, 0.07, 1.01, bone, true)
      g.panel(u, y + 0.39, z - 0.23, 7.44, 0.72, vintage)
    }
  }
  department(g, -11.72, -27.04, 'MENAJ', 5.86, mahogany)
  for (const u of [-11.72, -26.96]) {
    counter(g, u, -28.64, 6.45)
    if (near) {
      for (let i = -3; i <= 3; i++) {
        const x = u + i * 0.87
        g.box(x, 1.29, -28.61, 0.51, 0.42, 0.53, colors[i + 4])
        g.box(x, 1.53, -28.61, 0.56, 0.069, 0.56, bone)
        g.box(x, 1.62, -28.61, 0.13, 0.12, 0.13, slate)
        g.box(x, 1.38, -28.61, 0.73, 0.064, 0.11, slate)
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 27.15
    const z = -5.87
    g.panel(x, 2.21, -39.96, 4.32, 3.68, vintage)
    counter(g, x, z, 5.68)
    cashRegister(g, x, z)
    department(g, x, z, 'CASA', 4.32, red)
  }
  lettering(g, 'UNIREA', 0, 3.43, -39.95, 1.32, copper, true)
}

export function civicDistrict(build: Architecture) {
  build('Magazinul Unirea / fațade', hall, 98)
  build('Magazinul Unirea / parter', salesFloor, 44)
}

import { notice, plate, poster, random } from './atlas.ts'
import { surface, type Batch, type Vec } from './batch.ts'

const iron = 0x3a3632
const zinc = 0x6f716d
const wire = 0x1f1d1b
const coats = [0x5f6560, 0x6b5f4c, 0x4e5a58, 0x77705f]

/** A sheet pasted by hand, `y` at its centre. `z` clears the wall by a few millimetres. */
function sheet(
  g: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  tilt: number,
  tint: number,
  i: number
) {
  const c = Math.cos(tilt) / 2,
    s = Math.sin(tilt) / 2
  const at = (u: number, v: number): Vec => [x + u * w * c - v * h * s, y + v * h * c + u * w * s, z]
  g.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), tint, i < 0 ? notice : poster(i))
}

/** Two or three seasons of paste on a wall or pier no wider than `w`. */
export function posters(g: Batch, rnd: () => number, x: number, y: number, z: number, w: number) {
  const count = 2 + Math.floor(rnd() * 2)
  for (let i = 0; i < count; i++) {
    const width = w * (0.62 + 0.24 * rnd())
    const fresh = i === count - 1
    const kind = rnd() < 0.2 ? -1 : Math.floor(rnd() * 4)
    sheet(
      g,
      x + (rnd() - 0.5) * (w - width),
      y + (rnd() - 0.5) * 0.34,
      z + 0.004 + i * 0.004,
      width,
      width * 1.45,
      (rnd() - 0.5) * 0.09,
      fresh ? 0xd8d2c2 : 0x9d9583,
      kind
    )
  }
}

/** The yagi on the roof that brings Sofia in when the programme ends at ten. */
export function aerial(g: Batch, rnd: () => number, x: number, y: number, z: number) {
  const top = y + 2.1 + rnd() * 1.6
  const turn = 0.6 + rnd() * 0.5
  const u = Math.cos(turn),
    v = Math.sin(turn)
  g.strut([x, y, z], [x + (rnd() - 0.5) * 0.2, top, z], 0.03, iron)
  g.strut([x - u * 0.7, top - 0.1, z - v * 0.7], [x + u * 0.9, top - 0.1, z + v * 0.9], 0.024, zinc)
  for (let i = 0; i < 4; i++) {
    const t = -0.62 + i * 0.46,
      r = 0.52 - i * 0.055
    const a = x + u * t,
      b = z + v * t
    g.strut([a + v * r, top - 0.1, b - u * r], [a - v * r, top - 0.1, b + u * r], 0.019, zinc)
  }
}

// A cast sill: top, nose and drip. Its ends and back never face the street.
function ledge(g: Batch, x: number, top: number, w: number) {
  const l = x - w / 2,
    r = x + w / 2,
    foot = top - 0.06
  g.quad([l, foot, 0.155], [r, foot, 0.155], [r, top, 0.155], [l, top, 0.155], 0x9a9384, undefined, 0.8)
  g.quad([l, top, 0.155], [r, top, 0.155], [r, top + 0.012, 0], [l, top + 0.012, 0], 0x9a9384)
  g.quad([l, foot, 0], [r, foot, 0], [r, foot, 0.155], [l, foot, 0.155], 0x9a9384, undefined, 0.26)
}

/** What the plumber, the electrician and the tenants fixed to a street front.
 * Draws in the frame of the wall and stays within 25 cm of it. `bays` and
 * `sill` follow the openings that the shader cuts into the same front. */
export function fittings(
  g: Batch,
  x: number,
  z: number,
  width: number,
  floors: number,
  bays: number,
  sill: { height: number; width: number } | undefined,
  shops: number
) {
  const rnd = random((x * 733 + z * 397 + width * 91) | 0)
  const top = 4 + floors * 3.2
  g.surface = surface.enamel
  // Downpipe, with the cast-iron shoe that takes the kicks.
  const side = rnd() < 0.5 ? -1 : 1
  const pipe = side * (width / 2 - 0.16)
  const coat = coats[Math.floor(rnd() * coats.length)]
  g.box(pipe, (top + 1.7) / 2, 0.31, 0.11, top - 1.7, 0.11, coat)
  g.box(pipe, 0.95, 0.31, 0.14, 1.6, 0.14, iron)
  g.box(pipe, top - 0.2, 0.33, 0.27, 0.3, 0.25, coat, true)
  for (let y = 5.2; y < top - 1; y += 6.4) g.box(pipe, y, 0.28, 0.17, 0.05, 0.19, iron)

  const segment = width / shops
  // Supply boxes and conduits on the piers between the shops.
  for (let j = 2; j < shops; j++) {
    const u = -width / 2 + segment * j
    const kind = rnd()
    if (kind < 0.42) {
      const h = 0.62 + rnd() * 0.2
      g.box(u, 1.18, 0.28, 0.33, h, 0.13, coats[j % 4], true)
      g.box(u + 0.1, 1.18, 0.35, 0.03, 0.09, 0.02, iron)
      g.box(u - 0.05, (1.18 + h / 2 + 3.86) / 2, 0.245, 0.034, 3.86 - 1.18 - h / 2, 0.034, zinc)
    } else if (kind < 0.86) {
      g.surface = surface.fabric
      posters(g, rnd, u, 1.62, 0.229, 0.34)
      g.surface = surface.enamel
    }
  }
  g.panel(-side * (width / 2 - 1.05), 4.62, 0.026, 0.62, 0.235, plate(Math.floor(rnd() * 4)), 0xc9c7bf)

  // Telephone and radio-relay wires, slack between their hooks.
  const run = 4.32 + rnd() * 0.12
  const hooks = Math.max(3, Math.round(width / 6))
  for (let i = 0; i < hooks; i++) {
    const a = -width / 2 + (width * i) / hooks,
      b = -width / 2 + (width * (i + 1)) / hooks
    const sag = 0.05 + rnd() * 0.13
    g.strut([a, run, 0.31], [(a + b) / 2, run - sag, 0.31], 0.011, wire)
    g.strut([(a + b) / 2, run - sag, 0.31], [b, run, 0.31], 0.011, wire)
  }

  const bay = width / bays
  if (sill) {
    g.surface = surface.concrete
    const rows = Math.min(floors, 2)
    for (let n = 0; n < rows; n++)
      for (let i = 0; i < bays; i++) {
        // The loggias of the prefab blocks have a parapet instead.
        if (bays === 6 && sill.width > 0.6 && (i === 1 || i === 4)) continue
        const u = -width / 2 + bay * (i + 0.5)
        const y = 4 + n * 3.2 + sill.height
        ledge(g, u, y - 0.005, bay * sill.width + 0.16)
        const kept = rnd()
        if (kept < 0.1) {
          // No room in the fridge, or no current for it.
          g.surface = surface.fabric
          g.box(
            u + bay * 0.12,
            y - 0.3,
            0.13,
            0.27,
            0.34,
            0.13,
            [0xb9b3a0, 0x8f4a3a, 0x5d7384][Math.floor(rnd() * 3)],
            true
          )
          g.strut([u + bay * 0.12, y - 0.13, 0.13], [u + bay * 0.12, y + 0.02, 0.13], 0.012, wire)
          g.surface = surface.concrete
        } else if (kept < 0.19) {
          for (let k = 0; k < 2; k++)
            g.box(u - bay * 0.16 + k * 0.13, y + 0.07, 0.09, 0.085, 0.14, 0.085, k === 1 ? 0x7c8a5a : 0xa5543c)
        }
      }
  }
  // The coax down to whoever paid for the aerial.
  const flat = -width / 2 + bay * (Math.floor(rnd() * bays) + 0.93)
  g.surface = surface.enamel
  g.strut([flat, top, 0.035], [flat + 0.06, 5.4 + 3.2 * Math.floor(rnd() * (floors - 1)), 0.035], 0.012, wire)
  g.surface = surface.render
}

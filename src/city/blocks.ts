import { Batch, pigment, surface, type Vec } from './batch'
import { exposedCorner } from './shell'
import { banner, bistro, blank, facade, flag, neon, notice, random, service, shop, spill, workshop } from './atlas'
import { aerial, fittings } from './fittings'
import type { Box } from '../world'

const halfPi = Math.PI / 2
const wallTone = [0xe0ded3, 0xc3cccc, 0xebe4d7, 0xffebce]
const roof = [0x464946, 0x594234, 0x544e42, 0x454947]
const facing = [0, halfPi, Math.PI, -halfPi]
const concrete = 0xb0a899
const iron = 0x342f2b

export function hoarding(batch: Batch, screens: Batch, x: number, y: number, z: number, yaw: number, w: number) {
  const h = w * 0.5
  batch.frame(x, z, yaw)
  batch.box(0, y, 0, w + 0.42, h + 0.42, 0.35, iron, true)
  for (const sign of [-1, 1]) {
    batch.box(sign * w * 0.38, y, -0.2, 0.15, h + 1.6, 0.18, iron)
    batch.box(0, y + sign * (h / 2 + 0.12), 0.19, w, 0.055, 0.065, 0x8a5a40)
  }
  screens.frame(x, z, yaw).panel(0, y, 0.185, w, h, [0, 0, 4096, 4096])
}

function turret(g: Batch, x: number, z: number, h: number, r: number) {
  g.frame(x, z)
  function ring(from: number, to: number, a: number, b: number, color: number) {
    for (let k = 0; k < 10; k++) {
      const t = (k * Math.PI) / 5,
        s = t + Math.PI / 5
      const pt = (angle: number, y: number, radius: number): Vec => [
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius,
      ]
      g.quad(pt(t, from, a), pt(s, from, a), pt(s, to, b), pt(t, to, b), color, blank, 0.65 - 0.28 * Math.sin(s))
    }
  }
  ring(h - 0.15, h + 2.5, r * 0.93, r * 0.93, 0xb3a48c)
  ring(h + 2.5, h + 2.9, r * 0.95, r, 0xc4b594)
  ring(h + 2.9, h + 4.5, r, r * 0.85, 0x4f5a56)
  ring(h + 4.5, h + 6, r * 0.85, r * 0.48, 0x4c5653)
  ring(h + 6, h + 6.7, r * 0.48, 0.3, 0x6f675a)
  g.box(0, h + 7.7, 0, 0.13, 2.4, 0.13, iron)
}

function face(
  g: Batch,
  screens: Batch,
  rng: () => number,
  x: number,
  z: number,
  face: number,
  width: number,
  floors: number,
  style: number,
  detailed: boolean,
  feature: boolean,
  breached = false
) {
  const yaw = facing[face]
  const height = 4 + floors * 3.2
  const tone = pigment(wallTone[face])
    .clone()
    .multiplyScalar(0.78 + rng() * 0.28)
  const classic = style < 4
  g.frame(x, z, yaw)
  if (!breached) {
    g.surface = surface.front
    for (let i = 0; i < floors; i += 6) {
      const count = Math.min(floors - i, 6)
      const tile = facade(style)
      tile[3] = (1024 * count) / 6
      g.panel(0, 4 + (i + count / 2) * 3.2, 0, width + 0.016, count * 3.2 + 0.014, tile, tone)
    }
    g.surface = surface.render
  }
  if (!detailed) {
    // The backs of the blocks face service yards and, at TVR, the studio alley.
    const count = Math.round(width / 6)
    const span = width / count
    const depot = Math.abs(Math.floor(x + z)) % count
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * span - width / 2
      g.panel(
        u,
        2,
        0,
        span + 0.007,
        4,
        i === depot ? service(0) : (i + depot) % 3 === 1 ? service(1) : workshop,
        tone
      )
    }
    return
  }
  const shopCount = Math.max(2, Math.round(width / 8))
  const segment = width / shopCount
  g.panel(0, 2, -0.035, width + 0.016, 4.05, blank, 0x24231f)
  const firstShop = Math.floor(rng() * 16)
  for (let j = 0; j < shopCount; j++) {
    const u = -width / 2 + segment * (j + 0.5)
    const index = (firstShop + j * 7) % 16
    const open = index % 3 !== 0 || !index
    g.surface = surface.shopfront
    g.panel(u, 1.97, 0, segment - 0.18, 3.94, shop(index), 0xe7e6dc)
    g.surface = surface.render
    g.pool(u, 0.55, segment * 2, 3.9)
    if (open)
      g.pool(
        u,
        1.8,
        segment * 1.26,
        4.1,
        pigment(Number('0x' + spill(index).slice(1)))
          .clone()
          .multiplyScalar(0.39)
      )
    if (j) {
      g.solid(u - segment / 2, 0.04, 0.36, 0.37, 3.94)
      g.box(u - segment / 2, 1.97, 0.04, 0.36, 3.94, 0.37, concrete)
      if (j === 1) g.panel(u - segment / 2, 1.58, 0.231, 0.31, 0.46, notice)
    }
    if (index === 5 || index === 8 || index === 11 || index === 1) {
      const a = u - segment / 2 + 0.2,
        b = u + segment / 2 - 0.2
      const color = index === 1 ? 0x8c3428 : 0x4c5a50
      g.overhang(u, 2.68, 0.505, segment - 0.4, 0.64, 1.01)
      g.quad([a, 2.59, 1], [b, 2.59, 1], [b, 2.99, 0.02], [a, 2.99, 0.02], color)
      g.panel(u, 2.48, 1, segment - 0.4, 0.23, blank, 0x3c3a34)
      g.panel(u, 2.4, 1.008, segment - 0.4, 0.034, blank, 0xb3a88f)
    }
  }
  g.overhang(0, 4, 0.12, width + 0.35, 0.29, 0.64)
  g.box(0, 4, 0.12, width + 0.35, 0.29, 0.64, classic ? 0xaaa191 : 0x67645c, true)
  if (breached) return
  fittings(
    g,
    x,
    z,
    width,
    floors,
    style > 9 ? 9 : classic ? 5 : 6,
    style > 9 ? undefined : classic ? { height: 0.594, width: 0.48 } : { height: 0.931, width: 0.7 },
    shopCount
  )
  if (classic) {
    for (const end of [-1, 1]) {
      g.box(end * (width / 2 - 0.47), (height + 4) / 2, 0.068, 0.72, height - 4, 0.32, 0xb0a797)
    }
    g.box(0, height - 0.64, 0.13, width + 0.5, 0.24, 0.58, 0xa39c90, true)
  } else if (style < 8) {
    // A real cantilevered stack breaks up the flat planes of the prefab blocks.
    const u = (rng() < 0.5 ? 1 : -1) * width * 0.25
    const w = width / 6 + 0.4
    g.overhang(u, (height + 4.08) / 2, 0.59, w, height - 4.08, 1.2)
    for (let n = 0; n < floors; n++) {
      const h = 4.2 + n * 3.2
      g.box(u, h, 0.55, w, 0.23, 1.25, 0x8d8980, true)
      g.panel(u, h + 0.55, 1.17, w, 0.87, blank, n % 3 === 0 ? 0x7d7a70 : 0x5f6764)
      g.panel(u, h + 1, 1.18, w, 0.072, blank, 0xa59f90)
    }
  } else if (style >= 10) {
    for (const end of [-1, 1])
      g.panel(end * (width / 2 - 0.32), (height + 4) / 2, 0.03, 0.14, height - 4, blank, 0x8a4a3c)
  }
  const sign = rng()
  if (feature || sign < 0.19) {
    const u = feature ? width * 0.35 : (rng() < 0.5 ? -1 : 1) * (width / 2 - 2)
    const p = g.point(u, 0, 1.26)
    const h = Math.min(height - 6, 8.8)
    const image = neon(feature ? 0 : Math.floor(rng() * 8))
    g.frame(p[0], p[2], yaw + halfPi)
    g.overhang(0, 5 + h / 2, 0, h / 4 + 0.25, h + 0.25, 0.5)
    g.box(0, 5 + h / 2, 0, h / 4 + 0.25, h + 0.25, 0.48, iron, true)
    g.surface = surface.neon
    g.panel(0, 5 + h / 2, 0.25, h / 4, h, image)
    g.panel(0, 5 + h / 2, -0.25, -h / 4, h, image)
    g.surface = surface.render
  } else if (sign < 0.25 && height > 13) {
    hoarding(g, screens, x + Math.sin(yaw) * 0.52, 8.5, z + Math.cos(yaw) * 0.52, yaw, Math.min(13, width * 0.72))
  } else if (sign < 0.34) {
    g.surface = surface.fabric
    for (const end of [-1, 1]) g.panel(end * (width / 2 - 2.2), 8.4, 0.45, 2.83, 5.4, flag)
    g.surface = surface.render
  } else if (sign < 0.39) {
    g.surface = surface.fabric
    g.panel(0, 6.65, 0.26, width - 0.9, 2.7, banner)
    g.surface = surface.render
  } else if (sign < 0.52) {
    const p = g.point(1, 0, 0.75)
    g.frame(p[0], p[2], yaw + halfPi)
    g.overhang(0, 3.14, 0, 1.15, 1.15, 0.18)
    g.box(0, 3.14, 0, 1.15, 1.15, 0.16, iron, true)
    g.panel(0, 3.14, 0.09, 1.05, 1.05, bistro)
    g.panel(0, 3.14, -0.09, -1.05, 1.05, bistro)
  }
}

export function block(g: Batch, screens: Batch, solids: Box[], rng: () => number, cx: number, cz: number) {
  const mast = cx === -150 && cz === -150
  const oldTown = Math.abs(cx) < 150 && Math.abs(cz) < 150
  const prefab = cx > 150 || cz > 150
  const profile = oldTown ? 0 : prefab ? 4 : rng() < 0.4 ? 0 : rng() < 0.6 ? 4 : 8
  const lot = 74 / 3
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      if ((!a && !b) || (mast && a === -1 && b !== 1)) continue
      const hero = ((cx === -50 && cz === 50) || (cx === -350 && cz === 250)) && a === 1 && b === -1
      const screenCorner = ((cx === -50 && cz === -50) || (cx === -350 && cz === 150)) && a === 1 && b === 1
      const style = hero
        ? 2
        : screenCorner
          ? 4
          : Math.floor(rng() * 4) + (rng() < 0.72 ? profile : Math.floor(rng() * 3) * 4)
      const floors = hero
        ? 5
        : screenCorner
          ? 7
          : style < 4
            ? 2 + Math.floor(rng() * 4)
            : style < 8
              ? 5 + Math.floor(rng() * 5)
              : 5 + Math.floor(rng() * 8)
      const height = floors * 3.2 + 4
      const w = lot - (0.15 + rng() ** 3 * 6),
        d = lot - (0.15 + rng() ** 3 * 6)
      const x = cx + a * (37 - w / 2),
        z = cz + b * (37 - d / 2)
      solids.push({ x, z, w, d, height })
      const breached =
        screenCorner ||
        (!hero && a !== 0 && b !== 0 && floors >= 4 && Math.abs(Math.sin(x * 0.77 + z * 1.52)) < 0.42)
      face(g, screens, rng, x, z + d / 2, 0, w, floors, style, b === 1, false, breached && b === 1)
      face(g, screens, rng, x + w / 2, z, 1, d, floors, style, a === 1, hero, breached && a === 1)
      face(g, screens, rng, x, z - d / 2, 2, w, floors, style, b === -1, false, breached && b === -1)
      face(g, screens, rng, x - w / 2, z, 3, d, floors, style, a === -1, false, breached && a === -1)
      g.frame(x, z)
      if (breached) {
        const yaw = a > 0 ? (b > 0 ? 0 : halfPi) : b > 0 ? -halfPi : Math.PI
        const swap = a !== b
        exposedCorner(g, x + (a * w) / 2, z + (b * d) / 2, yaw, swap ? d : w, swap ? w : d, style, floors)
      } else {
        g.box(0, height + 0.15, 0, w + 0.76, 0.35, d + 0.76, style < 4 ? 0xa89f90 : 0x6a675f, true)
        g.box(0, height + 0.56, 0, w - 0.2, 0.48, d - 0.2, roof[style % 4])
        const sky = random((x * 311 + z * 577) | 0)
        for (let i = 0; i < 2; i++)
          aerial(g, sky, a * (w / 2 - 0.6 - sky()), height + 0.7, (sky() - 0.5) * (d - 3))
        if (b) aerial(g, sky, (sky() - 0.5) * (w - 3), height + 0.7, b * (d / 2 - 0.6 - sky()))
        if (style < 4) {
          g.box(0, height + 1.31, 0, w - 3, 1.16, d - 3, roof[style % 4])
          if (a && b && (hero || rng() < 0.26))
            turret(g, x + a * (w / 2 - 3.4), z + b * (d / 2 - 3.4), height, 3.65)
        } else {
          g.box(1, height + 2, 0, 5.2, 2.8, 6, 0x7b776d)
          if (rng() < 0.55) {
            const mastTop = height + 7 + rng() * 8
            g.box(1, (height + mastTop) / 2, 0, 0.12, mastTop - height, 0.12, iron)
            g.box(1, mastTop, 0, 0.28, 0.31, 0.28, 0xff4930)
            g.box(1, mastTop - 1.4, 0, 3.2, 0.08, 0.08, iron)
          }
        }
      }
      if (screenCorner) {
        if (cx === -350) {
          g.frame(-313, z, Math.PI / 2)
          for (const u of [-7, 7]) g.panel(u, 7.9, 1.33, 2.85, 6.2, flag)
        }
        hoarding(g, screens, cx + 37.65, 11.6, cz + 37.65, Math.PI / 4, 14)
        for (const end of [-1, 1]) {
          g.strut([0, 5.5, -2], [end * 5, 9, -0.1], 0.14, iron)
          g.strut([end * 5, 9, -0.1], [end * 7.7, 4.1, -6.4], 0.13, 0x383531)
          g.strut([0, 17, -2], [end * 5, 14, -0.1], 0.14, iron)
        }
      }
    }
}

import { atlasInk } from '../render/ink.ts'
import * as T from 'three'
import { Batch, surface, type Vec } from './batch.ts'
import { blank, brokenWindow, flag, random, shop, type Tile } from './atlas.ts'
import { tree } from './street.ts'
import type { Box } from '../world.ts'

const glass: Tile = [0, 0, 2048, 4096]
export const mallMarquee = 'afi:marquee'
const mall: Tile = [2048, 0, 2048, 768]
const lobby: Tile = [2048, 768, 2048, 1536]
const park = (number: number): Tile => [2048 + (number - 2) * 512, 2304, 512, 1792]
const ice = 0xd1c9b9,
  trim = 0x879798,
  steel = 0x363e41,
  cyan = 0x9eaead

// Shared curtain wall. The upper panes reflect the sky, the lower ones the street.
function campusMap() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1024
  const p = atlasInk(c)
  const rng = random(2012)
  const age = random(2071)
  function rect(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    p.fillStyle = color
    p.fillRect(x, y, w, h)
  }
  function text(s: string, x: number, y: number, size: number, color: string, width: number) {
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.font = '900 ' + size + 'px Arial, sans-serif'
    p.fillStyle = color
    p.fillText(s, x, y, width)
  }
  for (const entrance of [false, true]) {
    const x = entrance ? 1024 : 0,
      y = entrance ? 192 : 0,
      h = entrance ? 384 : 1024
    const grad = p.createLinearGradient(x, y, x + 250, y + h)
    const stops = entrance
      ? ['#313d3c', '#a9794a', '#b3814a', '#403b33']
      : ['#3a525c', '#55717b', '#92a0a0', '#ad8571', '#545d5c', '#20292a']
    stops.forEach((s, i) => grad.addColorStop(i / (stops.length - 1), s))
    rect(x, y, 1024, h, grad)
    const rows = entrance ? 5 : 12,
      cols = entrance ? 14 : 16
    const dh = h / rows,
      dw = 1024 / cols
    for (let i = 0; i < cols; i++) {
      const px = x + i * dw
      const shadow = (Math.sin(i * 0.6) + 1) * 2.4 + rng() * 2
      if (!entrance) rect(px, y + 1024 - shadow * dh, dw, shadow * dh, '#13294394')
      for (let j = 0; j < rows; j++) {
        const py = y + j * dh
        rect(px, py, dw, dh, rng() < 0.5 ? '#73b5c62a' : '#0f1e233f')
        if (rng() < (entrance ? 0.19 : 0.08)) {
          rect(px, py + 4, dw, dh - 12, '#ffc26c88')
          rect(px + 7, py + 14, dw * 0.7, 5, '#fff1bf')
          rect(px + 2, py + dh - 27, dw * 0.46, 22, '#52384280')
        }
        const damage = Math.sin(i * 1.27 + j * 0.65) + Math.cos(j * 0.88 - i * 0.23)
        if (damage + age() > (entrance ? 1.12 : 1.55)) {
          brokenWindow(p, age, px + 2, py + 4, dw - 3, dh - 11, entrance && age() < 0.26)
          rect(px + 3, py + 4, dw - 3, dh - 10, '#161c1d57')
        } else if (age() < 0.44) {
          for (let k = 0; k < 8; k++) rect(px + 3 + age() * (dw - 9), py + 6, age() * 7, age() * dh, '#1c19163e')
        }
        rect(px, py, dw, 4, '#142428')
        rect(px, py, 3, dh, '#14243b')
        rect(px + 3, py, 1, dh, '#b8c5c6')
        if (!entrance) rect(px, py + dh - 13, dw, 13, '#24334cab')
      }
    }
  }
  rect(1024, 0, 1024, 192, '#970e20')
  p.shadowColor = '#ff4a42'
  p.shadowBlur = 14
  text('AFI', 1172, 108, 166, '#fff6db', 254)
  text('COTROCENI', 1674, 105, 121, '#fff9e6', 698)
  p.shadowBlur = 0
  for (let n = 2; n <= 5; n++) {
    const x = 1024 + (n - 2) * 256
    rect(x, 576, 256, 448, '#f2eee9')
    text('AFI', x + 128, 700, 161, '#106794', 224)
    rect(x + 33, 790, 190, 195, '#b91739')
    text(String(n), x + 128, 900, 187, '#ffffff', 170)
  }
  for (let i = 0; i < 910; i++) {
    const u = 1024 + age() * 1024,
      v = age() * 192
    rect(u, v, 1 + age() * 6, 1 + age() * 7, '#250d064a')
  }
  for (let i = 0; i < 34; i++) rect(1024 + age() * 1024, 0, age() * 17, age() * 142, '#210f0e2d')
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function tower(
  g: Batch,
  panes: Batch,
  solids: Box[],
  num: number,
  x: number,
  z: number,
  w: number,
  d: number,
  floors: number
) {
  const height = 4.8 + floors * 3.35
  solids.push({ x, z, w, d, height, kind: 'glass' })
  g.frame(x, z)
  g.box(0, height / 2, 0, w - 0.1, height, d - 0.1, steel)
  g.box(0, height + 0.33, 0, w + 0.8, 0.64, d + 0.8, ice, true)
  g.box(0, height + 1.65, 0, w * 0.57, 2.4, d * 0.48, 0x8c8390)
  g.box(0, height + 2.96, 0, w * 0.6, 0.35, d * 0.51, trim)
  for (let j = 0; j < 4; j++) {
    const yaw = (j * Math.PI) / 2,
      wide = j % 2 ? d : w,
      offset = (j % 2 ? w : d) / 2
    g.frame(x, z, yaw)
    panes.frame(x, z, yaw)
    panes.panel(
      0,
      (height + 4.8) / 2,
      offset,
      wide,
      height - 4.8,
      glass,
      [0xbfcdf9, 0xb4bad9, 0xffdec4, 0xfff0da][j]
    )
    panes.panel(0, 2.4, offset, wide, 4.8, lobby, 0xabb7dd)
    for (const f of [-1, 1]) {
      g.solid(f * (wide / 2 - 0.46), offset + 0.08, 0.94, 0.48, height, 'metal')
      g.box(f * (wide / 2 - 0.46), height / 2, offset + 0.08, 0.94, height, 0.48, ice)
      g.box(f * (wide / 2 - 1.03), height / 2, offset + 0.2, 0.08, height, 0.22, cyan)
    }
    for (let band = 0; band < floors; band += 3) {
      g.box(0, 4.78 + band * 3.35, offset + 0.18, wide, 0.25, 0.6, 0xd4d9d9, true)
    }
    if (j === (num === 2 ? 3 : num === 3 ? 0 : 1)) {
      const u = wide / 2 - 3.12
      g.box(u, height - 4.1, offset + 0.44, 4.28, 8.6, 0.71, ice, true)
      panes.panel(u, height - 4.1, offset + 0.84, 4.15, 8.52, park(num))
    }
    if (j === 3 || j === 0) {
      g.box(0, 3.48, offset + 1.35, 9.5, 0.2, 3.1, trim, true)
      g.box(0, 3.31, offset + 2.9, 9.5, 0.15, 0.16, cyan)
      for (const u of [-2, 0, 2]) {
        g.beginProp('pole')
        g.solid(u, offset + 0.12, 0.12, 0.11, 3.3, 'metal')
        g.box(u, 1.65, offset + 0.12, 0.12, 3.3, 0.11, ice)
        g.endProp()
      }
      g.pool(0, offset + 1, 15, 5, 0x433451)
    }
  }
}

function sphere(g: Batch, x: number, z: number) {
  const r = 14.7,
    h = 10.1
  g.frame(x, z)
  // Rotate the skin rather than the whole mall to tilt the luminous seams.
  function pt(a: number, b: number, rad = r): Vec {
    const u = Math.sin(a) * Math.cos(b),
      y = Math.sin(b),
      v = Math.cos(a) * Math.cos(b)
    return [(u * 0.9063 - y * 0.4226) * rad, h + (y * 0.9063 + u * 0.4226) * rad, v * rad]
  }
  const silver = new T.Color(),
    shine = new T.Color(0xf6ccd6),
    dusk = new T.Color(0x263957),
    sky = new T.Color(0x94b7d8)
  const n = 48,
    m = 28
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = (i * 2 * Math.PI) / n,
        aa = ((i + 1) * 2 * Math.PI) / n
      const b = Math.PI * (j / m - 0.5),
        bb = Math.PI * ((j + 1) / m - 0.5)
      const p = pt(a, b),
        q = pt(aa, b),
        s = pt(aa, bb),
        t = j === m - 1 ? s : pt(a, bb)
      if (Math.max(p[1], q[1], s[1], t[1]) < 0) continue
      const y = ((p[1] + t[1]) * 0.5 - h) / r
      const highlight = Math.max(0, (t[0] * -0.8 + t[2] * 0.6) / r)
      silver
        .copy(dusk)
        .lerp(sky, Math.max(0, y) * 0.8)
        .lerp(shine, 0.57 * highlight ** 8)
      const dent = Math.sin(i * 0.62 + j * 0.44) + Math.cos(i * 0.17 - j * 0.59)
      const damaged = j > 10 && j < 25 && dent > 1.17
      if (damaged) {
        const inset = (u: number, v: number) => pt(u, v, r - 1.11)
        g.quad(inset(a, b), inset(aa, b), inset(aa, bb), inset(a, bb), 0x182122)
        g.strut(p, q, 0.072, 0x443329)
        g.strut(q, s, 0.067, 0x4e4539)
        g.strut(p, s, 0.043, 0x3c3934)
        g.strut(p, inset(a, b), 0.047, 0x50443c)
        if (i % 3 === 0) g.quad(p, q, pt(aa, bb, r + 0.98), pt(a, bb, r + 0.52), 0x696d67)
      } else {
        g.surface = surface.metal
        g.quad(p, q, s, t, silver, blank, j % 2 ? 0.91 : 1)
        g.surface = surface.render
      }
      if (j % 2 === 0 && !damaged) {
        g.quad(
          pt(a, b, r + 0.02),
          pt(aa, b, r + 0.02),
          pt(aa, b + 0.022, r + 0.02),
          pt(a, b + 0.022, r + 0.02),
          0x202c2e
        )
        g.quad(
          pt(a, b + 0.005, r + 0.04),
          pt(aa, b + 0.005, r + 0.04),
          pt(aa, b + 0.013, r + 0.04),
          pt(a, b + 0.013, r + 0.04),
          0x78a9ad
        )
      }
    }
  g.pool(0, 0, 39, 39)
}

function shoppingCentre(g: Batch, panes: Batch, solids: Box[]) {
  // Approximate the sphere at head height with a stack of thin strips.
  const x = -272,
    z = 165
  sphere(g, x, z)
  for (let k = -10; k <= 10; k++) {
    const dz = k * 1.16
    solids.push({ x, z: z + dz, w: Math.sqrt(12.2 ** 2 - dz ** 2) * 2, d: 1.16, height: 23, kind: 'metal' })
  }
  const main = { x: -250, z: 133.5, w: 72, d: 41 }
  const wing = { x: -236, z: 167.5, w: 44, d: 27 }
  solids.push(main, wing)
  for (const b of [main, wing]) {
    g.frame(b.x, b.z)
    g.box(0, 7.65, 0, b.w, 15.3, b.d, 0xc3a9a2)
    g.box(0, 15.51, 0, b.w + 0.35, 0.63, b.d + 0.35, 0xe6d5bd, true)
    g.box(0, 15.91, 0, b.w + 0.25, 0.14, b.d + 0.25, 0xff3839)
    g.box(0, 16.08, 0, b.w - 0.35, 0.22, b.d - 0.35, 0x7d7380)
    for (let i = -1; i <= 1; i++) {
      g.box(i * 8, 16.35, 0, 5.34, 0.48, b.d * 0.38, 0x463c55)
      for (let k = -2; k <= 2; k++) g.box(i * 8 + k, 16.61, 0, 0.9, 0.06, b.d * 0.37, 0x536689)
    }
    for (let j = 0; j < 4; j++) {
      if ((b === main && !j) || (b === wing && j === 2)) continue
      const wide = j % 2 ? b.d : b.w,
        off = (j % 2 ? b.w : b.d) / 2
      g.frame(b.x, b.z, (j * Math.PI) / 2)
      panes.frame(b.x, b.z, (j * Math.PI) / 2)
      const n = Math.round(wide / 8)
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) * wide) / n - wide / 2
        g.surface = surface.shopfront
        g.panel(u, 2.26, off + 0.02, wide / n - 0.25, 4.52, shop((k * 5 + j + 2) % 16))
        g.surface = surface.render
        g.solid(u - wide / n / 2, off, 0.26, 0.48, 14.95, 'metal')
        g.box(u - wide / n / 2, 7.47, off, 0.26, 14.95, 0.48, trim)
      }
      for (let k = 0; k < 8; k++) g.panel(0, 5 + k * 1.26, off + 0.02, wide, 0.036, blank, 0x59465a)
      if (j !== 0) panes.panel(0, 10.75, off + 0.27, 15.2, 3.07, mall)
    }
  }
  g.frame(-247, 181)
  panes.frame(-247, 181)
  panes.panel(0, 6.32, 0.39, 20.86, 12.64, lobby)
  g.solid(0, 0.35, 20.86, 0.42, 12.64, 'glass')
  for (const u of [-10.6, 10.6]) g.solid(u, 1, 1.32, 3, 15.4)
  for (const u of [-10.6, 10.6]) g.box(u, 7.7, 1, 1.32, 15.4, 3, 0xc7b5b3)
  g.box(0, 14, 1, 22.36, 3.6, 3, ice, true)
  panes.panel(0, 14, 2.52, 16, 3.12, mall)
  g.box(0, 3.66, 2.15, 19.8, 0.32, 4, steel, true)
  for (let i = -3; i <= 3; i++) {
    g.beginProp('pole')
    g.solid(i * 2.72, 0.57, 0.15, 0.16, 3.6, 'metal')
    g.box(i * 2.72, 1.8, 0.57, 0.15, 3.6, 0.16, ice)
    g.endProp()
  }
  // A street-facing marquee floats in front of the metal dome on two support rails.
  g.frame(-284.9, 180.5, -0.36)
  panes.frame(-284.9, 180.5, -0.36)
  g.beginProp('sign', mallMarquee)
  panes.beginProp('sign', mallMarquee)
  for (const u of [-2.2, 2.2]) g.solid(u, -0.22, 0.21, 0.21, 8.2, 'metal')
  for (const u of [-2.2, 2.2]) g.box(u, 4.1, -0.22, 0.21, 8.2, 0.21, steel)
  g.box(0, 7.45, 0, 6.5, 5.78, 0.52, ice, true)
  g.panel(0, 7.45, 0.285, 6.25, 5.53, blank, 0xa50723)
  panes.panel(0, 8.4, 0.36, 5.24, 3.46, [2048, 0, 589, 768])
  panes.panel(0, 5.81, 0.36, 6.15, 1.76, [2641, 0, 1455, 768])
  g.pool(0, 0, 22, 6, 0x802337)
  panes.endProp()
  g.endProp()
  for (const u of [8.6, 12]) {
    g.beginProp('pole')
    g.solid(u, 0, 0.13, 0.13, 9.2, 'metal')
    g.box(u, 4.6, 0, 0.13, 9.2, 0.13, trim)
    g.surface = surface.fabric
    g.panel(u, 6.61, 0.075, 2.12, 4.8, flag)
    g.surface = surface.render
    g.endProp()
  }
  // Bollards and reflected light divide the taxi court from café seating.
  g.frame(-247, 181)
  g.pool(0, 3, 26, 12, 0x9a634d)
  for (let i = -4; i <= 4; i++) {
    if (!i) continue
    g.beginProp('bollard')
    g.solid(i * 2.7, 5.46, 0.24, 0.24, 0.84, 'metal')
    g.box(i * 2.7, 0.42, 5.46, 0.22, 0.84, 0.22, steel)
    g.box(i * 2.7, 0.71, 5.46, 0.24, 0.085, 0.24, 0xffc040)
    g.endProp()
  }
  for (const x of [-268, -261, -231, -223]) {
    g.frame(x, 183)
    g.beginProp('stall')
    g.pool(0, 0, 7.5, 4)
    for (let i = 0; i < 8; i++) {
      const t = (Math.PI * i) / 4
      const pt = (a: number): Vec => [Math.cos(a) * 2.52, 2.45, Math.sin(a) * 2.52]
      const a = pt(t),
        b = pt(t + Math.PI / 4)
      g.quad(a, b, [0, 3.29, 0], [0, 3.29, 0], i % 2 ? 0xb03945 : 0xe9b07c)
    }
    g.solid(0, 0, 1.38, 1, 3.2, 'metal')
    g.box(0, 1.58, 0, 0.068, 3.2, 0.068, steel)
    g.box(0, 0.82, 0, 1.38, 0.08, 1, 0xd4a08a)
    g.endProp()
    for (const s of [-1, 1]) {
      g.beginProp('bench')
      g.solid(0.98 * s, 0, 0.47, 0.52, 1.11, 'metal')
      g.box(0.98 * s, 0.42, 0, 0.46, 0.11, 0.52, trim)
      g.box(0.98 * s, 0.22, 0, 0.1, 0.44, 0.1, steel)
      g.box(1.19 * s, 0.77, 0, 0.08, 0.68, 0.52, trim)
      g.endProp()
    }
  }
  g.frame(-250, 150)
  for (let k = 0; k < 3; k++) g.box(16 + k * 6, 17, -14, 4, 2.3, 6, 0x9d8b8b)
}

export function campus(scene: T.Scene, g: Batch, solids: Box[], mallBlock: boolean, material: T.Material) {
  const panes = new Batch()
  if (mallBlock) shoppingCentre(g, panes, solids)
  else {
    tower(g, panes, solids, 2, -272, 270, 24, 28, 11)
    tower(g, panes, solids, 3, -241, 270, 22, 28, 13)
    tower(g, panes, solids, 4, -229, 224, 23, 19, 12)
    tower(g, panes, solids, 5, -229, 245, 23, 20, 12)
    const rng = random(1977)
    for (const x of [-281, -271, -260, -249]) {
      tree(g, rng, x, 252, true)
      g.frame(x, 252)
      g.beginProp('planter')
      g.solid(0, 0, 4, 2.2, 0.55)
      g.box(0, 0.25, 0, 4, 0.48, 2.2, trim)
      g.box(0, 0.5, 0, 3.8, 0.1, 2, 0x40473c)
      g.endProp()
    }
    for (const x of [-276, -266, -255]) {
      g.frame(x, 252)
      g.beginProp('bench')
      g.solid(0, 0, 3.75, 0.68, 0.52, 'wood')
      g.box(0, 0.46, 0, 3.75, 0.12, 0.68, 0xb06043)
      for (const u of [-1.25, 1.25]) g.box(u, 0.2, 0, 0.16, 0.42, 0.58, steel)
      g.pool(0, 0, 5.1, 2.43)
      g.endProp()
    }
    g.frame(-243, 249)
    g.beginProp('pole')
    g.solid(0, 0, 0.12, 0.12, 6.8, 'metal')
    g.box(0, 3.4, 0, 0.11, 6.8, 0.11, trim)
    g.surface = surface.fabric
    g.panel(0, 4.5, 0.1, 2, 4.1, flag)
    g.surface = surface.render
    g.endProp()
  }
  panes.emit(scene, material, mallBlock ? 'AFI Cotroceni' : 'AFI Park 2–5')
}

export function glazing() {
  return new T.MeshBasicMaterial({ map: campusMap(), vertexColors: true, side: T.DoubleSide })
}

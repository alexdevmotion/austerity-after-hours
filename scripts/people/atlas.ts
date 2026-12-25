import sharp from 'sharp'
import type { Character } from '../../src/core/human'
import type { AssetLibrary } from '../../src/core/assets'

const art = {
  bolt: '<rect x="3" y="3" width="154" height="90" rx="6" fill="#483858" stroke="#dac49d" stroke-width="4"/><rect x="10" y="10" width="140" height="76" rx="6" fill="none" stroke="#ab907e" stroke-dasharray="4 3" stroke-width="1"/><path d="M75 14 L50 54 H77 L66 85 L115 36 H88 L103 14 Z" fill="#ffe1a0"/><path d="M23 41 H51 M20 49 H43 M112 48 H139 M107 56 H136" stroke="#d3ba97" stroke-width="4"/>',
  flag: '<path fill="#294a77" d="M4 4 H55 V92 H4Z"/><path fill="#e1ae46" d="M55 4 H106 V92 H55Z"/><path fill="#a53429" d="M106 4 H156 V92 H106Z"/><rect x="8" y="8" width="144" height="80" fill="none" stroke="#d8c29a" stroke-dasharray="4 4" stroke-width="2"/>',
  order:
    '<path fill="#862d26" d="M0 0 H160 V96 H0Z"/><rect x="4" y="5" width="152" height="86" fill="none" stroke="#cfac76" stroke-width="2"/><path d="M18 77V22L34 50L50 22V77M66 77V22L94 77V22M112 77V22H127Q145 22 145 49Q145 77 127 77Z" fill="none" stroke="#e1c28a" stroke-width="9" stroke-linejoin="round"/>',
}
const max255 = (n: number) => Math.max(0, Math.min(255, n))
const hash = (x: number, y: number) => {
  let n = Math.imul(x, 7754231) ^ Math.imul(y, 734443)
  n = Math.imul(n ^ (n >>> 17), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
function noise(x: number, y: number) {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b
  return (
    (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v
  )
}

/** The part of MakeHuman's skin sheet between the ears, the brow and the
 * collar. It gets a slot of its own at the full size of the scan. */
export const face = { u: 0.735, v: 0.29, w: 0.265, h: 0.42 }
type Crop = typeof face

/** Trace only skin UVs used by this clothed character. Discard all texels hidden by the costumes. */
function skinMask(c: Character, n: number, detail: boolean, file: string, crop: Crop) {
  const bits = Buffer.alloc(n * n)
  const m = c.mesh
  const portrait = detail ? new Float32Array(n * n) : undefined
  const iris = m.groups.find((g) => m.materials[g.material].name === 'Eyes')!
  const p = m.positions
  const eyeY = Array.from(iris.indices).reduce((s, i) => s + p[3 * i + 1], 0) / iris.indices.length
  const hero = c.params.name === 'Ilie'
  for (const g of m.groups) {
    if (m.materials[g.material].map !== file) continue
    const uv = m.uvs.map((x, i) => (i % 2 ? (x - crop.v) / crop.h : (x - crop.u) / crop.w))
    for (let i = 0; i < g.indices.length; i += 3) {
      const u = g.indices[i] * 2,
        v = g.indices[i + 1] * 2,
        w = g.indices[i + 2] * 2
      const x0 = Math.max(0, Math.floor(Math.min(uv[u], uv[v], uv[w]) * n) - 5)
      const x1 = Math.min(n, Math.ceil(Math.max(uv[u], uv[v], uv[w]) * n) + 5)
      const y0 = Math.max(0, Math.floor((1 - Math.max(uv[u + 1], uv[v + 1], uv[w + 1])) * n) - 5)
      const y1 = Math.min(n, Math.ceil((1 - Math.min(uv[u + 1], uv[v + 1], uv[w + 1])) * n) + 5)
      for (let y = y0; y < y1; y++) bits.fill(255, y * n + x0, y * n + x1)
      if (!portrait) continue
      const a = g.indices[i] * 3,
        b = g.indices[i + 1] * 3,
        d = g.indices[i + 2] * 3
      if (p[a + 1] < eyeY - (hero ? 0.16 : 0.09) || p[a + 1] > eyeY + 0.05 || p[a + 2] < 0.075) continue
      const ax = uv[u] * n,
        ay = (1 - uv[u + 1]) * n
      const bx = uv[v] * n,
        by = (1 - uv[v + 1]) * n
      const dx = uv[w] * n,
        dy = (1 - uv[w + 1]) * n
      const det = (by - dy) * (ax - dx) + (dx - bx) * (ay - dy)
      if (Math.abs(det) < 0.01) continue
      for (let py = y0; py < y1; py++)
        for (let px = x0; px < x1; px++) {
          const r = ((by - dy) * (px - dx) + (dx - bx) * (py - dy)) / det
          const s = ((dy - ay) * (px - dx) + (ax - dx) * (py - dy)) / det
          const t = 1 - r - s
          if (Math.min(r, s, t) < -0.005) continue
          const x = r * p[a] + s * p[b] + t * p[d],
            y = r * p[a + 1] + s * p[b + 1] + t * p[d + 1] - eyeY
          const grain = noise(px * 0.21, py * 0.21)
          const soot = Math.exp(-(((x + 0.055) / 0.013) ** 2 + ((y + 0.034) / 0.028) ** 2)) * (0.22 + grain * 0.58)
          const streak = Math.abs(x - 0.036 + 0.44 * y + 0.0007 * Math.sin(y * 450))
          const scar =
            y > -0.049 && y < -0.008
              ? Math.max(0, 1 - streak / 0.0021) * Math.sin(((-y - 0.008) / 0.041) * Math.PI)
              : 0
          const spots = hash(px, py) > 0.95 && Math.abs(x) < 0.04 && y < -0.008 && y > -0.028 ? 0.4 : 0
          const beard = Math.exp(-((x / 0.032) ** 2 + ((y + 0.115) / 0.019) ** 2)) * (0.26 + 0.54 * grain)
          const mouthSide = Math.exp(-(((Math.abs(x) - 0.03) / 0.012) ** 2 + ((y + 0.078) / 0.02) ** 2)) * 0.29
          portrait[py * n + px] = hero ? 0.63 * scar - 0.2 * soot - 0.5 * beard - 0.5 * mouthSide : -0.6 * spots
        }
    }
  }
  return { bits, portrait }
}

type Slot = { x: number; y: number; u: number; v: number; w: number; h: number; n: number; margin: number }
export async function makeAtlas(c: Character, lib: AssetLibrary) {
  const hero = c.params.name === 'Ilie',
    detail = hero || c.params.name === 'Mara'
  const width = detail ? 3072 : 2048
  const a = width / 8
  const paint = Buffer.alloc(width * width * 4, Buffer.from([84, 78, 70, 255])),
    normal = Buffer.alloc(width * width * 3, 128)
  for (let i = 2; i < normal.length; i += 3) normal[i] = 255
  const m = c.mesh,
    slots = new Map<string, Slot>()
  const fill = (file: string, x: number, y: number, units: number, u = 0, v = 0, w = 1, h = 1) => {
    const margin = units >= 2 ? 4 : 2
    const slot = {
      x: Math.round(x * a + margin),
      y: Math.round(y * a + margin),
      u,
      v,
      w,
      h,
      n: Math.round(units * a - 2 * margin),
      margin,
    }
    slots.set(file, slot)
    return slot
  }
  const big = (
    m.materials.find((t) => t.name === 'Outfit') ??
    m.materials.find((t) => t.name === 'Open racing jacket') ??
    m.materials.find((t) => t.name === 'Overcoat') ??
    m.materials.find((t) => t.name === 'Uniform shirt')
  )?.map
  const groups = [...new Set(m.materials.filter((t) => t.name !== 'Skin details' && t.map).map((t) => t.map!))]
  const otherSlots = [
    [4, 4, 2],
    [4, 6, 2],
    [6, 6, 1],
    [7, 6, 1],
    [6, 7, 1],
    [7, 7, 1],
    [2, 7, 1],
    [3, 7, 1],
    [7, 0, 1],
    [7, 1, 1],
    [7, 2, 1],
    [4, 3, 1],
    [5, 3, 1],
    [6, 3, 1],
    [7, 3, 1],
  ]
  const rest = groups.filter(
    (file) => file !== big && !/^(skin|hair|eyes|eyebrows|eyelashes|outfit_shoes)/.test(file)
  )
  if (rest.length > otherSlots.length) throw Error('Missing atlas slots ' + rest)
  for (const file of groups) {
    const mat = m.materials.find((t) => t.map === file)!
    let row = [0, 0, 4],
      u = 0,
      v = 0,
      w = 1,
      h = 1
    const skin = file.startsWith('skin_')
    const portrait = file.endsWith('#face')
    if (portrait) {
      row = [4, 0, 3]
      ;({ u, v, w, h } = face)
    } else if (skin) row = [6, 4, 2]
    else if (file.startsWith('hair_')) row = [0, 4, 2]
    else if (file.startsWith('outfit_shoes')) row = [2, 4, 2]
    else if (file.startsWith('eyes_')) row = [0, 6, 1]
    else if (file.startsWith('eyebrows_')) row = [1, 6, 1]
    else if (file.startsWith('eyelashes_')) row = [2, 6, 1]
    else if (file !== big) row = otherSlots[rest.indexOf(file)]
    if (file.startsWith('gen_')) {
      let u1 = 1,
        v1 = 1
      for (const g of m.groups)
        if (m.materials[g.material].map === file)
          for (const idx of g.indices) {
            u = Math.min(u, Math.floor(m.uvs[idx * 2]))
            v = Math.min(v, Math.floor(m.uvs[idx * 2 + 1]))
            u1 = Math.max(u1, Math.ceil(m.uvs[idx * 2]))
            v1 = Math.max(v1, Math.ceil(m.uvs[idx * 2 + 1]))
          }
      w = u1 - u
      h = v1 - v
    }
    const slot = fill(file, row[0], row[1], row[2], u, v, w, h)
    const { x, y, n } = slot
    const tw = Math.ceil(n / w),
      th = Math.ceil(n / h)
    const left = portrait ? Math.round(u * tw) : 0,
      top = portrait ? Math.round((1 - v - h) * th) : 0
    let texture = sharp(await lib.texture(file.split('#')[0]))
      .resize(tw, th, { fit: 'fill' })
      .ensureAlpha()
    const overlay = m.materials.find((t) => t.name === 'Skin details')?.map
    if (skin && overlay) {
      const color = await sharp(await lib.texture(overlay))
        .resize(tw, th, { fit: 'fill' })
        .png()
        .toBuffer()
      const layer = await sharp(color)
        .ensureAlpha()
        .linear([1, 1, 1, hero ? 1.41 : 0.81], [0, 0, 0, 0])
        .png()
        .toBuffer()
      texture = texture.composite([{ input: layer, blend: 'over' }])
    }
    const data = await texture.raw().toBuffer()
    const mask = skin ? skinMask(c, n, detail, file, portrait ? face : { u: 0, v: 0, w: 1, h: 1 }) : null
    const bump =
      detail && mat.normalMap
        ? await sharp(await lib.texture(mat.normalMap))
            .resize(tw, th, { fit: 'fill' })
            .removeAlpha()
            .raw()
            .toBuffer()
        : null
    const fabric = !(skin || /^hair|^eyes|^eyebrows|^eyelashes|^gen_hair/.test(file))
    for (let py = 0; py < n; py++)
      for (let px = 0; px < n; px++) {
        const i = ((py + top) % th) * tw + ((px + left) % tw),
          dst = (y + py) * width + x + px
        if (mask && !mask.bits[py * n + px]) {
          paint[dst * 4] = 142
          paint[dst * 4 + 1] = 101
          paint[dst * 4 + 2] = 77
          continue
        }
        let r = data[i * 4],
          g = data[i * 4 + 1],
          b = data[i * 4 + 2]
        if (fabric) {
          // The weave comes from the shader. Keep the photographed seams and
          // take a little of the shop-new colour out.
          const luma = r * 0.28 + g * 0.53 + b * 0.19
          r = r * 0.87 + luma * 0.13
          g = g * 0.87 + luma * 0.13
          b = b * 0.87 + luma * 0.13
        }
        if (hero && mat.name === 'Hair') {
          const root = 0.63 * noise(px * 0.04, py * 0.07) + 0.37 * noise(px * 0.14, py * 0.18)
          const light = 0.85 + Math.max(0, root - 0.5) * 0.62 + 0.04 * (hash(px, py) - 0.5)
          r *= light
          g *= light
          b *= light
        }
        if (mat.name === 'Eyebrows') {
          r = 61 + 0.45 * r
          g = 41 + 0.42 * g
          b = 29 + 0.38 * b
        }
        if (skin) {
          const marks = mask?.portrait?.[py * n + px] || 0
          if (marks) {
            if (marks > 0) {
              r += marks * 49
              g -= marks * 34
              b -= marks * 18
            } else {
              r *= 1 + 0.57 * marks
              g *= 1 + 0.55 * marks
              b *= 1 + 0.48 * marks
            }
          }
        }
        paint[dst * 4] = max255(r)
        paint[dst * 4 + 1] = max255(g)
        paint[dst * 4 + 2] = max255(b)
        paint[dst * 4 + 3] =
          mat.alpha === 'opaque' ? 255 : max255(data[i * 4 + 3] * (mat.alpha === 'blend' ? 1.22 : 1.04))
        if (bump) for (let k = 0; k < 3; k++) normal[dst * 3 + k] = bump[i * 3 + k]
      }
  }
  for (const [key, [x, y]] of [
    ['bolt', [0, 7]],
    ['flag', [1, 7]],
    ['order', [3, 6]],
  ] as const) {
    const slot = fill(key, x, y, 1)
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="192" viewBox="0 0 160 96">' +
        art[key] +
        '</svg>'
    )
    const raw = await sharp(svg).resize(slot.n, slot.n, { fit: 'fill' }).ensureAlpha().raw().toBuffer()
    for (let j = 0; j < slot.n; j++)
      for (let i = 0; i < slot.n; i++) {
        const d = 4 * ((j + slot.y) * width + i + slot.x)
        const rough = 0.82 + hash(j, i) * 0.28
        for (let k = 0; k < 3; k++) paint[d + k] = max255(raw[4 * (j * slot.n + i) + k] * rough)
      }
  }
  // Carry every patch into its margin, or the smaller mip levels draw the blank
  // sheet as a pale line along the seams of dark cloth. Parts without a map
  // read the white corner at the bottom left.
  for (const { x, y, n, margin } of slots.values())
    for (let py = -margin; py < n + margin; py++)
      for (let px = -margin; px < n + margin; px++) {
        if (px >= 0 && py >= 0 && px < n && py < n) continue
        if (x + px < 4 && y + py >= width - 4) continue
        const from = (y + Math.max(0, Math.min(n - 1, py))) * width + x + Math.max(0, Math.min(n - 1, px))
        paint.copyWithin(((y + py) * width + x + px) * 4, from * 4, from * 4 + 4)
      }
  const uv = (file: string | undefined, u: number, v: number): [number, number] => {
    const slot = file && slots.get(file)
    if (!slot) return [0.0004, 0.0004]
    return [
      (slot.x + 1 + ((slot.n - 2) * (u - slot.u)) / slot.w) / width,
      1 - (slot.y + 1 + (slot.n - 2) * (1 - (v - slot.v) / slot.h)) / width,
    ]
  }
  for (let y = width - 4; y < width; y++) paint.fill(255, y * width * 4, (y * width + 4) * 4)
  const pack = (map: Buffer, channels: 3 | 4) => sharp(map, { raw: { width, height: width, channels } })
  const result = await pack(paint, 4)
    .webp({ quality: detail ? 86 : 82, alphaQuality: 80 })
    .toBuffer()
  const seam = detail
    ? await pack(normal, 3)
        .resize(width / 2, width / 2)
        .webp({ quality: 83 })
        .toBuffer()
    : undefined
  return { uv, albedo: result, bump: seam }
}

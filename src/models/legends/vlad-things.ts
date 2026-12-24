import * as T from 'three'
import { Forms, type P } from '../forms.ts'
import { cast, pearl, shine, tone } from './vlad-cap.ts'
import { regalia } from './vlad-cloth.ts'
import { dragon } from './vlad-robe.ts'

const { sin, cos, PI, abs, min, sqrt, floor } = Math
const { smoothstep: smooth, lerp } = T.MathUtils
const grain = (a: number, b: number) => {
  const n = sin(a * 12.9898 + b * 78.233) * 43758.5453
  return n - floor(n)
}

let cloth: T.Texture | undefined
/** Scratches for metal that lies about without an owner. */
function scuffs() {
  if (cloth) return cloth
  const data = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < data.length; i++) data[i] = 255 * grain(i, 7)
  cloth = new T.DataTexture(data, 64, 64)
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping
  cloth.magFilter = T.LinearFilter
  cloth.needsUpdate = true
  return cloth
}
/** One mesh with its beads, ready to stand in a room. */
export const finished = (f: Forms, name: string, weave = scuffs()) => {
  const mesh = new T.Mesh(cast(f), regalia(weave))
  mesh.name = name
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** The cup that stood at the well, 19 cm tall, standing on the origin. The
 * aluminium one came from the canteen in its place. */
export function cup(metal: 'gold' | 'aluminium' = 'gold', weave?: T.Texture): T.Mesh {
  const f = new Forms()
  const gold = metal === 'gold'
  // Height, radius and how deep the chasing goes there.
  const profile: [number, number, number][] = gold
    ? [
        [0, 0.043, 0],
        [0.004, 0.045, 0],
        [0.009, 0.041, 0.1],
        [0.016, 0.03, 0.12],
        [0.026, 0.016, 0.06],
        [0.036, 0.0105, 0],
        [0.044, 0.0105, 0],
        [0.05, 0.0185, 0.1],
        [0.058, 0.0205, 0.1],
        [0.066, 0.0125, 0],
        [0.076, 0.012, 0],
        [0.084, 0.022, 0.13],
        [0.096, 0.036, 0.12],
        [0.112, 0.0445, 0.06],
        [0.13, 0.0475, 0],
        [0.15, 0.0485, 0],
        [0.17, 0.05, 0],
        [0.186, 0.0535, 0],
        [0.19, 0.0545, 0],
        [0.188, 0.052, 0],
        [0.17, 0.047, 0],
        [0.13, 0.0445, 0],
        [0.1, 0.034, 0],
        [0.09, 0.001, 0],
      ]
    : [
        [0, 0.03, 0],
        [0.003, 0.032, 0],
        [0.03, 0.0345, 0],
        [0.06, 0.036, 0],
        [0.0905, 0.0375, 0],
        [0.093, 0.0395, 0],
        [0.095, 0.0385, 0],
        [0.091, 0.0365, 0],
        [0.05, 0.0345, 0],
        [0.008, 0.031, 0],
        [0.006, 0.001, 0],
      ]
  const around = 40
  f.patch(
    gold ? tone.gold : 0xa9abac,
    around,
    profile.length - 1,
    (i, j) => {
      const a = (i / around) * PI * 2,
        [y, r, deep] = profile[j]
      const k = r * (1 + deep * abs(cos(a * 5)) - deep * 0.5)
      return [k * sin(a), y, k * cos(a)]
    },
    shine.gold,
    (i, j) => (gold && j > 18 ? 0.55 : 0.86 + 0.24 * (profile[j][2] ? abs(cos((i / around) * PI * 10)) : 0.5))
  )
  if (gold) {
    const ring = (y: number, r: number, w: number) =>
      f.path(
        tone.dark,
        Array.from({ length: 33 }, (_, i): P => {
          const a = (i / 32) * PI * 2
          return [r * sin(a), y, r * cos(a)]
        }),
        w,
        shine.gold
      )
    ring(0.133, 0.048, 0.0014)
    ring(0.168, 0.0503, 0.0014)
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) / 8) * PI * 2
      const r = 0.0505
      if (k & 1) pearl(f, r * sin(a), 0.1505, r * cos(a), 0.0062, k & 2 ? tone.ruby : 0x0d3a24, shine.gem)
      else
        dragon(f, 0.0125, (x, y) => {
          const b = a + x / r
          return [(r + 0.0012) * sin(b), 0.1505 + y, (r + 0.0012) * cos(b)]
        })
    }
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * PI * 2
      pearl(f, 0.0425 * sin(a), 0.0105, 0.0425 * cos(a), 0.0028)
    }
  } else {
    // A handle, a dent and the canteen's stamp.
    f.path(
      0xa0a2a3,
      Array.from({ length: 9 }, (_, i): P => {
        const a = (i / 8) * PI
        return [0.036 + 0.024 * sin(a), 0.048 + 0.028 * cos(a), 0]
      }),
      0.0028,
      shine.gold
    )
  }
  const mesh = finished(f, gold ? 'Cupa de aur' : 'Cană de aluminiu, inv. 0417', weave)
  if (!gold) (mesh.material as T.MeshStandardMaterial).name = 'Aluminiu'
  return mesh
}

/** Gripped at the origin, the blade along +Y and its edge towards +Z. */
export function sabre(weave?: T.Texture): T.Mesh {
  const f = new Forms()
  const long = 0.82
  const back = (t: number) => -0.012 - 0.085 * t * t + 0.035 * t
  const wide = (t: number) =>
    (0.033 - 0.006 * t + 0.004 * smooth(t, 0.66, 0.8)) * (1 - smooth(t, 0.86, 1) ** 1.4 * 0.97)
  for (const s of [-1, 1])
    f.patch(
      0xb9bcc0,
      3,
      20,
      (i, j) => {
        const t = j / 20,
          u = i / 3
        const thick = [0.0032, 0.0016, 0.0024, 0.0001][i] * (1 - 0.6 * t)
        return [s * thick, 0.075 + long * t, back(t) + wide(t) * u]
      },
      shine.gold,
      (i, j) => [0.8, 0.52, 0.95, 1.25][i] * (0.92 + 0.12 * grain(i, j))
    )
  // Cross-guard with drooping ends, wired grip and a bird's-head pommel.
  f.path(
    tone.gold,
    [
      [0, 0.062, -0.082],
      [0, 0.069, -0.045],
      [0, 0.071, 0],
      [0, 0.075, 0.045],
      [0, 0.084, 0.082],
    ],
    0.0062,
    shine.gold
  )
  for (const z of [-0.084, 0.084])
    f.ball(tone.gold, 0, z < 0 ? 0.061 : 0.085, z, 0.0098, 0.0098, 0.0098, 10, shine.gold)
  f.ball(tone.gold, 0, 0.072, 0.002, 0.012, 0.018, 0.019, 10, shine.gold)
  f.ball(tone.ruby, 0, 0.072, 0.002, 0.0145, 0.0062, 0.0062, 8, shine.gem)
  f.patch(
    0x1a0d0a,
    10,
    22,
    (i, j) => {
      const a = (i / 10) * PI * 2,
        t = j / 22
      const r = 0.0135 + 0.0014 * (j & 1) + 0.002 * sin(t * PI)
      return [r * 0.82 * cos(a), 0.062 - 0.125 * t, r * 1.12 * sin(a) - 0.014 * t * t]
    },
    shine.hide,
    (_, j) => (j & 1 ? 1.25 : 0.7)
  )
  f.ball(tone.gold, 0, -0.07, -0.02, 0.0145, 0.0155, 0.0215, 12, shine.gold)
  pearl(f, 0, -0.073, 0.002, 0.0062, tone.ruby, shine.gem)
  return finished(f, 'Sabia', weave)
}
/** For the left hip. The mouth is at the origin and it hangs along −Y. */
export function scabbard(weave?: T.Texture): T.Mesh {
  const f = new Forms()
  const at = (t: number) => 0.012 - 0.085 * t * t + 0.035 * t
  f.patch(
    0x4a0b10,
    10,
    16,
    (i, j) => {
      const a = (i / 10) * PI * 2,
        t = j / 16
      const r = (1 - 0.25 * t) * (t > 0.97 ? 0.4 : 1)
      return [0.0085 * r * cos(a), -0.86 * t, at(t) + 0.022 * r * sin(a)]
    },
    shine.hide
  )
  for (const t of [0.02, 0.2, 0.34, 0.93]) {
    const tall = t > 0.9 ? 0.05 : 0.02
    f.patch(
      tone.gold,
      10,
      1,
      (i, j) => {
        const a = (i / 10) * PI * 2,
          r = 1.13 * (1 - 0.25 * t)
        return [0.0095 * r * cos(a), -0.86 * t - tall * (j - 0.5), at(t) + 0.0225 * r * sin(a)]
      },
      shine.gold
    )
  }
  return finished(f, 'Teaca', weave)
}
/** A pine torch held at the origin, its head up +Y. The flame is the room's
 * business: it burns 0.36 m up. */
export function torch(weave?: T.Texture): T.Mesh {
  const f = new Forms()
  f.rod(0x2a170c, [0, -0.2, 0], [0, 0.27, 0], 0.0125, 8, 0.05, 0.0175)
  f.patch(
    0x120c08,
    12,
    7,
    (i, j) => {
      const a = (i / 12) * PI * 2,
        t = j / 7
      const r = 0.017 + 0.017 * sin(PI * min(1, 0.12 + 0.8 * t)) * (0.9 + 0.2 * grain(i % 12, j))
      return [r * cos(a), 0.235 + 0.12 * t, r * sin(a)]
    },
    0.05,
    (_, j) => 1 + (j & 1) * 0.6
  )
  for (const y of [0.245, 0.285, 0.325])
    f.path(0x3a3630, ring(0.0345 * sqrt(1 - ((y - 0.29) / 0.09) ** 2), y), 0.0018, 1.2)
  return finished(f, 'Făclie', weave)
}
const ring = (r: number, y: number) =>
  Array.from({ length: 13 }, (_, i): P => [r * cos((i / 12) * PI * 2), y, r * sin((i / 12) * PI * 2)])

/** The Order of the Dragon, `size` metres across, facing +Z. */
export function dragonEmblem(size = 0.5): T.Mesh {
  const f = new Forms()
  dragon(f, size * 0.36, (x, y) => [x, y - size * 0.1, 0])
  return finished(f, 'Ordinul Dragonului')
}

type Pen = CanvasRenderingContext2D
function sheet(w: number, h: number, draw: (c: Pen, w: number, h: number) => void, colour = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new T.CanvasTexture(c)
  if (colour) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
/** The same dragon with a pen, for cloth, stone and paint. */
export function penDragon(c: Pen, x: number, y: number, r: number, body: string, light: string, dark: string) {
  c.save()
  c.translate(x, y)
  const spine = (t: number) => {
    const a = -0.55 + t * PI * 1.93,
      k = r * (0.8 - 0.1 * t * t)
    return [k * sin(a), -k * cos(a)] as const
  }
  const thick = (t: number) => r * 0.19 * min(1, 0.55 + t * 3) * (1 - 0.86 * smooth(t, 0.55, 1))
  c.lineJoin = c.lineCap = 'round'
  // Wing first, behind the ring of the body.
  for (let k = 0; k < 5; k++) {
    const a = 0.15 + k * 0.28
    c.fillStyle = k & 1 ? body : light
    c.beginPath()
    c.moveTo(r * 0.3, r * 0.42)
    c.lineTo(r * (0.16 - 0.66 * sin(a)), r * (0.42 - 0.8 * cos(a)))
    c.lineTo(r * (0.2 - 0.46 * sin(a + 0.3)), r * (0.4 - 0.5 * cos(a + 0.3)))
    c.fill()
    c.strokeStyle = dark
    c.lineWidth = r * 0.018
    c.stroke()
  }
  for (const [grow, ink] of [
    [1.28, dark],
    [1, body],
    [0.5, light],
  ] as const) {
    c.fillStyle = ink
    c.beginPath()
    for (let i = 0; i <= 80; i++) {
      const t = i / 80,
        [px, py] = spine(t),
        l = Math.hypot(px, py),
        w = thick(t) * grow
      c.lineTo((px / l) * (l + w), (py / l) * (l + w))
    }
    for (let i = 80; i >= 0; i--) {
      const t = i / 80,
        [px, py] = spine(t),
        l = Math.hypot(px, py),
        w = thick(t) * (grow === 0.5 ? -0.1 : grow)
      c.lineTo((px / l) * (l - w), (py / l) * (l - w))
    }
    c.fill()
  }
  c.strokeStyle = dark
  c.lineWidth = r * 0.016
  for (let i = 2; i < 44; i++) {
    const t = i / 46,
      [px, py] = spine(t),
      l = Math.hypot(px, py),
      w = thick(t)
    c.beginPath()
    c.arc((px / l) * l, (py / l) * l, w * 0.86, Math.atan2(py, px) - 0.9, Math.atan2(py, px) + 0.9)
    c.stroke()
    if (i < 34 && i % 2) {
      c.fillStyle = body
      c.beginPath()
      const e = 0.05
      c.moveTo((px / l) * (l + w), (py / l) * (l + w))
      const [nx, ny] = spine(t + e / 2)
      c.lineTo((nx / l) * (l + w * 1.9), (ny / l) * (l + w * 1.9))
      const [mx, my] = spine(t + e)
      c.lineTo((mx / l) * (l + w), (my / l) * (l + w))
      c.fill()
      c.stroke()
    }
  }
  const [hx, hy] = spine(0)
  c.translate(hx, hy)
  c.scale(-1, 1)
  c.fillStyle = body
  c.beginPath()
  c.moveTo(-r * 0.2, -r * 0.1)
  c.quadraticCurveTo(r * 0.12, -r * 0.34, r * 0.52, -r * 0.08)
  c.lineTo(r * 0.16, -r * 0.02)
  c.lineTo(r * 0.42, r * 0.14)
  c.quadraticCurveTo(r * 0.1, r * 0.26, -r * 0.16, r * 0.12)
  c.fill()
  c.stroke()
  c.fillStyle = dark
  c.beginPath()
  c.arc(r * 0.1, -r * 0.14, r * 0.036, 0, PI * 2)
  c.fill()
  c.restore()
  // The cross it carries.
  c.fillStyle = light
  c.strokeStyle = dark
  for (const [a, b, w, h] of [
    [-0.055, -1.66, 0.11, 0.72],
    [-0.24, -1.4, 0.48, 0.12],
  ]) {
    c.fillRect(x + a * r, y + b * r, w * r, h * r)
    c.strokeRect(x + a * r, y + b * r, w * r, h * r)
  }
}

/** The dragon on cloth, crimson and gold, hung from its top edge at y = 0 and
 * faded where the smoke reaches. */
export function dragonBanner(width = 1, height = 1.5): T.Mesh {
  const g = new T.PlaneGeometry(width, height, 12, 18).translate(0, -height / 2, 0)
  const at = g.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i) / width,
      t = -at.getY(i) / height
    // Two tails, and folds that open towards the hem.
    const tail = 0.16 * height * smooth(t, 0.8, 1) * (1 - abs(1 - 4 * abs(x)) * 0.2) * (1 - min(1, abs(x) * 5))
    at.setXYZ(
      i,
      at.getX(i),
      at.getY(i) + tail,
      0.03 * sin(x * 15 + 1) * (0.35 + 0.65 * t) + 0.012 * sin(x * 31 + t * 3)
    )
  }
  g.computeVertexNormals()
  const map = sheet(384, 576, (c, w, h) => {
    c.fillStyle = '#5d0d13'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#b98a35'
    c.lineWidth = 7
    c.strokeRect(20, 20, w - 40, h - 40)
    c.lineWidth = 2
    c.strokeRect(32, 32, w - 64, h - 64)
    penDragon(c, w / 2, h * 0.53, w * 0.31, '#b98a35', '#e0b85c', '#3a1408')
    c.globalAlpha = 0.09
    for (let y = 0; y < h; y += 2) {
      c.fillStyle = grain(y, 3) > 0.5 ? '#000' : '#fff'
      c.fillRect(0, y, w, 1)
    }
    c.globalAlpha = 0.35
    const smoke = c.createLinearGradient(0, h, 0, h * 0.4)
    smoke.addColorStop(0, '#140806')
    smoke.addColorStop(1, 'rgba(20,8,6,0)')
    c.fillStyle = smoke
    c.fillRect(0, 0, w, h)
  })
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ map, roughness: 0.88, side: T.DoubleSide }))
  mesh.name = 'Stindardul Dragonului'
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** A slab in relief, 1.02 × 2.1 m and 0.2 m thick, head towards −Z. */
export function tombSlab(): T.Mesh {
  const w = 512,
    h = 1056
  const carve = (raised: string, ground: string, low: string) => (c: Pen) => {
    c.fillStyle = ground
    c.fillRect(0, 0, w, h)
    c.strokeStyle = raised
    c.lineWidth = 9
    c.strokeRect(14, 14, w - 28, h - 28)
    c.strokeRect(74, 74, w - 148, h - 148)
    c.fillStyle = raised
    c.font = '700 44px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const edge = (text: string, x: number, y: number, turn: number, room: number) => {
      c.save()
      c.translate(x, y)
      c.rotate(turn)
      c.fillText(text, 0, 2, room)
      c.restore()
    }
    edge('✝ IO VLAD VOIEVOD', w / 2, 45, 0, w - 130)
    edge('DOMN AL ȚĂRII ROMÂNEȘTI · FIUL LUI VLAD', w - 45, h / 2, PI / 2, h - 130)
    edge('A VEGHEAT · VEGHEAZĂ', w / 2, h - 45, PI, w - 130)
    edge('ANUL DE LA FACEREA LUMII 6970 · ȚEPEȘ', 45, h / 2, -PI / 2, h - 130)
    // A pointed arch, the dragon in it, shield, sword and cup.
    c.lineWidth = 12
    c.beginPath()
    c.moveTo(112, h - 112)
    c.lineTo(112, 330)
    c.quadraticCurveTo(116, 170, w / 2, 108)
    c.quadraticCurveTo(w - 116, 170, w - 112, 330)
    c.lineTo(w - 112, h - 112)
    c.stroke()
    penDragon(c, w / 2, 380, 104, raised, raised, low)
    c.fillStyle = raised
    c.beginPath()
    c.moveTo(w / 2 - 92, 560)
    c.lineTo(w / 2 + 92, 560)
    c.quadraticCurveTo(w / 2 + 96, 720, w / 2, 770)
    c.quadraticCurveTo(w / 2 - 96, 720, w / 2 - 92, 560)
    c.fill()
    c.fillStyle = low
    c.beginPath()
    c.ellipse(w / 2, 660, 34, 46, 0, 0, PI * 2)
    c.moveTo(w / 2, 660)
    c.fill()
    c.fillStyle = raised
    c.fillRect(w / 2 - 7, 780, 14, 150)
    c.fillRect(w / 2 - 58, 806, 116, 13)
    c.beginPath()
    c.ellipse(w / 2, 778, 14, 14, 0, 0, PI * 2)
    c.fill()
  }
  const wear = (c: Pen, strength: number) => {
    for (let i = 0; i < 2600; i++) {
      const s = 1 + 7 * grain(i, 1) ** 3
      c.fillStyle = grain(i, 2) > 0.5 ? `rgba(255,255,255,${strength})` : `rgba(0,0,0,${strength * 1.5})`
      c.beginPath()
      c.ellipse(grain(i, 3) * w, grain(i, 4) * h, s, s * lerp(0.5, 1, grain(i, 5)), i, 0, PI * 2)
      c.fill()
    }
    c.strokeStyle = `rgba(0,0,0,${strength * 5})`
    c.lineWidth = 2.4
    c.beginPath()
    let x = 90,
      y = 700
    c.moveTo(0, 690)
    while (x < w) {
      c.lineTo(x, y)
      x += 24 + 20 * grain(x, 1)
      y += 60 * (grain(x, 2) - 0.6)
    }
    c.stroke()
  }
  const map = sheet(w, h, (c) => {
    carve('#8d877b', '#5f5a51', '#3b3731')(c)
    wear(c, 0.05)
    // Lichen, and the shine of hands on the edge.
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(${120 + 40 * grain(i, 9)},${128 + 30 * grain(i, 8)},80,.09)`
      c.beginPath()
      c.arc(grain(i, 6) * w, grain(i, 7) * h, 8 + 34 * grain(i, 5), 0, PI * 2)
      c.fill()
    }
  })
  const rise = sheet(
    w,
    h,
    (c) => {
      c.filter = 'blur(1.4px)'
      carve('#d8d8d8', '#707070', '#383838')(c)
      c.filter = 'none'
      wear(c, 0.05)
    },
    false
  )
  const g = new T.BoxGeometry(1.02, 0.2, 2.1, 1, 1, 1).translate(0, 0.1, 0)
  // The sides and the bottom take a plain patch of the stone.
  const uv = g.getAttribute('uv'),
    normal = g.getAttribute('normal')
  for (let i = 0; i < uv.count; i++)
    if (normal.getY(i) < 0.5) uv.setXY(i, 0.17 + 0.02 * uv.getX(i), 0.3 + 0.1 * uv.getY(i))
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ map, bumpMap: rise, bumpScale: 7, roughness: 0.78 }))
  mesh.name = 'Lespedea voievodului'
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

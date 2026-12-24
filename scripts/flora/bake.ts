import * as T from 'three'
import { sheet, sprites, type Sprite } from '../../src/models/flora/atlas.ts'

/** Poses the photographed leaves as small three-dimensional twigs and renders
 * them flat. Two sheets come out: detail, hue variation, occlusion and
 * coverage; and the normal across the card. Runs in a browser. */
export type Specimens = {
  width: number
  height: number
  index: Record<string, [number, number, number, number][]>
}

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
type Random = () => number
const over = 4

export const channels = {
  vertex: `
    attribute vec2 tag; varying vec2 vUv; varying vec2 vTag; varying vec3 vN,vT,vB; varying float vZ;
    void main(){vUv=uv;vTag=tag;
      vec4 p=modelMatrix*vec4(position,1.);vZ=p.z;
      vN=normalize(mat3(modelMatrix)*normal);
      vec3 t=normalize(mat3(modelMatrix)*vec3(1.,0.,0.));
      vT=normalize(t-vN*dot(t,vN));vB=cross(vN,vT);
      gl_Position=projectionMatrix*viewMatrix*p;}`,
  detail: `
    varying vec2 vUv,vTag;varying float vZ;uniform sampler2D map;
    void main(){vec4 s=texture2D(map,vUv);
      float wood=step(vTag.x,0.),along=fract(vUv.y*7.3+vTag.y*3.1);
      if(vTag.x>1.5){gl_FragColor=vec4(.42+.16*along,.72,vZ,1.);return;}
      if(wood<.5&&s.a<.5)discard;
      gl_FragColor=wood>.5?vec4(.36+.2*along,.04,vZ,1.):vec4(s.r,.3+.7*clamp(vTag.y*.72+(s.g-.5)*.42+.14,0.,1.),vZ,1.);}`,
  normal: `
    varying vec2 vUv,vTag;varying vec3 vN,vT,vB;uniform sampler2D map,relief;
    void main(){vec4 s=texture2D(map,vUv);
      bool leaf=vTag.x>0.&&vTag.x<1.5;
      if(leaf&&s.a<.5)discard;
      vec3 n=leaf?texture2D(relief,vUv).xyz*2.-1.:vec3(0.,0.,1.);
      vec3 w=normalize(vT*n.x+vB*n.y+vN*n.z);
      if(!gl_FrontFacing)w=-w;
      gl_FragColor=vec4(w,1.);}`,
}

function studio(specimens: Specimens, color: T.Texture, relief: T.Texture) {
  const uniforms = { map: { value: color }, relief: { value: relief } }
  const make = (fragmentShader: string) =>
    new T.ShaderMaterial({ vertexShader: channels.vertex, fragmentShader, uniforms, side: T.DoubleSide })
  const materials = [make(channels.detail), make(channels.normal)]
  /** A specimen `length` tall with its foot at the origin, growing up Y and
   * facing Z. `bend` curls it away from the viewer, `fold` along the midrib. */
  function leaf(kind: string, r: Random, length: number, bend = 0.2, fold = 0.15, n = 4) {
    const list = specimens.index[kind].filter(([, , w, h]) => kind !== 'blade' || h > 2 * w)
    const [x, y, w, h] = list[Math.floor(r() * list.length) % list.length]
    const g = new T.PlaneGeometry(1, 1, 2, n)
    const p = g.getAttribute('position'),
      uv = g.getAttribute('uv')
    const tag = new Float32Array(p.count * 2)
    const mood = r()
    const flip = r() < 0.5 ? -1 : 1
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getY(i) + 0.5
      const a = bend * v
      p.setXYZ(
        i,
        u * flip * length * (w / h),
        length * v * Math.cos(a * 0.6),
        -length * v * Math.sin(a) - Math.abs(u) * fold * length * (w / h)
      )
      uv.setXY(i, (x + uv.getX(i) * w) / specimens.width, 1 - (y + (1 - uv.getY(i)) * h) / specimens.height)
      tag[2 * i] = 1
      tag[2 * i + 1] = mood
    }
    g.setAttribute('tag', new T.BufferAttribute(tag, 2))
    g.computeVertexNormals()
    if (flip < 0) {
      g.index!.array.reverse()
      g.computeVertexNormals()
    }
    return new T.Mesh(g, materials[0])
  }
  function stick(a: T.Vector3, b: T.Vector3, r0: number, r1: number, green = false) {
    const g = new T.CylinderGeometry(r1, r0, 1, 6, 1, true)
    const tag = new Float32Array(g.getAttribute('position').count * 2)
    // A tag of 2 is a solid stem in the colour of the leaves.
    if (green) tag.fill(2)
    g.setAttribute('tag', new T.BufferAttribute(tag, 2))
    const m = new T.Mesh(g, materials[0])
    m.position.copy(a).lerp(b, 0.5)
    m.scale.y = a.distanceTo(b)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    return m
  }
  return { leaf, stick, materials }
}
type Studio = ReturnType<typeof studio>
const v3 = (x: number, y: number, z = 0) => new T.Vector3(x, y, z)

/** A flat-topped broadleaf twig in a unit square: stem at the foot, side
 * shoots with alternate leaves, an uneven rim. */
function spray(
  s: Studio,
  r: Random,
  kind: string,
  o: { size: number; shoots: number; per: number; spread: number; droop?: number; gap?: number }
) {
  const g = new T.Group()
  const lean = (r() - 0.5) * 0.2
  const spine = (t: number) => v3(lean * t * t + 0.02 * Math.sin(t * 7), 0.02 + 0.84 * t, 0.05 * Math.sin(t * 5))
  for (let i = 0; i < 6; i++)
    g.add(s.stick(spine(i / 6), spine((i + 1) / 6), 0.0085 - i * 0.001, 0.0075 - i * 0.001))
  const dress = (from: T.Vector3, angle: number, reach: number, z: number, wood: boolean) => {
    const to = (q: number) =>
      from
        .clone()
        .add(v3(Math.sin(angle) * reach * q, Math.cos(angle) * reach * q - (o.droop ?? 0) * q * q * reach, z * q))
    if (wood) g.add(s.stick(from, to(0.95), 0.0042, 0.0024))
    const n = Math.max(2, Math.round((o.per * reach) / 0.3))
    for (let k = 0; k < n; k++) {
      if (r() < (o.gap ?? 0.06)) continue
      const q = Math.min(1, 0.12 + (0.88 * (k + 0.5 * r())) / (n - 1))
      const m = s.leaf(kind, r, o.size * (0.7 + 0.5 * r()), 0.15 + 0.5 * r(), 0.12 + 0.25 * r())
      m.position.copy(to(q))
      const turn = angle + (k % 2 ? 1 : -1) * (0.35 + 0.75 * r()) * (k === n - 1 ? 0.25 : 1)
      m.rotation.set((r() - 0.62) * 0.95, (r() - 0.5) * 1.2, -turn, 'ZYX')
      m.position.z += (r() - 0.5) * 0.12
      g.add(m)
    }
    return to
  }
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < o.shoots; i++) {
      const t = 0.06 + (0.92 * (i + 0.7 * r())) / o.shoots
      const side = (i + layer) % 2 ? 1 : -1
      const reach = (0.1 + o.spread * Math.sqrt(Math.sin(Math.PI * (0.1 + 0.8 * t)))) * (0.6 + 0.6 * r())
      const angle = side * (0.4 + 0.85 * r()) * (1.25 - 0.6 * t)
      const to = dress(spine(t).add(v3(0, 0, 0.04 - 0.11 * layer)), angle, reach, 0.12 * (r() - 0.4), !layer)
      if (reach > 0.2) dress(to(0.45), angle - side * (0.5 + 0.5 * r()), reach * 0.55, 0.05 * (r() - 0.5), false)
    }
  dress(spine(0.85), lean, 0.16, 0, false)
  // Fill the card without touching its edges.
  g.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(g)
  const fit = Math.min(0.97 / (box.max.x - box.min.x), 0.985 / box.max.y)
  g.scale.setScalar(fit)
  g.position.x = (-fit * (box.max.x + box.min.x)) / 2
  return g
}
/** One flat conifer bough in a 1 × 2 box, seen from above. */
function bough(s: Studio, r: Random, o: { pairs: number; reach: number; angle: number; size: number }) {
  const g = new T.Group()
  const spine = (t: number) => v3(0.035 * Math.sin(t * 4.2 + r() * 0.02), 0.01 + 1.72 * t, 0)
  for (let i = 0; i < 8; i++)
    g.add(s.stick(spine(i / 8), spine((i + 1) / 8), 0.016 - 0.0015 * i, 0.0145 - 0.0015 * i))
  for (let i = 0; i < o.pairs; i++)
    for (const side of [-1, 1]) {
      const t = 0.03 + (0.95 * (i + 0.5 * r())) / o.pairs
      const reach = o.reach * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.8 * t)), 0.6) * (0.78 + 0.35 * r())
      const angle = side * (o.angle + 0.25 * (r() - 0.5)) * (1.12 - 0.5 * t)
      const from = spine(t).add(v3(0, 0, -0.05))
      const dir = v3(Math.sin(angle), Math.cos(angle), -0.1 - 0.25 * r())
      g.add(s.stick(from, from.clone().addScaledVector(dir, reach * 0.8), 0.006, 0.0025))
      const n = Math.max(1, Math.round(reach / (o.size * 0.36)))
      for (let k = 0; k <= n; k++) {
        const m = s.leaf('twig', r, o.size * (0.78 + 0.4 * r()) * (1 - 0.16 * (k / n)), 0.15 + 0.3 * r(), 0.1)
        m.position.copy(from).addScaledVector(dir, (reach * 0.72 * k) / n)
        m.rotation.set(-0.12 - 0.35 * r(), (r() - 0.5) * 0.9, -angle - (r() - 0.5) * 0.7, 'ZYX')
        m.position.z += -0.03 + 0.05 * r()
        g.add(m)
      }
    }
  const tip = s.leaf('twig', r, o.size * 0.95, 0.1, 0.1)
  tip.position.copy(spine(0.9))
  g.add(tip)
  return g
}
function tuft(
  s: Studio,
  r: Random,
  o: {
    blades: number
    height: number
    wide: number
    bend: number
    seeds?: number
    turf?: number
    herbs?: string
    leaves?: number
  }
) {
  const g = new T.Group()
  for (let i = 0; i < (o.turf ?? 0); i++) {
    const m = s.leaf('turf', r, 0.14 + 0.16 * r(), 0.1, 0)
    m.position.set((r() - 0.5) * 0.62, -0.01, (r() - 0.5) * 0.3)
    m.rotation.y = (r() - 0.5) * 0.5
    g.add(m)
  }
  for (let i = 0; i < o.blades; i++) {
    const x = (r() + r() - 1) * o.wide * 0.5
    const m = s.leaf('blade', r, o.height * (0.5 + 0.5 * r()), 0.2 + r() * o.bend, 0.1, 7)
    m.scale.x = 0.55 + 0.4 * r()
    m.position.set(x, -0.012, (r() - 0.5) * 0.34)
    m.rotation.set(0, (r() - 0.5) * 2.4, -(x / o.wide) * 0.95 - (r() - 0.5) * 0.42, 'ZYX')
    g.add(m)
  }
  for (let i = 0; i < (o.seeds ?? 0); i++) {
    const x = (r() + r() - 1) * o.wide * 0.4,
      h = 0.45 + 0.24 * r(),
      lean = (x / o.wide) * 0.6 + (r() - 0.5) * 0.28
    const top = v3(x + Math.sin(lean) * h, Math.cos(lean) * h, (r() - 0.5) * 0.3)
    g.add(s.stick(v3(x, 0, top.z), top, 0.0035, 0.0022, true))
    const m = s.leaf('seed', r, 0.26 + 0.1 * r(), 0.25 + 0.4 * r(), 0)
    m.position.copy(top)
    m.position.y -= 0.02
    m.rotation.z = -lean * 1.3
    g.add(m)
  }
  for (let i = 0; i < (o.leaves ?? 0); i++) {
    const side = r() < 0.5 ? -1 : 1
    const lean = side * (0.2 + 0.95 * r()),
      h = 0.1 + 0.38 * r()
    const from = v3((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3)
    const top = from.clone().add(v3(Math.sin(lean) * h * 0.7, Math.cos(lean) * h, 0.12 * r()))
    g.add(s.stick(from, top, 0.005, 0.003, true))
    const m = s.leaf(o.herbs!, r, 0.17 + 0.13 * r(), 0.4 + 0.5 * r(), 0.25)
    m.position.copy(top)
    m.rotation.set(-0.2 - 0.6 * r(), (r() - 0.5) * 0.9, -lean * 1.35, 'ZYX')
    g.add(m)
  }
  g.scale.set(0.86, 1, 0.86)
  return g
}

const recipes: Record<Sprite, (s: Studio, r: Random, n: number) => T.Group> = {
  beech: (s, r) => spray(s, r, 'beech', { size: 0.1, shoots: 9, per: 7, spread: 0.27 }),
  birch: (s, r) => spray(s, r, 'birch', { size: 0.072, shoots: 9, per: 8, spread: 0.24, droop: 0.35, gap: 0.12 }),
  maple: (s, r) => spray(s, r, 'maple', { size: 0.18, shoots: 8, per: 5, spread: 0.24 }),
  oak: (s, r) => spray(s, r, 'oak', { size: 0.135, shoots: 9, per: 6, spread: 0.24 }),
  hazel: (s, r) => spray(s, r, 'hazel', { size: 0.15, shoots: 7, per: 5, spread: 0.24 }),
  dogwood: (s, r) => spray(s, r, 'dogwood', { size: 0.14, shoots: 7, per: 6, spread: 0.22 }),
  bramble: (s, r) => spray(s, r, 'bramble', { size: 0.15, shoots: 7, per: 5, spread: 0.24, droop: 0.2 }),
  spruce: (s, r) => bough(s, r, { pairs: 15, reach: 0.4, angle: 1.0, size: 0.3 }),
  fir: (s, r) => bough(s, r, { pairs: 19, reach: 0.42, angle: 1.12, size: 0.24 }),
  fern(s, r, n) {
    const g = new T.Group()
    const m = s.leaf('fern', () => [0.05, 0.85][n], 1.97, 0.1, 0.1)
    g.add(m)
    void r
    return g
  },
  fallen(s, r) {
    const g = new T.Group()
    for (let i = 0; i < 16; i++) {
      let first = true
      const m = s.leaf('fallen', () => (first ? ((first = false), (i + 0.5) / 16) : r()), 0.235, 0.1, 0.02)
      m.position.set(((i % 4) + 0.5) / 4 - 0.5, Math.floor(i / 4) / 4 + 0.007, 0)
      g.add(m)
    }
    return g
  },
  turf: (s, r) => tuft(s, r, { blades: 46, height: 0.34, wide: 0.8, bend: 1.3, turf: 16 }),
  meadow: (s, r, n) =>
    tuft(s, r, { blades: 72, height: n ? 0.72 : 0.6, wide: 0.6, bend: 1.4, turf: 9, seeds: n ? 5 : 0 }),
  straw: (s, r, n) =>
    tuft(s, r, { blades: n ? 58 : 38, height: 0.7, wide: 0.5, bend: 1.0, turf: 4, seeds: n ? 11 : 24 }),
  herb: (s, r, n) =>
    tuft(s, r, {
      blades: 14,
      height: 0.42,
      wide: 0.6,
      bend: 1.2,
      turf: 4,
      herbs: n ? 'dock' : 'nettle',
      leaves: n ? 15 : 38,
    }),
}

export type Plate = { width: number; height: number; color: Uint8ClampedArray; normal: Uint8ClampedArray }
export function plate(width: number, height: number): Plate {
  const color = new Uint8ClampedArray(width * height * 4),
    normal = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < normal.length; i += 4) normal.set([128, 128, 255, 255], i)
  return { width, height, color, normal }
}
/** Renders both channel sets of one scene, reduces them, and copies the
 * result to the plate. `ready` maps the mean channels to stored bytes. */
export function expose(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  materials: T.Material[],
  to: Plate,
  [px, py, w, h]: number[],
  shade: { reach: number; strength: number; depth: number }
) {
  const W = w * over,
    H = h * over
  const target = new T.WebGLRenderTarget(W, H, {
    type: T.FloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const read = (material: T.Material) => {
    scene.overrideMaterial = null
    scene.traverse((o) => {
      if (o instanceof T.Mesh)
        o.material = Array.isArray(o.userData.pair) ? o.userData.pair[materials.indexOf(material)] : material
    })
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    renderer.clear()
    renderer.render(scene, camera)
    const out = new Float32Array(W * H * 4)
    renderer.readRenderTargetPixels(target, 0, 0, W, H, out)
    return out
  }
  const a = read(materials[0]),
    b = read(materials[1])
  target.dispose()
  const mean = new Float32Array(w * h * 7)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 7
      let n = 0
      for (let j = 0; j < over; j++)
        for (let i = 0; i < over; i++) {
          const s = ((y * over + j) * W + x * over + i) * 4
          if (a[s + 3] < 0.5) continue
          n++
          for (let c = 0; c < 3; c++) {
            mean[k + c] += a[s + c]
            mean[k + 4 + c] += b[s + c]
          }
        }
      for (const c of [0, 1, 2, 4, 5, 6]) mean[k + c] /= n || 1
      mean[k + 3] = n / (over * over)
    }
  // Leaves standing in front of their neighbours' plane throw them in shade.
  const dim = new Float32Array(w * h).fill(1)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 7
      if (!mean[k + 3]) continue
      let cover = 0,
        total = 0
      for (let i = 0; i < 40; i++) {
        const q = Math.sqrt((i + 0.5) / 40) * shade.reach * w,
          t = i * 2.399963
        const u = Math.round(x + q * Math.cos(t)),
          v = Math.round(y + q * Math.sin(t))
        total++
        if (u < 0 || v < 0 || u >= w || v >= h) continue
        const o = (v * w + u) * 7
        if (mean[o + 3]) cover += T.MathUtils.clamp((mean[o + 2] - mean[k + 2]) / shade.depth, 0, 1) * mean[o + 3]
      }
      dim[y * w + x] = Math.pow(1 - cover / total, shade.strength)
    }
  const done = new Uint8Array(w * h)
  const put = (x: number, y: number, k: number, alpha: number, ao: number) => {
    const o = ((py + h - 1 - y) * to.width + px + x) * 4
    to.color.set([mean[k] * 255, mean[k + 1] * 255, ao * 255, alpha * 255], o)
    const l = Math.hypot(mean[k + 4], mean[k + 5], mean[k + 6]) || 1
    to.normal.set([127.5 + (127.5 * mean[k + 4]) / l, 127.5 + (127.5 * mean[k + 5]) / l, 255, 255], o)
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (mean[(y * w + x) * 7 + 3]) {
        put(x, y, (y * w + x) * 7, mean[(y * w + x) * 7 + 3], dim[y * w + x])
        done[y * w + x] = 1
      }
  // Carry colour out past the rim for filtering and the smaller mips.
  const from = new Int32Array(w * h).fill(-1)
  let edge: number[] = []
  for (let i = 0; i < w * h; i++) if (done[i]) ((from[i] = i), edge.push(i))
  while (edge.length) {
    const next: number[] = []
    for (const i of edge) {
      const x = i % w,
        y = (i / w) | 0
      for (const [u, v] of [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ]) {
        if (u < 0 || v < 0 || u >= w || v >= h || from[v * w + u] >= 0) continue
        from[v * w + u] = from[i]
        put(u, v, from[i] * 7, 0, dim[from[i]])
        next.push(v * w + u)
      }
    }
    edge = next
  }
  // Left and right edge of the coverage at nine heights, for tight cards.
  const rows: [number, number][] = []
  for (let i = 0; i < 8; i++) {
    let left = 1,
      right = 0
    for (let y = Math.floor((i / 8) * h); y < Math.ceil(((i + 1) / 8) * h); y++)
      for (let x = 0; x < w; x++)
        if (mean[(y * w + x) * 7 + 3] > 0.25) {
          left = Math.min(left, x / w)
          right = Math.max(right, (x + 1) / w)
        }
    rows.push([left, right])
  }
  return rows
}
export async function image(url: string) {
  const t = await new T.TextureLoader().loadAsync(url)
  t.anisotropy = 8
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  return t
}
export function encode(p: Plate, part: 'color' | 'normal') {
  // Raw bytes, because a canvas would lose the colour under clear pixels.
  let text = ''
  const data = p[part]
  for (let i = 0; i < data.length; i += 0x8000) text += String.fromCharCode(...data.subarray(i, i + 0x8000))
  return btoa(text)
}

export async function leaves(specimens: Specimens, color: string, relief: string) {
  const renderer = new T.WebGLRenderer({ antialias: false })
  const s = studio(specimens, await image(color), await image(relief))
  const out = plate(sheet.columns * sheet.cell, sheet.rows * sheet.cell)
  const outlines: Record<string, [number, number][][]> = {}
  for (const [name, cells] of Object.entries(sprites)) {
    outlines[name] = cells.map(([cx, cy, cw, ch], n) => {
      const scene = new T.Scene()
      const r = seeded(name.length * 971 + name.charCodeAt(1) * 31 + n * 7919)
      scene.add(recipes[name as Sprite](s, r, n))
      const camera = new T.OrthographicCamera(-cw / 2, cw / 2, ch, 0, -4, 4)
      scene.updateMatrixWorld()
      const c = sheet.cell
      return expose(renderer, scene, camera, s.materials, out, [cx * c, cy * c, cw * c, ch * c], {
        reach: 0.07 / cw,
        strength: 1.25,
        depth: 0.1,
      })
    })
  }
  renderer.dispose()
  return {
    width: out.width,
    height: out.height,
    color: encode(out, 'color'),
    normal: encode(out, 'normal'),
    outlines,
  }
}

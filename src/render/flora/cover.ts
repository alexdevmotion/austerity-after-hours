import * as T from 'three'
import { sheet, sprites, type Sprite } from '../../models/flora/atlas.ts'
import { grow, sequence } from '../../models/flora/grow.ts'
import { leavesOutline } from '../../models/flora/leaves-outline.ts'
import { kinds, variants } from '../../models/flora/species.ts'
import { Bank } from './bank.ts'
import {
  crowd,
  crowded,
  facing,
  growing,
  horizon,
  plot,
  sprig,
  type Cover,
  type Gaze,
  type Reach,
  type Sprig,
} from './placement.ts'
import { plantMaterial } from './shade.ts'

/** Three crossed cards, cut close around the blades. */
function tuft(sprite: Sprite, cell: number, wide: number) {
  const [cx, cy, cw, ch] = sprites[sprite][cell] as readonly number[]
  const rim = leavesOutline[sprite][cell]
  let top = 8
  while (rim[top - 1][0] >= rim[top - 1][1]) top--
  const span = (from: number, to: number) => {
    const rows = rim.slice(from, to).filter(([a, b]) => a < b)
    return [Math.min(...rows.map((r) => r[0])), Math.max(...rows.map((r) => r[1]))]
  }
  // Stay clear of the turf in the cell above, which bleeds in from afar.
  const crest = Math.min(top / 8, 0.93)
  const low = span(0, Math.ceil(top / 2)),
    high = span(Math.floor(top / 2), top)
  const p: number[] = [],
    n: number[] = [],
    g: number[] = [],
    uv: number[] = [],
    t: number[] = [],
    f: number[] = []
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI + 0.3,
      c = Math.cos(a),
      s = Math.sin(a),
      at = p.length / 3
    const off = (k - 1) * 0.11
    for (const [v, [l, r]] of [
      [0, low],
      [crest, high],
    ] as [number, number[]][])
      for (const u of [l, r]) {
        const x = (u - 0.5) * wide
        p.push(x * c - off * s, v, x * s + off * c)
        const out = new T.Vector3(x * c * 1.1 - s * 0.25, 1, x * s * 1.1 + c * 0.25).normalize()
        n.push(out.x, out.y, out.z)
        g.push(0, 1, 0)
        uv.push((cx + u * cw) / sheet.columns, 1 - (cy + (1 - v) * ch) / sheet.rows)
        t.push(1, v ? 1 : 0.42, (k + 0.5) / 3, v)
      }
    f.push(at, at + 1, at + 3, at, at + 3, at + 2)
  }
  return model(p, n, g, uv, t, f)
}
/** Fallen leaves lying about on a patch of ground. */
function litter(variant: number) {
  const r = sequence(variant * 7 + 40)
  const [cx, cy] = sprites.fallen[0]
  const p: number[] = [],
    n: number[] = [],
    g: number[] = [],
    uv: number[] = [],
    t: number[] = [],
    f: number[] = []
  for (let k = 0; k < 13; k++) {
    const a = r() * 6.28,
      d = Math.sqrt(r()) * 0.62,
      yaw = r() * 6.28,
      size = 0.055 + 0.045 * r()
    const lean = new T.Vector3((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7).normalize()
    const pick = Math.floor(r() * 16),
      at = p.length / 3,
      mood = r()
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const x = (u * 2 - 1) * size,
        z = (v * 2 - 1) * size
      const wx = x * Math.cos(yaw) - z * Math.sin(yaw),
        wz = x * Math.sin(yaw) + z * Math.cos(yaw)
      p.push(Math.cos(a) * d + wx, 0.022 - (lean.x * wx + lean.z * wz) * 0.8, Math.sin(a) * d + wz)
      n.push(lean.x, lean.y, lean.z)
      g.push(-Math.sin(yaw), 0, Math.cos(yaw))
      uv.push(
        (cx + ((pick % 4) + u) / 4) / sheet.columns,
        1 - (cy + (Math.floor(pick / 4) + (1 - v)) / 4) / sheet.rows
      )
      t.push(1, 0.85, mood, 0)
    }
    f.push(at, at + 2, at + 1, at, at + 3, at + 2)
  }
  return model(p, n, g, uv, t, f)
}
function model(p: number[], n: number[], g: number[], uv: number[], t: number[], f: number[]) {
  const geo = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['position', p, 3],
    ['normal', n, 3],
    ['grain', g, 3],
    ['uv', uv, 2],
    ['trait', t, 4],
  ] as [string, number[], number][])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
  geo.setIndex(f)
  return geo
}

/** Tone of each kind of blade from green to dry, linear RGB. */
const tones: Record<'turf' | 'meadow' | 'straw' | 'herb', [number[], number[], number[]]> = {
  turf: [
    [0.052, 0.088, 0.018],
    [0.088, 0.108, 0.034],
    [0.185, 0.155, 0.072],
  ],
  meadow: [
    [0.058, 0.1, 0.02],
    [0.11, 0.128, 0.04],
    [0.225, 0.185, 0.09],
  ],
  straw: [
    [0.12, 0.138, 0.05],
    [0.21, 0.185, 0.092],
    [0.315, 0.255, 0.142],
  ],
  herb: [
    [0.04, 0.082, 0.016],
    [0.085, 0.1, 0.022],
    [0.19, 0.12, 0.034],
  ],
}
/** Sprite, cell, height in metres and width of each tuft. */
const tufts: [keyof typeof tones, number, number, number][] = [
  ['turf', 0, 1.05, 1.1],
  ['meadow', 0, 0.98, 1.05],
  ['meadow', 1, 1.02, 0.95],
  ['straw', 0, 1.12, 1],
  ['straw', 1, 1.16, 1],
  ['herb', 0, 0.85, 0.95],
  ['herb', 1, 0.9, 0.95],
]
const fern = kinds.indexOf('fern')
const vertex = (what: 'blades' | 'fern' | 'litter') => ({
  head: `
attribute vec4 spot,form,grain,trait;
uniform vec3 tone[3];
uniform vec2 walker;
`,
  place: `
 float d=distance(eye,spot.xyz);
 float grown=1.-smoothstep(form.y*.72,form.y,d);
 float turnC=cos(spot.w),turnS=sin(spot.w);
 mat3 yaw=mat3(turnC,0.,-turnS,0.,1.,0.,turnS,0.,turnC);
 float seed=fract(sin(dot(spot.xz,vec2(12.9898,78.233)))*43758.5453);
 vec3 worldPoint=yaw*(position*form.x*vec3(1.,grown,1.));
 vec3 worldNormal=yaw*normal.xyz;
 vLeaf=uv;
 vBark=vec4(.1,.08,.055,1.);
 vCard=trait;
 vFade=vec2(step(.001,grown),0.);
 vGrain=normalMatrix*(yaw*grain.xyz);
 ${
   what === 'litter'
     ? `
 worldPoint*=grown;
 worldPoint.y+=dot(worldPoint.xz,form.zw);
 worldNormal=normalize(worldNormal-vec3(form.z,0.,form.w));
 worldPoint+=spot.xyz;
 float own=fract(seed*17.3+trait.z*3.7);
 // Gold and rust on top of last week's brown.
 vec3 fallen=own<.4?mix(vec3(.1,.055,.026),vec3(.19,.095,.034),own*2.5):own<.8?mix(vec3(.24,.115,.03),vec3(.36,.21,.045),own*2.5-1.):mix(vec3(.3,.09,.025),vec3(.4,.27,.05),own*5.-4.);
 vCool=fallen*.8;vWarm=fallen*1.2;
 vCard.w=.35;`
     : what === 'fern'
       ? `
 worldPoint=blow(worldPoint+spot.xyz,spot.xyz,.9*form.x,trait.w*.8);
 vCool=autumn(${fern},form.z-.12);vWarm=autumn(${fern},form.z+.2);
 vCard.w=.9;`
       : `
 // Short plants bend as one, with the tips ahead of the roots.
 vec2 w=spot.xz*.11;
 float gust=sin(clock*1.25+w.x*3.+w.y)*.6+sin(clock*2.3+w.y*4.1+seed*2.)*.4;
 worldPoint.xz+=vec2(1.,.5)*trait.w*form.x*(.05+.075*gust)*grown;
 vec2 away=spot.xz+worldPoint.xz-walker;
 float trodden=(1.-smoothstep(.2,.85,length(away)))*trait.w;
 worldPoint.xz+=away*.5*trodden;worldPoint.y*=1.-.45*trodden;
 worldPoint+=spot.xyz;
 float t=clamp(form.z+(seed-.5)*.45,0.,1.)*2.;
 vec3 tint=t<1.?mix(tone[0],tone[1],t):mix(tone[1],tone[2],t-1.);
 tint*=.85+.35*fract(seed*7.7);
 vCool=tint*.78;vWarm=tint*vec3(1.3,1.18,1.05);
 vCard.w=.8;
 // From afar the dark roots would show as dots on the slope.
 vCard.y=mix(trait.y,.88,smoothstep(16.,55.,d));`
 }
`,
})

interface Plot {
  i: number
  j: number
  /** Places looked at so far, best rank first, and what was found there. */
  known: number
  size: number
  data: Float32Array
  what: Uint8Array
  y: number
}
interface Kit {
  blades: T.BufferGeometry[]
  paint: T.Material[]
}
let shared: Kit | undefined
function kit(): Kit {
  if (shared) return shared
  const blades = tufts.map(([s, c, , wide]) => tuft(s, c, wide))
  const paint = tufts.map(([s]) =>
    plantMaterial(
      'cover',
      vertex('blades'),
      { tone: { value: tones[s].map((c) => new T.Vector3(...(c as [number, number, number]))) } },
      'blades'
    )
  )
  for (let v = 0; v < variants; v++) {
    blades.push(grow('fern', v, false))
    paint.push(v ? paint[tufts.length] : plantMaterial('cover', vertex('fern'), {}, 'fern', 0, 0.58))
  }
  for (let v = 0; v < 2; v++) {
    blades.push(litter(v))
    paint.push(v ? paint[tufts.length + variants] : plantMaterial('cover', vertex('litter'), {}, 'litter', 0.2))
  }
  return (shared = { blades, paint })
}

/** The carpet around the camera. Plots are sampled once, a few places per
 * frame, and kept until they fall behind. */
export function carpet(
  root: T.Object3D,
  ground: (x: number, z: number) => number,
  cover: (x: number, z: number) => Cover | undefined
) {
  const { blades, paint } = kit()
  const banks = blades.map((g, i) => new Bank(g, paint[i], 'Undergrowth'))
  for (const b of banks) root.add(b.mesh)
  const plots = new Map<number, Plot>()
  const spare: Plot[] = []
  const id = (i: number, j: number) => (i + 32768) * 65536 + j + 32768
  const last = { x: Infinity, y: 0, z: 0, dx: 0, dy: 0, dz: 0, reach: undefined as Reach | undefined }
  const place = {} as Sprig
  let pending = true

  const open = (i: number, j: number): Plot => {
    const p = spare.pop() ?? {
      i,
      j,
      known: 0,
      size: 0,
      data: new Float32Array(crowd * 8),
      what: new Uint8Array(crowd),
      y: 0,
    }
    p.i = i
    p.j = j
    p.known = p.size = 0
    p.y = ground((i + 0.5) * plot, (j + 0.5) * plot)
    return p
  }
  const survey = (p: Plot, upto: number) => {
    for (; p.known < upto; p.known++) {
      const s = sprig(p.i, p.j, p.known, place)
      const c = cover(s.x, s.z)
      const found = c && growing(c, s)
      if (!found) continue
      const o = p.size * 8,
        d = p.data
      d[o] = s.x
      d[o + 1] = ground(s.x, s.z)
      d[o + 2] = s.z
      d[o + 3] = s.yaw
      d[o + 5] = s.rank
      if (found.what === 'litter') {
        p.what[p.size] = tufts.length + variants + (s.yaw > Math.PI ? 1 : 0)
        d[o + 4] = 0.9 + 0.5 * s.size
        d[o + 6] = (ground(s.x + 0.5, s.z) - ground(s.x - 0.5, s.z)) * 1
        d[o + 7] = (ground(s.x, s.z + 0.5) - ground(s.x, s.z - 0.5)) * 1
      } else {
        const k = found.what === 'fern' ? tufts.length + (s.yaw > Math.PI ? 1 : 0) : found.tuft
        p.what[p.size] = k
        d[o + 1] -= 0.03
        d[o + 4] = found.tall * (found.what === 'fern' ? 1 : tufts[k][2])
        d[o + 6] = c.turn
        d[o + 7] = 0
      }
      p.size++
    }
  }
  return (gaze: Gaze, reach: Reach) => {
    const leap = Math.hypot(gaze.x - last.x, gaze.z - last.z)
    const moved = leap + Math.abs(gaze.y - last.y) > 0.6
    const turned = gaze.dx * last.dx + gaze.dy * last.dy + gaze.dz * last.dz < 0.9993
    if (!moved && !turned && last.reach === reach && !pending) return
    Object.assign(last, gaze, { reach })
    const span = Math.ceil(reach.cover / plot),
      ci = Math.floor(gaze.x / plot),
      cj = Math.floor(gaze.z / plot)
    for (const [key, p] of plots)
      if (Math.max(Math.abs(p.i - ci), Math.abs(p.j - cj)) > span + 3) {
        plots.delete(key)
        spare.push(p)
      }
    for (const b of banks) b.count = 0
    // Places looked at in this frame. More after a jump, when all is new.
    let budget = leap > 12 ? 9000 : 700
    pending = false
    // Rings outwards, so the ground at the feet is planted first.
    for (let ring = 0; ring <= span; ring++)
      for (let k = 0; k < Math.max(1, ring * 8); k++) {
        const side = Math.floor(k / Math.max(1, ring * 2)),
          along = (k % Math.max(1, ring * 2)) - ring
        const i = ci + [along, ring, -along, -ring][side],
          j = cj + [-ring, along, ring, -along][side]
        const x = (i + 0.5) * plot,
          z = (j + 0.5) * plot
        const flat = Math.hypot(x - gaze.x, z - gaze.z) - plot * 0.75
        if (flat > reach.cover) continue
        let p = plots.get(id(i, j))
        const near = Math.max(0, p ? Math.hypot(flat, Math.max(0, Math.abs(p.y - gaze.y) - 4)) : flat)
        if (near > reach.cover || !facing(gaze, x, p ? p.y + 0.4 : gaze.y - 1, z, p ? 3.4 : 9)) continue
        const want = crowded(reach, near)
        if (!p || p.known < want) {
          if (budget <= 0) {
            pending = true
            if (!p) continue
          } else {
            if (!p) plots.set(id(i, j), (p = open(i, j)))
            budget -= want - p.known
            survey(p, want)
          }
        }
        for (let n = 0; n < p.size; n++) {
          const o = n * 8
          const until = horizon(reach, p.data[o + 5])
          if (until < near) break
          banks[p.what[n]].push(p.data, o, until)
        }
      }
    for (const b of banks) b.show()
  }
}

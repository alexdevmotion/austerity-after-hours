import * as T from 'three'
import { borgoBedrock, lake, lakeDepth, stream } from '../../borgo/terrain.ts'
import type { Palette } from './paint.ts'

/** Lacul Colibița and the brook that feeds it. One opaque material: the
 * film decides what it mirrors, foam where the brook runs steep. */
export function waters(root: T.Group, palette: Palette) {
  const water = palette.paint('Colibița', {
    maps: palette.photo('rubble', 'diff'),
    pars: '',
    // Metres into the lake or across the brook, metres downstream, share of
    // white water, and 1 on the brook.
    vertex: 'attribute vec4 flow;varying vec4 vFlow;\n|vFlow=flow;',
    body: `
 vec2 p=vLand.xz;float brook=vFlow.w,depth=max(0.,mix(vFlow.x,(3.4-abs(vFlow.x))*.26,brook));
 float swell=blot(p*.23+vec2(clock*.5,clock*.21)),chop=blot(spin(p)*.61-vec2(clock*.7,0.));
 vec2 run=vec2(vFlow.x*2.1,vFlow.y*.62-clock*(1.7+3.*vFlow.z));
 float rush=blot(run*2.3)*.5+blot(run*vec2(7.,3.)+4.)*.5;
 vec3 bed=texture2D(rubble_diff,(brook>.5?vec2(vFlow.x,vFlow.y):p)/2.4+.02*(swell-.5)).rgb;
 float shallow=exp(-depth*mix(.42,.9,brook));
 vec3 deep=mix(vec3(.021,.04,.031),vec3(.035,.062,.044),swell);
 diffuseColor.rgb=mix(deep,bed*vec3(.3,.34,.24),shallow*.85);
 float foam=smoothstep(.66-.2*vFlow.z,.84-.12*vFlow.z,rush)*smoothstep(.0,.25,vFlow.z+.12);
 float rim=(1.-smoothstep(.05,.5,depth+.5*(chop-.5)))*(.25+.4*brook);
 foam=max(foam,rim*smoothstep(.4,.6,chop));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.43,.41)*(.7+.6*rush),foam*mix(1.,.86,brook));
 float breeze=1.-.7*smoothstep(30.,160.,range);
 bump=vec3(swell-.5+(blot(p*1.7+clock*.4)-.5)*.6,0.,chop-.5)*mix(.09,.5,brook)*breeze;
 film=(1.-foam)*(brook>.5?.62:.96);ripple=rain*.7;`,
    mirror: 'film*(brook>.5?.5:1.)',
  })
  water.side = T.DoubleSide

  function mesh(name: string, xyz: number[], flow: number[], faces: number[]) {
    const geo = new T.BufferGeometry()
    geo.setIndex(faces)
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('flow', new T.Float32BufferAttribute(flow, 4))
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, water)
    m.name = name
    m.receiveShadow = true
    root.add(m)
  }

  const step = 4,
    n = 58
  const ids = new Map<number, number>(),
    xyz: number[] = [],
    flow: number[] = [],
    faces: number[] = []
  const node = (i: number, j: number) => {
    const key = i + j * 999
    const old = ids.get(key)
    if (old !== undefined) return old
    const x = lake.x + (i - n / 2) * step,
      z = lake.z + (j - n / 2) * step
    xyz.push(x, lake.y, z)
    flow.push(lakeDepth(x, z) * 0.34, 0, 0, 0)
    ids.set(key, ids.size)
    return ids.size - 1
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = lake.x + (i + 0.5 - n / 2) * step,
        z = lake.z + (j + 0.5 - n / 2) * step
      if (lakeDepth(x, z) < -6) continue
      const a = node(i, j),
        b = node(i, j + 1),
        c = node(i + 1, j + 1),
        d = node(i + 1, j)
      faces.push(a, b, c, a, c, d)
    }
  mesh('Lacul Colibița', xyz, flow, faces)

  const points: number[] = [],
    currents: number[] = [],
    strips: number[] = []
  const across = [-3.7, -1.7, 0, 1.7, 3.7]
  const stations = Math.floor((stream.length - 6) / 2)
  // The brook fills whatever bed the survey left it, and never runs uphill.
  const level: number[] = []
  const bed = (s: number, u: number) => {
    const p = stream.at(s, u)
    return borgoBedrock(p.x, p.z)
  }
  for (let row = 0; row < stations; row++) {
    const s = row * 2
    const low = Math.min(bed(s, -1.9), bed(s, 0), bed(s, 1.9)) + 0.45
    level.push(Math.max(lake.y - 0.1, Math.min(stream.at(s).y, low, level[row - 1] ?? 99)))
  }
  for (let row = 0; row < stations; row++) {
    const s = row * 2
    const steep = Math.min(
      1,
      Math.max(0, (level[Math.max(0, row - 1)] - level[Math.min(row + 1, stations - 1)]) / 4 - 0.1) * 1.9
    )
    across.forEach((u, i) => {
      const p = stream.at(s, u)
      // Steep water bulges over the rock instead of lying in a channel.
      const crown = i === 2 ? 0.1 : i % 2 ? 0.05 : -0.05
      const y = level[row] + crown * (0.4 + 2.6 * steep)
      points.push(p.x, i % 4 ? y : Math.min(y, bed(s, u) + 0.05), p.z)
      currents.push(u, s, steep, 1)
      if (!row || !i) return
      const k = row * across.length + i
      strips.push(k - across.length - 1, k - across.length, k - 1, k - across.length, k, k - 1)
    })
  }
  mesh('Pârâul Colibița', points, currents, strips)
}

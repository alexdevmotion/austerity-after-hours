import * as T from 'three'
import { Forms, type P } from '../forms.ts'
import { regalia, worn } from './vlad-cloth.ts'
import { cast, pearl, shine, tone } from './vlad-cap.ts'
import { follow, girth, relief } from './vlad-form.ts'
import { dents, dress, turnNoise, turnSeam, type Looks } from './vlad-skin.ts'

const { sin, cos, PI, min, max, hypot, sqrt, abs } = Math
const { smoothstep: smooth, clamp } = T.MathUtils

/** A shawl of sable from the nape over both shoulders to the belt, in metres
 * in the actor's frame at rest: ahead is +Z. Drawn as shells of hair. */
export function sable(looks: Looks, quality = 1) {
  const inner = new T.CatmullRomCurve3(
    [
      [0, 1.488, -0.07],
      [0.056, 1.484, -0.052],
      [0.088, 1.47, 0.0],
      [0.082, 1.447, 0.055],
      [0.053, 1.392, 0.1],
      [0.028, 1.3, 0.125],
      [0.016, 1.2, 0.127],
      [0.012, 1.1, 0.122],
    ].map((p) => new T.Vector3(...p))
  )
  const outer = new T.CatmullRomCurve3(
    [
      [0, 1.395, -0.178],
      [0.115, 1.397, -0.152],
      [0.222, 1.38, -0.05],
      [0.222, 1.37, 0.05],
      [0.16, 1.33, 0.12],
      [0.112, 1.245, 0.136],
      [0.086, 1.17, 0.13],
      [0.068, 1.095, 0.122],
    ].map((p) => new T.Vector3(...p))
  )
  const long = 56,
    broad = 7,
    layers = quality ? 11 : 7
  const xyz: number[] = [],
    uv: number[] = [],
    shell: number[] = [],
    index: number[] = []
  const a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3()
  const base: T.Vector3[] = [],
    out: T.Vector3[] = []
  for (let i = 0; i <= long; i++) {
    const u = (i / long) * 2 - 1,
      side = u < 0 ? -1 : 1
    inner.getPoint(abs(u), a)
    outer.getPoint(abs(u), b)
    a.x *= side
    b.x *= side
    n.set((a.x + b.x) * 1.6, 0.16 * (1 - smooth(abs(u), 0.45, 0.75)), (a.z + b.z) * 0.9 + 0.02).normalize()
    if (abs(u) > 0.5) n.lerp(new T.Vector3(side * 0.25, 0.1, 1), smooth(abs(u), 0.5, 0.72)).normalize()
    for (let j = 0; j <= broad; j++) {
      const w = j / broad
      const bulge = 0.026 * sqrt(max(0, sin(PI * w)))
      base.push(a.clone().lerp(b, w).addScaledVector(n, bulge))
      const spread = (w - 0.5) * 1.5
      out.push(n.clone().addScaledVector(b.clone().sub(a).normalize(), spread).normalize())
    }
  }
  for (let l = 0; l < layers; l++)
    for (let i = 0; i <= long; i++)
      for (let j = 0; j <= broad; j++) {
        const k = i * (broad + 1) + j,
          t = l / (layers - 1)
        const p = base[k],
          d = out[k]
        const hair = 0.021 * (0.35 + 0.65 * sqrt(max(0, sin(PI * (0.06 + (0.88 * j) / broad)))))
        // The coat lies downwards.
        xyz.push(p.x + d.x * hair * t, p.y + (d.y - 0.42 * t) * hair * t, p.z + d.z * hair * t)
        uv.push((i / long) * 1.25, (j / broad) * 0.13)
        shell.push(t)
        if (i && j) {
          const m = l * (long + 1) * (broad + 1) + k,
            up = m - broad - 1
          index.push(up - 1, up, m, up - 1, m, m - 1)
        }
      }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('shell', new T.Float32BufferAttribute(shell, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  const m = new T.MeshStandardMaterial({ roughness: 0.82, side: T.DoubleSide })
  m.name = 'Samur'
  m.onBeforeCompile = (s) => {
    s.uniforms.uWar = looks.uWar
    s.vertexShader =
      'attribute float shell;varying float vShell;varying vec2 vFur;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShell=shell;vFur=uv;')
    s.fragmentShader =
      'varying float vShell;varying vec2 vFur;uniform float uWar;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec2 q=vFur*vec2(620.,520.);
 q+=vec2(turnGrain(vec3(vFur*60.,1.)),turnGrain(vec3(vFur*60.,7.)))*3.2*vShell;
 vec2 c=floor(q);float tuft=turnGrain(vec3(vFur*vec2(95.,60.),2.));
 float tall=turnHash(vec3(c,3.))*.75+.4*tuft;
 float far=smoothstep(.35,1.4,length(fwidth(q)));
 float gone=mix(vShell-tall,vShell-.55-.5*tuft,far);
 if(vShell>.01&&gone>0.)discard;
 float hue=turnHash(vec3(c,9.));
 vec3 fur=mix(vec3(.009,.005,.0035),mix(vec3(.05,.024,.012),vec3(.115,.063,.034),hue*hue),vShell*vShell);
 fur=mix(fur,fur*vec3(.6,.62,.66),uWar);
 diffuseColor.rgb=fur*(.55+.75*tuft);`
        )
        .replace(
          '#include <opaque_fragment>',
          `float edge=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.);
 outgoingLight+=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*edge*1.6*vShell;
 #include <opaque_fragment>`
        )
  }
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Guler de samur'
  return worn(mesh, looks, 'vlad')
}

/** What is sewn and buckled on the chest, laid on the cloth of the body in its
 * bind pose and bent with it: buttons and loops, a belt of gold plates and
 * the dragon on its chain. For 1462 a plain belt, a baldric and a clasp. */
export function trimmings(near: T.SkinnedMesh, weave: T.Texture, looks: Looks, war: boolean) {
  const { uv1, position } = near.geometry.attributes
  const cloth = (i: number) => uv1.getX(i) > 0.4 && abs(position.getX(i)) < 0.24 && position.getY(i) > -0.2
  const box = { x: 0.26, y0: -0.16, y1: 0.72, cell: 0.005, z: 0.02 }
  const ahead = relief(near.geometry, position.array, new T.Matrix4(), box, cloth)
  const round = girth(near.geometry, cloth)
  const f = new Forms()
  const on = (x: number, y: number, off = 0.004): P => [x, y, ahead(x, y) + off]
  /** Round the trunk, `off` proud of the cloth. */
  const hoop = (a: number, y: number, off: number): P => {
    const r = (round(a, y) * 2 + round(a - 0.2, y) + round(a + 0.2, y)) / 4 + off
    return [r * sin(a), y, r * cos(a) - 0.05]
  }
  const belt = 0.085
  let order: T.Sphere | undefined
  if (war) {
    const strap = (i: number, j: number) => hoop((i / 40) * PI * 2, belt - 0.021 + 0.042 * j, 0.016)
    f.patch(0x1c0f08, 40, 1, strap, shine.hide)
    const [, , z] = hoop(0, belt, 0.019)
    f.ball(0x8f8a80, 0, belt, z, 0.027, 0.027, 0.006, 14, shine.gold)
    f.ball(0x2a1a10, 0, belt, z + 0.004, 0.015, 0.015, 0.005, 12, shine.hide)
    // The baldric, right shoulder to left hip.
    f.patch(
      0x21120a,
      1,
      22,
      (i, j) => {
        const t = j / 22,
          x = -0.135 + 0.285 * t,
          y = 0.6 - 0.5 * t
        return on(x + (i - 0.5) * 0.034, y + (i - 0.5) * 0.026, 0.007)
      },
      shine.hide
    )
    for (let k = 0; k < 7; k++) {
      const t = (k + 0.5) / 7
      const [x, y, z] = on(-0.135 + 0.285 * t, 0.6 - 0.5 * t, 0.009)
      pearl(f, x, y, z, 0.006, 0xa09a8c, shine.gold)
    }
  } else {
    // Gold braid down both edges and a loop at every button.
    for (const s of [-1, 1])
      f.path(
        tone.gold,
        Array.from({ length: 22 }, (_, i) => on(s * 0.0105, 0.6 - (0.5 * i) / 21, 0.003)),
        0.0021,
        shine.gold
      )
    for (let k = 0; k < 11; k++) {
      const y = 0.585 - k * 0.0455
      const wide = 0.052 - 0.0012 * k
      for (const s of [-1, 1]) {
        f.path(
          tone.gold,
          Array.from({ length: 7 }, (_, i) => {
            const t = i / 6
            return on(s * (0.011 + wide * t), y + 0.004 * sin(t * PI), 0.0032)
          }),
          0.0026,
          shine.gold
        )
        const [x, yy, z] = on(s * (0.014 + wide), y, 0.004)
        pearl(f, x, yy, z, 0.0055, tone.gold, shine.gold)
      }
      const [x, yy, z] = on(0, y, 0.0075)
      f.ball(tone.gold, x, yy, z, 0.0105, 0.0105, 0.0075, 10, shine.gold)
      pearl(f, x, yy, z + 0.0068, 0.0032, k % 2 ? tone.pearl : tone.ruby, shine.gem)
    }
    // Eighteen plates on red leather.
    f.patch(0x3c0a0c, 48, 1, (i, j) => hoop((i / 48) * PI * 2, belt - 0.024 + 0.048 * j, 0.016), shine.hide)
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * PI * 2
      const corner = (da: number, dy: number, off: number) => hoop(a + da, belt + dy, off)
      const half = 0.135,
        high = 0.021
      f.patch(
        k ? tone.dark : tone.gold,
        4,
        4,
        (i, j) => {
          const u = i / 2 - 1,
            w = j / 2 - 1
          return corner(u * half, w * high * (k ? 1 : 1.35), 0.0185 + 0.005 * (1 - max(abs(u), abs(w)) ** 3))
        },
        shine.gold,
        (i, j) => (i % 4 && j % 4 ? 1.15 : 0.7)
      )
      const [x, y, z] = corner(0, 0, 0.0245)
      pearl(f, x, y, z, k ? 0.0058 : 0.0098, k % 2 ? tone.pearl : tone.ruby, shine.gem)
    }
    // The Order hangs from a chain of small links.
    // It lies over the fur.
    const chain = (s: number) => (t: number) =>
      on(
        s * (0.062 + 0.05 * sin(PI * t ** 0.8) - 0.054 * t),
        0.6 - 0.2 * sin((t * PI) / 2),
        0.012 + 0.043 * smooth(t, 0.05, 0.35)
      )
    for (const s of [-1, 1]) {
      const c = chain(s)
      for (let i = 0; i < 17; i++) {
        const p = c(i / 16)
        pearl(
          f,
          p[0],
          p[1],
          p[2],
          i % 4 ? 0.0036 : 0.0058,
          i % 4 ? tone.gold : tone.ruby,
          i % 4 ? shine.gold : shine.gem
        )
      }
    }
    const [, y, z] = on(0, 0.352, 0.05)
    // The bind pose is slimmer than he is tall.
    medallion(f, 0.038, (x, h) => [x * 1.19, y + h, z + 0.12 * h])
    order = new T.Sphere(new T.Vector3(0, y, z), 0.058)
  }
  const g = cast(f)
  follow(g, near.geometry, cloth, order)
  const mesh = new T.SkinnedMesh(g, regalia(weave))
  mesh.name = war ? 'Curelărie' : 'Ceaprazuri și brâu'
  mesh.bind(near.skeleton, near.bindMatrix)
  mesh.boundingSphere = near.boundingSphere
  return worn(mesh, looks, 'vlad')
}

/** The dragon in relief on dark enamel, in a gold rim. */
export function medallion(f: Forms, r: number, at: (x: number, y: number) => P) {
  const n = 28
  const disc = (i: number, k: number, up: number): P => {
    const a = (i / n) * PI * 2
    const p = at(r * k * sin(a), r * k * cos(a))
    return [p[0], p[1], p[2] + r * up]
  }
  f.patch(0x0c1a16, n, 1, (i, j) => disc(i, j ? 0.02 : 1.02, 0.02), shine.gem)
  f.patch(tone.gold, n, 4, (i, j) => disc(i, 1.22 - 0.06 * j, [-0.16, 0.08, 0.16, 0.12, 0][j]), shine.gold)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2
    const [x, y, z] = at(r * 1.1 * sin(a), r * 1.1 * cos(a))
    pearl(f, x, y, z + r * 0.16, r * 0.062, i % 4 ? tone.gold : tone.ruby, i % 4 ? shine.gold : shine.gem)
  }
  dragon(f, r * 0.94, at, tone.gold, false)
}
/** The Order of the Dragon: a dragon curled into a ring, its tail about its
 * own neck, under a cross. `r` is its radius. */
export function dragon(
  f: Forms,
  r: number,
  at: (x: number, y: number) => P,
  colour: number = tone.gold,
  cross = true
) {
  const spine = (t: number) => {
    const a = -0.55 + t * PI * 1.93,
      k = r * (0.8 - 0.1 * t * t)
    return [k * sin(a), k * cos(a)] as const
  }
  const n = 34
  const thick = (t: number) => r * 0.155 * min(1, 0.75 + t * 3) * (1 - 0.72 * smooth(t, 0.8, 1))
  // A round, scaled body.
  f.patch(
    colour,
    n,
    6,
    (i, j) => {
      const t = i / n,
        [x, y] = spine(t),
        [x1, y1] = spine(t + 0.01)
      const l = hypot(x1 - x, y1 - y),
        w = thick(t),
        a = (j / 6) * PI
      const u = cos(a) * w,
        up = sin(a) * w * 0.9
      const p = at(x - ((y1 - y) / l) * u, y + ((x1 - x) / l) * u)
      return [p[0], p[1], p[2] + up]
    },
    shine.gold,
    (i) => (i & 1 ? 0.72 : 1.1)
  )
  // Crest along the back.
  for (let i = 1; i < 15; i++) {
    const t = i / 17,
      [x, y] = spine(t),
      l = hypot(x, y),
      w = thick(t)
    const p = (d: number, a: number) => at((x / l) * (l + d) + (y / l) * a, (y / l) * (l + d) - (x / l) * a)
    f.panel(colour, [p(w * 0.8, -w * 0.45), p(w * 1.75, w * 0.3), p(w * 0.8, w * 0.45)], shine.gold)
  }
  // Head turned back over the tail, jaws open, and one folded wing.
  const [hx, hy] = spine(0)
  const head = (x: number, y: number): P => at(hx - x * r, hy + y * r)
  // Skull and lower jaw, half-round like the body: [along, across, half-width].
  const bone = (rows: readonly P[], j: number) =>
    f.patch(
      colour,
      rows.length - 1,
      j,
      (i, k) => {
        const [x, y, w] = rows[i],
          a = (k / j) * PI
        const p = head(x, y - cos(a) * w)
        return [p[0], p[1], p[2] + r * (0.03 + sin(a) * w * 0.95)]
      },
      shine.gold,
      (i) => 1.15 - 0.08 * i
    )
  bone(
    [
      [-0.2, 0.0, 0.13],
      [0.0, 0.06, 0.17],
      [0.2, 0.1, 0.1],
      [0.42, 0.09, 0.07],
      [0.54, 0.05, 0.012],
    ],
    3
  )
  bone(
    [
      [-0.04, -0.07, 0.08],
      [0.18, -0.12, 0.05],
      [0.42, -0.17, 0.012],
    ],
    2
  )
  f.panel(colour, [head(-0.05, 0.14), head(-0.22, 0.34), head(0.08, 0.18)], shine.gold)
  for (let k = 0; k < 5; k++) {
    const a = 0.95 - k * 0.42
    const feather = (da: number, l: number, up: number): P => {
      const p = at(r * (0.22 - l * sin(a + da)), r * (-0.4 + l * cos(a + da)))
      p[2] += r * up
      return p
    }
    f.panel(
      colour,
      [feather(0, 0.1, 0.05), feather(-0.13, 0.62, 0.06), feather(0, 0.98, 0.16), feather(0.17, 0.62, 0.12)],
      shine.gold,
      [0.6, 0.8, 1.25, 1.1]
    )
  }
  if (!cross) return
  // The cross on its back.
  const bar = (x0: number, y0: number, x1: number, y1: number) => {
    const [a, b, c, d] = [at(x0 * r, y0 * r), at(x1 * r, y0 * r), at(x1 * r, y1 * r), at(x0 * r, y1 * r)]
    for (const p of [a, b, c, d]) p[2] += r * 0.12
    f.panel(tone.ruby, [a, b, c, d], shine.gem)
  }
  bar(-0.055, 0.92, 0.055, 1.62)
  bar(-0.24, 1.24, 0.24, 1.36)
}

const cloaked = /*glsl*/ `
/** The voivode's side of the mantle. */
vec3 mantle(vec2 v,bool lining,vec3 thread,float facing){
 if(lining){
  // Lined with sable in winter and with crimson silk for company.
  return uWar>.5?vec3(.05,.036,.026)*(.6+.7*turnGrain(vec3(v*vec2(60.,90.),1.))):vec3(.16,.018,.02)*(.8+.4*thread.r);
 }
 vec3 wool=mix(vec3(.115,.008,.014),vec3(.034,.003,.006),facing);
 wool=mix(wool,vec3(.026,.021,.019),uWar)*(.75+.5*thread.r);
 return wool;
}
`
/** One cloth on his shoulders all his life. Vlad's is dyed with kermes and
 * edged with gold, the Count's is the opera cape it has become. */
export function mantle(looks: Looks, weave: T.Texture) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, side: T.DoubleSide })
  m.name = 'Mantie'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, looks, { uWeave: { value: weave } })
    s.vertexShader =
      'varying vec2 vCape;varying vec3 vTurn;uniform mat4 uHome;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n vCape=uv;vTurn=(uHome*modelMatrix*vec4(transformed,1.)).xyz;'
      )
    s.fragmentShader =
      `varying vec2 vCape;varying vec3 vTurn;uniform sampler2D uWeave;uniform float uCloth,uDrain,uWar;float gloss=.9,steel=0.;
float moth(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
` +
      turnNoise +
      turnSeam +
      cloaked +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 float front=turned(vTurn,uCloth);
 bool satin=!gl_FrontFacing;
 float thread=.82+.3*moth(floor(vCape*vec2(900.,1100.)));
 if(front>0.){
  vec2 grid=vCape*vec2(23.,17.),tile=floor(grid);
  float bite=moth(tile),worn=smoothstep(.1,1.,vCape.y);
  vec2 hole=fract(grid)-.5-.32*(vec2(moth(tile+3.1),moth(tile+7.7))-.5);
  hole*=1.+.6*vec2(moth(tile+1.3),moth(tile+5.9));
  float edge=length(hole)+.03*sin(atan(hole.y,hole.x)*5.+bite*40.);
  float size=bite>.9-.09*worn?.1+.2*moth(tile+9.):0.;
  float hem=.985-.03*moth(vec2(floor(vCape.x*90.),1.))-.02*sin(vCape.x*31.);
  if(edge<size||vCape.y>hem)discard;
  diffuseColor.rgb=satin?vec3(.235,.012,.017)*(.9+.2*thread):vec3(.013,.012,.015)*thread;
  // A singed, paler rim round every hole.
  diffuseColor.rgb+=(satin?vec3(.02,.006,.004):vec3(.03,.026,.022))*(1.-smoothstep(size,size+.06,edge))*step(.01,size);
  gloss=satin?.42:.94;
 }else{
  vec3 pile=texture2D(uWeave,vCape*vec2(3.1,3.7)).rgb;
  float facing=abs(dot(normalize(vViewPosition),normalize(vNormal)));
  diffuseColor.rgb=mantle(vCape,satin,pile,facing);
  gloss=satin?.5:.95;
  // Couched gold along the edges, a hand wide.
  float side=min(vCape.x,1.-vCape.x)*1.9,foot=(1.-vCape.y)*1.5,rim=min(side,foot);
  float along=side<foot?vCape.y*1.5:vCape.x*1.9;
  float line=smoothstep(.004,.0,abs(rim-.014))+smoothstep(.004,.0,abs(rim-.074));
  float vine=smoothstep(.007,.002,abs(rim-.044-.018*sin(along*74.)))+smoothstep(.011,.004,length(vec2(fract(along*11.8)-.5,(rim-.044)*11.8))*.085);
  float gold=clamp(line+vine,0.,1.)*(1.-uWar)*(satin?.35:1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.29,.08)*(.7+.5*pile.g),gold);steel=.75*gold;gloss=mix(gloss,.42,gold);
  float grey=dot(diffuseColor.rgb,vec3(.4,.5,.1));
  diffuseColor.rgb=mix(diffuseColor.rgb,grey*vec3(.72,.75,.9),.82*uDrain);
 }`
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=gloss;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=steel;')
        .replace(
          '#include <opaque_fragment>',
          `float sheen=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
 vec3 around=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
 outgoingLight+=front>0.?(gl_FrontFacing?vec3(.022,.024,.032):vec3(.05,.004,.006))*sheen:around*sheen*2.2;
 outgoingLight+=seam(front);
 #include <opaque_fragment>`
        )
  }
  return m
}

const spokes = 40,
  rings = 13
const p = new T.Vector3(),
  q = new T.Vector3()
/** The skirts of the kaftan, open in front, from the belt to the calf. Placed
 * afresh each frame about the legs, so it has no memory and never tangles.
 * It lives in the root's frame: ahead is −Z. */
export function skirts(
  root: T.Object3D,
  body: T.SkinnedMesh,
  joints: { hips: T.Object3D; legs: T.Object3D[][] },
  looks: Looks,
  weave: T.Texture
) {
  const wide = spokes + 1
  const g = new T.PlaneGeometry(1, 1, spokes, rings)
  const uv = g.getAttribute('uv') as T.BufferAttribute
  const position = g.getAttribute('position') as T.BufferAttribute
  position.setUsage(T.DynamicDrawUsage)
  // Velvet outwards.
  const face = g.index!
  for (let i = 0; i < face.count; i += 3) {
    const a = face.getX(i)
    face.setX(i, face.getX(i + 1))
    face.setX(i + 1, a)
  }
  /** 0 ahead on his right, all the way round, the left edge over the right. */
  const turn = (i: number) => (i / spokes) * (PI * 2 + 0.34) - 0.17
  for (let j = 0; j <= rings; j++)
    for (let i = 0; i <= spokes; i++) uv.setXY(j * wide + i, (i / spokes) * 1.45, (j / rings) * 0.74)
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide })
  m.name = 'Poale'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uWar: looks.uWar, uWeave: { value: weave } })
    s.vertexShader =
      'varying vec2 vHem;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHem=uv;')
    s.fragmentShader =
      'varying vec2 vHem;uniform sampler2D uWeave;uniform float uWar;float gloss=.88,steel=0.,dent=0.;\n' +
      s.fragmentShader
        .replace('void main() {', dents + dress + 'void main() {')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec3 thread=texture2D(uWeave,vHem*2.3).rgb;
 float facing=abs(dot(normalize(vViewPosition),normalize(vNormal)));
 float side=min(vHem.x,1.45-vHem.x),foot=.74-vHem.y;
 if(uWar<.5){
  float gold;diffuseColor.rgb=velvet(vHem+vec2(.025,.08),facing*facing,thread,gold);
  float rim=min(side,foot),along=side<foot?vHem.y:vHem.x;
  float band=smoothstep(.05,.048,rim)*(.42+.58*step(.5,fract(along*22.+.5*step(.024,rim)))*smoothstep(.002,.006,abs(rim-.024)))*smoothstep(.0,.004,rim-.004);
  gold=max(gold,band);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.29,.075)*(.65+.6*thread.g),gold);
  steel=.8*gold;gloss=mix(.88,.42,gold);dent=.0005*gold;
  if(!gl_FrontFacing){diffuseColor.rgb=vec3(.09,.05,.03)*(.6+.6*thread.r);steel=0.;}
 }else{
  // Mail to the knee over a quilted coat.
  if(vHem.y>.47+.012*step(.5,fract(vHem.x*22.)))
   diffuseColor.rgb=vec3(.055,.03,.022)*(.7+.5*thread.r)*(.75+.25*smoothstep(.0,.2,abs(fract(vHem.x*24.)-.5)));
  else{float rise;diffuseColor.rgb=mail(vHem,rise);steel=.8;gloss=.44+.2*smoothstep(.15,.5,fwidth(vHem.y)*78.);dent=rise;}
  if(foot<.012)diffuseColor.rgb*=.6;
 }`
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n if(dent!=0.)normal=dented(normal,vViewPosition,gl_FrontFacing?1.:-1.,dent);'
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=gloss;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=steel;')
        .replace(
          '#include <opaque_fragment>',
          `float sheen=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
 outgoingLight+=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*sheen*2.4*(1.-uWar)+diffuseColor.rgb*.05;
 #include <opaque_fragment>`
        )
  }
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Poalele caftanului'
  mesh.frustumCulled = false
  root.add(mesh)
  worn(mesh, looks, 'vlad')
  const inverse = new T.Matrix4()
  // The waist of the standing man at every spoke, from the pelvis.
  root.updateWorldMatrix(true, true)
  inverse.copy(root.matrixWorld).invert()
  const pelvis = new T.Vector3().setFromMatrixPosition(joints.hips.matrixWorld).applyMatrix4(inverse)
  const waist = new Float32Array(spokes + 1)
  const { uv1 } = body.geometry.attributes
  for (let n = 0; n < uv1.count; n++) {
    if (uv1.getX(n) < 0.4) continue
    body.getVertexPosition(n, p).applyMatrix4(body.matrixWorld).applyMatrix4(inverse).sub(pelvis)
    if (abs(p.y - 0.06) > 0.035 || hypot(p.x, p.z) > 0.24) continue
    for (let i = 0; i <= spokes; i++) {
      const a = turn(i)
      const x = p.x * cos(a) + (p.z - 0.012) * sin(a),
        r = p.x * sin(a) - (p.z - 0.012) * cos(a)
      if (r > 0 && abs(x) < 0.12 * r) waist[i] = max(waist[i], r)
    }
  }
  // Hip, knee and ankle of each leg in the root's frame.
  const leg = [0, 1].map(() => [new T.Vector3(), new T.Vector3(), new T.Vector3()])
  const was = new T.Vector3(),
    drag = new T.Vector3()
  let last = -1
  const beads = 6
  /** How far along a spoke cloth must reach at height y to lie over a limb. */
  const over = (
    a: T.Vector3,
    b: T.Vector3,
    r: number,
    y: number,
    cx: number,
    cz: number,
    dx: number,
    dz: number
  ) => {
    let far = 0
    for (let n = 0; n <= beads; n++) {
      const t = n / beads
      const up = y - a.y - (b.y - a.y) * t,
        x = a.x + (b.x - a.x) * t - cx,
        z = a.z + (b.z - a.z) * t - cz
      const aside = x * dz - z * dx
      const room = r * r - up * up - aside * aside
      if (room > 0) far = max(far, x * dx + z * dz + sqrt(room))
    }
    return far
  }
  const reach = new Float32Array(wide * (rings + 1)),
    height = new Float32Array(wide * (rings + 1))
  return {
    mesh,
    /** `long` is the length below the belt. */
    update(time: number, long: number) {
      root.updateWorldMatrix(true, true)
      inverse.copy(root.matrixWorld).invert()
      joints.legs.forEach((bones, n) =>
        bones.forEach((b, i) => leg[n][i].setFromMatrixPosition(b.matrixWorld).applyMatrix4(inverse))
      )
      const hips = p.setFromMatrixPosition(joints.hips.matrixWorld).applyMatrix4(inverse).clone()
      // The hem comes after him.
      const dt = time - last
      last = time
      q.setFromMatrixPosition(root.matrixWorld)
      if (dt > 0 && dt < 0.3 && q.distanceTo(was) < 1) {
        const pull = was
          .sub(q)
          .applyQuaternion(root.quaternion.clone().invert())
          .multiplyScalar(0.055 / dt)
        if (pull.length() > 0.17) pull.setLength(0.17)
        drag.lerp(pull, 1 - Math.exp(-dt * 6))
      } else drag.set(0, 0, 0)
      was.setFromMatrixPosition(root.matrixWorld)
      const e = joints.hips.matrixWorld.elements
      // How far the pelvis leans, for the belt end of the cloth.
      const lx = (e[4] * inverse.elements[0] + e[6] * inverse.elements[8]) / (hypot(e[4], e[5], e[6]) || 1),
        lz = (e[4] * inverse.elements[2] + e[6] * inverse.elements[10]) / (hypot(e[4], e[5], e[6]) || 1)
      const top = hips.y + 0.075
      const step = long / rings
      const cx = (t: number) => hips.x + lx * (0.07 - t * 0.02) + drag.x * t * t,
        cz = (t: number) => hips.z + 0.012 + lz * (0.07 - t * 0.02) + drag.z * t * t
      for (let j = 0; j <= rings; j++) {
        const t = j / rings,
          x = cx(t),
          z = cz(t),
          loose = 1 + 0.1 * t
        for (let i = 0; i <= spokes; i++) {
          const a = turn(i),
            k = j * wide + i,
            dx = sin(a),
            dz = -cos(a)
          const fold = 0.016 * t * cos(a * 9 + 0.6 * sin(a * 2)) + 0.006 * t * cos(a * 23 + 1)
          let out = waist[i] + 0.004 + (0.25 - waist[i]) * 0.94 * t ** 0.85 + fold + (i / spokes - 0.5) * 0.012
          let y = top
          if (j) {
            y = height[k - wide] - step
            for (const [hip, knee, ankle] of leg) {
              const thigh = 0.104 * loose * smooth(t, -0.08, 0.13)
              out = max(
                out,
                over(hip, knee, thigh, y, x, z, dx, dz),
                over(knee, ankle, 0.088 * loose, y, x, z, dx, dz)
              )
            }
            // Below a raised knee it hangs from the knee.
            out = max(out, reach[k - wide] - step * 0.3)
          }
          reach[k] = out
          height[k] = y
        }
        if (!j) continue
        // Cloth has no corners, and going out costs it height.
        for (let pass = 0; pass < 2; pass++) {
          let before = reach[j * wide]
          for (let i = 1; i < spokes; i++) {
            const k = j * wide + i,
              here = reach[k]
            reach[k] = max(here, (before + reach[k + 1]) / 2 - 0.004)
            before = here
          }
        }
        for (let i = 0; i <= spokes; i++) {
          const k = j * wide + i,
            d = reach[k] - reach[k - wide]
          height[k] = max(
            0.02 + 0.004 * (rings - j),
            height[k - wide] - sqrt(max(step * step * 0.03, step * step - d * d))
          )
        }
      }
      for (let j = 0; j <= rings; j++)
        for (let i = 0; i <= spokes; i++) {
          const k = j * wide + i,
            a = turn(i),
            t = j / rings
          position.setXYZ(k, cx(t) + sin(a) * reach[k], height[k], cz(t) - cos(a) * reach[k])
        }
      position.needsUpdate = true
      g.computeVertexNormals()
    },
  }
}

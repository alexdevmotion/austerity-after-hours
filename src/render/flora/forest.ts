import * as T from 'three'
import { grow } from '../../models/flora/grow.ts'
import { kindOf, kinds, traits, variants, type Species } from '../../models/flora/species.ts'
import { treesOutline, treesSpan } from '../../models/flora/trees-outline.ts'
import { cellHash, facing, levels, type Gaze, type Reach } from './placement.ts'
import { Bank } from './bank.ts'
import { air, breeze, plantMaterial, plantSheet } from './shade.ts'

export interface Plant {
  species: Species
  /** Foot of the trunk. */
  x: number
  y: number
  z: number
  /** Full height in metres. */
  height: number
  yaw: number
  /** 0 is summer green, 1 is the deepest autumn colour of the species. */
  turn: number
}

const cellSize = 190
const isTree = (s: Species) => traits[s].habit === 'crown' || traits[s].habit === 'conifer'
/** Low plants change to cards sooner. */
const ease = kinds.map((k) => (isTree(k) ? 1 : k === 'hazel' ? 0.78 : k === 'fern' ? 0.45 : 0.62))
const common = `
const float ease[${kinds.length}]=float[${kinds.length}](${ease.map((e) => e.toFixed(2)).join(',')});
const float tall[${kinds.length}]=float[${kinds.length}](${kinds.map((k) => traits[k].tall.toFixed(2)).join(',')});
attribute vec4 spot,form;
float handover(float d,float at){return 1.-smoothstep(at-blend*.5,at+blend*.5,d);}
void dress(int kind,float turn,float seed,float high,out vec3 cool,out vec3 warm){
 float t=turn+high*.13*smoothstep(0.,.35,turn);
 float spread=.05+.25*smoothstep(.03,.34,turn);
 float own=.86+.28*fract(seed*13.7);
 vec3 hue=vec3(.95+.1*fract(seed*5.3),1.,.95+.1*fract(seed*9.1))*own;
 cool=autumn(kind,t-spread*.8)*hue;warm=autumn(kind,t+spread)*hue*1.08;
}
`
const nearVertex = {
  head: common + 'attribute vec4 grain,trait;uniform float level;\n',
  place: `
 int kind=int(form.w)/${variants};
 float turnC=cos(spot.w),turnS=sin(spot.w);
 mat3 yaw=mat3(turnC,0.,-turnS,0.,1.,0.,turnS,0.,turnC);
 float wide=.9+.2*fract(form.z*7.3);
 vec3 worldPoint=yaw*(position*form.x*vec3(wide,1.,wide))+spot.xyz;
 worldPoint=blow(worldPoint,spot.xyz,tall[kind]*form.x,trait.w);
 vec3 worldNormal=yaw*normal.xyz;
 vGrain=normalMatrix*(yaw*grain.xyz);
 vLeaf=uv;
 float high=clamp(position.y/tall[kind],0.,1.);
 float mossy=(1.-smoothstep(.1,2.4,position.y*form.x))*(.55-.45*worldNormal.z);
 vCard=vec4(trait.x,trait.y,trait.x>.5?trait.z:mossy,thin[kind]);
 dress(kind,form.y,form.z,high-.6,vCool,vWarm);
 vBark=barks[kind];
 float d=distance(eye,spot.xyz)/ease[kind];
 vFade=level<.5?vec2(handover(d,near),0.):vec2(handover(d,middle),handover(d,near));
 // The camera behind the car pushes through hedges: open a gap for it.
 if(trait.x>.5)vFade.y=max(vFade.y,1.-smoothstep(.5,2.1,distance(eye,worldPoint)));
`,
}
const rims = () =>
  Array.from({ length: kinds.length * variants }, (_, k) => {
    // Rows at 0, 1/3, 2/3 and 1 of the height, wide enough for both views.
    const row = [0, 1, 2, 3].map((i) => {
      const from = Math.max(0, Math.floor(((i - 1) / 3) * 8 + 1e-6)),
        to = Math.min(8, Math.ceil(((i + 1) / 3) * 8 - 1e-6))
      let v = 0
      for (const view of treesOutline[k])
        for (let j = from; j < to; j++)
          if (view[j][0] < view[j][1]) v = Math.max(v, Math.abs(0.5 - view[j][0]), Math.abs(view[j][1] - 0.5))
      return v
    })
    return new T.Vector4(...(row as [number, number, number, number]))
  })
const cards = {
  halves: { value: rims() },
  spans: {
    value: Array.from(
      { length: kinds.length * variants },
      (_, k) => new T.Vector2(...(treesSpan[k] as [number, number]))
    ),
  },
}
const farPlace = (shadow: boolean) => `
 int whole=int(form.w),kind=whole/${variants};
 vec3 root=spot.xyz;
 ${
   shadow
     ? // Cast from a card that faces the light, so each crown is lit on one side.
       'vec3 off=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);'
     : 'vec3 off=normalize(cameraPosition-root);'
 }
 vec2 flat2=normalize(off.xz+vec2(1e-5,0.));
 vec3 ahead=normalize(vec3(flat2.x,clamp(off.y,-.8,.8)*.55,flat2.y));
 vec3 beside=vec3(flat2.y,0.,-flat2.x);
 vec3 rise=cross(ahead,beside);
 float turnC=cos(spot.w),turnS=sin(spot.w);
 vec2 seen=vec2(turnC*flat2.x-turnS*flat2.y,turnS*flat2.x+turnC*flat2.y);
 float t=abs(seen.x)/(abs(seen.x)+abs(seen.y));
 float side=step(.5,t);
 vec2 back=vec2(seen.y<0.?-1.:1.,seen.x<0.?-1.:1.);
 int row=int(position.y*3.+.5);
 float half2=halves[whole][row];
 vec2 span=spans[whole]*form.x*vec2(.9+.2*fract(form.z*7.3),1.);
 float u=position.x*half2,v=position.y;
 vec3 worldPoint=root+beside*u*span.x+rise*v*span.y;
 bool tree=whole<12;
 vec4 frame=tree?vec4(256.,512.,0.,0.):vec4(256.,256.,0.,1536.);
 int n0=whole*2-(tree?0:24);
 vec2 at0=vec2(float(n0%8),float(n0/8))*frame.xy+frame.zw,at1=at0+vec2(frame.x,0.);
 vec2 in0=vec2(clamp(.5+u*back.x,.004,.996),1.-clamp(v,.002,.998))*frame.xy,in1=vec2(clamp(.5+u*back.y,.004,.996),1.-clamp(v,.002,.998))*frame.xy;
 vec2 uv0=(at0+in0)/2048.,uv1=(at1+in1)/2048.;
 uv0.y=1.-uv0.y;uv1.y=1.-uv1.y;
`
const farVertex = {
  head:
    common + `uniform vec4 halves[${kinds.length * variants}];uniform vec2 spans[${kinds.length * variants}];\n`,
  place:
    farPlace(false) +
    `
 worldPoint=blow(worldPoint,root,span.y,0.);
 vec3 worldNormal=ahead;
 vGrain=normalMatrix*rise;
 vLeaf=side<.5?uv0:uv1;
 vOther=vec4(side<.5?uv1:uv0,.5-.5*smoothstep(0.,.07,abs(t-.5)),side<.5?back.y:back.x);
 vCard=vec4(1.,1.,side<.5?back.x:back.y,thin[kind]);
 dress(kind,form.y,form.z,0.,vCool,vWarm);
 vBark=barks[kind];
 vec3 to=root+vec3(0.,span.y*.5,0.)-eye;
 float away=length(to),d=distance(eye,root)/ease[kind];
 // Off the edge of the main picture there is no model to hand over to.
 float radius=span.y*.6;
 bool modelled=away<radius*1.5+4.||acos(clamp(dot(to/away,gaze.xyz),-1.,1.))<gaze.w+asin(min(1.,radius/away))+.045;
 vFade=vec2(1.,modelled?handover(d,middle):0.);
 // Shrubs sink out of sight once they are a few pixels tall.
 float limit=span.y*105.;
 vFade.x=1.-smoothstep(limit*.8,limit,away);
 if(vFade.y>=1.||vFade.x<=0.)worldPoint=root;
`,
}

function card() {
  const g = new T.BufferGeometry()
  const p: number[] = [],
    f: number[] = []
  for (let i = 0; i < 4; i++) {
    p.push(-1, i / 3, 0, 1, i / 3, 0)
    if (i) f.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  // Three.js shades a geometry without normals as flat facets.
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(24), 3))
  g.setIndex(f)
  return g
}

interface Kit {
  far: T.Material
  shadow: T.Material
  near: T.Material
  middle: T.Material
  card: T.BufferGeometry
  models: Map<number, T.BufferGeometry>
}
let shared: Kit | undefined
/** Materials and plant models outlive any one region. */
function kit(): Kit {
  if (shared) return shared
  const far = plantMaterial('far', farVertex, cards)
  const near = plantMaterial('near', nearVertex, { level: { value: 0 } })
  const middle = plantMaterial('near', nearVertex, { level: { value: 1 } })
  const shadow = new T.MeshDepthMaterial({ side: T.DoubleSide })
  shadow.customProgramCacheKey = () => 'flora shadow'
  shadow.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air, cards, { leafMap: { value: plantSheet('trees_color') } })
    shader.vertexShader =
      'varying vec2 vLeaf;attribute vec4 spot,form;\n' +
      farVertex.head.slice(common.length) +
      breeze +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        farPlace(true) + '\n vLeaf=side<.5?uv0:uv1;vec3 transformed=blow(worldPoint,root,span.y,0.);'
      )
    shader.fragmentShader =
      'varying vec2 vLeaf;uniform sampler2D leafMap;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', 'if(texture2D(leafMap,vLeaf).a<.36)discard;')
  }
  return (shared = { far, near, middle, shadow, card: card(), models: new Map() })
}
function model(kind: number, near: boolean) {
  const { models } = kit()
  const id = kind * 2 + (near ? 0 : 1)
  let g = models.get(id)
  if (!g) models.set(id, (g = grow(kinds[Math.floor(kind / variants)], kind % variants, near)))
  return g
}

interface Cell {
  data: Float32Array
  mesh: T.Mesh
  x: number
  z: number
  y: number
  radius: number
}
/** Lays out the plants and returns how to follow the camera. */
export function* forest(root: T.Object3D, plants: Plant[], name: string) {
  const { far, near, middle, shadow, card: quad } = kit()
  const groups = new Map<string, Plant[]>()
  for (const p of plants) {
    const id = Math.floor(p.x / cellSize) + ',' + Math.floor(p.z / cellSize)
    const g = groups.get(id)
    if (g) g.push(p)
    else groups.set(id, [p])
  }
  yield
  const cells: Cell[] = []
  const present = new Set<number>()
  let laid = 0
  for (const list of groups.values()) {
    const data = new Float32Array(list.length * 8)
    const box = new T.Box3()
    list.forEach((p, i) => {
      const seed = cellHash(Math.round(p.x * 8), Math.round(p.z * 8), 1)
      const kind = kindOf(p.species, seed < 0.5 ? 0 : 1)
      present.add(kind)
      const t = traits[p.species],
        scale = p.height / t.tall
      data.set([p.x, p.y, p.z, p.yaw, scale, p.turn, seed, kind + 0.25], i * 8)
      const r = t.reach * scale * 1.5
      box.expandByPoint(new T.Vector3(p.x - r, p.y - 1, p.z - r))
      box.expandByPoint(new T.Vector3(p.x + r, p.y + p.height * 1.05, p.z + r))
    })
    const g = new T.InstancedBufferGeometry()
    g.index = quad.index
    Object.assign(g.attributes, quad.attributes)
    const both = new T.InstancedInterleavedBuffer(data, 8)
    g.setAttribute('spot', new T.InterleavedBufferAttribute(both, 4, 0))
    g.setAttribute('form', new T.InterleavedBufferAttribute(both, 4, 4))
    g.instanceCount = list.length
    const sphere = (g.boundingSphere = box.getBoundingSphere(new T.Sphere()))
    g.boundingBox = box
    const mesh = new T.Mesh(g, far)
    mesh.name = name
    mesh.customDepthMaterial = shadow
    mesh.castShadow = mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    root.add(mesh)
    cells.push({ data, mesh, x: sphere.center.x, y: sphere.center.y, z: sphere.center.z, radius: sphere.radius })
    if (++laid % 6 === 0) yield
  }
  const banks = new Map<number, Bank>()
  for (const kind of present)
    for (const full of [true, false]) {
      const b = new Bank(
        model(kind, full),
        full ? near : middle,
        `${name} / ${kinds[Math.floor(kind / variants)]}`
      )
      root.add(b.mesh)
      banks.set(kind * 2 + (full ? 0 : 1), b)
      yield
    }
  const last = { x: Infinity, y: 0, z: 0, dx: 0, dy: 0, dz: 0, reach: undefined as Reach | undefined, half: 0 }
  return (gaze: Gaze, reach: Reach, range: number) => {
    for (const c of cells) c.mesh.visible = Math.hypot(c.x - gaze.x, c.z - gaze.z) < range + c.radius
    const moved = Math.abs(gaze.x - last.x) + Math.abs(gaze.y - last.y) + Math.abs(gaze.z - last.z) > 0.25
    const turned = gaze.dx * last.dx + gaze.dy * last.dy + gaze.dz * last.dz < 0.99985
    if (!moved && !turned && last.reach === reach && last.half === gaze.half) return
    Object.assign(last, gaze, { reach })
    for (const b of banks.values()) b.count = 0
    const rim = reach.middle + reach.blend
    for (const c of cells) {
      if (Math.hypot(c.x - gaze.x, c.z - gaze.z) > rim + c.radius) continue
      const { data } = c
      for (let i = 0; i < data.length; i += 8) {
        const dx = data[i] - gaze.x,
          dz = data[i + 2] - gaze.z
        if (dx * dx + dz * dz > rim * rim) continue
        const kind = Math.floor(data[i + 7]),
          species = Math.floor(kind / variants)
        const level = levels(reach, Math.hypot(dx, data[i + 1] - gaze.y, dz) / ease[species])
        if (!level) continue
        const high = traits[kinds[species]].tall * data[i + 4]
        if (!facing(gaze, data[i], data[i + 1] + high * 0.5, data[i + 2], high * 0.6)) continue
        if (level & 1) banks.get(kind * 2)!.push(data, i)
        if (level & 2) banks.get(kind * 2 + 1)!.push(data, i)
      }
    }
    for (const b of banks.values()) b.show()
  }
}

import * as T from 'three'
import { surface } from '../natural.ts'
import { kinds, traits } from '../../models/flora/species.ts'

const drawn = typeof document !== 'undefined'
const files = drawn
  ? import.meta.glob<string>('../../materials/flora/*.webp', { eager: true, query: '?url', import: 'default' })
  : {}
const sheets = new Map<string, T.Texture>()
/** Shared by every region, downloaded when the first plant is set. The
 * bytes are plain numbers: detail, mood, occlusion and coverage. */
export function plantSheet(name: 'leaves_color' | 'leaves_normal' | 'trees_color' | 'trees_normal') {
  let t = sheets.get(name)
  if (!t) {
    t = drawn ? new T.TextureLoader().load(files[`../../materials/flora/${name}.webp`]) : new T.Texture()
    t.anisotropy = 4
    sheets.set(name, t)
  }
  return t
}

/** One set of values for all plants, refreshed by each `update`. */
export const air = {
  clock: { value: 0 },
  /** The eye that decides the level of detail, also while a mirror renders. */
  eye: { value: new T.Vector3() },
  gaze: { value: new T.Vector4(0, 0, -1, 0) },
  /** Whoever walks here parts the grass. */
  walker: { value: new T.Vector2(1e6, 1e6) },
  near: { value: 30 },
  middle: { value: 70 },
  blend: { value: 7 },
  /** 0 on Performance: no leaf relief. */
  fine: { value: 1 },
}
const season: T.Vector3[] = []
for (const k of kinds)
  for (const c of traits[k].season) season.push(new T.Vector3(...(c as [number, number, number])))
const barks = kinds.map((k) => new T.Vector4(...(traits[k].bark as [number, number, number]), traits[k].rough))
const palette = {
  season: { value: season },
  barks: { value: barks },
  thin: { value: kinds.map((k) => traits[k].thin) },
}

/** Palette lookup in the vertex shader: two leaf colours per card that the
 * pixel blends by the mood of each leaf. */
export const seasonal = `
uniform vec3 season[${kinds.length * 4}];
uniform vec4 barks[${kinds.length}];
uniform float thin[${kinds.length}];
vec3 autumn(int s,float t){
 t=clamp(t,0.,1.)*3.;int k=int(min(t,2.));
 return mix(season[s*4+k],season[s*4+k+1],t-float(k));
}
`
export const breeze = `
uniform float clock;
// The whole plant leans with slow gusts, twigs flutter on top.
vec3 blow(vec3 p,vec3 root,float tall,float loose){
 float h=clamp((p.y-root.y)/tall,0.,1.);
 vec2 w=root.xz*.043;
 float gust=sin(clock*.63+w.x*2.+w.y)*.6+sin(clock*1.17+w.y*3.1)*.4;
 float lean=h*h*tall*.0125*(.5+gust);
 float f=clock*2.6+dot(p,vec3(1.9,1.3,2.3));
 vec3 q=vec3(sin(f),.5*sin(f*1.31+2.),cos(f*.87+1.))*loose*.028*(.7+.5*gust);
 return p+vec3(lean+q.x,q.y-lean*h*.12,lean*.55+q.z);
}
`
const dither = `float grainOf(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n`
// Smaller mips lose coverage. Lift alpha as they shrink, then cut a crisp rim.
const coverage = `
float coverOf(vec2 uv,float a,float texels,float slope){
 vec2 q=fwidth(uv)*texels;
 float lod=max(0.,log2(max(q.x,q.y)));
 return a*(1.+lod*slope);
}
`
/** Rounded light on leaves, and the glow of the sun through them. */
const foliage = `
varying vec3 vViewPosition;
struct LambertMaterial {
 vec3 diffuseColor;
 float specularStrength;
 vec3 glow;
 float open;
};
void RE_Direct_Leaf(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight){
 float ndl=dot(geometryNormal,directLight.direction);
 float facing=saturate(ndl);
 float through=saturate(.18-ndl*.82);
 float toward=saturate(dot(geometryViewDir,-directLight.direction));
 toward*=toward;toward*=toward;
 vec3 e=directLight.color*RECIPROCAL_PI*material.open;
 reflectedLight.directDiffuse+=e*(material.diffuseColor*facing+material.glow*(through*.55+toward*(.35+.65*through)));
}
void RE_IndirectDiffuse_Leaf(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight){
 reflectedLight.indirectDiffuse+=irradiance*BRDF_Lambert(material.diffuseColor);
}
#define RE_Direct RE_Direct_Leaf
#define RE_IndirectDiffuse RE_IndirectDiffuse_Leaf
`
const lit = `
LambertMaterial material;
material.diffuseColor=diffuseColor.rgb*light;
material.specularStrength=0.;
material.glow=leafGlow;
material.open=mix(1.,light,.5);
`
type Kind = 'near' | 'far' | 'cover'
/** Cinema draws with four samples per pixel and blends the leaf edges over
 * them. The scene's alpha is the mirror mask, so the coverage must not lower
 * it: the maximum with the background keeps the plant dull. */
export function smoothEdges(on: boolean) {
  if (smooth === on) return
  smooth = on
  for (const m of painted) edges(m)
}
let smooth = false
const painted: T.Material[] = []
function edges(m: T.Material) {
  const on = smooth
  m.alphaToCoverage = on
  m.blending = on ? T.CustomBlending : T.NormalBlending
  m.blendSrc = T.OneFactor
  m.blendDst = T.ZeroFactor
  m.blendEquationAlpha = on ? T.MaxEquation : null
  m.blendSrcAlpha = T.OneFactor
  m.blendDstAlpha = T.OneFactor
  m.needsUpdate = true
}
const cut = (edge: string) => `
#ifdef ALPHA_TO_COVERAGE
 float rim=clamp((cover-${edge})/max(fwidth(cover),.0001)+.5,0.,1.);
 if(rim<=0.)discard;
 diffuseColor.a=rim;
#else
 if(cover<${edge})discard;
#endif
`

export function plantMaterial(
  kind: Kind,
  vertex: { head: string; place: string },
  uniforms: Record<string, T.IUniform>,
  /** Materials of the same name share their shader. */
  name: string = kind,
  /** How much the smaller mips are thickened, to keep thin parts from vanishing. */
  lift = 0.05,
  edge = kind === 'far' ? 0.4 : 0.42
) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide })
  const far = kind === 'far'
  const color = plantSheet(far ? 'trees_color' : 'leaves_color'),
    normal = plantSheet(far ? 'trees_normal' : 'leaves_normal')
  const bark = kind === 'near' ? surface('bark') : undefined
  m.name = 'Flora / ' + name
  m.customProgramCacheKey = () => 'flora ' + name
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air, palette, uniforms, {
      leafMap: { value: color },
      leafRelief: { value: normal },
      barkMap: { value: bark?.diff },
      barkRelief: { value: bark?.nor },
    })
    const v = `varying vec2 vLeaf;varying vec4 vCard;varying vec3 vCool,vWarm;varying vec4 vBark;varying vec3 vGrain;varying vec2 vFade;${far ? 'varying vec4 vOther;' : ''}\n`
    shader.vertexShader =
      v +
      'uniform vec3 eye;uniform vec4 gaze;uniform float near,middle,blend;\n' +
      seasonal +
      breeze +
      vertex.head +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', vertex.place + '\nvec3 objectNormal=worldNormal;')
        .replace('#include <begin_vertex>', 'vec3 transformed=worldPoint;')
    shader.fragmentShader =
      v +
      `uniform sampler2D leafMap,leafRelief;uniform float fine;\n` +
      (kind === 'near' ? 'uniform sampler2D barkMap,barkRelief;\n' : '') +
      dither +
      coverage +
      shader.fragmentShader
        .replace('#include <lights_lambert_pars_fragment>', foliage)
        .replace('#include <lights_lambert_fragment>', lit)
        .replace(
          '#include <map_fragment>',
          `
 ${
   // Sprays come and go one at a time, and a card in specks the size of a
   // leaf: neither shows a pattern on the screen.
   kind === 'near'
     ? 'float noise=vCard.x>.5?fract(vCard.z*157.):.5;'
     : far
       ? 'float noise=fract(sin(dot(floor(vLeaf*700.),vec2(12.9898,78.233)))*43758.5453);'
       : 'float noise=0.;'
 }
 if(vFade.x<=noise||vFade.y>noise)discard;
 ${
   // Two baked sides, mixed by a pixel pattern while the eye passes between them.
   far
     ? 'bool swap=vOther.z>grainOf(gl_FragCoord.xy);vec2 leafAt=swap?vOther.xy:vLeaf;float hand=swap?vOther.w:vCard.z;'
     : ''
 }
 vec3 leafGlow=vec3(0.);
 float light=vCard.y;
 vec2 tilt=vec2(0.);
 ${kind === 'near' ? 'if(vCard.x>.5){' : '{'}
  vec4 leaf=${far ? 'textureGrad(leafMap,leafAt,dFdx(vLeaf)*.62,dFdy(vLeaf)*.62)' : 'texture2D(leafMap,vLeaf,-.9)'};
  float cover=coverOf(vLeaf,leaf.a,${far ? '2048.' : '1536.'},${lift.toFixed(2)});
  ${cut(edge.toFixed(2))}
  float mood=clamp((leaf.g-.3)/.7,0.,1.);
  ${kind === 'near' ? 'mood=smoothstep(.22,.78,.5+(mood-.5)*.6+(vCard.z-.5)*.75);' : ''}
  float wood=1.-smoothstep(.14,.27,leaf.g);
  vec3 tint=mix(vCool,vWarm,mood)*leaf.r*2.;
  diffuseColor.rgb=mix(tint,vBark.rgb*leaf.r*${far ? '2.' : '1.1'},wood);
  leafGlow=tint*vec3(1.25,1.2,.75)*vCard.w*(1.-wood);
  light*=mix(.25,1.,leaf.b);
  ${far ? '' : 'if(fine>0.)tilt=texture2D(leafRelief,vLeaf).xy*2.-1.;'}
 }
 ${
   kind === 'near'
     ? `else{
  // A birch keeps its marks lying across the stem.
  vec2 q=vBark.w>1.1?vec2(vLeaf.y*.62,vLeaf.x*.34):vLeaf;
  float l=dot(texture2D(barkMap,q).rgb,vec3(.3,.6,.1))*8.5;
  l=vBark.w>1.1?mix(.07,1.12,smoothstep(.34,.8,l)):mix(1.,l,vBark.w);
  diffuseColor.rgb=vBark.rgb*l;
  // Moss climbs the damp foot of the trunk.
  float moss=vCard.z*smoothstep(.5,1.1,l+.4*vCard.z);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.072,.018),moss*.8);
  tilt=(texture2D(barkRelief,q).xy*2.-1.)*fine*1.3;
 }`
     : ''
 }`
        )
        .replace(
          '#include <normal_fragment_begin>',
          far
            ? // The card's own relief is a whole normal: right, up and towards the eye.
              `
 vec3 ahead=normalize(vNormal),rise=normalize(vGrain),beside=cross(rise,ahead);
 vec2 q=(textureGrad(leafRelief,leafAt,dFdx(vLeaf),dFdy(vLeaf)).xy*2.-1.)*vec2(hand,1.);
 vec3 normal=normalize(beside*q.x+rise*q.y+ahead*sqrt(max(.04,1.-dot(q,q))));
 vec3 nonPerturbedNormal=normal;`
            : `
 vec3 normal=normalize(vNormal);
 {vec3 g=normalize(vGrain-normal*dot(vGrain,normal));
 normal=normalize(normal+(cross(g,normal)*tilt.x+g*tilt.y)*.95);}
 vec3 nonPerturbedNormal=normal;`
        )
        .replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse*=mix(.55,1.,light);'
        )
  }
  painted.push(m)
  edges(m)
  return m
}

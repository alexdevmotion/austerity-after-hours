import * as T from 'three'
import { list } from '../../../city/litoral/hulls.ts'
import { gloss } from '../../gloss.ts'
import { surface } from '../../natural.ts'
import { atlas } from './atlas.ts'
import { thin } from './yard.ts'

/** Time for the light the water throws on the plates. */
export const tide = { value: 0 }
/** Lines of the picture being drawn, for bars thinner than one of them. */
export const lines = { value: 1080 }
const vertex = /*glsl*/ `
uniform float lines;
attribute vec4 skin,tone;
varying vec4 vSkin;
varying vec3 vTone,vShip,vFace;
varying vec2 vPlate;
varying float vShine;
`
const carry = /*glsl*/ `
 float unit=length(normal);
 vSkin=skin;vTone=tone.rgb*tone.rgb;vShip=position;vFace=normal/unit;vPlate=uv;vShine=tone.w;
 if(unit<.85){
  float away=-(modelViewMatrix*vec4(position,1.)).z;
  transformed+=vFace*max(0.,1.2*away/(projectionMatrix[1][1]*lines)-(unit-${thin.length.toFixed(2)})*${thin.scale.toFixed(2)});}
`
/** Daylight indoors falls with the view of the openings and warms on its
 * way round the rust. */
const ambient = /*glsl*/ `
#include <lights_fragment_end>
 {float sky=vSkin.y;
 // Eyes get used to the dark, and rust is all the light has to bounce off.
 float gain=mix(6.2*sqrt(sky),1.6,smoothstep(.4,1.,sky));
 vec3 around=mix(vec3(1.12,.94,.76),vec3(1.),smoothstep(.1,.75,sky))*gain;
 reflectedLight.indirectDiffuse*=around;
 reflectedLight.indirectSpecular*=around;
 reflectedLight.directSpecular/=1.+1.6*reflectedLight.directSpecular;
 #if NUM_DIR_LIGHTS>0
 if(vSkin.w>.004){
  vec2 q=vShip.xz*2.3+vShip.yy*vec2(1.9,1.3);
  float a=0.;
  for(int i=0;i<3;i++){float k=float(i);
   q+=vec2(sin(q.y*1.31+tide*(1.1+.3*k)),cos(q.x*1.17-tide*(.9+.2*k)))*.62;
   a+=abs(sin(q.x*.9+q.y*.5+k));}
  float net=pow(max(0.,1.-a/2.2),2.)*2.6;
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.75,.95,.85)*net*vSkin.w*.11;
 }
 #endif
 }`
/** The height of the rust scan fills a tenth of its channel. */
const tall = /*glsl*/ `
float tall(vec4 t){return clamp((t.b-.475)*11.,0.,1.);}
`
const pars = /*glsl*/ `
varying vec4 vSkin;
varying vec3 vTone,vShip,vFace;
varying vec2 vPlate;
varying float vShine;
uniform float tide;
`
const steelPars = /*glsl*/ `
uniform sampler2D rustA,flakeD,flakeA;
#ifdef USE_NORMALMAP
uniform sampler2D flakeN;
#endif
float paintLeft,damp,weed,pool;vec3 roomy;vec2 relief;
`
const steelMap = /*glsl*/ `
 // Trodden decks flake finer than the sides of a hull.
 float deck=smoothstep(.6,.9,vFace.y);
 vec2 qr=vPlate/mix(2.2,1.5,deck),qf=vPlate*mix(.74,1.05,deck);
 float up=abs(vFace.y);
 vec3 bare=texture2D(map,qr).rgb;
 vec3 ra=texture2D(rustA,qr).rgb;
 vec3 coat=texture2D(flakeD,qf).rgb;
 vec3 fa=texture2D(flakeA,qf).rgb;
 // Broken edges inside the big flakes, and a slow drift that hides the tile.
 fa.b=fa.b*.56+texture2D(flakeA,qf*2.7+.17).b*.2+texture2D(flakeA,qf.yx*.31+.4).b*.24;
 float broad=texture2D(flakeA,vPlate*.043+.31).b;
 float patchy=texture2D(rustA,vPlate*.171+.13).b;
 // Rain draws the rust down anything that stands upright.
 float run=texture2D(rustA,vec2(vPlate.x*.62+.2,vPlate.y*.05)).b*(1.-up);
 float left=vSkin.x+(broad-.5)*.42*smoothstep(0.,.25,vSkin.x)-max(0.,run-.52)*.55;
 float sea=vShip.y-vShip.z*${list.toFixed(3)}-.24;
 float low=1.-smoothstep(.1,1.5,sea+(patchy-.5)*.9);
 left-=low*.35;
 float cut=1.-clamp(left,0.,1.);
 paintLeft=vSkin.x<.004?0.:smoothstep(cut-.05,cut+.05,fa.b);
 float rim=smoothstep(cut-.22,cut-.02,fa.b)*(1.-paintLeft)*step(.004,vSkin.x);
 float old=dot(bare,vec3(.3333));
 // From brown scale to fresh orange, by the metre and by the plate.
 float age=smoothstep(.25,.75,patchy*.65+broad*.35);
 vec3 rust=mix(mix(vec3(old)*vec3(1.75,1.12,.78),bare,.42)*.92,bare*vec3(2.15,1.72,1.3),age);
 rust=mix(rust,old*vec3(4.4,2.05,.8),rim*.6+max(0.,run-.54)*1.1);
 rust=mix(rust,old*vec3(.62,.5,.46),smoothstep(.56,.8,1.-broad)*.6);
 // Red belongs to rain and sun. Steel kept in the dry turns brown.
 rust=mix(rust,dot(rust,vec3(.33,.45,.22))*vec3(1.42,.96,.68),mix(.55,.14,smoothstep(.45,1.,vSkin.y)));
 float worn=.78+.5*(dot(coat,vec3(.3333))-.32);
 vec3 paint=vTone*worn;
 float below=deck*step(vShip.y,5.)*(1.-smoothstep(.0,.6,vSkin.y-.55));
 // Chalk, then dirt and rust water on top of what paint is left.
 paint=mix(paint,paint*vec3(.72,.55,.4),smoothstep(.45,.8,run)*.75+smoothstep(.62,.95,1.-broad)*.25);
 diffuseColor.rgb=mix(rust,paint,paintLeft);
 relief=vec2(0.);
 if(vSkin.z>.004){
  float line=floor(vPlate.y/1.45);
  float dv=fract(vPlate.y/1.45)*1.45;
  float uu=vPlate.x+line*2.31;
  float du=(fract(uu/5.6)-.5)*5.6;
  float fw=max(fwidth(vPlate.x),fwidth(vPlate.y));
  float fine=1.-smoothstep(.014,.05,fw);
  float seam=(1.-smoothstep(.0,.012+fw,dv))+.7*(1.-smoothstep(.0,.008+fw,abs(du)));
  diffuseColor.rgb*=1.-.5*vSkin.z*clamp(seam,0.,1.)*mix(.45,1.,fine);
  relief.y-=.9*(1.-smoothstep(.0,.02,abs(dv-.012)))*fine;
  // Two rows along every lap, one either side of a butt, one on each frame.
  vec2 pitch=vec2(.115);
  vec2 a=vec2(uu,dv-.055),b=vec2(vPlate.y,abs(du)-.055),c=vec2(vPlate.y,(fract(vPlate.x/.762)-.5)*.762);
  vec2 g=dv<.24?vec2(fract(a.x/pitch.x)-.5,fract(a.y/pitch.y+.0)-.5):abs(du)<.112?vec2(b.y/pitch.x-.0,fract(b.x/pitch.y)-.5):vec2(c.y/pitch.x,fract(c.x/pitch.y*.7)-.5);
  g*=pitch.x;
  if(dv>=.24&&abs(du)<.112)g.x=(abs(du)-.056)*sign(du);
  float head=1.-smoothstep(.013,.019,length(g));
  relief+=g/.019*head*1.15*fine;
  diffuseColor.rgb*=1.-.28*fine*(1.-smoothstep(.0,.007,abs(length(g)-.02)));
  // Sixty tides have pressed the plates in between the frames.
  relief.x+=.085*sin(vPlate.x*8.2456)*(.4+broad);
  relief*=vSkin.z;
 }
 // Sand has walked in everywhere under the main deck, and rain lies in
 // the hollows on top of it.
 float grit=smoothstep(.42,.72,patchy*.6+(1.-fa.b)*.25+broad*.3)*below;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.245,.165)*(.55+.7*ra.b),grit*.8);
 pool=smoothstep(.555,.64,texture2D(flakeA,vPlate*.11+.63).b*.6+(1.-patchy)*.4)*deck*step(vShip.y,6.)*(1.-smoothstep(.24,.4,vSkin.x));
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.4,.37),pool);
 damp=clamp(low+smoothstep(.62,.9,run)*.35,0.,1.);
 weed=1.-smoothstep(.02,.42,sea+(ra.b-.5)*.5+(patchy-.5)*.4);
 vec3 green=mix(vec3(.018,.028,.012),vec3(.07,.085,.03),fa.b)*(.5+1.1*ra.b);
 diffuseColor.rgb*=1.-.45*damp;
 diffuseColor.rgb=mix(diffuseColor.rgb,green,weed*.86);
 float shells=smoothstep(.74,.82,texture2D(rustA,vPlate*1.9).b)*smoothstep(-.7,-.1,sea)*(1.-smoothstep(.12,.36,sea+(patchy-.5)*.3));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.4,.35),shells*.75);
 roomy=vec3(mix(ra.r,fa.r,paintLeft),mix(max(.62,ra.g),mix(.5,.78,fa.g),paintLeft),0.);
 roomy.y=mix(mix(roomy.y,.3,damp*.6),.16,pool);
 relief*=1.-pool;
`
const steelNormal = /*glsl*/ `
#ifdef USE_NORMALMAP
 vec3 rn=texture2D(normalMap,vPlate/2.2).xyz*2.-1.;
 vec3 fn=texture2D(flakeN,vPlate*.5).xyz*2.-1.;
 vec3 tn=vec3(mix(rn.xy*1.25,fn.xy*1.1,paintLeft)*(1.-.93*pool)+relief,1.);
 normal=normalize(tbn*tn);
#endif
`
type Finish = {
  steel?: true
  wood?: true
  rough: number
  metal?: number
  mirror?: string
  double?: boolean
  bars?: true
  shiny?: true
  picture?: true
  water?: true
  glow?: number
  sand?: true
}
const finishes: Record<string, Finish> = {
  steel: {
    steel: true,
    rough: 1,
    mirror: 'max(damp*.16,pool*mix(.12,.5,pow(1.-saturate(dot(normal,geometryViewDir)),3.)))',
  },
  /** Loose plate edges, nets, anything thin enough to see from behind. */
  sheet: { steel: true, rough: 1, double: true },
  wood: { wood: true, rough: 1 },
  grate: { rough: 0.8, metal: 0.2, double: true, bars: true },
  /** Cloth, rope, enamel, brass and glass: the shine is in the vertex. */
  plain: { rough: 1, metal: 1, double: true, shiny: true, mirror: 'vShine>.9?.25:vShine>.2&&vShine<.5?.05:0.' },
  picture: { rough: 0.8, picture: true },
  sand: { rough: 1, sand: true, mirror: 'soak*mix(.05,.5,pow(1.-saturate(dot(normal,geometryViewDir)),3.))' },
  bilge: {
    rough: 0.07,
    water: true,
    mirror: 'mix(.3,.92,pow(1.-saturate(dot(normal,geometryViewDir)),3.))*(1.-scum)',
  },
  lamp: { rough: 0.5, glow: 2.4 },
}
export type Paint = ReturnType<typeof paints>
export function paints(quality: number) {
  const made = new Map<string, T.MeshStandardMaterial>()
  return (name: string) => {
    const have = made.get(name)
    if (have) return have
    const f = finishes[name]
    if (!f) throw new Error('No finish called ' + name)
    const m = new T.MeshStandardMaterial({ roughness: f.rough, metalness: f.metal ?? 0 })
    m.name = 'Evangelia / ' + name
    if (f.double) m.side = T.DoubleSide
    if (f.bars) {
      m.transparent = true
      m.depthWrite = false
      m.forceSinglePass = true
    }
    const own: Record<string, T.IUniform> = { tide, lines }
    if (f.steel) {
      const rust = surface('rust'),
        flakes = surface('flakes')
      m.map = rust.diff
      if (quality) m.normalMap = rust.nor
      Object.assign(own, {
        rustA: { value: rust.arh },
        flakeD: { value: flakes.diff },
        flakeA: { value: flakes.arh },
        flakeN: { value: flakes.nor },
      })
    } else if (f.wood) {
      const planks = surface('planks')
      m.map = planks.diff
      if (quality) {
        m.normalMap = planks.nor
        m.roughnessMap = planks.arh
        m.aoMap = planks.arh
      }
    } else if (f.bars) own.rustA = { value: surface('rust').arh }
    else if (f.picture) {
      m.map = atlas()
      m.transparent = true
      m.depthWrite = false
      m.polygonOffset = true
      m.polygonOffsetFactor = m.polygonOffsetUnits = -2
    }
    if (f.glow) {
      m.emissive.setHex(0xffb35c)
      m.emissiveIntensity = f.glow
    }
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, own)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\n' + vertex)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + carry)
      if (f.wood) s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', wooden)
      let body = s.fragmentShader.replace(
        '#include <common>',
        '#include <common>\n' + pars + (f.steel ? steelPars : f.bars ? barPars : f.sand ? sandPars : '')
      )
      if (f.steel)
        body = body
          .replace('#include <map_fragment>', steelMap)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*roomy.y;')
          .replace('#include <normal_fragment_maps>', steelNormal)
          .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(.55,1.,roomy.x);')
      else if (f.sand)
        body = body
          .replace('#include <map_fragment>', drifted)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.34,soak);')
          .replace('#include <normal_fragment_maps>', grains)
      else if (f.water)
        body = body
          .replace('#include <common>', '#include <common>\nfloat scum;' + grit)
          .replace('#include <map_fragment>', stagnant)
          .replace('#include <normal_fragment_maps>', ripple)
      else
        body = body.replace(
          '#include <map_fragment>',
          (f.bars ? bars : '#include <map_fragment>\n') +
            (f.picture ? 'diffuseColor.a*=vSkin.x;' : f.wood ? weathered : 'diffuseColor.rgb*=vTone;')
        )
      if (f.shiny)
        body = body
          .replace(
            '#include <roughnessmap_fragment>',
            'float roughnessFactor=vShine<.2?.86:vShine<.5?.34:vShine<.8?.38:.1;'
          )
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vShine>.5&&vShine<.8?.75:0.;')
      body = body.replace('#include <lights_fragment_end>', ambient)
      if (f.mirror)
        body = body.replace('#include <opaque_fragment>', '#include <opaque_fragment>' + gloss(f.mirror))
      s.fragmentShader = body
    }
    m.customProgramCacheKey = () => 'evangelia-' + name
    made.set(name, m)
    return m
  }
}
const wooden = /*glsl*/ `
#include <uv_vertex>
#ifdef USE_MAP
 vMapUv=uv/1.8;
#endif
#ifdef USE_NORMALMAP
 vNormalMapUv=uv/1.8;
#endif
#ifdef USE_ROUGHNESSMAP
 vRoughnessMapUv=uv/1.8;
#endif
#ifdef USE_AOMAP
 vAoMapUv=uv/1.8;
#endif`
/** Teak left to the sun goes silver. Paint on joinery hides most of the grain. */
const weathered = /*glsl*/ `
 {float grey=dot(diffuseColor.rgb,vec3(.3333));
 diffuseColor.rgb=mix(vec3(grey)*vTone*2.6,vTone*(.7+.9*grey),vSkin.x);}`
/** Bearing bars with twisted cross rods. Their share of each pixel is worked
 * out exactly, so they thin into an even tone with distance and never shimmer.
 * The bars stand on edge: seen from the side they close up. */
const barPars = /*glsl*/ `
uniform sampler2D rustA;
${tall}
vec2 crossed(vec2 x,vec2 w,vec2 p,vec2 h){
 vec2 a=(x-w*.5)/p,b=(x+w*.5)/p;
 return clamp((floor(b)*h+clamp(fract(b)*p,vec2(0.),h)-floor(a)*h-clamp(fract(a)*p,vec2(0.),h))/w,0.,1.);}
`
const bars = /*glsl*/ `
 {vec2 w=fwidth(vPlate)+1e-4;
 vec2 share=crossed(vPlate,w,vec2(.04,.1),vec2(.0075,.007));
 float top=1.-(1.-share.x)*(1.-share.y);
 vec3 flat3=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
 float c=abs(dot(flat3,normalize(vViewPosition)));
 float side=min(.9,.42*sqrt(1.-c*c)/max(c,.04));
 diffuseColor.a=top+(1.-top)*side;
 float worn=smoothstep(.3,.75,tall(texture2D(rustA,vPlate*.23))*.6+tall(texture2D(rustA,vPlate*1.3))*.4);
 diffuseColor.rgb*=mix(vec3(.62),vec3(.62,.36,.22),worn)*mix(.34,1.,top/max(diffuseColor.a,.001));}`
const grit = /*glsl*/ `
float speck(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float drift(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
 return mix(mix(speck(i),speck(i+vec2(1,0)),f.x),mix(speck(i+vec2(0,1)),speck(i+1.),f.x),f.y);}
`
const sandPars = /*glsl*/ `
float soak,heap;
${grit}`
/** Beach sand combed by the water that comes and goes under it, darker as
 * far as the last swell reached. */
const drifted = /*glsl*/ `
 {vec2 p=vPlate;
 float far=fwidth(p.x)+fwidth(p.y);
 float a=drift(p*.8)*.65+drift(p*2.1+7.)*.35,b=drift(p*5.3+3.);
 float c=mix(.5,drift(p*85.)*.6+drift(p*41.)*.4,1.-smoothstep(.006,.022,far));
 float comb=sin(p.x*17.+p.y*5.+a*9.)*.5+.5;
 comb=mix(.5,comb*comb,1.-smoothstep(.05,.16,far))*smoothstep(.25,.6,b*.5+a*.5);
 float above=vShip.y-vShip.z*${list.toFixed(3)}-.24;
 soak=1.-smoothstep(.03,.26,above+(a-.5)*.3+(b-.5)*.07);
 heap=comb*.011+b*.016+c*.0022;
 vec3 dry=vTone*(.72+.28*a)*(.88+.16*comb)*(.74+.52*c);
 // A little of the ship in every handful.
 dry=mix(dry,dry*vec3(.84,.6,.44),smoothstep(.58,.85,a*.6+b*.4)*.6);
 diffuseColor.rgb=dry*mix(1.,.4,soak);}`
const grains = /*glsl*/ `
 {vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition);
 vec3 u=cross(py,normal),v=cross(normal,px);
 float det=dot(px,u);
 normal=normalize(abs(det)*normal+sign(det)*(dFdx(heap)*u+dFdy(heap)*v)*(1.-.7*soak));}`
/** Black water with rust dust gathered in the corners. */
const stagnant = /*glsl*/ `
 vec2 p=vPlate+vec2(sin(tide*.11+vPlate.y*.4),cos(tide*.09+vPlate.x*.3))*.35;
 float dust=drift(p*.9)*.6+drift(p*3.1)*.4;
 scum=smoothstep(.55,.85,dust)*.6;
 diffuseColor.rgb=mix(vec3(.007,.016,.013),vec3(.075,.045,.022)*(.6+dust),scum);`
const ripple = /*glsl*/ `
 {vec2 p=vPlate;
 vec2 g=vec2(0.);
 for(int i=0;i<5;i++){float k=float(i),a=k*2.4+.6;
  vec2 d=vec2(cos(a),sin(a));
  float f=1.6+k*1.45;
  g+=d*cos(dot(p,d)*f-tide*(1.1+.45*k)+k*1.7)*(.021-.002*k);}
 normal=normalize((viewMatrix*vec4(g.x,1.,g.y,0.)).xyz)*faceDirection;}`

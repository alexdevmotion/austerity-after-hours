import * as T from 'three'
import { gloss } from '../../gloss.ts'
import { surface } from '../../natural.ts'
import { goal, pitch, plot } from './layout.ts'
import { beam } from './stands.ts'

/** Turf, chalk, worn goalmouths, the cinder track and the trodden earth
 * around it, on one sheet. Everything below is in metres from the middle of
 * the pitch, x across and y along it. */
export const lawn = /* glsl */ `
#define HALF vec2(${(pitch.w / 2).toFixed(1)},${(pitch.d / 2).toFixed(1)})
float hash2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float cloud2(vec2 p){return noise2(p)*.55+noise2(p*2.13+7.1)*.28+noise2(p*4.4+3.7)*.17;}
/** How far the studs have won: 0 is lawn, 1 bare wet earth. */
float worn(vec2 p){
  vec2 m=vec2(p.x,abs(p.y)-HALF.y);
  float mouth=1.05-length((m-vec2(0.,-1.2))/vec2(5.2,3.7));
  float spot=.62-length((m-vec2(0.,-11.))/vec2(1.5,1.2));
  float arc=.42-length((m-vec2(0.,-19.5))/vec2(5.5,2.6));
  float middle=.5-length(p/vec2(3.4,2.6));
  float lane=.44-abs(abs(p.x)-HALF.x+1.1)*.55-abs(p.y)*.004;
  return clamp(max(max(mouth*1.15,max(spot,arc)),max(middle,lane))+(cloud2(p*.62)-.5)*.62,0.,1.);
}
float strokeAt(float d,float w){float a=fwidth(d)*.8+.004;return 1.-smoothstep(w-a,w+a,abs(d));}
float chalk(vec2 p){
  float W=.055;
  vec2 q=abs(p);
  float inX=1.-step(HALF.x+.06,q.x),inY=1.-step(HALF.y+.06,q.y);
  float l=max(strokeAt(q.x-HALF.x,W)*inY,strokeAt(q.y-HALF.y,W)*inX);
  l=max(l,strokeAt(p.y,W)*inX);
  l=max(l,strokeAt(length(p)-9.15,W));
  l=max(l,1.-smoothstep(.1,.13,length(p)));
  float e=HALF.y-q.y;
  l=max(l,strokeAt(q.x-20.16,W)*step(-.05,e)*step(e,16.55));
  l=max(l,strokeAt(e-16.5,W)*step(q.x,20.2));
  l=max(l,strokeAt(q.x-9.16,W)*step(-.05,e)*step(e,5.55));
  l=max(l,strokeAt(e-5.5,W)*step(q.x,9.2));
  l=max(l,1.-smoothstep(.11,.14,length(vec2(q.x,e-11.))));
  l=max(l,strokeAt(length(vec2(q.x,e-11.))-9.15,W)*step(16.5,e));
  l=max(l,strokeAt(length(vec2(q.x-HALF.x,e))-1.,W)*step(0.,e)*step(q.x,HALF.x));
  return l;
}
`

export interface Lamps {
  /** 0 by day, 1 with every lamp warm. */
  lit: { value: number }
}
export function pitchGround(root: T.Object3D, lamps: Lamps) {
  const w = plot.x1 - plot.x0,
    d = plot.z1 - plot.z0
  const geo = new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2)
  geo.translate(plot.x0 + w / 2, 0.022, plot.z0 + d / 2)
  const turf = surface('turf'),
    grit = surface('rubble')
  const uniforms = {
    turf: { value: turf.diff },
    turfN: { value: turf.nor },
    turfR: { value: turf.arh },
    grit: { value: grit.diff },
    gritN: { value: grit.nor },
    gritR: { value: grit.arh },
    lit: lamps.lit,
    middle: { value: new T.Vector2(pitch.x, pitch.z) },
  }
  const material = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 })
  material.name = 'Gazon'
  material.polygonOffset = true
  material.polygonOffsetFactor = -1
  material.polygonOffsetUnits = -4
  material.customProgramCacheKey = () => 'hagi-pitch'
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 at;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nat=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 at;
uniform sampler2D turf,turfN,turfR,grit,gritN,gritR;
uniform vec2 middle;
uniform float lit;
vec3 grain;float wetness,rough,mirror;
${lawn}${beam}`
      )
      .replace(
        '#include <map_fragment>',
        `
  vec2 p=at.xz-middle;
  vec2 q=abs(p);
  float far=length(vViewPosition);
  vec2 ta=at.xz*.5,tb=(mat2(.8,-.6,.6,.8)*at.xz)*.137+.31;
  float grass=smoothstep(.35,-.25,max(q.x-HALF.x-2.3,q.y-HALF.y-4.6)+(cloud2(p*.9)-.5)*1.4);
  float lane=smoothstep(.12,-.12,abs(q.x-HALF.x-${(2.6 + 3.3).toFixed(1)})-3.3+(noise2(p*2.2)-.5)*.16);
  float bare=worn(p)*grass;
  // Two scales of the same photograph, so that no tile is ever seen twice.
  vec3 ga=texture2D(turf,ta).rgb,gb=texture2D(turf,tb).rgb;
  // The photograph is of a dry meadow. A watered pitch is cooler and deeper.
  vec3 green=ga*mix(vec3(1.),gb/vec3(.115,.125,.05),.42);
  green=mix(vec3(dot(green,vec3(.3,.6,.1))),green,.72)*vec3(.35,.66,.51);
  vec3 na=texture2D(turfN,ta).xyz*2.-1.;
  vec3 ra=texture2D(turfR,ta).rgb;
  vec2 ua=at.xz*.5+.13,ub=(mat2(.6,.8,-.8,.6)*at.xz)*.19;
  vec3 sa=texture2D(grit,ua).rgb,sb=texture2D(grit,ub).rgb;
  vec3 ns=texture2D(gritN,ua).xyz*2.-1.;
  vec3 rs=texture2D(gritR,ua).rgb;
  float stone=dot(sa,vec3(.34))*(.55+1.1*dot(sb,vec3(.34)));
  // Cut up and down in five-metre swathes. The blades lean away from the
  // mower, so each swathe is pale from one end and dark from the other.
  float swathe=sign(sin(p.y*3.14159/5.25));
  float edge=clamp(abs(sin(p.y*3.14159/5.25))*9.,0.,1.);
  vec3 toEye=normalize(cameraPosition-at);
  float lean=swathe*edge*step(q.y,HALF.y)*step(q.x,HALF.x);
  green*=1.+lean*(.13+.27*toEye.z);
  float dry=cloud2(p*.21+4.);
  green*=mix(vec3(.93,1.,.86),vec3(1.2,1.04,.82),dry*dry);
  green*=.82+.36*cloud2(p*1.7);
  // Far off the tufts melt together and the lawn turns smooth and deep.
  green=mix(green,vec3(.027,.055,.023)*(1.+lean*(.16+.34*toEye.z)),smoothstep(26.,95.,far)*.62);
  vec3 mud=mix(vec3(.15,.112,.07),vec3(.27,.21,.14),stone)*(.75+.8*stone);
  vec3 cinder=mix(vec3(.19,.066,.036),vec3(.33,.13,.075),stone*1.3)*(.72+.6*cloud2(p*1.3));
  cinder=mix(cinder,vec3(.33,.31,.28),.3*strokeAt(mod(q.x-HALF.x-2.6,1.22)-.61,.03)*smoothstep(.35,.7,noise2(p*vec2(3.,.8))));
  vec3 earth=mix(vec3(.13,.115,.095),vec3(.21,.185,.15),stone)*(.65+.7*cloud2(p*.5));
  earth=mix(earth,green*vec3(.9,.86,.8),smoothstep(.52,.66,cloud2(p*.37+9.)));
  float blend=smoothstep(.32,.62,bare+(ra.b-.5)*.5);
  vec3 base=mix(mix(earth,cinder,lane),mix(green,mud,blend),grass);
  float soft=grass*(1.-blend);
  // Rain stands in the studmarks and along the inside of the track.
  float dip=cloud2(p*.55+21.);
  float pool=smoothstep(.6,.72,dip+blend*.03*grass+lane*.05-.04)*(1.-soft);
  rough=mix(mix(.93,.8,rs.g),mix(.56,.86,ra.g),soft);
  rough+=soft*.24*smoothstep(12.,48.,far);
  // A puddle has a shore, not a glowing outline.
  rough=mix(rough,.09,smoothstep(.7,.82,pool));
  base*=1.-.42*pool;
  float line=chalk(p)*step(q.x,HALF.x+.1)*step(q.y,HALF.y+.1);
  line*=smoothstep(.16,.5,noise2(p*7.)+noise2(p*31.)*.32+.22-blend*.3);
  base=mix(base,vec3(.62,.63,.6)*(.75+.35*ra.b),line*.86);
  rough=mix(rough,.8,line);
  wetness=mix(.42,1.,pool);
  grain=mix(vec3(ns.xy*.8,ns.z),vec3(na.xy*1.15,na.z),soft);
  grain=normalize(mix(grain,vec3(0.,0.,1.),max(smoothstep(.1,.6,pool)*.97,smoothstep(14.,70.,far)*.8)));
  float ao=mix(rs.r,ra.r,soft);
  diffuseColor.rgb=base*mix(.6,1.,ao);
  // Rain on the blades and in the puddles. Blades only shine at a glance, and
  // far too roughly to show whose shirt it is.
  float glance=pow(1.-clamp(toEye.y,0.,1.),4.);
  mirror=mix(.05+.1*glance*soft,.86,pool)*(1.-line*.6);
  // The lamps are aimed at the field. The track and the corners get the rest.
  diffuseColor.rgb*=mix(1.,beam(at),lit);
`
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough;')
      .replace(
        '#include <normal_fragment_maps>',
        'normal=normalize((viewMatrix*vec4(normalize(vec3(grain.x,grain.z,-grain.y)),0.)).xyz);'
      )
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>' + gloss('mirror'))
  }
  const mesh = new T.Mesh(geo, material)
  mesh.name = 'Terenul'
  mesh.receiveShadow = true
  root.add(mesh)
  return mesh
}
export { goal }

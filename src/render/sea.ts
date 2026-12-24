import * as T from 'three'
import { terrainSize } from '../fringe.ts'
import { windRipples } from './wind.ts'
import { coast } from '../litoral.ts'
import { wreckHull } from '../city/litoral/hulls.ts'
import { airShader } from './air.ts'

// Keep the grid anchored to the coast. The columns are fine enough for the
// falling side of a wave on the bar and coarser over the distant deep water.
function swells() {
  const x = 106,
    z = 280
  const mesh = new T.PlaneGeometry(1, 1, x, z)
  const p = mesh.getAttribute('position')
  for (let j = 0; j <= z; j++) {
    const v = (j / z) * 2 - 1
    for (let i = 0; i <= x; i++) {
      const u = i / x
      p.setXYZ(
        i + j * (x + 1),
        1020 + u * 130 + u ** 3 * 337,
        0,
        v * 196 + Math.sign(v) * Math.max(0, Math.abs(v) - 0.6) ** 3 * 2420
      )
    }
  }
  mesh.deleteAttribute('normal')
  mesh.deleteAttribute('uv')
  mesh.computeBoundingSphere()
  return mesh
}

/** The six wave trains share their elevation and slope. This keeps sun
 * reflections attached to the crests on both sides of the hull. */
const seaVertex = /*glsl*/ `
#include <common>
#include <shadowmap_pars_vertex>
uniform float time;
uniform sampler2D terrain;
uniform mat4 reflection;
varying vec3 world;
varying vec4 proj;
varying vec4 water;
varying float depth;
void main(){
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  depth=texture2D(terrain,p.xz/${terrainSize}.+.5).r*64.-32.;
  vec3 phase=vec3(dot(p.xz,vec2(.34,.104)),dot(p.xz,vec2(.191,-.061)),dot(p.xz,vec2(.53,-.196)))+
    time*vec3(1.874,1.403,2.351);
  vec3 crest=sin(phase);
  vec3 strength=vec3(.162,.11,.057);
  vec3 curl=cos(phase)*strength;
  vec2 slope=vec2(dot(curl,vec3(.34,.191,.53)),dot(curl,vec3(.104,-.061,-.196)));
  float bar=smoothstep(.12,4.2,depth);
  float away=smoothstep(0.,38.,depth);
  float verge=smoothstep(554.,673.,p.z)*(1.-smoothstep(1116.,1229.,p.z))*smoothstep(1020.,1071.,p.x);
  float h=dot(crest,strength);
  float standing=.47+.12*crest.y;
  float amplitude=mix(standing,1.,away)*bar*verge;
  // Below the dry lip the beach plane occludes the tessellated mesh.
  p.y=p.x<1003.?.012:(.368+h)*amplitude-.012;
  water=vec4(-slope.xy*amplitude,crest.x,amplitude);
  world=p;
  proj=reflection*vec4(world,1.);
  vec4 worldPosition=vec4(world,1.);
  vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
  #include <shadowmap_vertex>
}`

// The deck and the waves are separate surfaces. Evaluate the live water
// sample inside the pitched hull, keeping the bilge dry as the boat rolls.
export const dryWell = /*glsl*/ `
uniform mat4 boatInverse;
bool well(vec3 p){
  if(boatInverse[3].w<.5)return false;
  vec3 v=(boatInverse*vec4(p,1.)).xyz;
  if(abs(v.x)>.8 || v.z< -1.803 || v.z>2.267)return false;
  float u=abs((v.z+.215)/2.49);
  float keel=-.52+.38*u*u*u;
  float rail=.114+(.103+.047*sign(v.z))*u*u*u;
  float f=clamp((v.y-keel)/(rail-keel),0.,1.);
  float width=(.788-.759*pow(u,2.51))*(.551+.449*sqrt(f));
  return abs(v.x)<width-.024;
}`

/** The sea stops at the plates of the E. Evangelia: her holds have still
 * water of their own, and a visitor stands in it. */
const wreckHold = /*glsl*/ `
bool hold(vec2 p){
  p-=vec2(${coast.wreck.x}.,${coast.wreck.z}.);
  vec2 q=vec2(p.x*${Math.cos(wreckHull.yaw).toFixed(6)}-p.y*${Math.sin(wreckHull.yaw).toFixed(6)},
    p.x*${Math.sin(wreckHull.yaw).toFixed(6)}+p.y*${Math.cos(wreckHull.yaw).toFixed(6)});
  return q.x>-17.&&q.x<30.&&abs(q.y)<8.36;
}`

const seaFragment = /*glsl*/ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform float dusk,wet,time,fogLimit;
uniform sampler2D mirror,grain,wind,terrain;
uniform vec3 solarDir,sunColor;
${airShader}
varying vec3 world;
varying vec4 proj,water;
varying float depth;
${dryWell}
${wreckHold}
void main(){
  vec2 p=world.xz;
  bool pond=p.x<1003.;
  float shore=pond ? texture2D(terrain,p/${terrainSize}.+.5).r*64.-32. : depth;
  if(shore<.07||well(world)||hold(p))discard;
  vec3 eye=cameraPosition-world;
  float dist=length(eye);
  eye*=1./max(.0001,dist);

  // The head wave is slow. Shorter trains run up its face at different
  // speeds. Rotate their gradients back to the same horizontal basis.
  float t=pond?time*.46:time;
  float breakers=1.-smoothstep(.72,10.2,shore);
  float calm=pond?.52:1.;
  vec2 st=p+water.xy*1.35;
  const mat2 a=mat2(.868,-.496,.496,.868);
  const mat2 b=mat2(.811,.585,-.585,.811);
  vec4 A=texture2D(wind,st*.074+t*vec2(.121,.014))-.5;
  vec4 B=texture2D(wind,a*st*.168+t*vec2(.152,-.036)+A.xy*.027)-.5;
  vec4 C=texture2D(wind,b*st*.411+t*vec2(.199,.057)+B.xy*.038)-.5;
  vec4 D=texture2D(wind,st*1.31+t*vec2(.314,.056)+C.xy*.039)-.5;
  vec2 slope=water.xy+calm*(A.xy*.404+(B.xy*a)*.298+(C.xy*b)*.206+D.xy*.124);
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  float facing=saturate(dot(n,eye));
  float fres=pow(1.-facing,4.);
  vec3 r=reflect(-eye,n);
  float shadow=getShadowMask();
  float sun=shadow*(1.-dusk);
  float crest=water.z*.5+.5;
  float height=A.z*.76+B.z*.57+C.z*.23;
  float streak=texture2D(grain,p*vec2(.0013,.00078)+time*vec2(.00033,-.00015)).x;

  // Project a point on the reflected ray into the shared planar capture.
  // Limit distortion near geometry and fade out to analytic sky before
  // an offset can stretch the final column of reflected pixels.
  vec3 bent=(viewMatrix*vec4(r.x+eye.x, r.y-eye.y, r.z+eye.z,0.)).xyz;
  vec2 uv=proj.xy/max(proj.w,.001)*.5+.5;
  float offset=mix(.271,.105,smoothstep(3.,68.,dist));
  uv+=bent.xy*vec2(.75,1.12)*offset;
  float edge=saturate((.497-max(abs(uv.x-.5),abs(uv.y-.5)))*23.);
  vec3 sampleLight=texture2D(mirror,uv).rgb*.54;
  sampleLight+=texture2D(mirror,uv+vec2(.0017,.0025)).rgb*.23;
  sampleLight+=texture2D(mirror,uv-vec2(.0017,.0025)).rgb*.23;
  float angular=saturate(r.y);
  vec3 sky=mix(airlight(normalize(vec3(r.x,abs(r.y),r.z)))*.98,vec3(.047,.231,.473)*(1.-dusk*.82),smoothstep(.025,.68,angular));
  vec3 reflected=mix(sky,sampleLight,wet*edge*.94);

  // Shorter paths come back greener. The lake is sheltered behind the
  // promenade while offshore water has a cooler, much darker column.
  float path=shore/(.38+.62*max(.12,facing));
  vec3 deep=pond?vec3(.012,.148,.157):vec3(.007,.063,.118);
  vec3 light=pond?vec3(.055,.302,.233):vec3(.026,.216,.233);
  vec3 body=mix(deep,light,exp(-.099*path));
  float sunThrough=saturate(dot(vec3(n.x,.38,n.z),solarDir));
  body+=vec3(.005,.084,.093)*(.34+.37*streak+.62*height+crest*.18)*(.39+1.12*sunThrough);
  body*=1.-dusk*.883;
  body*=.65+.35*shadow;
  // The broken bands in the shallows refract across the bottom. Keep the
  // reflected sky clear of the hull's own shadow.
  float caustic=1.-smoothstep(.008,.139,abs(A.w+B.z*.76+C.z*.58));
  float bed=(1.-smoothstep(1.,8.5,path))*(1.-fres);
  vec3 bottom=mix(vec3(.104,.355,.262),vec3(.268,.625,.448),caustic)*(.8+height*.56)*sun;
  body=mix(body,bottom,bed*.74);
  vec3 c=mix(body,reflected,.052+.808*fres);
  vec3 halfVector=normalize(eye+solarDir);
  float spec=saturate(dot(n,halfVector));
  float sunWide=pow(spec,53.);
  float spark=pow(spec,1237.);
  float glitter=(.63*sunWide+2.18*pow(spec,283.)+6.78*spark);
  c+=sunColor*sun*glitter*(.52+.58*A.w+.31*streak);
  c+=vec3(.031,.094,.114)*saturate(crest+height-.46)*calm*(1.-fres)*sun;

  // Only steep crests spill. Small eddies pull the bubbles apart before
  // the next set arrives. No ocean whitecaps on the sheltered lagoon.
  float bubbles=saturate(.51+.84*C.w+.62*D.w+.32*B.z);
  float stripe=crest+.42*height+.35*A.w+.16*B.w+.118*streak;
  float spill=smoothstep(1.285-.26*breakers,1.44-.22*breakers,stripe);
  float fizz=(1.-smoothstep(.073,.94,shore+.68*B.w+.32*D.w-.31*A.x));
  float foam=pond?.125*fizz:max(spill*(.216+breakers*.662),fizz)*(.34+.77*bubbles);
  c=mix(c,vec3(.677,.791,.813)*(.86+.14*shadow)*(1.-.78*dusk),saturate(foam));
  c=inAir(c,world-cameraPosition,1.,min(334.,fogLimit*1.45));
  gl_FragColor=vec4(c,smoothstep(.04,1.48,shore+B.x*.51));
  #include <colorspace_fragment>
}`

export function seaSurface(root: T.Object3D, uniforms: Record<string, T.IUniform>) {
  const material = new T.ShaderMaterial({
    lights: true,
    uniforms: { ...uniforms, wind: { value: windRipples() } },
    transparent: true,
    vertexShader: seaVertex,
    fragmentShader: seaFragment,
  })
  const water = new T.Mesh(swells(), material)
  water.name = 'Marea Neagră'
  const lagoon = new T.Mesh(new T.PlaneGeometry(104, 96, 8, 8).rotateX(-Math.PI / 2), material)
  lagoon.name = 'Lacul Costinești'
  lagoon.position.set(coast.lake.x, 0, coast.lake.z)
  water.receiveShadow = lagoon.receiveShadow = true
  root.add(water, lagoon)
  return (camera: T.Camera) => {
    const { x, z } = camera.position
    lagoon.visible = Math.abs(x - coast.lake.x) < 415 && Math.abs(z - coast.lake.z) < 415
    water.visible = x > 756 && z > 371 && z < 1460
    if (!water.visible) return
    // Keep vertices fixed in world space while walking. Recenter only on
    // complete rows of the near grid, with coarser rows past the breakers.
    water.position.z = 1.4 * Math.round(z / 1.4)
  }
}

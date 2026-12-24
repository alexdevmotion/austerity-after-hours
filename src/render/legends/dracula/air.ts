import * as T from 'three'
import type { Flame } from '../../../legends/dracula/plan.ts'

/** Light added on top of the picture. The target's alpha holds the gloss
 * of the floor underneath, so it is left alone. */
export const added = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneFactor,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
} as const
const { max } = Math
const noise = /*glsl*/ `
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`

const kinds = { candle: 0, lantern: 1, fire: 2, bulb: 3, moon: 4 } as const
/** Candle flames, lanterns and the log fire, each a card that turns to
 * the camera about the vertical. `size` is half its width, metres. */
export function fires(list: readonly (Flame & { size?: number })[]) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const at = new Float32Array(list.length * 4),
    kind = new Float32Array(list.length * 2)
  list.forEach((f, i) => {
    at.set([f.x, f.y, f.z, f.size ?? (f.kind === 'fire' ? 1.5 : f.kind === 'bulb' ? 0.9 : 0.42)], i * 4)
    kind.set(
      [f.kind === 'fire' ? 2 : f.kind === 'bulb' ? 3 : f.kind === 'lantern' ? 1 : 0, (i * 0.618) % 1],
      i * 2
    )
  })
  g.setAttribute('at', new T.InstancedBufferAttribute(at, 4))
  g.setAttribute('kind', new T.InstancedBufferAttribute(kind, 2))
  g.instanceCount = list.length
  const uniforms = {
    time: { value: 0 },
    lit: { value: new Array(list.length).fill(1) as number[] },
    /** A wind that is not there, -1 to 1. */
    lean: { value: 0 },
  }
  const m = new T.ShaderMaterial({
    ...added,
    uniforms,
    vertexShader: /*glsl*/ `
attribute vec4 at;attribute vec2 kind;uniform float lean,lit[${list.length}];
varying vec2 vUv;varying vec3 vKind;
void main(){
 vec3 right=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);right=normalize(right+vec3(1e-5,0.,0.));
 vUv=position.xy;vKind=vec3(kind,lit[gl_InstanceID]);
 vec3 p=at.xyz+(right*(position.x+lean*.55*max(0.,position.y+.1))+vec3(0.,position.y,0.))*at.w;
 // Clear of the wall behind it.
 vec4 eye=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 if(vKind.z<.01||vKind.x>3.5)gl_Position=vec4(2.,2.,2.,1.);
}`,
    fragmentShader: /*glsl*/ `
varying vec2 vUv;varying vec3 vKind;uniform float time;
${noise}
void main(){
 float s=vKind.y*40.,r=length(vUv);
 vec3 c=vec3(0.);
 if(vKind.x>2.5){
  c=vec3(1.,.74,.42)*(exp(-r*r*7.)*.09+smoothstep(.12,.05,r)*2.8);
 }else if(vKind.x>1.5){
  vec2 p=vec2(vUv.x*1.08,vUv.y*1.25+.42);
  float t=time*1.7,lick=soft(vec2(p.x*3.6+s,p.y*2.4-t*1.9))*.62+soft(vec2(p.x*8.,p.y*5.-t*3.1))*.38;
  float body=1.-smoothstep(.12,.62,abs(p.x)+max(0.,p.y)*.42);
  float h=p.y+.12-(lick-.18)*.82*body;
  float f=smoothstep(.16,-.12,h)*smoothstep(-.3,-.08,p.y)*body;
  c=mix(vec3(1.1,.2,.03),vec3(1.7,.72,.16),smoothstep(.25,.75,f))*f*1.25+vec3(1.5,1.05,.45)*pow(f,5.)*.7;
  float spark=step(.994,hash(floor(vec2(p.x*34.,p.y*30.-t*9.))))*smoothstep(.62,.1,abs(p.x))*step(0.,p.y)*smoothstep(.9,.2,p.y);
  c+=vec3(3.,1.1,.25)*spark;
  c+=vec3(.9,.3,.07)*exp(-r*r*3.4)*.16;
 }else{
  // Teardrop in centimetres, leaning with the draught.
  vec2 p=vUv*9.;
  float sway=(soft(vec2(time*1.3+s,s))-.5)*.9;
  p.x-=sway*max(0.,p.y+.4)*.32;
  float tall=1.12+.2*soft(vec2(time*5.1+s,3.));
  float y=(p.y+.55)/tall;
  float w=.33*sqrt(max(0.,y))*(1.-smoothstep(.12,1.35,y))*1.9;
  float f=smoothstep(w+.06,w-.1,abs(p.x))*step(0.,y)*smoothstep(1.4,1.05,y);
  c=mix(vec3(1.3,.5,.1),vec3(2.7,1.9,.95),f*smoothstep(1.2,.2,y))*f;
  c+=vec3(.12,.2,.75)*f*smoothstep(.22,.0,y);
  float beat=.86+.14*soft(vec2(time*6.+s,7.));
  c+=vec3(1.,.5,.17)*(exp(-r*r*15.)*.34+exp(-r*3.6)*.06*(1.-smoothstep(.7,1.,r)))*beat*(vKind.x>.5?1.35:1.);
 }
 gl_FragColor=vec4(c*vKind.z*(1.-smoothstep(.82,1.,r)),1.);
}`,
  })
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Flăcări'
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  const place = g.getAttribute('at') as T.InstancedBufferAttribute
  return {
    mesh,
    uniforms,
    move(i: number, x: number, y: number, z: number, size = place.getW(i)) {
      place.setXYZW(i, x, y, z, size)
      place.needsUpdate = true
    },
  }
}

/** Sun or moon through a window, as a slab of lit dust. It is drawn in two
 * parts, before and beyond Ilie: the far one lies at his depth, so that the
 * dust behind him is not added over his coat. */
export type Beam = { wall: number; into: 1 | -1; at: number; w: number; y0: number; y1: number }
export type Beams = ReturnType<typeof beams>
export function beams(list: readonly Beam[], quality: number) {
  const n = list.length
  const box = new T.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0)
  const g = new T.InstancedBufferGeometry()
  g.setIndex(box.index)
  g.setAttribute('position', box.getAttribute('position'))
  const frame = new Float32Array(n * 4),
    pane = new Float32Array(n * 2)
  list.forEach((b, i) => {
    frame.set([b.wall, b.into, b.at, b.w], i * 4)
    pane.set([b.y0, b.y1], i * 2)
  })
  g.setAttribute('frame', new T.InstancedBufferAttribute(frame, 4))
  g.setAttribute('pane', new T.InstancedBufferAttribute(pane, 2))
  g.instanceCount = n
  const uniforms = {
    time: { value: 0 },
    /** Tangent of the elevation, sideways slope, length. */
    fall: { value: new T.Vector3(0.5, 0.24, 14) },
    colour: { value: new T.Color() },
    power: { value: new Array(n).fill(0) as number[] },
    ground: { value: 0 },
    /** Where the camera looks, and how far along that the parts meet. */
    split: { value: new T.Vector4(0, 0, -1, 0) },
  }
  const shader = {
    vertexShader: /*glsl*/ `
attribute vec4 frame;attribute vec2 pane;uniform vec3 fall;uniform float power[${n}];uniform vec4 split;
varying vec3 vWorld;varying vec4 vFrame;varying vec3 vPane;
void main(){
 float u=position.x*fall.z,y=mix(pane.x,pane.y,position.y)-fall.x*u,z=frame.z+position.z*frame.w+fall.y*u;
 vWorld=vec3(frame.x+frame.y*u,y,z);vFrame=frame;vPane=vec3(pane,power[gl_InstanceID]);
 gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
 #ifdef BEYOND
  float at=max(split.w,.07),depth=(projectionMatrix[3][2]-projectionMatrix[2][2]*at)/at*gl_Position.w;
  #ifdef WITHIN
   gl_Position.z=depth;
  #else
   gl_Position.z=max(gl_Position.z,depth);
  #endif
 #endif
 if(vPane.z<.004)gl_Position=vec4(2.,2.,2.,1.);
}`,
    fragmentShader: /*glsl*/ `
varying vec3 vWorld;varying vec4 vFrame;varying vec3 vPane;
uniform vec3 fall,colour;uniform float time,ground;uniform vec4 split;
${noise}
vec3 slab(vec3 p){float u=(p.x-vFrame.x)*vFrame.y;return vec3(u,p.y+fall.x*u,p.z-fall.y*u-vFrame.z);}
void main(){
 vec3 eye=slab(cameraPosition),aim=slab(vWorld)-eye;
 vec3 lo=vec3(0.,vPane.x,-.5*vFrame.w),hi=vec3(fall.z,vPane.y,.5*vFrame.w);
 vec3 a=(lo-eye)/aim,b=(hi-eye)/aim,near=min(a,b),far=max(a,b);
 float t0=max(0.,max(near.x,max(near.y,near.z))),t1=min(far.x,min(far.y,far.z));
 // The floor cuts it off, the air does not.
 float d=vWorld.y-cameraPosition.y;
 if(d<0.)t1=min(t1,(ground-cameraPosition.y)/d);
 vec3 way=vWorld-cameraPosition;
 float meet=split.w/max(dot(way,split.xyz),1e-4);
 #ifdef BEYOND
  t0=max(t0,meet);const int n=${quality ? 7 : 3};
 #else
  t1=min(t1,meet);const int n=${quality ? 3 : 2};
 #endif
 float span=length(way),len=(t1-t0)*span;
 if(len<=0.)discard;
 float sum=0.;
 float jitter=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 for(int i=0;i<n;i++){
  float t=mix(t0,t1,(float(i)+jitter)/float(n));
  vec3 p=eye+aim*t;
  float across=abs(p.z)/(.5*vFrame.w),up=(p.y-vPane.x)/(vPane.y-vPane.x);
  // Mullions leave their shadow in the beam.
  float bars=.55+.45*smoothstep(.03,.16,abs(p.z))*smoothstep(.02,.09,abs(fract(up*3.+.5)-.5));
  float smoke=.55+.9*soft(vec2(p.x*.7-time*.11,p.y*1.1+p.z*.8+time*.07));
  sum+=smoothstep(1.,.62,across)*smoothstep(0.,.08,up)*smoothstep(1.,.86,up)*bars*smoke*exp(-p.x*.13)
   // Dust at the end of his nose would only fog the picture.
   *smoothstep(.4,5.,t*span);
 }
 gl_FragColor=vec4(colour*(vPane.z*sum/float(n)*min(len,5.)),1.);
}`,
  }
  // Seen from outside the near faces are drawn. Standing in one, the far.
  const part = (beyond: boolean) => {
    const make = (within: boolean) =>
      new T.ShaderMaterial({
        ...added,
        ...shader,
        uniforms,
        defines: { ...(beyond && { BEYOND: '' }), ...(within && { WITHIN: '' }) },
        side: within ? T.BackSide : T.FrontSide,
        depthTest: beyond || !within,
      })
    const outer = make(false),
      inner = make(true)
    const mesh = new T.Mesh(g, outer)
    mesh.name = 'Raze'
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    return { mesh, outer, inner }
  }
  const near = part(false),
    far = part(true)
  const root = new T.Group()
  root.add(near.mesh, far.mesh)
  return {
    root,
    uniforms,
    /** `man` stands in the picture, and the dust beyond him behind him. */
    update(camera: T.Camera, man?: { x: number; z: number }) {
      const { fall, power, split } = uniforms
      const eye = camera.position,
        e = camera.matrixWorld.elements
      const reach = man ? (eye.x - man.x) * e[8] + (eye.z - man.z) * e[10] + 0.34 : 0
      split.value.set(-e[8], -e[9], -e[10], max(0, reach))
      const within = list.some((b, i) => {
        if (power.value[i] < 0.004) return false
        const u = (eye.x - b.wall) * b.into,
          y = eye.y + fall.value.x * u,
          z = eye.z - fall.value.y * u - b.at
        return u > -0.1 && u < fall.value.z && y > b.y0 - 0.1 && y < b.y1 + 0.1 && Math.abs(z) < b.w / 2 + 0.1
      })
      for (const { mesh, inner, outer } of [near, far]) mesh.material = within ? inner : outer
      root.visible = power.value.some((p) => p > 0.004)
      near.mesh.visible = reach > 0
    },
  }
}

/** Dust in the air, only seen where a beam or the torch finds it. */
export function motes(count: number, rays: Beams, list: readonly Beam[]) {
  const g = new T.BufferGeometry()
  const p = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) p.set([(i * 0.61803) % 1, (i * 0.75488) % 1, (i * 0.56984) % 1], i * 3)
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  const n = list.length
  const uniforms = {
    ...rays.uniforms,
    centre: { value: new T.Vector3() },
    scale: { value: 400 },
    windows: { value: list.map((b) => new T.Vector4(b.wall, b.into, b.at, b.w)) },
    panes: { value: list.map((b) => new T.Vector2(b.y0, b.y1)) },
    torch: { value: new T.Vector3() },
    aim: { value: new T.Vector3(0, 0, 1) },
    beam: { value: 0 },
  }
  const m = new T.ShaderMaterial({
    ...added,
    uniforms,
    vertexShader: /*glsl*/ `
uniform vec3 centre,fall,torch,aim;uniform float time,scale,beam,power[${n}];uniform vec4 windows[${n}];uniform vec2 panes[${n}];
varying float vLight;varying float vTorch;
void main(){
 vec3 size=vec3(11.,5.,11.);
 vec3 drift=vec3(sin(time*.13+position.y*40.)*.5,-time*.03+sin(time*.21+position.x*50.)*.12,cos(time*.11+position.x*44.)*.5);
 vec3 q=(fract(position+(drift-centre)/size)-.5)*size+centre;
 float light=0.;
 for(int i=0;i<${n};i++){
  float u=(q.x-windows[i].x)*windows[i].y,y=q.y+fall.x*u,z=q.z-fall.y*u-windows[i].z;
  light+=power[i]*step(0.,u)*step(panes[i].x,y)*step(y,panes[i].y)*step(abs(z),windows[i].w*.5)*exp(-u*.08);
 }
 vec3 to=q-torch;float d=length(to);
 vTorch=beam*smoothstep(.9,.97,dot(to/max(d,.01),aim))/(1.+d*d*.35);
 vLight=light*(.4+.6*sin(time*2.+position.z*90.));
 vec4 eye=viewMatrix*vec4(q,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(scale*(.006+.007*position.x)/max(.3,-eye.z),1.,7.);
 if(vLight+vTorch<.003||eye.z>-.25)gl_Position=vec4(2.,2.,2.,1.);
}`,
    fragmentShader: /*glsl*/ `
varying float vLight,vTorch;uniform vec3 colour;
void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4((colour*max(0.,vLight)*2.4+vec3(1.,.9,.7)*vTorch)*smoothstep(.5,.1,r),1.);}`,
  })
  const mesh = new T.Points(g, m)
  mesh.name = 'Praf'
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  return { mesh, uniforms }
}

import * as T from 'three'
import { mastHeight, masts, pitch } from './layout.ts'

/** 1500 W halogens in four racks of twenty-four, on a December evening. */
const rows = 4,
  columns = 6
const white = new T.Color(1, 0.93, 0.8)

export function floodlights(root: T.Object3D, lit: { value: number }, clock: { value: number }) {
  const disc = new T.CylinderGeometry(0.36, 0.3, 0.22, 14).rotateX(Math.PI / 2)
  const uniforms = { lit, clock }
  const face = new T.MeshBasicMaterial({ color: 0xffffff })
  face.name = 'Reflectoare'
  face.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 glass;varying float bulb;varying float front;'
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  glass=position.xy/.36;front=normal.z;
  bulb=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9,78.2,37.7)))*4375.85);`
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 glass;varying float bulb;varying float front;uniform float lit,clock;'
      )
      .replace(
        '#include <opaque_fragment>',
        `
  // Each tube takes its own time to strike, and one never quite settles.
  float on=smoothstep(bulb*.6,bulb*.6+.4,lit*1.02);
  on*=bulb>.97?.55+.45*step(.35,fract(clock*7.3)*fract(clock*1.7+.4)):1.;
  float core=smoothstep(1.,.1,length(glass));
  outgoingLight=front>.5?mix(vec3(.05,.055,.06),vec3(1.,.93,.8)*(2.6+13.*core),on):vec3(.035);
  #include <opaque_fragment>`
      )
      .replace('#include <fog_fragment>', '')
  }
  const lamps = new T.InstancedMesh(disc, face, masts.length * rows * columns)
  lamps.name = 'Reflectoare'
  const halo = new Float32Array(masts.length * 3)
  const aim = new Float32Array(masts.length * 3)
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    p = new T.Vector3(),
    forward = new T.Vector3(0, 0, 1),
    d = new T.Vector3(),
    one = new T.Vector3(1, 1, 1)
  masts.forEach((mast, k) => {
    const yaw = Math.atan2(pitch.x - mast.x, pitch.z - mast.z)
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < columns; j++) {
        const x = (j - (columns - 1) / 2) * 1.02,
          y = mastHeight + 0.35 + i * 0.92,
          z = 0.75 - i * 0.12
        p.set(mast.x + x * c + z * s, y, mast.z - x * s + z * c)
        // Fanned over the pitch, so that no lamp lights the same yard.
        d.set(
          pitch.x + (j - 2.5) * 9 * c - p.x,
          -p.y,
          pitch.z - (j - 2.5) * 9 * s + (i - 1.5) * 8 - p.z
        ).normalize()
        q.setFromUnitVectors(forward, d)
        lamps.setMatrixAt(k * rows * columns + i * columns + j, m.compose(p, q, one))
      }
    halo.set([mast.x + 0.9 * s, mastHeight + 1.75, mast.z + 0.9 * c], k * 3)
    d.set(pitch.x - mast.x, -mastHeight - 1, pitch.z - mast.z).normalize()
    aim.set([d.x, d.y, d.z], k * 3)
  })
  root.add(lamps)

  const card = (corners: number[]) => {
    const geo = new T.InstancedBufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    geo.setAttribute('from', new T.InstancedBufferAttribute(halo, 3))
    geo.setAttribute('aim', new T.InstancedBufferAttribute(aim, 3))
    geo.instanceCount = masts.length
    return geo
  }
  const added = {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { lit, clock, tint: { value: white } },
  }
  /** The glare of a wet lens and wet air around each rack. */
  const glare = new T.Mesh(
    card([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]),
    new T.ShaderMaterial({
      ...added,
      vertexShader: `attribute vec3 from,aim;varying vec2 uvw;varying float toMe;
void main(){
  uvw=position.xy;
  vec3 eye=cameraPosition-from;
  float far=length(eye);
  toMe=clamp(dot(eye/far,aim)*.75+.5,0.,1.);
  vec4 p=viewMatrix*vec4(from+eye/far*1.6,1.);
  p.xy+=position.xy*(6.5+far*.055);
  gl_Position=projectionMatrix*p;
}`,
      fragmentShader: `varying vec2 uvw;varying float toMe;uniform float lit;uniform vec3 tint;
void main(){
  float r=length(uvw);
  if(r>1.) discard;
  float soft=pow(1.-r,3.2)*.5+exp(-r*r*46.)*1.1;
  float ray=pow(max(0.,1.-r),2.)*exp(-uvw.y*uvw.y*900.)*.5;
  gl_FragColor=vec4(tint*(soft+ray)*lit*toMe,1.);
}`,
    })
  )
  glare.name = 'Halou'
  glare.frustumCulled = false
  glare.renderOrder = 12
  /** Drizzle and cigarette smoke crossing the light. One card a mast, always
   * turned to the camera around the axis of its beam. */
  const beam = new T.Mesh(
    card([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]),
    new T.ShaderMaterial({
      ...added,
      vertexShader: `attribute vec3 from,aim;varying vec2 uvw;varying vec3 at;varying float side;
const float REACH=62.;
void main(){
  uvw=position.xy;
  float s=position.y*REACH;
  at=from+aim*s;
  vec3 across=cross(aim,normalize(cameraPosition-at));
  side=smoothstep(.12,.7,length(across));
  at+=normalize(across+vec3(1e-4))*position.x*(3.4+s*.31);
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`,
      fragmentShader: `varying vec2 uvw;varying vec3 at;varying float side;uniform float lit,clock;uniform vec3 tint;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  float s=uvw.y;
  float edge=1.-abs(uvw.x);
  // The racks throw separate shafts that merge on the way down.
  float shafts=.8+.2*cos(uvw.x*18.)*(1.-s);
  float drift=n(at*.16+vec3(clock*.22,-clock*.05,clock*.1))*.65+n(at*.5-vec3(clock*.3,0.,0.))*.35;
  float near=smoothstep(2.,14.,distance(cameraPosition,at));
  float a=pow(edge,1.7)*pow(1.-s,1.25)*shafts*(.25+drift)*side*near;
  a*=smoothstep(0.,4.,at.y);
  gl_FragColor=vec4(tint*a*lit*.3,1.);
}`,
    })
  )
  beam.name = 'Fascicule'
  beam.frustumCulled = false
  beam.renderOrder = 11
  root.add(beam, glare)
}

/** Breath, cigarettes and wet grass: thin sheets of mist that hang in the
 * light between the pitch and the terraces and separate the two. */
export function mist(root: T.Object3D, lit: { value: number }, clock: { value: number }, quality: number) {
  const sheets: number[] = []
  const line = (x: number, z: number, w: number, h: number, a: number) => sheets.push(x, z, w, h * a)
  for (let i = -2; i <= 2; i++) {
    line(pitch.x + i * 19, pitch.z + 57.4 + (i % 2) * 0.7, 17, 1, 1)
    line(pitch.x + i * 21 + 6, pitch.z + 44 + (i % 2) * 2, 18, 1, 0.42)
    line(pitch.x + i * 21, pitch.z - 47 + (i % 2) * 4, 22, 1, 0.8)
  }
  for (let i = -3; i <= 3; i++) {
    line(pitch.x - 40 + (i % 2), pitch.z + i * 17, 15, 1, 0.8)
    line(pitch.x + 41 + (i % 2), pitch.z + i * 17, 15, 1, 0.8)
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.setAttribute('sheet', new T.InstancedBufferAttribute(new Float32Array(sheets), 4))
  geo.instanceCount = quality ? sheets.length / 4 : 10
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { lit, clock, tint: { value: white } },
      vertexShader: `attribute vec4 sheet;varying vec3 at;varying vec2 s;varying float a;
void main(){
  vec3 c=vec3(sheet.x,0.,sheet.y);
  vec2 d=normalize(cameraPosition.xz-c.xz);
  at=c+vec3(d.y,0.,-d.x)*position.x*sheet.z+vec3(0.,position.y*7.5,0.);
  s=position.xy;
  a=sheet.w*smoothstep(4.,15.,distance(cameraPosition.xz,c.xz));
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`,
      fragmentShader: `varying vec3 at;varying vec2 s;varying float a;uniform float lit,clock;uniform vec3 tint;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=vec2(at.x+at.z,at.y*1.9)*.17+vec2(clock*.09,-clock*.02);
  float f=n(p)*.55+n(p*2.3+vec2(clock*.05,3.))*.3+n(p*5.1)*.15;
  float w=(1.-s.x*s.x)*smoothstep(0.,.09,s.y)*pow(1.-s.y,1.4);
  gl_FragColor=vec4(tint*.62,w*smoothstep(.22,.85,f)*a*lit*.3);
}`,
    })
  )
  mesh.name = 'Abur'
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  root.add(mesh)
}

const lean = new T.Vector3(),
  tip = new T.Vector3(),
  heel = new T.Vector3()
/** The other three racks throw shadows too: long, soft and pale. Each is
 * drawn from the boots to the head of the man who stands in the light. */
export function shades(root: T.Object3D, lit: { value: number }, most: number) {
  const racks = masts.slice(1)
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const from = new T.InstancedBufferAttribute(new Float32Array(most * racks.length * 4), 4).setUsage(
    T.DynamicDrawUsage
  )
  const to = new T.InstancedBufferAttribute(new Float32Array(most * racks.length * 3), 3).setUsage(
    T.DynamicDrawUsage
  )
  geo.setAttribute('from', from)
  geo.setAttribute('to', to)
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { lit },
      vertexShader: `attribute vec4 from;attribute vec3 to;varying vec3 s;
void main(){
  vec2 a=from.xy,b=to.xy,d=b-a;
  float l=max(.05,length(d));d/=l;
  // Leave room for a soft edge past the head and the heels.
  float t=position.y*(l+.5)-.2;
  vec2 g=a+d*t+vec2(-d.y,d.x)*position.x*from.z;
  s=vec3(position.x,t/l,from.w);
  gl_Position=projectionMatrix*viewMatrix*vec4(g.x,.034,g.y,1.);
}`,
      fragmentShader: `varying vec3 s;uniform float lit;
void main(){
  float u=clamp(s.y,0.,1.),x=abs(s.x);
  // Two legs, a trunk, a head: enough for the eye to finish the rest.
  float legs=(1.-smoothstep(.0,.2,abs(x-.27*(1.-u*1.5))))*(1.-smoothstep(.42,.52,u));
  float trunk=(1.-smoothstep(.22,.62,x))*smoothstep(.38,.5,u)*(1.-smoothstep(.78,.9,u));
  float head=1.-smoothstep(.5,1.,length(vec2(x*2.6,(u-.94)*9.)));
  float a=max(max(legs*.9,trunk),head);
  a*=smoothstep(-.06,.03,s.y)*(1.-smoothstep(1.,1.12,s.y));
  a*=mix(1.,.5,u);
  gl_FragColor=vec4(.006,.012,.012,a*lit*.42*s.z);
}`,
    })
  )
  mesh.name = 'Umbrele nocturnei'
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  root.add(mesh)
  let n = 0
  const cast = (from: T.Vector3, m: (typeof racks)[number], out: T.Vector3) => {
    const k = mastHeight / Math.max(4, mastHeight - from.y)
    return out.set(m.x + (from.x - m.x) * k, 0, m.z + (from.z - m.z) * k)
  }
  return {
    begin() {
      n = 0
    },
    /** Boots and crown of somebody standing, lying or flying. */
    add(feet: T.Vector3, head: T.Vector3, wide = 0.42) {
      if (lit.value < 0.02 || n >= most * racks.length) return
      for (const m of racks) {
        cast(feet, m, heel)
        cast(head, m, tip)
        lean.subVectors(tip, heel)
        from.setXYZW(n, heel.x, heel.z, wide, 1)
        to.setXYZ(n, tip.x, tip.z, lean.length())
        n++
      }
    },
    end() {
      geo.instanceCount = n
      mesh.visible = n > 0
      from.needsUpdate = to.needsUpdate = true
    },
  }
}

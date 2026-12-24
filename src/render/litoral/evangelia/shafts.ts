import * as T from 'three'
import { hatch, roomAt, walls, type Zone } from '../../../litoral/epava/plan.ts'
import { lights, wounds } from './light.ts'
import { boat } from './sizes.ts'

type Beam = {
  zone: Zone
  at: [number, number, number]
  into: [number, number, number]
  r: number
  long: number
  power: number
}
/** Every opening the sun can look through, with the way it faces. */
const beams: Beam[] = []
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 3; j++)
    beams.push({
      zone: 'hold',
      at: [hatch.x0 + 1 + i * 2.6, 6.2, (j - 1) * 3.1 + (i % 2) * 0.7],
      into: [0, -1, 0],
      r: 0.7 + 0.35 * ((i * 7 + j * 3) % 3),
      long: 8.5,
      power: 0.5,
    })
// The skylight's own bars cut one shaft into slats.
for (let i = 0; i < 4; i++)
  beams.push({
    zone: 'engine',
    at: [lights.engine.x0 + 0.5 + i * 0.84, boat.top - 0.1, -0.35],
    into: [0, -1, 0],
    r: 0.4,
    long: 15.5,
    power: 3.4,
  })
for (const l of lights.boilers)
  for (const e of [-0.4, 0.4])
    beams.push({
      zone: 'boilers',
      at: [(l.x0 + l.x1) / 2, 6, (l.z0 + l.z1) / 2 + e],
      into: [0, -1, 0],
      r: 0.42,
      long: 6.5,
      power: 0.95,
    })
for (const w of wounds)
  beams.push({
    zone: w.x > 10 ? 'hold' : w.x > -1 ? 'boilers' : 'engine',
    at: [w.x, w.row < 2 ? 1.2 : 1.45 + (w.row - 2) * 4.3, 8.45 * w.side],
    into: [0, 0, -w.side],
    r: w.row < 2 ? 0.8 : 0.28,
    long: 11,
    power: w.row < 2 ? 0.6 : 1.5,
  })
for (const w of walls) {
  if (!w.out) continue
  for (const h of w.holes) {
    if (h.kind === 'shut') continue
    const mid = (h.a + h.b) / 2,
      y = (h.y0 + h.y1) / 2,
      s = -w.out
    const at: Beam['at'] = w.axis === 'x' ? [w.at, y, mid] : [mid, y, w.at]
    const into: Beam['into'] = w.axis === 'x' ? [s, 0, 0] : [0, 0, s]
    const zone = roomAt(at[0] + into[0] * 0.5, y, at[2] + into[2] * 0.5)?.zone
    if (!zone || zone === 'deck') continue
    const r = Math.min(h.b - h.a, h.y1 - h.y0) / 2
    beams.push({ zone, at, into, r: r * 0.9, long: 6, power: h.kind === 'port' ? 1.5 : 0.42 })
  }
}

const vertex = /*glsl*/ `
attribute vec4 at,into;
attribute float power;
uniform vec3 ray;
varying vec3 vBeam;
varying vec2 vDust;
void main(){
 vec3 from=(modelMatrix*vec4(at.xyz,1.)).xyz;
 vec3 way=normalize(mat3(modelMatrix)*into.xyz);
 float facing=dot(way,ray);
 vec3 eye=cameraPosition-from;
 vec3 side=cross(ray,eye);
 float off=length(side);
 side/=max(off,.001);
 vec3 p=from+ray*position.y*into.w+side*position.x*at.w*(1.+.12*position.y);
 vBeam=vec3(position.x,position.y,max(0.,facing)*power*smoothstep(at.w*.3,at.w*1.6,off));
 vDust=vec2(position.x*at.w*.35+at.x,position.y*into.w*.22+at.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragment = /*glsl*/ `
uniform vec3 light;
uniform float time;
varying vec3 vBeam;
varying vec2 vDust;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 float e=1.-vBeam.x*vBeam.x;
 float a=smoothstep(0.,.8,e)*.8*pow(1.-vBeam.y,1.1)*smoothstep(0.,.02,vBeam.y);
 float dust=.55+.9*noise(vDust*3.+vec2(time*.05,-time*.03))*noise(vDust*7.-time*.04);
 gl_FragColor=vec4(light*a*dust*vBeam.z,0.);
}`
/** Sunlight made visible by dust: one ribbon to an opening, laid along the
 * ray and turned to the lens. */
export function shafts() {
  const sun = { ray: { value: new T.Vector3(0, -1, 0) }, light: { value: new T.Color() }, time: { value: 0 } }
  const material = new T.ShaderMaterial({
    uniforms: sun,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    // The alpha of the picture holds the mirror strength. Leave it alone.
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  })
  const quad = new T.PlaneGeometry(2, 1, 4, 6).translate(0, 0.5, 0)
  function of(zone: Zone) {
    const own = beams.filter((b) => b.zone === zone)
    if (!own.length) return
    const g = new T.InstancedBufferGeometry()
    g.index = quad.index
    g.setAttribute('position', quad.getAttribute('position'))
    g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(own.flatMap((b) => [...b.at, b.r])), 4))
    g.setAttribute(
      'into',
      new T.InstancedBufferAttribute(new Float32Array(own.flatMap((b) => [...b.into, b.long])), 4)
    )
    g.setAttribute('power', new T.InstancedBufferAttribute(new Float32Array(own.map((b) => b.power)), 1))
    g.instanceCount = own.length
    const mesh = new T.Mesh(g, material)
    mesh.name = 'Evangelia / ' + zone + ' / raze'
    mesh.frustumCulled = false
    mesh.renderOrder = 6
    return mesh
  }
  let lamp: T.DirectionalLight | undefined
  const update = (scene: T.Scene, time: number) => {
    lamp ??= scene.children.find((o): o is T.DirectionalLight => o instanceof T.DirectionalLight && o.castShadow)
    if (!lamp) return
    sun.ray.value.subVectors(lamp.target.position, lamp.position).normalize()
    sun.light.value.copy(lamp.color).multiplyScalar(lamp.intensity * 0.075)
    sun.time.value = time
    material.visible = lamp.intensity > 0.02
  }
  return { of, update }
}

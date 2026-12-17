import * as T from 'three'
import { channelDepth } from '../../litoral/waters.ts'
import { clamp } from '../../world.ts'
import type { Simulation } from '../../simulation.ts'
import { dryWell } from '../sea.ts'
import { windRipples } from '../wind.ts'
import { WakeTrail, crest, splash } from './wake-motion.ts'
import { wakeSurface } from './wake-surface.ts'

const vertex = /*glsl*/ `
attribute vec4 spawn,basis,wave,grain;
varying vec4 life,shape;
varying vec3 world;
void main(){
  life=grain;
  shape=vec4(position.xy*2.,spawn.w,1.);
  world=spawn.xyz;
  if(spawn.w>1.5){
    vec4 eye=viewMatrix*vec4(world,1.);
    vec2 motion=(viewMatrix*vec4(basis.xyz,0.)).xy;
    float speed=length(motion);
    vec2 tangent=speed>.001 ? motion/speed : vec2(0.,1.);
    eye.xy+=(position.x*vec2(tangent.y,-tangent.x)+position.y*tangent*(1.12+.77*speed))*basis.w;
    shape.w=smoothstep(.23,1.3,-eye.z);
    gl_Position=projectionMatrix*eye;
  }else{
    vec2 p=position.xy+.5;
    world.xz+=basis.xy*position.x+basis.zw*position.y;
    world.y=mix(mix(wave.x,wave.y,p.x),mix(wave.z,wave.w,p.x),p.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
  if(cameraPosition.y<0.)gl_Position=vec4(0.,0.,2.,1.);
}`
const fragment = /*glsl*/ `
varying vec4 life,shape;
varying vec3 world;
uniform float sun;
uniform sampler2D wind;
${dryWell}
void main(){
  vec2 p=shape.xy;
  float opacity=life.y;
  vec3 colour;
  if(shape.z>1.5){
    // Translucent trailing side and a tighter sun glint on the leading bead.
    vec2 drop=vec2(p.x*(1.-.24*p.y),p.y);
    float lens=1.-smoothstep(.15,1.,dot(drop,drop));
    float spec=1.-smoothstep(0.,.39,dot(p-vec2(-.21,.2),p-vec2(-.21,.2)));
    colour=mix(vec3(.31,.597,.681),vec3(1.,1.16,1.21),.55*lens+.68*spec);
    opacity*=lens*shape.w;
  }else{
    if(well(world))discard;
    // The foaming crest tears into scallops. The smaller bubbles share
    // the same world-space turbulence as the water rather than each stamp.
    vec2 uv=world.xz+vec2(.073,.017)*life.w;
    vec4 curl=texture2D(wind,uv*.112)-.5;
    vec4 folds=texture2D(wind,uv*.427+curl.xy*.041)-.5;
    vec4 air=texture2D(wind,uv*1.53+folds.zw*.049)-.5;
    float age=life.x;
    p.x*=sign(life.z);
    float ridge=p.x+.54*curl.x+.47*folds.y+.14*(p.y*p.y-.39);
    float peak=abs(ridge-.217);
    float edge=dot(p,p);
    float cap=1.-smoothstep(.12,1.,edge);
    float spill=1.-smoothstep(.021,.34+.14*age,peak);
    float rope=1.-smoothstep(.12,.87,peak);
    float boil=1.-smoothstep(.0,.86,edge+.35*folds.z);
    float weight=.24+.81*boil;
    if(shape.z<-.5){
      // Counter-rotating blade eddies spread apart and lose their curl.
      float spin=1.36*age-1.09*edge;
      vec2 q=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p+.25*curl.xy;
      float hook=min(abs(q.y+.37-.89*q.x*q.x),abs(q.y-.31+.68*q.x*q.x));
      weight=.36+1.23*(1.-smoothstep(.0,.245+.121*age,hook));
    }else if(shape.z<.5)weight=.17+.52*rope+.63*spill;
    float cells=.51+.72*curl.z+.87*folds.w+1.23*air.w+.36*air.x;
    float foam=smoothstep(.16+.48*age,.68+.48*age,cells);
    float bubbles=1.-smoothstep(.013,.18,abs(.31*folds.z+.69*air.x));
    float coverage=.08+.64*foam+.38*bubbles;
    colour=mix(vec3(.049,.31,.334),vec3(.764,.943,.974),.23+.72*foam+.19*bubbles);
    if(shape.z==0.){
      float trough=smoothstep(.349,.705,ridge);
      colour=mix(colour,vec3(.029,.14,.166),trough*.91);
    }
    opacity*=cap*weight*coverage*(.89+.18*abs(life.z));
  }
  gl_FragColor=vec4(colour*sun,min(.92,opacity));
  #include <colorspace_fragment>
}`

/** One shared draw for the waterline and all the airborne drops. Collisions
 * with the next crest end each drop independently of its launch height. */
export function waterWake(scene: T.Scene) {
  const sea = scene.getObjectByName('Marea Neagră') as T.Mesh<T.PlaneGeometry, T.ShaderMaterial> | undefined
  const uniforms = sea?.material.uniforms
  const surface = wakeSurface(sea?.geometry)
  const trail = new WakeTrail()
  const capacity = trail.foam.length + trail.spray.length
  const plane = new T.PlaneGeometry(1, 1)
  const geo = new T.InstancedBufferGeometry()
  geo.index = plane.index
  geo.setAttribute('position', plane.attributes.position)
  const attribute = (name: string) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4)
    a.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name, a)
    return a
  }
  const spawn = attribute('spawn'),
    basis = attribute('basis'),
    wave = attribute('wave'),
    grain = attribute('grain')
  const sun = { value: 1 }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        sun,
        wind: uniforms?.wind ?? { value: windRipples() },
        boatInverse: uniforms?.boatInverse ?? { value: new T.Matrix4().multiplyScalar(0) },
      },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
    })
  )
  mesh.renderOrder = 3
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.name = 'Spumă în siaj'
  scene.add(mesh)
  const point = { x: 0, z: 0 }
  const water = surface.height
  const streams = [trail.foam, trail.spray]
  return (g: Simulation) => {
    const w = g.life.aquatics
    if (!w.active) {
      trail.clear()
      mesh.visible = false
      geo.instanceCount = 0
      return
    }
    trail.step(g)
    const t = w.time
    surface.begin(t, w.sea)
    const near = channelDepth(g.hero, w.sea) < 25
    let i = 0
    for (const pool of streams)
      for (const p of pool) {
        const seconds = t - p.born
        if (seconds < -1e-6 || seconds >= p.life) continue
        const age = Math.max(0, seconds) / p.life
        const travel = seconds * (1 - age * (p.kind === splash ? 0.19 : 0.319))
        const x = p.x + p.vx * travel,
          z = p.z + p.vz * travel
        let alpha = p.alpha
        if (near) {
          point.x = x
          point.z = z
          alpha *= clamp((channelDepth(point, w.sea) - 0.07) * 1.23, 0, 1)
        }
        if (p.kind === splash) {
          const y = p.y + p.vy * seconds - 4.905 * seconds * seconds
          const rise = y - water(x, z)
          if (rise < 0 && seconds > 0.059) {
            p.born = -Infinity
            continue
          }
          alpha *= clamp(rise * 24 + 0.12, 0, 1)
          if (alpha < 0.006) continue
          spawn.setXYZW(i, x, y, z, p.kind)
          basis.setXYZW(i, p.vx, p.vy - 9.81 * seconds, p.vz, p.width)
        } else {
          const rim = p.kind === crest
          const width = p.width + seconds * (rim ? 0.542 : 0.598)
          const length = p.length + seconds * (rim ? 0.22 : 0.442)
          alpha *= ((1 - age) * (1 - age * 0.49) * p.length) / length
          if (alpha < 0.006) continue
          const a = p.tz * width * 0.5,
            b = -p.tx * width * 0.5,
            c = p.tx * length * 0.5,
            d = p.tz * length * 0.5
          spawn.setXYZW(i, x, 0, z, p.kind)
          basis.setXYZW(i, 2 * a, 2 * b, 2 * c, 2 * d)
          wave.setXYZW(
            i,
            water(x - a - c, z - b - d),
            water(x + a - c, z + b - d),
            water(x - a + c, z - b + d),
            water(x + a + c, z + b + d)
          )
        }
        grain.setXYZW(i++, age, alpha, p.seed, t)
      }
    geo.instanceCount = i
    mesh.visible = i > 0
    if (!i) return
    sun.value = 0.12 + 0.88 * clamp((7.9 - Math.abs(12.91 - g.life.hour)) * 0.621, 0, 1)
    spawn.needsUpdate = basis.needsUpdate = wave.needsUpdate = grain.needsUpdate = true
  }
}

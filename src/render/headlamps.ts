import { MathUtils, Matrix3, Vector2, Vector4, type PerspectiveCamera } from 'three'
import type { Simulation } from '../simulation.ts'
import type { Actor } from '../physics.ts'
import { fitment } from './fitment.ts'
import { lampsOf } from '../models/vehicles/wreckage.ts'

const maxLights = 4
const length = 25
const rows = () => ({ value: Array.from({ length: maxLights }, () => new Vector4()) })
const slopes = [-0.36, -0.12, 0.12, 0.36]

/** Trace the beam near each bulb and at both shoulders. A lorry can shadow
 * part of the street while the opposite beam still reaches the shopfront. */
export function reach(g: Simulation, car: Actor, limits: Vector4) {
  const { nose, bulb, lampY } = fitment[car.style]
  const dx = -Math.sin(car.yaw),
    dz = -Math.cos(car.yaw)
  const ignore = (a: Actor) => a === car || a.person || a.prop
  for (let i = 0; i < slopes.length; ++i) {
    const slope = slopes[i]
    const edge = Math.sign(slope) * bulb
    const x = car.x + dx * nose - dz * edge,
      z = car.z + dz * nose + dx * edge
    const hit = g.space.trace(
      { x, z, y: lampY },
      {
        x: x + length * (dx - dz * slope),
        z: z + length * (dz + dx * slope),
        y: 0.48,
      },
      0,
      ignore
    )
    limits.setComponent(i, length * hit.t)
  }
}

/** Fixed-size camera-relative buffer, shared with the half-resolution
 * lighting pass. No extra scene render or material variants per car. */
export function headlamps() {
  const source = rows(),
    axis = rows(),
    limits = rows(),
    /** Share of the light from the left and the right lamp. */
    pair = { value: Array.from({ length: maxLights }, () => new Vector2(1, 1)) }
  const beams = { value: 0 },
    eyes = { value: new Matrix3() },
    mist = { value: 0 }
  const occupants: (Actor | undefined)[] = Array(maxLights).fill(undefined),
    winners: Actor[] = []
  const scores = new Float32Array(maxLights),
    last = new Float64Array(maxLights)
  const power = new Float32Array(maxLights)
  let time = -1
  function update(g: Simulation, view: PerspectiveCamera, quality: number, dusk: number, rain: number) {
    const count = quality === 2 ? maxLights : 2
    const delta = g.time - time,
      cut = delta < 0 || delta > 0.42 || time < 0
    time = g.time
    eyes.value.setFromMatrix4(view.matrixWorld)
    mist.value = 0.24 + 0.76 * rain
    const level = 0.104 + 0.896 * MathUtils.smoothstep(dusk, 0.08, 0.92)
    const p = view.position
    let size = 0
    function add(a: Actor) {
      const own = a === g.car && g.state.driving
      if (!a.active || a.hp <= 0 || a.sink > 0.14 || (a.reserved && !own)) return
      const x = a.x - p.x,
        z = a.z - p.z,
        d = x * x + z * z
      if (d > 45 * 45) return
      // An approaching vehicle can illuminate the pavement under the
      // camera long before its bumper enters the frame.
      const forward = x * Math.sin(a.yaw) + z * Math.cos(a.yaw)
      const score = own ? -1 : (d - 12 * Math.min(6, forward) + 36) * (occupants.includes(a) ? 0.79 : 1)
      let at = Math.min(size, count)
      while (at && scores[at - 1] > score) --at
      if (at >= count) return
      if (size < count) size++
      for (let j = size - 1; j > at; --j) {
        winners[j] = winners[j - 1]
        scores[j] = scores[j - 1]
      }
      scores[at] = score
      winners[at] = a
    }
    if (g.state.driving) add(g.car)
    if (g.traffic) for (const car of g.traffic.roadVehicles) if (car !== g.car) add(car)
    for (const car of g.life.sunday.customers) add(car)
    winners.length = size
    for (let i = 0; i < count; i++) {
      const a = occupants[i]
      if (a && !winners.includes(a)) {
        power[i] = cut || !a.active ? 0 : Math.max(0, power[i] - delta * 6)
        if (power[i] === 0) occupants[i] = undefined
      }
    }
    for (let i = count; i < maxLights; ++i) occupants[i] = undefined
    for (const car of winners) {
      if (occupants.includes(car)) continue
      const slot = occupants.indexOf(undefined)
      if (slot < 0 || slot >= count) break
      occupants[slot] = car
      power[slot] = cut || car === g.car ? 1 : 0.13
      last[slot] = -Infinity
    }
    let used = 0
    for (let i = 0; i < count; i++) {
      const a = occupants[i]
      if (!a) continue
      if (winners.includes(a)) power[i] = Math.min(1, power[i] + Math.max(0, delta) * 6)
      const [left, right] = lampsOf(a),
        best = Math.max(left, right)
      const v = fitment[a.style],
        dx = -Math.sin(a.yaw),
        dz = -Math.cos(a.yaw)
      const intensity =
        level * power[i] * best * (1 - MathUtils.smoothstep(Math.hypot(a.x - p.x, a.z - p.z), 29, 45))
      if (intensity <= 0.001) {
        source.value[i].w = 0
        continue
      }
      if (cut || g.time - last[i] >= 1 / 30) {
        reach(g, a, limits.value[i])
        last[i] = g.time
      }
      source.value[i].set(a.x + v.nose * dx - p.x, v.lampY - p.y, a.z + v.nose * dz - p.z, intensity)
      pair.value[i].set(left / best, right / best)
      axis.value[i].set(dx, dz, v.bulb, a === g.car ? -v.lampY : v.lampY)
      used = i + 1
    }
    for (let i = 0; i < used; i++) if (!occupants[i]) source.value[i].w = 0
    beams.value = used
  }
  return {
    update,
    beams,
    uniforms: {
      headCount: beams,
      headPosition: source,
      headAxis: axis,
      headPair: pair,
      headRange: limits,
      eyeRotation: eyes,
      headMist: mist,
    },
  }
}

// Gaussian cross-sections give each lamp a bright core and a much softer
// spill. The haze integrates a stretched volume up to the visible surface.
export const headlampShader = /* glsl */ `
  uniform int headCount;
  uniform vec4 headPosition[4],headAxis[4],headRange[4];
  uniform vec2 headPair[4];
  uniform mat3 eyeRotation;
  uniform float headMist;
  float roadLight(vec3 point, vec3 n){
    if(headCount==0)return 0.;
    vec3 surface=eyeRotation*point;
    vec3 norm=eyeRotation*n;
    float distanceToEye=length(surface);
    vec3 sight=surface/distanceToEye;
    float light=0.;
    for(int i=0;i<4;i++){
      if(i>=headCount)break;
      vec4 source=headPosition[i],axis=headAxis[i];
      if(source.w<.001)continue;
      vec3 rel=surface-source.xyz;
      vec2 side=vec2(-axis.y,axis.x);
      float y=rel.y;
      float z=dot(rel.xz,axis.xy);
      float x=dot(rel.xz,side);
      vec4 limits=headRange[i];
      float forward=dot(sight.xz,axis.xy);
      float nearCut=smoothstep(-.31,.27,z);
      if(z>-.31 && z<25.1 && abs(x)<1.9+.62*z && abs(y)<1.+.26*z){
        float offset=abs(x)-axis.z;
        float slope=clamp(.5+offset/(max(.23,z)*.48),0.,1.);
        float stop=x<0.?mix(limits.y,limits.x,slope):mix(limits.z,limits.w,slope);
        float mask=nearCut*(1.-smoothstep(stop-.26,stop+1.6,z));
        vec2 spread=vec2(offset/(.56+z*.268),(y+.047*z)/(.371+z*.102));
        float taper=exp2(-dot(spread,spread)*1.62-.115*z);
        float incidence=clamp(dot(norm,-rel)*inversesqrt(dot(rel,rel)+.001),0.,1.);
        float ground=1.-smoothstep(.082,.295,abs(y+abs(axis.w)));
        // The player's own road surface already samples the paint and grit
        // inside its light pools. Keep the extra light for objects above it.
        float power=axis.w<0.?1.-ground:1.;
        float specular=smoothstep(.67,.989,-forward);
        float strip=exp2(-offset*offset*4.9/(1.+.086*z));
        // Beyond the middle the beam of one lamp fades into that of the other.
        // When one is dead, the light that crosses over is all there is.
        vec2 lamp=x<0.?headPair[i].xy:headPair[i].yx;
        float far=(abs(x)+axis.z)/(.56+z*.268);
        float lit=lamp.x+max(0.,lamp.y-lamp.x)*exp2((spread.x*spread.x-far*far)*1.62);
        light+=lit*source.w*mask*power*(taper*(.29+1.88*incidence)+
          ground*specular*.37*strip*headMist*exp2(-.18*z));
      }
      float reach=min(7.5,max(limits.y,limits.z)*.49);
      if(reach<.45 || headMist<.06)continue;
      vec3 span=vec3(2.15,.84,1.)/reach;
      vec3 centre=vec3(dot(source.xz,side)+(headPair[i].y-headPair[i].x)*axis.z*.8,source.y-reach*.049,dot(source.xz,axis.xy)+reach);
      vec3 ray=vec3(dot(sight.xz,side),sight.y,forward);
      span.y=1./(.31+.097*reach);
      vec3 d=ray*span;
      float nearest=clamp(dot(centre*span,d)/max(.00001,dot(d,d)),0.,distanceToEye);
      vec3 gap=(ray*nearest-centre)*span;
      float thick=1.-smoothstep(.38,1.51,dot(gap,gap));
      if(thick>0.){
        float visibility=smoothstep(.0,1.77,nearest)*smoothstep(-.1,2.1,distanceToEye-nearest);
        float scatter=.102+.24*pow(max(0.,-forward),4.);
        light+=(.5+.5*min(headPair[i].x,headPair[i].y))*visibility*source.w*headMist*thick*thick*scatter;
      }
    }
    return light;
  }
`

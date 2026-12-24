import { sandy } from '../litoral.ts'
import * as T from 'three'
import type { Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { clamp, local } from '../world.ts'
import { fitment } from './fitment.ts'
import { surfaceWater, wheelGround } from './pavement.ts'
import { Trabant } from '../models/vehicles/profiles.ts'
import { Tramp } from '../fleet.ts'
import { rainfall, snowCover } from '../life/weather.ts'
import { airShader } from './air.ts'
import { groundY } from './carpati/grade.ts'
import { inPass } from '../carpati.ts'
import { inBorgo } from '../borgo.ts'

// Each instance remembers the contact point and the velocity at release. The wind
// carries fine mist while larger drops fall back to the road under gravity.
// launch.w combines a random fraction with the material. Negative is ballistic,
// positive is suspended. 2–3 is smoke, 3–4 is steam, 4–5 gravel, 5–6 grass,
// 6–7 snow, 7–8 sand. Keeping the surface at emission lets old spray settle naturally.
const vertex = /*glsl*/ `
  uniform float seconds;
  attribute vec4 contact, launch;
  attribute float ground;
  varying vec2 tile;
  varying float salt, opacity;
  varying vec3 shine;
  ${airShader}
  void main(){
    float age=seconds-contact.z;
    float force=contact.w;
    salt=launch.w;
    tile=position.xy*2.;
    vec3 p=vec3(contact.x,.065,contact.y);
    vec2 shift;
    if(salt>=4.){
      p+=launch.xyz*(1.-exp(-3.1*age))*.323;
      p.xy+=vec2(.73,.19)*age*age;
      float radius=(.19+age*1.98)*(.69+force*.44);
      shift=position.xy*vec2(radius*1.33,radius);
      opacity=(1.-smoothstep(.04,1.04,age))*force*.37;
    }else if(salt>2.){
      p.y=.235;
      p+=launch.xyz*(1.-exp(-3.2*age))*.3125;
      p.xy+=vec2(.34,.81)*age*age;
      float radius=(.14+age*1.65)*(.6+force*.45);
      shift=position.xy*vec2(radius*1.45,radius);
      opacity=(1.-smoothstep(.06,.68,age))*force*.26;
    }else if(salt>0.){
      // Mist hangs in the wake and thins out as it widens.
      p+=launch.xyz*(1.-exp(-3.4*age))*.29;
      p.x+=.53*age*age;
      float radius=(.1+age*2.1)*(.74+force*.62);
      shift=position.xy*vec2(radius*1.5,radius);
      opacity=(1.-smoothstep(.05,.96,age))*smoothstep(0.,.05,age)*force*.36;
    }else{
      p+=age*launch.xyz;
      p.y-=4.905*age*age;
      vec2 dir=(mat3(viewMatrix)*(launch.xyz-vec3(0.,9.81*age,0.))).xy;
      float d=max(.001,length(dir));
      dir/=d;
      bool dirt=salt<=-4.;
      float size=dirt ? .65+.62*fract(-salt) : .57-.56*salt;
      vec2 shape=dirt ? vec2(.036,.043+.0027*d) : vec2(.0135,.022+.017*d);
      shift=(vec2(dir.y,-dir.x)*position.x*shape.x+dir*position.y*shape.y)*size;
      opacity=smoothstep(.0,.08,p.y)*force*(dirt?1.15:.75)*(1.-smoothstep(.38,.67,age));
    }
    p.y+=ground;
    // Water is as bright as the sky behind it, and far brighter against the sun.
    vec3 sight=normalize(p-cameraPosition);
    float through=airPhase(dot(sight,airSun.xyz));
    shine=(airTint.rgb+airCool.rgb)*1.25+airGlow.rgb*(.3+(salt<=0.?3.2:1.7)*through)+airCool.w*vec3(.05,.043,.034);
    vec4 eye=viewMatrix*vec4(p,1.);
    opacity*=(1.-smoothstep(25.,41.,-eye.z))*smoothstep(.25,1.3,-eye.z);
    eye.xy+=shift;
    gl_Position=projectionMatrix*eye;
    if(opacity<.003 || age<0.)gl_Position=vec4(2.,2.,2.,1.);
  }`

const fragment = /*glsl*/ `
  uniform sampler2D grain;
  varying vec2 tile;
  varying float salt,opacity;
  varying vec3 shine;
  void main(){
    float edge=max(0.,1.-dot(tile,tile));
    vec3 light=vec3(.93,.98,1.04);
    float fade=edge;
    if(salt>0.){
      vec2 coord=tile*.017+salt;
      float curl=texture2D(grain,coord).r*.68+texture2D(grain,coord*4.79).g*.32;
      fade*=salt>2.?smoothstep(.27,1.,curl+.23*edge):.25+.75*smoothstep(.12,.9,curl+.2*edge);
      if(salt>=4.){
        light=mix(vec3(.105,.068,.035),vec3(.46,.31,.16),curl);
        if(salt<5.)light=mix(light,vec3(.36,.3,.22),.43);
        if(salt>=6.)light=mix(vec3(.33,.41,.5),vec3(.87,.93,1.),curl);
        if(salt>=7.)light=mix(vec3(.32,.204,.107),vec3(.88,.661,.402),curl);
      }else{
        light=salt>=3. ? mix(vec3(.31,.38,.46),vec3(.88,.9,.95),curl)
             :salt>2. ? mix(vec3(.11,.18,.27),vec3(.54,.69,.8),curl)
                      : mix(vec3(.5,.5,.49),vec3(.84,.84,.82),curl);
      }
    }else if(salt<=-4.){
      light=mix(vec3(.041,.022,.009),salt<=-5. ? vec3(.51,.36,.078) : vec3(.36,.31,.26),pow(fract(-salt),3.));
      if(salt<=-6.)light=mix(vec3(.44,.55,.63),vec3(.98),fract(-salt));
      if(salt<=-7.)light=mix(vec3(.223,.14,.089),vec3(.74,.621,.374),fract(-salt));
      fade=smoothstep(.02,.5,edge);
    }
    gl_FragColor=vec4(light*shine,opacity*fade);
    #include <colorspace_fragment>
  }`

const capacity = 1408
const van = { tread: 0.88, front: -1.41, rear: 1.55 }
export function roadSpray(scene: T.Scene, grain: T.Texture) {
  const geo = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry()
  geo.setIndex(plane.index)
  geo.setAttribute('position', plane.attributes.position)
  const field = () =>
    new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage)
  const contacts = field(),
    vectors = field(),
    floors = new T.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('contact', contacts)
  geo.setAttribute('launch', vectors)
  geo.setAttribute('ground', floors)
  geo.instanceCount = 0
  const seconds = { value: 0 }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { seconds, grain: { value: grain } },
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
    })
  )
  mesh.name = 'Tyre spray'
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  scene.add(mesh)
  let film = 0
  let run: Simulation | undefined,
    index = 0,
    tick = 0,
    seed = 7291,
    expires = -1
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  /** A film too thin to see still leaves the tyres as mist. Roads under the
   * trees never quite dry, streets follow the rain. */
  const wetness = (x: number, z: number) =>
    Math.max(0.62 * film, inPass({ x, z }) ? 0.34 : inBorgo({ x, z }) ? 0.52 : 0)
  function track(car: Actor, time: number, age: number, player: boolean, drift: boolean) {
    const speed = car.speed
    if (!car.active) return
    const cold = snowCover(car.x, car.z) > 0.55
    const smoky = car.style === Trabant || car.style === Tramp
    const exhaust = (smoky || cold) && car.hp > 0 && (player || !car.reserved)
    if (speed < 3.2 && !exhaust) return
    const v = car.velocity
    const cosine = Math.cos(car.yaw),
      sine = Math.sin(car.yaw)
    // The Trabant coughs out blue two-stroke smoke. Reuse the droplets'
    // world-space history so it lingers when the driver turns or accelerates.
    if (exhaust) {
      const tip = local(car, -0.41, car.d / 2)
      const load = player ? run!.motor.load : Math.min(speed / 7, 0.9)
      const puff = (0.37 + load * 0.79) * (0.73 + 0.24 * Math.cos(time * 43) + 0.13 * random())
      const jet = 1.6 + puff * 2.7
      contacts.setXYZW(index, tip.x - v.x * age, tip.z - v.y * age, time, puff)
      floors.setX(index, groundY(tip))
      vectors.setXYZW(
        index,
        v.x * 0.46 + sine * jet,
        0.48 + random() * 0.72,
        v.y * 0.46 + cosine * jet,
        (smoky ? 2 : 3) + random()
      )
      index = (index + 1) % capacity
      geo.instanceCount = Math.min(capacity, geo.instanceCount + 1)
      expires = Math.max(expires, time + 0.68)
    }
    if (speed < 3.2 || car.immersion > 0) return
    const tires = car.kind === 'van' ? van : fitment[car.style]
    const power = clamp((speed - 3.2) / 14, 0, 1)
    for (let k = 0; k < (player ? 4 : 2); k++) {
      const side = k % 2 ? 1 : -1
      const rear = k < 2
      const wheel = player ? run!.motor.chassis?.wheels[rear ? k + 2 : k - 2] : undefined
      const scrub = wheel ? clamp(wheel.slip - 0.9, 0, 1) : +drift
      const pt = local(car, side * tires.tread, rear ? tires.rear : tires.front)
      const x = pt.x - age * v.x,
        z = pt.z - age * v.y
      const soil = wheelGround(x, z)
      if (soil < 0) continue
      const snow = soil > 0 && snowCover(x, z) > 0.55
      const sand = soil > 0 && sandy(x, z)
      const dirt = soil > 0.08
      const standing = snow ? 0.038 : surfaceWater(x, z, soil)
      const water = snow || dirt ? standing : Math.max(standing, wetness(x, z))
      if (!rear && !dirt && water < 0.1) continue
      const force =
        power *
        (tires.tread > 0.9 ? 1.24 : 1) *
        (dirt ? (0.54 + soil * 0.23 + 0.29 * scrub) * (rear ? 1 : 0.68) : 0.27 + 0.35 * scrub + 0.56 * water)
      const drops = player ? 1 + Math.round(power * (dirt ? (rear ? 1.8 : 0.55) : 3 * water)) : 0
      const floor = groundY(pt)
      for (let j = 0; j <= drops; j++) {
        const outward = side * (0.25 + force * (1.3 + random() * 2.45))
        const carry = dirt ? (0.07 + random() * 0.21) * Math.min(1, 21 / speed) : 0.08 + random() * 0.39
        const rise = (j ? 1.48 : 0.85) * (0.42 + force * (0.66 + random() * 1.75))
        // Damp soil still spits clods but raises very little dust.
        const intensity = dirt && !j ? force * Math.max(0.06, 1 - 1.35 * water) : force
        contacts.setXYZW(index, x + 0.12 * (random() - 0.5), z, time, intensity)
        floors.setX(index, floor)
        vectors.setXYZW(
          index,
          v.x * carry + cosine * outward,
          rise,
          v.y * carry - sine * outward,
          ((sand ? 7 : snow ? 6 : dirt ? (soil > 0.65 ? 5 : 4) : 0.1) + random()) * (j ? -1 : 1)
        )
        index = (index + 1) % capacity
        geo.instanceCount = Math.min(capacity, geo.instanceCount + 1)
      }
      expires = Math.max(expires, time + (dirt ? 1.04 : 0.96))
    }
  }

  return (g: Simulation) => {
    const now = (seconds.value = g.time)
    film = g.life ? rainfall(g) : 0
    const frame = Math.floor(now * 48)
    if (run !== g || frame < tick) {
      run = g
      geo.instanceCount = index = 0
      tick = frame - 1
      expires = -1
    }
    const before = index
    for (let i = Math.max(tick + 1, frame - 6); i <= frame; i++) {
      const t = i / 48,
        age = now - t
      if (g.state.driving) track(g.car, t, age, true, g.skid)
      if (i % 2 || !g.traffic || g.state.upstairs) continue
      for (const a of g.traffic.engines) {
        if (
          a === g.car ||
          !a.active ||
          a.kind === 'tram' ||
          (a.x - g.player.x) ** 2 + (a.z - g.player.z) ** 2 > 41 ** 2
        )
          continue
        track(a, t, age, false, false)
      }
    }
    tick = frame
    mesh.visible = !g.state.upstairs && now < expires
    if (index !== before) contacts.needsUpdate = vectors.needsUpdate = floors.needsUpdate = true
  }
}

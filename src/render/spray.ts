import * as T from 'three'
import type { Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { clamp, local } from '../world.ts'
import { fitment } from './fitment.ts'
import { puddle } from './pavement.ts'
import { Trabant } from '../models/vehicles/profiles.ts'

// Each instance remembers the contact point and the velocity at release. The wind
// carries fine mist while larger drops fall back to the road under gravity.
const vertex = /*glsl*/ `
  uniform float seconds;
  attribute vec4 contact, launch;
  varying vec2 tile;
  varying float salt, opacity;
  void main(){
    float age=seconds-contact.z;
    float force=contact.w;
    salt=launch.w;
    tile=position.xy*2.;
    vec3 p=vec3(contact.x,.065,contact.y);
    vec2 shift;
    if(salt>2.){
      p.y=.235;
      p+=launch.xyz*(1.-exp(-3.2*age))*.3125;
      p.xy+=vec2(.34,.81)*age*age;
      float radius=(.14+age*1.65)*(.6+force*.45);
      shift=position.xy*vec2(radius*1.45,radius);
      opacity=(1.-smoothstep(.06,.68,age))*force*.26;
    }else if(salt>0.){
      p+=launch.xyz*(1.-exp(-3.85*age))*.26;
      p.x+=.53*age*age;
      float radius=(.12+age*1.72)*(.78+force*.54);
      shift=position.xy*vec2(radius*1.5,radius);
      opacity=(1.-smoothstep(.06,.61,age))*force*.48;
    }else{
      p+=age*launch.xyz;
      p.y-=4.905*age*age;
      vec2 dir=(mat3(viewMatrix)*(launch.xyz-vec3(0.,9.81*age,0.))).xy;
      float d=max(.001,length(dir));
      dir/=d;
      float size=.57-.56*salt;
      shift=(vec2(dir.y,-dir.x)*position.x*.016+dir*position.y*(.03+.013*d))*size;
      opacity=smoothstep(.0,.08,p.y)*force*.75*(1.-smoothstep(.38,.67,age));
    }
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
  void main(){
    float edge=max(0.,1.-dot(tile,tile));
    vec3 light=vec3(.76,.84,.93);
    float fade=edge;
    if(salt>0.){
      vec2 coord=tile*.017+salt;
      float curl=texture2D(grain,coord).r*.68+texture2D(grain,coord*4.79).g*.32;
      fade*=smoothstep(.27,1.,curl+.23*edge);
      light=salt>2. ? mix(vec3(.11,.18,.27),vec3(.54,.69,.8),curl)
                    : mix(vec3(.18,.19,.21),vec3(.54,.56,.58),curl);
    }
    gl_FragColor=vec4(light,opacity*fade);
    #include <colorspace_fragment>
  }`

const capacity = 896
const van = { tread: 0.88, front: -1.41, rear: 1.55 }
export function roadSpray(scene: T.Scene, grain: T.Texture) {
  const geo = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry()
  geo.setIndex(plane.index)
  geo.setAttribute('position', plane.attributes.position)
  const field = () =>
    new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage)
  const contacts = field(),
    vectors = field()
  geo.setAttribute('contact', contacts)
  geo.setAttribute('launch', vectors)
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
  let run: Simulation | undefined,
    index = 0,
    tick = 0,
    seed = 7291,
    last = -1
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  function track(car: Actor, time: number, age: number, player: boolean, drift: boolean) {
    const speed = car.speed
    if (!car.active) return
    const exhaust = car.style === Trabant && car.hp > 0 && (player || !car.reserved)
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
      vectors.setXYZW(
        index,
        v.x * 0.46 + sine * jet,
        0.48 + random() * 0.72,
        v.y * 0.46 + cosine * jet,
        2.1 + random()
      )
      index = (index + 1) % capacity
      geo.instanceCount = Math.min(capacity, geo.instanceCount + 1)
      last = time
    }
    if (speed < 3.2) return
    const tires = car.kind === 'van' ? van : fitment[car.style]
    const power = clamp((speed - 3.2) / 14, 0, 1)
    for (let k = 0; k < (player ? 4 : 2); k++) {
      const side = k % 2 ? 1 : -1
      const rear = k < 2
      const pt = local(car, side * tires.tread, rear ? tires.rear : tires.front)
      const x = pt.x - age * v.x,
        z = pt.z - age * v.y
      const water = puddle(x, z)
      if (!rear && water < 0.1) continue
      const force = power * ((drift ? 0.62 : 0.27) + 0.56 * water) * (tires.tread > 0.9 ? 1.24 : 1)
      const drops = player ? 1 + Math.round(3 * water * power) : 0
      for (let j = 0; j <= drops; j++) {
        const outward = side * (0.25 + force * (1.3 + random() * 2.45))
        const carry = 0.08 + random() * 0.39
        const rise = (j ? 1.48 : 0.85) * (0.42 + force * (0.66 + random() * 1.75))
        contacts.setXYZW(index, x + 0.12 * (random() - 0.5), z, time, force)
        vectors.setXYZW(
          index,
          v.x * carry + cosine * outward,
          rise,
          v.y * carry - sine * outward,
          (0.1 + random()) * (j ? -1 : 1)
        )
        index = (index + 1) % capacity
        geo.instanceCount = Math.min(capacity, geo.instanceCount + 1)
      }
      last = time
    }
  }

  return (g: Simulation) => {
    const now = (seconds.value = g.time)
    const frame = Math.floor(now * 48)
    if (run !== g || frame < tick) {
      run = g
      geo.instanceCount = index = 0
      tick = frame - 1
      last = -1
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
    mesh.visible = !g.state.upstairs && now - last < 0.68
    if (index !== before) contacts.needsUpdate = vectors.needsUpdate = true
  }
}

import * as T from 'three'
import type { Actor, Physics } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { turnSignals } from '../models/vehicles/optics.ts'
import { bodyFrame, conditionFor, type Condition, type Frame } from '../models/vehicles/wreckage.ts'
import { clamp, distance, local } from '../world.ts'
import { looseGround } from '../fringe.ts'
import { airShader } from './air.ts'
import { groundY } from './carpati/grade.ts'
import type { breakEffects } from './break-effects.ts'

type Burst = Pick<ReturnType<typeof breakEffects>, 'glass' | 'sparks'>

// Steam, smoke and the amber flashers share one draw. Opacity is premultiplied,
// so a puff covers what is behind it while a lamp only adds light.
const puffVertex = /* glsl */ `
  uniform float seconds;
  attribute vec4 origin, flight, look;
  varying vec2 tile;
  varying vec4 tone;
  varying vec3 shine;
  varying float salt;
  ${airShader}
  void main(){
    float t=seconds-origin.w, age=t/flight.w;
    if(t<0.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
    tile=position.xy*2.;
    salt=look.z;
    vec3 p=origin.xyz;
    float size=look.x;
    if(look.y<3.){
      float drag=(1.-exp(-1.35*t))/1.35;
      p+=vec3(flight.x*drag,flight.y*t*.82,flight.z*drag);
      p.x+=.17*t*t;
      p.xz+=.13*t*vec2(sin(salt*40.+t*2.1),cos(salt*31.+t*1.7));
      size*=.42+1.75*pow(age,.62);
      // Steam thins out in the air. Smoke from the oil stays dark and hangs on.
      float grey=look.y<.5?.93:look.y<1.5?.42:.15;
      tone=vec4(vec3(grey),look.w*smoothstep(0.,.07,age)*(1.-smoothstep(look.y<.5?.16:.34,1.,age)));
    }else tone=vec4(1.,.38,.035,look.w);
    vec3 sight=normalize(p-cameraPosition);
    // After dark it hangs in the light of street lamps and passing cars.
    shine=(airTint.rgb+airCool.rgb)*1.15+airGlow.rgb*(.3+1.5*airPhase(dot(sight,airSun.xyz)))+airCool.w*vec3(.4,.325,.24);
    vec4 eye=viewMatrix*vec4(p,1.);
    tone.a*=smoothstep(.35,1.7,-eye.z)*(1.-smoothstep(50.,68.,-eye.z));
    eye.xy+=position.xy*2.*size;
    gl_Position=projectionMatrix*eye;
    if(look.y>2.5)salt=-1.;
  }`
const puffFragment = /* glsl */ `
  uniform sampler2D grain;
  varying vec2 tile;
  varying vec4 tone;
  varying vec3 shine;
  varying float salt;
  void main(){
    float r=dot(tile,tile);
    if(r>1.)discard;
    if(salt<0.){
      float core=(exp(-r*46.)*1.5+exp(-r*6.)*.16)*(1.-r);
      gl_FragColor=vec4(tone.rgb*core*tone.a*2.6,0.);
    }else{
      vec2 st=tile*.0135+salt;
      float curl=texture2D(grain,st).r*.6+texture2D(grain,st*3.7).g*.4;
      float a=tone.a*smoothstep(.12,.92,curl+.46*(1.-r)-.22*r)*(1.-r);
      vec3 col=tone.rgb*shine*(.72+.42*curl+.16*tile.y);
      gl_FragColor=vec4(col*a,a);
    }
    #include <colorspace_fragment>
  }`

// Oil and coolant lie flat on the road, on its slope, until the rain wins.
const stainVertex = /* glsl */ `
  uniform float seconds;
  attribute vec4 origin, look;
  attribute vec2 slope;
  varying vec2 tile;
  varying vec3 tone;
  void main(){
    float t=seconds-origin.w;
    tile=position.xz*2.;
    vec3 p=origin.xyz+vec3(position.x,0.,position.z)*2.*look.x;
    p.y+=dot(slope,position.xz*2.*look.x);
    vec4 eye=viewMatrix*vec4(p,1.);
    tone=vec3(look.y,look.z,look.w*(1.-smoothstep(70.,110.,t))*(1.-smoothstep(28.,44.,-eye.z)));
    gl_Position=projectionMatrix*eye;
    if(tone.z<.004)gl_Position=vec4(2.,2.,2.,1.);
  }`
const stainFragment = /* glsl */ `
  uniform sampler2D grain;
  varying vec2 tile;
  varying vec3 tone;
  void main(){
    float r=length(tile);
    float ragged=texture2D(grain,tile*.006+tone.y).r*.6+texture2D(grain,tile*.021+tone.y).g*.4;
    float a=1.-smoothstep(.56,.74,r+(ragged-.5)*.62);
    if(a<.01)discard;
    vec3 oil=mix(vec3(.012,.009,.007),vec3(.05,.036,.055),ragged*ragged);
    vec3 water=vec3(.03,.042,.036);
    gl_FragColor=vec4(tone.x<.5?oil:water,a*tone.z);
    #include <colorspace_fragment>
  }`

type Track = {
  seen: number
  condition?: Condition
  /** What is left in the radiator and the sump, 0 to 1. */
  coolant: number
  oil: number
  /** Seconds since the engine gave up. */
  dead: number
  puffAt: number
  sparkAt: number
  dripAt: number
  x: number
  z: number
  metres: number
  pool: number
  spread: number
}

/** What a crash leaves behind on every car near the camera, for as long as it
 * is not repaired: steam, smoke, leaks, dragging metal, flashers. */
export function wrecks(scene: T.Scene, grain: T.Texture, burst: Burst) {
  const quad = new T.PlaneGeometry(),
    flat = new T.PlaneGeometry().rotateX(-Math.PI / 2)
  const instanced = (source: T.BufferGeometry, fields: Record<string, number>, capacity: number) => {
    const geo = new T.InstancedBufferGeometry()
    geo.setIndex(source.index)
    geo.setAttribute('position', source.attributes.position)
    const made: Record<string, T.InstancedBufferAttribute> = {}
    for (const [name, width] of Object.entries(fields)) {
      made[name] = new T.InstancedBufferAttribute(new Float32Array(capacity * width), width).setUsage(
        T.DynamicDrawUsage
      )
      geo.setAttribute(name, made[name])
    }
    geo.instanceCount = 0
    return { geo, made, dirty: () => Object.values(made).forEach((a) => (a.needsUpdate = true)) }
  }
  const seconds = { value: 0 },
    lampSlots = 16,
    puffs = 288
  const cloud = instanced(quad, { origin: 4, flight: 4, look: 4 }, puffs + lampSlots)
  const air = new T.Mesh(
    cloud.geo,
    new T.ShaderMaterial({
      uniforms: { seconds, grain: { value: grain } },
      vertexShader: puffVertex,
      fragmentShader: puffFragment,
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
    })
  )
  air.name = 'Steam, smoke and flashers'
  air.renderOrder = 9
  const stains = 160,
    road = instanced(flat, { origin: 4, look: 4, slope: 2 }, stains)
  const leaks = new T.Mesh(
    road.geo,
    new T.ShaderMaterial({
      uniforms: { seconds, grain: { value: grain } },
      vertexShader: stainVertex,
      fragmentShader: stainFragment,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  )
  leaks.name = 'Oil and coolant'
  leaks.renderOrder = 1
  for (const m of [air, leaks]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  let tracks = new WeakMap<Actor, Track>(),
    space: Physics | undefined,
    last = -1,
    next = 0,
    spot = 0,
    until = -1,
    wet = -1,
    lamps = 0,
    seed = 1977
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const relay = new T.Vector3()
  const { origin, flight, look } = cloud.made

  function puff(
    at: { x: number; z: number },
    y: number,
    v: { x: number; y: number },
    kind: number,
    size: number,
    alpha: number
  ) {
    const i = lampSlots + next,
      life = kind ? 2.6 + 1.7 * random() : 1.5 + 1.1 * random()
    origin.setXYZW(i, at.x, groundY(at) + y, at.z, seconds.value)
    flight.setXYZW(
      i,
      v.x * 0.42 + (random() - 0.5) * 0.7,
      (kind ? 0.85 : 1.25) * (0.75 + 0.5 * random()),
      v.y * 0.42 + (random() - 0.5) * 0.7,
      life
    )
    look.setXYZW(i, size * (0.8 + 0.4 * random()), kind, random(), alpha)
    next = (next + 1) % puffs
    until = Math.max(until, seconds.value + life)
  }
  function stain(slot: number, at: { x: number; z: number }, radius: number, water: boolean, alpha: number) {
    const y = groundY(at),
      e = 0.4
    road.made.origin.setXYZW(slot, at.x, y + 0.019, at.z, seconds.value)
    road.made.look.setXYZW(slot, radius, +water, random(), alpha)
    road.made.slope.setXY(
      slot,
      (groundY({ x: at.x + e, z: at.z }) - y) / e,
      (groundY({ x: at.x, z: at.z + e }) - y) / e
    )
    road.geo.instanceCount = Math.max(road.geo.instanceCount, slot + 1)
    wet = seconds.value + 110
  }
  const claim = () => (spot = (spot + 1) % stains)

  /** Glass leaves its frame on the very frame it breaks. */
  function shatter(car: Actor, f: Frame, was: Condition | undefined, now: Condition) {
    const spray = (x: number, y: number, z: number, n: number) => {
      const p = local(car, x, z)
      burst.glass(p.x, y, p.z, car.velocity.x, car.velocity.y, n)
    }
    for (let i = 0; i < 4; i++)
      if (now.lamps[i] < 0.5 && (was?.lamps[i] ?? 1) >= 0.5)
        spray((i % 2 ? 0.68 : -0.68) * f.wide, f.lamp, (i < 2 ? -1 : 1) * (f.half - 0.05), 9)
    const y = f.belt + 0.22
    if (now.windscreen === 3 && was?.windscreen !== 3)
      for (const s of [-0.5, 0, 0.5]) spray(s * f.wide, y, f.dash + 0.1, 14)
    if (now.rearWindow === 3 && was?.rearWindow !== 3)
      for (const s of [-0.4, 0.4]) spray(s * f.wide, y, f.shelf, 15)
    for (const s of [0, 1])
      if (now.windows[s] === 3 && was?.windows[s] !== 3)
        for (const z of [-0.35, 0.25]) spray((s ? 1 : -1) * f.wide, y, z, 13)
    for (const s of [0, 1])
      if (!now.mirrors[s] && (was?.mirrors[s] ?? true)) spray((s ? 1 : -1) * f.wide, y - 0.1, f.dash + 0.2, 5)
  }

  function follow(g: Simulation, car: Actor, dt: number, near: number) {
    const f = bodyFrame(car.kind, car.style),
      now = g.time
    const c = conditionFor(car.damage, f)
    let t = tracks.get(car)
    // A car met for the first time, reset or repaired starts its own history.
    if (!t || (t.condition && !c) || now - t.seen > 1.5) {
      t = {
        seen: now,
        condition: c,
        coolant: 1,
        oil: 1,
        dead: 99,
        puffAt: now,
        sparkAt: now,
        dripAt: now,
        x: car.x,
        z: car.z,
        metres: 0,
        pool: -1,
        spread: 0,
      }
      tracks.set(car, t)
    }
    if (c && c !== t.condition) shatter(car, f, t.condition, c)
    t.condition = c
    t.seen = now
    if (!c || car.immersion > 0.2) return
    const v = car.velocity,
      speed = car.speed,
      stopped = car.hp <= 0 || car.wreck
    t.dead = stopped ? (t.dead > 98 ? 0 : t.dead + dt) : 99

    // A split radiator boils for a minute or so. The engine smokes when it is
    // nearly done, and keeps smouldering for a while after it stops.
    const hot = c.coolant > 0 && t.coolant > 0
    if (hot) t.coolant -= (dt * (0.35 + c.coolant)) / 95
    const weak = clamp((26 - car.hp) / 26, 0, 1),
      smoke = stopped ? Math.exp(-t.dead / 26) : weak
    const steam = hot ? Math.sqrt(c.coolant) * Math.min(1, t.coolant * 3) : 0
    if (steam + smoke > 0.05 && now >= t.puffAt) {
      const back = f.bonnet ? 0.34 + 0.5 * random() : 0.2
      const p = local(car, (random() - 0.5) * f.wide * 1.1, back - f.half)
      const y = f.bonnet ? f.belt - 0.06 + 0.1 * random() : f.lamp
      const oily = random() * (steam + smoke) > steam
      const share = oily ? smoke : steam
      puff(p, y, v, oily ? (stopped ? 2 : 1) : 0, 0.24 + 0.26 * share, (oily ? 0.5 : 0.46) * (0.35 + 0.65 * share))
      t.puffAt =
        now + (near < 26 ? 0.062 : 0.13) * (1.5 - 0.5 * Math.min(1, steam + smoke)) * (0.7 + 0.6 * random())
    }

    // Drops mark the way home. Standing still, they run together.
    t.metres += Math.hypot(car.x - t.x, car.z - t.z)
    t.x = car.x
    t.z = car.z
    const leak = Math.max(c.oil * t.oil, hot ? c.coolant : 0)
    if (leak > 0.03) {
      const water = hot && random() * (c.coolant + c.oil) < c.coolant
      if (speed < 0.6) {
        if (now >= t.dripAt) {
          const under = local(car, 0.12, f.bonnet ? f.front - 0.32 : f.front)
          if (t.pool < 0) t.pool = claim()
          t.spread = Math.min(0.62, t.spread + 0.024 * leak)
          stain(t.pool, under, 0.13 + t.spread, c.oil * t.oil < 0.2, 0.8)
          road.dirty()
          t.dripAt = now + 0.3
        }
      } else {
        t.pool = -1
        t.spread = 0
        if (t.metres > 0.42 + 0.9 * (1 - leak)) {
          t.metres = 0
          stain(
            claim(),
            local(car, 0.12 + (random() - 0.5) * 0.16, f.front),
            0.035 + 0.055 * random() * (0.6 + leak),
            water,
            0.72
          )
          road.dirty()
          t.oil = Math.max(0, t.oil - 0.0016)
        }
      }
    }

    // A hanging bumper or a bare rim writes its own line in sparks.
    if (speed > 3.2 && now >= t.sparkAt && looseGround(car.x, car.z) < 0.1) {
      t.sparkAt = now + 0.05
      const strength = clamp(speed / 20, 0, 1)
      for (const [i, b] of c.bumpers.entries()) {
        if (b.gone || b.loose < 0.75) continue
        const p = local(car, b.side * f.wide * 0.86, (i ? 1 : -1) * (f.half - 0.08))
        burst.sparks(p.x, 0.05, p.z, v.x, v.y, 1 + Math.round(3 * strength * random()), strength)
      }
      for (const [i, w] of c.wheels.entries()) {
        if (!w.flat || random() < 0.5) continue
        const p = local(car, (i % 2 ? 0.86 : -0.86) * f.wide, i < 2 ? f.front : f.rear)
        burst.sparks(p.x, 0.05, p.z, v.x, v.y, 1 + Math.round(2 * strength), strength * 0.8)
      }
    }

    // Left in the road, the driver at least finds the hazard switch. The same
    // relay as the indicator lenses.
    turnSignals(relay, now, 2)
    if ((stopped || car.hazards) && lamps < lampSlots && relay.x > 0.02) {
      for (let i = 0; i < 4 && lamps < lampSlots; i++) {
        if (c.lamps[i] < 0.5) continue
        const end = i < 2 ? -1 : 1
        const p = local(car, (i % 2 ? 0.88 : -0.88) * f.wide, end * (f.half + 0.02))
        origin.setXYZW(lamps, p.x, groundY(p) + f.lamp - 0.04, p.z, now)
        flight.setXYZW(lamps, 0, 0, 0, 0.4)
        look.setXYZW(lamps, 0.34, 3, 0, 0.8 * relay.x)
        lamps++
      }
    }
  }

  return (g: Simulation, dt: number) => {
    const now = (seconds.value = g.time)
    if (g.space !== space || now < last) {
      space = g.space
      tracks = new WeakMap()
      road.geo.instanceCount = cloud.geo.instanceCount = next = 0
      spot = -1
      until = wet = -1
    }
    last = now
    const before = next
    const lit = lamps
    lamps = 0
    if (!g.state.upstairs && !g.life?.indoors) {
      const seen = (car: Actor) => {
        const near = distance(car, g.player)
        if (car.active && near < 58) follow(g, car, dt, near)
      }
      seen(g.dacia)
      if (g.car !== g.dacia) seen(g.car)
      if (g.traffic) for (const car of g.traffic.roadVehicles) if (car !== g.car) seen(car)
    }
    for (let i = lamps; i < lit; i++) flight.setW(i, 0.0001)
    if (next !== before || lamps || lit) {
      cloud.geo.instanceCount = lampSlots + puffs
      cloud.dirty()
    }
    air.visible = !g.state.upstairs && (now < until || lamps > 0)
    leaks.visible = !g.state.upstairs && now < wet
  }
}

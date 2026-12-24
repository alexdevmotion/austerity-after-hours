import * as T from 'three'
import type { CueEvent } from '../action.ts'
import type { Simulation } from '../simulation.ts'
import type { Crash, Struck } from '../dynamics/contract.ts'
import { clamp, distance, local } from '../world.ts'
import { groundY } from './carpati/grade.ts'

type Hit = Extract<CueEvent, { type: 'impact' }>
const styles = { CHIP: 0, GLASS: 1, LEAF: 2, MIST: 3, RING: 4, SPARK: 5, DROP: 6, FLASH: 7, JET: 8 }
const { CHIP, GLASS, LEAF, MIST, RING, SPARK, DROP, FLASH, JET } = styles
const capacity = 768

type Matter = { sparks: number; dust?: number; chips?: number[]; leaves?: boolean }
const steel: Matter = { sparks: 1 }
/** What the struck thing adds to the paint and glass of the car itself. */
const matter: Partial<Record<Struck, Matter>> = {
  car: steel,
  truck: steel,
  pole: steel,
  rail: { sparks: 1.7 },
  wall: { sparks: 0.7, dust: 0xb7aa9a, chips: [0x9a8f80, 0xcac1ab] },
  rock: { sparks: 0.6, dust: 0x96938c, chips: [0x74716a, 0x55534e] },
  tree: { sparks: 0, dust: 0x8d7a5e, chips: [0x5d4630, 0xb58a55], leaves: true },
  kerb: { sparks: 0.5, dust: 0x9a948a },
  prop: { sparks: 0.15 },
}
const lacquer = [0xc9c2b2, 0x6a4030, 0x8d867a, 0x3a2d26]

// Launches stay in world space. Only the clock changes while particles fly.
// Thin debris spins around two axes, with a second, shorter arc on landing.
const vertex = /* glsl */ `
  uniform float seconds;
  attribute vec4 origin, flight, shape;
  attribute vec4 pigment;
  varying vec2 tile;
  varying vec4 paint;
  varying vec3 detail;
  void main(){
    float t=seconds-origin.w;
    float age=t/flight.w;
    if(t<0. || age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
    int style=int(shape.x);
    float size=shape.y, salt=shape.z, phase=6.28*salt;
    tile=position.xy*2.;
    paint=vec4(pigment.rgb,shape.w);
    detail=vec3(shape.x,salt,age);
    vec3 p=origin.xyz;
    vec2 shift=vec2(0.);
    if(style<=LEAF){
      float tumble=phase+t*(8.+salt*13.);
      float drag=(1.-exp(-t*1.5))*.66667;
      p.xz+=flight.xz*drag;
      if(style==LEAF){
        float sway=phase+t*4.;
        p+=vec3(.44*sin(sway)+t*.29,flight.y*drag-1.82*(t-drag),.33*cos(sway));
        tumble=sin(sway*1.36)*1.25;
      }else{
        float fall=(flight.y+sqrt(flight.y*flight.y+19.62*p.y))/9.81;
        float dt=t-fall;
        if(dt>0.)p.y=.045+dt*(.26*(9.81*fall-flight.y)-4.905*dt);
        else p.y+=t*(flight.y-4.905*t);
      }
      float lift=smoothstep(.04,size+.06,p.y);
      p.y=max(.048,p.y);
      float yaw=phase+t*5.*lift;
      vec3 across=vec3(cos(yaw),0.,sin(yaw));
      float a=tumble*lift;
      vec3 along=vec3(-across.z*cos(a),sin(a),across.x*cos(a));
      float width=style==CHIP?.11+salt*.19:style==GLASS?.52:.55;
      p+=size*(across*width*tile.x+along*tile.y);
      paint.rgb*=.5+.6*abs(cos(a));
      if(style==GLASS)paint.rgb+=pow(max(0.,cos(yaw*2.+a)),24.)*2.7;
      paint.a*=1.-smoothstep(.76,1.,age);
    }else if(style==MIST){
      p+=flight.xyz*(1.-exp(-2.6*t))*.385;
      p.x+=.43*t*t;
      shift=tile*vec2(1.34,1.)*size*(.35+age);
      paint.a*=1.-smoothstep(.18,1.,age);
    }else if(style==RING){
      p.xz+=tile*size*(.31+age*(1.72-.86*age));
      paint.a*=1.-smoothstep(.0,1.,age);
    }else if(style==JET){
      // The trailing foot of the sheet remains attached to the water.
      float crest=tile.y*.5+.5;
      vec2 side=vec2(-flight.z,flight.x)/max(.001,length(flight.xz));
      p.xz+=flight.xz*t*(.66+.34*crest)+side*tile.x*size*(.24+age);
      p.y+=t*max(0.,flight.y-6.4*t)*crest;
      paint.a*=1.-smoothstep(.22,1.,age);
    }else if(style==FLASH){
      shift=tile*size*(1.+age);
      paint.a*=(1.-age)*(1.-age);
    }else{
      p+=flight.xyz*t;
      p.y-=4.905*t*t;
      vec2 dir=(mat3(viewMatrix)*(flight.xyz-vec3(0.,9.81*t,0.))).xy;
      float len=max(.01,length(dir));
      dir/=len;
      shift=size*(vec2(dir.y,-dir.x)*tile.x+dir*tile.y*(1.+min(10.,len*.75)));
      paint.a*=smoothstep(.01,.08,p.y)*(1.-smoothstep(.58,1.,age));
    }
    p.y+=pigment.w;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    paint.a*=smoothstep(.28,1.3,-eye.z)*(1.-smoothstep(34.,50.,-eye.z));
    eye.xy+=shift;
    gl_Position=projectionMatrix*eye;
  }`
const fragment = /* glsl */ `
  uniform sampler2D grain;
  varying vec2 tile;
  varying vec4 paint;
  varying vec3 detail;
  void main(){
    int style=int(detail.x+.5);
    float salt=detail.y,age=detail.z;
    vec4 col=paint;
    vec2 uv=abs(tile);
    if(style==LEAF){
      if(uv.x+.88*uv.y*uv.y>.91+.08*sin(tile.y*15.))discard;
      col.rgb*=.87+.17*step(0.,tile.x)+.35*(1.-smoothstep(.02,.08,uv.x));
    }else if(style==CHIP || style==GLASS){
      if(uv.x>.74+tile.y*.23 || uv.y+tile.x*.18>.9)discard;
      col.rgb*=.77+.42*step(tile.x,tile.y*.3);
    }else if(style==JET){
      vec2 st=(tile+vec2(0.,-age*1.72))*vec2(.032,.009)+salt;
      float water=texture2D(grain,st).g*.59+texture2D(grain,st*4.8).b*.41;
      float crest=.72+.94*(water-.5)-uv.x*uv.x*.46;
      col.a*=smoothstep(0.,.26,crest-tile.y)*(1.-smoothstep(.37,1.,uv.x));
      col.a*=smoothstep(-1.,-.37,tile.y)*(1.-smoothstep(.86,1.,tile.y));
      col.rgb*=.39+.68*smoothstep(-.7,.0,tile.y-crest)+.24*water;
    }else{
      float r=length(tile);
      if(r>1.)discard;
      if(style==MIST || style==RING){
        vec2 st=tile*(.011+.008*age)+salt;
        float curl=texture2D(grain,st).g*.59+texture2D(grain,st*4.8).b*.41;
        if(style==MIST) col.a*=smoothstep(.06,.89,curl-r*r*.67+.12);
        else {
          float front=.84+(curl-.5)*.15;
          float foam=1.-smoothstep(.007,.062,abs(r-front));
          foam+=.38*(1.-smoothstep(.01,.042,abs(r-front+.104)));
          col.a*=foam*smoothstep(.25,.68,curl);
        }
      }else if(style==FLASH) col.a*=exp(-r*6.2);
      else col.a*=1.-r*r;
    }
    gl_FragColor=col;
    #include <colorspace_fragment>
  }`

/** Splinters, torn leaves, masonry spall and spray share one bounded draw.
 * The instance buffers stay on the GPU between impacts. */
export function breakEffects(scene: T.Scene, grain: T.Texture) {
  const geo = new T.InstancedBufferGeometry(),
    quad = new T.PlaneGeometry()
  geo.setIndex(quad.index)
  geo.setAttribute('position', quad.attributes.position)
  const field = (name: string, width = 4) => {
    const attr = new T.InstancedBufferAttribute(new Float32Array(capacity * width), width).setUsage(
      T.DynamicDrawUsage
    )
    geo.setAttribute(name, attr)
    return attr
  }
  const origin = field('origin'),
    flight = field('flight'),
    shape = field('shape'),
    /** The last value is the height of the road under the burst. */
    pigment = field('pigment')
  const seconds = { value: 0 }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { seconds, grain: { value: grain } },
      defines: styles,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    })
  )
  mesh.name = 'Splinters and foam'
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 7
  scene.add(mesh)
  geo.instanceCount = 0
  let state: Simulation['state'] | undefined,
    index = 0,
    until = -1,
    tick = 0,
    foot = 0.99,
    seed = 89,
    base = 0,
    dirty = false
  const color = new T.Color()
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function add(
    mode: number,
    t: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    tint: number,
    alpha = 1
  ) {
    origin.setXYZW(index, x, y, z, t)
    flight.setXYZW(index, vx, vy, vz, life)
    shape.setXYZW(index, mode, size, rnd(), alpha)
    color.setHex(tint)
    if (mode === SPARK || mode === FLASH) color.multiplyScalar(4.8)
    pigment.setXYZW(index, color.r, color.g, color.b, base)
    index = (index + 1) % capacity
    geo.instanceCount = Math.min(capacity, geo.instanceCount + 1)
    until = Math.max(until, t + life)
    dirty = true
  }
  function splash(t: number, x: number, z: number, dx: number, dz: number, force: number, walking: boolean) {
    const scale = walking ? 0.38 + 0.47 * force : 0.53 + force
    add(RING, t, x, 0.093, z, 0, 0, 0, 1.52, 3.14 * scale, 0xe3f6f7, 0.57)
    add(RING, t + 0.13, x, 0.094, z, 0, 0, 0, 1.29, 2.07 * scale, 0xb6d8e5, 0.46)
    for (let i = 0; i < (walking ? 40 : 88); i++) {
      const side = i % 2 ? 1 : -1
      const u = scale * (1 + rnd() * 3.84) * side,
        carry = scale * (rnd() - 0.2) * 4.7
      const vx = dx * carry + dz * u,
        vz = dz * carry - dx * u
      const rise = scale * (1.34 + rnd() * 4)
      const now = t + rnd() * 0.116
      add(DROP, now, x, 0.085, z, vx, rise, vz, 1.56, 0.013 + rnd() * 0.024, 0xd1ebf6, 0.87)
      if (i % 4 < 2) {
        add(JET, now, x, 0.081, z, vx, rise, vz, Math.min(1, rise / 6.4), 1.32 * scale, 0xd7e9ed, 0.43)
      } else if (i % 8 < 4)
        add(
          MIST,
          now,
          x,
          0.15,
          z,
          vx * 1.94,
          rise,
          vz * 1.94,
          0.76 + rnd() * 0.33,
          (0.35 + rnd() * 0.62) * scale,
          0xaccbd4,
          0.41
        )
    }
  }

  function strike(ev: Hit, t: number, walking: boolean) {
    const {
      at: { x, z },
      broken,
      part,
      dx = 0,
      dz = 1,
      speed,
    } = ev
    const force = clamp(speed / 27, 0, 1)
    if (ev.kind === 'water') return splash(t, x, z, dx, dz, force, walking)
    if (!broken) return
    const tree = broken === 'tree'
    const timber = tree || broken === 'bench' || broken === 'stall' || broken === 'crate'
    const rubble = ['barrier', 'rubble', 'planter', 'monument', 'bollard'].includes(broken)
    const electric = broken === 'signal' || broken === 'pole' || broken === 'cabinet'
    const glazing = broken === 'glass' || broken === 'shelter' || broken === 'signal'
    const tint = timber
      ? [0xe7bd82, 0x7d4830, 0xbc7c42]
      : rubble
        ? [0x9a8f80, 0xcac1ab, 0x65574c]
        : [0x4c4946, 0xaaa597, 0x684d41]
    if (tree) {
      // A few leaves go at the initial strike. A second gust follows the
      // rotating crown down and continues drifting after the trunk stops.
      const fall = part?.duration ?? 0.72
      const height = part?.height ?? 4.9
      for (let i = 0; i < 48; i++) {
        const late = i >= 16,
          a = i * 2.4,
          reach = late ? (part?.slide ?? 0) + height * (0.51 + rnd() * 0.69) : 0
        const side = late ? (part?.side ?? 0) : 0
        const delay = late ? fall * (0.8 + rnd() * 0.36) : rnd() * 0.16
        const h = late ? 0.53 + 1.77 * rnd() : height * (0.69 + 0.67 * rnd())
        const power = 1.6 + rnd() * 2.9
        const leaf = [0xc78e3a, 0xe2ac55, 0x90522c, 0x937639, 0xaf612b][i % 5]
        add(
          LEAF,
          t + delay,
          (part?.x ?? x) + dx * reach + dz * side + Math.sin(a),
          h,
          (part?.z ?? z) + dz * reach - dx * side + Math.cos(a),
          Math.sin(a) * power + dx * 2,
          late ? rnd() * 4.1 : rnd() * 0.43,
          Math.cos(a) * power + dz * 2,
          3.35 + rnd() * 1.97,
          0.044 + rnd() * 0.093,
          leaf
        )
      }
    }
    const count = timber || rubble ? 30 : glazing ? 32 : 17
    for (let i = 0; i < count; i++) {
      const a = i * 2.4
      const power = (1.03 + rnd() * 4.33) * (0.63 + force * 0.84)
      const vx = (dx * 0.86 + Math.sin(a)) * power,
        vz = (dz * 0.86 + Math.cos(a)) * power
      const h = glazing ? 0.8 + rnd() * 1.46 : 0.26 + rnd() * 0.54
      const size = 0.032 + rnd() * (timber ? 0.21 : 0.109)
      add(
        glazing ? GLASS : CHIP,
        t,
        x,
        h,
        z,
        vx,
        1.18 + rnd() * 4.9,
        vz,
        2.8 + rnd() * 1.48,
        size,
        glazing ? 0x9ebec6 : tint[i % 3]
      )
      if ((rubble || timber) && i % 3 === 0) {
        add(
          MIST,
          t,
          x,
          h,
          z,
          vx * 0.83,
          1.55 + rnd() * 1.8,
          vz * 0.83,
          1.23 + rnd() * 0.53,
          rubble ? 1.32 : 0.62,
          rubble ? 0xb7aa9a : 0xcfa77a,
          rubble ? 0.65 : 0.34
        )
      }
    }
    if (timber || rubble || broken === 'glass') return
    const height = part ? part.height * 0.88 : broken === 'signal' ? 4.73 : broken === 'pole' ? 3.68 : 1.04
    if (electric) {
      add(FLASH, t, x, 0.54, z, 0, 0, 0, 0.225, 1.12, 0xc7ebff)
      add(FLASH, t + 0.06, x, height, z, 0, 0, 0, 0.18, 0.77, 0xc7ebff)
    }
    for (let i = 0; i < (electric ? 56 : 24); i++) {
      const a = i * 2.4,
        power = (2 + rnd() * 7) * (0.4 + force)
      const high = electric && i % 3 === 0
      const time = t + (high ? 0.05 : 0) + rnd() * 0.085
      add(
        SPARK,
        time,
        x,
        high ? height : 0.61,
        z,
        (0.59 * dx + Math.sin(a)) * power,
        high ? -rnd() * 4 : rnd() * 5.13,
        (0.59 * dz + Math.cos(a)) * power,
        0.22 + rnd() * 0.54,
        0.008 + rnd() * 0.012,
        electric && i % 4 === 0 ? 0xabebff : 0xff9f36
      )
    }
  }

  /** Toughened glass falls out in cubes that glint on the road for a while. */
  function glass(x: number, y: number, z: number, vx: number, vz: number, n: number) {
    base = groundY({ x, z })
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        power = 0.5 + rnd() * 2.6
      add(
        GLASS,
        seconds.value + rnd() * 0.05,
        x + (rnd() - 0.5) * 0.3,
        y + (rnd() - 0.5) * 0.24,
        z + (rnd() - 0.5) * 0.3,
        vx * (0.35 + 0.5 * rnd()) + Math.sin(a) * power,
        rnd() * 2.4,
        vz * (0.35 + 0.5 * rnd()) + Math.cos(a) * power,
        3.5 + rnd() * 6,
        0.011 + rnd() * 0.021,
        i % 5 ? 0x8fb0b4 : 0xd3e6e4,
        0.9
      )
    }
  }
  /** Metal dragged over stone. The sparks keep most of its speed. */
  function sparks(x: number, y: number, z: number, vx: number, vz: number, n: number, strength: number) {
    base = groundY({ x, z })
    for (let i = 0; i < n; i++) {
      const carry = 0.3 + 0.75 * rnd(),
        spread = 0.7 + strength * 1.6
      add(
        SPARK,
        seconds.value + rnd() * 0.05,
        x,
        y + 0.03,
        z,
        vx * carry + (rnd() - 0.5) * spread,
        0.5 + rnd() * (1 + 2.6 * strength),
        vz * carry + (rnd() - 0.5) * spread,
        0.14 + rnd() * 0.42,
        0.005 + rnd() * 0.008,
        rnd() < 0.3 ? 0xffd28a : 0xff9f36
      )
    }
  }

  /** Everything is thrown off the struck surface, along the slide and with
   * whatever speed the car has kept. */
  function crash(ev: Crash, g: Simulation) {
    if (ev.struck === 'person') return
    const t = g.time,
      { x, z } = ev,
      car = ev.own ? g.car : undefined,
      m = matter[ev.struck] ?? steel
    base = groundY(ev)
    let { nx, nz } = ev
    if (car && (car.x - x) * nx + (car.z - z) * nz < 0) {
      nx = -nx
      nz = -nz
    }
    const vx = car?.velocity.x ?? 0,
      vz = car?.velocity.y ?? 0
    const along = Math.abs(ev.sliding) * (Math.sign(car ? vz * nx - vx * nz : ev.sliding) || 1)
    const sx = -nz * along,
      sz = nx * along
    // One at 145 kJ: about 60 km/h against a wall.
    const rubbing = ev.closing < 1.5
    const force = rubbing ? 0 : Math.min(1.25, Math.sqrt(Math.max(0, ev.energy)) / 380)
    const rub = clamp(Math.abs(along) / 16, 0, 1)
    const n = m.sparks * (rub * 9 + (force > 0.12 ? 8 + 34 * force : 0))
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        power = (1 + rnd() * 6.5) * (0.25 + force)
      const carry = 0.35 + 0.7 * rnd()
      add(
        SPARK,
        t + rnd() * 0.07,
        x + nx * 0.03,
        ev.y + (rnd() - 0.5) * 0.24,
        z + nz * 0.03,
        sx * carry + nx * rnd() * 2.2 + Math.sin(a) * power,
        rnd() * (1.4 + 3.6 * force),
        sz * carry + nz * rnd() * 2.2 + Math.cos(a) * power,
        0.16 + rnd() * 0.5,
        0.005 + rnd() * 0.011,
        i % 4 ? 0xff9f36 : 0xffd28a
      )
    }
    // Rubbing goes on for many frames, so each one only adds a wisp.
    if (force < 0.12) {
      if (rub > 0.2 && m.dust !== undefined)
        add(MIST, t, x, ev.y, z, sx * 0.3 + nx, 0.4, sz * 0.3 + nz, 0.7, 0.3, m.dust, 0.24)
      return
    }
    const flakes = 7 + 26 * force
    for (let i = 0; i < flakes; i++) {
      const a = i * 2.4,
        power = (0.6 + rnd() * 3.4) * (0.4 + force)
      const stone = m.chips && i % 2 ? m.chips : lacquer
      add(
        CHIP,
        t + rnd() * 0.04,
        x + (rnd() - 0.5) * 0.5,
        ev.y + (rnd() - 0.4) * 0.5,
        z + (rnd() - 0.5) * 0.5,
        vx * 0.4 + nx * 1.7 * force + Math.sin(a) * power,
        0.7 + rnd() * 4.2 * (0.4 + force),
        vz * 0.4 + nz * 1.7 * force + Math.cos(a) * power,
        3 + rnd() * 5,
        stone === lacquer ? 0.018 + rnd() * 0.05 : 0.03 + rnd() * 0.1 * force,
        stone[i % stone.length]
      )
    }
    for (let i = 0; i < 2 + 5 * force; i++)
      add(
        MIST,
        t,
        x + nx * 0.2,
        ev.y + rnd() * 0.3,
        z + nz * 0.2,
        nx * (0.5 + rnd()) + sx * 0.12 + (rnd() - 0.5) * 2 * force,
        0.4 + rnd() * 1.3,
        nz * (0.5 + rnd()) + sz * 0.12 + (rnd() - 0.5) * 2 * force,
        0.8 + rnd() * 0.9,
        (m.dust === undefined ? 0.45 : 0.85) * (0.5 + force),
        m.dust ?? 0xa59d90,
        m.dust === undefined ? 0.26 : 0.5
      )
    if (m.leaves)
      for (let i = 0; i < 14 + 22 * force; i++)
        add(
          LEAF,
          t + rnd() * 0.5,
          x + (rnd() - 0.5) * 3.4,
          2.4 + rnd() * 3.2,
          z + (rnd() - 0.5) * 3.4,
          rnd() - 0.5,
          rnd() * 0.4,
          rnd() - 0.5,
          3.6 + rnd() * 2,
          0.04 + rnd() * 0.07,
          [0xc78e3a, 0x90522c, 0x937639][i % 3]
        )
    // A winter's worth of road dirt drops out of all four arches at once.
    if (car)
      for (let i = 0; i < 24 * Math.min(1, force * 1.6); i++) {
        const p = local(car, (i % 2 ? 0.42 : -0.42) * car.w, (i % 4 < 2 ? -0.3 : 0.29) * car.d)
        const kept = 0.3 + 0.4 * rnd()
        add(
          i % 6 ? CHIP : MIST,
          t + rnd() * 0.06,
          p.x + (rnd() - 0.5) * 0.4,
          0.3 + rnd() * 0.2,
          p.z + (rnd() - 0.5) * 0.4,
          vx * kept + (rnd() - 0.5) * 1.6,
          rnd() * 0.9,
          vz * kept + (rnd() - 0.5) * 1.6,
          i % 6 ? 4 + rnd() * 5 : 0.9,
          i % 6 ? 0.02 + rnd() * 0.055 : 0.5,
          i % 6 ? (i % 3 ? 0x2b2119 : 0x41342a) : 0x6b5a48,
          i % 6 ? 1 : 0.34
        )
      }
  }

  // A pair of bow waves follows the actual velocity even while sliding.
  // Emit at a fixed cadence so the wake has the same density at 30 and 60 Hz.
  function wake(g: Simulation, frame: number) {
    const body = g.state.driving ? g.car : g.hero
    const v = body.velocity,
      speed = body.speed
    if (speed < 0.38 || (!g.state.driving && body.lift > 0.1)) return
    const dx = v.x / speed,
      dz = v.y / speed
    const force = clamp(speed / 14, 0, 1) * g.wading
    const reach = body.w * 0.53
    const bow = body.d * 0.32
    for (let i = Math.max(tick + 1, frame - 3); i <= frame; i++) {
      const t = i / 20,
        age = g.time - t
      const x = body.x - v.x * age,
        z = body.z - v.y * age
      if (!g.state.driving) {
        // Match the gait of the character and the shoe sounds.
        const cadence =
          g.state.stage === 'load'
            ? 2.55
            : speed > 2.4
              ? clamp(speed * 0.747, 2.55, 4.25)
              : clamp(speed * 1.247, 1.15, 2.55)
        const prev = Math.floor(foot)
        foot = (foot + cadence / 20) % 2
        if (Math.floor(foot) === prev) continue
        const side = prev ? 1 : -1
        const bx = x + dz * 0.16 * side,
          bz = z - dx * 0.16 * side
        add(RING, t, bx, 0.091, bz, 0, 0, 0, 1.43, 0.68 + 0.28 * g.wading, 0xbce0e7, 0.74)
        add(MIST, t, bx, 0.18, bz, dz * side, 0.61, -dx * side, 0.48, 0.29, 0xaccbd4, 0.59)
        for (let k = 0; k < 8; k++) {
          const a = k * 2.4
          add(DROP, t, bx, 0.11, bz, Math.cos(a), 0.68 + rnd() * 1.8, Math.sin(a), 0.56, 0.014, 0xd7e9f4, 0.82)
        }
        continue
      }
      if (i % 4 === 0) add(RING, t, x, 0.091, z, 0, 0, 0, 1.31, body.w * (0.76 + force), 0xd9f4f4, 0.5)
      for (const side of [-1, 1]) {
        const u = (1.2 + force * 3.2) * side
        const bx = x + dx * bow + dz * reach * side,
          bz = z + dz * bow - dx * reach * side
        add(
          MIST,
          t,
          bx,
          0.17,
          bz,
          dz * u,
          0.33 + force * 2.43,
          -dx * u,
          0.76,
          0.27 + force * 0.62,
          0xaccbd4,
          0.38 + force * 0.32
        )
        if (force > 0.09) {
          add(
            JET,
            t,
            bx,
            0.081,
            bz,
            dz * u,
            0.85 + force * 3.4,
            -dx * u,
            0.66,
            0.48 + force * 0.66,
            0xc0e2e5,
            0.38
          )
          for (let k = 0; k < 3; k++) {
            const out = u * (0.5 + rnd())
            add(
              DROP,
              t,
              bx,
              0.18,
              bz,
              dz * out,
              rnd() * 3.54 * force + 0.42,
              -dx * out,
              0.72,
              0.021,
              0xd7e9f4,
              0.79
            )
          }
        }
      }
    }
  }

  const step = (g: Simulation) => {
    const first = !state
    const frame = Math.floor(g.time * 20)
    const floor = g.state.upstairs ? 5.1 : 0
    // Reloading a checkpoint replaces state in place without rewinding time.
    if (g.state !== state || g.time < seconds.value || floor !== mesh.position.y || g.time >= until) {
      geo.instanceCount = index = 0
      tick = frame - 1
      foot = 0.99
      until = -1
      seed = 89
      state = g.state
      mesh.position.y = floor
    }
    seconds.value = g.time
    for (const ev of g.events) {
      if (ev.type === 'crash') {
        if (!floor && distance(g.player, ev) < 48) crash(ev, g)
        continue
      }
      if (ev.type !== 'impact' || (!ev.broken && (ev.kind !== 'water' || floor))) continue
      const range = distance(g.player, ev.at)
      base = floor ? 0 : groundY(ev.at)
      if (range < 48 && (ev.part?.floor ?? floor) === floor) strike(ev, g.time, !g.state.driving && range < 2)
    }
    base = 0
    if (!floor && g.wading > 0 && !g.life.aquatics.active && frame > tick) wake(g, frame)
    if (!g.wading) foot = 0.99
    tick = frame
    // Prime the Metal pipeline with the opening frame, before the first
    // splash or collision. An expired instance exits in the vertex shader.
    if (first && !dirty) {
      origin.setW(0, -2)
      flight.setW(0, 1)
      geo.instanceCount = 1
      dirty = true
    }
    mesh.visible = first || g.time < until
    if (dirty) for (const attr of [origin, flight, shape, pigment]) attr.needsUpdate = true
    dirty = false
  }
  return Object.assign(step, { glass, sparks })
}

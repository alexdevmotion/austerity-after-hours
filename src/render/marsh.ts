import * as T from 'three'
import { perimeterLimit } from '../fringe.ts'
import { random } from '../city/atlas.ts'
import type { Vec } from '../city/batch.ts'
import { airShader } from './air.ts'

/** One clump of curved blades. Roots are fixed and seed heads bend in
 * the same gusts as the long grass along the flooded summer gardens. */
function blades() {
  const pos: number[] = [],
    tint: number[] = [],
    indices: number[] = []
  const vertex = (x: number, y: number, z: number, brightness: number) => {
    pos.push(x, y, z)
    tint.push(brightness)
  }
  const rng = random(87)
  for (let i = 0; i < 9; i++) {
    const a = 2.4 * i
    const u = Math.sin(a),
      v = Math.cos(a)
    const r = rng() * 0.16
    const h = (i < 2 ? 0.92 : 0.37) + rng() * 0.39
    const bow = i < 2 ? 0.073 : 0.14 + rng() * 0.35
    const w = i < 2 ? 0.008 : 0.009 + rng() * 0.016
    const s = 0.74 + rng() * 0.47
    const n = pos.length / 3
    function blade(t: number, side: number, value: number) {
      const offset = r + bow * t * t
      vertex(u * offset + v * side, h * t, v * offset - u * side, value * s)
    }
    blade(0, -w, 0.31)
    blade(0, w, 0.4)
    blade(0.53, -w * 0.76, 0.81)
    blade(0.53, w * 0.76, 0.76)
    blade(1, 0, 1.27)
    indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4)
    if (i < 2) {
      blade(0.85, -0.014, -0.44)
      blade(0.85, 0.014, -0.64)
      blade(0.94, -0.022, -0.78)
      blade(0.94, 0.022, -0.98)
      blade(1.09, 0, -1.62)
      indices.push(n + 5, n + 6, n + 7, n + 6, n + 8, n + 7, n + 7, n + 8, n + 9)
    }
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('intensity', new T.Float32BufferAttribute(tint, 1))
  g.setIndex(indices)
  return g
}

const growth = /*glsl*/ `
  attribute vec4 root;
  attribute float intensity;
  ${airShader}
  uniform float seconds,dusk;
  varying vec3 tint;
  void main(){
    float c=cos(root.w),s=sin(root.w);
    vec2 side=mat2(c,s,-s,c)*position.xz;
    float phase=dot(root.xy,vec2(.65,.39))+1.64*seconds;
    float wind=.083+.105*sin(phase)+.079*sin(.37*phase+seconds*.6);
    side+=vec2(.96,-.3)*wind*position.y*position.y;
    float dist=distance(cameraPosition.xz,root.xy);
    float h=root.z*(1.-smoothstep(23.,39.,dist));
    vec3 world=vec3(root.x+side.x*(.72+.36*h),.006+h*position.y,root.y+side.y*(.72+.36*h));
    vec4 view=viewMatrix*vec4(world,1.);
    vec3 leaf=mix(vec3(.054,.084,.027),vec3(.29,.181,.067),smoothstep(.2,1.55,root.z)+s*.27);
    vec3 seed=vec3(.42,.26,.103);
    vec3 grass=intensity>0.?leaf:seed;
    grass*=abs(intensity)*(.86+.21*s+.22*wind);
    grass*=mix(vec3(1.21,.99,.8),vec3(.26,.32,.41),dusk);
    tint=inAir(grass,world-cameraPosition,1.,240.);
    gl_Position=projectionMatrix*view;
  }`
const paint = /*glsl*/ `
  varying vec3 tint;
  void main(){
    gl_FragColor=vec4(tint,1.);
    #include <colorspace_fragment>
  }`

// Set the wing roots on the body centreline, so banking and beats turn
// around the shoulders. The birds follow the flooded side of the bank.
function birds() {
  const vertices: number[] = [],
    flock: number[] = []
  const rng = random(1900)
  for (const [x, z] of [
    [-457, -192],
    [-460, 347],
    [309, -482],
    [461, -50],
    [461, 343],
    [180, 465],
    [-216, 460],
    [78, -771],
    [-126, 766],
    [764, 95],
    [-771, -93],
    [111, -1235],
    [-1240, -315],
    [1248, -161],
    [385, 1214],
  ]) {
    for (let i = 0; i < 11; i++) {
      const anchor = [x + rng() * 23, z + rng() * 19, 6 + rng() * 6, rng() * 6.28]
      for (const wing of [-1, 1]) {
        vertices.push(0, 0.01, -0.21, 0, 0, 0.24, wing * 0.48, 0.18, -0.07)
        vertices.push(0, 0, 0.24, wing * 0.48, 0.18, -0.07, wing * 0.84, 0.12, 0.17)
        for (let j = 0; j < 6; j++) flock.push(...anchor)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('flock', new T.Float32BufferAttribute(flock, 4))
  return geo
}
const flight = /*glsl*/ `
  attribute vec4 flock;
  ${airShader}
  uniform float seconds;
  varying vec3 tint;
  void main(){
    float phase=seconds*.241+flock.w*.2;
    vec2 heading=vec2(cos(phase),sin(phase));
    vec2 side=vec2(-heading.y,heading.x);
    vec2 path=flock.xy+29.*side;
    float flap=sin(seconds*16.+flock.w)*smoothstep(-.25,.25,sin(seconds+flock.w));
    float altitude=flock.z+3.4*sin(phase*1.55)+position.y+
      abs(position.x)*flap*.61-position.x*.17;
    path+=side*position.x*(1.-.19*abs(flap))+heading*position.z;
    vec3 at=vec3(path.x,altitude,path.y);
    vec4 view=viewMatrix*vec4(at,1.);
    tint=inAir(vec3(.012,.017,.024),at-cameraPosition,1.,240.);
    gl_Position=projectionMatrix*view;
  }`

// A seeded cutout atlas of dry brome, yarrow and reed beds. A gust
// moves the tips of the crossed strips while their bases stay in the mud.
function meadowTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const p = c.getContext('2d')!
  const rng = random(200407)
  const palettes = [
    ['#343f1f', '#434c28', '#595e29', '#68713a', '#787a41', '#a29c5c'],
    ['#443419', '#74592e', '#816738', '#957944', '#b99b62', '#c8ac73'],
    ['#4c431c', '#65542b', '#947239', '#9f813e', '#b89947', '#d6ae5b'],
    ['#293724', '#444c2e', '#51572b', '#717239', '#8e814c', '#b39b60'],
  ]
  palettes.forEach((colors, i) => {
    const tall = i > 1
    p.save()
    p.translate(256 * i, 0)
    p.beginPath()
    p.rect(4, 4, 248, 251)
    p.clip()
    for (let j = 0; j < 20; j++) {
      const origin = 26 + rng() * 204
      const size = (0.58 + 0.42 * rng()) * (1 - Math.abs(128 - origin) / 241)
      for (let k = 0; k < 23; k++) {
        const seed = k === 0 && (tall || rng() > 0.39)
        const base = origin + (rng() - 0.5) * 27
        const length = (seed ? 204 : 49 + rng() * 146) * size
        const delta = (rng() - 0.4) * (tall ? 31 : 65) + 0.17 * (base - 128)
        const top = base + delta,
          h = 259 - length
        const w = 0.61 + rng() * (tall ? 1.08 : 1.23)
        p.fillStyle = colors[Math.floor((rng() * 0.74 + 0.26 * size) * 5.99)]
        p.beginPath()
        p.moveTo(base - w, 259)
        p.quadraticCurveTo(base + delta * 0.22 - w, h + 0.57 * length, top, h)
        p.quadraticCurveTo(base + delta * 0.22 + w, h + 0.58 * length, base + w, 259)
        p.fill()
        if (!seed) continue
        p.strokeStyle = p.fillStyle
        p.lineWidth = 0.85
        p.beginPath()
        p.moveTo(base, 259)
        p.quadraticCurveTo(base + 0.22 * delta, h + 0.57 * length, top, h)
        p.stroke()
        const depth = i === 0 ? 7 : 12 + Math.floor(rng() * 10)
        for (let l = 0; l < depth; l++) {
          p.fillStyle = i === 0 ? (rng() > 0.5 ? '#c4bf81' : '#c6a262') : rng() > 0.6 ? '#975d33' : '#c19859'
          const f = l / depth
          const x = top + delta * f * 0.23 + (rng() - 0.5) * (i === 0 ? 8 : 4)
          p.beginPath()
          p.ellipse(
            x,
            h - l * 1.25,
            0.52 + rng() * 0.69,
            i === 0 ? 1.2 : 2.12,
            (l % 2 ? 1 : -1) * 0.52,
            0,
            Math.PI * 2
          )
          p.fill()
        }
      }
    }
    p.restore()
  })
  const atlas = new T.CanvasTexture(c)
  atlas.colorSpace = T.SRGBColorSpace
  return atlas
}

function meadow(scene: T.Scene, uniforms: Record<string, T.IUniform>, roots: T.InstancedBufferAttribute) {
  const pos: number[] = [],
    idx: number[] = []
  for (const a of [0, 1]) {
    const n = pos.length / 3
    for (const v of [0, 0.45, 1]) pos.push(-0.5, v, a, 0, v, a, 0.5, v, a)
    for (const j of [n, n + 1, n + 3, n + 4]) idx.push(j, j + 1, j + 3, j + 1, j + 4, j + 3)
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('root', roots)
  geo.setIndex(idx)
  const weeds: { value: T.Texture | null } = { value: null }
  const mat = new T.ShaderMaterial({
    uniforms: { ...uniforms, weeds },
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 root;
      uniform float seconds,dusk;
      varying vec2 uvMeadow;
      varying vec3 exposure,veil;
      ${airShader}
      void main(){
        float pond=step(.82,root.z);
        float a=root.w+position.z*1.57;
        float range=distance(cameraPosition.xz,root.xy);
        float h=position.y;
        float sway=dot(root.xy,vec2(.65,.39))+1.64*seconds;
        float gust=.083+.105*sin(sway)+.079*sin(.37*sway+seconds*.6);
        float breadth=1.89+.44*sin(1.7*root.w)+root.z*.26;
        vec2 side=vec2(cos(a),sin(a));
        // Off-axis growth bends the silhouettes and breaks up straight lines at the roots.
        vec2 p=root.xy+side*position.x*breadth+vec2(-side.y,side.x)*(.18*sin(a+8.*position.x));
        p+=vec2(.96,-.3)*gust*h*h;
        float y=h*root.z*(1.61-.19*pond)*(1.-smoothstep(74.,109.,range))-.019-.15*abs(position.x);
        vec4 view=viewMatrix*vec4(p.x,y,p.y,1.);
        float tile=pond*2.+step(.5,fract(root.w*.32+position.z*.33));
        uvMeadow=vec2((tile+.5+position.x*.976)*.25,.011+.97*h);
        vec3 brightness=mix(vec3(1.13,1.,.86),vec3(.31,.36,.46),dusk);
        // Haze is linear in colour, so two samples of it give share and tint.
        vec3 ray=vec3(p.x,y,p.y)-cameraPosition;
        veil=inAir(vec3(0.),ray,1.,240.);
        exposure=brightness*(.29+.74*smoothstep(0.,.55,h))*(.91+.26*cos(a))*(inAir(vec3(1.),ray,1.,240.)-veil);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `
      uniform sampler2D weeds;
      varying vec2 uvMeadow;
      varying vec3 exposure,veil;
      void main(){
        vec4 blade=texture2D(weeds,uvMeadow);
        float edge=abs(fract(uvMeadow.x*4.)-.5);
        if(blade.a<.31+.64*smoothstep(.32,.49,edge)) discard;
        gl_FragColor=vec4(blade.rgb*exposure+veil,1.);
        #include <colorspace_fragment>
      }`,
  })
  const grass = new T.Mesh(geo, mat)
  grass.frustumCulled = false
  grass.name = 'Stufăriș'
  grass.onBeforeRender = () => {
    weeds.value ??= meadowTexture()
  }
  const base = new T.InstancedBufferGeometry()
  base.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3))
  base.setIndex([0, 1, 2, 0, 2, 3])
  base.setAttribute('root', roots)
  const soil = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 root;
      varying vec2 d;
      varying float strength;
      void main(){
        d=position.xz;
        vec2 p=root.xy+d*vec2(1.37,1.16)+vec2(.16,.27)*root.z;
        strength=.39*(1.-smoothstep(26.,96.,distance(cameraPosition.xz,root.xy)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.021,p.y,1.);
      }`,
    fragmentShader: `
      varying vec2 d;
      varying float strength;
      void main(){
        gl_FragColor=vec4(.008,.015,.008,strength*(1.-smoothstep(0.,1.,dot(d,d))));
        #include <colorspace_fragment>
      }`,
  })
  const shadows = new T.Mesh(base, soil)
  shadows.name = 'Umbre de iarbă'
  shadows.frustumCulled = false
  scene.add(grass, shadows)
  return (count: number) => {
    grass.visible = shadows.visible = count > 0
    base.instanceCount = geo.instanceCount = count
  }
}

function vapour(vents: Vec[], uniforms: Record<string, T.IUniform>) {
  const billows: number[] = [],
    timing: number[] = []
  const count = 21
  for (const [x, y, z] of vents) {
    for (let i = 0; i < count; i++) {
      billows.push(x, y, z, y < 50 ? 11 : 3.1)
      timing.push((i + 0.5) / count)
    }
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.setAttribute('vent', new T.InstancedBufferAttribute(Float32Array.from(billows), 4))
  geo.setAttribute('timing', new T.InstancedBufferAttribute(Float32Array.from(timing), 1))
  geo.instanceCount = timing.length
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 vent;
      attribute float timing;
      uniform float seconds,dusk;
      varying vec2 uvSmoke;
      varying vec4 steam;
      varying float puff;
      void main(){
        puff=timing*61.+vent.z;
        float life=fract(seconds*.065+timing+vent.z*.055);
        float variation=timing*127.24+vent.z*.3;
        float a=sin(variation),b=cos(variation);
        float cooling=step(6.,vent.w);
        vec3 drift=vec3((life*44.+4.)*life,life*(35.+a*5.),-13.*life);
        drift+=vec3(a,b,a*b)*life*6.;
        vec4 view=viewMatrix*vec4(vent.xyz+drift,1.);
        float shape=(vent.w*(.62+.7*life)+life*12.)*(.92+.19*a);
        view.xy+=position.xy*shape;
        uvSmoke=position.xy;
        gl_Position=projectionMatrix*view;
        vec3 color=mix(vec3(.054,.047,.045),vec3(.69,.61,.51),cooling);
        float opacity=mix(.28,.155,cooling)*smoothstep(0.,.084,life)*
          (1.-smoothstep(.15,.98,life))*(1.-smoothstep(41.,241.,-view.z));
        steam=vec4(color*(1.-.77*dusk),opacity);
      }`,
    fragmentShader: `
      varying vec2 uvSmoke;
      varying vec4 steam;
      varying float puff;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float cloud(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
      }
      void main(){
        float r=dot(uvSmoke,uvSmoke);
        float torn=r*.7+cloud(uvSmoke*2.1+puff)*.75+cloud(uvSmoke*5.3-puff)*.35-.28;
        gl_FragColor=vec4(steam.rgb,steam.a*1.25*(1.-smoothstep(.55,1.,r))*(1.-smoothstep(.12,.95,torn)));
        #include <colorspace_fragment>
      }`,
  })
  const m = new T.Mesh(geo, mat)
  m.frustumCulled = false
  m.name = 'Abur de la CET'
  return m
}

// A 118 m patch of visible reeds touches at most nine neighbouring
// cells. Sort the roots once and size both instance buffers to the
// busiest neighbourhood instead of carrying two copies of the world.
function patches(plots: number[]) {
  const edge = 128,
    size = Math.ceil((perimeterLimit * 2) / edge) + 2
  const cell = (x: number) => 1 + Math.floor((x + perimeterLimit) / edge)
  const bin = (k: number) => cell(plots[k]) + size * cell(plots[k + 1])
  const ends = new Uint32Array(size * size + 1)
  for (let k = 0; k < plots.length; k += 4) ends[bin(k) + 1] += 4
  for (let i = 1; i < ends.length; i++) ends[i] += ends[i - 1]
  const at = ends.slice()
  const stems = new Float32Array(plots.length)
  for (let i = 0; i < plots.length; i += 4) {
    const j = bin(i)
    for (let n = 0; n < 4; n++) stems[at[j]++] = plots[i + n]
  }
  let capacity = 0
  for (let z = 1; z < size - 1; z++)
    for (let x = 1; x < size - 1; x++) {
      let count = 0
      for (let k = z - 1; k <= z + 1; k++) count += ends[k * size + x + 2] - ends[k * size + x - 1]
      capacity = Math.max(capacity, count)
    }
  const index = (x: number, z: number) =>
    Math.max(1, Math.min(size - 2, cell(x))) + size * Math.max(1, Math.min(size - 2, cell(z)))
  return { stems, ends, capacity, size, index }
}

export function marsh(scene: T.Scene, plots: number[], vents: Vec[]) {
  const uniforms = {
    seconds: { value: 0 },
    dusk: { value: 0 },
  }
  const mesh = (g: T.BufferGeometry, vertexShader: string, name: string) => {
    const mat = new T.ShaderMaterial({ vertexShader, fragmentShader: paint, uniforms, side: T.DoubleSide })
    const m = new T.Mesh(g, mat)
    m.frustumCulled = false
    m.name = name
    scene.add(m)
    return m
  }
  const g = blades()
  const { stems, ends, capacity, size, index } = patches(plots)
  const roots = new T.InstancedBufferAttribute(new Float32Array(capacity), 4).setUsage(T.DynamicDrawUsage)
  const turf = meadow(scene, uniforms, roots)
  const tips = new T.InstancedBufferAttribute(new Float32Array(capacity), 4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('root', tips)
  g.instanceCount = 0
  const grass = mesh(g, growth, 'Papură')
  const flock = mesh(birds(), flight, 'Păsări de baltă')
  const steam = vapour(vents, uniforms)
  scene.add(steam)
  let lastX = Infinity,
    lastZ = Infinity
  return (time: number, camera: T.Camera, dusk: number) => {
    const { x, z } = camera.position
    uniforms.seconds.value = time
    uniforms.dusk.value = dusk
    flock.visible = Math.max(Math.abs(x), Math.abs(z)) > 160
    steam.visible = x < -190
    if ((lastX - x) ** 2 + (lastZ - z) ** 2 < 64) return
    lastX = x
    lastZ = z
    let n = 0,
      heads = 0
    if (Math.max(Math.abs(x), Math.abs(z)) > 285) {
      const middle = index(x, z)
      for (let j = middle - size; j <= middle + size; j += size) {
        for (let k = ends[j - 1]; k < ends[j + 2]; k += 4) {
          const dist = (stems[k] - x) ** 2 + (stems[k + 1] - z) ** 2
          if (dist < 47 ** 2 && (stems[k + 2] > 0.82 ? stems[k + 3] > 2.5 : stems[k + 3] < 1.5))
            tips.setXYZW(heads++, stems[k], stems[k + 1], stems[k + 2], stems[k + 3])
          if (dist < 118 ** 2) roots.setXYZW(n++, stems[k], stems[k + 1], stems[k + 2], stems[k + 3])
        }
      }
    }
    g.instanceCount = heads
    grass.visible = heads > 0
    turf(n)
    if (heads) {
      tips.clearUpdateRanges()
      tips.addUpdateRange(0, heads * 4)
      tips.needsUpdate = true
    }
    if (n) {
      roots.clearUpdateRanges()
      roots.addUpdateRange(0, n * 4)
      roots.needsUpdate = true
    }
  }
}

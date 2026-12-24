import * as T from 'three'
import { grass, random, shop } from './atlas.ts'
import { Batch, surface, type Vec } from './batch.ts'
import { bench, tree } from './street.ts'
import { basins, channelWidth, halfChannel, riverZ } from './riverPath.ts'
import type { Box } from '../world.ts'

const cream = 0xffc997,
  violet = 0x423448,
  brass = 0xb37854
const blue = 0x46d1ff,
  rose = 0xff498a

// Each bow lands on two shoes at the ends of the rail. The overhead
// crossbeams also depend on the shoes on the far side of the road.
const shoes = (x: number) => ['bridge:' + x + ':a', 'bridge:' + x + ':b']

function deck(g: Batch, x: number, z: number, direction: number, end: boolean) {
  const central = Math.round(x / 100) % 2 === 0
  const accent = central ? rose : blue
  const stone = 0xd4a08b
  const [leftShoe, rightShoe] = shoes(x)
  const rails: string[] = []
  g.frame(x, z, (direction * Math.PI) / 2)
  for (let i = 0; i < 8; i++) {
    const u = i * 4 - 16
    const from = i === 0 ? -16.5 : u,
      to = i === 7 ? 16.5 : u + 4
    const middle = (from + to) / 2,
      width = to - from
    rails.push(g.beginProp('rail', i === 0 ? leftShoe : i === 7 ? rightShoe : undefined))
    g.solid(middle, 0, width, 0.76, 1.36, 'metal')
    g.box(middle, 0.22, 0, width, 0.43, 0.76, stone)
    g.box(middle, 1.15, 0, width, 0.14, 0.24, violet)
    for (let post = u; post < to; post += 2) {
      g.box(post, 0.75, 0, 0.13, 0.85, 0.13, violet)
      g.box(post, 1.28, 0, 0.2, 0.18, 0.2, cream)
    }
    g.box(middle, 0.45, 0.38, width, 0.065, 0.065, accent)
    g.endProp()
  }
  for (const sign of [-1, 1]) {
    const u = sign * 17
    g.beginProp('pole')
    g.solid(u, 0, 1.09, 0.92, 4.58)
    g.box(u, 0.89, 0, 1.07, 1.78, 0.89, stone)
    g.box(u, 1.83, 0, 1.22, 0.21, 1.06, cream)
    g.box(u, 2.8, 0, 0.25, 2, 0.25, brass)
    g.box(u, 4.07, 0, 0.58, 0.86, 0.58, 0xffe6a3)
    g.box(u, 4.55, 0, 0.76, 0.13, 0.76, violet)
    g.endProp()
  }
  if (end) return
  const color = central ? 0x8e3542 : 0x33617b
  const height = central ? 11 : 6
  const peak = (u: number) => 0.72 + height * (1 - (u / 16) ** 2)
  g.beginProp('rail', leftShoe, 'wire', [rightShoe])
  for (let k = -8; k < 8; k++) {
    const u = k * 2,
      a = peak(u),
      b = peak(u + 2)
    for (const offset of [-0.26, 0.26]) {
      g.strut([u, a, offset], [u + 2, b, offset], 0.23, color)
      g.strut([u, a + 0.2, offset], [u + 2, b + 0.2, offset], 0.047, accent)
    }
  }
  g.endProp()
  for (let k = -7; k < 8; k++) {
    const u = k * 2,
      h = peak(u)
    const rail = rails[Math.floor((k + 8) / 2)]
    g.beginProp(
      'rail',
      rail,
      'wire',
      [leftShoe, rightShoe].filter((id) => id !== rail)
    )
    g.strut([u, 1.22, 0], [u, h, 0], 0.052, violet)
    g.box(u, h, 0, 0.16, 0.3, 0.81, cream, true)
    g.endProp()
  }
}

const lantern = (block: number, slice: number, side: number) => 'quay:' + block + ':' + slice + ':' + side

function light(g: Batch, x: number, z: number, id: string) {
  g.frame(x, z)
  g.beginProp('pole', id)
  g.solid(0, 0, 0.42, 0.42, 4.9, 'metal')
  g.box(0, 0.44, 0, 0.42, 0.88, 0.42, violet)
  g.box(0, 2.13, 0, 0.14, 4.25, 0.14, violet)
  g.box(0, 3.63, 0, 1.63, 0.12, 0.13, brass)
  for (const k of [-1, 0, 1]) {
    const y = k === 0 ? 4.59 : 4
    g.box(k * 0.68, y, 0, 0.42, 0.68, 0.42, 0xffe7a9, true)
    g.box(k * 0.68, y + 0.37, 0, 0.56, 0.11, 0.57, violet)
  }
  g.pool(0, 0, 7, 7, 0xa05132)
  g.endProp()
}

function coffee(g: Batch, solids: Box[], x: number, z: number, side: number, i: number) {
  g.frame(x, z, side > 0 ? Math.PI : 0)
  solids.push({ x, z, w: 6.8, d: 3.6, height: 3.34 })
  g.box(0, 1.57, 0, 6.8, 3.14, 3.6, violet)
  g.surface = surface.shopfront
  g.panel(0, 1.55, 1.81, 6.7, 3.1, shop(i))
  g.panel(0, 1.55, -1.81, -6.7, 3.1, shop(i))
  g.surface = surface.render
  g.box(0, 3.23, 0.6, 7.3, 0.27, 5.2, 0x9c3e51, true)
  g.box(0, 3.21, 3.22, 7.25, 0.12, 0.08, 0xff815b)
  for (const u of [-3.23, 3.23]) {
    g.beginProp('pole')
    g.solid(u, 2.92, 0.1, 0.1, 3.1, 'metal')
    g.box(u, 1.55, 2.92, 0.09, 3.1, 0.09, brass)
    g.endProp()
  }
  g.pool(0, 2.8, 11, 6, 0x854433)
}

const slices = 12
export function waterfront(g: Batch, solids: Box[], cx: number) {
  const rng = random(12659 + cx)
  const left = cx - channelWidth / 2
  const length = channelWidth / slices
  for (const side of [-1, 1]) {
    const bridge = cx + side * 50
    deck(g, cx + (side * channelWidth) / 2, riverZ(bridge), -side, Math.abs(bridge) === 400)
    if (Math.abs(bridge) === 400) deck(g, bridge + side * 12.5, riverZ(bridge), side, true)
  }
  for (let k = 0; k < slices; k++) {
    const x = left + k * length,
      z = riverZ(x),
      end = riverZ(x + length)
    for (const side of [-1, 1]) {
      const start = z + side * halfChannel,
        stop = end + side * halfChannel
      // The bank bends between crossings. Align each breakable section to
      // its actual slope and leave the channel itself free of fixtures.
      g.frame(x + length / 2, (start + stop) / 2, -Math.atan2(stop - start, length))
      g.beginProp('rail')
      g.solid(0, 0, Math.hypot(length, stop - start), 0.42, 1.27, 'metal')
      g.frame()
      g.strut([x, 0.21, start], [x + length, 0.21, stop], 0.21, 0xb78783)
      g.strut([x, 0.91, start], [x + length, 0.91, stop], 0.058, brass)
      g.strut([x, 0.54, start], [x + length, 0.54, stop], 0.036, violet)
      g.box(x, 0.55, start, 0.3, 1.12, 0.3, violet)
      g.box(x, 1.18, start, 0.39, 0.18, 0.39, k % 2 ? cream : blue)
      for (let j = 1; j <= 4; j++)
        g.box(x + j * 1.25, 0.63, start + ((stop - start) * j) / 5, 0.047, 0.56, 0.047, violet)
      g.endProp()
      const inner = side * 5.8,
        outer = side * 9.75
      if (k !== 5 && k !== 6) {
        g.quad(
          [x, 0.012, start + inner],
          [x + length, 0.012, stop + inner],
          [x + length, 0.012, stop + outer],
          [x, 0.012, start + outer],
          0xffffdd,
          grass
        )
        g.strut([x, 0.09, start + inner], [x + length, 0.09, stop + inner], 0.08, 0xcba688)
      }
      if (k % 3 === 1) light(g, x, start + side * 0.94, lantern(cx, k, side))
      if (k % 2 === 0 && k !== 6) {
        tree(g, rng, x + 1.4, start + side * 7.49)
        bench(g, x + 1.4, start + side * 5.12, side > 0 ? Math.PI : 0)
      }
    }
  }
  if (cx === 50 || cx === 250 || cx === -150) {
    const x = cx - 50
    g.frame(x, riverZ(x))
    const [left, ...others] = [...shoes(x - 12.5), ...shoes(x + 12.5)]
    g.beginProp('rail', left, 'wire', others)
    for (const z of [-6, 0, 6]) {
      const y = 0.72 + 11 * (1 - (z / 16) ** 2)
      g.box(0, y, z, 25.25, 0.31, 0.46, 0x80364b, true)
      g.box(0, y - 0.18, z, 24.9, 0.044, 0.08, 0xffc36e, true)
      for (const d of [-1, 1]) g.strut([12.5 * d, y - 2.7, z], [8.8 * d, y, z], 0.12, 0x80364b)
    }
    g.endProp()
  }
  const side = Math.sin(cx * 0.025) < 0 ? 1 : -1
  coffee(g, solids, cx, riverZ(cx) + side * (halfChannel + 8.2), side, basins.includes(cx) ? 8 : 11)
}

const waterShader = /* glsl */ `
uniform float clock, free;
uniform vec3 haze;
varying vec3 world;
varying vec2 bank;
varying vec2 lit;
float hash(vec2 p){return fract(sin(dot(mod(p,512.),vec2(119.1,73.7)))*14971.37);}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main() {
  vec2 p=world.xz;
  float t=clock;
  vec3 ray=normalize(world-cameraPosition);
  float rough=noise(vec2(p.x*1.6-t,p.y*7.+t*.55))-.5;
  float wave=noise(vec2(p.x*.51+t*.47,p.y*3.-t*.27))-.5;
  float ripple=rough*.55+wave;
  float v=clamp(1.+ray.y,0.,1.);
  vec3 col=mix(vec3(.008,.019,.021),vec3(.042,.083,.086),v+ripple*.5);
  float glint=clamp(dot(ray,normalize(vec3(-.055,-.186,-1.)))+.058*ripple,0.,1.);
  col+=vec3(1.,.34,.16)*pow(glint,57.)*.65;
  col+=vec3(.94,.4,.21)*pow(glint,145.)*.81;
  float edge=1.-abs(bank.y);
  float lamps=abs(mod(bank.x+3.125+ripple*(2.+edge*7.),18.75)-9.375);
  float light=mix(lit.x,lit.y,smoothstep(-.36,.36,bank.y));
  col+=vec3(1.,.47,.15)*exp(-lamps*1.25-edge*3.)*(ripple+.58)*light;
  float fountain=min(abs(abs(p.x)-50.),abs(abs(p.x)-250.));
  float d=length(vec2(fountain,bank.y*17.));
  col+=free*vec3(.115,.23,.47)*(1.+sin(d*3.-5.*t+ripple*4.))*(1.-smoothstep(3.,11.,d));
  col*=.55+.45*smoothstep(0.,.17,edge);
  col=mix(col,haze,smoothstep(65.,308.,length(world-cameraPosition)));
  // Looking along the water, let the reflection in the ground shader through.
  gl_FragColor=vec4(col,mix(.72,.24,v*v));
  #include <colorspace_fragment>
}
`

// A translucent, moving highlight layer preserves the boulevard's planar reflections.
export function riverScene(scene: T.Scene) {
  const clock = { value: 0 }
  const free = { value: 0 },
    haze = { value: scene.fog?.color ?? new T.Color(0x958373) }
  const water = new Batch()
  const reflections: { id: string; first: number; channel: number }[] = []
  for (let cx = -350; cx < 400; cx += 100) {
    for (let i = 0; i < slices; i++) {
      if (i % 3 === 0) {
        reflections.push(
          { id: lantern(cx, i + 1, -1), first: water.count, channel: 0 },
          { id: lantern(cx, i + 1, 1), first: water.count, channel: 1 }
        )
      }
      const a = cx - channelWidth / 2 + (i * channelWidth) / slices,
        b = a + channelWidth / slices
      const pt = (x: number, side: number): Vec => [x, 0.06, riverZ(x) + halfChannel * side]
      water.quad(pt(a, -1), pt(b, -1), pt(b, 1), pt(a, 1), 0xffffff, [0, 0, 4096, 4096])
    }
  }
  const surface = water.emit(
    scene,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      // The quads wind downwards. This also keeps the layer out of the mirror pass.
      side: T.BackSide,
      uniforms: { clock, free, haze },
      vertexShader: `attribute vec2 bankLights;
    varying vec3 world; varying vec2 bank; varying vec2 lit;
    void main() {
      world=position;
      lit=bankLights;
      bank=vec2(mod(position.x+400.,100.)-12.5,uv.y*2.-1.);
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
      fragmentShader: waterShader,
    }),
    'Dâmbovița'
  )
  // One quad per bank section. Three adjoining quads share the light
  // cast by a lantern, with separate channels for each side of the water.
  const lights = new T.Uint8BufferAttribute(new Uint8Array(water.count * 2).fill(1), 2)
  surface.geometry.setAttribute('bankLights', lights)
  surface.renderOrder = -1
  const points: number[] = [],
    params: number[] = []
  const rng = random(1990)
  for (const x of basins)
    for (let jet = 0; jet < 22; jet++) {
      const theta = (jet * Math.PI) / 9
      for (let n = 0; n < 82; n++) {
        points.push(x, 0, riverZ(x))
        params.push(theta, jet < 18 ? 1 : 0, (n + rng()) / 82, rng() - 0.5)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('jet', new T.Float32BufferAttribute(params, 4))
  const jets = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { clock },
      vertexShader: `attribute vec4 jet; uniform float clock; varying vec3 tint; varying float opacity;
    void main(){
      float t=fract(jet.z+clock*(.48+jet.y*.18));
      float a=jet.x+jet.w*t*.18;
      float h=(1.-jet.y)*5.+4.2+1.6*sin(clock*1.9+a*3.+position.x*.1);
      float r=mix(.18+jet.w*t,1.3+6.*t,jet.y);
      vec3 p=position+vec3(r*cos(a),.12+4.*h*t*(1.-t)+jet.w*t*.56,r*sin(a));
      tint=mix(vec3(.18,.69,1.),vec3(1.,.18,.48),.5+.5*sin(a*2.+clock+position.x));
      vec4 view=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp((156.+178.*t)/max(.4,-view.z),1.,16.);
      opacity=(1.-smoothstep(55.,185.,-view.z))*.42;
    }`,
      fragmentShader: `varying vec3 tint; varying float opacity;
      void main(){float r=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(tint,opacity*(1.-smoothstep(.0,.5,r)));}`,
    })
  )
  jets.name = 'Fântânile'
  scene.add(jets)
  return (time: number, liberated: boolean, broken?: { has(id: string): boolean }) => {
    clock.value = time
    jets.visible = liberated
    free.value = liberated ? 1 : 0
    for (const { id, first, channel } of reflections) {
      const value = broken?.has(id) ? 0 : 1
      if (lights.array[first * 2 + channel] === value) continue
      for (let j = first; j < first + 12; j++) lights.array[j * 2 + channel] = value
      lights.needsUpdate = true
    }
  }
}

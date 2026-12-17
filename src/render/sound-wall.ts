import * as T from 'three'
import { Batch, surface, type Vec } from '../city/batch.ts'
import { portGallery as dock } from '../outer.ts'
import { distance } from '../world.ts'
import type { Simulation } from '../simulation.ts'
import { amber, dark, iron, teal, floods, truss, type Print } from './billboards.ts'

const tau = 2 * Math.PI
const pink = 0xff478f
const violet = 0x4d348d

// A backlit equalizer runs all the way across the dock. Its VU bars
// and scanning phosphor are a single surface regardless of pixel count.
function spectrum(scene: T.Scene) {
  const panel = new T.Mesh(
    new T.PlaneGeometry(17.2, 5.08),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, lit: { value: 0 } },
      vertexShader: `
    varying vec2 v;
    void main() {
      v=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    varying vec2 v;
    uniform float time,lit;
    void main() {
      vec2 uv=v*vec2(82.,26.);
      vec2 cell=fract(uv), i=floor(uv);
      float row=i.y/26., x=i.x/82.;
      vec3 base=vec3(.007,.011,.033);
      float wave=sin(x*14.+time*2.)*cos(time*.93+x*6.);
      float height=.24+wave*.21+.047*sin(x*47.-time*6.)+.16*abs(sin(x*103.+time*3.))+lit*.31;
      vec3 col=mix(vec3(.02,.53,.78),vec3(.95,.027,.41),smoothstep(.07,.55,row));
      float shape=smoothstep(.04,.18,cell.x)*smoothstep(.07,.21,cell.y);
      float power=mix(.045,.65+lit*.23,step(row,height));
      power+=.12*pow(max(0.,sin(row*4.+time*1.6)),9.);
      gl_FragColor=vec4(base+col*shape*power,1.);
    }
    `,
    })
  )
  panel.name = 'Portul Liber / egalizator'
  panel.rotation.y = Math.PI
  panel.position.set(dock.x, 2.77, dock.z + 14.078)
  scene.add(panel)
  return panel
}

/** Revolve a profile around the speaker axis. The cones are hollow
 * with a recessed centre, chrome lip, stepped rim and luminous ticks. */
function speaker(scene: T.Scene) {
  const g = new Batch()
  const at = (a: number, r: number, z: number): Vec => [Math.cos(a) * r, Math.sin(a) * r, z]
  const band = (r: number, s: number, z: number, d: number, tint: number, lit = false) => {
    g.surface = lit ? surface.light : surface.canvas
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32,
        b = ((i + 1) * tau) / 32
      g.quad(at(a, r, z), at(a, s, d), at(b, s, d), at(b, r, z), tint)
    }
  }
  band(0, 0.88, -0.25, -0.25, dark)
  band(0.88, 0.9, -0.25, 0.04, iron)
  band(0.9, 0.77, 0.04, 0.12, dark)
  band(0.77, 0.69, 0.12, 0.17, 0xfaddbc)
  band(0.69, 0.61, 0.17, 0.1, iron)
  band(0.61, 0.26, 0.1, -0.078, 0x263552)
  band(0.26, 0.17, -0.078, 0.04, 0x899097)
  band(0.17, 0, 0.04, 0.07, 0x172a3c)
  for (let i = 0; i < 12; i++) {
    const [x, y, z] = at((i * tau) / 12, 0.826, 0.113)
    g.box(x, y, z, 0.052, 0.052, 0.05, 0xb9c2c7)
  }
  const shell = g.emit(
    new T.Group(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    'Bass reflex'
  )
  const glow = new Batch()
  for (let i = 0; i < 64; i++) {
    const a = (i * tau) / 64,
      b = ((i + 0.78) * tau) / 64
    const radius = i % 4 ? 0.99 : 1.08
    glow.quad(at(a, 0.935, 0.066), at(a, radius, 0.066), at(b, radius, 0.066), at(b, 0.935, 0.066), 0xffffff)
    glow.quad(
      at(a, 0.675, 0.175),
      at(a, 0.74, 0.175),
      at(((i + 1) * tau) / 64, 0.74, 0.175),
      at(((i + 1) * tau) / 64, 0.675, 0.175),
      0xffffff
    )
    glow.quad(
      at(a, 0.199, 0.067),
      at(a, 0.225, 0.067),
      at(((i + 1) * tau) / 64, 0.225, 0.067),
      at(((i + 1) * tau) / 64, 0.199, 0.067),
      0xffffff
    )
  }
  const rim = glow.emit(new T.Group(), new T.MeshBasicMaterial({ side: T.DoubleSide }), 'Inducție')
  function unit() {
    const group = new T.Group()
    const rings = rim.clone()
    rings.material = (rim.material as T.MeshBasicMaterial).clone()
    group.add(shell.clone(), rings)
    group.rotation.y = Math.PI
    scene.add(group)
    return { group, rings, light: (rings.material as T.MeshBasicMaterial).color }
  }
  return Array.from({ length: 7 }, unit)
}

function deck(g: Batch, print: Print) {
  g.frame(dock.x, dock.z, Math.PI)
  g.surface = surface.metal
  g.box(0, 2.68, -15.08, 17.92, 5.35, 1.96, dark)
  g.solid(0, -15.08, 17.92, 1.96, 5.35, 'metal')
  g.box(0, 0.12, -13.89, 17.96, 0.24, 0.68, violet)
  for (const s of [-1, 1]) {
    const x = 9.54 * s
    truss(g, x, -14, 7.99)
    floods(g, x, -14, 7.68, s > 0 ? teal : pink)
    g.box(x, 2.32, -14.18, 1.64, 4.64, 2.08, dark)
    g.solid(x, -14.18, 1.64, 2.08, 4.64, 'metal')
    for (let j = 0; j < 3; j++) {
      const y = 0.8 + 1.52 * j
      g.box(x, y, -13.16, 1.56, 1.42, 0.12, iron)
      const point = (k: number, r: number, z: number): Vec => [
        x + Math.cos((k * tau) / 20) * r,
        y + Math.sin((k * tau) / 20) * r,
        z,
      ]
      for (let i = 0; i < 20; i++) {
        g.quad(
          point(i, 0.61, -13.084),
          point(i + 1, 0.61, -13.084),
          point(i + 1, 0, -13.09),
          point(i, 0, -13.09),
          dark
        )
        g.quad(
          point(i, 0.13, -13.07),
          point(i + 1, 0.13, -13.07),
          point(i + 1, 0, -13.04),
          point(i, 0, -13.04),
          0x637b8c
        )
      }
    }
    g.box(0, 5.4 + s * 0.11, -14.14, 20.18, 0.15, 0.21, iron)
    for (let i = 0; i < 14; i++)
      g.strut([i * 1.35 - 9.45, 5.5, -14.14], [i * 1.35 - 8.1, 6.99, -14.14], 0.05, iron)
    g.surface = surface.light
    g.box(8.66 * s, 2.77, -14.045, 0.085, 5.1, 0.07, s > 0 ? teal : pink)
    g.box(0, 2.77 + s * 2.56, -14.05, 17.39, 0.071, 0.11, s > 0 ? teal : pink)
    g.surface = surface.canvas
    for (let i = 0; i < 10; i++) g.box(s * 8.46, 0.025, 1.18 - i * 1.47, 0.124, 0.026, 1.01, i % 2 ? teal : pink)
    for (let i = 0; i < 3; i++) {
      const z = 4.92 + i * 1.12
      g.quad(
        [0, 0.034, z + 0.43],
        [2.05 * s, 0.034, z - 0.44],
        [2.05 * s, 0.034, z - 0.13],
        [0, 0.034, z + 0.74],
        0xefe9d3
      )
    }
  }
  g.box(0, 6.18, -13.98, 12.51, 1.65, 0.21, violet, true)
  print(g, 2, 0, 6.18, -13.866, 12.47, 1.62)
  print(g, 2, 0, 6.18, -14.094, 12.47, 1.62, true)
  g.surface = surface.light
  for (let i = -14; i <= 14; i++) g.box(i * 0.42, 7.135, -13.93, 0.19, 0.16, 0.17, i % 3 ? amber : teal, true)
  for (let i = 0; i < 72; i++) {
    const pt = (j: number, r: number): Vec => [Math.cos((j * tau) / 72) * r, 0.042, Math.sin((j * tau) / 72) * r]
    g.quad(pt(i, 3.83), pt(i, 4), pt(i + 0.78, 4), pt(i + 0.78, 3.83), i % 4 ? teal : pink)
  }
  g.surface = surface.render
}

export function soundWall(scene: T.Scene, g: Batch, print: Print) {
  deck(g, print)
  const panel = spectrum(scene)
  let cones: ReturnType<typeof speaker> | undefined
  return (game: Simulation) => {
    const event = game.night.gallery
    panel.visible = distance(game.player, dock) < 141
    if (!panel.visible) {
      if (cones) for (const unit of cones) unit.group.visible = false
      return
    }
    cones ??= speaker(scene)
    const t = game.time
    panel.material.uniforms.time.value = t
    panel.material.uniforms.lit.value = event
      ? event.targets.filter((l) => l.lit).length / event.targets.length
      : 0
    for (const [i, { group, rings, light }] of cones.entries()) {
      const p = event?.targets[i]
      if (!(group.visible = p !== undefined || (!event && i < 5))) continue
      group.position.set(
        p?.x ?? dock.x + (i - 2) * 3.49,
        p?.y ?? 2.37 + 0.7 * Math.sin(t * 1.58 + i * 1.3),
        p?.z ?? dock.z + 11.86
      )
      const live = !!p?.lit,
        beat = live ? Math.max(0, 1 - (t - p!.lit) * 2.65) : 0
      group.scale.setScalar((p?.lit ? 0.82 : 0.962) + beat * 0.37 + Math.cos(t * 6.28 + i) * 0.023)
      group.rotation.x = 0.06 * Math.sin(t * 1.33 + i)
      rings.rotation.z = t * (live ? 1.52 : 0.32) * (i % 2 ? 1 : -1)
      light
        .setHex(live ? teal : !event ? 0x8b7bff : i % 2 ? 0xff679d : 0xffbc50)
        .multiplyScalar((live ? 0.67 : 2.24) + beat * 3.1)
    }
  }
}

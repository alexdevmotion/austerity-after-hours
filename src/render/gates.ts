import * as T from 'three'
import { Batch, type Vec } from '../city/batch.ts'
import { distance } from '../world.ts'
import type { Simulation } from '../simulation.ts'
import { lapGates } from '../night/venues.ts'
import { bayRadius } from '../plan/taxi.ts'

// Screen-printed colours on a translucent checkpoint. One small batch for
// each layout. Only the next one is ever submitted to the renderer.
type Shape = 'left' | 'straight' | 'finish' | 'bay'
function guide(scene: T.Scene, shape: Shape) {
  const g = new Batch()
  const bay = shape === 'bay'
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 }, fade: { value: 1 }, tint: { value: new T.Color() } },
    vertexShader: `
      varying vec3 vColor0, pt;
      void main(){
        pt=position;
        vColor0=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 vColor0, pt;
      uniform float time,fade;
      uniform vec3 tint;
      void main(){
        float gain=vColor0.r;
        float stripe=.74+.26*smoothstep(-.3,.5,sin(pt.y*122.));
        float bar=pow(max(0.,cos((abs(pt.x)-pt.y)*1.57+time*5.7)),6.);
        vec3 col=gain<.01?vec3(.01,.025,.048):tint*gain*(stripe+bar*.49);
        float coverage=gain<.01?.66:clamp(gain*1.68,.135,1.);
        gl_FragColor=vec4(col,coverage*fade);
      }`,
  })
  // Avoid a second transparent back-face pass. Both sides use the same print.
  material.forceSinglePass = true
  function strip(a: Vec, b: Vec, c: Vec, d: Vec, light = 1) {
    g.quad(a, b, c, d, 0xffffff, undefined, light)
  }
  const ground = (x: number, z: number, w: number, d: number, f = 1, y = 0.066) => {
    strip(
      [x - w / 2, y, z - d / 2],
      [x + w / 2, y, z - d / 2],
      [x + w / 2, y, z + d / 2],
      [x - w / 2, y, z + d / 2],
      f
    )
  }
  if (bay) {
    // Circle, checkers and approach arrows all use the same stopping radius.
    for (let i = 0; i < 80; i++) {
      const pt = (j: number, r: number): Vec => [
        r * Math.sin((j * Math.PI) / 40),
        0.074,
        r * Math.cos((j * Math.PI) / 40),
      ]
      strip(
        pt(i, bayRadius - 0.105),
        pt(i, bayRadius),
        pt(i + 0.83, bayRadius),
        pt(i + 0.83, bayRadius - 0.105),
        i % 4 ? 1 : 1.75
      )
    }
    for (const s of [-1, 1]) {
      ground(s * 2.15, 0, 0.105, 12, 1.8)
      for (let i = 0; i < 10; i++) ground(s * 1.9, -5.7 + i * 1.23, 0.36, 0.57, 1.4)
      ground(0, s * 6, 4.42, 0.105, 1.8)
      for (let i = 0; i < 6; i++) ground(-1.85 + i * 0.665, s * 5.76, 0.32, 0.32, 1.56)
      for (let j = 0; j < 3; j++) {
        const z = 4.5 - 1.1 * j
        strip([0, 0.076, z], [s * 1.23, 0.076, z + 0.58], [s * 1.23, 0.076, z + 0.34], [0, 0.076, z - 0.24], 1.28)
      }
    }
    ground(0, 0, 4.2, 12, 0.13)
    // Taxi roof light, high enough for a DAC lorry to pull underneath.
    const u = 4.8
    strip([-1.6, u, 0], [1.6, u, 0], [1.16, u + 1.23, 0], [-1.16, u + 1.23, 0], 1.27)
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 8; k++) {
        if ((j + k) % 2) continue
        const x = (k - 4) * 0.282,
          y = u + 0.186 + j * 0.29
        strip([x, y, 0.015], [x + 0.282, y, 0.015], [x + 0.282, y + 0.29, 0.015], [x, y + 0.29, 0.015], 0)
      }
    strip([-0.38, u - 0.08, 0], [0.38, u - 0.08, 0], [0, u - 0.49, 0], [0, u - 0.49, 0], 1.9)
  } else {
    for (const s of [-1, 1]) {
      const f = (x: number, y: number): Vec => [s * x, y, 0]
      strip(f(6.78, 0), f(7.84, 0), f(7.84, 5.58), f(6.78, 4.58), 0.16)
      strip(f(7.74, 0.05), f(7.88, 0.05), f(7.88, 5.64), f(7.74, 5.52), 2.52)
      strip(f(6.76, 0.05), f(6.81, 0.05), f(6.81, 4.68), f(6.76, 4.6), 0.83)
      strip(f(5.88, 4.04), f(6.35, 4.04), f(7.88, 5.64), f(7.4, 5.64), 2.3)
      for (let i = 0; i < 4; i++) {
        const y = 0.53 + i * 0.83
        strip(f(6.94, y), f(7.6, y + 0.37), f(7.6, y + 0.67), f(6.94, y + 0.3), 1.52)
      }
      ground(s * 7.28, 0, 1.17, 8, 0.13)
      ground(s * 7.28, 0, 0.28, 4, 1.31)
      ground(s * 4.86, 0, 3.98, 0.14, 1.6)
      for (let j = 0; j < 3; j++) {
        const x = 4.52 - 0.93 * j
        for (const dy of [-1, 1]) {
          const a = (h: number, i: number): Vec =>
            shape === 'left' ? [s * x + i, 4.24 + dy * h, 0] : [s * x + dy * h, 4.24 - i, 0]
          if (shape !== 'finish') strip(a(0, -0.38), a(0.56, 0.06), a(0.56, 0.36), a(0, -0.08), 2.32)
        }
      }
    }
    ground(0, 0, 14.4, 2.38, 0.11)
    if (shape === 'finish') {
      for (let i = -16; i < 16; i++)
        for (let j = 0; j < 3; j++) {
          const x = i * 0.46,
            y = 4.95 + j * 0.46
          g.panel(x + 0.23, y, 0, 0.46, 0.46, undefined, (i + j) % 2 ? 0xffffff : 0)
          ground(x + 0.23, 0.46 * (j - 1), 0.46, 0.46, (i + j) % 2 ? 1.8 : 0, 0.085)
        }
    } else {
      for (let i = -6; i < 6; i++) ground(i * 0.45 + 0.225, 0, 0.29, 0.135, 1.55)
    }
  }
  const mesh = g.emit(scene, material, 'Planul Cincinal / ' + shape)
  mesh.visible = false
  return { mesh, material }
}

export function gates(scene: T.Scene) {
  const designs = new Map<Shape, ReturnType<typeof guide>>()
  let prior: ReturnType<typeof guide> | undefined
  return (g: Simulation) => {
    if (prior) prior.mesh.visible = false
    const r = g.plan.ride,
      gate = g.night.gate,
      pt = gate ?? g.plan.goal
    if ((!r && !gate) || !pt || g.state.upstairs) return
    const d = distance(g.player, pt)
    if (d > 176) return
    const i = r?.index ?? g.night.circuit!.gate,
      club = r?.id === 'video',
      cab = r?.id === 'taxi'
    const layout: Shape = gate
      ? i + 1 === lapGates.length
        ? 'finish'
        : 'straight'
      : cab
        ? 'bay'
        : club
          ? (['straight', 'left', 'finish'] as const)[i]
          : (['left', 'straight', 'left', 'straight', 'finish'] as const)[i]
    if (!designs.has(layout)) designs.set(layout, guide(scene, layout))
    prior = designs.get(layout)!
    const { mesh, material } = prior
    mesh.visible = true
    mesh.position.set(pt.x, 0, pt.z)
    mesh.rotation.y =
      gate?.yaw ??
      ((cab ? (i % 2 ? 2 : -1) : club ? (i === 2 ? 1 : 0) : i === 0 ? -1 : i >= 3 ? 1 : 0) * Math.PI) / 2
    material.uniforms.tint.value.set(gate ? 0x4effba : cab ? 0xffc43d : club ? 0x38ffda : 0xff784d)
    material.uniforms.fade.value = (1 - T.MathUtils.smoothstep(d, 132, 176)) * (cab && d < bayRadius ? 0.81 : 0.97)
    material.uniforms.time.value = g.time
  }
}

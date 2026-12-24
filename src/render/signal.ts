import * as T from 'three'
import { afterglow, trajectory, type Flare } from '../combat/signal.ts'
import type { Simulation } from '../simulation.ts'
import { clamp, forward } from '../world.ts'
import type { Cloud } from '../combat/hunting.ts'
import { groundY } from './carpati/grade.ts'

/** One instanced draw for vapour, streaks and the halo. Exhaust has
 * premultiplied opacity. The hotter particles add light without covering
 * the scene. The view basis also works in a reflected street camera. */
export function signalEffects(scene: T.Scene, grain: T.Texture) {
  const capacity = 480
  const geo = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  geo.setAttribute('position', quad.getAttribute('position'))
  geo.setIndex(quad.index)
  const field = (name: string) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
    a.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name, a)
    return a
  }
  const dot = field('centre'),
    color = field('lightness'),
    flow = field('motion')
  const mat = new T.ShaderMaterial({
    uniforms: { grain: { value: grain } },
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute vec4 centre,lightness,motion;
      varying vec4 pigment;
      varying vec3 local;
      void main(){
        vec4 eye=viewMatrix*vec4(centre.xyz,1.);
        vec3 tail=mat3(viewMatrix)*motion.xyz;
        vec2 axis=tail.xy-eye.xy*tail.z/min(-.1,eye.z);
        vec2 dir=length(axis)<.00001 ? vec2(1.,0.) : normalize(axis);
        float w=centre.w;
        eye.xy+=w*(position.x*dir+position.y*vec2(-dir.y,dir.x))+.5*axis*position.x;
        gl_Position=projectionMatrix*eye;
        pigment=lightness;
        local=vec3(position.xy,motion.w);
      }`,
    fragmentShader: `
      varying vec4 pigment;
      varying vec3 local;
      uniform sampler2D grain;
      void main(){
        float d=dot(local.xy,local.xy);
        float smoke=step(.01,local.z);
        float strength=max(0.,1.-d);
        if(smoke>.5){
          vec2 uv=local.xy*.013+vec2(local.z,.64*local.z);
          float billow=texture2D(grain,uv).r+texture2D(grain,uv*2.7).g*.43;
          strength*=smoothstep(.15,1.08,billow+.16-.19*d);
        }
        strength*=strength*pigment.a;
        gl_FragColor=vec4(pigment.rgb*strength,smoke*strength);
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Signal / magnesium and smoke'
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 6
  scene.add(mesh)
  const at = new T.Vector3(),
    muzzle = new T.Vector3()
  const starts = new WeakMap<Flare, T.Vector3>()
  let count = 0
  function dab(
    x: number,
    y: number,
    z: number,
    r: number,
    red: number,
    green: number,
    blue: number,
    alpha: number,
    seed = 0,
    dx = 0,
    dy = 0,
    dz = 0
  ) {
    if (alpha <= 0.0004 || count === capacity) return
    dot.setXYZW(count, x, y, z, r)
    color.setXYZW(count, red, green, blue, alpha)
    flow.setXYZW(count, dx, dy, dz, seed)
    count++
  }
  function star(f: Flare, y0: number) {
    if (f.burst === undefined) return
    const age = f.time - f.burst
    const hot = 1 - age / afterglow
    const { x, z } = f.at
    const y = f.at.y + y0
    const scatter = 1 - Math.exp(-7 * age)
    // Slow upward curl of the cloud behind the descending embers.
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        r = scatter * (0.25 + ((i * 29) % 19) / 18)
      dab(
        x + Math.sin(a) * r + age * 0.64,
        y + 0.09 + r * 0.5 + 0.65 * age,
        z + Math.cos(a) * r,
        0.29 + age * 0.69,
        0.51 + 0.61 * hot,
        0.31,
        0.23,
        0.19 * hot,
        1.3 + i * 0.7 + age * 0.001
      )
    }
    const flash = Math.exp(-9 * age)
    const core = Math.max(0, 1 - age * 0.74)
    const pulse = 0.9 + 0.1 * Math.sin(age * 39)
    dab(x, y, z, 1.35 + scatter * 1.6, 4.4, 0.21, 0.03, (flash * 0.8 + 0.15 * core) * pulse)
    dab(x, y, z, 0.27 + flash * 0.56, 13, 4.7, 1.15, core * pulse)
    dab(x, y, z, 0.16 + flash * 0.15, 14, 9, 5, core)
    for (let i = 0; i < 80; i++) {
      // Fixed directions keep a photograph still while the camera orbits.
      const k = ((i * 67) % 79) / 79,
        a = i * 2.39996
      const time = age * (0.9 + 0.3 * (i % 3))
      const power = clamp(1 - time / (0.72 + 1.57 * k), 0, 1)
      if (!power) continue
      const up = ((i * 43) % 77) / 39 - 0.69
      const drag = (1 - Math.exp(-1.88 * time)) / 1.88
      const speed = 3.2 + 5.9 * k,
        vx = Math.sin(a) * speed,
        vz = Math.cos(a) * speed,
        vy = up * speed
      const height = y + vy * drag - 2.37 * time * time
      const gap = height - y0
      if (gap < -0.65) continue
      const length = (0.018 + power * 0.047) * (1 - drag * 1.88)
      const glow = power * (0.86 + 0.14 * Math.sin(i + time * 44))
      dab(
        x + vx * drag,
        Math.max(y0 + 0.05, height),
        z + vz * drag,
        0.032 + 0.038 * power,
        9,
        1.1 + k * 2.8,
        0.26 + 0.5 * k,
        glow,
        0,
        vx * length,
        vy * length - time * 0.13,
        vz * length
      )
    }
  }
  /** Capsaicin mist: a tight jet that rolls outward, thins and drifts off. */
  function mist(c: Cloud) {
    const dir = forward(c.yaw, Math.cos(c.pitch)),
      rise = -Math.sin(c.pitch)
    const base = groundY(c.source)
    for (let i = 0; i < 58; i++) {
      const age = c.time - (i / 58) * 0.46
      if (age <= 0 || age > 1.45) continue
      const k = ((i * 37) % 59) / 59,
        a = i * 2.39996
      const reach = (4.4 + 3.4 * k) * (1 - Math.exp(-3.4 * age))
      const wide = reach * 0.3 * Math.sqrt(((i * 23) % 53) / 53)
      const x = c.source.x + dir.x * reach + Math.cos(c.yaw) * Math.sin(a) * wide + age * 0.3
      const z = c.source.z + dir.z * reach - Math.sin(c.yaw) * Math.sin(a) * wide
      // Follow the slope the jet is fired along, clear of the grass.
      const y = Math.max(
        groundY({ x, z }) + 0.12,
        T.MathUtils.lerp(base, groundY({ x, z }), 0.8) +
          c.source.y +
          rise * reach +
          Math.cos(a) * wide * 0.8 -
          0.16 * age * age
      )
      const fade = (1 - age / 1.45) ** 1.4
      dab(x, y, z, 0.09 + reach * 0.075 + age * 0.3, 0.98, 0.4, 0.1, 0.5 * fade, 2.1 + i * 0.61 + age * 0.002)
    }
  }
  return (g: Simulation, emitter: T.Object3D) => {
    const shots = g.action.launcher.shots,
      { clouds } = g.action.spray
    mesh.visible = shots.length + clouds.length > 0
    if (!mesh.visible) return
    count = 0
    for (const c of clouds) mist(c)
    for (const f of shots) {
      // Heights are kept above the local surface, on the pass as in the street.
      const level = (p: { x: number; z: number }) => (f.floor ? 5.1 : groundY(p))
      const y0 = level(f.at),
        y1 = level(f.source)
      if (!starts.has(f)) {
        emitter.getWorldPosition(muzzle)
        if (
          f.time > 0.2 ||
          Math.hypot(muzzle.x - f.source.x, muzzle.y - y1 - f.source.y, muzzle.z - f.source.z) > 1.65
        )
          muzzle.set(f.source.x, f.source.y + y1, f.source.z)
        starts.set(f, muzzle.clone())
      }
      const start = starts.get(f)!
      const time = f.burst ?? f.time
      const { x, y, z } = f.at
      for (let i = 0; i < 34; i++) {
        const age = f.time - time + i * 0.031
        if (age > 1.3 || time < i * 0.031) break
        const t = time - i * 0.031
        trajectory(f, t, at)
        at.y += level(at)
        at.lerp(start, Math.max(0, 1 - t / 0.11))
        const size = 0.087 + 0.53 * age
        dab(
          at.x + age * (0.21 + Math.sin(i) * 0.08),
          at.y + age * 0.35,
          at.z + age * 0.13,
          size,
          0.69,
          0.43,
          0.33,
          0.31 * (1 - age / 1.3),
          i * 0.33 + 1 + age * 0.001
        )
        if (age < 0.23)
          dab(
            at.x,
            at.y,
            at.z,
            0.071,
            7,
            1.3,
            0.22,
            0.93 * (1 - age / 0.23),
            0,
            f.velocity.x * 0.046,
            (f.velocity.y - 11.2 * t) * 0.046,
            f.velocity.z * 0.046
          )
      }
      if (f.time < 0.14) {
        const scale = 1 - f.time / 0.14
        const radius = g.firstPerson ? 0.16 * scale + 0.071 : 0.21 * scale + 0.085
        dab(start.x, start.y, start.z, radius, 9, 3.8, 0.37, scale)
      }
      if (f.burst !== undefined) star(f, y0)
      else {
        dab(x, y + y0, z, g.firstPerson && f.time < 0.14 ? 0.54 + 1.21 * f.time : 0.71, 2.4, 0.16, 0.03, 0.7)
        dab(x, y + y0, z, 0.15, 9, 6.7, 3.8, 1)
      }
    }
    geo.instanceCount = count
    dot.needsUpdate = color.needsUpdate = flow.needsUpdate = true
  }
}

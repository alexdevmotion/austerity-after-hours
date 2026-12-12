import * as T from 'three'
import { Forms, type P } from './forms.ts'
import type { Simulation } from '../simulation.ts'

const body = 0x46534c,
  frame = 0x1e2524,
  trim = 0x87908a,
  glass = 0x123445,
  red = 0xb73624
function airframe() {
  const f = new Forms()
  f.loft(
    body,
    0,
    [
      [-3.34, 0.32, 0.27, -0.32, 0.56],
      [-3.14, 0.72, 0.48, -0.23, 0.7],
      [-2.8, 0.99, 0.73, -0.13, 0.77],
      [-2.12, 1.14, 1.02, 0],
      [-1.28, 1.18, 1.12, 0.02],
      [1.18, 1.18, 1.12, 0.02],
      [1.91, 0.99, 1, 0.08],
      [2.67, 0.66, 0.72, 0.24],
      [3.3, 0.44, 0.49, 0.42],
      [4.4, 0.336, 0.36, 0.53],
      [7.95, 0.18, 0.21, 1.03],
      [8.46, 0.16, 0.17, 1.09],
    ],
    18,
    0.74,
    0.18,
    true
  )
  f.loft(
    frame,
    0,
    [
      [-1.35, 0.67, 0.085, 1.08],
      [-0.65, 0.85, 0.39, 1.12],
      [1.38, 0.8, 0.44, 1.16],
      [2.65, 0.36, 0.12, 0.89],
    ],
    12,
    0.65,
    0.25,
    true
  )
  for (const s of [-1, 1]) {
    const pane = (points: P[]) => {
      const v = points.map(([x, y, z]): P => [s * x, y, z])
      f.panel(glass, v, 0.88)
      f.path(frame, [...v, v[0]], 0.04, 0.2)
    }
    pane([
      [0.047, -0.043, -3.39],
      [0.83, -0.065, -3.135],
      [0.92, 0.76, -2.16],
      [0.056, 1.07, -2.1],
    ])
    pane([
      [0.84, -0.067, -3.13],
      [1.192, -0.02, -2],
      [1.025, 0.742, -1.61],
      [0.92, 0.76, -2.16],
    ])
    pane([
      [1.182, -0.006, -1.96],
      [1.207, -0.038, -0.88],
      [1.115, 0.79, -0.85],
      [1.026, 0.745, -1.58],
    ])
    for (const z of [-0.68, 0.36]) {
      pane([
        [1.214, -0.075, z],
        [1.215, -0.075, z + 0.91],
        [1.113, 0.724, z + 0.87],
        [1.113, 0.724, z + 0.02],
      ])
    }
    f.path(
      frame,
      [
        [s * 1.164, 0.73, -0.79],
        [s * 1.198, -0.46, -0.79],
        [s * 1.04, -0.85, -0.71],
        [s * 1.07, -0.85, 1.45],
        [s * 1.196, -0.42, 1.43],
        [s * 1.101, 0.74, 1.38],
      ],
      0.021
    )
    f.box(trim, s * 1.215, -0.175, -0.42, 0.045, 0.059, 0.29, 0.64)
    f.box(red, s * 1.197, -0.378, -0.29, 0.032, 0.144, 3.55)
    f.box(0xd0ceac, s * 1.198, -0.48, -0.29, 0.031, 0.044, 3.55)
    f.loft(
      body,
      0.58 * s,
      [
        [-0.3, 0.19, 0.2, 1.35],
        [0.07, 0.35, 0.32, 1.36],
        [1.13, 0.4, 0.36, 1.34],
        [1.81, 0.27, 0.25, 1.21],
      ],
      12,
      0.87,
      0.27,
      true
    )
    f.rod(frame, [s * 0.7, 1.31, 1.17], [s * 1.06, 1.44, 2.1], 0.21, 12, 0.31, 0.25)
    f.rod(0x171414, [s * 1.055, 1.437, 2.1], [s * 1.066, 1.449, 2.125], 0.19, 12)
    for (let i = 0; i < 6; i++) f.box(frame, s * 0.964, 1.28, 0.6 + i * 0.09, 0.046, 0.16, 0.04)
    const skid = s * 1.27
    f.path(
      frame,
      [
        [skid, -1.16, -2.58],
        [skid, -1.48, -2.2],
        [skid, -1.57, -1.78],
        [skid, -1.57, 2.45],
      ],
      0.084,
      0.24
    )
    for (const z of [-1.34, 1.18]) {
      f.rod(frame, [0.81 * s, -0.62, z], [skid, -1.55, z + 0.18], 0.075, 8, 0.35)
      f.rod(trim, [0.81 * s, -0.68, z], [skid * 0.94, -1.38, z + 0.14], 0.09, 8, 0.32)
    }
    f.rod(frame, [1.09 * s, -0.24, -1.88], [1.48 * s, -0.08, -1.57], 0.03)
    f.ball(frame, 1.47 * s, 0.01, -1.56, 0.087, 0.16, 0.068)
    f.ball(s > 0 ? 0x0affb6 : 0xff2518, s * 1.21, -0.19, 1.04, 0.07, 0.07, 0.13, 7, 3)
    f.panel(body, [
      [0.13 * s, 1.06, 6.65],
      [1.72 * s, 1.16, 7.19],
      [1.72 * s, 1.16, 7.63],
      [0.14 * s, 1.06, 7.53],
    ])
    for (let n = 0; n < 3; n++)
      f.rod(n === 1 ? red : 0xf9eee1, [0, 0.9, 6.75 + n * 0.19], [0, 0.93, 6.93 + n * 0.19], 0.244, 12)
  }
  f.rod(frame, [0, 1.27, 0.05], [0, 2.17, 0.05], 0.11, 10, 0.5)
  f.rod(trim, [0, 1.78, 0.05], [0, 1.9, 0.05], 0.24, 10)
  f.rod(frame, [0, 2.01, 0.05], [0, 2.21, 0.05], 0.278, 10)
  for (const s of [-0.092, 0.092]) {
    f.panel(body, [
      [s, 0.16, 8.52],
      [s, 0.26, 7.93],
      [s, 1.1, 7.74],
      [s, 2.84, 8.47],
      [s, 2.84, 9.12],
      [s, 1.08, 8.6],
    ])
    f.panel(red, [
      [s * 1.1, 2.38, 8.31],
      [s * 1.1, 2.38, 8.98],
      [s * 1.1, 2.85, 9.14],
      [s * 1.1, 2.85, 8.46],
    ])
  }
  f.rod(frame, [0, 0.21, 8.5], [0, 2.84, 8.73], 0.115, 8)
  f.ball(0xf13a1d, 0, 2.91, 8.74, 0.085, 0.077, 0.09, 7, 2.7)
  f.rod(frame, [-0.34, 1.58, 8.34], [0.24, 1.58, 8.34], 0.092)
  f.rod(frame, [0, -0.8, -1.85], [0, -1.12, -2.23], 0.13)
  f.ball(frame, 0, -1.07, -2.29, 0.33, 0.32, 0.35, 12, 0.35)
  f.rod(frame, [0, -0.84, 0.64], [0, -1.62, 1.21], 0.029)
  const shell = f.mesh()
  shell.name = 'Inspectoratul de aviație'
  shell.receiveShadow = shell.castShadow = true
  return shell
}
function rotor(radius: number, n: number) {
  const blades = new Forms()
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n,
      c = Math.cos(a),
      s = Math.sin(a)
    const p = (u: number, v: number, h = 0): P => [radius * (u * c - v * s), radius * h, radius * (u * s + v * c)]
    blades.rod(frame, p(0.01, 0), p(0.23, 0), radius * 0.012)
    blades.rod(trim, p(0.03, 0.006, -0.043), p(0.147, 0.019), radius * 0.005)
    blades.panel(0x242526, [
      p(0.16, -0.012),
      p(0.22, -0.021),
      p(0.9, -0.024, 0.016),
      p(1, 0, 0.017),
      p(0.99, 0.026, 0.014),
      p(0.18, 0.015),
    ])
    blades.panel(0xd58b3f, [p(0.937, -0.013, 0.018), p(1, 0, 0.019), p(0.99, 0.026, 0.017), p(0.93, 0.025, 0.017)])
  }
  const rotor = blades.mesh()
  const blur = new T.Mesh(
    new T.RingGeometry(radius * 0.22, radius, 76).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x202326,
      transparent: true,
      opacity: 0.115,
      side: T.DoubleSide,
      depthWrite: false,
    })
  )
  rotor.add(blur)
  return rotor
}

export function helicopter(scene: T.Scene, map: T.Texture) {
  const rig = new T.Group()
  const main = rotor(6.6, 4),
    tail = rotor(1.18, 3)
  main.position.set(0, 2.14, 0.05)
  tail.position.set(-0.34, 1.58, 8.34)
  tail.rotation.order = 'ZXY'
  tail.rotation.z = Math.PI / 2
  rig.add(airframe(), main, tail)
  const beam = new T.Mesh(
    new T.ConeGeometry(1, 1, 32, 1, true).translate(0, -0.5, 0),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 radial,ray;varying float h;
      void main(){
        vec4 at=modelViewMatrix*vec4(position,1.);
        h=uv.y;radial=vec3(modelViewMatrix*vec4(position.x,0.,position.z,0.));ray=at.xyz;
        gl_Position=projectionMatrix*at;
      }`,
      fragmentShader: `varying vec3 radial,ray;varying float h;
      void main(){
        float edge=abs(dot(normalize(ray),normalize(radial)));
        float fade=smoothstep(.04,.75,edge);
        float k=.052+pow(h,5.)*.26;
        gl_FragColor=vec4(.55,.78,.96,k*fade*smoothstep(.0,.11,h));
      }`,
    })
  )
  const pool = new T.Mesh(
    new T.PlaneGeometry(13, 13).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0x91caff,
      opacity: 0.39,
    })
  )
  const flare = (color: number, size: number) => {
    const light = new T.Sprite(
      new T.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
    )
    light.scale.setScalar(size)
    return light
  }
  const nav = flare(0xff240d, 2.6),
    light = flare(0xb9edff, 3.1)
  nav.position.set(0, 2.93, 8.74)
  rig.add(nav)
  scene.add(rig, pool, beam, light)
  const down = new T.Vector3(0, -1, 0),
    dir = new T.Vector3()
  return (g: Simulation) => {
    const a = g.air,
      t = g.time
    rig.visible = beam.visible = light.visible = a.active
    pool.visible = a.active && a.focus.y < 0.2
    if (!a.active) return
    rig.position.set(a.x, a.y, a.z)
    rig.rotation.set(a.tilt, a.yaw, a.bank, 'YXZ')
    main.rotation.y = t * 27.3
    tail.rotation.y = t * 104
    nav.material.opacity = Math.pow(Math.max(0, Math.sin(t * 7.9)), 6)
    pool.position.set(a.focus.x, a.focus.y, a.focus.z)
    rig.localToWorld(beam.position.set(0, -1.31, -2.47))
    light.position.copy(beam.position)
    dir.subVectors(pool.position, beam.position)
    const length = dir.length()
    beam.scale.set(length * 0.106, length, length * 0.106)
    beam.quaternion.setFromUnitVectors(down, dir.normalize())
  }
}

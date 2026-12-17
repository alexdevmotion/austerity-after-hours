import * as T from 'three'
import { Batch, surface, type Vec } from './batch.ts'
import { random, service, workshop } from './atlas.ts'
import { lettering } from './capital/masonry.ts'
import { turned } from './estuary.ts'
import type { District } from './beltway.ts'

const red = 0xb34b36,
  navy = 0x1c3948,
  white = 0xe5daad,
  glass = 0x23505b,
  iron = 0x383335,
  safety = 0xffac34
const cargo = [0x8e4333, 0x546a82, 0xaf6938, 0x899786, 0xac523d, 0x3e766a, 0xe29d3d, 0xb7b8ac]
const tau = Math.PI * 2

function container(g: Batch, x: number, y: number, z: number, shade: number, detail: boolean, stack = false) {
  const high = y + 1.29
  g.surface = surface.canvas
  g.box(x, high, z, 11.93, 2.54, 2.51, shade, true)
  if (detail || stack) {
    for (const s of [-1, 1]) {
      // Pressed corrugations retain a readable profile on upper tiers.
      for (let j = 0; j < 20; j++) {
        const a = x + (j - 9.5) * 0.57,
          b = z + s * 1.255
        for (const f of [-1, 1]) {
          const u = a + f * 0.132,
            v = a + f * 0.069,
            w = b + s * 0.069
          g.quad(
            [u, y + 0.17, b],
            [v, y + 0.17, w],
            [v, y + 2.42, w],
            [u, y + 2.42, b],
            shade,
            undefined,
            f > 0 ? 0.49 : 1.04
          )
        }
      }
      for (const u of [-1, 1]) g.box(x + s * 5.985, high, z + 0.74 * u, 0.092, 2.47, 0.062, 0x997d60)
      g.box(x + s * 6.01, high, z, 0.1, 2.47, 0.092, iron)
      const side = z + s * 1.347
      g.panel(x + 4.7 * s, y + 1.71, side, s * 0.8, 0.55, service(1))
      g.panel(x - 5.3 * s, y + 2.11, side, s * 0.492, 0.229, undefined, white)
      for (let i = 0; i < 4; i++)
        g.panel(x - 5.28 * s, y + 1.8 - i * 0.151, side, s * (i === 0 ? 0.728 : 0.441), 0.058, undefined, white)
      g.quad(
        [x + 3.46 * s, y + 1.61, side],
        [x + 3.66 * s, y + 1.85, side],
        [x + 3.46 * s, y + 2.09, side],
        [x + 3.26 * s, y + 1.85, side],
        safety
      )
      g.box(x + s * 5.79, high, z, 0.19, 2.62, 2.696, 0x656159)
      if (!detail) continue
      for (const wing of [-1, 1])
        for (const h of [0.31, 1.59, 2.32])
          g.box(x + s * 6.047, y + h, z + wing * 0.718, 0.122, 0.093, 0.37, iron, true)
    }
    g.box(x, y + 0.13, z, 12.1, 0.16, 2.67, iron, true)
    g.box(x, y + 2.49, z, 12.1, 0.13, 2.67, shade)
  }
  g.surface = surface.render
}

function gantry(g: Batch, x: number, z: number, h: number, tint: number) {
  g.frame(x, z)
  g.surface = surface.metal
  g.pool(0, 0, 29, 25)
  for (const s of [-1, 1]) {
    g.surface = surface.metal
    const track = s * 7
    g.box(track, 0.73, 0, 1.57, 1.46, 19.58, iron)
    g.solid(track, 0, 1.57, 19.58, 3.54, 'metal')
    for (const d of [-1, 1]) {
      g.box(track, 1.95, d * 7.7, 2.24, 2.45, 3.86, tint)
      g.strut([track, 2, d * 7.7], [s * 3, h, d * 9.7], 0.78, tint)
      g.strut([track, 2, d * 7.7], [s * 3, h, -d * 1.62], 0.43, tint)
      g.strut([track, 2, d * 7.7], [s * 5.9, 8, d * 7.7], 0.19, white)
      if (s > 0) {
        g.box(0, 3.61, d * 7.6, 14.4, 1.81, 1.24, navy)
        g.overhang(0, 3.61, d * 7.6, 14.4, 1.81, 1.24)
        for (let k = 0; k < 8; k++)
          g.strut([k * 1.7 - 7.03, 3.08, d * 8.27], [k * 1.7 - 6.12, 4.14, d * 8.27], 0.23, safety)
        g.box(0, h, d * 8, 6.6, 1.73, 2.15, tint)
      }
      g.surface = surface.light
      g.box(track, 2.41, d * 9.71, 1.68, 0.22, 0.11, 0xffd185)
      g.box(s * 2.67, h - 0.72, d * 8, 1.42, 0.36, 1.32, 0xffe6be, true)
      g.surface = surface.metal
    }
    g.surface = surface.canvas
    const a = 3 * s
    g.strut([a, h, 10], [a, h + 19, 7], 0.43, tint)
    g.strut([a, h + 19, 7], [a, h, -7], 0.38, tint)
    for (const v of [-26, -15, 29, 44, 55]) g.strut([a, h + 19, 7], [a, h + 2.33, v], 0.085, iron)
    for (const y of [h, h + 2.3]) g.box(a, y, 14, 0.62, 0.48, 84, tint, true)
    for (let i = 0; i < 21; i++) {
      const along = -28 + i * 4
      g.strut([a, h, along], [a, h + 2.3, along + 2], 0.176, tint)
      g.strut([a, h + 2.3, along + 2], [a, h, along + 4], 0.176, tint)
      g.strut([-a, h, along], [a, h, along], 0.14, iron)
    }
    g.surface = surface.beacon
    g.box(a, h + 19.2, 7, 0.54, 0.52, 0.57, 0xff4728)
    g.box(a, h + 2.56, 55.8, 0.44, 0.56, 0.52, 0xff5634)
    g.surface = surface.metal
  }
  g.box(0, h + 18.74, 7, 6.46, 0.75, 0.91, red)
  g.box(0, h + 3.46, -18.95, 6.51, 4.41, 12.4, navy, true)
  for (let i = 0; i < 8; i++) g.box(0, h + 3.68, -23.53 + i * 1.28, 6.57, 2.49, 0.78, glass)
  g.box(0, h + 5.73, -19, 7.11, 0.42, 12.91, white, true)
  g.box(0, h + 2.94, 15, 2.62, 3.9, 3.7, safety)
  g.box(0, h + 3.51, 15, 2.7, 1.34, 3.85, glass)
  g.surface = surface.render
}

function freighter({ scene, material, update }: District) {
  const g = new Batch()
  const rng = random(8862)
  const sections = [
    [-52, 5.1, 6],
    [-46, 8.4, 6],
    [-29, 8.9, 6],
    [24, 8.9, 6],
    [35, 7.4, 7],
    [44, 5.1, 8.4],
    [54, 0, 9.3],
  ]
  g.surface = surface.metal
  for (let i = 1; i < sections.length; i++) {
    for (const s of [-1, 1]) {
      const p = (j: number, t: number): Vec => {
        const [u, v, h] = sections[j]
        return [u + (j >= 5 ? (t - 1) * 11 : 0), -1.42 + (h + 1.42) * t, s * v * (0.75 + 0.25 * t)]
      }
      g.quad(p(i - 1, 0), p(i, 0), p(i, 0.46), p(i - 1, 0.46), red)
      g.quad(p(i - 1, 0.46), p(i, 0.46), p(i, 1), p(i - 1, 1), navy)
      g.strut(p(i - 1, 0.94), p(i, 0.94), 0.085, white)
      const a = p(i - 1, 1),
        b = p(i, 1)
      g.quad(a, b, [b[0], b[1], 0], [a[0], a[1], 0], 0x83533d)
      for (const end of [a, b]) g.strut(end, [end[0], end[1] + 1, end[2]], 0.063, white)
      g.strut([a[0], a[1] + 1, a[2]], [b[0], b[1] + 1, b[2]], 0.056, white)
    }
  }
  g.box(-51.5, 2.11, 0, 1.05, 7.6, 10.48, navy)
  for (let i = 0; i < 5; i++) {
    const u = -25.5 + 12.48 * i
    for (let j = 0; j < 5; j++) {
      const h = 1 + Math.floor(rng() * 3)
      for (let k = 0; k < h; k++)
        container(g, u, 6.02 + 2.61 * k, (j - 2) * 2.84, cargo[Math.floor(rng() * cargo.length)], false)
    }
  }
  g.surface = surface.canvas
  for (let i = 0; i < 4; i++) {
    const y = 7.6 + i * 3.1
    g.box(-41, y, 0, 12.6, 3.15, 12.94, white)
    g.box(-41, y + 1.54, 0, 13.21, 0.19, 14.7, navy, true)
    for (let j = 0; j < 8; j++) {
      g.surface = j % 3 === 0 ? surface.light : surface.canvas
      g.box(-46.28 + j * 1.51, y + 0.42, 0, 0.91, 0.92, 13.03, j % 3 === 0 ? 0xffbe5d : glass)
    }
    g.surface = surface.canvas
  }
  g.box(-39, 19.73, 0, 9.67, 3.54, 15.7, white)
  g.box(-39, 20.23, 0, 9.81, 1.69, 15.81, glass)
  g.box(-39, 21.73, 0, 10.77, 0.41, 17.33, navy, true)
  turned(
    g,
    -45.14,
    0,
    [
      [18.62, 2.16],
      [23, 1.94],
      [23.36, 2, white],
      [25, 2.06, navy],
    ],
    red
  )
  g.strut([-37, 21.76, 0], [-37, 29.3, 0], 0.18, cream)
  g.strut([-38, 27, 0], [-36, 27, 0], 0.18, cream)
  g.strut([39, 6, 0], [39, 18.3, 0], 0.149, navy)
  const boat = g.emit(scene, material, 'Portul Liber / cargou')
  update.push((time, camera) => {
    boat.visible = Math.hypot(camera.position.x + 126, camera.position.z - 767) < 297
    boat.position.set(-126, 0.18 * Math.sin(time * 0.66), 767)
    boat.rotation.x = 0.016 * Math.cos(time * 0.79)
  })
}
const cream = 0xcdb996

function beacon({ scene, patch, update }: District) {
  const x = -182,
    z = 724
  patch('Portul Liber / far', (g) => {
    g.frame(x, z)
    g.pool(0, 0, 24, 23)
    g.solid(0, 0, 9.04, 9.04, 38)
    const shape: [number, number, number?][] = [
      [0, 6],
      [2, 6],
      [2.43, 5.1],
    ]
    for (let i = 0; i < 6; i++) shape.push([2.43 + 4.74 * (i + 1), 5.08 - (i + 1) * 0.39, i % 2 ? white : red])
    shape.push(
      [31.1, 3.43],
      [31.71, 3.93],
      [31.9, 3.93, iron],
      [32.01, 2.6],
      [35.87, 2.6, glass],
      [36.04, 3.44, iron],
      [36.56, 3.58],
      [38.66, 0.35, red],
      [40.6, 0.083, iron]
    )
    turned(g, 0, 0, shape, white, 22)
    for (let i = 0; i < 18; i++) {
      const a = (i * tau) / 18
      g.frame(x, z, a)
      g.box(0, 32.48, 3.82, 0.094, 1.27, 0.094, iron)
      g.box(0, 33.05, 3.82, 1.36, 0.1, 0.132, iron)
      g.box(0, 33.79, 2.58, 0.091, 3.84, 0.086, iron)
      g.surface = surface.light
      g.panel(0, 33.95, 2.59, 0.77, 2.91, undefined, 0xffcc79)
      g.surface = surface.render
    }
    g.frame(x, z, Math.PI)
    for (let k = 0; k < 5; k++) g.box(0, 4.5 + 5.3 * k, 5 - 0.435 * k, 0.87, 1.42, 0.14, navy)
    g.box(0, 1.6, 5.83, 1.74, 3.19, 0.43, iron)
  })
  const beam = new T.Mesh(
    new T.CylinderGeometry(11, 0.64, 137, 32, 1, true).translate(0, 68.5, 0).rotateX(Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { power: { value: 0 } },
      vertexShader: `
        varying float strength;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          strength=(1.-smoothstep(20.,204.,-p.z))*pow(1.-uv.y,1.82);
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `
        varying float strength;
        uniform float power;
        void main(){gl_FragColor=vec4(1.,.72,.35,strength*power);}`,
    })
  )
  beam.material.forceSinglePass = true
  beam.name = 'Portul Liber / fascicul'
  beam.position.set(x, 33.94, z)
  scene.add(beam)
  update.push((time, camera, dusk) => {
    beam.visible = Math.hypot(camera.position.x - x, camera.position.z - z) < 269
    beam.rotation.set(0.16, 0.53 * time, 0, 'YXZ')
    beam.material.uniforms.power.value = 0.029 + 0.155 * dusk
  })
}

function workingBay(g: Batch, x: number, bay: number) {
  g.frame(x, 648.84, Math.PI)
  const ochre = 0xc39c56
  g.beginProp('pole')
  g.solid(0, 0, 0.64, 0.65, 12.88, 'metal')
  g.pool(0.12, 0.03, 3.54, 3.34)
  g.surface = surface.render
  g.box(0, 0.35, 0, 0.681, 0.7, 0.71, 0x9b927e)
  g.surface = surface.metal
  g.box(0, 6.53, 0, 0.231, 11.67, 0.27, iron)
  g.box(0, 12.1, 0, 3.21, 0.19, 0.39, iron, true)
  for (const s of [-1, 1]) g.strut([0, 10.36, 0], [1.37 * s, 12.03, 0], 0.064, iron)
  for (let i = -1; i <= 1; i++) {
    g.surface = surface.canvas
    g.box(i * 1.161, 12.58, 0, 0.891, 0.827, 0.59, 0x5d5e59, true)
    g.surface = surface.light
    g.box(i * 1.161, 12.58, 0.301, 0.795, 0.706, 0.09, 0xffe6ac, true)
  }
  g.surface = surface.canvas
  for (let i = 0; i < 6; i++) g.box(0, 0.837 + i * 0.34, 0, 0.328, 0.336, 0.334, i % 2 ? ochre : iron)
  g.box(0, 4.14, 0.185, 2.12, 2.21, 0.17, navy, true)
  g.box(0, 4.14, 0.277, 2.021, 2.11, 0.041, white)
  g.panel(0, 4.14, 0.306, 1.91, 2.01, undefined, navy)
  lettering(g, 'DANA', 0, 4.686, 0.332, 0.334, white)
  lettering(g, String(bay).padStart(2, '0'), 0, 3.879, 0.342, 0.913, safety)
  g.pool(0, -4.58, 16.84, 16.81, 0xa47247)
  g.endProp()
  for (const s of [-1, 1]) {
    g.beginProp('barrier')
    const y = s * 3
    g.solid(y, 0, 3.04, 0.544, 0.81, 'concrete')
    g.surface = surface.render
    g.box(y, 0.138, 0, 3.14, 0.276, 0.562, 0x998e77)
    g.box(y, 0.49, 0, 3.09, 0.612, 0.383, iron)
    for (let i = 0; i < 5; i++) {
      const u = y - 1.446 + i * 0.564
      g.quad(
        [u, 0.277, 0.202],
        [u + 0.255, 0.277, 0.202],
        [u + 0.502, 0.792, 0.202],
        [u + 0.251, 0.792, 0.202],
        safety
      )
    }
    g.pool(y, 0.09, 4.7, 1.35)
    g.endProp()
  }
}

function dockside({ patch, label }: District) {
  const rng = random(3129)
  patch('Portul Liber / marcaje', (g) => {
    for (const [bay, x] of [-343, -289, -235, -59, 31.5, 85.5, 139.5, 231.5, 285.5, 339.5].entries())
      workingBay(g, x, bay + 1)
    g.frame()
    g.surface = surface.canvas
    for (let j = -38; j <= 38; j++) {
      const x = j * 10
      if (Math.abs(x) < 12 || Math.abs(Math.abs(x) - 200) < 13 || (x > -160 && x < -91)) continue
      g.quad(
        [x, 0.011, 646.01],
        [x + 5.73, 0.011, 646.01],
        [x + 5.73, 0.011, 646.15],
        [x, 0.011, 646.15],
        0xc59d5a
      )
    }
  })
  for (const start of [-388, -182, 18, 218])
    patch('Portul Liber / depozite ' + start, (g) => {
      for (let i = 0; i < 6; i++) {
        const x = start + i * 27
        if (x < -154 || x > -98) {
          const angle = i % 3 === 1 ? 0.032 : 0
          g.frame(x, 664, angle)
          for (let j = 0; j < 3; j++) {
            const root = -8 + j * 9.42
            const n = 1 + Math.floor(rng() * 3)
            g.solid(0, root, 12.1, 2.67, 2.61 * n, 'metal')
            g.pool(0, root, 18, 6)
            for (let k = 0; k < n; k++)
              container(g, 0, 2.61 * k, root, cargo[Math.floor(rng() * 7.99)], k === 0, j !== 1)
          }
        }
      }
      const x = start + 60
      g.frame(x, 736, Math.PI)
      g.box(0, 0.15, 0, 128, 0.31, 2.6, 0x665d54)
      g.solid(0, 0, 128, 2.6, 0.31, 'concrete')
      for (let i = -6; i <= 6; i++) {
        g.beginProp('bollard')
        g.solid(i * 10.6, 2.8, 0.49, 0.59, 0.79, 'metal')
        turned(
          g,
          10.6 * i,
          2.8,
          [
            [0, 0.38],
            [0.13, 0.37],
            [0.19, 0.27],
            [0.73, 0.27],
            [0.76, 0.39],
            [0.84, 0.39],
            [0.84, 0],
          ],
          safety
        )
        g.endProp()
      }
      for (let i = 0; i < 26; i++) g.box(i * 4.8 - 60, 0.329, 0.28, 2.29, 0.033, 1.2, i % 2 ? 0xa6692a : iron)
    })
  patch('Portul Liber / vama', (g) => {
    for (const x of [-111, 87]) {
      g.frame(x, 594)
      g.solid(0, 0, 82, 28, 12.1)
      g.pool(0, 0, 101, 39)
      g.surface = surface.brick
      g.box(0, 5.97, 0, 82, 11.94, 28, 0xca8660)
      g.surface = surface.metal
      g.box(0, 12.04, 0, 83, 0.25, 28.8, iron, true)
      for (let i = -3; i <= 3; i++) {
        const u = i * 11.6
        g.box(u, 3.69, 14.13, 8.25, 7.38, 0.22, iron)
        g.panel(u, 3.54, 14.27, 7.74, 6.86, workshop)
        g.box(u, 7.78, 15.49, 10.87, 0.33, 3.18, 0x4c6060, true)
        g.box(u, 9.7, 14.02, 9.52, 2.45, 0.19, glass)
        g.surface = surface.light
        g.box(u, 7.52, 16.24, 6.67, 0.11, 0.21, 0xffc672, true)
        g.surface = surface.metal
      }
      g.box(0, 13.91, 13.81, 21, 3.9, 0.45, navy, true)
      label(g, x < 0 ? 2 : 10, 0, 13.91, 14.09, 20.65, 3.56)
      g.surface = surface.render
    }
  })
}

export function harbour(d: District) {
  dockside(d)
  beacon(d)
  freighter(d)
  d.patch('Portul Liber / macara 01', (g) => {
    gantry(g, -151, 723, 24, 0xc16434)
    gantry(g, -100, 723, 30, 0xf49c46)
  })
  d.patch('Portul Liber / macara 02', (g) => {
    gantry(g, 125, 724, 33, 0x3c8895)
    gantry(g, 179, 724, 27, 0xc65d38)
  })
  // The travelling hoist lifts one sealed container from the vessel.
  const g = new Batch()
  container(g, 0, 0, 0, 0x379b90, true)
  g.box(0, 2.88, 0, 11.63, 0.43, 2.36, safety, true)
  g.strut([-4.72, 2.99, 0], [0, 5.38, 0], 0.084, iron)
  g.strut([4.72, 2.99, 0], [0, 5.38, 0], 0.084, iron)
  const load = g.emit(d.scene, d.material, 'Portul Liber / sarcină')
  const hoist = new T.Mesh(new T.CylinderGeometry(0.098, 0.098, 1, 7), new T.MeshBasicMaterial({ color: iron }))
  hoist.name = 'Portul Liber / cablu'
  d.scene.add(hoist)
  d.update.push((time, camera) => {
    load.visible = hoist.visible = Math.hypot(camera.position.x + 100, camera.position.z - 744) < 257
    const y = 15.6 + 5.65 * Math.sin(time * 0.44)
    const z = 739 + 18 * Math.cos(time * 0.22)
    load.position.set(-100, y, z)
    const span = 30 - y - 5.38
    hoist.position.set(-100, 30 - span * 0.5, z)
    hoist.scale.y = span
  })
}

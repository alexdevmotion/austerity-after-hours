import * as T from 'three'
import { Batch, surface, type Vec } from './batch.ts'
import { lettering } from './capital/masonry.ts'
import { rider } from './transit-riders.ts'
import type { TransitStop } from '../transit-stops.ts'

const bodyCream = 0xffefca,
  rubber = 0x201e1c,
  black = 0x272325,
  alloy = 0xbcb9a8,
  grey = 0x726958,
  amber = 0xe98029
const lamp = 0xffd891,
  handles = 0xcea166
const axle = 3.12,
  tyre = 0.521,
  posts = [-4.58, 0, 4.58]

export function fleetMaterials() {
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  paint.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float finish; varying float luminanceITB;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n luminanceITB = 1.-step(.25,abs(finish-3.));'
      )
    shader.fragmentShader =
      'varying float luminanceITB;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*1.68*luminanceITB;'
      )
  }
  const pane = new T.MeshPhongMaterial({
    transparent: true,
    opacity: 0.31,
    specular: 0x9dadae,
    shininess: 47,
    depthWrite: false,
    color: 0x7d9698,
    side: T.DoubleSide,
  })
  pane.forceSinglePass = true
  return { paint, pane }
}
type Fleet = ReturnType<typeof fleetMaterials>

// Local -z is forward. Each section of the split windscreen follows
// the same profile as the rubber gaskets, pillars and wiper arms.
function front(g: Batch, windows: Batch, paint: number) {
  g.frame(0, 0, Math.PI)
  windows.frame(0, 0, Math.PI)
  g.surface = surface.canvas
  const bottom = 1.28,
    top = 2.69,
    a = 5.94,
    b = 5.674,
    r = 1.101
  const shield = (x: number, t: number, offset = 0): Vec => [
    x,
    bottom + t * (top - bottom),
    a + (b - a) * t + offset,
  ]
  g.box(0, 0.866, 5.696, 2.25, 0.84, 0.442, paint)
  g.box(0, 0.517, 5.952, 2.39, 0.218, 0.14, black, true)
  g.box(0, 0.366, 5.86, 2.27, 0.138, 0.17, paint, true)
  g.box(0, 0.893, 5.927, 2.1, 0.361, 0.072, rubber)
  for (let k = 0; k < 6; k++) g.box(0, 0.751 + 0.057 * k, 5.974, 1.31, 0.019, 0.027, grey)
  for (const s of [-1, 1]) {
    const x = s * r
    windows.quad(shield(s * 0.023, 0), shield(x, 0), shield(x, 1), shield(s * 0.023, 1), 0xffffff)
    g.quad(shield(x, 0), [s * 1.24, bottom, 5.61], [s * 1.24, top, 5.49], shield(x, 1), bodyCream)
    g.quad(shield(x, 0), [s * 1.24, bottom, 5.61], [s * 1.24, 0.47, 5.61], [x, 0.47, 5.908], paint)
    g.strut(shield(x, 0), shield(x, 1), 0.049, black)
    for (const t of [0, 1]) g.strut(shield(0, t), shield(x, t), 0.048, black)
    g.strut(shield(0.104 * s, 0.02, 0.068), shield(0.702 * s, 0.21, 0.067), 0.019, black)
    g.strut(shield(0.412 * s, 0.151, 0.078), shield(1.056 * s, 0.291, 0.074), 0.027, black)
    g.strut([s * 1.181, 2.54, 5.47], [s * 1.562, 2.45, 5.72], 0.031, black)
    g.strut([s * 1.562, 2.45, 5.72], [s * 1.562, 2.26, 5.72], 0.019, black)
    g.box(s * 1.556, 2.09, 5.71, 0.19, 0.365, 0.122, black, true)
    g.box(s * 1.556, 2.1, 5.636, 0.161, 0.319, 0.035, alloy)
    g.box(s * 0.903, 0.888, 5.968, 0.374, 0.221, 0.042, alloy)
    g.surface = surface.light
    g.box(s * 0.884, 0.888, 6.001, 0.267, 0.153, 0.046, lamp)
    g.box(s * 1.122, 0.912, 5.941, 0.091, 0.143, 0.044, amber)
    g.surface = surface.canvas
    g.box(s * 0.994, 0.541, 6.041, 0.19, 0.065, 0.037, grey)
  }
  g.strut(shield(0, 0), shield(0, 1), 0.037, black)
  g.box(0, 1.177, 5.919, 0.31, 0.138, 0.051, black)
  lettering(g, 'ITB', 0, 1.179, 5.957, 0.079, bodyCream)
  g.box(0, 0.517, 6.031, 0.666, 0.161, 0.046, 0xdfd5b9)
  lettering(g, '31 B 245', 0, 0.517, 6.066, 0.084, 0x27291e)
  g.surface = surface.canvas
  g.box(0, 2.938, 5.512, 2.41, 0.481, 0.351, bodyCream, true)
  g.box(0, 2.927, 5.708, 2.26, 0.416, 0.073, black, true)
  g.box(0, 3.126, 5.591, 2.44, 0.084, 0.413, bodyCream, true)
  g.frame()
  windows.frame()
}

function rear(g: Batch, w: Batch, paint: number) {
  g.box(0, 0.857, 5.856, 2.43, 0.938, 0.168, paint)
  g.box(0, 1.382, 5.856, 2.43, 0.107, 0.166, bodyCream)
  g.box(0, 0.444, 5.964, 2.42, 0.19, 0.136, rubber)
  g.box(0, 2.941, 5.826, 2.42, 0.441, 0.197, bodyCream)
  g.box(0, 1.515, 5.872, 2.47, 0.177, 0.183, paint)
  w.panel(0, 2.19, 5.91, 2.31, 1.19)
  for (const x of [-1.17, 0, 1.17]) g.box(x, 2.171, 5.878, 0.089, 1.2, 0.138, rubber)
  for (let i = 0; i < 7; i++) g.box(0, 0.71 + i * 0.085, 5.951, 1.09, 0.043, 0.039, rubber)
  for (const s of [-1, 1]) {
    const x = s * 1.047
    g.box(x, 0.95, 5.937, 0.228, 0.592, 0.097, rubber)
    g.surface = surface.light
    for (let i = 0; i < 3; i++)
      g.box(x, 0.786 + i * 0.16, 6.003, 0.172, 0.143, 0.042, [0xcf3328, 0xe04428, amber][i])
    g.surface = surface.canvas
  }
  g.box(-0.41, 0.306, 5.801, 0.123, 0.122, 0.443, grey)
  lettering(g, 'ITB', 0, 1.538, 5.981, 0.136, bodyCream)
}

function shoulder(g: Batch, pane: Batch, s: number, paint: number) {
  const x = s * 1.209,
    far = s * 1.249
  g.surface = surface.canvas
  g.box(x, 2.952, 0, 0.087, 0.367, 11.861, bodyCream)
  g.box(far, 2.773, 0.081, 0.039, 0.065, 11.586, rubber)
  g.box(x, 2.128, 5.69, 0.097, 1.75, 0.41, bodyCream)
  g.box(x, 2.086, -5.546, 0.089, 1.66, 0.214, bodyCream)
  const panel = (a: number, b: number) => {
    const z = (a + b) / 2,
      l = b - a
    g.box(x, 1.41, z, 0.103, 0.31, l, paint)
    g.box(far, 1.279, z, 0.04, 0.109, l, bodyCream)
    g.box(x, 1.61, z, 0.113, 0.124, l, rubber)
    pane.quad([far, 1.656, a], [far, 1.656, b], [far, 2.78, b], [far, 2.78, a], 0xffffff)
    g.box(far, 2.449, z, 0.037, 0.044, l, rubber)
    const n = Math.ceil(l / 1.53)
    for (let i = 0; i <= n; i++) g.box(far, 2.21, a + (l * i) / n, 0.066, 1.17, 0.071, rubber)
  }
  function skirt(a: number, b: number) {
    g.box(x, 0.823, (a + b) * 0.5, 0.113, 0.851, b - a, paint)
    g.box(far, 0.433, (a + b) * 0.5, 0.064, 0.108, b - a, black)
    for (const z of [a + 0.083, b - 0.083]) g.box(far, 0.853, z, 0.055, 0.697, 0.023, grey)
  }
  for (const d of [-1, 1]) {
    const z = d * axle
    const hub = (t: number, r: number): Vec => [far, 0.55 + Math.sin(t) * r, z + Math.cos(t) * r]
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 12,
        b = a + Math.PI / 12
      const u = hub(a, 0.639),
        v = hub(b, 0.639)
      g.quad(u, v, [far, 1.239, v[2]], [far, 1.239, u[2]], paint)
      g.quad(u, v, hub(b, 0.58), hub(a, 0.58), rubber)
    }
    const a = 3.88,
      b = 0.704
    panel(d < 0 ? -a : b, d < 0 ? -b : a)
    skirt(d < 0 ? -2.49 : b, d < 0 ? -b : 2.49)
    skirt(d < 0 ? -a : 3.75, d < 0 ? -3.75 : a)
    for (const t of [-1, 1]) {
      const o = z + 0.622 * t
      g.box(far, 0.446, o, 0.058, 0.222, 0.07, rubber)
    }
    skirt(d < 0 ? -5.66 : 5.27, d < 0 ? -5.27 : 5.84)
    g.surface = surface.light
    g.box(s * 1.282, 0.785, d * 5.426, 0.037, 0.089, 0.147, d < 0 ? amber : 0xdb3428)
    g.surface = surface.canvas
    g.box(x, 1.385, d * 5.476, 0.112, 0.351, 0.405, paint)
  }
  if (s < 0) {
    for (const z of posts) {
      const a = z - 0.71,
        b = z + 0.71
      panel(a, b)
      skirt(a, b)
    }
    g.box(x, 1.926, -5.39, 0.121, 1.54, 0.21, bodyCream)
    for (let i = 0; i < 6; i++) g.box(far, 0.648 + i * 0.08, 4.62, 0.092, 0.032, 1.07, rubber)
    g.frame(0, 0, -Math.PI / 2)
    lettering(g, 'I T B', 0.14, 1.429, 1.281, 0.161, bodyCream)
    g.frame()
  } else {
    for (const z of posts) {
      for (const d of [-1, 1]) g.box(1.215, 1.571, z + d * 0.687, 0.084, 2.33, 0.056, black)
      for (let j = 0; j < 3; j++) {
        g.box(1.11 - j * 0.148, 0.324 + 0.213 * j, z, 0.284, 0.121, 1.34, grey)
        g.box(1.259 - j * 0.148, 0.362 + 0.213 * j, z, 0.038, 0.06, 1.34, handles)
      }
    }
    g.frame(0, 0, Math.PI / 2)
    for (const z of posts) lettering(g, 'URCARE', -z, 2.978, 1.268, 0.14, black)
    g.frame()
  }
}

function inside(g: Batch) {
  g.surface = surface.canvas
  g.box(-0.295, 0.751, 0, 1.764, 0.251, 11.68, 0x584b3d, true)
  g.box(0.08, 0.676, 5.148, 1.56, 0.81, 1.49, 0x4c423c)
  g.box(0, 2.859, 0, 2.37, 0.147, 11.24, 0xebd2a9, true)
  for (const s of [-1, 1]) {
    const x = s * 0.743
    g.box(x, 2.542, 0, 0.044, 0.044, 10.45, handles, true)
    for (let i = 0; i < 7; i++) {
      const z = 4.61 - i * 1.47
      g.box(x, 2.663, z, 0.041, 0.271, 0.041, handles)
      g.strut([x, 2.54, z], [x + 0.077, 2.36, z], 0.015, grey)
      g.strut([x, 2.54, z], [x - 0.077, 2.36, z], 0.015, grey)
      g.box(x, 2.35, z, 0.166, 0.035, 0.034, grey)
    }
  }
  for (const z of [-3.88, -0.73, 0.73, 3.88]) {
    g.box(0.603, 1.708, z, 0.051, 1.924, 0.06, handles)
    g.box(0.923, 1.5, z, 0.63, 0.055, 0.063, handles)
  }
  for (let j = 0; j < 9; j++) {
    const z = -3.456 + 0.91 * j
    for (const s of [-1, 1]) {
      if (s > 0 && Math.abs(z) < 0.91) continue
      const x = 0.793 * s
      g.box(x, 1.327, z, 0.62, 0.158, 0.573, 0x704234, true)
      g.box(x, 1.519, z + 0.247, 0.568, 0.569, 0.114, 0x804632)
      g.box(x, 1.07, z, 0.087, 0.476, 0.16, black)
      if (s === 1 ? j % 3 === 0 : j % 5 === 1) continue
      rider(g, x, 1.388, z, (j + 2) * 3 + s * 2, j === 3)
    }
  }
  rider(g, -0.62, 1.408, -4.58, 2)
  g.box(-0.482, 1.407, -5.46, 1.417, 0.29, 0.62, 0x383531)
  g.box(-0.62, 1.661, -5.136, 0.473, 0.053, 0.29, black)
  g.surface = surface.light
  for (const z of [-3.49, 0, 3.49]) g.box(0, 2.751, z, 0.231, 0.1, 1.37, 0xffcf82, true)
  g.surface = surface.canvas
}

function wheels(g: Batch) {
  g.surface = surface.canvas
  const profile = [
    [0.857, 0.424],
    [0.933, tyre],
    [1.157, tyre],
    [1.202, 0.464],
    [1.228, 0.339],
    [1.228, 0.29],
    [1.152, 0.254],
    [1.194, 0.153],
    [1.244, 0.101],
    [1.244, 0.001],
  ]
  for (const s of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      const pos = (j: number, t: number): Vec => [
        s * profile[j][0],
        Math.sin((t * Math.PI) / 12) * profile[j][1],
        Math.cos((t * Math.PI) / 12) * profile[j][1],
      ]
      for (let j = 1; j < profile.length; j++) {
        const color = j < 5 ? rubber : [alloy, grey, alloy, grey, alloy][j - 5]
        g.quad(pos(j - 1, i), pos(j, i), pos(j, i + 1), pos(j - 1, i + 1), color)
      }
      if (i % 3 === 0) {
        const y = 0.193 * Math.sin((i * Math.PI) / 12),
          z = 0.193 * Math.cos((i * Math.PI) / 12)
        g.box(s * 1.204, y, z, 0.082, 0.062, 0.054, black, true)
      }
    }
  }
  g.box(0, 0, 0, 1.89, 0.183, 0.178, black, true)
}

function leaf(g: Batch) {
  g.surface = surface.canvas
  g.box(0, 1.586, 0, 0.063, 2.313, 0.34, rubber, true)
  for (const s of [-1, 1]) {
    g.box(s * 0.04, 0.68, 0, 0.027, 0.41, 0.275, bodyCream)
    g.box(s * 0.04, 1.784, 0, 0.027, 1.728, 0.271, 0x415259)
    g.box(s * 0.042, 2.664, 0, 0.036, 0.057, 0.304, bodyCream)
  }
}

function repeated(g: Batch, group: T.Group, mat: T.Material, count: number, name: string) {
  const mesh = g.emit(new T.Group(), mat, name)
  const instances = new T.InstancedMesh(mesh.geometry, mat, count)
  instances.name = name
  instances.castShadow = instances.receiveShadow = true
  group.add(instances)
  return instances
}

/** Rigid high-floor coach. One indexed draw for the shell and occupants,
 * one for glass, and two instanced draws for all wheels and folding leaves. */
export function coach(scene: T.Scene, materials: Fleet, paint: number) {
  const root = new T.Group(),
    coachwork = new T.Group()
  root.name = 'I.T.B. / autobuz'
  root.add(coachwork)
  const body = new Batch(),
    glass = new Batch()
  front(body, glass, paint)
  shoulder(body, glass, 1, paint)
  shoulder(body, glass, -1, paint)
  rear(body, glass, paint)
  inside(body)
  body.box(0, 3.134, 0, 2.41, 0.118, 11.64, bodyCream)
  for (const z of [-3.41, 2.44]) {
    body.box(0, 3.21, z, 1.117, 0.153, 1.327, grey, true)
    body.box(0, 3.29, z, 1.215, 0.107, 1.447, bodyCream, true)
  }
  body.emit(coachwork, materials.paint, 'I.T.B. / salon')
  glass.emit(coachwork, materials.pane, 'I.T.B. / geamuri')
  const tire = new Batch(),
    door = new Batch()
  wheels(tire)
  leaf(door)
  const axles = repeated(tire, root, materials.paint, 2, 'I.T.B. / osii')
  const leaves = repeated(door, coachwork, materials.paint, 12, 'I.T.B. / uși')
  scene.add(root)
  const m = new T.Matrix4()
  let previous = -1,
    phase = -1
  function move(open: number, trip: number) {
    if (phase !== trip) {
      phase = trip
      for (let i = 0; i < 2; i++) {
        m.makeRotationX(-trip / tyre)
        m.setPosition(0, tyre, (i * 2 - 1) * axle)
        axles.setMatrixAt(i, m)
      }
      axles.instanceMatrix.needsUpdate = true
    }
    if (previous === open) return
    previous = open
    const a = open * 1.46,
      span = 0.342
    let i = 0
    for (const z of posts)
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          m.makeRotationY(s * t * a)
          m.setPosition(1.213 - 0.5 * span * Math.sin(a), 0, z + s * span * ((1 + 0.5 * t) * Math.cos(a) - 2))
          leaves.setMatrixAt(i++, m)
        }
    leaves.instanceMatrix.needsUpdate = true
  }
  move(0, 0)
  return { root, coachwork, move }
}

export function routePlate(host: T.Group, paint: T.Material, stop: TransitStop) {
  const g = new Batch()
  g.frame(0, 0, Math.PI)
  lettering(g, String(stop.line), -0.789, 2.933, 5.76, 0.233, 0xffda79, true)
  const h = Math.min(0.155, 1.407 / (stop.board.length * 0.92))
  lettering(g, stop.board, 0.332, 2.936, 5.761, h, bodyCream, true)
  g.frame(0, 0, -Math.PI / 2)
  g.surface = surface.canvas
  g.box(-4.517, 2.202, 1.18, 1.12, 0.49, 0.038, bodyCream, true)
  lettering(g, String(stop.line), -4.517, 2.204, 1.211, 0.274, black)
  g.frame()
  lettering(g, String(stop.line), 0, 2.94, 5.946, 0.223, black)
  return g.emit(host, paint, 'I.T.B. / ' + stop.name)
}

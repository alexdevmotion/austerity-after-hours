import * as T from 'three'
import { Batch } from '../../city/batch.ts'
import { atlasInk } from '../ink.ts'
import { passAt } from '../../carpati/terrain.ts'
import type { Rally } from '../../carpati/rally.ts'
import type { Simulation } from '../../simulation.ts'
import { sitOnRoad } from './grade.ts'

const red = 0xb6372e,
  ivory = 0xfff0cc,
  chrome = 0x9b9b8e,
  iron = 0x293637,
  marigold = 0xf5ab2e
function silk(atStart: boolean) {
  const sheet = document.createElement('canvas')
  sheet.width = 2048
  sheet.height = 202
  const c = atlasInk(sheet)
  c.fillStyle = '#efe5c3'
  c.fillRect(0, 0, sheet.width, sheet.height)
  c.fillStyle = atStart ? '#b62a26' : '#174875'
  c.fillRect(0, 10, 2048, 182)
  c.fillStyle = '#fff5d8'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '900 169px "Barlow Condensed",sans-serif'
  c.fillText(atStart ? 'S T A R T' : 'S O S I R E', 1024, 106, 800)
  c.font = '900 65px "Barlow Condensed",sans-serif'
  for (const x of [430, 1618]) {
    c.fillText('R A L I U L', x, 74)
    c.fillText('FĂGĂRAȘULUI', x, 134)
  }
  for (const x of [0, 1846])
    for (let a = 0; a < 5; a++)
      for (let b = 0; b < 5; b++) {
        c.fillStyle = (a + b) % 2 ? '#111e27' : '#efe6cb'
        c.fillRect(x + 40.4 * a, 40.4 * b, 41, 41)
      }
  for (let i = 0; i < 32; i++) {
    c.fillStyle = 'rgba(53,29,21,' + (0.03 + 0.04 * (1 + Math.sin(i * 4.73))) + ')'
    c.fillRect(i * 64, 0, 1.8, 202)
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const fabric = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.23,
  })
  const clock = { value: 0 }
  fabric.onBeforeCompile = (program) => {
    program.uniforms.wave = clock
    program.vertexShader =
      'uniform float wave;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      float hang=1.-pow(abs(uv.x*2.-1.),2.);
      float fold=sin(uv.x*35.+wave*3.1+uv.y*1.35);
      transformed.y+=hang*(-.34+.055*fold);
      transformed.z+=hang*(.28+fold*.085+.044*sin(uv.x*80.+wave*4.9))*(1.-uv.y*.76);`
      )
  }
  const flag = new T.Mesh(new T.PlaneGeometry(15.32, 1.46, 136, 9), fabric)
  flag.position.set(0, 5.45, 0)
  flag.castShadow = true
  return { flag, clock }
}

/** Four re-used marshal posts, two full start/finish frames. The rope
 * is slack between the uprights, and never crosses the windscreen. */
function frame(root: T.Group, metal: T.Material, start: boolean) {
  const group = new T.Group()
  group.name = start ? 'A.C.R. / Start' : 'A.C.R. / Sosire'
  root.add(group)
  const { flag, clock } = silk(start)
  group.add(flag)
  const batch = new Batch()
  const tape = new Batch()
  for (const s of [-1, 1]) {
    const x = s * 7.82
    for (const z of [-0.21, 0.21]) {
      batch.box(x, 3.06, z, 0.087, 6.52, 0.087, chrome, true)
      batch.box(x + 0.29 * s, 3.06, z, 0.075, 6.52, 0.075, chrome, true)
    }
    for (let i = 0; i < 12; i++) {
      const y = 0.53 * i
      batch.strut([x, y, 0.21], [x + 0.29 * s, y + 0.53, 0.21], 0.036, ivory)
      batch.strut([x, y, -0.21], [x + 0.29 * s, y + 0.53, -0.21], 0.036, ivory)
      batch.box(x + s * 0.146, y, 0.21, 0.33, 0.038, 0.045, chrome)
      batch.box(x, y, 0, 0.043, 0.05, 0.49, iron)
    }
    batch.box(x + s * 0.16, 3.19, 0.26, 0.56, 6.31, 0.064, red)
    for (let i = 0; i < 7; i++) batch.box(x + s * 0.16, 0.3 + 0.81 * i, 0.3, 0.56, 0.295, 0.042, ivory)
    batch.box(x + s * 0.16, 0.16, 0, 0.9, 0.51, 1.41, iron)
    batch.box(x + s * 0.16, 0.5, 0, 0.72, 0.24, 1.04, iron)
    batch.box(x + s * 0.1, 6.4, 0, 0.87, 0.24, 0.31, iron)
    tape.box(x + s * 0.1, 6.42, 0.155, 0.75, 0.153, 0.042, start ? 0xff653b : 0x9fffe6)
    batch.strut([x, 6.24, 0], [x - 0.3 * s, 6.13, 0], 0.033, chrome)
    batch.strut([x, 4.84, 0], [x - 0.3 * s, 4.69, 0], 0.034, chrome)
    for (let i = 0; i < 3; i++) {
      const pole = (7.11 + i * 0.32) * s,
        z = 5 + i * 4
      batch.box(pole, 0.039, z, 0.354, 0.085, 0.36, iron)
      for (let j = 0; j < 4; j++)
        batch.box(
          pole,
          0.125 + 0.146 * j,
          z,
          0.248 - 0.05 * j,
          0.154,
          0.248 - 0.05 * j,
          j === 1 || j === 3 ? ivory : red
        )
    }
  }
  for (let i = 0; i < 44; i++)
    for (let j = 0; j < 2; j++)
      tape.box((i - 21.5) * 0.311, 0.038, j * 0.294, 0.313, 0.01, 0.295, (i + j) % 2 ? 0x323535 : ivory)
  batch.emit(group, metal, 'A.C.R. / schelă')
  tape.emit(group, new T.MeshBasicMaterial({ vertexColors: true }), 'A.C.R. / linie')
  return { group, clock }
}
function checkPoint(root: T.Group, metal: T.Material) {
  const group = new T.Group()
  root.add(group)
  const batch = new Batch()
  const stripe = new Batch()
  for (const s of [-1, 1]) {
    const x = s * 7.3
    batch.box(x, 0.06, 0, 0.82, 0.22, 0.85, iron)
    batch.box(x, 1.27, 0, 0.075, 2.7, 0.075, chrome)
    batch.box(x, 1.77, 0, 0.99, 1.47, 0.112, iron)
    stripe.box(x, 1.77, 0.061, 0.9, 1.36, 0.031, marigold)
    for (let j = 0; j < 2; j++) {
      const y = 1.48 + j * 0.57
      stripe.strut([x + 0.205 * s, y - 0.25, 0.099], [x - 0.23 * s, y, 0.099], 0.136, iron)
      stripe.strut([x + 0.205 * s, y + 0.25, 0.099], [x - 0.23 * s, y, 0.099], 0.136, iron)
    }
    batch.box(x, 2.61, 0, 0.33, 0.27, 0.25, iron)
    stripe.box(x, 2.61, 0.14, 0.26, 0.18, 0.062, ivory)
    for (let i = 0; i < 8; i++) stripe.box(x - s * 0.514 * i, 0.041, 0, 0.51, 0.008, 0.18, i % 2 ? red : ivory)
  }
  batch.emit(group, metal, 'C.T. / suport')
  stripe.emit(group, new T.MeshBasicMaterial({ vertexColors: true }), 'C.T. / temporizare')
  return group
}

function controls(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'Raliul Făgărașului'
  scene.add(root)
  const finish = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.18, roughness: 0.65 })
  const arch = [frame(root, finish, true), frame(root, finish, false)]
  const stations = [checkPoint(root, finish), checkPoint(root, finish)]
  let race: Rally | undefined
  function put(mesh: T.Group, s: number) {
    const p = passAt(s)
    sitOnRoad(mesh, { ...p, d: 4.7, w: 2.2 }, 0)
  }
  return (g: Simulation, r?: Rally) => {
    root.visible = !!r
    if (!r) return
    if (r !== race) {
      race = r
      put(arch[0].group, r.start + 17.6)
      put(arch[1].group, r.end)
    }
    for (const a of arch) {
      const ds = a === arch[0] ? Math.abs(r.s - r.start) : Math.abs(r.end - r.s)
      a.group.visible = ds < 510
      a.clock.value = g.time + 3.25 - r.countdown
    }
    for (let i = 0; i < stations.length; i++) {
      const n = r.tape.length - i
      const s = r.gates[n]
      const b = stations[i]
      b.visible = s !== undefined && n < r.gates.length - 1 && Math.abs(s - r.s) < 300
      if (b.visible && b.userData.at !== s) {
        put(b, s)
        b.userData.at = s
      }
    }
  }
}
export function specials(scene: T.Scene) {
  let render: ReturnType<typeof controls> | undefined
  return (g: Simulation) => {
    const run = g.life.mountain.rally
    if (!render && !run) return
    ;(render ??= controls(scene))(g, run)
  }
}

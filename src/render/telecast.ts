import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { channelArt, fascia } from './channel.ts'
import { caseFragment, caseVertex, tubeFragment, tubeVertex } from './tube.ts'
import { clamp } from '../world.ts'

export const broadcastLength = 3.08
export type Transmission = { seconds: number; ending: boolean }
const smooth = (t: number) => t * t * (3 - 2 * t)
const palette = [0x4d3025, 0x44332e, 0x625846, 0x353639, 0x2a292c, 0x574939, 0x503b2e]
const tuning = [
  [7, 15, 3, 14, 4],
  [13, 4, 6, 13, 14],
  [14, 3, 0, 5, 15],
  [4, 13, 15, 7, 3],
  [13, 6, 3, 14, 5],
]

type Part = { frame: T.Matrix4; color: T.Color }

/** Five instanced batches, including the individual tuning dials. Only kept
 * while on air. The main render target doubles as the live video feed. */
export function telecast(renderer: T.WebGLRenderer, live: T.Texture, grain: T.Texture, blockOnly = false) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x050709)
  const camera = new T.PerspectiveCamera(36, 1, 0.028, 28)
  const art = channelArt(blockOnly),
    print = fascia()
  const u = {
    t: { value: 0 },
    ending: { value: 0 },
    travel: { value: 0 },
    size: { value: new T.Vector2() },
    sheet: { value: art },
    live: { value: live },
  }
  const cabinet = new T.ShaderMaterial({
    uniforms: { noiseMap: { value: grain } },
    vertexShader: caseVertex,
    fragmentShader: caseFragment,
  })
  const tube = new T.ShaderMaterial({ uniforms: u, vertexShader: tubeVertex, fragmentShader: tubeFragment })
  const panel = new T.MeshBasicMaterial({ map: print, color: 0xdfded3 })
  const bevel: Part[] = [],
    dial: Part[] = [],
    blocks: Part[] = [],
    screens: Part[] = [],
    grilles: Part[] = []
  const channels: number[] = []
  const local = new T.Object3D(),
    parent = new T.Object3D()
  function part(
    bucket: Part[],
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    spin = 0
  ) {
    local.position.set(x, y, z)
    local.scale.set(w, h, d)
    local.rotation.set(bucket === dial ? Math.PI / 2 : 0, 0, spin, 'ZXY')
    local.updateMatrix()
    bucket.push({
      frame: new T.Matrix4().multiplyMatrices(parent.matrix, local.matrix),
      color: new T.Color(color),
    })
  }
  const chrome = 0xc4bda9,
    black = 0x141519,
    rubber = 0x24242a
  function knob(x: number, y: number, r: number, mark: number) {
    part(dial, 0x100f10, x - 0.008, y - 0.012, 0.001, r * 2.35, 0.067, r * 2.35)
    part(dial, chrome, x, y, 0.04, r * 2, 0.066, r * 2)
    part(dial, rubber, x, y, 0.076, r * 1.68, 0.016, r * 1.68)
    part(dial, 0x484745, x, y, 0.086, r * 1.46, 0.014, r * 1.46)
    part(
      blocks,
      0xede2bf,
      x + Math.sin(mark) * r * 0.58,
      y + Math.cos(mark) * r * 0.58,
      0.096,
      r * 0.107,
      r * 0.68,
      0.014,
      -mark
    )
  }
  function receiver(col: number, row: number) {
    const focus = !col && !row
    const seed = 13 + col + row * 5
    const tone = focus ? 0xd31c0c : palette[seed % palette.length]
    const wood = !focus && seed % 3 !== 0
    const shift = row === 0 ? 0 : 0.29 * Math.sin(row * 13.8)
    const w = focus ? 1 : 0.977 + Math.sin(seed * 0.671) * 0.016
    parent.position.set(col * 2.657 + shift, row * 1.735, focus ? 0 : -0.16 + 0.1 * Math.sin(seed * 1.65))
    parent.scale.set(w, focus ? 1 : 0.986, 1)
    parent.rotation.set(
      focus ? 0 : -0.021 * Math.sin(seed * 7),
      col * -0.036 + 0.028 * Math.sin(seed) * Number(!focus),
      focus ? 0 : 0.013 * Math.sin(seed * 2)
    )
    parent.updateMatrix()
    part(bevel, tone, 0.215, 0, -0.653, 2.65, 1.685, 1.07)
    part(bevel, black, 0.215, 0, -0.721, 2.664, 1.692, 0.094)
    part(bevel, tone, 0.215, 0, -0.348, 2.644, 1.676, 0.501)
    if (wood) {
      for (const s of [-1, 1]) {
        part(blocks, 0x835032, 0.215, s * 0.79, -0.08, 2.54, 0.065, 0.037)
        part(blocks, 0x493328, 0.215 + s * 1.26, 0, -0.072, 0.061, 1.57, 0.03)
      }
    }
    const rim = focus ? 0xf9cb9d : seed % 3 === 0 ? 0xafb3b0 : 0x95816d
    part(bevel, rim, 0, 0, -0.096, 2.062, 1.524, 0.092)
    part(bevel, 0x101215, 0, 0, -0.074, 2.043, 1.501, 0.09)
    part(bevel, 0x414045, 0, 0, -0.049, 2.004, 1.458, 0.082)
    part(bevel, black, 0, 0, -0.033, 1.947, 1.414, 0.061)
    part(screens, 0xffffff, 0, 0, 0.002, 1.888, 1.36, 1)
    channels.push(tuning[row + 2][col + 2], seed)
    // Tuner bezel, fabric grille, piano presets and a red power lamp.
    part(bevel, black, 1.263, 0, -0.061, 0.414, 1.52, 0.111)
    part(grilles, 0xffffff, 1.263, 0, 0.001, 0.377, 1.481, 1)
    for (let i = 0; i < 11; i++) part(blocks, 0x181616, 1.263, 0.548 - i * 0.0347, 0.003, 0.334, 0.012, 0.007)
    for (let i = 0; i < 5; i++) {
      const c = i === 0 && focus ? 0xd4311d : i === 3 ? 0x272429 : 0xd9ccb1
      part(bevel, c, 1.141 + i * 0.061, -0.635, 0.028, 0.052, 0.082, i === 3 ? 0.031 : 0.073)
    }
    knob(1.263, -0.164, 0.106, seed * 0.45)
    knob(1.177, -0.419, 0.055, seed * -0.73)
    knob(1.349, -0.419, 0.055, seed * 0.51)
    for (const s of [-1, 1]) {
      part(blocks, 0x090b0e, 0.218 + s * 0.93, -0.853, -0.429, 0.228, 0.071, 0.514)
      part(dial, 0x2d2623, s * 1.012, 0.794, -0.087, 0.028, 0.027, 0.028)
    }
    part(dial, 0x1e1c20, 1.254, 0.795, -0.103, 0.073, 0.043, 0.073)
    part(dial, 0xe42918, 1.254, 0.795, -0.078, 0.044, 0.023, 0.044)
    dial.at(-1)!.color.multiplyScalar(2.5)
  }
  for (let row = -2; row <= 2; row++) for (let col = -2; col <= 2; col++) receiver(col, row)
  const batches: T.InstancedMesh[] = []
  function batch(parts: Part[], shape: T.BufferGeometry, material: T.Material = cabinet) {
    const mesh = new T.InstancedMesh(shape, material, parts.length)
    parts.forEach(({ frame, color }, i) => {
      mesh.setMatrixAt(i, frame)
      if (material === cabinet) mesh.setColorAt(i, color)
    })
    mesh.frustumCulled = false
    scene.add(mesh)
    batches.push(mesh)
  }
  const glass = new T.PlaneGeometry(1, 1, 22, 18)
  glass.setAttribute('program', new T.InstancedBufferAttribute(new Float32Array(channels), 2))
  batch(bevel, new RoundedBoxGeometry(1, 1, 1, 2, 0.074))
  batch(dial, new T.CylinderGeometry(0.5, 0.5, 1, 26))
  batch(blocks, new T.BoxGeometry())
  batch(grilles, new T.PlaneGeometry(), panel)
  batch(screens, glass, tube)
  function show({ seconds: t, ending }: Transmission) {
    const w = renderer.domElement.width,
      h = renderer.domElement.height
    const aspect = w / h
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    u.size.value.set(w, h)
    u.t.value = t
    u.ending.value = +ending
    const push = ending ? 1 - smooth(clamp(t / 0.775, 0, 1)) : smooth(clamp((t - 2.23) / 0.85, 0, 1))
    u.travel.value = push
    const pull = 1 - push
    const first = !ending && t < 0.62
    const distance = ending ? 4.7 + Math.min(t, 2.95) * 0.43 : first ? 6.79 - t * 1.75 : 4.65 - (t - 0.62) * 0.78
    const wide = Math.max(1, 1.31 / aspect)
    const z = distance * pull * wide + push * Math.min(0.78, 1.3 / aspect)
    camera.position.set(
      (first ? -1.03 + t * 0.49 : -0.21 + t * 0.12) * pull,
      (0.12 * Math.cos(t * 2.17) - 0.044) * pull,
      z
    )
    camera.lookAt(0.19 * pull, 0, 0)
    camera.rotateZ((first ? 0.018 : -0.008) * pull)
    renderer.setRenderTarget(null)
    renderer.render(scene, camera)
  }
  function dispose() {
    for (const mesh of batches) {
      mesh.dispose()
      mesh.geometry.dispose()
    }
    for (const resource of [cabinet, tube, panel, art, print]) resource.dispose()
    scene.clear()
  }
  return { show, dispose }
}

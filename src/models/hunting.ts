import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { foreground } from './first-person/surface.ts'
import { closedHand } from './tool-grip.ts'

const { lerp, smoothstep: smooth, clamp } = T.MathUtils
/** From the bow's grip back to the resting string, then the length of a pull. */
export const brace = 0.17
export const pull = 0.47
/** The eye sits right above the anchor, so its own view shows less travel. */
export const eyePull = 0.42
const arrowLength = 0.76

function paint(g: T.BufferGeometry, hex: number) {
  const c = new T.Color(hex)
  const plain = g.index ? g.toNonIndexed() : g
  const count = plain.getAttribute('position').count
  const colours = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) c.toArray(colours, i * 3)
  plain.setAttribute('color', new T.BufferAttribute(colours, 3))
  plain.deleteAttribute('uv')
  return plain
}
const rod = (r: number, l: number, hex: number, end = r, n = 7) => paint(new T.CylinderGeometry(end, r, l, n), hex)

let shaft: T.BufferGeometry | undefined
/** Nock at the origin, pointing along −Z. */
export function arrowGeometry() {
  if (shaft) return shaft
  const parts = [rod(0.0055, arrowLength - 0.05, 0xb98a55).translate(0, (arrowLength - 0.05) / 2, 0)]
  parts.push(rod(0.012, 0.055, 0x9aa3a8, 0.0005, 5).translate(0, arrowLength - 0.026, 0))
  parts.push(rod(0.0075, 0.03, 0x2c2523).translate(0, 0.012, 0))
  for (let i = 0; i < 3; i++) {
    const vane = paint(new T.PlaneGeometry(0.03, 0.12), i ? 0xefe4cc : 0xd8432b).translate(0.019, 0.09, 0)
    parts.push(vane.rotateY((i * Math.PI * 2) / 3))
  }
  shaft = mergeGeometries(parts)!.rotateX(-Math.PI / 2)
  return shaft
}

let limb: T.BufferGeometry | undefined
let riser: T.BufferGeometry | undefined
/** One recurved ash limb, bound with cord. The other is its mirror image. */
function limbGeometry() {
  if (limb) return limb
  const path = new T.CatmullRomCurve3(
    [
      [0, 0.07, 0],
      [0, 0.2, 0.004],
      [0, 0.38, 0.055],
      [0, 0.54, 0.135],
      [0, 0.63, 0.165],
      [0, 0.69, 0.145],
    ].map((p) => new T.Vector3(...p))
  )
  const wood = new T.TubeGeometry(path, 22, 0.011, 7, false)
  const p = wood.getAttribute('position')
  // Wide and flat at the riser, narrow at the tip.
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * lerp(1.9, 0.75, clamp(p.getY(i) / 0.69, 0, 1)))
  const parts = [paint(wood, 0x7d4a26)]
  for (const y of [0.1, 0.112, 0.124, 0.3, 0.31]) {
    const at = path.getPoint(clamp((y - 0.07) / 0.6, 0, 1))
    parts.push(rod(0.02, 0.008, 0xd9b98a, 0.02, 9).scale(1.1, 1, 0.75).translate(0, at.y, at.z))
  }
  limb = mergeGeometries(parts)!
  limb.computeVertexNormals()
  return limb
}
function riserGeometry() {
  if (riser) return riser
  const parts = [rod(0.017, 0.17, 0x4a2a1a, 0.017, 9).scale(0.92, 1, 1.25)]
  for (let i = 0; i < 9; i++)
    parts.push(
      rod(0.0186, 0.007, i % 2 ? 0x2b2321 : 0x8c3326, 0.0186, 9)
        .scale(0.94, 1, 1.26)
        .translate(0, -0.044 + i * 0.0105, 0)
    )
  riser = mergeGeometries(parts)!
  return riser
}

const materials: T.Material[] = []
function material(eye: boolean) {
  const i = Number(eye)
  if (!materials[i]) {
    const m = eye
      ? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x15120f })
      : new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.62 })
    if (eye) foreground(m)
    materials[i] = m
  }
  return materials[i]
}

/** The rescue team's recurve. Limbs point up and down, the target is −Z. */
export function makeBow(eye = false) {
  const root = new T.Group(),
    mat = material(eye)
  root.name = 'Arc de salvamont'
  const add = (g: T.BufferGeometry, parent: T.Object3D = root) => {
    const mesh = new T.Mesh(g, mat)
    mesh.castShadow = !eye
    parent.add(mesh)
    return mesh
  }
  add(riserGeometry())
  const limbs = [1, -1].map((s) => {
    const hinge = new T.Group()
    hinge.scale.y = s
    root.add(hinge)
    add(limbGeometry(), hinge)
    return hinge
  })
  const thread = eye ? 0.0009 : 0.0016
  const cord = new T.CylinderGeometry(thread, thread, 1, 4).translate(0, 0.5, 0)
  const string = [1, -1].map(() => add(paint(cord.clone(), 0xeee3cd)))
  const arrow = add(arrowGeometry())
  const tip = new T.Vector3(),
    nock = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  /** Pull is 0 at rest and 1 at the cheek. */
  function draw(amount: number, loaded: boolean) {
    nock.set(0, 0, brace + pull * amount)
    limbs.forEach((hinge, i) => {
      const s = i ? -1 : 1
      hinge.rotation.x = s * 0.2 * amount
      const a = 0.2 * amount
      tip.set(0, s * (0.685 * Math.cos(a) - 0.146 * Math.sin(a)), 0.685 * Math.sin(a) + 0.146 * Math.cos(a))
      const cord = string[i]
      cord.position.copy(nock)
      tip.sub(nock)
      cord.scale.y = tip.length()
      cord.quaternion.setFromUnitVectors(up, tip.normalize())
    })
    arrow.visible = loaded
    arrow.position.set(0.012, 0.012, nock.z)
    return nock
  }
  draw(0, false)
  return { root, draw }
}

let can: T.BufferGeometry | undefined
/** An orange aerosol with a trigger cap. The nozzle looks along −Z. */
export function makeSpray(eye = false) {
  if (!can) {
    const parts = [
      rod(0.029, 0.165, 0xe8591c, 0.029, 14),
      rod(0.0295, 0.05, 0xf4e6c8, 0.0295, 14).translate(0, -0.012, 0),
      rod(0.0298, 0.012, 0x1c1a1a, 0.0298, 14).translate(0, 0.021, 0),
      rod(0.0298, 0.012, 0x1c1a1a, 0.0298, 14).translate(0, -0.044, 0),
      rod(0.0302, 0.008, 0xa9adb0, 0.0302, 14).translate(0, -0.083, 0),
      rod(0.029, 0.018, 0xa9adb0, 0.017, 14).translate(0, 0.091, 0),
      paint(new T.BoxGeometry(0.026, 0.03, 0.058), 0x211e1e).translate(0, 0.114, -0.006),
      paint(new T.BoxGeometry(0.014, 0.04, 0.009), 0x211e1e)
        .rotateX(0.5)
        .translate(0, 0.093, -0.041),
      rod(0.007, 0.016, 0xd8dcdc, 0.007, 8)
        .rotateX(Math.PI / 2)
        .translate(0, 0.118, -0.041),
    ]
    can = mergeGeometries(parts)!
  }
  const root = new T.Mesh(can, material(eye))
  root.name = 'Spray antiurs'
  root.castShadow = !eye
  return root
}

export type HuntingTool = 'bow' | 'spray'

/** One clock for raising, loosing and nocking, shared by both views. */
export class HuntingGrip {
  readonly bow: ReturnType<typeof makeBow>
  readonly can: T.Mesh
  /** 0 carried low, 1 at the eye. */
  focus = 0
  /** How far back the string is. */
  drawn = 0
  kick = 0
  tool: HuntingTool = 'bow'
  readonly close?: (weight: number) => void
  readonly hook?: (weight: number) => void
  private last = -Infinity
  private shot = -Infinity

  constructor(
    parent: T.Object3D,
    private readonly eye: boolean,
    left?: T.Object3D,
    right?: T.Object3D
  ) {
    this.bow = makeBow(eye)
    this.can = makeSpray(eye)
    parent.add(this.bow.root, this.can)
    this.hide()
    if (left) this.close = closedHand(left)
    if (right) this.hook = closedHand(right, true)
  }

  hide() {
    this.bow.root.visible = this.can.visible = false
    this.last = -Infinity
  }

  /** `nock` counts from 1 at the shot down to 0 with the next arrow ready. */
  update(time: number, tool: HuntingTool, aim: boolean, fire: number, nock: number, reset = false) {
    const dt = time - this.last
    const fresh = reset || dt < 0 || dt > 0.3 || tool !== this.tool
    this.tool = tool
    this.last = time
    if (fresh) this.shot = -Infinity
    if (fire > 0.85) this.shot = time
    this.kick = fire
    const raised = Number(aim || time - this.shot < (tool === 'bow' ? 0.62 : 0.5))
    this.focus = fresh || fire > 0.85 ? raised : lerp(this.focus, raised, 1 - Math.exp(-dt * (raised ? 17 : 9)))
    this.bow.root.visible = tool === 'bow'
    this.can.visible = tool === 'spray'
    const ready = 1 - clamp(nock, 0, 1)
    this.drawn = this.focus * (nock > 0 ? smooth(ready, 0.55, 1) : 1)
    this.bow.draw(this.drawn * (this.eye ? eyePull : 1), ready > 0.42)
  }
}

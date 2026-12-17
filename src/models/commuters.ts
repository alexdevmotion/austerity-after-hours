import * as T from 'three'
import { panelRoots, wear } from './wardrobe.ts'
import type { Resident } from './residents.ts'

/** One shared seated pelvis track, with the original joint lengths and
 * shoes. Dimensions are local metres, before the crowd's height variation. */
type Fit = { width: number; ankle: number; hip: number; palm: number; shift: number }
export const bench: Record<string, Fit> = {
  worker: { width: 0.844, ankle: 0.083, hip: 0.136, palm: 0.092, shift: 0.023 },
  commuter: { width: 0.848, ankle: 0.09, hip: 0.122, palm: 0.084, shift: 0.023 },
  doru: { width: 0.849, ankle: 0.09, hip: 0.102, palm: 0.104, shift: 0.023 },
  anton: { width: 0.844, ankle: 0.068, hip: 0.105, palm: 0.097, shift: 0.023 },
  ema: { width: 0.933, ankle: 0.071, hip: 0.115, palm: 0.061, shift: 0.077 },
  ana: { width: 0.938, ankle: 0.055, hip: 0.154, palm: 0.014, shift: 0.044 },
  vera: { width: 0.963, ankle: 0.07, hip: 0.114, palm: 0.042, shift: 0.062 },
}
export type Transit = 'bench' | 'operator' | 'left' | 'right'
export const railGrip = { x: 0.039, y: 0.074 }
export const knobGrip = { x: 0.055, y: 0.081 }
export const controls = [
  [-0.355, 0.87, -0.455],
  [0.354, 0.927, -0.446],
]
const seats = new WeakMap<T.BufferGeometry, Map<Transit, T.BufferGeometry>>()

/** Wrap the rigid commuter fingers around the bar or the larger round
 * control. Preserve the phalanges' thickness and turn their normals too. */
function closeHand(v: T.Vector3, n: T.Vector3, sign: number, knob: boolean) {
  const { x, y } = knob ? knobGrip : railGrip
  const forward = v.y - y
  const thumb = T.MathUtils.smoothstep(v.z, 0.023, 0.049) * (1 - T.MathUtils.smoothstep(v.y, 0.086, 0.128))
  const radius = knob ? 0.044 : 0.029
  const bend = T.MathUtils.smoothstep(forward, 0, 0.066)
  const arc = Math.max(0, forward) / radius
  const distal = Math.max(0, arc - 2)
  const angle = (Math.min(arc, 2) + distal / (1 + 0.24 * distal)) * (1 - thumb)
  const correction = sign * v.x - 0.183 * Math.max(0, forward)
  const d = (x - correction) * (1 - 0.097 * bend)
  if (angle) {
    v.x = sign * (x - Math.cos(angle) * d)
    v.y = y + Math.sin(angle) * d
    v.z *= 1 - (knob ? 0.228 : 0.181) * bend
    const a = -sign * angle,
      c = Math.cos(a),
      s = Math.sin(a)
    n.set(c * n.x - s * n.y, s * n.x + c * n.y, n.z)
  }
  if (thumb) {
    v.x += sign * (knob ? 0.009 : 0.017) * thumb
    v.y -= (knob ? 0.013 : 0.018) * thumb
    v.z -= 0.007 * thumb
  }
  // The thumb and four fingers approach the rail from opposite sides.
  const dx = v.x * sign - x,
    dy = v.y - y,
    dz = knob ? v.z : 0
  const clear = knob ? 0.035 : 0.02
  const gap = Math.hypot(dx, dy, dz)
  if (knob && gap > clear && gap < 0.069) {
    const scale = 1 - ((0.33 * (gap - clear)) / gap) * T.MathUtils.smoothstep(v.y, 0.024, 0.069)
    v.x = sign * (x + dx * scale)
    v.y = y + dy * scale
    v.z *= scale
  } else if (gap > 0 && gap < clear) {
    const scale = clear / gap
    v.x = sign * (x + dx * scale)
    v.y = y + dy * scale
    if (knob) v.z *= scale
  }
}

/** Stow the courier's backpack behind the seat and tuck the long
 * coattails underneath. The body, trousers and sleeves stay intact. */
function stow(mesh: T.SkinnedMesh, key: string, mode: Transit, original?: T.BufferGeometry) {
  const street = mesh.geometry
  const pack = (mode === 'bench' || mode === 'operator') && (key === 'commuter' || key === 'anton')
  if (!pack && !original) return street
  let variants = seats.get(street)
  if (!variants) seats.set(street, (variants = new Map()))
  const cached = variants.get(mode)
  if (cached) return cached
  const { uv1, position } = street.attributes
  const panel = pack ? panelRoots(street) : undefined,
    hidden = new Uint8Array(uv1.count)
  if (panel)
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i)
      if (key === 'commuter') {
        if (uv1.getX(i) > 0.36 && uv1.getY(i) < 0.5 && y > 0.198 && position.getZ(i) < -0.171) hidden[panel[i]] = 1
      } else if (uv1.getY(i) > 0.64 && y < -0.207) hidden[panel[i]] = 1
    }
  const geo = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(street.attributes)) geo.setAttribute(name, attr)
  geo.morphAttributes = street.morphAttributes
  geo.morphTargetsRelative = street.morphTargetsRelative
  if (panel)
    geo.setIndex(
      new T.BufferAttribute(
        street.index!.array.filter((i) => !hidden[panel[i]]),
        1
      )
    )
  else geo.setIndex(street.index)
  if (original) {
    // Put down the parcels and relax the thumbs and splayed fingertips.
    // The shopper's hand already curls around a handle in the street mesh.
    const shaped = position.clone(),
      normal = street.attributes.normal.clone(),
      n = new T.Vector3()
    const { bones, boneInverses } = mesh.skeleton
    const skin = street.attributes.skinIndex,
      v = new T.Vector3(),
      smooth = T.MathUtils.smoothstep
    for (const side of ['Left', 'Right']) {
      const hold = mode === 'operator' || mode === side.toLowerCase()
      const joint = bones.findIndex((b) => b.name === side + 'Hand')
      const frame = boneInverses[joint],
        back = frame.clone().invert(),
        sign = side === 'Left' ? 1 : -1
      for (let i = 0; i < position.count; i++) {
        if (skin.getX(i) !== joint) continue
        v.fromBufferAttribute(original.attributes.position, i).applyMatrix4(frame)
        n.fromBufferAttribute(original.attributes.normal, i)
        if (hold) {
          n.transformDirection(frame)
          closeHand(v, n, sign, mode === 'operator')
          n.transformDirection(back)
        } else {
          const thumb = smooth(v.z, 0.017, 0.05) * (1 - smooth(v.y, 0.089, 0.129))
          const bend = smooth(v.y, 0.087, 0.164)
          v.x += sign * (0.004 * bend - 0.028 * thumb * smooth(sign * v.x, 0.023, 0.052))
          v.z = v.z * (1 - 0.28 * bend) - 0.011 * thumb
        }
        v.applyMatrix4(back)
        shaped.setXYZ(i, v.x, v.y, v.z)
        normal.setXYZ(i, n.x, n.y, n.z)
      }
    }
    geo.setAttribute('position', shaped)
    geo.setAttribute('normal', normal)
  }
  variants.set(mode, geo)
  return geo
}

/** The bags, jacket and skirt all return on stepping off the train.
 * Alternate indices share the original buffers at both detail levels. */
export function commuterClothes(
  key: string,
  near: T.SkinnedMesh,
  far: T.SkinnedMesh | undefined,
  layer: T.SkinnedMesh | undefined,
  p: Resident | undefined,
  weave: T.Texture,
  original: T.BufferGeometry
) {
  const clothes = [near, far].flatMap((mesh) => (mesh ? [{ mesh, street: mesh.geometry }] : []))
  const normal = layer?.geometry
  let fitted: T.BufferGeometry | undefined
  let current: Transit | undefined
  return (mode?: Transit) => {
    if (mode === current) return
    for (const { mesh, street } of clothes) {
      mesh.geometry = street
      if (mode) mesh.geometry = stow(mesh, key, mode, mesh === near ? original : undefined)
    }
    if (layer && normal && p && (p.outfit === 'postman' || p.elder)) {
      const riding = mode === 'bench' || mode === 'operator'
      if (riding) fitted ??= wear(near, weave, p, true)?.geometry
      layer.geometry = riding && fitted ? fitted : normal
    }
    current = mode
  }
}

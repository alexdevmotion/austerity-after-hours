import * as T from 'three'
import { expressions } from '../expressions.ts'
import { fabric, panelRoots } from '../wardrobe.ts'
import { Pattern } from './cut.ts'
import { canvas } from './canvas.ts'
import { singlet } from './singlet.ts'
import { arms, legs } from './limbs.ts'

const sewn = new WeakMap<T.BufferGeometry, { head: T.BufferGeometry; kit: T.BufferGeometry }>()

/** Reuse the face and expression buffers. The material tag is shared by
 * the eyebrows and hair, including Vera's tied hair behind her shoulders. */
export function cutPortrait(mesh: T.SkinnedMesh, hands = false, name = mesh.name, g = mesh.geometry) {
  const { uv1, skinIndex, position } = g.attributes
  const { bones, boneInverses } = mesh.skeleton
  const head = bones.findIndex((b) => b.name === 'Head')
  const neck = bones.findIndex((b) => b.name === 'Neck')
  const chest = bones.findIndex((b) => b.name === 'Spine2')
  const keep = new Uint8Array(position.count),
    v = new T.Vector3()
  const shaped = position.clone(),
    back = boneInverses[head].clone().invert()
  const tail =
    name === 'Vera' || name === 'Ema'
      ? { index: skinIndex.clone(), weight: g.attributes.skinWeight.clone() }
      : undefined
  const palms = hands
    ? ['Left', 'Right'].map((s) => boneInverses[bones.findIndex((b) => b.name === s + 'Hand')])
    : undefined
  const summer = hands && (name === 'Ilie' || name === 'Worker') ? uv1.clone() : undefined
  const panel = hands && name === 'Ilie' ? panelRoots(g) : undefined
  // Only lift the fringe, leaving the two eyebrow panels on the face.
  const hairPanels = hands && name === 'Ana' ? panelRoots(g) : undefined
  let crown = -1
  if (hairPanels) {
    let high = 0.08
    for (let i = 0; i < position.count; i++) {
      if (uv1.getX(i) >= 0.15 || skinIndex.getX(i) !== head) continue
      v.fromBufferAttribute(position, i).applyMatrix4(boneInverses[head])
      if (v.y > high) {
        high = v.y
        crown = hairPanels[i]
      }
    }
  }
  const glove = new Set<number>()
  for (let i = 0; i < position.count; i++) {
    const material = uv1.getX(i),
      joint = skinIndex.getX(i)
    if (palms) {
      const part = bones[joint].name
      if (part.includes('Hand') || part.endsWith('ForeArm')) {
        v.fromBufferAttribute(position, i).applyMatrix4(palms[part.startsWith('Left') ? 0 : 1])
        if (
          v.y > -0.025 &&
          v.y < 0.223 &&
          Math.abs(v.x) < 0.083 &&
          Math.abs(v.z) < 0.094 &&
          (summer || material < 0.46)
        ) {
          keep[i] = 1
          summer?.setXY(i, 0.59, 0)
          if (panel && v.y > 0.051) glove.add(panel[i])
        }
        continue
      }
    }
    if (material > 0.36 || (joint !== head && joint !== neck && joint !== chest)) continue
    v.fromBufferAttribute(position, i).applyMatrix4(boneInverses[head])
    const hair = material < 0.15
    if (Math.abs(v.x) > 0.113 || v.z < -0.19 || v.y < (hair ? -0.236 : -0.112)) continue
    if (hair && name === 'Doru' && v.z < -0.008) continue
    if (hair && tail && v.z < -0.075) {
      tail.index.setXYZW(i, head, 0, 0, 0)
      tail.weight.setXYZW(i, 1, 0, 0, 0)
    }
    if (hairPanels && hair && hairPanels[i] === crown && v.z > 0.05) {
      v.y += 0.023 * T.MathUtils.smoothstep(v.z, 0.052, 0.09) * (1 - T.MathUtils.smoothstep(v.y, 0.058, 0.094))
      v.applyMatrix4(back)
      shaped.setXYZ(i, v.x, v.y, v.z)
    } else if (!hair && v.y < -0.037) {
      // The street jackets have a broad collar, dark occlusion and a
      // flared collarbone. Taper that cut inside the new neck below the jaw.
      const jaw = T.MathUtils.smoothstep(v.z, 0.023, 0.052)
      const tuck = T.MathUtils.smoothstep(-v.y, 0.034 + 0.031 * jaw, 0.078 + 0.019 * jaw)
      v.x *= 1 - 0.56 * tuck
      v.z = T.MathUtils.lerp(v.z, -0.016, tuck * 0.79)
      v.applyMatrix4(back)
      shaped.setXYZ(i, v.x, v.y, v.z)
    }
    keep[i] = 1
  }
  if (panel && summer)
    for (let i = 0; i < keep.length; i++)
      if (keep[i] && Math.abs(summer.getX(i) - 0.59) < 0.008 && !glove.has(panel[i])) keep[i] = 0
  const geo = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(g.attributes)) geo.setAttribute(name, attr)
  geo.setAttribute('position', shaped)
  if (summer) geo.setAttribute('uv1', summer)
  if (tail) geo.setAttribute('skinIndex', tail.index).setAttribute('skinWeight', tail.weight)
  geo.morphAttributes =
    g.morphAttributes.position?.length || mesh.name === 'Distant'
      ? g.morphAttributes
      : { position: expressions(mesh) }
  geo.morphTargetsRelative = true
  const old = g.index!.array,
    index: number[] = []
  for (let i = 0; i < old.length; i += 3)
    if (keep[old[i]] && keep[old[i + 1]] && keep[old[i + 2]]) index.push(old[i], old[i + 1], old[i + 2])
  geo.setIndex(index)
  return geo
}

export function headband(p: Pattern) {
  const { name, colour: c, f } = p
  if (name === 'Doru') {
    p.use('Head')
    // Cut around the temple, then follow the crown over the nape.
    p.sheet(
      0x513327,
      32,
      8,
      (u, t) => {
        const a = u * Math.PI * 2,
          z = Math.cos(a)
        const hairline =
          0.001 + 0.064 * T.MathUtils.smoothstep(z, -0.35, 0.27) + 0.031 * T.MathUtils.smoothstep(z, 0.36, 0.78)
        const y = T.MathUtils.lerp(hairline, 0.159, t)
        const r = Math.sqrt(Math.max(0, 1 - ((y - 0.056) / 0.103) ** 2))
        const taper = T.MathUtils.smoothstep(y, 0.004, 0.064)
        return [(0.072 + 0.012 * taper) * Math.sin(a) * r, y, 0.006 + (0.096 + 0.012 * taper) * r * z]
      },
      -1
    )
    return
  }
  if (name !== 'Vera') return
  p.use('Head')
  f.loft(
    c.accent,
    0,
    [
      [0.054, 0.077, 0.095, 0.006, 0.6],
      [0.058, 0.081, 0.096, 0.006, 0.97],
      [0.07, 0.083, 0.097, 0.005],
      [0.08, 0.081, 0.093, 0.003],
      [0.084, 0.078, 0.092, 0.002, 0.83],
    ],
    28,
    0.967,
    -1
  )
  f.loft(
    c.trim,
    0,
    [
      [0.064, 0.083, 0.098, 0.005],
      [0.069, 0.084, 0.098, 0.005],
    ],
    28,
    0.969
  )
  f.ball(c.accent, 0, 0.068, -0.1, 0.035, 0.025, 0.024, 12)
}

/** The kit is a single draw on the existing skeleton, with no change
 * to arm lengths, stance, IK targets or knockdown animation. */
export function boxerKit(actor: T.Object3D, mesh: T.SkinnedMesh, weave: T.Texture) {
  const original = mesh.geometry
  let set = sewn.get(original)
  if (!set) {
    const p = new Pattern(mesh)
    singlet(p)
    for (const side of ['Left', 'Right']) {
      arms(p, side)
      legs(p, side)
    }
    headband(p)
    set = { head: cutPortrait(mesh), kit: p.finish() }
    sewn.set(original, set)
  }
  const layer = new T.SkinnedMesh(set.kit, fabric(weave))
  layer.name = 'Club · ' + mesh.name
  layer.bind(mesh.skeleton, mesh.bindMatrix)
  layer.boundingSphere = mesh.boundingSphere
  layer.castShadow = layer.receiveShadow = true
  layer.visible = false
  actor.add(layer)
  const lod = mesh.parent as T.LOD
  const settle = canvas(actor, layer, mesh.name === 'Vera')
  return (ring: boolean, down = 0) => {
    if (ring && down) settle(down)
    if (ring === layer.visible) return
    if (lod.isLOD) {
      lod.autoUpdate = !ring
      lod.levels[1].object.visible = false
      mesh.visible = true
    }
    layer.visible = ring
    mesh.geometry = ring ? set.head : original
    mesh.updateMorphTargets()
    if (!mesh.geometry.morphAttributes.position?.length) mesh.morphTargetInfluences = undefined
  }
}

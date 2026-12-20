import * as T from 'three'
import { Forms } from '../forms.ts'
import { fabric } from '../wardrobe.ts'
import { eyeAnchor } from '../portrait.ts'
import { expressions, relaxFace } from '../expressions.ts'
import { jaw, whiskers } from './portraits.ts'
import { headwear } from './headwear.ts'
import { serviceDress, fitWaist } from './tunic.ts'
import { gripShape } from './sidearm.ts'

export type Season = 'campaign' | 'summer' | 'winter'

const bodies = new WeakMap<T.BufferGeometry, Map<boolean, T.BufferGeometry>>()
const layers = new WeakMap<T.BufferGeometry, Map<string, T.BufferGeometry>>()
const dyes = new WeakMap<T.Material, Map<string, T.MeshStandardMaterial>>()

// The inspectors share an atlas and rig with both levels of the existing cast.
// Cut whole islands by their material channel and anatomical region. The same
// channel is used for brows and for the printed badge on the campaign vest.
function uniformBody(mesh: T.SkinnedMesh, source: T.BufferGeometry, period: boolean, far: boolean) {
  let variants = bodies.get(source)
  if (!variants) bodies.set(source, (variants = new Map()))
  const cached = variants.get(period)
  if (cached) return cached
  const g = new T.BufferGeometry()
  for (const [k, v] of Object.entries(source.attributes)) g.setAttribute(k, v)
  const { position, uv1 } = source.attributes
  const fabric = new T.Float32BufferAttribute(new Float32Array(position.count * 2), 2)
  g.setAttribute('uv1', fabric)
  const visible = new Uint8Array(position.count)
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i),
      type = uv1.getX(i)
    // Keep unreferenced vertices tagged too. eyeAnchor and expressions
    // scan attributes directly and would count an empty channel as eye.
    fabric.setXY(i, type, uv1.getY(i))
    if (y > 0.8 && type > 0.4) continue
    const print = type > 0.08 && type < 0.1 && y < 0.7
    if (period && y > 0.07 && Math.abs(position.getX(i)) < 0.42 && (print || (type > 0.4 && uv1.getY(i) < 0.5)))
      continue
    if (print) fabric.setX(i, 0.95)
    // Keep the original dark trousers and sleeve ends below the belt.
    if (!period || y < 0.253) fabric.setY(i, 0)
    visible[i] = 1
  }
  const index = source.index!,
    out: number[] = []
  for (let k = 0; k < index.count; k += 3) {
    const a = index.getX(k),
      b = index.getX(k + 1),
      c = index.getX(k + 2)
    if (visible[a] && visible[b] && visible[c]) out.push(a, b, c)
  }
  g.setIndex(out)
  if (!far) {
    const other = variants.get(!period)
    if (other) {
      g.setAttribute('position', other.attributes.position)
      g.morphAttributes = other.morphAttributes
    } else {
      const points = new T.Float32BufferAttribute(new Float32Array(position.count * 3), 3)
      for (let i = 0; i < position.count; i++)
        points.setXYZ(i, position.getX(i), position.getY(i), position.getZ(i))
      g.setAttribute('position', points)
      const prior = mesh.geometry
      mesh.geometry = g
      relaxFace(mesh)
      g.morphAttributes.position = [...expressions(mesh), jaw(mesh), gripShape(mesh)]
      mesh.geometry = prior
    }
    g.morphTargetsRelative = true
  }
  variants.set(period, g)
  return g
}

const hair = [0x382a26, 0x684a39, 0x413331, 0x74706b]
const greyBlue = [0x657d91, 0x647586, 0x798c9a, 0x566e84]

function cloth(suit: T.MeshStandardMaterial, mesh: T.SkinnedMesh, duty: number, season: Season) {
  let palette = dyes.get(suit)
  if (!palette) dyes.set(suit, (palette = new Map()))
  const key = season + duty
  const cached = palette.get(key)
  if (cached) return cached
  const mat = suit.clone()
  const eye = eyeAnchor(mesh)
  const dye = new T.Color(greyBlue[duty]).multiplyScalar(season === 'winter' ? 0.79 : 1.04)
  mat.customProgramCacheKey = () => suit.customProgramCacheKey() + '-service'
  mat.onBeforeCompile = (shader, renderer) => {
    suit.onBeforeCompile(shader, renderer)
    const u = shader.uniforms
    u.uEye.value = eye
    u.uService = {
      value: new T.Vector3(
        [0.035, 0, 0, 0.038][duty],
        [0.17, 0.085, 0.24, 0.14][duty],
        [-0.64, 0.63, -0.17, 0.22][duty]
      ),
    }
    shader.fragmentShader =
      'uniform vec3 uService;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        whiskers + '\n#include <roughnessmap_fragment>'
      )
    u.uAge.value = [0.52, 0.11, 0.29, 0.86][duty]
    u.uDye.value = new T.Color([0x533f2c, 0x607a83, 0x865637, 0x595d44][duty])
    u.uHair.value = new T.Color(hair[duty])
    u.uTailored.value = 1
    u.uCoat.value = dye
  }
  palette.set(key, mat)
  return mat
}

function regalia(mesh: T.SkinnedMesh, source: T.BufferGeometry, duty: number, season: Season, far: boolean) {
  let variants = layers.get(source)
  if (!variants) layers.set(source, (variants = new Map()))
  const key = season + duty
  const cached = variants.get(key)
  if (cached) return cached
  const f = new Forms(),
    joints = mesh.skeleton.bones
  const head = joints.findIndex((b) => b.name === 'Head')
  f.joint = head
  headwear(f, duty, season, far, hair[duty])
  if (season !== 'campaign') serviceDress(f, joints, duty, season === 'winter', far, greyBlue[duty])
  const g = f.geometry(true)
  const { position, skinIndex } = g.attributes
  // Headwear was drafted in metres around the pivot. Body trim uses the
  // imported shirt's bind coordinates so it follows the actual seams.
  const rest = mesh.skeleton.boneInverses[head].clone().invert(),
    v = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== head) continue
    v.fromBufferAttribute(position, i).applyMatrix4(rest)
    position.setXYZ(i, v.x, v.y, v.z)
  }
  if (season !== 'campaign') fitWaist(g, joints)
  g.computeVertexNormals()
  variants.set(key, g)
  return g
}

export function inspector(near: T.SkinnedMesh, far: T.SkinnedMesh | undefined, seed: number, dirt: T.Texture) {
  const duty = seed % 4
  const base = near.material as T.MeshStandardMaterial
  const head = near.skeleton.bones.find((b) => b.name === 'Head')!
  head.scale.x *= [1.046, 0.972, 0.994, 1.016][duty]
  const dress = (mesh: T.SkinnedMesh) => {
    const source = mesh.geometry
    const distant = mesh !== near
    let trim: T.SkinnedMesh
    return (season: Season, material: T.Material) => {
      const body = uniformBody(mesh, source, season !== 'campaign', distant)
      if (body !== mesh.geometry) {
        mesh.geometry = body
        if (!distant) {
          mesh.updateMorphTargets()
          mesh.morphTargetInfluences![6] = [0.46, -0.28, 0.074, 0.94][duty]
        }
      }
      mesh.material = material
      const kit = regalia(mesh, source, duty, season, distant)
      if (trim) trim.geometry = kit
      else {
        trim = new T.SkinnedMesh(kit, fabric(dirt))
        trim.name = 'Service dress'
        trim.bind(mesh.skeleton, mesh.bindMatrix)
        trim.receiveShadow = true
        trim.castShadow = mesh.castShadow
        trim.boundingSphere = mesh.boundingSphere
        mesh.add(trim)
      }
    }
  }
  const first = dress(near),
    second = far && dress(far)
  let current: Season | undefined
  const change = (period: boolean, winter: boolean) => {
    const season = period ? (winter ? 'winter' : 'summer') : 'campaign'
    if (current === season) return
    current = season
    const mat = cloth(base, near, duty, season)
    first(season, mat)
    second?.(season, mat)
  }
  change(false, false)
  return change
}

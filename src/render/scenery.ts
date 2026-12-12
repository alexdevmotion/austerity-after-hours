import * as T from 'three'
import { propSpans, propVersion, type PropSpan } from '../city/batch.ts'
import { clamp } from '../world.ts'
import { lean } from '../poles.ts'
import type { Broken, SceneryField } from '../scenery.ts'

type Piece = PropSpan & { mesh: T.Mesh }
type Moving = {
  source: Float32Array
  originalNormals?: T.TypedArray
  matrix: T.Matrix4
  inverse: T.Matrix4
  part: Broken
}
const point = new T.Vector3(),
  axis = new T.Vector3(),
  tilt = new T.Quaternion(),
  spin = new T.Quaternion()
const up = new T.Vector3(0, 1, 0),
  rotation = new T.Matrix3(),
  frame = new T.Matrix4(),
  orientation = new T.Matrix4()
const shade = new T.Color(),
  dummy = new T.Object3D()

function capture({ mesh, start, count }: Piece, part: Broken): Moving {
  const { position, normal } = mesh.geometry.attributes
  mesh.updateWorldMatrix(true, false)
  const matrix = mesh.matrixWorld.clone()
  return {
    part,
    matrix,
    inverse: matrix.clone().invert(),
    source: new Float32Array(position.array.subarray(start * 3, (start + count) * 3)),
    originalNormals: normal?.array.slice(start * 3, (start + count) * 3),
  }
}
function upload(a: T.BufferAttribute, start: number, count: number) {
  a.addUpdateRange(start * 3, count * 3)
  a.needsUpdate = true
}
function restore({ mesh, start, count }: Piece, state: Moving) {
  const pos = mesh.geometry.getAttribute('position') as T.BufferAttribute
  pos.array.set(state.source, start * 3)
  upload(pos, start, count)
  if (state.originalNormals) {
    const n = mesh.geometry.getAttribute('normal') as T.BufferAttribute
    n.array.set(state.originalNormals, start * 3)
    upload(n, start, count)
  }
}

/** Work in world space even when a mesh belongs to a rotated stall, then
 * write only this prop's section of the original indexed vertex buffer. */
function move(piece: Piece, state: Moving, age: number) {
  const { mesh, start, count, motion } = piece
  const { part: f, source, matrix, inverse, originalNormals } = state
  const pos = mesh.geometry.getAttribute('position') as T.BufferAttribute
  const normal = mesh.geometry.getAttribute('normal') as T.BufferAttribute | undefined
  if (motion === 'hide') {
    for (let i = start; i < start + count; i++) pos.setXYZ(i, 0, 0, 0)
    upload(pos, start, count)
    return false
  }
  const wire = motion === 'wire'
  const t = clamp((age + 1 / 60) / f.duration, 0, 1)
  const u = Math.min(1, (age + 1 / 60) / 0.2)
  const slide = f.slide * (1 - (1 - t) ** 3)
  const across = f.side * u * (2 - u)
  const tree = f.kind === 'tree'
  const mast = f.kind === 'pole' || f.kind === 'signal' || f.kind === 'sign' || f.kind === 'bollard'
  const large = f.kind === 'monument' || f.kind === 'rubble' || f.kind === 'planter'
  const car = f.kind === 'wreck'
  const tiltAngle = lean(age, f.duration) * (large && f.height > 10 ? 0.74 : car || large ? 0.17 : 0.991)
  const wobble = Math.sin(t * Math.PI) * (car ? 0.28 : large ? 0.13 : 0.24)
  const factor = large ? 0.065 : car ? 0.22 : tree ? 0.58 : mast ? 0.61 : 0.24
  const squish = 1 - (1 - factor) * Math.sin(t * Math.PI * 0.5) ** 4
  const shift = car || large ? 0.85 : 1
  const x = f.x + (slide * f.dx + across * f.dz) * shift
  const z = f.z + (slide * f.dz - across * f.dx) * shift
  const heel = tree ? 0.187 : mast ? 0.103 : 0.058
  tilt.setFromAxisAngle(axis.set(f.dz, 0, -f.dx), tiltAngle)
  spin.setFromAxisAngle(up, (f.side >= 0 ? 1 : -1) * t * (mast ? 0.62 : large ? 0.063 : car ? 0.38 : 0.77))
  tilt.multiply(spin)
  const arc = Math.min(0.46, f.speed * 0.019) * wobble
  const y = f.floor + heel + arc
  if (normal && originalNormals && !wire) {
    // Rotation is composed with the mesh's local frame just once per span.
    rotation.setFromMatrix4(
      frame.copy(inverse).multiply(orientation.makeRotationFromQuaternion(tilt)).multiply(matrix)
    )
    normal.array.set(originalNormals, start * 3)
  }
  for (let i = 0; i < count; i++) {
    point.fromArray(source, i * 3).applyMatrix4(matrix)
    if (wire) {
      // A torn catenary pays out from the broken support along the span.
      const distance = Math.hypot(point.x - f.x, point.z - f.z)
      const fall = clamp((age - Math.min(0.29, distance * 0.008)) / 0.92, 0, 1)
      point.y = Math.max(0.025, point.y * (1 - fall * fall) + 0.045 * fall)
      point.x += f.dx * fall * Math.sin(distance * 0.45) * 0.44
      point.z += f.dz * fall * Math.cos(distance * 0.45) * 0.44
    } else {
      point.x -= f.x
      point.y -= f.floor + heel
      point.z -= f.z
      point.applyQuaternion(tilt)
      point.x += x
      point.z += z
      // Thin parts spring off the ground. Glass, foliage and light frames
      // fold under their own weight instead of cutting through the road.
      point.y = Math.max(f.floor + 0.023, y + point.y * squish)
    }
    point.applyMatrix4(inverse)
    pos.setXYZ(start + i, point.x, point.y, point.z)
    if (normal && originalNormals && !wire) {
      point.fromBufferAttribute(normal, start + i).applyMatrix3(rotation)
      normal.setXYZ(start + i, point.x, point.y, point.z)
    }
  }
  upload(pos, start, count)
  if (normal && originalNormals && !wire) upload(normal, start, count)
  return age < (wire ? 1.23 : f.duration + 0.71)
}

function fixtures(scene: T.Scene) {
  // A low stump and pale splinters or bent anchors mark where the upright
  // used to stand. Only allocate the small hardware batch after a real hit.
  const bits = new T.InstancedMesh(new T.CylinderGeometry(0.56, 1, 1, 7), new T.MeshLambertMaterial(), 1024)
  bits.name = 'Torn roots and fixings'
  bits.frustumCulled = false
  bits.castShadow = bits.receiveShadow = true
  scene.add(bits)
  function add(x: number, y: number, z: number, r: number, h: number, angle: number, lean: number, tint: number) {
    if (bits.count >= bits.instanceMatrix.count) return
    dummy.position.set(x, y, z)
    dummy.rotation.set(lean, angle, 0, 'YXZ')
    dummy.scale.set(r, h, r)
    dummy.updateMatrix()
    bits.setColorAt(bits.count, shade.setHex(tint))
    bits.setMatrixAt(bits.count++, dummy.matrix)
  }
  return (field: SceneryField, camera: T.Camera) => {
    bits.count = 0
    for (const f of field.broken.values()) {
      if (f.id.startsWith('lamp:') || (f.x - camera.position.x) ** 2 + (f.z - camera.position.z) ** 2 > 103 ** 2)
        continue
      const { x, z, kind } = f
      const tree = kind === 'tree'
      if (!tree && !['pole', 'sign', 'signal', 'bollard'].includes(kind)) continue
      add(x, f.floor + 0.101, z, tree ? 0.25 : 0.14, 0.2, 0, 0, tree ? 0x50321e : 0x5b5754)
      add(x, f.floor + 0.201, z, tree ? 0.157 : 0.085, 0.022, 0, 0, tree ? 0xe2ad64 : 0x302b26)
      for (let i = 0; i < (tree ? 7 : 3); i++) {
        const a = i * 2.39 + x,
          length = tree ? 0.028 + (i % 3) * 0.035 : 0.032
        const r = tree ? 0.138 : 0.076
        add(
          x + Math.sin(a) * r,
          f.floor + 0.185 + length * 0.64,
          z + Math.cos(a) * r,
          0.024,
          0.073 + length,
          a,
          0.34 + (i % 3) * 0.43,
          tree ? (i % 2 ? 0xa57444 : 0xe9b16c) : 0xab9678
        )
      }
    }
    bits.visible = bits.count > 0
    if (bits.visible) {
      bits.instanceMatrix.needsUpdate = true
      bits.instanceColor!.needsUpdate = true
    }
  }
}

export function fallingScenery(scene: T.Scene) {
  const index = new Map<string, Piece[]>()
  const changed = new Map<Piece, Moving>()
  const moving = new Set<Piece>()
  let previous: SceneryField | undefined,
    revision = -1,
    version = -1
  let stumps: ReturnType<typeof fixtures> | undefined
  let cx = Infinity,
    cz = Infinity
  function reset() {
    for (const [piece, m] of changed) restore(piece, m)
    moving.clear()
    changed.clear()
  }
  function reindex() {
    index.clear()
    scene.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      for (const span of propSpans.get(node) ?? []) {
        const piece: Piece = { mesh: node, ...span }
        for (const id of [span.id, ...(span.supports ?? [])]) {
          const list = index.get(id)
          if (list) list.push(piece)
          else index.set(id, [piece])
        }
      }
    })
    version = propVersion
  }
  return (field: SceneryField, time: number, camera: T.Camera) => {
    if (!field.broken.size && !previous) return
    const rebuild = version !== propVersion
    const dirty = previous !== field || revision !== field.revision || rebuild
    if (dirty) {
      if (previous !== field || rebuild) reset()
      if (rebuild) reindex()
      previous = field
      revision = field.revision
      for (const [piece, state] of changed) {
        if (field.broken.get(state.part.id) === state.part) continue
        restore(piece, state)
        changed.delete(piece)
        moving.delete(piece)
      }
      for (const [id, part] of field.broken) {
        for (const piece of index.get(id) ?? []) {
          if (changed.has(piece)) continue
          changed.set(piece, capture(piece, part))
          moving.add(piece)
        }
      }
    }
    for (const piece of moving) {
      const state = changed.get(piece)!
      if (!move(piece, state, Math.max(0, time - state.part.at))) moving.delete(piece)
    }
    if (dirty || (cx - camera.position.x) ** 2 + (cz - camera.position.z) ** 2 > 144) {
      cx = camera.position.x
      cz = camera.position.z
      stumps ??= fixtures(scene)
      stumps(field, camera)
    }
    if (!field.broken.size) previous = undefined
  }
}

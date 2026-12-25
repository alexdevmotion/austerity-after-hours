import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { writeFile, mkdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { NodeIO, Logger } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, resample, weld } from '@gltf-transform/functions'
import { nodeLibrary } from '../node-assets'
import { buildHuman, type Character } from '../../src/core/human'
import { morphedPositions, type MeshData } from '../../src/core/mesh'
import { exportGLB } from '../../src/export/glb'
import { cast, cuts } from './cast'
import { drape, hems, portrait } from './drape'
import { kit } from './kit'
import { makeAtlas } from './atlas'
import { motions } from './motions'

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const output = resolve(process.argv[2] || 'build/people')
await mkdir(output, { recursive: true })
const lib = await nodeLibrary()
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])

/** Sample diffuse occlusion on the dressed body at authoring time. */
function ambientOcclusion(
  p: Float32Array,
  n: Float32Array,
  indices: number[],
  surface: number[],
  samples: number
) {
  const out = new Float32Array(p.length / 3).fill(1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setIndex(indices)
  const bvh = new MeshBVH(g)
  const ray = new T.Ray(),
    normal = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    q = new T.Quaternion()
  const directions = Array.from({ length: samples }, (_, i) => {
    const y = (i + 0.5) / samples,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996323
    return new T.Vector3(r * Math.cos(a), y, r * Math.sin(a))
  })
  for (let i = 0; i < out.length; i++) {
    const k = i * 3
    if (surface[i * 2] < 0.1) continue
    normal.fromArray(n, k).normalize()
    q.setFromUnitVectors(up, normal)
    ray.origin.fromArray(p, k).addScaledVector(normal, 0.0027)
    let blocked = 0
    for (const v of directions) {
      ray.direction.copy(v).applyQuaternion(q)
      const hit = bvh.raycastFirst(ray, T.DoubleSide, 0, 0.19)
      if (hit) blocked += 1 - Math.sqrt(hit.distance / 0.19)
    }
    out[i] = Math.max(0.25, 1 - (1.11 * blocked) / samples)
  }
  return out
}

const key3 = (p: ArrayLike<number>, i: number) => [0, 1, 2].map((d) => Math.round(p[i * 3 + d] * 1e4)).join()

async function dressed(c: Character, body: MeshData) {
  const name = c.params.name
  const hero = name === 'Ilie',
    detail = hero || name === 'Mara'
  const original = c.mesh
  const follow = await drape(c, body, cuts[name])
  const lips = hems(original)
  portrait(original)
  // Spend the triangles where people look.
  lips.push(...original.groups[original.groups.length - 1].indices)
  // A brow or a moustache is a few hundred loose cards, each smaller than
  // that error. A full beard has enough of them to lose some.
  for (const g of original.groups)
    if (
      /^(Beard|Eyebrows)$/.test(original.materials[g.material].name) &&
      g.indices.length < 3 * (hero ? 6000 : 3600)
    )
      lips.push(...g.indices)
  const atlas = await makeAtlas(c, lib)
  const parts = kit(c)
  const pos = Array.from(morphedPositions(original)),
    norms = Array.from(original.normals)
  const uv = Array.from(original.uvs),
    weights = Array.from(original.weights!),
    joints = Array.from(original.joints!)
  const colors = new Array<number>(pos.length).fill(1),
    surface = new Array<number>(uv.length).fill(0)
  const triangles: number[] = [],
    occluders: number[] = []
  const tint = new T.Color()
  for (const g of original.groups) {
    const mat = original.materials[g.material]
    if (/Skin details|Boot shafts/.test(mat.name) || (name === 'Nicu' && mat.name.endsWith('lenses'))) continue
    // Nobody here has bellows pockets on the thigh.
    if (mat.name === 'Cargo pants' && g.indices.length < 900) continue
    const skin = /Skin|Mouth/.test(mat.name)
    const eyes = mat.name === 'Eyes'
    const hair = /Hair|Beard|Buzz|Eyebrows/.test(mat.name)
    const clothes =
      /Outfit|Overcoat|shirt|coat|trousers|Cargo|jacket|Tattered|Techwear|Reflective vest|Scrub|Biker/.test(
        mat.name
      )
    const moustache = hero && mat.name === 'Beard'
    if (moustache) {
      // The generator emits eight vertices per three-segment hair card.
      // Keep short, irregular tufts under the nose, clear of the lips.
      for (let j = 0; j < g.indices.length; j += 18) {
        if ((j / 18) % 3 === 1) continue
        const base = g.indices[j]
        const length = 0.21 + 0.24 * (0.5 + 0.5 * Math.sin(13 * base))
        for (let k = 0; k < 8; k++) {
          const root = base + Math.round(uv[(base + k) * 2])
          for (let d = 0; d < 3; d++) {
            const start = original.positions[3 * root + d]
            const coord = 3 * (base + k) + d
            pos[coord] = start + (pos[coord] - start) * length
          }
        }
        for (const idx of g.indices.slice(j, j + 18)) triangles.push(idx)
      }
    } else for (const idx of g.indices) triangles.push(idx)
    if (!eyes && !hair) for (const idx of g.indices) occluders.push(idx)
    for (const i of new Set(g.indices)) {
      const x = pos[i * 3],
        y = pos[i * 3 + 1] / c.height,
        z = pos[i * 3 + 2]
      const [a, b] = atlas.uv(mat.map, uv[i * 2], uv[i * 2 + 1])
      uv[i * 2] = a
      uv[i * 2 + 1] = b
      tint.set(mat.color)
      if (mat.name === 'Outfit') {
        const coat = y > 0.55
        const color =
          name === 'Ilie'
            ? coat
              ? '#a1afc5'
              : '#998976'
            : name === 'Worker'
              ? coat
                ? '#c9b9a2'
                : '#a9a599'
              : name === 'Ema'
                ? coat
                  ? '#ecc28a'
                  : '#928580'
                : name === 'Commuter'
                  ? coat
                    ? '#a89b7b'
                    : '#9e9794'
                  : name === 'Alex'
                    ? coat
                      ? '#a7c2d7'
                      : '#9a9392'
                    : '#b3b0a7'
        tint.multiply(new T.Color(color))
      } else if (moustache) {
        const salt = (i - g.indices[0]) >> 3
        tint.set(salt % 9 === 0 ? '#b4a094' : '#8d7e6a').multiplyScalar(0.93 + 0.19 * Math.sin(salt * 0.84))
      } else if (mat.name === 'Hair' && hero) {
        const temple =
          T.MathUtils.smoothstep(Math.abs(x), 0.043, 0.08) * (1 - T.MathUtils.smoothstep(y, 0.958, 1.008))
        const salt = 0.12 + 0.59 * temple + 0.12 * Math.sin(391 * x + 187 * z) * Math.sin(334 * y + 452 * z)
        tint.lerp(new T.Color('#c2b9ae'), salt)
        if (y > 0.956) pos[i * 3 + 1] += 0.0013 * Math.sin(191 * x + 58 * z)
      } else if (mat.name === 'Eyes') tint.multiplyScalar(0.78)
      if (clothes || mat.name === 'Shoes') {
        const dust = Math.max(0, 0.39 - y) * 1.47
        tint.lerp(new T.Color('#846650'), dust * 0.2)
      }
      if (skin && mat.name === 'Skin') {
        // Under jackets and trousers, reduce poke-through at compressed knees and elbows.
        const covered = (name === 'Inspector' || name === 'Mara' || name === 'Commuter') && y < 0.47
        if (covered) tint.multiply(new T.Color('#403c3d'))
      }
      if (skin && hero) tint.multiply(new T.Color('#f5e8e2'))
      const tintable = clothes && (y > 0.56 || /overcoat/i.test(mat.name)) ? 1 : 0
      surface[i * 2] = eyes ? 0.03 : hair ? 0.09 : skin ? 0.31 : mat.metalness > 0.3 ? 0.44 : 0.97
      surface[i * 2 + 1] = tintable
      tint.toArray(colors, 3 * i)
    }
  }
  const skull = c.rig!.bones.findIndex((b) => b.name === 'Head')
  for (const { geometry, color, joint, patch, removeInCar } of parts) {
    const count = pos.length / 3
    const { position, normal, uv: map } = geometry.attributes
    tint.set(color)
    for (let i = 0; i < position.count; i++) {
      const at = [position.getX(i), position.getY(i), position.getZ(i)] as const
      const pulled = joint === skull ? [0, 0, 0] : follow(...at)
      pos.push(...at.map((v, k) => v + pulled[k]))
      norms.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      uv.push(...atlas.uv(patch, map.getX(i), map.getY(i)))
      const wear =
        0.86 +
        0.095 * Math.sin(45 * position.getY(i) + 19 * position.getX(i)) +
        0.048 * Math.sin(33 * position.getZ(i) - 37 * position.getY(i))
      colors.push(tint.r * wear, tint.g * wear, tint.b * wear)
      surface.push(hero && joint === skull ? 0.09 : patch ? 0.085 : 0.95, removeInCar ? 0.5 : 0)
      weights.push(1, 0, 0, 0)
      joints.push(joint, 0, 0, 0)
    }
    for (const idx of geometry.index?.array || []) {
      triangles.push(count + idx)
      if (!patch && !(hero && joint === skull)) occluders.push(count + idx)
    }
  }
  const positions = Float32Array.from(pos),
    normals = Float32Array.from(norms)
  const shade = ambientOcclusion(positions, normals, occluders, surface, detail ? 18 : 9)
  colors.forEach((v, i) => {
    colors[i] = Math.min(1, v * shade[Math.floor(i / 3)])
  })
  const mesh: MeshData = {
    positions,
    normals,
    uvs: Float32Array.from(uv),
    weights: Float32Array.from(weights),
    joints: Uint16Array.from(joints),
    materials: [
      { name: 'Costume', color: '#ffffff', alpha: 'mask', metalness: 0, roughness: 0.92, doubleSided: true },
    ],
    groups: [
      {
        material: 0,
        indices: Uint32Array.from(triangles),
        polySizes: new Uint8Array(),
        polyIndices: new Uint32Array(),
      },
    ],
  }
  const clips = motions(c)
  if (original.morphs) {
    const shapes = original.morphs
    const keys = ['eyeBlinkLeft', 'eyeBlinkRight', 'jawOpen', 'mouthPress'].map((s) => shapes.names.indexOf(s))
    mesh.morphs = {
      names: ['blink', 'speak', 'tense'],
      defaults: [0, 0, 0],
      deltas: [[keys[0], keys[1]], [keys[2]], [keys[3]]].map((indices) => {
        const d = new Float32Array(pos.length)
        for (const i of indices) shapes.deltas[i].forEach((v, j) => (d[j] += v))
        return d
      }),
    }
    // Independent gaze offsets turn the eyeballs inside the eyelids. A sparse
    // delta is cheaper here than face skeletons on every citizen in the street.
    const glance = new Float32Array(pos.length),
      glanceUp = new Float32Array(pos.length)
    const eyes = original.groups.find((g) => original.materials[g.material].name === 'Eyes')!
    for (const sign of [-1, 1]) {
      const verts = Array.from(new Set(eyes.indices)).filter((i) => pos[3 * i] * sign > 0)
      const box = new T.Box3()
      const point = new T.Vector3(),
        centre = new T.Vector3()
      for (const i of verts) box.expandByPoint(point.fromArray(pos, 3 * i))
      box.getCenter(centre)
      for (const i of verts) {
        point.fromArray(pos, 3 * i).sub(centre)
        glance[3 * i] = point.z * 0.18
        glance[3 * i + 2] = -point.x * 0.18
        glanceUp[3 * i + 1] = point.z * 0.13
        glanceUp[3 * i + 2] = -point.y * 0.13
      }
    }
    const sway = new Float32Array(pos.length),
      settle = new Float32Array(pos.length),
      compress = new Float32Array(pos.length)
    // Secondary motion is a sparse shape. Keep pack straps and bangs pinned
    // while the loose equipment and the tip of Mara's ponytail lag her stride.
    for (let i = 0; i < pos.length / 3; i++) {
      const x = pos[i * 3],
        y = pos[i * 3 + 1],
        z = pos[i * 3 + 2]
      if (hero && surface[i * 2 + 1] === 0.5) {
        // The soft roll and gusset flatten against the ground during a fall.
        compress[i * 3 + 2] = Math.max(0, -z - 0.131 - 0.385 * (y - 1.05))
        const hanging = T.MathUtils.smoothstep(-z, 0.12, 0.27)
        const antenna = T.MathUtils.smoothstep(y, 1.36, 1.62) * Number(x > 0.18)
        sway[i * 3] = hanging * 0.012 + antenna * 0.043
        sway[i * 3 + 1] = hanging * x * 0.044
        settle[i * 3 + 1] = hanging * 0.011
        settle[i * 3 + 2] = hanging * 0.007
      } else if (!hero && surface[i * 2] === 0.09 && z < -0.041 && y > 1.3) {
        const loose = T.MathUtils.smoothstep(-z, 0.045, 0.112) * (1 - T.MathUtils.smoothstep(y, 1.32, 1.64))
        sway[i * 3] = loose * 0.101
        settle[i * 3 + 1] = loose * 0.058
        settle[i * 3 + 2] = -loose * 0.083
      }
    }
    mesh.morphs.names.push('glance', 'glanceUp', 'sway', 'settle')
    mesh.morphs.defaults.push(0, 0, 0, 0)
    mesh.morphs.deltas.push(glance, glanceUp, sway, settle)
    if (hero) {
      mesh.morphs.names.push('compress')
      mesh.morphs.defaults.push(0)
      mesh.morphs.deltas.push(compress)
    }
    for (const clip of clips) for (const f of clip.frames) delete f.morph
  }
  const raw = exportGLB(mesh, name, new Map(), c.rig, clips)
  const doc = await io.readBinary(raw)
  doc.setLogger(new Logger(Logger.Verbosity.WARN))
  const root = doc.getRoot()
  const prim = root.listMeshes()[0].listPrimitives()[0]
  for (const node of root.listNodes()) if (node.getName() === 'WeaponR') node.setName('RightGlove')
  function attr(name: string, type: 'VEC3' | 'VEC2', array: number[]) {
    const accessor = doc
      .createAccessor()
      .setType(type)
      .setArray(Float32Array.from(array))
      .setBuffer(root.listBuffers()[0])
    prim.setAttribute(name, accessor)
  }
  attr('COLOR_0', 'VEC3', colors)
  attr('TEXCOORD_1', 'VEC2', surface)
  doc.createExtension(EXTTextureWebP).setRequired(true)
  const tex = (bytes: Buffer) => doc.createTexture().setImage(bytes).setMimeType('image/webp')
  const material = prim.getMaterial()!
  material.setBaseColorTexture(tex(atlas.albedo)).setAlphaCutoff(0.32)
  if (atlas.bump) material.setNormalTexture(tex(atlas.bump)).setNormalScale(0.85)
  // Remove authoring handles, and prune tracks that never change the bind pose.
  for (const anim of root.listAnimations()) {
    for (const ch of anim.listChannels()) {
      const target = ch.getTargetNode()!,
        path = ch.getTargetPath()
      const samp = ch.getSampler()!,
        out = samp.getOutput()!,
        values = out.getArray()!
      const bind = path === 'rotation' ? target.getRotation() : target.getTranslation()
      const identity = values.every((v, i) => Math.abs(v - bind[i % bind.length]) < 0.000025)
      if (identity || target.getName() === 'WeaponR') {
        anim.removeChannel(ch)
        anim.removeSampler(samp)
        ch.dispose()
        samp.dispose()
      }
    }
  }
  await doc.transform(
    prune({ keepAttributes: true, keepLeaves: false }),
    resample({ tolerance: 0.00025 }),
    weld(),
    dedup()
  )
  const p = prim.getAttribute('POSITION')!.getArray() as Float32Array
  // The turned edge of a hem is thinner than the error the simplifier may make.
  const edges = new Set(lips.map((i) => key3(positions, i)))
  const lock = Uint8Array.from({ length: p.length / 3 }, (_, i) => Number(edges.has(key3(p, i))))
  const uvOut = prim.getAttribute('TEXCOORD_0')!.getArray() as Float32Array
  const norm = prim.getAttribute('NORMAL')!.getArray() as Float32Array
  const attrs = new Float32Array((p.length / 3) * 5)
  for (let i = 0; i < attrs.length / 5; i++)
    attrs.set([norm[3 * i], norm[3 * i + 1], norm[3 * i + 2], uvOut[2 * i], uvOut[2 * i + 1]], i * 5)
  const indices = Uint32Array.from(prim.getIndices()!.getArray()!)
  const keep = (n: number, far = false) =>
    MeshoptSimplifier.simplifyWithAttributes(
      indices,
      p,
      3,
      attrs,
      5,
      [0.007, 0.007, 0.007, 0.028, 0.028],
      far ? null : lock,
      Math.min(indices.length, 3 * n),
      far ? 0.095 : 0.006,
      far ? ['Permissive', 'Prune'] : ['Prune']
    )[0]
  const near = keep(hero ? 42000 : detail ? 34000 : 25000)
  prim.getIndices()!.setArray(Uint32Array.from(near))
  let distant = 0
  if (!hero) {
    const far = keep(3000, true)
    distant = far.length / 3
    const source = root.listNodes().find((n) => n.getMesh())!
    const lod = prim.clone().setIndices(prim.getIndices()!.clone().setArray(Uint32Array.from(far)))
    for (const target of lod.listTargets()) lod.removeTarget(target)
    const obj = doc
      .createNode('Distant')
      .setMesh(doc.createMesh('Distant').addPrimitive(lod))
      .setSkin(source.getSkin())
    root.listScenes()[0].addChild(obj)
  }
  await doc.transform(
    meshopt({
      encoder: MeshoptEncoder,
      level: 'high',
      quantizePosition: 15,
      quantizeTexcoord: 14,
      quantizeColor: 8,
    })
  )
  for (const mesh of root.listMeshes())
    for (const primitive of mesh.listPrimitives()) {
      const count = primitive.getAttribute('POSITION')!.getCount()
      for (const target of primitive.listTargets())
        for (const attr of target.listAttributes()) {
          if (attr.getCount() !== count) throw new Error(name + ' has corrupt shape keys')
        }
    }
  const result = await io.writeBinary(doc)
  await writeFile(join(output, name.toLowerCase() + '.glb'), result)
  console.log(
    name,
    near.length / 3,
    distant,
    Math.round(result.byteLength / 1024) + 'KB',
    Math.round(atlas.albedo.byteLength / 1024) + 'KB map'
  )
}
for (const cfg of cast)
  if (process.argv.length === 3 || process.argv.slice(3).includes(cfg.name)) {
    const ch = await buildHuman(lib, cfg)
    const nude = await buildHuman(lib, {
      ...cfg,
      ...{
        outfit: 'none',
        top: 'none',
        jacket: 'none',
        bottom: 'none',
        hat: 'none',
        shoes: 'none',
        carry: 'none',
      },
      ...{ hair: 'none', facialHair: 'none', accessories: [], faceShapes: false, underwear: false },
    })
    await dressed(ch, nude.mesh)
  }

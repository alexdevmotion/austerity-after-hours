import * as T from 'three'
import { fabric, panelRoots, stitchWeights } from './wardrobe.ts'
import { jacket } from './hero-coats.ts'
import { mountainKit, withoutRucksack } from './munte/index.ts'
import { highBoots } from './munte/boots.ts'
import { rust, denim } from './munte/nylon.ts'
import { palton, withoutCap } from './winter/palton.ts'
import { holiday, summer } from './summer/index.ts'
import type { WaterKit } from './summer/style.ts'
import { flannel, graphite } from './winter/wool.ts'

/** These are also the save-game ids. The courier wears the original kit. */
export type Wardrobe = 'courier' | 'cojoc' | 'salopeta' | 'trening' | 'tribuna' | 'palton' | 'vacanta' | 'munte'
export type Coat = Exclude<Wardrobe, 'courier' | 'vacanta'>

const swatches: Record<Coat, [number, number]> = {
  munte: [rust, denim],
  palton: [graphite, flannel],
  cojoc: [0xa16a3d, 0x4c4845],
  salopeta: [0x345d8b, 0x2a4669],
  trening: [0x116c75, 0x164254],
  tribuna: [0x48212a, 0x34445b],
}

const bodies = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
const sleeveless = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
const buttoned = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
const jackets = new Map<Coat, ReturnType<typeof jacket>>()
let workCoat: T.BufferGeometry | undefined
const dyes = new Map<Coat, T.MeshStandardMaterial>()

/** Reweight the two cut edges where the original trouser halves and the
 * sleeve meet. A sharp change between one bone and another folds a long
 * triangle out of the cloth when the wearer sits or reaches forward.
 * The loader calls this once, before the rig and its buffers are shared. */
export function settleSeams(mesh: T.SkinnedMesh) {
  fitLaces(mesh)
  const { position, uv1, skinIndex, skinWeight } = mesh.geometry.attributes
  const bone = (name: string) => mesh.skeleton.bones.findIndex((b) => b.name === name)
  const hip = bone('Hips'),
    left = bone('LeftUpLeg'),
    right = bone('RightUpLeg')
  const chest = bone('Spine2'),
    leftArm = bone('LeftArm'),
    rightArm = bone('RightArm')
  const smooth = T.MathUtils.smoothstep
  const byte = (value: number) => Math.round(value * 255) / 255
  for (let i = 0; i < position.count; i++) {
    if (uv1.getX(i) < 0.96) continue
    const x = position.getX(i),
      y = position.getY(i),
      a = Math.abs(x)
    if (a < 0.052 && y > -0.036 && y < 0.059) {
      const bend = 0.71 - 0.413 * smooth(y, -0.015, 0.057)
      const l = byte(bend * smooth(x, -0.046, 0.046)),
        r = byte(bend) - l
      skinIndex.setXYZW(i, hip, left, right, 0)
      skinWeight.setXYZW(i, 1 - l - r, l, r, 0)
    } else if (a > 0.208 && a < 0.305 && y > 0.372 && y < 0.564) {
      const w = byte(0.17 + 0.83 * smooth(a + 0.42 * (0.47 - y), 0.213, 0.272))
      skinIndex.setXYZW(i, chest, x > 0 ? leftArm : rightArm, 0, 0)
      skinWeight.setXYZW(i, 1 - w, w, 0, 0)
    }
  }
}

/** The baked walking boots have rigid eyelets, even where the upper
 * flexes on toe-off. Lace each shoe directly over the skinned leather.
 * The top of the original heel counter protrudes through the trousers. */
function fitLaces(mesh: T.SkinnedMesh) {
  const { geometry: g, skeleton } = mesh
  const { position, uv1, skinIndex, skinWeight } = g.attributes
  const index = g.index!,
    panel = panelRoots(g),
    remove = new Uint8Array(position.count)
  const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0))
  const hit = new T.Vector3(),
    bary = new T.Vector3()
  for (const side of ['Left', 'Right']) {
    const sign = side === 'Left' ? 1 : -1
    const bone = (suffix: string) => skeleton.bones.findIndex((b) => b.name === side + suffix)
    const foot = bone('Foot'),
      toe = bone('ToeBase')
    const ankle = new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[foot].clone().invert())
    const pieces = new Map<number, number[]>()
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== foot || Math.abs(uv1.getX(i) - 0.95) > 0.01) continue
      const id = panel[i]
      let piece = pieces.get(id)
      if (!piece) pieces.set(id, (piece = []))
      piece.push(i)
    }
    const upper: { a: T.Vector3; b: T.Vector3; c: T.Vector3; box: T.Box3; face: number }[] = []
    const vertices: number[] = []
    const v = (i: number) => new T.Vector3().fromBufferAttribute(position, index.getX(i))
    for (let i = 0; i < index.count; i += 3) {
      const n = index.getX(i),
        joint = skinIndex.getX(n)
      if ((joint !== foot && joint !== toe) || uv1.getX(n) < 0.96) continue
      const a = v(i),
        b = v(i + 1),
        c = v(i + 2)
      const box = new T.Box3().setFromPoints([a, b, c])
      if (box.max.y < ankle.y - 0.05 || box.max.z < ankle.z + 0.07 || box.min.z > ankle.z + 0.16) continue
      upper.push({ a, b, c, box, face: vertices.length })
      vertices.push(n, index.getX(i + 1), index.getX(i + 2))
    }
    for (const [id, piece] of pieces) {
      const depth = piece.map((i) => position.getZ(i) - ankle.z)
      const low = Math.min(...depth),
        high = Math.max(...depth)
      // Discard the heel, loose toe stitch and rigid tongue as whole panels.
      if (high < 0 || low > 0.092 || high - low > 0.039) {
        remove[id] = 1
        continue
      }
      for (const i of piece) {
        // The source laces descend 13 mm for each 16 mm eyelet spacing.
        // Retain the little arch of each crossing above that inclined plane.
        const dz = position.getZ(i) - ankle.z - 0.028
        const dx = position.getX(i) - ankle.x - (dz + 0.028) * 0.14 * sign
        const arch = position.getY(i) - ankle.y - 0.055 + dz * (13 / 16)
        const row = 0.076 + 0.88 * dz
        const x = ankle.x + (0.14 * row - 0.016) * sign + dx * 0.79,
          z = ankle.z + row
        ray.origin.set(x, ankle.y + 0.12, z)
        let level = ankle.y - 0.068,
          face = -1
        for (const t of upper) {
          const { a, b, c, box } = t
          if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z) continue
          if (!ray.intersectTriangle(a, b, c, false, hit) || hit.y <= level) continue
          level = hit.y
          face = t.face
          T.Triangle.getBarycoord(hit, a, b, c, bary)
        }
        if (face === -1) continue
        position.setXYZ(i, x, level - 0.0018 + 0.49 * arch, z)
        const weights = stitchWeights(mesh, vertices, face, bary)
        for (let j = 0; j < 4; j++) {
          skinIndex.setComponent(i, j, weights[j]?.[0] ?? 0)
          skinWeight.setComponent(i, j, weights[j]?.[1] ?? 0)
        }
      }
    }
  }
  g.setIndex(
    new T.BufferAttribute(
      index.array.filter((i) => !remove[panel[i]]),
      1
    )
  )
}

/** Keep the original trousers, sleeves, gloves, face and hair. Remove the
 * safari jacket and old hardware at their sewn seams, so a warm-up suit
 * can end at the waist and a winter coat can extend over the hips.
 * The replacement coats share one alternate index and cloth map. */
function recut(original: T.BufferGeometry) {
  const existing = bodies.get(original)
  if (existing) return existing
  const { position, uv1 } = original.attributes
  const panel = panelRoots(original)
  const n = position.count
  const top = new Float32Array(n).fill(-Infinity)
  const bottom = new Float32Array(n).fill(Infinity)
  const span = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const id = panel[i]
    const y = position.getY(i)
    top[id] = Math.max(y, top[id])
    bottom[id] = Math.min(y, bottom[id])
    span[id] = Math.max(span[id], Math.abs(position.getX(i)))
  }
  const map = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const type = uv1.getX(i),
      id = panel[i]
    let part = 0
    if (Math.abs(uv1.getY(i) - 0.5) < 0.15) part = -1
    else if (type > 0.94 && type < 0.96 && top[id] > -0.65)
      part = -1 // scarf and knee pads
    else if (type > 0.96) {
      if (top[id] > 0.45) part = span[id] > 0.43 ? 1 : -1
      else if (bottom[id] < -0.65) part = top[id] > 0.02 ? 2 : 3
      else if (span[id] < 0.32) part = -1 // outer pockets and tabs
    }
    map[i * 2] = type
    map[i * 2 + 1] = part
  }
  const g = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(original.attributes)) g.setAttribute(name, attr)
  g.morphAttributes = original.morphAttributes
  g.morphTargetsRelative = original.morphTargetsRelative
  g.setAttribute('uv1', new T.BufferAttribute(map, 2))
  const index = original.index!.array.filter((i) => map[i * 2 + 1] >= 0)
  g.setIndex(new T.BufferAttribute(index, 1))
  bodies.set(original, g)
  return g
}

/** Both outer shells supply their own continuous sleeves. A long coat also
 * stays shut above `waist`, where nobody sees the top of the trousers. */
function undercoat(body: T.BufferGeometry, waist = Infinity) {
  const cache = waist < Infinity ? buttoned : sleeveless
  const found = cache.get(body)
  if (found) return found
  const g = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(body.attributes)) g.setAttribute(name, attr)
  g.morphAttributes = body.morphAttributes
  g.morphTargetsRelative = body.morphTargetsRelative
  const { uv1, position } = body.attributes
  const index = body.index!.array
  const seen = (i: number) => uv1.getY(i) !== 1 && !(uv1.getY(i) === 2 && position.getY(i) > waist)
  g.setIndex(
    new T.BufferAttribute(
      index.filter((_, i) => {
        const t = i - (i % 3)
        return seen(index[t]) || seen(index[t + 1]) || seen(index[t + 2])
      }),
      1
    )
  )
  cache.set(body, g)
  return g
}

const pressed = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
/** Hair flattens under a flat cap. Leave out the hair and the scalp that
 * the crown covers. */
function underCap(mesh: T.SkinnedMesh) {
  const body = mesh.geometry
  const found = pressed.get(body)
  if (found) return found
  const { position, uv1 } = body.attributes
  const { bones, boneInverses } = mesh.skeleton
  const skull = boneInverses[bones.findIndex((b) => b.name === 'Head')]
  const v = new T.Vector3()
  const hidden = Uint8Array.from({ length: position.count }, (_, i) => {
    const part = uv1.getX(i)
    if (part < 0.075 || part > 0.36) return 0
    const { x, y } = v.fromBufferAttribute(position, i).applyMatrix4(skull)
    return Number(Math.abs(x) < 0.12 && y > (part < 0.149 ? 0.098 : 0.108))
  })
  const g = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(body.attributes)) g.setAttribute(name, attr)
  g.morphAttributes = body.morphAttributes
  g.morphTargetsRelative = body.morphTargetsRelative
  const index = body.index!.array
  g.setIndex(
    new T.BufferAttribute(
      index.filter((_, i) => {
        const t = i - (i % 3)
        return !(hidden[index[t]] || hidden[index[t + 1]] || hidden[index[t + 2]])
      }),
      1
    )
  )
  pressed.set(body, g)
  return g
}

/** Print the stripes in the bind pose. The sleeve follows two different
 * axes either side of the elbow, so the tape bends with the real fabric. */
function dye(source: T.MeshStandardMaterial, id: Coat) {
  const existing = dyes.get(id)
  if (existing) return existing
  const mat = source.clone()
  const [sleeves, trousers] = swatches[id]
  mat.onBeforeCompile = (shader, renderer) => {
    source.onBeforeCompile(shader, renderer)
    shader.uniforms.uWaxed.value = 0
    shader.uniforms.uSleeve = { value: new T.Color(sleeves) }
    shader.uniforms.uTrouser = { value: new T.Color(trousers) }
    shader.uniforms.uSport = { value: Number(id === 'trening') }
    shader.uniforms.uWinter = { value: id === 'palton' || id === 'munte' }
    shader.uniforms.uAlpine = { value: id === 'munte' }
    shader.fragmentShader =
      'uniform vec3 uSleeve, uTrouser; uniform float uSport; uniform bool uWinter,uAlpine;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        if (vFabric.y > .5) {
          vec3 q = vec3(abs(vBind.x),vBind.yz);
          vec3 cotton = vFabric.y < 1.5 ? uSleeve : uTrouser;
          if (vFabric.y > 2.5) cotton = mix(vec3(.052,.031,.023),vec3(.69,.634,.492),uSport);
          if (uWinter && vFabric.y > 2.5) {
            float toe = smoothstep(.081,.16,q.z) * smoothstep(-.918,-.89,q.y);
            float scuff = (.54 + .46*stain + .28*thread.r) * toe;
            cotton = mix(vec3(.037,.024,.021), vec3(.105,.066,.044), scuff);
            float close = 1.-smoothstep(2.6,5.1,vViewPosition.z);
            float rim = clamp(fwidth(q.z),.0008,.011);
            float cap = q.z-.099+.196*abs(q.x-.212);
            float seam = 1.-smoothstep(.0009,.002+rim,abs(cap));
            float stitch = 1.-smoothstep(.0004,.0014+rim,abs(cap-.004));
            float welt = 1.-smoothstep(.001,.0027+rim,abs(q.y+.907+.026*q.z));
            cotton *= 1.+close*(.58*welt-.65*seam+.72*stitch);
            if (uAlpine) {
              float outsole = q.y + .906 - .025*q.z;
              cotton *= (.98 + .37*smoothstep(-.89,-.825,q.y)) * mix(.2,1.,smoothstep(-.003,.003,outsole));
              cotton *= 1.+.32*(1.-smoothstep(.001,.0024+rim,abs(outsole-.005)))*close;
            }
            roughnessFactor = .54 + .18*thread.g;
          }
          if (uSport > .5 && vFabric.y < 2.5) {
            vec3 hinge = q - vec3(.392,.403,-.038);
            float sleeve = dot(hinge,vec3(.744,.665,0.));
            float side = q.x - .164 + .092*(q.y + .2);
            float elbow = smoothstep(-.05,.078,dot(hinge,vec3(.67,-.74,0.)));
            float arm = mix(hinge.z,dot(hinge,vec3(-.476,.531,.699)),elbow);
            float leg = q.z + .035 + abs(q.y+.37)*.032;
            float tape = abs(vFabric.y < 1.5 ? arm : leg);
            float facing = vFabric.y < 1.5 ? sleeve : side;
            float aa = clamp(fwidth(tape),.001,.018);
            float width = vFabric.y < 1.5 ? .031 : .018;
            vec3 band = mix(vec3(.82,.72,.54),vec3(.84,.116,.038),1.-smoothstep(.007-aa,.007+aa,tape));
            float mask = smoothstep(.015,.052,facing) * (1.-smoothstep(width-aa,width+aa,tape));
            if(vFabric.y < 1.5) mask *= smoothstep(-.242,-.195,dot(hinge,vec3(.67,-.74,0.)));
            cotton = mix(cotton,band,mask);
          }
          float value = dot(diffuseColor.rgb,vec3(.23,.66,.11));
          diffuseColor.rgb = cotton * clamp(.14 + 3.37*sqrt(value),.16,1.31);
        }
      `
      )
  }
  mat.customProgramCacheKey = () => 'Ilie · Unirea'
  dyes.set(id, mat)
  return mat
}

/** One skinned coat per actor, kept on the same bones through a quick
 * change. Reuse its buffers when returning to the same style later. */
export function fittingRoom(
  actor: T.Object3D,
  body: T.SkinnedMesh,
  original: T.BufferGeometry,
  base: T.MeshStandardMaterial,
  weave: T.Texture
) {
  let layer: T.SkinnedMesh | undefined
  let current: Wardrobe = 'courier'
  let water: WaterKit | undefined
  let bare = false
  return (
    id: Wardrobe,
    originalPose: T.BufferGeometry,
    seat: number,
    time: number,
    pace: number,
    bank: number,
    hardHat = false,
    kit?: WaterKit,
    stow = false,
    phase = 0
  ) => {
    const uncovered = id === 'munte' ? stow || seat > 0.17 || hardHat : id === 'palton' && hardHat
    if (id === 'courier') {
      body.geometry = originalPose
      body.material = base
      if (layer) layer.visible = false
    } else if (id !== current || bare !== uncovered || water !== kit) {
      if (id === 'vacanta') {
        body.geometry = summer(body, original)
        body.material = base
      } else {
        body.geometry = recut(original)
        if (id === 'palton' || id === 'munte')
          body.geometry = undercoat(body.geometry, id === 'palton' ? 0.143 : undefined)
        if (id === 'munte') body.geometry = highBoots(body.geometry)
        if (id === 'palton' && !uncovered) body.geometry = underCap(body)
        body.material = dye(base, id)
      }
      let geo: T.BufferGeometry
      if (id === 'vacanta') geo = holiday(body, undefined, 0, false, kit)
      else {
        const cached = jackets.get(id)
        geo =
          cached ??
          (id === 'palton'
            ? palton(body.skeleton)
            : id === 'munte'
              ? mountainKit(body.skeleton)
              : jacket(id, body.skeleton))
        if (!cached) jackets.set(id, geo)
      }
      if (uncovered) geo = id === 'munte' ? withoutRucksack(geo) : (workCoat ??= withoutCap(geo, body.skeleton))
      if (!layer) {
        layer = new T.SkinnedMesh(geo, fabric(weave))
        layer.bind(body.skeleton, body.bindMatrix)
        layer.boundingSphere = body.boundingSphere
        layer.castShadow = layer.receiveShadow = true
        actor.add(layer)
      }
      layer.geometry = geo
      layer.updateMorphTargets()
      layer.name = 'Unirea · ' + id
      layer.visible = true
    }
    if (layer?.visible && layer.morphTargetInfluences) {
      layer.morphTargetInfluences[0] = seat
      if (id === 'munte' && !uncovered) {
        const beat = phase * 2 * Math.PI
        const rate = Math.min(1, pace / 5.5)
        layer.morphTargetInfluences[1] = 0.044 * Math.sin(2.4 * time) - rate * Math.cos(beat * 2 - 0.61)
        layer.morphTargetInfluences[2] = rate * 0.76 * Math.sin(beat - 0.43) - bank
      } else if (id === 'tribuna' || id === 'palton') {
        const rate = Math.min(1, pace / 5)
        layer.morphTargetInfluences[1] =
          (1 - seat) * (rate * (0.77 + 0.22 * Math.sin(10 * time)) + 0.04 * (1 + Math.sin(3.2 * time)))
        layer.morphTargetInfluences[2] =
          (1 - seat) * (0.13 * Math.sin(time * 2.7) + rate * 0.32 * Math.sin(6 * time) - 2 * bank)
      }
    }
    current = id
    water = kit
    bare = uncovered
  }
}

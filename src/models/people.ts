import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { Forms, contact, glow } from './forms.ts'
import { Transfer } from '../motor.ts'
import { vehicleFor, doorSpace } from '../fleet.ts'
import type { Takeover } from '../takeover.ts'

type Role = 'ilie' | 'alex' | 'nicu' | 'builder' | 'citizen' | 'inspector'
export type PersonAction = {
  jump?: number
  immersion?: number
  punch?: number
  aim?: number
  /** Camera pitch in radians, positive down. */
  pitch?: number
  /** Velocity in Ilie's local frame, positive to the right and ahead in m/s. */
  strafe?: number
  forward?: number
  fire?: number
  down?: number
  seat?: number
  passenger?: boolean
  side?: number
  /** Standing is 0 and seated is 1, reversed on exit. Door yaw is signed radians. */
  doorPhase?: number
  doorAngle?: number
  vehicle?: number
  takeover?: Takeover | null
  driver?: T.Object3D
}
const files = import.meta.glob<string>('./people/*.glb', { eager: true, import: 'default', query: '?url' })
const cast = new Map<string, Pick<GLTF, 'scene' | 'animations'>>()
let loading: Promise<void> | undefined

/** Load once before constructing the city. Instances share textures, geometry and keyframes. */
export function preloadPeople(): Promise<void> {
  if (loading) return loading
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loading = Promise.all(
    Object.entries(files).map(async ([path, url]) => {
      const key = path.split('/').pop()!.replace('.glb', '')
      const asset = await loader.loadAsync(url)
      if (key === 'ilie') {
        // Keep the feet in the locomotion cycle while the hands aim or recoil.
        const lower = /^(Hips|((Left|Right)(UpLeg|Leg|Foot|Toe)))/
        const partial = (clip: T.AnimationClip, bottom: boolean) =>
          new T.AnimationClip(
            clip.name + (bottom ? ':legs' : ':body'),
            clip.duration,
            clip.tracks.filter((t) => lower.test(t.name) === bottom)
          )
        for (const clip of asset.animations.slice()) {
          if (['idle', 'walk', 'run', 'leap', 'signal'].includes(clip.name)) {
            asset.animations.push(partial(clip, false), partial(clip, true))
          }
        }
      }
      cast.set(key, { scene: asset.scene, animations: asset.animations })
    })
  )
    .then(() => {})
    .catch((error) => {
      loading = undefined
      throw error
    })
  return loading
}

// The atlas stores worn textile fibres. Sample a second, actor-space layer for
// grit across UV seams and for variations on the pack's webbing and hardware.
function grimeTexture() {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  let seed = 75223
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % size,
      y = Math.floor(i / 4 / size)
    data[i] = 255 * rand()
    data[i + 1] = 128 + (rand() - 0.5) * 112 + ((x + (y >> 1)) % 3 === 0 ? 50 : -25)
    data[i + 2] = rand() > 0.955 ? 255 : 0
    data[i + 3] = 255
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const dirt = grimeTexture()
const coats = [0xffedcc, 0xa9d2ec, 0xffb49e, 0x93afab, 0xecc88b, 0x898c9d, 0xc0ad9a, 0xfffaff]
const wardrobe = new WeakMap<T.Material, Map<number, T.MeshStandardMaterial>>()
function costume(source: T.MeshStandardMaterial, tone: number) {
  let variants = wardrobe.get(source)
  if (!variants) wardrobe.set(source, (variants = new Map()))
  const existing = variants.get(tone)
  if (existing) return existing
  const mat = source.clone()
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWeave = { value: dirt }
    shader.uniforms.uCoat = { value: new T.Color(tone) }
    const shared = 'varying vec2 vFabric; varying vec3 vBind;\n'
    shader.vertexShader =
      shared +
      '#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvFabric=uv1; vBind=position;'
      )
    shader.fragmentShader =
      shared +
      'uniform vec3 uCoat; uniform sampler2D uWeave;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float cloth = step(0.9, vFabric.x);
        float eyes = 1.0 - step(0.06, vFabric.x);
        float skin = step(0.27,vFabric.x) * (1.0 - step(0.36,vFabric.x));
        vec2 st = vBind.xy + vBind.z * vec2(.63,-.43);
        vec3 thread = texture2D(uWeave, st * 1.36).rgb;
        float stain = texture2D(uWeave, st * .092).r;
        float mud = smoothstep(.49,.98,stain) * cloth;
        diffuseColor.rgb *= mix(vec3(1.), uCoat, vFabric.y);
        diffuseColor.rgb *= 1. + cloth * ((thread.g-.5)*.57 + (thread.r-.5)*.27 - mud*.45);
        diffuseColor.rgb += vec3(.081,.056,.031) * cloth * (mud*.25 + thread.b * stain);
      `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(.74, .51, skin);
        roughnessFactor = mix(roughnessFactor, .23, eyes);
        roughnessFactor += cloth * (.03 + .21 * (thread.g - .5) - .16 * mud);
      `
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float edge = pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        float catchlight = pow(max(dot(normal,normalize(vec3(.18,.34,1.))),0.),108.);
        outgoingLight += vec3(.52,.54,.56) * catchlight * eyes;
        outgoingLight += diffuseColor.rgb * (.105 + .11 * skin);
        outgoingLight += vec3(.049,.061,.077) * edge * (.6 + .4 * cloth);
        #include <opaque_fragment>
      `
        )
  }
  variants.set(tone, mat)
  return mat
}

const ink = 0x242623,
  pewter = 0x767975,
  sun = 0xe59a43
function lastServer() {
  const f = new Forms()
  f.box(ink, 0, 0, 0, 0.48, 0.207, 0.348)
  for (const s of [-1, 1]) {
    f.box(pewter, s * 0.221, 0, 0, 0.032, 0.222, 0.357, 0.5)
    f.box(0x32353a, 0, s * 0.044, -0.177, 0.393, 0.078, 0.024)
    f.box(0x303435, s * 0.244, 0, -0.008, 0.025, 0.122, 0.06)
    f.rod(pewter, [s * 0.261, -0.057, -0.008], [s * 0.261, 0.057, -0.008], 0.008)
    for (const v of [-1, 1]) {
      f.rod(pewter, [s * 0.261, v * 0.057, -0.008], [s * 0.228, v * 0.057, -0.008], 0.008)
      f.rod(ink, [s * 0.223, v * 0.085, -0.178], [s * 0.223, v * 0.085, -0.184], 0.006)
    }
    for (let k = 0; k < 6; k++) f.box(0x393e3f, 0, s * 0.042, -0.1 + k * 0.041, 0.49, 0.053, 0.012)
    for (let k = 0; k < 14; k++) f.box(0x121414, -0.153 + k * 0.023, 0.105, -0.044, 0.014, 0.003, 0.13)
    for (let i = 0; i < 14; i++)
      f.box(i < 3 ? 0x58ffca : 0x070817, -0.168 + i * 0.025, s * 0.044, -0.191, 0.011, 0.046, 0.004, i < 3 ? 2 : 0)
    f.box(sun, s * 0.185, 0.109, 0, 0.013, 0.008, 0.337)
  }
  return f.mesh()
}

/** A pair of floating electric hoops around Ilie's signal glove. Local +Y follows the fingers. */
function induction(hand: T.Object3D) {
  const group = new T.Group()
  hand.add(group)
  const enamel = new T.MeshStandardMaterial({ color: 0x125ce1, roughness: 0.32, metalness: 0.54 })
  const light = new T.MeshBasicMaterial({ color: new T.Color(0x33dfff).multiplyScalar(2.4) })
  for (const [y, r] of [
    [0.038, 0.066],
    [0.137, 0.056],
  ]) {
    const hoop = new T.Mesh(new T.TorusGeometry(r, 0.009, 7, 24).rotateX(Math.PI / 2), enamel)
    const trace = new T.Mesh(new T.TorusGeometry(r + 0.009, 0.003, 5, 24).rotateX(Math.PI / 2), light)
    hoop.position.y = trace.position.y = y
    group.add(hoop, trace)
  }
  const rig = new Forms()
  // The field emitter sits above the knuckles, with a ceramic skin and
  // a charge indicator visible in the over-the-shoulder view.
  rig.box(0x0f223a, 0.049, 0.016, 0, 0.065, 0.185, 0.092, 0.17)
  rig.box(0x1756bd, 0.076, 0.027, 0, 0.028, 0.14, 0.085, 0.29)
  rig.box(0x102241, 0.091, 0.004, 0, 0.008, 0.087, 0.054)
  for (let i = 0; i < 5; i++) rig.box(0x57eaff, 0.096, -0.027 + i * 0.015, 0, 0.003, 0.009, 0.038, 1.9)
  for (const s of [-1, 1]) {
    rig.rod(0x134cab, [0.026, -0.036, s * 0.056], [0.03, 0.135, s * 0.048], 0.012, 8, 0.27)
    rig.rod(0x6ab8fa, [0.039, -0.041, s * 0.052], [0.041, 0.103, s * 0.048], 0.0035, 6, 1.41)
    rig.box(0xd78831, 0.072, 0.062, s * 0.044, 0.014, 0.021, 0.006)
  }
  const casework = rig.mesh()
  casework.castShadow = casework.receiveShadow = true
  group.add(casework)
  const emitter = new T.Object3D()
  emitter.position.y = 0.193
  const spark = new T.Mesh(new T.IcosahedronGeometry(0.019, 1), light)
  const halo = glow(emitter, 0x198cff, 0, 0, 0, 0.32, 0.32, 0.67)
  emitter.add(spark)
  group.add(emitter)
  return { group, emitter, spark, halo }
}

// Drop the pack and harness while driving. Only indices change, so the face
// morphs, skin weights, and all vertex buffers remain shared with the foot rig.
function seatedCostume(standing: T.BufferGeometry) {
  const seat = new T.BufferGeometry()
  for (const [k, v] of Object.entries(standing.attributes)) seat.setAttribute(k, v)
  seat.morphAttributes = standing.morphAttributes
  seat.morphTargetsRelative = standing.morphTargetsRelative
  const indices = standing.index!.array
  const category = standing.getAttribute('uv1')
  const visible = indices.filter((i) => Math.abs(category.getY(i) - 0.5) > 0.15)
  return seat.setIndex(new T.BufferAttribute(visible, 1))
}

// The authored skeleton faces +Z. Work in that frame to keep the shoulders
// level even when the actor is parented under a rotated world transform.
function pulseStance(actor: T.Object3D) {
  const bone = (name: string) => actor.getObjectByName(name)!.quaternion
  const hips = bone('Hips')
  const rest = hips.clone()
  const back = ['Spine', 'Spine1', 'Spine2'].map(bone)
  const neck = bone('Neck'),
    head = bone('Head')
  const left = bone('LeftShoulder'),
    right = bone('RightShoulder')
  const arm = ['RightArm', 'RightForeArm', 'RightHand'].map(bone)
  const joints = [hips, ...back, neck, head, left, right, ...arm]
  const sampled = joints.map((q) => q.clone())
  const x = new T.Vector3(1, 0, 0),
    y = new T.Vector3(0, 1, 0),
    z = new T.Vector3(0, 0, 1)
  const from = new T.Vector3(),
    to = new T.Vector3()
  const level = new T.Quaternion(),
    parent = new T.Quaternion(),
    chain = new T.Quaternion()
  const next = new T.Quaternion(),
    adjust = new T.Quaternion(),
    identity = new T.Quaternion()
  let posed = false

  function restore() {
    // The mixer deliberately skips unchanged tracks, e.g. a paused clock.
    if (!posed) return
    for (let i = 0; i < joints.length; i++) joints[i].copy(sampled[i])
    posed = false
  }
  function apply(weight: number, pitch: number, turn: number, lean: number, fire: number) {
    if (weight < 0.0001) return
    // Normalize only the working pose. Small errors in the compressed tracks
    // compound along the chain between the pelvis and the projecting hand.
    for (let i = 0; i < joints.length; i++) {
      sampled[i].copy(joints[i])
      joints[i].normalize()
    }
    posed = true

    // Turn the legs into lateral travel and share the counter-rotation
    // across the lumbar and thoracic joints. Keep the recorded weight shift.
    level
      .setFromAxisAngle(z, lean)
      .multiply(adjust.setFromAxisAngle(x, pitch * 0.35))
      .multiply(rest)
      .slerp(hips, 1 - weight)
    hips.premultiply(adjust.setFromAxisAngle(y, turn * weight))
    parent.copy(hips)
    chain.identity()
    for (let i = 0; i < back.length; i++) {
      chain.multiply(back[i])
      next
        .copy(hips)
        .slerp(level, (i + 1) / back.length)
        .multiply(chain)
      back[i].copy(parent).invert().multiply(next)
      parent.copy(next)
    }
    neck.premultiply(adjust.setFromAxisAngle(x, pitch * 0.26 * weight))
    head.premultiply(adjust.setFromAxisAngle(x, pitch * 0.32 * weight))

    // Rotate both shoulders together to retain the supporting hand's grip.
    // The cuff follows local +Y. Preserve the small upward kick of the pulse.
    next.copy(parent).multiply(right)
    for (const q of arm) next.multiply(q)
    from.copy(y).applyQuaternion(next).normalize()
    const elevation = pitch - fire * 0.16
    to.set(0, -Math.sin(elevation), Math.cos(elevation))
    adjust.setFromUnitVectors(from, to).slerp(identity, 1 - weight)
    next.copy(parent).invert().multiply(adjust).multiply(parent)
    left.premultiply(next)
    right.premultiply(next)
  }
  return { restore, apply }
}

// A two-link rig places arms and legs relative to the moving chassis during
// transfers, or keeps the hands above the waterline when crossing a channel.
function limbRig(actor: T.Object3D) {
  const path = [new Transfer(true, -1, []), new Transfer(true, 1, [])]
  const origin = { x: 0, z: 0, yaw: 0, style: 0 }
  const up = new T.Vector3(0, 1, 0)
  const point = new T.Vector3(),
    pole = new T.Vector3(),
    offset = new T.Vector3()
  const start = new T.Vector3(),
    delta = new T.Vector3(),
    elbow = new T.Vector3(),
    dir = new T.Vector3()
  const frame = new T.Quaternion(),
    world = new T.Quaternion(),
    rotation = new T.Quaternion()
  const foot = new T.Quaternion(),
    ankle = new T.Euler()
  const source = new Map<T.Object3D, T.Quaternion>()
  const bone = (name: string) => {
    const b = actor.getObjectByName(name)!
    source.set(b, b.quaternion.clone())
    return b
  }
  const spine = bone('Spine'),
    chest = bone('Spine2'),
    head = bone('Head')
  const limbs = ['Left', 'Right'].map((s) => ({
    arm: [bone(s + 'Arm'), bone(s + 'ForeArm'), bone(s + 'Hand')],
    leg: [bone(s + 'UpLeg'), bone(s + 'Leg'), bone(s + 'Foot')],
  }))
  // Reuse the courier's authored grip while his fingers hook the handle.
  const carry = T.AnimationClip.findByName(cast.get('ilie')!.animations, 'carry_idle')!
  const grip = ['Left', 'Right'].map((s) => {
    if (!actor.getObjectByName(s + 'HandIndex1')) return []
    return carry.tracks
      .filter(
        (track) =>
          track.name.startsWith(s + 'Hand') &&
          !track.name.startsWith(s + 'Hand.') &&
          track.name.endsWith('.quaternion')
      )
      .map((track) => ({
        joint: bone(track.name.split('.')[0]),
        target: new T.Quaternion().fromArray(track.values),
      }))
  })
  let posed = false
  function restore() {
    if (!posed) return
    for (const [b, q] of source) b.quaternion.copy(q)
    posed = false
  }
  // Solve the two links in the plane of the limb and its bend direction.
  // The centre of the palm is 78 mm forward of the wrist along local +Y.
  function solve([a, b, c]: T.Object3D[], weight: number, shoe: boolean) {
    if (weight <= 0) return
    start.copy(a.position)
    frame.identity()
    for (let n = a.parent!; n !== actor; n = n.parent!) {
      start.applyQuaternion(n.quaternion).add(n.position)
      frame.premultiply(n.quaternion)
    }
    const l = b.position.length(),
      r = c.position.length() + (shoe ? 0 : 0.078)
    delta.copy(point).sub(start)
    const d = clamp(delta.length(), Math.abs(l - r) + 0.003, l + r - 0.002)
    delta.normalize()
    const along = (l * l - r * r + d * d) / (2 * d)
    elbow.copy(pole).addScaledVector(delta, -pole.dot(delta)).normalize()
    elbow.multiplyScalar(Math.sqrt(Math.max(0, l * l - along * along))).addScaledVector(delta, along)
    delta.multiplyScalar(d).sub(elbow).normalize()
    function rotate(joint: T.Object3D, toward: T.Vector3) {
      world.copy(frame).multiply(joint.quaternion)
      dir.copy(up).applyQuaternion(world).normalize()
      world.premultiply(rotation.setFromUnitVectors(dir, toward))
      joint.quaternion.slerp(rotation.copy(frame).invert().multiply(world), weight)
      frame.copy(world)
    }
    rotate(a, elbow.normalize())
    rotate(b, delta)
    if (shoe) c.quaternion.slerp(frame.invert().multiply(foot), weight)
    else rotate(c, delta)
  }
  function capture() {
    for (const [b, q] of source) q.copy(b.quaternion)
    posed = true
  }
  function wade(weight: number, cycle: number, time: number, move: number) {
    capture()
    const stroke = Math.sin(cycle * 2 * Math.PI) * move
    spine.rotateX(weight * move * 0.08)
    head.rotateX(-weight * move * 0.07)
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      point.set(
        sign * (0.49 + 0.043 * Math.cos(cycle * 2 * Math.PI) * move),
        1.18 + sign * stroke * 0.071 + 0.027 * Math.sin(time * 2.7 + sign),
        0.26 + sign * stroke * 0.182
      )
      pole.set(sign * 0.46, -0.57, -0.8)
      solve(limbs[i].arm, weight, false)
    }
  }
  function apply(t: number, side: number, style: number, doorAngle?: number, passenger = false) {
    capture()
    const outside = side < 0 ? 0 : 1,
      inside = 1 - outside
    const transfer = path[outside]
    transfer.elapsed = t
    origin.style = style
    const p = transfer.pose(origin, passenger)
    const angle = doorAngle ?? transfer.opening * 1.152
    const v = vehicleFor(origin),
      stand = doorSpace(origin).stand
    const rise = (a: number, b: number) => smooth(t, a, b)
    const pull = rise(0, 0.085) * (1 - rise(0.32, 0.57))
    const fold = rise(0.21, 0.41) * (1 - rise(0.51, 0.76))
    const lean = v.heavy ? 0.17 * pull + 0.31 * fold : 0.44 * rise(0, 0.08) * (1 - rise(0.09, 0.22)) + 0.53 * fold
    actor.rotation.y = Math.PI - side * 0.58 * rise(0.1, 0.33) * (1 - rise(0.4, 0.74))
    actor.position.y -= (v.heavy ? 0.035 : 0.129) * pull + 0.026 * fold
    const hingeLean =
      0.23 * rise(0.103, 0.222) * (1 - rise(0.285, 0.42)) + 0.21 * rise(0.53, 0.69) * (1 - rise(0.77, 0.91))
    spine.rotateZ(side * hingeLean)
    spine.rotateX(lean * 0.66)
    chest.rotateX(lean * 0.34)
    chest.rotateY(-side * 0.43 * rise(0.055, 0.25) * (1 - rise(0.31, 0.55)))
    head.rotateX((v.heavy ? -0.15 : 0.28) * pull + 0.17 * fold)
    // Step around the longer truck door as it sweeps across the backpack.
    const sidestep = v.heavy ? rise(0.025, 0.164) : 0
    const clearance = -side * 0.535 * sidestep * (1 - rise(0.195, 0.36))
    actor.position.x = clearance
    offset.set(p.x + Math.cos(p.yaw) * clearance, p.y + actor.position.y, p.z - Math.sin(p.yaw) * clearance)
    const yaw = actor.rotation.y + p.yaw
    function target(x: number, y: number, z: number) {
      point.set(x, y, z).sub(offset).applyAxisAngle(up, -yaw).divide(actor.scale)
    }

    // Follow the exterior latch, round the trailing edge, then draw the
    // door shut with the pull on the interior trim.
    const corner = v.heavy ? rise(0.122, 0.192) : rise(0.189, 0.253)
    const regrip = v.heavy ? rise(0.201, 0.329) : rise(0.253, 0.405)
    const reach = rise(0, 0.075) * (1 - rise(side > 0 ? 0.672 : 0.826, side > 0 ? 0.937 : 0.987))
    const narrow = style === 7 || style === 11
    const hingeX = v.heavy ? (style === 9 ? 1.17 : 1.115) : style >= 11 ? v.w / 2 - 0.048 : narrow ? 0.701 : 0.81
    const hingeZ = v.seatZ - (v.heavy ? (style === 9 ? 0.65 : 0.605) : narrow ? 0.676 : 0.756)
    const x =
      side * T.MathUtils.lerp(v.heavy ? 0.023 : -0.016, -0.183, v.heavy ? rise(0.17, 0.238) : rise(0.235, 0.315))
    const z = v.doorWidth - 0.174 + 0.25 * corner - (v.doorWidth * 0.5 + 0.076) * regrip - 0.09 * rise(0.49, 0.69)
    const h =
      (v.heavy ? v.seatY + 0.54 : 0.808) - 0.116 * regrip + 0.07 * Math.sin((corner + regrip) * Math.PI * 0.5)
    target(
      hingeX * side + x * Math.cos(angle) + z * Math.sin(angle),
      h,
      hingeZ - x * Math.sin(angle) + z * Math.cos(angle)
    )
    pole.set(-side * 0.65, v.heavy ? -1.2 : -0.22, v.heavy ? -0.35 : -0.95)
    solve(limbs[outside].arm, reach, false)
    for (const { joint, target } of grip[outside])
      joint.quaternion.slerp(target, reach * (1 - 0.75 * (corner - regrip)))
    const brace = rise(0.33, 0.69)
    target(side * (v.seatX + 0.28 - 0.43 * brace), v.seatY + 1.01 - 0.064 * brace, v.seatZ - 0.1 - 0.315 * brace)
    pole.set(side * 0.91, -0.6, -0.54)
    solve(limbs[inside].arm, rise(0.25, 0.42) * (1 - rise(0.54, 0.75)), false)

    // On the trucks, plant each boot on the running board below the hinge
    // before swinging past the sill. The chassis pose supplies the body lift.
    for (let i = 0; i < 2; i++) {
      const lead = i === inside
      const lift = lead ? rise(0.27, 0.427) : rise(0.473, 0.653)
      const step = lead ? rise(0.298, 0.657) : rise(0.484, 0.753)
      const settle = lead ? rise(0.506, 0.718) : rise(0.6, 0.771)
      const travel = v.heavy ? step : lead ? rise(0.215, 0.612) : rise(0.29, 0.746)
      const board = v.heavy ? (lead ? rise(0.062, 0.251) : rise(0.214, 0.432)) : 0
      const height = (style === 9 ? 0.55 : 0.466) + (lead ? 0.274 : 0)
      const heel = lead ? 0 : 0.105 * Math.sin(sidestep * Math.PI)
      const y = 0.103 + heel + height * board * (1 - lift) + (v.seatY + 0.466) * lift - 0.072 * settle
      const pavement = T.MathUtils.lerp(stand + (lead ? -0.017 : 0.025), hingeX - 0.08, board)
      const pedal = v.seatX + (lead ? -0.184 : 0.181)
      const startZ = T.MathUtils.lerp(
        v.doorZ + (lead ? 0.18 : -0.12) - side * clearance * (lead ? 0.55 : 0.83),
        hingeZ + 0.178,
        board
      )
      const endZ = v.seatZ - (lead ? 0.71 : 0.66)
      const cross = side > 0 && !passenger ? 2 * v.seatX * rise(0.73, 1) : 0
      target(side * T.MathUtils.lerp(pavement, pedal, step) - cross, y, T.MathUtils.lerp(startZ, endZ, travel))
      pole.set(i === 0 ? 0.24 : -0.24, 0.46, 1)
      foot.setFromEuler(ankle.set(-1.147 + 0.18 * (lift - settle), (i === 0 ? 1 : -1) * 0.08, Math.PI, 'YXZ'))
      solve(limbs[i].leg, rise(0, 0.055) * (1 - rise(0.682, 0.801)), true)
    }
  }
  // Place feet in chassis space so the supporting boot stays put as the
  // hips rotate. X is measured out from the left sill, Z from the seat.
  function plant(pull: Takeover, i: number, x: number, y: number, z: number, weight: number) {
    const car = pull.car,
      v = vehicleFor(car)
    const c = Math.cos(car.yaw),
      s = Math.sin(car.yaw)
    x = -v.w / 2 - x
    z += v.seatZ
    point.set(car.x + c * x + s * z, y, car.z - s * x + c * z)
    actor.worldToLocal(point)
    const sign = i === 0 ? 1 : -1
    pole.set(sign * 0.27, 0.3, 1)
    foot.setFromEuler(ankle.set(-1.147, sign * 0.08, Math.PI, 'YXZ'))
    solve(limbs[i].leg, weight, true)
  }
  function dismount(pull: Takeover) {
    capture()
    const t = pull.phase,
      v = vehicleFor(pull.car)
    const rise = (a: number, b: number) => smooth(t, a, b)
    const duck = rise(0.04, 0.32) * (1 - rise(0.48, 0.74))
    const stumble = rise(0.53, 0.73) * (1 - rise(0.73, 1))
    const loose = rise(0.13, 0.37) * (1 - rise(0.79, 1))
    actor.rotation.y = Math.PI
    actor.position.y -= 0.09 * duck + 0.21 * stumble
    spine.rotateX(0.48 * duck + 0.45 * stumble)
    spine.rotateZ(-0.15 * stumble)
    chest.rotateX(0.28 * duck + 0.29 * stumble)
    chest.rotateY(0.35 * duck - 0.43 * stumble)
    head.rotateX(0.32 * duck - 0.23 * stumble)
    head.rotateY(0.49 * rise(0, 0.17) * (1 - rise(0.25, 0.55)))
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      // Hands leave the wheel, then open out for balance on landing.
      point.set(
        sign * (0.25 + 0.21 * stumble),
        0.8 + (0.32 + 0.12 * sign) * stumble,
        0.38 + 0.1 * sign * duck + 0.19 * stumble
      )
      pole.set(sign * 0.78, -0.74, -0.6)
      solve(limbs[i].arm, loose, false)
      const turn = rise(0.16 + 0.16 * i, 0.46 + 0.12 * i)
      const drop = rise(0.4 + 0.1 * i, 0.615 + 0.15 * i)
      const step = rise(0.69 + i * 0.1, 0.89 + i * 0.1)
      const board = v.heavy ? (pull.car.style === 9 ? 0.54 : 0.45) : 0.3
      const y = (v.seatY + 0.49) * (1 - turn) + (board + 0.1) * turn * (1 - drop) + 0.1 * drop
      const x = -0.41 + 0.52 * turn + (0.47 + sign * 0.15) * drop + 0.08 * step
      const z = -0.58 + (0.43 + 0.15 * sign) * turn + (0.53 + 0.12 * sign) * drop + 0.49 * step
      plant(pull, i, x, y + 0.144 * Math.sin(Math.PI * step), z, rise(0.09, 0.29) * (1 - rise(0.82, 1)))
    }
  }
  // Blend out of (and back into) the normal latch pose. Solving against
  // the driver's animated jacket accommodates every civilian's proportions.
  function grasp(pull: Takeover, driver: T.Object3D) {
    const t = pull.phase,
      v = vehicleFor(pull.car)
    const rise = (a: number, b: number) => smooth(t, a, b)
    const weight = rise(0, 0.145) * (1 - rise(0.77, 1))
    const reach = 1 - rise(0.35, 0.6)
    const bend = v.heavy ? 0.52 * reach : (0.85 - 0.76 * Math.max(0, v.seatY)) * reach
    actor.rotation.y += (Math.PI - actor.rotation.y) * weight
    actor.position.y += ((v.heavy ? -0.046 : -0.205) + 0.05 * (1 - reach) - actor.position.y) * weight
    function turn(joint: T.Object3D, x: number, y: number, z: number) {
      rotation.setFromEuler(ankle.set(x, y, z, 'YXZ')).premultiply(source.get(joint)!)
      joint.quaternion.slerp(rotation, weight)
    }
    turn(spine, 0.61 * bend, 0.06, 0.04)
    turn(chest, 0.47 * bend, 0.11, 0.065)
    turn(head, -0.3 * bend, -0.12, -0.084)
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      const hold = rise(0, 0.18 - 0.045 * i) * (1 - rise(0.58 + 0.078 * i, 0.82 + 0.078 * i))
      driver.getObjectByName('LeftArm')!.getWorldPosition(point)
      driver.getObjectByName('RightArm')!.getWorldPosition(offset)
      point.lerp(offset, i === 0 ? 0.51 : 0)
      actor.worldToLocal(point)
      point.z -= 0.085
      point.y -= i === 0 ? 0.027 : 0.069
      // Blend the palm path, keeping the elbow bent as the hand moves
      // between the door trim and the jacket.
      const palm = limbs[i].arm[2].localToWorld(offset.set(0, 0.078, 0))
      point.lerp(actor.worldToLocal(palm), 1 - hold)
      pole.set(sign * 0.79, -0.81, -0.49)
      solve(limbs[i].arm, Math.min(1, hold * 2.5), false)
      for (const { joint, target } of grip[i]) joint.quaternion.slerp(target, hold)
      const step = rise(0.17 + 0.13 * i, 0.43 + 0.12 * i)
      const back = rise(0.7 + 0.1 * i, 0.86 + 0.12 * i)
      const offsetX = v.heavy ? -0.07 : 0.41 + 0.11 * sign
      const pavement = 0.98 + 0.152 * sign
      const x = T.MathUtils.lerp(offsetX, pavement, step - back)
      const tread = v.heavy ? (pull.car.style === 9 ? 0.545 : 0.46) + 0.274 * i : 0
      const y =
        0.104 + (v.heavy ? 0.055 : 0.106) * Math.sin((step + back) * Math.PI) ** 2 + tread * (1 - step + back)
      const z = 0.11 - sign * 0.152 - (v.heavy ? 0.43 * (1 - step + back) : 0)
      plant(pull, i, x, y, z, weight)
    }
  }
  return { restore, apply, wade, dismount, grasp }
}

const extras = ['worker', 'ana', 'commuter', 'ema', 'anton', 'vera', 'doru']
const clamp = T.MathUtils.clamp
const smooth = T.MathUtils.smoothstep
const noAction: PersonAction = {}
export function makePerson(role: Role, seed = 0) {
  seed = Math.abs(Math.floor(seed))
  const hero = role === 'ilie'
  const mara = role === 'builder' && seed === 28
  const extra = (role === 'builder' || role === 'citizen') && !mara
  const key = mara ? 'mara' : extra ? extras[seed % extras.length] : role
  const asset = cast.get(key)
  if (!asset) throw new Error('Call preloadPeople() before making ' + key)
  const root = new T.Group()
  const actor = clone(asset.scene)
  const near = actor.children.find((o) => o instanceof T.SkinnedMesh && o.name !== 'Distant') as T.SkinnedMesh
  const standing = near.geometry
  const driver = hero ? seatedCostume(standing) : undefined
  const far = actor.getObjectByName('Distant') as T.SkinnedMesh | undefined
  const tone = extra ? coats[Math.floor(seed * 0.77) % coats.length] : 0xffffff
  near.material = costume(near.material as T.MeshStandardMaterial, tone)
  near.castShadow = near.receiveShadow = true
  near.boundingSphere = new T.Sphere(new T.Vector3(0, 0.8, 0), 1.72)
  if (far) {
    far.skeleton = near.skeleton
    far.receiveShadow = true
    far.material = near.material
    far.boundingSphere = near.boundingSphere
    const lod = new T.LOD().addLevel(near, 0).addLevel(far, 21, 0.14)
    actor.add(lod)
  }
  root.add(actor)
  actor.rotation.y = Math.PI
  if (extra || role === 'inspector') {
    const height = 0.954 + (seed % 11) * 0.009
    const width = role === 'inspector' ? 1.04 : 0.911 + (seed % 7) * 0.034
    actor.scale.set(width, height, width)
  }
  contact(root, 1.14, 0.86)
  const footprint = root.children[root.children.length - 1]
  const left = actor.getObjectByName('LeftHand')!
  const palmL = new T.Vector3(),
    palmR = new T.Vector3()
  const rack = hero ? lastServer() : undefined
  if (rack) {
    rack.castShadow = rack.receiveShadow = true
    rack.scale.x = 0.932
    root.add(rack)
  }
  const hand = actor.getObjectByName('RightHand')!
  const cuff = hero ? induction(hand) : undefined
  const stance = hero ? pulseStance(actor) : undefined
  let rig: ReturnType<typeof limbRig> | undefined
  const emitter = cuff?.emitter ?? hand
  const mixer = new T.AnimationMixer(actor)
  const actions = new Map<string, T.AnimationAction>()
  const prepare = (name: string) => {
    // Traffic drivers share Ilie's driving motion on their common skeleton.
    const source = name === 'drive_car' ? cast.get('ilie')! : asset
    const full = T.AnimationClip.findByName(source.animations, name)!
    // Crowd meshes bake the fingers into their palms. Bind just the joints
    // present on this driver's rig.
    const clip =
      source === asset
        ? full
        : new T.AnimationClip(
            name,
            full.duration,
            full.tracks.filter((track) => actor.getObjectByName(track.name.split('.')[0]))
          )
    const a = mixer.clipAction(clip)
    a.setLoop(T.LoopOnce, 1)
    a.clampWhenFinished = a.paused = true
    a.play()
    actions.set(name, a)
    return a
  }
  const play = (name: string, phase: number, weight: number, loop = false) => {
    if (weight < 0.0001) return
    const a = actions.get(name) || prepare(name)
    a.enabled = true
    const duration = a.getClip().duration
    a.time = loop ? phase % duration : clamp(phase, 0, 1) * duration
    a.setEffectiveWeight(weight)
  }
  const timer = (seed * 0.721) % 4.68
  let lastTime = 0,
    cycle = (seed * 0.34) % 1,
    move = 0,
    run = 0,
    turnLegs = 0
  function animate(
    time: number,
    speed: number,
    dance: boolean,
    carry: boolean,
    reaction = 0,
    action: PersonAction = noAction
  ) {
    const dt = clamp(time - lastTime, 0, 0.15)
    lastTime = time
    const stride = Math.abs(speed)
    const freq = stride < 2.4 || carry ? clamp(stride * 1.247, 1.15, 2.55) : clamp(stride * 0.747, 2.55, 4.25)
    const rate = 1 - Math.exp(-dt * 17)
    move += (smooth(stride, 0, 0.82) - move) * rate
    run += ((carry ? 0 : smooth(stride, 1.85, 3.55)) - run) * rate

    const { jump = 0, punch = 0, aim = 0, fire = 0, down = 0, seat = 0, side = -1 } = action
    const t = time + timer
    const fall = smooth(down, 0, 0.115)
    const sit = smooth(seat, 0, 1)
    const flinch = smooth(reaction, 0, 0.9)
    const air = hero ? Math.min(smooth(jump, 0, 0.14), 1 - smooth(jump, 0.8, 1)) : 0
    const strike = Math.min(smooth(punch, 0, 0.21), 1 - smooth(punch, 0.71, 1))
    const point = hero && (aim > 0.001 || fire > 0) ? clamp(Math.max(aim, fire * 0.95), 0, 1) : 0
    const lateral = action.strafe ?? 0
    const ahead = action.forward ?? 0
    const reverse = point > 0.5 && ahead < -0.2 - Math.abs(lateral) * 0.22
    // Backpedal on the same foot phase. A small dead zone keeps pure strafes
    // from reversing the stance in response to contact jitter.
    const heading = point && stride > 0.12 ? Math.atan2(reverse ? lateral : -lateral, Math.abs(ahead)) : 0
    turnLegs += (clamp(heading, -1.13, 1.13) - turnLegs) * rate
    const advance = 0.5 * dt * freq * move
    if (advance) cycle = (cycle + (reverse ? 1 - advance : advance)) % 1
    rig?.restore()
    stance?.restore()
    const talk = mara || role === 'alex' || role === 'nicu' ? smooth(Math.sin(t * 0.86), 0.24, 0.91) * 0.55 : 0
    for (const a of actions.values()) a.enabled = false
    let amount = 1
    play('knockdown', down, fall)
    amount *= 1 - fall
    play('drive_car', t, amount * sit, true)
    amount *= 1 - sit
    play('hit', 0.12 + (1 - reaction) * 0.64, amount * flinch)
    amount *= 1 - flinch
    const airborneAim = amount * air * point
    if (point) {
      play('leap:legs', jump, amount * air)
      play('leap:body', jump, amount * air - airborneAim)
    } else play('leap', jump, amount * air)
    amount *= 1 - air
    play('punch', punch, amount * strike)
    amount *= 1 - strike
    const signalWeight = amount * point + airborneAim
    if (dance && !point) {
      play(seed % 2 ? 'dance_groove' : 'dance_bounce', t, amount, true)
    } else if (hero && carry && !point) {
      play('carry_walk', cycle, amount * move)
      play('carry_idle', t, amount * (1 - move), true)
    } else {
      play('talk_gestures', t, amount * (1 - move) * talk, true)
      if (point) {
        play('signal:body', fire, signalWeight)
        play('signal:legs', fire, amount * point * (1 - move))
        play('idle:legs', t, amount * (1 - point) * (1 - move), true)
        play('walk:legs', cycle, amount * move * (1 - run))
        play('run:legs', cycle, amount * move * run)
      }
      const suffix = point ? ':body' : ''
      amount *= 1 - point
      play('idle' + suffix, t, amount * (1 - move) * (1 - talk), true)
      play('walk' + suffix, cycle, amount * move * (1 - run))
      play('run' + suffix, cycle, amount * move * run)
    }
    mixer.update(0)
    if (stance && signalWeight > 0) {
      const walking = move * (1 - air)
      const lean = walking * (0.028 * clamp(lateral, -2.36, 2.36) + 0.022 * Math.sin(cycle * 2 * Math.PI))
      stance.apply(signalWeight, clamp(action.pitch ?? 0, -0.97, 0.96), turnLegs * walking, lean, fire)
    }
    // Pivot through the door, then settle onto the seat.
    const turn = Math.sin(sit * Math.PI)
    actor.rotation.y = Math.PI + side * turn * 0.55
    actor.position.set(0, -turn * 0.07, 0)
    const phase = action.doorPhase
    if (phase !== undefined && phase > 0 && phase < 1 && !fall) {
      rig ??= limbRig(actor)
      rig.apply(phase, side, action.vehicle ?? 0, action.doorAngle, action.passenger)
      if (action.takeover?.phase && action.driver) rig.grasp(action.takeover, action.driver)
    } else if (action.takeover?.phase && !hero) {
      rig ??= limbRig(actor)
      rig.dismount(action.takeover)
    } else if (!carry && !point && (action.immersion ?? 0) > 0.4 && amount > 0) {
      rig ??= limbRig(actor)
      rig.wade(amount * smooth(action.immersion!, 0.4, 0.98), cycle, t, move)
    }
    footprint.visible = !air && sit < 0.7
    footprint.scale.set(1.14 + fall * 0.38, 1, 0.86 + fall * 1.4)
    if (near.morphTargetInfluences) {
      const face = near.morphTargetInfluences
      face[0] = Math.max(smooth(down, 0.32, 0.58), 1 - smooth(Math.abs((t % 4.17) - 2.8), 0.008, 0.105))
      face[1] = talk * Math.abs(Math.sin(t * 9.5)) * 0.26
      face[2] = Math.max(
        strike,
        flinch,
        point * 0.45,
        air * 0.66,
        0.74 * Math.sin((action.takeover?.phase ?? 0) * Math.PI)
      )
      const focus = (1 - move) * (1 - point) * (1 - fall)
      face[3] = focus * (0.41 * Math.tanh(5 * Math.sin(t * 0.81)) + 0.16 * Math.sin(1.7 * t))
      face[4] = focus * (0.16 * Math.sin(t * 1.52) - 0.19)
      const beat = cycle * Math.PI * 2
      const motion = move * (0.34 + 0.42 * run)
      face[5] = Math.sin(beat - 0.74) * motion + 0.09 * Math.sin(t * 1.8) + 0.3 * flinch
      face[6] = Math.cos(beat * 2 - 0.45) * motion + 0.38 * air + 0.42 * flinch
      if (hero) face[7] = smooth(down, 0.31, 0.51)
    }
    if (driver) near.geometry = seat > 0.55 ? driver : standing
    if (rack) {
      rack.visible = carry && !fall && seat <= 0.55
      if (rack.visible) {
        const stowed = point > 0 || strike > 0.08 || air > 0.04 || flinch > 0.15
        rack.rotation.y = stowed ? Math.PI : 0
        if (stowed) rack.position.set(0, 0.867, 0.246)
        else {
          // Follow the centre between the gloves through each planted step.
          const right = hand.localToWorld(palmR.set(0, 0.082, 0))
          const middle = left.localToWorld(palmL.set(0, 0.082, 0)).lerp(right, 0.5)
          rack.position.copy(root.worldToLocal(middle))
        }
      }
    }
    if (cuff) {
      cuff.group.visible = point > 0.12 && !fall && !sit
      cuff.spark.scale.setScalar(1 + 0.22 * Math.sin(6 * t) + fire * 1.7)
      cuff.halo.material.opacity = (0.6 + fire) * point
    }
  }
  animate(0, 0, false, false)
  return { root, animate, emitter }
}

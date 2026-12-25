import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { waterMeter } from './meter.ts'
import { inspector } from './militia/index.ts'
import { servicePistol, type DutyPose } from './militia/sidearm.ts'
import { induction } from './induction.ts'
import { StreetSpanner } from './spanner-motion.ts'
import { SignalGrip } from './signal-motion.ts'
import { HuntingGrip, brace, pull, type HuntingTool } from './hunting.ts'
import { Footwork } from './footwork.ts'
import { fitSoles, soleDepth } from './soles.ts'
import { soleShadow } from './sole-shadow.ts'
import { footing } from './footing.ts'
import { dissolve } from './bystander.ts'
import { counted } from '../downloads.ts'
import { ringGloves } from './gloves.ts'
import { boxerKit } from './boxing/index.ts'
import { bench, commuterClothes, controls, knobGrip, railGrip } from './commuters.ts'
import { resident, type Outfit, type Task, type Resident } from './residents.ts'
import { eyeAnchor, portraitColour, portraitFunctions } from './portrait.ts'
import { setPortraitQuality } from './portrait-quality.ts'
import { tailoring } from './tailoring.ts'
import { beardless, visageOf, withFace, type Visage } from './visage.ts'
import { blinkAt, relaxFace, speechAt } from './expressions.ts'
import { fabric, fitResident, wear } from './wardrobe.ts'
import { herringbone } from './winter/wool.ts'
import { loadFolds } from './winter/palton.ts'
import { groom, likeness, ribbing } from './ilie/index.ts'
import { liftParcel, luggage, type Cargo } from './munte/delivery.ts'
import { tiedHair } from './mara.ts'
import { groceries, queueBag } from './shopping.ts'
import { Gesture, GestureBlend } from './gestures.ts'
import { fittingRoom, settleSeams, type Wardrobe } from './unirea.ts'
import type { Weapon } from '../combat/arsenal.ts'
import type { VolleyAction } from './volley.ts'
import { swimEffort, inhale, type RowPose, type SwimPose } from './water-sports.ts'
import { volleyball } from './summer/play.ts'
import { sunbather } from './summer/towel.ts'
import { aquatic } from './summer/open-water.ts'
import { discoFloor, type DiscoStep } from './summer/disco.ts'
import { tucked } from './summer/skirt.ts'
import { holiday, tour, summer } from './summer/index.ts'
import { shoePitch } from './summer/canvas.ts'
import { Transfer } from '../motor.ts'
import { vanStyle, vehicleFor, doorSpace } from '../fleet.ts'
import type { Takeover } from '../takeover.ts'
import type { Choreography, Kit } from './legends/kit.ts'
import { layer, loadSwatches, repeat, setSurfaceQuality, surface, weave, type Layer } from './surface/index.ts'

type Role = 'ilie' | 'alex' | 'nicu' | 'builder' | 'citizen' | 'inspector'
export type { Outfit, Task, Wardrobe }
export type PersonAction = {
  /** Omit task for free movement. A supplied phase synchronises the hands
   * to a job, otherwise each resident performs a different part of a loop. */
  task?: Task
  taskPhase?: number
  /** The resident facing Ilie in the active conversation. */
  speaking?: boolean
  /** Listener's eye position in world metres, or the family camera for Tudor. */
  gaze?: { x: number; y: number; z: number }
  hardHat?: boolean
  /** Sheltered from the street wind. */
  indoors?: boolean
  wardrobe?: Wardrobe
  /** The simulation owns the root's height. For volleyball only, jump is
   * the normalized height for the leg pose, not the action phase. */
  volley?: VolleyAction
  volleyPhase?: number
  serving?: boolean
  swim?: SwimPose
  row?: RowPose
  disco?: DiscoStep
  /** Root centred at the towel surface. Head at −Z, feet at +Z. */
  towel?: boolean
  /** Progress from the towel pose to standing, facing the feet. */
  towelRise?: number
  beachKick?: { phase: number; reach: number }
  /** Replaces the gait, gestures and every other pose for this frame. */
  choreography?: Choreography
  cargo?: Cargo
  bag?: boolean
  plate?: boolean
  jump?: number
  immersion?: number
  punch?: number
  /** The strike, guard and dodge use normalized simulation phases. */
  fighting?: boolean
  ring?: boolean
  /** Body separation and the other corner's current guard. Omit seed when
   * Ilie is the opponent. Keep rig placement independent of draw order. */
  ringTarget?: { gap: number; guard: number; seed?: number }
  combo?: number
  heavy?: boolean
  /** Held in Ilie's right hand, including the third melee contact. */
  wrench?: boolean
  sidearm?: DutyPose
  signal?: boolean
  /** The signal pistol can be carried low or raised to the eye. */
  signalAim?: boolean
  /** Remaining fraction of the animated signal change. */
  signalReload?: number
  /** The bow or the bear spray. Raised by `signalAim`, like the pistol. */
  hunting?: HuntingTool
  /** 1 as an arrow leaves the string, 0 once the next one is nocked. */
  nock?: number
  riposte?: boolean
  guard?: number
  dodge?: number
  /** Dodge direction relative to the body, positive right and ahead. */
  dodgeSide?: number
  dodgeForward?: number
  landing?: number
  weapon?: Weapon
  /** Fraction of recharge time remaining. */
  recharge?: number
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
  /** Signed steering input, shared with the wheel animation. */
  steer?: number
  /** Root at floor height. The hero uses a .52 m bench, commuters a .455 m seat. */
  audience?: boolean
  clapping?: boolean
  /** A rider steadies against a vertical pole in the root's local frame. */
  rail?: { x: number; y: number; z: number }
  /** Sit at the subway cab controls. The chair's centre stays at the root. */
  operator?: boolean
  takeover?: Takeover | null
  driver?: T.Object3D
}
const files = import.meta.glob<string>('./people/*.glb', { eager: true, import: 'default', query: '?url' })
const cast = new Map<
  string,
  Pick<GLTF, 'scene' | 'animations'> & { height: number; material: T.MeshStandardMaterial }
>()
let loading: Promise<void> | undefined

/** Metres at which a citizen turns into the distant body. The close one has
 * half as many triangles again as it used to, so Performance swaps sooner. */
let portraitRange = 21
let crowd: WeakRef<T.LOD>[] = []

/** Call after preloadPeople and when the graphics preset changes. Only
 * Performance uses smaller maps. Originals stay available offline. */
export function setCastQuality(quality: number) {
  setSurfaceQuality(quality)
  const wanted = quality > 0 ? 21 : 16
  crowd = crowd.filter((ref) => {
    const far = ref.deref()?.levels[1]
    if (far) far.distance *= wanted / portraitRange
    return !!far
  })
  portraitRange = wanted
  for (const { material } of cast.values()) {
    setPortraitQuality(material.map, quality)
    setPortraitQuality(material.normalMap, quality)
  }
}

/** The cap hides the hair above Alex's temples, which left a loose scrap in front of each ear. */
function trimTemples(body: T.SkinnedMesh) {
  const { index, attributes } = body.geometry
  const { bones, boneInverses } = body.skeleton
  const head = boneInverses[bones.findIndex((b) => b.name === 'Head')]
  const p = new T.Vector3()
  const loose = (i: number) => {
    const part = attributes.uv1.getX(i)
    if (part < 0.075 || part > 0.149) return false
    p.fromBufferAttribute(attributes.position, i).applyMatrix4(head)
    return p.y < 0.041 && p.z > 0.012
  }
  const kept = Array.from(index!.array).filter((_, k, all) => !loose(all[k - (k % 3)]))
  body.geometry.setIndex(kept)
}

/** Load once before constructing the city. Instances share textures, geometry and keyframes. */
export function preloadPeople(): Promise<void> {
  if (loading) return loading
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loading = Promise.all([
    loadSwatches(),
    loadFolds(),
    ...Object.entries(files).map(async ([path, url]) => {
      const key = path.split('/').pop()!.replace('.glb', '')
      const asset = await counted(loader.loadAsync(url))
      const near = asset.scene.children.find(
        (part) => part instanceof T.SkinnedMesh && part.name !== 'Distant'
      ) as T.SkinnedMesh
      if (extras.includes(key)) relaxFace(near)
      if (key === 'alex') asset.scene.traverse((part) => part instanceof T.SkinnedMesh && trimTemples(part))
      if (key === 'ilie') {
        settleSeams(near)
        groom(near)
        // Keep the feet in the locomotion cycle while the hands aim or recoil.
        const lower = /^(Hips|((Left|Right)(UpLeg|Leg|Foot|Toe)))/
        const partial = (clip: T.AnimationClip, bottom: boolean) =>
          new T.AnimationClip(
            clip.name + (bottom ? ':legs' : ':body'),
            clip.duration,
            clip.tracks.filter((t) => lower.test(t.name) === bottom)
          )
        for (const clip of asset.animations.slice()) {
          if (['idle', 'walk', 'run', 'leap', 'signal', 'drive_car', 'carry_walk'].includes(clip.name)) {
            asset.animations.push(partial(clip, false), partial(clip, true))
          }
        }
      }
      const height = asset.scene.getObjectByName('Head')!.getWorldPosition(new T.Vector3()).y
      cast.set(key, {
        scene: asset.scene,
        animations: asset.animations,
        height,
        material: near.material as T.MeshStandardMaterial,
      })
    }),
  ])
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
    data[i + 3] = herringbone(x, y)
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
/** A shopper's place marker, with its bottom at zero and the broad side
 * facing local -Z. It can be placed before the actors have loaded. */
export const makeQueueBag = (seed = 0) => queueBag(dirt, seed)
/** What each body's coat and trousers are cut from. */
const woven: Record<string, [Layer, Layer]> = {
  ilie: ['cotton', 'denim'],
  mara: ['cotton', 'cotton'],
  alex: ['cotton', 'denim'],
  nicu: ['cotton', 'cotton'],
  inspector: ['cotton', 'cotton'],
  worker: ['cotton', 'cotton'],
  ana: ['tweed', 'cotton'],
  commuter: ['cotton', 'cotton'],
  ema: ['cotton', 'denim'],
  anton: ['tweed', 'denim'],
  vera: ['cotton', 'cotton'],
  doru: ['cotton', 'cotton'],
}
const coats = [0xffedcc, 0xa9d2ec, 0xffb49e, 0x93afab, 0xecc88b, 0x898c9d, 0xc0ad9a, 0xfffaff]
const wardrobe = new WeakMap<T.Material, Map<string, T.MeshStandardMaterial>>()
function costume(mesh: T.SkinnedMesh, tone: number, profile?: Resident, boxer = false, visage?: Visage) {
  const source = mesh.material as T.MeshStandardMaterial
  const tailored = !!profile
  let variants = wardrobe.get(source)
  if (!variants) wardrobe.set(source, (variants = new Map()))
  const swatch = [
    tone,
    tailored,
    boxer,
    visage && Object.values(visage).map((v) => (typeof v === 'number' ? v : 0)),
  ].join()
  const existing = variants.get(swatch)
  if (existing) return existing
  const mat = source.clone()
  const { bones, boneInverses } = mesh.skeleton
  const headFrame = boneInverses[bones.findIndex((b) => b.name === 'Head')]
  const courier = mesh.name === 'Ilie'
  const eye = eyeAnchor(mesh)
  // Shoes start a hand's breadth above the joint of the foot.
  const foot = boneInverses[bones.findIndex((b) => b.name === 'LeftFoot')].clone().invert()
  const ankle = new T.Vector3().setFromMatrixPosition(foot).applyMatrix4(headFrame).y + 0.02
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWeave = { value: dirt }
    shader.uniforms.uCoat = { value: new T.Color(tone) }
    shader.uniforms.uTailored = { value: Number(tailored) }
    const shopper = profile?.outfit === 'shopper' ? profile.key : undefined
    shader.uniforms.uStreetCut = { value: shopper === 'anton' ? 2 : shopper === 'ana' ? 1 : 0 }
    shader.uniforms.uIlie = { value: Number(courier) }
    // The other outfits dye the same mesh and switch this off.
    shader.uniforms.uWaxed = { value: Number(courier) }
    shader.uniforms.uSkull = { value: headFrame }
    shader.uniforms.uEye = { value: eye }
    const colour = courier
      ? 0x76513a
      : profile?.elder === 'village'
        ? 0x655039
        : profile?.key === 'ana'
          ? 0x47605b
          : profile?.key === 'anton'
            ? 0x62707b
            : 0x63432b
    const tudor = profile?.outfit === 'tata'
    shader.uniforms.uDye = { value: new T.Color(tudor ? 0x7d5739 : colour) }
    shader.uniforms.uHair = {
      value: new T.Color(
        tudor
          ? 0xbfb8aa
          : profile?.elder === 'apartment'
            ? 0x82705c
            : profile?.key === 'ana'
              ? 0x997552
              : profile?.key === 'ema'
                ? 0x533625
                : profile?.key === 'doru'
                  ? 0x694331
                  : 0x685649
      ),
    }
    shader.uniforms.uAge = {
      value: courier
        ? 0.437
        : tudor
          ? 0.966
          : profile?.elder === 'village'
            ? 1
            : profile?.elder
              ? 0.778
              : profile?.key === 'doru'
                ? 0.318
                : profile?.key === 'anton'
                  ? 0.418
                  : (visage?.years ?? 0),
    }
    const dyed = new T.Color(visage?.hair ?? 0)
    shader.uniforms.uLocks = { value: new T.Vector4(dyed.r, dyed.g, dyed.b, visage?.dyed ?? 0) }
    shader.uniforms.uFace = {
      value: new T.Vector3(visage?.tone ?? 1, visage?.flush ?? 0.5, visage?.stubble ?? 0),
    }
    const [upper, lower] = woven[mesh.name.toLowerCase()] ?? ['cotton', 'cotton']
    shader.uniforms.uWeft = { value: new T.Vector4(layer[upper], repeat[upper], layer[lower], repeat[lower]) }
    shader.uniforms.uAnkle = { value: ankle }
    surface(shader)
    const shared = 'varying vec2 vFabric; varying vec3 vBind; varying vec3 vHead;\n'
    shader.vertexShader =
      shared +
      'uniform mat4 uSkull;\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvFabric=uv1; vBind=position; vHead=(uSkull*vec4(position,1.)).xyz;'
      )
    shader.fragmentShader =
      shared +
      'uniform vec3 uCoat; uniform vec4 uWeft; uniform float uAnkle; uniform sampler2D uWeave; uniform float uTailored; uniform float uStreetCut; uniform float uIlie; uniform float uWaxed; uniform float uAge; uniform vec3 uEye; uniform vec3 uDye; uniform vec3 uHair; uniform vec4 uLocks; uniform vec3 uFace;\n' +
      portraitFunctions +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float cloth = step(0.9, vFabric.x);
        float eyes = 1.0 - step(0.06, vFabric.x);
        float skin = step(0.27,vFabric.x) * (1.0 - step(0.36,vFabric.x));
        bool bare = abs(vFabric.x-.59)<.008;
        bool hide = cloth>.5 && (vFabric.x<.96 || vFabric.y>2.5 || (vFabric.y<.5&&vHead.y<uAnkle));
        // One material a fragment, at the size of its own threads.
        vec2 weft = vFabric.y>.5&&vFabric.y<1.5 ? uWeft.xy : uWeft.zw;
        float press = weft.x==${layer.leather}. ? .5 : .8;
        if(hide) { weft=vec2(${weave('leather')}); press=.6; }
        if(skin>.5||bare) { weft=vec2(${weave('pores')}); press=.5; }
        if(vFabric.x>.075&&vFabric.x<.149) { weft=vec2(${weave('strands')}); press=.7; }
        Chart chart = unroll(vHead);
        vec3 relief = swatch(chart,weft.x,weft.y);
        vec2 slope = relief.xy*press*(1.-eyes);
        vec3 thread = vec3(clamp(relief.z*.5,0.,1.));
        vec2 st = vBind.xy + vBind.z * vec2(.63,-.43);
        float stain = texture2D(uWeave, st * .092).r;
        float mud = smoothstep(.49,.98,stain) * cloth;
        if(uFine&&cloth>.5&&!hide&&vViewPosition.z<9.) {
          vec3 crumple = swatch(chart,${weave('creases')});
          slope += crumple.xy*(weft.x<2. ? .16 : .34);
          diffuseColor.rgb *= mix(1.,crumple.z,.2);
        }
        float shade = dot(diffuseColor.rgb,vec3(.23,.66,.11));
        vec3 dyed = uCoat * clamp(.14 + 2.42*sqrt(shade), .1, 1.33);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb*uCoat,dyed,uTailored*.92), vFabric.y);
        diffuseColor.rgb *= 1. + cloth * ((thread.g-.5)*1.7 - mud*.12);
        if(uWaxed>.5) {
          if(abs(vFabric.x-.95)<.01 && abs(vFabric.y-.5)>.2 && vBind.y>.5) {
            // The scarf's ribs run around the neck.
            float turn=atan(vBind.x,vBind.z+.04)*.105;
            ${ribbing('vec2(vBind.y+.012*sin(turn*31.),turn)')}
            diffuseColor.rgb=vec3(.5,.02,.016)*knitted*clamp(.34+2.05*sqrt(shade),.3,1.2);
          } else if(vFabric.y>.75) {
            float wear=smoothstep(.5,.9,stain)*.5+.3*(thread.r-.5);
            vec3 waxed=mix(vec3(.034,.093,.099),vec3(.11,.17,.155),wear);
            diffuseColor.rgb=mix(diffuseColor.rgb,waxed*clamp(.16+3.1*sqrt(shade),.14,1.6),.84);
          }
        }
        ${tailoring}
        ${portraitColour}
        if(bare){
          diffuseColor.rgb=vec3(.477,.225,.133)*(.72+.98*sqrt(shade)+.1*(thread.r-.5));
          skin=1.;
        }
        if(skin>.5) diffuseColor.rgb=winterSkin(diffuseColor.rgb)*uFace.x*mix(vec3(.98,1.01,1.03),vec3(1.04,.985,.97),uFace.y);
      `
        )
        .replace(
          '#include <alphatest_fragment>',
          `
        // Baked hair cards end in single hairs instead of a cut edge.
        if(hair>.5) {
          // Brows are too narrow to lose as much of their edge.
          float fray = vHead.z>.06&&vHead.y<.07 ? .22 : .55;
          diffuseColor.a -= fray*(1.-relief.z)*(1.-smoothstep(2.,9.,vViewPosition.z));
          // The scalp shows between the first hairs above the forehead.
          float parting = smoothstep(0.,.04,vHead.z)*smoothstep(.055,.075,vHead.y);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.33,.2,.15),.7*parting*(1.-smoothstep(.32,.74,diffuseColor.a)));
        }
        #include <alphatest_fragment>`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor = hide ? .5 + .5*(thread.g-.5) : .9;
        if(skin>.5) roughnessFactor = .53 - .1*oily + .3*(.5-thread.g);
        if(eyes>.5) roughnessFactor = .07;
      `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        if(eyes>.5) slope=cornea;
        normal = emboss(normal,slope,chart);
        gFlesh = skin;
        gThin = skin*thin;
        gNap = cloth*(hide?0.:.8);
        gOpen = eyes>.5 ? lidded : 1.;
        if(hair>.5) {
          vec3 across, down;
          axes(normal,chart.dx,chart.dy,across,down);
          gHair = 1.;
          gStrand = normalize(down+relief.x*across*.8+vec3(0.,1e-5,0.));
          // The nape lies in the shade of the head. Brows and beards do not.
          gOpen = max(.35+.65*smoothstep(-.02,.09,vHead.y),smoothstep(.03,.07,vHead.z));
        }
      `
        )
  }
  variants.set(swatch, mat)
  return mat
}

// Drop the pack, harness and rigid knee pads for driving and work. Only indices change, so the face
// morphs, skin weights, and all vertex buffers remain shared with the foot rig.
function seatedCostume(standing: T.BufferGeometry) {
  const seat = new T.BufferGeometry()
  for (const [k, v] of Object.entries(standing.attributes)) seat.setAttribute(k, v)
  seat.morphAttributes = standing.morphAttributes
  seat.morphTargetsRelative = standing.morphTargetsRelative
  const indices = standing.index!.array
  const category = standing.getAttribute('uv1')
  const y = standing.getAttribute('position')
  const visible = indices.filter(
    (i) =>
      Math.abs(category.getY(i) - 0.5) > 0.15 &&
      !(Math.abs(category.getX(i) - 0.95) < 0.01 && y.getY(i) > -0.49 && y.getY(i) < -0.15)
  )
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
  const matrix = new T.Matrix4(),
    origin3 = new T.Vector3()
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
    neck = bone('Neck'),
    head = bone('Head')
  const limbs = ['Left', 'Right'].map((s) => ({
    arm: [bone(s + 'Arm'), bone(s + 'ForeArm'), bone(s + 'Hand')],
    leg: [bone(s + 'UpLeg'), bone(s + 'Leg'), bone(s + 'Foot')],
    toe: actor.getObjectByName(s + 'ToeBase')!,
  }))
  // The simplified crowd hands are rigid. Turn both palms upwards first,
  // then solve to the wrists with the fingertips supporting the parcel.
  const palms = [1, -1].map((s) => {
    const across = new T.Vector3(0, s, 0)
    const fingers = new T.Vector3(-s * 0.55, 0, 0.835).normalize()
    const thumb = new T.Vector3().crossVectors(across, fingers)
    return {
      fingers,
      turn: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, fingers, thumb)),
    }
  })
  const folded = [1, -1].map((s) => {
    const fingers = new T.Vector3(-s * 0.903, -0.286, 0.34).normalize()
    const across = new T.Vector3(0, 0, -s)
    across.addScaledVector(fingers, -fingers.dot(across)).normalize()
    const thumb = new T.Vector3().crossVectors(across, fingers)
    return {
      fingers,
      turn: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, fingers, thumb)),
    }
  })
  const outward = new T.Vector3(-0.263, 0.113, 0.958).normalize()
  const normal = new T.Vector3(-0.48, -0.88, 0)
  normal.addScaledVector(outward, -normal.dot(outward)).normalize()
  const inviting = {
    fingers: outward,
    turn: new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(normal, outward, new T.Vector3().crossVectors(normal, outward))
    ),
  }
  const finger = new T.Vector3(0.882, 0, 0.471).normalize()
  const reading = {
    fingers: finger,
    turn: new T.Quaternion()
      .setFromRotationMatrix(new T.Matrix4().makeBasis(up, finger, new T.Vector3().crossVectors(up, finger)))
      .multiply(new T.Quaternion().setFromAxisAngle(up, 0.655)),
  }
  const receiving = palms[1].turn.clone().multiply(new T.Quaternion().setFromAxisAngle(up, 0.471))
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
  function restore(time: number, swim?: SwimPose) {
    if (!posed) return
    water?.changeStroke(time, swim, source)
    for (const [b, q] of source) b.quaternion.copy(q)
    posed = false
  }
  // Solve the two links in the plane of the limb and its bend direction.
  // The centre of the palm is 78 mm forward of the wrist along local +Y.
  function solve([a, b, c]: T.Object3D[], weight: number, shoe: boolean, pad = 0, lift = 0) {
    if (weight <= 0) return
    start.copy(a.position)
    frame.identity()
    for (let n = a.parent!; n !== actor; n = n.parent!) {
      start.applyQuaternion(n.quaternion).add(n.position)
      frame.premultiply(n.quaternion)
    }
    const l = b.position.length(),
      r = c.position.length() + (shoe ? 0 : 0.078 + pad)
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
    else rotate(c, lift ? delta.lerp(up, lift).normalize() : delta)
  }
  function remember(name: string) {
    const b = actor.getObjectByName(name)!
    if (!source.has(b)) source.set(b, b.quaternion.clone())
    return b
  }
  function capture() {
    if (posed) return
    for (const [b, q] of source) q.copy(b.quaternion)
    posed = true
  }
  function perform(pose: Gesture, weight: number, cargo?: Cargo, air = 0) {
    capture()
    if (cargo) {
      // Sample the knee after foot planting and banking. The leading knee
      // swings considerably farther out on a sprint or a lateral step.
      const knee = limbs[0].leg[1]
      delta.copy(knee.position)
      for (let b = knee.parent!; b !== actor; b = b.parent!) delta.applyQuaternion(b.quaternion).add(b.position)
      liftParcel(pose, cargo, air, delta.x)
    }
    spine.rotateX(pose.pitch * weight)
    spine.rotateZ(pose.roll * weight)
    chest.rotateY(pose.twist * weight)
    const glance = pose.look * weight,
      nod = (pose.nod - pose.pitch * 0.46) * weight
    neck.rotateY(glance * 0.34)
    neck.rotateX(nod * 0.29)
    head.rotateY(glance * 0.66)
    head.rotateX(nod * 0.71)
    head.rotateZ(-pose.roll * 0.62 * weight)
    for (let i = 0; i < 2; i++) {
      const target = pose.hands[i]
      const blend = target.weight * weight
      if (blend <= 0.001) continue
      point.set(target.x, target.y, target.z)
      const notice = pose.attention
      if (notice)
        pole.set(
          i === 0 ? 0.68 - 0.29 * notice : -0.68 + 0.23 * notice,
          -0.72 - 0.36 * notice,
          -0.87 + 0.26 * notice
        )
      else pole.set(i === 0 ? 0.68 : -0.68, -0.72, -0.87)
      if (pose.wave && i === 1) {
        foot.setFromEuler(ankle.set(0.19, Math.PI / 2, pose.wave, 'ZXY'))
        point.sub(offset.set(0, 0.086, 0).applyQuaternion(foot))
        solve(limbs[i].arm, blend, true)
      } else if (pose.clasp) {
        foot.copy(rest[i])
        point.sub(offset.set(0, 0.086, 0).applyQuaternion(foot))
        solve(limbs[i].arm, blend, true)
      } else if (pose.presenting || pose.ledger || pose.inviting || pose.tucked === i) {
        const palm =
          pose.tucked === i
            ? folded[i]
            : pose.inviting
              ? inviting
              : pose.ledger && !pose.presenting && i === 1
                ? reading
                : palms[i]
        point.addScaledVector(palm.fingers, -0.086)
        foot.copy(pose.ledger && pose.presenting && i === 1 ? receiving : palm.turn)
        if (pose.tucked === i)
          for (let joint = chest; joint !== actor; joint = joint.parent!) {
            point.applyQuaternion(joint.quaternion).add(joint.position)
            foot.premultiply(joint.quaternion)
          }
        solve(limbs[i].arm, blend, true)
      } else {
        solve(limbs[i].arm, blend, false, 0, target.lift)
        if (i === 1 && pose.wrist) limbs[i].arm[2].rotateY(pose.wrist * blend)
      }
      for (const { joint, target: gripPose } of grip[i]) joint.quaternion.slerp(gripPose, target.grip * blend)
    }
  }
  /** Turn partway towards the listener. The eyes finish the turn, so a
   * nod or a quick sideways glance needn't drag the whole head with it. */
  function attend(gaze: PersonAction['gaze'], time: number, accent: number) {
    capture()
    const nod = 0.024 * Math.sin(4.41 * time) + 0.014 * Math.sin(8.67 * time) + 0.024 * accent
    head.rotateZ(0.029 * Math.sin(2.42 * time))
    head.rotateX(nod)
    if (!gaze) return
    const direction = () => {
      head.worldToLocal(point.set(gaze.x, gaze.y, gaze.z))
      point.y -= 0.034
      point.z -= 0.073
      return point.normalize()
    }
    const v = direction()
    if (v.z < 0.3) return
    const yaw = clamp(Math.atan2(v.x, v.z) * 0.81, -0.59, 0.59)
    const pitch = clamp(-Math.asin(v.y) * 0.71, -0.274, 0.274)
    head.rotateY(yaw)
    head.rotateX(pitch)
    return direction()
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
  const { anklePose, brake, plantIdle, travel } = footing(actor, limbs, { point, foot, pole, solve, capture })
  /** The low tennis shoes sit at another pitch than the street boots.
   * Level them at rest, retaining the toe roll and lifts in the dance. */
  function sand(soles: Float32Array[], still: number, dance: boolean, time: number, seed: number) {
    capture()
    if (dance) {
      const step = Math.sin(time * 6.28 + seed * 0.82)
      const look = Math.sin(time * 2.85 + seed * 0.37)
      chest.rotateZ(0.051 * step)
      neck.rotateY(0.12 * look)
      head.rotateX(0.046 * Math.sin(time * 12.56))
      head.rotateZ(-0.083 * step)
    }
    for (let i = 0; i < 2; i++) {
      const { leg, toe } = limbs[i]
      const sign = i === 0 ? 1 : -1
      anklePose(i)
      world.copy(foot).multiply(rotation.copy(leg[2].quaternion).invert())
      pole.copy(leg[2].position).applyQuaternion(world).negate()
      if (still > 0.001) {
        const yaw = ankle.setFromQuaternion(foot, 'YXZ').y
        foot.slerp(rotation.setFromEuler(ankle.set(shoePitch, yaw, Math.PI, 'YXZ')), still)
        pole.lerp(delta.set(sign * 0.2, 0.27, 1), still)
      }
      const low = soleDepth(soles[i], world, foot, frame.multiplyQuaternions(foot, toe.quaternion))
      const target = -low - 0.001 - actor.position.y / actor.scale.y
      if (still < 0.001 && point.y >= target) continue
      point.y = Math.max(target, T.MathUtils.lerp(point.y, target, still))
      solve(leg, 1, true)
    }
  }
  /** Bend into acceleration and turns above the planted foot. */
  function balance(gait: Footwork, speed: number, weight: number, soles: Float32Array[]) {
    capture()
    const bank = gait.bank * weight
    const pitch = (gait.pitch + 0.21 * gait.landing) * weight
    spine.rotateX(pitch * 0.79)
    chest.rotateX(pitch * 0.21)
    spine.rotateZ(bank * 0.75)
    chest.rotateZ(bank * 0.25)
    head.rotateZ(-bank * 0.74)
    head.rotateX(-pitch * 0.65)
    travel(gait, speed, weight, soles)
  }
  /** Keep soft elbows at rest. Lead a corner with the eyes and head,
   * while the shoulders carry the weight of the pack into the turn. */
  function courier(time: number, gait: Footwork, weight: number) {
    capture()
    const waiting = weight * (1 - smooth(gait.move, 0, 0.71))
    const breath = Math.sin(1.87 * time),
      shift = Math.sin(0.874 * time)
    const glance = smooth(Math.sin(time * 0.779), 0.38, 0.94)
    const turn = (0.18 * glance - 0.078 * shift) * waiting - 1.11 * gait.bank * weight
    spine.rotateZ(0.026 * shift * waiting)
    chest.rotateY(turn * 0.29)
    chest.rotateX((0.019 + 0.013 * breath) * waiting)
    neck.rotateY(turn * 0.37)
    head.rotateY(turn * 0.61)
    head.rotateX((0.039 * glance - 0.023 * breath - 0.024) * waiting)
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      if (waiting > 0.001) {
        point.set(sign * (0.239 + 0.014 * shift), 0.892 + 0.053 * sign * shift, 0.134 + 0.057 * sign * breath)
        pole.set(sign * 0.44, -0.58, -0.82)
        solve(limbs[i].arm, waiting * (0.52 - 0.101 * shift * sign), false)
      }
      const curl = weight * (0.137 + 0.053 * sign * breath + 0.484 * gait.run * gait.move)
      for (const { joint, target } of grip[i]) joint.quaternion.slerp(target, curl)
    }
  }
  // The wheel sits in a pitched plane. Start with the thumbs up and the
  // fingers pointing forwards, then rotate each grip around its column.
  const wheelPalm = new T.Quaternion(0, Math.SQRT1_2, Math.SQRT1_2, 0)
  let wheelTime = -1,
    steering = 0
  function drive(time: number, action: PersonAction, weight: number) {
    capture()
    origin.style = action.vehicle ?? 0
    const truck = vehicleFor(origin).heavy
    const dt = time - wheelTime
    const steer = clamp(action.steer ?? 0, -1, 1)
    if (dt < 0 || dt > 0.33 || wheelTime === -1) steering = steer
    else steering += (steer - steering) * (1 - Math.exp(-dt * (truck ? 7 : 9)))
    wheelTime = time
    // At full lock the rim slides through the lower hand. Keep each
    // forearm on its own side instead of crossing the two elbows.
    const wheel = (truck ? 2.15 : 1.72) * steering
    const travel = Math.abs(wheel)
    const turn =
      Math.sign(wheel) * (travel < 0.58 ? travel : 0.58 + 0.42 * (1 - Math.exp(-((travel - 0.58) / 0.42))))
    const tilt = truck ? 0.83 : 0.442,
      radius = 0.163 * (truck ? 1.303 : 1)
    const elevation = truck ? 0.863 : 0.899,
      depth = truck ? 0.39 : 0.365
    const cos = Math.cos(tilt),
      sin = Math.sin(tilt)
    const phase = action.doorPhase ?? 1
    // At the top of the larger, flatter truck wheel the driver brings
    // the shoulder forwards while keeping his eyes level with the road.
    const lean = truck ? 0.181 * smooth(Math.abs(turn), 0.16, 0.937) * weight : 0
    spine.rotateX(lean)
    spine.rotateZ(-0.048 * turn * weight)
    chest.rotateY(-(truck ? 0.226 : 0.093) * turn * weight)
    head.rotateX(-0.084 * weight - lean)
    head.rotateY(-0.144 * steer * weight)
    head.rotateZ(0.03 * turn * weight)
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      const outside = (action.side ?? -1) === -sign
      const reach = weight * smooth(phase, outside ? 0.912 : 0.798, outside ? 0.998 : 0.95)
      const angle = 0.373 + sign * turn + (truck ? 0 : 0.14 * smooth(-sign * turn, 0.45, 0.97))
      const top = radius * Math.sin(angle)
      foot.setFromEuler(ankle.set(tilt, 0, sign * angle, 'XYZ')).multiply(wheelPalm)
      point.set(sign * radius * Math.cos(angle), elevation + top * cos, depth + top * sin)
      point.sub(offset.set(sign * (truck ? 0.048 : 0.042), truck ? 0.054 : 0.056, -0.008).applyQuaternion(foot))
      pole.set(sign * 0.73, -1, -0.38)
      solve(limbs[i].arm, reach, true)
      for (const { joint, target } of grip[i]) joint.quaternion.slerp(target, (truck ? 0.36 : 0.28) * reach)
      // The lorry cab has a much deeper footwell than the saloon.
      anklePose(i)
      point.set(
        sign * (truck ? 0.155 : 0.158),
        truck ? 0.174 : 0.452,
        truck ? 0.474 + i * 0.034 : 0.64 + i * 0.043
      )
      pole.set(sign * (truck ? 0.21 : 0.253), 0.65, 0.42)
      solve(limbs[i].leg, weight, true)
    }
  }
  // One driver has two quite different seated poses. On a bench the
  // hands rest on the knees and the ankles are below them, off the pedals.
  const lapPalm = (angle: number, drop: number) =>
    [1, -1].map((sign) => {
      const fingers = new T.Vector3(-Math.sin(angle) * sign, -drop, Math.cos(angle)).normalize()
      const across = new T.Vector3(0, -sign, 0)
      across.addScaledVector(fingers, -across.dot(fingers)).normalize()
      const palm = new T.Matrix4().makeBasis(across, fingers, new T.Vector3().crossVectors(across, fingers))
      return new T.Quaternion().setFromRotationMatrix(palm)
    })
  const lap = lapPalm(0.124, 0.236),
    rest = lapPalm(0.883, 0.115),
    controller = lapPalm(-0.237, 0.378)
  const upright = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(new T.Vector3(-1, 0, 0), new T.Vector3(0, 0, 1), up)
  )
  const clapPalm = new T.Quaternion().setFromEuler(new T.Euler(0.58, Math.PI, 0, 'XYZ'))
  let openHands: { joint: T.Object3D; target: T.Quaternion }[] | undefined
  let benchTime = -1,
    applause = 0
  function watch(time: number, clapping: boolean) {
    capture()
    const dt = time - benchTime
    const target = Number(clapping)
    if (dt < 0 || dt > 0.33 || benchTime === -1) applause = target
    else applause += (target - applause) * (1 - Math.exp(-dt * 12))
    benchTime = time
    const lift = smooth(applause, 0, 1)
    const beat = 17.42 * time + 0.31 * Math.sin(time * 3.79)
    const width = 0.5 - 0.5 * Math.cos(beat)
    const delight = Math.sin(time * 3.13)
    const pitch = 0.184 + 0.019 * Math.sin(time * 2.7) - lift * (0.126 + 0.018 * Math.sin(beat))
    // On the 61 cm deep cushion the hips sit just forward of centre.
    // The thighs clear the brass lip as the boots settle on the floor.
    actor.position.set(0, 0.089, -0.087)
    spine.rotateX(pitch)
    chest.rotateY(0.042 * Math.sin(time * 1.83))
    head.rotateX(-pitch - 0.08 - 0.044 * Math.sin(time * 1.43) + lift * 0.041 * delight)
    head.rotateY(0.118 * Math.sin(time * 1.05))
    if (!openHands) {
      // The idle hands curl around an imaginary handle. Open the fingers
      // from their individual bind rotations before bringing the palms in.
      const { bones, boneInverses } = (actor.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh).skeleton
      const bind = new T.Matrix4(),
        axis = new T.Vector3(0, 0, 1)
      openHands = grip.flatMap((links, i) =>
        links.map(({ joint }) => {
          const index = bones.indexOf(joint as T.Bone)
          const parent = bones.indexOf(joint.parent as T.Bone)
          bind.copy(boneInverses[index]).invert().premultiply(boneInverses[parent])
          const pose = new T.Quaternion().setFromRotationMatrix(bind)
          if (joint.name.endsWith('1')) {
            const spread = joint.name.includes('Thumb') ? 0.51 : 0.19
            pose.premultiply(rotation.setFromAxisAngle(axis, i === 0 ? spread : -spread))
          }
          return { joint, target: pose }
        })
      )
    }
    for (const { joint, target } of openHands) joint.quaternion.slerp(target, 0.6 + 0.4 * lift)
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      point.set(sign * (0.156 + 0.026 * i), 0.081 - 0.003 * i - actor.position.y, 0.383 + 0.05 * i)
      pole.set(sign * 0.167, 0.46, 0.66)
      foot.setFromEuler(ankle.set(-1.147, sign * 0.091, Math.PI, 'YXZ'))
      solve(limbs[i].leg, 1, true)
      const palmHeight = 0.677 - 0.015 * i
      point.set(
        sign * T.MathUtils.lerp(0.17, 0.034 + 0.138 * width, lift),
        T.MathUtils.lerp(palmHeight, 1.036 + 0.039 * delight + 0.022 * Math.sin(beat) + 0.009 * sign, lift) -
          actor.position.y,
        T.MathUtils.lerp(0.364 + 0.028 * i, 0.408 + 0.014 * sign - 0.022 * width, lift)
      )
      foot.copy(lap[i]).slerp(clapPalm, lift)
      point.sub(offset.set(0, 0.086, 0).applyQuaternion(foot))
      pole.set(sign * 0.54, -0.74, -0.45)
      solve(limbs[i].arm, 1, true)
    }
  }
  /** A longitudinal train bench is shallower and lower than the circus
   * seats. Tuck both elbows, plant the shoes beneath the knees and let
   * the passengers look up from their laps at different times. */
  function commute(time: number, seed: number, key: string, profile?: Resident, operator = false) {
    capture()
    const side = seed % 2 ? -1 : 1
    const sway = 0.013 * Math.sin(2.17 * time) + 0.007 * Math.sin(4.18 * time)
    const glance = operator
      ? 0.46 + 0.156 * Math.sin(0.63 * time)
      : smooth(Math.sin(time * 0.627 + 0.292 * seed), -0.21, 0.79)
    const pitch = 0.079 + 0.057 * smooth(Math.sin(time * 0.437), -0.55, 0.74)
    const fit = bench[key]
    actor.position.set(0, 0.453 + (fit.hip - 0.534) * actor.scale.y, -fit.shift)
    spine.rotateX(pitch)
    chest.rotateZ(sway)
    chest.rotateY(side * (0.042 * glance - 0.018))
    head.rotateX(-pitch + 0.184 - 0.236 * glance + 0.014 * Math.sin(time * 1.35))
    head.rotateY(side * (0.31 * glance - (operator ? 0.14 : 0.037)) + 0.043 * Math.sin(1.37 * time))
    const together = seed % 3 === 0 && !profile?.elder
    const short = key === 'ana' && !profile?.elder
    const lapHeight = profile?.elder ? 0.123 : fit.palm + 0.27 * (actor.scale.y - 0.992)
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      point.set(
        sign * 0.125,
        fit.ankle - actor.position.y / actor.scale.y,
        (0.395 + 0.012 * sign * side - fit.shift) / actor.scale.z
      )
      pole.set(sign * 0.119, 0.46, 0.66)
      foot.setFromEuler(ankle.set(-1.147, sign * 0.081, Math.PI, 'YXZ'))
      solve(limbs[i].leg, 1, true)
      if (operator) {
        const [x, y, z] = controls[i]
        point.set(
          -x / actor.scale.x,
          (y - actor.position.y) / actor.scale.y,
          (-z + actor.position.z) / actor.scale.z
        )
        foot.copy(controller[i])
        point.sub(offset.set(sign * knobGrip.x, knobGrip.y, 0).applyQuaternion(foot))
        pole.set(sign * 0.45, -0.773, -0.39)
        solve(limbs[i].arm, 1, true)
        continue
      }
      const upper = together && sign === side
      const depth = together ? 0.252 + 0.009 * sign * side : short ? 0.264 : 0.293 + 0.009 * sign * side
      const clearance = short && side === -1 && i === 1 ? 0.01 : 0
      const y = lapHeight + (together ? (short ? 0.008 : -0.006) : 0) + (upper ? 0.057 : 0) + clearance
      point.set(
        sign * (together ? 0.039 : 0.129),
        0.534 + y - (together ? 0.005 : short ? 0.004 : 0.001) * sign * side,
        depth
      )
      foot.copy(together ? rest[i] : lap[i])
      point.sub(offset.set(0, 0.086, 0).applyQuaternion(foot))
      pole.set(sign * 0.258, -0.89, -0.39)
      solve(limbs[i].arm, 1, true)
    }
  }
  function holdRail(time: number, rail: NonNullable<PersonAction['rail']>) {
    capture()
    const i = rail.x > 0 ? 1 : 0,
      sign = i ? -1 : 1
    const turn = 0.019 * Math.sin(time * 1.72) + 0.013 * Math.sin(time * 2.9)
    chest.rotateZ(turn)
    head.rotateY(-sign * (0.141 + 0.18 * Math.sin(0.82 * time)))
    head.rotateX(0.046 * Math.sin(time * 1.414))
    point.set(
      (actor.position.x - rail.x) / actor.scale.x,
      (rail.y - actor.position.y) / actor.scale.y,
      (actor.position.z - rail.z) / actor.scale.z
    )
    const angle = Math.atan2(point.x - sign * 0.19, Math.max(0.086, point.z))
    foot.setFromAxisAngle(up, angle).multiply(upright)
    point.sub(offset.set(sign * railGrip.x, railGrip.y, 0).applyQuaternion(foot))
    pole.set(sign * 0.43, -0.93, -0.33)
    solve(limbs[i].arm, 1, true)
  }
  /** The authored punch supplies the base pose and finger curl. The
   * simulation owns the contact instant, even for a shortened counter. */
  function fight(
    gait: Footwork,
    action: PersonAction,
    time: number,
    boxing: number,
    aiming: number,
    recoil: number,
    soles: Float32Array[],
    wrench?: StreetSpanner
  ) {
    capture()
    const { punch = 0, heavy, combo = 1, guard = 0, dodge = 0, dodgeSide = 0 } = action
    const contact = heavy ? 0.52 : 0.43
    const reach =
      wrench?.recovery || smooth(punch, contact - 0.26, contact) * (1 - smooth(punch, contact + 0.04, 0.94))
    const load = smooth(punch, 0, contact - 0.23) * (1 - smooth(punch, contact - 0.23, contact))
    const jab = !heavy && combo === 1
    const hook = !heavy && combo === 2
    const overhand = action.ring && !heavy && combo === 3
    const kick = !action.ring && !wrench && !heavy && combo === 3
    const rival = action.ring && action.ringTarget
    const knee = kick ? smooth(punch, 0.025, 0.28) * (1 - smooth(punch, 0.61, 0.95)) : 0
    const arm = !wrench && (jab || overhand) ? 0 : 1
    const swing = arm ? 1 : -1
    const arc = Math.sin(Math.PI * smooth(punch, contact - 0.27, contact + 0.075))
    const slip = Math.sin(Math.PI * dodge)
    const breathe = Math.sin(time * 4.7)
    const bob = Math.sin(gait.cycle * Math.PI * 4)
    const level = boxing ? clamp(actor.worldToLocal(head.getWorldPosition(point)).y - 0.163, 1.22, 1.56) : 0
    const duck = (0.046 + guard * 0.062 + load * (heavy ? 0.143 : 0.047) + 0.168 * slip) * boxing
    // A shorter boxer has to take a bigger step to reach the same target.
    const step = rival
      ? Math.min(
          0.256,
          0.219 * smooth(rival.gap, 1.04, 1.45) +
            0.109 * (1 - smooth(level, 1.29, 1.465)) * smooth(rival.gap, 1.07, 1.25)
        )
      : 0
    // The wrist stays bent around the handle. Close the last hand-span
    // with his weight, especially when swinging across the left shoulder.
    const advance = wrench ? (wrench.back ? 0.231 : 0.176) : 0.108
    const drift = ((advance + step) * reach - 0.055 * recoil) * boxing
    const walk = 0.035 * gait.move * (1 - slip) * (boxing + aiming)
    const drop = duck + (0.011 * breathe + (wrench ? 0.014 : -0.016) * reach) * boxing + (1 + bob * 0.48) * walk
    actor.position.x += 0.114 * knee * boxing
    actor.position.y -= drop
    actor.position.z -= drift
    const turn = wrench
      ? wrench.path(
          -0.049,
          wrench.back ? 0.72 : wrench.heavy ? -0.81 : -0.428,
          wrench.back ? 0.19 : 0.555,
          wrench.back ? -0.48 : wrench.heavy ? 1.06 : 0.747,
          0.18
        )
      : swing * (reach * (hook ? 0.78 : 0.48) - load * 0.41)
    const twist = (turn + 0.05 * breathe) * boxing
    const lean =
      (0.065 + 0.11 * guard + 0.29 * slip + (kick ? -0.31 : heavy ? 0.2 : 0.115) * reach - 0.248 * recoil) * boxing
    const roll = (0.41 * dodgeSide * slip + swing * (0.14 * load - reach * 0.097)) * boxing
    spine.rotateX(lean)
    spine.rotateZ(roll)
    spine.rotateY(twist * 0.6)
    chest.rotateY(twist * 0.4)
    head.rotateY(-twist * 0.72 + 0.26 * recoil)
    head.rotateX(-lean * 0.62 - 0.205 * recoil)
    head.rotateZ(-roll * 0.63)
    const { cross, along } = gait
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      if (boxing > 0 && (!wrench || i === 0)) {
        const fire = !kick && arm === i ? reach : 0
        const draw = !kick && arm === i ? load : 0
        const wide = arm === i && hook ? arc : 0
        const high = overhand && arm === i ? Math.sin(Math.PI * smooth(punch, 0.06, contact + 0.045)) : 0
        const counterweight = knee * (i === 0 ? 1 : 0.33)
        point.set(
          sign *
            ((action.ring ? 0.17 : 0.151) -
              guard * 0.041 +
              0.16 * draw +
              0.269 * wide -
              fire * (hook ? 0.395 : 0.14) +
              counterweight * 0.29),
          level +
            0.031 * sign +
            0.062 * guard +
            (heavy ? 0.161 : overhand ? -0.164 : 0.013) * fire -
            (heavy ? 0.32 : 0.065) * draw -
            counterweight * 0.185 -
            recoil * (0.13 + sign * 0.033) +
            0.43 * high,
          0.295 +
            0.024 * sign +
            0.095 * slip -
            0.108 * draw +
            (hook ? 0.36 : 0.55) * fire +
            0.017 * breathe -
            counterweight * 0.33 -
            0.083 * recoil
        )
        if (wrench) {
          // The free hand stays outside the moving jaw and braces the
          // forearm at the end of a block.
          point.x += 0.062 * wrench.guard + (wrench.back ? 0.057 * wrench.load : 0.073 * wrench.pass)
          point.y -= 0.135 * wrench.guard + 0.107 * wrench.hit + 0.054 * wrench.pass
          point.z -= 0.092 * wrench.pass + 0.061 * wrench.hit
        }
        // The pad meets a raised glove or the opposing brow. Interpolate
        // only the final part of the arc, retaining the hook and wind-up.
        // Work from the opponent's bind height so either actor can draw first.
        if (rival && fire) {
          const { gap, seed } = rival
          const covered = clamp(rival.guard, 0, 1)
          const other = seed === undefined ? 'ilie' : extras[seed % extras.length]
          const brow = cast.get(other)!.height * (seed === undefined ? 1 : stature(seed)) - 0.07
          const x = sign * (0.012 + 0.096 * covered)
          const y = brow - (i ? 0.076 : 0.139) * covered
          const z = gap - 0.31 - (i ? 0.198 : 0.151) * covered
          const end = smooth(punch, contact - 0.178, contact) * (1 - smooth(punch, contact + 0.04, 0.888))
          offset.set(x / actor.scale.x, (y + drop) / actor.scale.y, Math.max(0.315, z - drift) / actor.scale.z)
          point.lerp(offset, end)
          point.z = Math.min(point.z, Math.max(0.33, offset.z))
        }
        pole.set(sign * (0.48 + wide), -0.97 + wide * 1.1, -0.56)
        solve(limbs[i].arm, smooth(boxing, 0.16, 0.98), false, rival ? 0.066 * fire : 0)
      }

      // Alternating support and recovery. Sweep along the signed velocity
      // so side steps and backpedals keep the chest facing the opponent.
      const phase = (gait.cycle + (i ? 0 : 0.5)) % 1
      const plant = phase < 0.5 ? 0.5 - phase * 2 : smooth(phase, 0.5, 1) - 0.5
      const lift = phase < 0.5 ? 0 : Math.sin((phase - 0.5) * 2 * Math.PI)
      const stride = 0.7 * gait.move * (1 - slip) * (1 - reach * 0.84)
      const lead =
        Math.abs(dodgeSide) > 0.32
          ? Math.sign(dodgeSide) === -sign
          : i === ((action.dodgeForward ?? -1) > 0 ? 0 : 1)
      const travel = lead ? 0.264 : -0.246
      const evade = Math.sin(Math.PI * smooth(dodge, lead ? 0 : 0.42, lead ? 0.58 : 1))
      const stepX = cross * plant * stride - dodgeSide * slip * travel
      const stepZ = along * plant * stride + (action.dodgeForward ?? -1) * slip * travel
      const kickLift = i === 0 ? knee : 0
      const extend = kick && i === 0 ? reach : 0
      // Plant the rear foot as the tool pulls his weight onto the front
      // leg. Moving it backwards too would straighten the knee too soon.
      const spread = wrench && i ? 0 : 0.067
      const pitch = !action.ring && action.wardrobe === 'vacanta' ? shoePitch : -1.147
      foot.setFromEuler(
        ankle.set(pitch + 0.13 * lift * stride - 0.72 * extend, sign * 0.16 + cross * 0.23, Math.PI, 'YXZ')
      )
      // The boxing boots have a higher heel. Keep the same deliberate
      // lift on a dodge or kick, measured from the sole of the worn pair.
      let ankleLevel = 0.106 + drop
      if (!action.ring && kickLift < 1) {
        const { leg, toe } = limbs[i]
        world.copy(leg[1].quaternion)
        for (let b = leg[1].parent!; b !== actor; b = b.parent!) world.premultiply(b.quaternion)
        const low = soleDepth(soles[i], world, foot, frame.multiplyQuaternions(foot, toe.quaternion))
        ankleLevel = T.MathUtils.lerp(-low - actor.position.y / actor.scale.y - 0.002, ankleLevel, kickLift)
      }
      point.set(
        sign * (0.196 + 0.056 * slip) + stepX + actor.position.x - 0.17 * kickLift,
        ankleLevel + 0.146 * lift * stride + 0.15 * evade + 0.49 * kickLift + 0.49 * extend,
        sign * (0.123 + spread * reach) + stepZ - drift + step * reach * (i ? 0.37 : 0.85) + 0.83 * extend
      )
      pole.set(sign * 0.31 + stepX * 0.3, 0.34, 1)
      solve(limbs[i].leg, Math.min(1, boxing + aiming), true)
    }
  }
  let court: ReturnType<typeof volleyball> | undefined
  let beat: ReturnType<typeof discoFloor> | undefined
  function disco(time: number, seed: number, step: DiscoStep, dress: boolean) {
    beat ??= discoFloor(actor, bone('Hips'), limbs, { point, foot, pole, solve }, dress)
    capture()
    beat(time, seed, step)
  }
  let water: ReturnType<typeof aquatic> | undefined
  function afloat(time: number, activity: SwimPose | RowPose) {
    if (!water) {
      bone('LeftShoulder')
      bone('RightShoulder')
      water = aquatic(actor, bone('Hips'), limbs, { point, foot, pole, solve })
    }
    const dry = posed ? water.remember(source) : undefined
    capture()
    if ('immersion' in activity) {
      water.swim(time, activity)
      const w = clamp(activity.immersion, 0, 1)
      if (w < 1) {
        if (dry) actor.position.lerp(dry.anchor, 1 - w)
        else actor.position.multiplyScalar(w)
        // The surf reaches the walker before he lifts his hands. Keep
        // lowering the body with the tide, then let the shoulders follow.
        const stroke = smooth(w, 0.237, 0.968)
        for (const [joint, start] of dry?.previous ?? source) joint.quaternion.slerp(start, 1 - stroke)
      }
      water.recover(time, w)
    } else {
      for (const hand of grip) for (const { joint, target } of hand) joint.quaternion.slerp(target, 0.853)
      water.row(time, activity)
    }
  }
  /** After planting the left shoe, take the right instep through the
   * lower half of the ball. Contact is a quarter of the way through. */
  function beachKick({ phase, reach }: NonNullable<PersonAction['beachKick']>, summer: boolean) {
    capture()
    const weight = smooth(phase, 0, 0.09) * (1 - smooth(phase, 0.43, 1))
    const strike = smooth(phase, 0.08, 0.25)
    const follow = smooth(phase, 0.25, 0.56)
    const lean = clamp(reach - 0.94, 0, 0.24) * strike * weight
    if (lean) {
      anklePose(0)
      actor.position.z -= lean
      actor.position.y -= lean * 0.2
      point.z -= lean / actor.scale.z
      point.y += (lean * 0.2) / actor.scale.y
      pole.set(0.18, 0.3, 1)
      solve(limbs[0].leg, smooth(lean, 0, 0.04), true)
    }
    const z = T.MathUtils.lerp(-0.2, clamp(reach - 0.41 - lean, 0.24, 0.62), strike) + 0.14 * follow
    point.set(-0.13 + 0.084 * strike, 0.2 + 0.072 * strike + 0.21 * follow + lean * 0.2, z)
    foot.setFromEuler(ankle.set((summer ? shoePitch : -1.147) - 0.24 * follow, 0.32, Math.PI, 'YXZ'))
    pole.set(-0.16, 0.41, 1)
    solve(limbs[1].leg, weight, true)
    spine.rotateZ(-0.14 * weight)
    chest.rotateY((0.18 - 0.31 * strike) * weight)
    head.rotateX(0.27 * weight)
  }
  function choreograph(run: Choreography, time: number, gait: Footwork) {
    capture()
    // Any joint may move here. Remember its sampled angle the first time.
    run({ actor, limbs, solver: { point, foot, pole, solve }, bone: remember, time, gait })
  }
  let restOnMat: ReturnType<typeof sunbather> | undefined
  function towel(time: number, seed: number, rise = 0) {
    restOnMat ??= sunbather(actor, bone('Hips'), limbs, { point, foot, pole, solve })
    capture()
    restOnMat(time, seed)
    if (rise) {
      const t = smooth(rise, 0, 1)
      actor.position.multiplyScalar(1 - t)
      for (const [b, q] of source) b.quaternion.slerp(q, t)
    }
  }
  function volley(
    action: VolleyAction,
    phase: number,
    jump: number,
    time: number,
    gait: Footwork,
    serving?: boolean
  ) {
    if (!court) {
      bone('LeftShoulder')
      bone('RightShoulder')
      court = volleyball(actor, limbs, { point, foot, pole, solve })
    }
    capture()
    court(action, phase, jump, time, gait, serving)
  }
  function wield(wrench: StreetSpanner, gait: Footwork, time: number, stance: number, dodge: number) {
    capture()
    wrench.arm(time, gait, stance, dodge)
    point.copy(wrench.place)
    foot.copy(wrench.wrist)
    pole.copy(wrench.pole)
    solve(limbs[1].arm, 1, true)
    wrench.flex(limbs[1].arm[2].quaternion)
    wrench.close()
  }
  function armed(gun: ReturnType<typeof servicePistol>, pose: DutyPose, gait: Footwork, t: number) {
    capture()
    const { raise, kick, pitch, flash } = pose
    const low = 1 - raise
    const step = gait.move * Math.sin(gait.cycle * Math.PI * 2)
    const level = 1.46 - 0.49 * Math.sin(pitch) + 0.046 * kick + 0.006 * Math.sin(t * 3)
    const reach = 0.49 * Math.cos(pitch) - 0.056 * kick
    spine.rotateX(0.095 * raise)
    head.rotateX((pitch - 0.041 * kick) * raise)
    gun.flash.visible = flash > 0
    gun.flash.material.opacity = flash
    // The closed crowd hands have a single rigid joint. Solve the right
    // wrist to the grip first, then bring the left in below the frame.
    point.set(
      -0.3 * low - 0.064 * raise,
      (0.984 + 0.054 * step) * low + level * raise,
      (0.181 + 0.059 * step) * low + reach * raise
    )
    foot.setFromEuler(
      ankle.set((-0.861 + 0.127 * step) * low - pitch * raise + kick * 0.24, Math.PI, 0.091 * low, 'YXZ')
    )
    foot.multiply(gun.inverse)
    pole.set(-0.66, -0.91, -0.34)
    solve(limbs[1].arm, 1, true)
    point.set(0.05, level - 0.035, reach - 0.006)
    foot.setFromEuler(ankle.set(-1.32 - pitch + 0.17 * kick, Math.PI - 0.46, 0.084, 'YXZ'))
    pole.set(0.74, -0.89, -0.38)
    solve(limbs[0].arm, raise, true)
  }
  function signal(pistol: SignalGrip, gait: Footwork, time: number, look: number) {
    capture()
    pistol.street(time, gait, look)
    const { focus, handling, support, kick } = pistol
    head.rotateX(0.39 * handling - 0.058 * kick)
    neck.rotateX(0.11 * handling)
    chest.rotateY(-0.154 * handling)
    point.copy(pistol.place)
    foot.copy(pistol.wrist)
    pole.set(-0.71, -0.83, -0.48 - 0.51 * handling)
    solve(limbs[1].arm, 1, true)
    pistol.close!()
    // Let the left arm swing freely at a walk. At the sight it rests at
    // the ribs, leaving a clear path for the hand on the return stroke.
    const raised = Math.max(focus, handling, support)
    if (!raised) return
    point.set(0.113, 1.161 + 0.014 * Math.sin(2.83 * time), 0.28)
    foot.setFromEuler(ankle.set(-1.51, Math.PI - 0.993, 0.06, 'YXZ'))
    if (support) {
      point.lerp(pistol.left, support)
      foot.slerp(pistol.palm, support)
    }
    pole.set(0.693, -0.94, -0.35)
    solve(limbs[0].arm, raised, true)
    pistol.pinch!(raised * (0.6 + (0.39 - pistol.relax) * support))
  }
  const reachL = new T.Vector3(),
    reachR = new T.Vector3()
  /** Turn side-on to the target, string to the cheek. At a walk the bow
   * hangs from the left hand and the can rides beside the right hip. */
  function hunt(kit: HuntingGrip, gait: Footwork, time: number, look: number) {
    capture()
    const { focus, drawn, kick, tool, bow, can } = kit
    const pitch = clamp(look, -0.95, 0.95)
    const c = Math.cos(pitch),
      s = -Math.sin(pitch)
    const step = gait.move * Math.sin(gait.cycle * Math.PI * 2 - 0.59)
    const breathe = 0.005 * Math.sin(time * 2.7)
    const palm = (i: number, out: T.Vector3) =>
      actor.worldToLocal(limbs[i].arm[2].localToWorld(out.set(0, 0.082, 0)))
    if (tool === 'bow') {
      chest.rotateY(-0.62 * focus)
      neck.rotateY(0.3 * focus)
      head.rotateY(0.3 * focus)
      head.rotateX(pitch * 0.6 * focus)
      reachL.set(0.035, 1.43 + 0.62 * s + breathe, 0.02 + 0.6 * c + 0.03 * kick)
      point.set(0.33, 0.9 + 0.03 * step, 0.13 + 0.11 * step).lerp(reachL, focus)
      pole.set(0.8, -0.75, -0.25)
      solve(limbs[0].arm, 1, false)
      kit.close!(1)
      palm(0, reachL)
      const back = brace + pull * drawn
      if (focus > 0.002) {
        reachR.set(-0.025, 1.45 + (0.62 - back) * s, reachL.z - back * c)
        point.copy(reachR)
        pole.set(-1, 0.2, -0.6)
        solve(limbs[1].arm, focus, false)
        kit.hook!(focus)
      }
      bow.root.position.copy(reachL)
      // Aim the arrow with the hands themselves, whatever the reach allows.
      delta.set(0, s, c)
      if (focus > 0.5) delta.lerp(reachL.clone().sub(palm(1, reachR)).normalize(), 0.5).normalize()
      dir.set(-0.12, -0.66, 0.74).normalize().lerp(delta, focus).normalize()
      bow.root.up.set(-0.25 * (1 - focus) - 0.1, 1, 0.6 * (1 - focus))
      world.setFromRotationMatrix(matrix.lookAt(origin3, dir, bow.root.up))
      bow.root.quaternion.copy(world)
      return
    }
    head.rotateX(pitch * 0.5 * focus)
    reachR.set(-0.1, 1.38 + 0.56 * s + breathe, 0.03 + 0.53 * c - 0.02 * kick)
    point.set(-0.31, 0.93 - 0.02 * step, 0.12 - 0.12 * step).lerp(reachR, focus)
    pole.set(-0.8, -0.8, -0.3)
    solve(limbs[1].arm, 1, false)
    kit.hook!(1)
    palm(1, reachR)
    can.position.copy(reachR)
    can.position.y += 0.012
    can.quaternion.setFromEuler(ankle.set(-pitch * focus - 0.5 * (1 - focus), Math.PI, 0, 'YXZ'))
  }
  // Keep the ponytail beside Vera's cheek as she rolls onto the mat.
  function rollHead(down: number) {
    capture()
    head.rotateY(-1.04 * smooth(down, 0.278, 0.519))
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
      { stand, hinge: hingeZ } = doorSpace(origin),
      van = style === vanStyle
    const rise = (a: number, b: number) => smooth(t, a, b)
    const pull = rise(0, 0.085) * (1 - rise(0.32, 0.57))
    const fold = rise(0.21, 0.41) * (1 - rise(0.51, 0.76))
    const lean =
      v.heavy || van ? 0.17 * pull + 0.31 * fold : 0.44 * rise(0, 0.08) * (1 - rise(0.09, 0.22)) + 0.53 * fold
    actor.rotation.y = Math.PI - side * 0.58 * rise(0.1, 0.33) * (1 - rise(0.4, 0.74))
    actor.position.y -= (v.heavy || van ? 0.035 : 0.129) * pull + 0.026 * fold
    const hingeLean =
      0.23 * rise(0.103, 0.222) * (1 - rise(0.285, 0.42)) + 0.21 * rise(0.53, 0.69) * (1 - rise(0.77, 0.91))
    spine.rotateZ(side * hingeLean)
    spine.rotateX(lean * 0.66)
    chest.rotateX(lean * 0.34)
    chest.rotateY(-side * 0.43 * rise(0.055, 0.25) * (1 - rise(0.31, 0.55)))
    head.rotateX((v.heavy ? -0.15 : 0.28) * pull + 0.17 * fold)
    // Step around the longer truck door as it sweeps across the backpack.
    const sidestep = v.heavy || van ? rise(0.025, 0.164) : 0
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
    const x =
      side * T.MathUtils.lerp(v.heavy ? 0.023 : -0.016, -0.183, v.heavy ? rise(0.17, 0.238) : rise(0.235, 0.315))
    const z = v.doorWidth - 0.174 + 0.25 * corner - (v.doorWidth * 0.5 + 0.076) * regrip - 0.09 * rise(0.49, 0.69)
    const h =
      (v.heavy || van ? v.seatY + 0.54 : 0.808) -
      0.116 * regrip +
      0.07 * Math.sin((corner + regrip) * Math.PI * 0.5)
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
      const board = v.heavy || van ? (lead ? rise(0.062, 0.251) : rise(0.214, 0.432)) : 0
      const height = van ? 0.428 : (style === 9 ? 0.55 : 0.466) + (lead ? 0.274 : 0)
      const heel = lead ? 0 : 0.105 * Math.sin(sidestep * Math.PI)
      const y = 0.103 + heel + height * board * (1 - lift) + (v.seatY + 0.466) * lift - 0.072 * settle
      const pavement = T.MathUtils.lerp(stand + (lead ? -0.017 : 0.025), hingeX - 0.08, board)
      const pedal = v.seatX + (lead ? -0.184 : 0.181)
      const startZ = T.MathUtils.lerp(
        v.doorZ + (lead ? 0.18 : -0.12) - side * clearance * (lead ? 0.55 : 0.83),
        van ? -0.884 : hingeZ + 0.178,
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
  // hips rotate. X is measured out from the open sill, Z from the seat.
  function plant(pull: Takeover, i: number, x: number, y: number, z: number, weight: number) {
    const car = pull.car,
      v = vehicleFor(car)
    const c = Math.cos(car.yaw),
      s = Math.sin(car.yaw)
    x = pull.side * (v.w / 2 + x)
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
      mirror = -pull.side,
      v = vehicleFor(pull.car)
    const rise = (a: number, b: number) => smooth(t, a, b)
    const duck = rise(0.04, 0.32) * (1 - rise(0.48, 0.74))
    const stumble = rise(0.53, 0.73) * (1 - rise(0.73, 1))
    const loose = rise(0.13, 0.37) * (1 - rise(0.79, 1))
    actor.rotation.y = Math.PI
    actor.position.y -= 0.09 * duck + 0.21 * stumble
    spine.rotateX(0.48 * duck + 0.45 * stumble)
    spine.rotateZ(-0.15 * stumble * mirror)
    chest.rotateX(0.28 * duck + 0.29 * stumble)
    chest.rotateY((0.35 * duck - 0.43 * stumble) * mirror)
    head.rotateX(0.32 * duck - 0.23 * stumble)
    head.rotateY(0.49 * mirror * rise(0, 0.17) * (1 - rise(0.25, 0.55)))
    for (let i = 0; i < 2; i++) {
      const leg = pull.side < 0 ? i : 1 - i
      const sign = leg === 0 ? 1 : -1
      // Hands leave the wheel, then open out for balance on landing.
      point.set(
        sign * mirror * (0.25 + 0.21 * stumble),
        0.8 + (0.32 + 0.12 * sign) * stumble,
        0.38 + 0.1 * sign * duck + 0.19 * stumble
      )
      pole.set(sign * mirror * 0.78, -0.74, -0.6)
      solve(limbs[i].arm, loose, false)
      const turn = rise(0.16 + 0.16 * leg, 0.46 + 0.12 * leg)
      const drop = rise(0.4 + 0.1 * leg, 0.615 + 0.15 * leg)
      const step = rise(0.69 + leg * 0.1, 0.89 + leg * 0.1)
      const board = v.heavy ? (pull.car.style === 9 ? 0.54 : 0.45) : pull.car.style === vanStyle ? 0.428 : 0.3
      const y = (v.seatY + 0.49) * (1 - turn) + (board + 0.1) * turn * (1 - drop) + 0.1 * drop
      const slide = pull.side > 0 ? 2 * v.seatX * (1 - rise(0.015, 0.33)) : 0
      const x = -0.41 + 0.52 * turn + (0.47 + sign * 0.15) * drop + 0.08 * step - slide
      const z = -0.58 + (0.43 + 0.15 * sign) * turn + (0.53 + 0.12 * sign) * drop + 0.49 * step
      plant(pull, i, x, y + 0.144 * Math.sin(Math.PI * step), z, rise(0.09, 0.29) * (1 - rise(0.82, 1)))
    }
  }
  // Blend out of (and back into) the normal latch pose. Solving against
  // the driver's animated jacket accommodates every civilian's proportions.
  function grasp(pull: Takeover, driver: T.Object3D) {
    const t = pull.phase,
      mirror = -pull.side,
      v = vehicleFor(pull.car)
    const rise = (a: number, b: number) => smooth(t, a, b)
    const weight = rise(0, 0.145) * (1 - rise(0.77, 1))
    const reach = 1 - rise(0.35, 0.6)
    const bend = v.heavy ? 0.52 * reach : (0.85 - 0.76 * Math.max(0, v.seatY)) * reach
    actor.rotation.y += (Math.PI - actor.rotation.y) * weight
    actor.position.y += ((v.heavy ? -0.046 : -0.205) + 0.05 * (1 - reach) - actor.position.y) * weight
    function turn(joint: T.Object3D, x: number, y: number, z: number) {
      rotation.setFromEuler(ankle.set(x, y * mirror, z * mirror, 'YXZ')).premultiply(source.get(joint)!)
      joint.quaternion.slerp(rotation, weight)
    }
    turn(spine, 0.61 * bend, 0.06, 0.04)
    turn(chest, 0.47 * bend, 0.11, 0.065)
    turn(head, -0.3 * bend, -0.12, -0.084)
    for (let i = 0; i < 2; i++) {
      const arm = pull.side < 0 ? i : 1 - i
      const sign = arm === 0 ? 1 : -1
      const shift = pull.side > 0 ? 0.127 : 0
      const hold = rise(shift, shift + 0.18 - 0.045 * arm) * (1 - rise(0.58 + 0.078 * arm, 0.82 + 0.078 * arm))
      driver.getObjectByName(pull.side < 0 ? 'LeftArm' : 'RightArm')!.getWorldPosition(point)
      driver.getObjectByName(pull.side < 0 ? 'RightArm' : 'LeftArm')!.getWorldPosition(offset)
      point.lerp(offset, arm === 0 ? 0.51 : 0)
      actor.worldToLocal(point)
      point.z -= 0.085
      point.y -= arm === 0 ? 0.027 : 0.069
      // Blend the palm path, keeping the elbow bent as the hand moves
      // between the door trim and the jacket.
      const palm = limbs[i].arm[2].localToWorld(offset.set(0, 0.078, 0))
      point.lerp(actor.worldToLocal(palm), 1 - hold)
      pole.set(sign * mirror * 0.79, -0.81, -0.49)
      solve(limbs[i].arm, Math.min(1, hold * 2.5), false)
      for (const { joint, target } of grip[i]) joint.quaternion.slerp(target, hold)
      const step = rise(0.17 + 0.13 * arm, 0.43 + 0.12 * arm)
      const back = rise(0.7 + 0.1 * arm, 0.86 + 0.12 * arm)
      const offsetX = v.heavy ? -0.07 : 0.41 + 0.11 * sign
      const pavement = 0.98 + 0.152 * sign
      const x = T.MathUtils.lerp(offsetX, pavement, step - back)
      const tread = v.heavy ? (pull.car.style === 9 ? 0.545 : 0.46) + 0.274 * arm : 0
      const y =
        0.104 + (v.heavy ? 0.055 : 0.106) * Math.sin((step + back) * Math.PI) ** 2 + tread * (1 - step + back)
      const z = 0.11 - sign * 0.152 - (v.heavy ? 0.43 * (1 - step + back) : 0)
      plant(pull, i, x, y, z, weight)
    }
  }
  return {
    restore,
    apply,
    wade,
    dismount,
    grasp,
    balance,
    brake,
    courier,
    plantIdle,
    drive,
    watch,
    commute,
    holdRail,
    sand,
    volley,
    choreograph,
    afloat,
    disco,
    towel,
    beachKick,
    fight,
    wield,
    armed,
    signal,
    hunt,
    perform,
    attend,
    rollHead,
  }
}

const extras = ['worker', 'ana', 'commuter', 'ema', 'anton', 'vera', 'doru']
const stature = (seed: number) => 0.954 + (seed % 11) * 0.009
const clamp = T.MathUtils.clamp
const smooth = T.MathUtils.smoothstep
const noAction: PersonAction = {}
export function makePerson(role: Role, seed = 0, outfit?: Outfit, guest?: Kit) {
  seed = Math.abs(Math.floor(seed))
  const hero = role === 'ilie'
  const mara = role === 'builder' && seed === 28
  const extra = (role === 'builder' || role === 'citizen') && !mara
  const profile = extra && outfit ? resident(outfit, seed) : undefined
  const beach = profile?.outfit === 'sportiv' || profile?.outfit === 'turist' || profile?.outfit === 'btt'
  const tudor = profile?.outfit === 'tata'
  const key = guest?.body ?? profile?.key ?? (mara ? 'mara' : extra ? extras[seed % extras.length] : role)
  const asset = cast.get(key)
  if (!asset) throw new Error('Call preloadPeople() before making ' + key)
  const root = new T.Group()
  const actor = clone(asset.scene)
  const near = actor.children.find((o) => o instanceof T.SkinnedMesh && o.name !== 'Distant') as T.SkinnedMesh
  const visage = extra && !guest && !profile?.elder && !tudor ? visageOf(key, seed) : undefined
  // Rails and train controls close the fingers from the open hand.
  const open = near.geometry
  if (visage) {
    if (beardless(key)) visage.stubble = 0
    // These outfits close the hand round a bag, a book, a hose or a ball.
    const holding = beach || /shopper|office|peco/.test(profile?.outfit ?? '')
    near.geometry = withFace(near, visage, !holding)
  }
  const standing = near.geometry
  const streetSoles = !beach && (hero || extra) ? fitSoles(standing, near.skeleton) : undefined
  let fightingSoles: typeof streetSoles
  const driver = hero ? seatedCostume(standing) : undefined
  const far = actor.getObjectByName('Distant') as T.SkinnedMesh | undefined
  const tone = profile?.coat ?? (extra ? coats[Math.floor(seed * 0.77) % coats.length] : 0xffffff)
  const boxer = hero || (!profile && !guest && extra && seed >= 4 && seed <= 6)
  const suit = costume(near, tone, profile, boxer, visage)
  near.material = suit
  const dress = hero ? fittingRoom(actor, near, standing, suit, dirt) : undefined
  near.castShadow = near.receiveShadow = true
  near.boundingSphere = new T.Sphere(new T.Vector3(0, 0.8, 0), 1.72)
  if (far) {
    far.skeleton = near.skeleton
    far.receiveShadow = true
    far.material = near.material
    far.boundingSphere = near.boundingSphere
    const lod = new T.LOD().addLevel(near, 0).addLevel(far, portraitRange, 0.14)
    crowd.push(new WeakRef(lod))
    actor.add(lod)
  }
  if (profile) {
    near.geometry = beach ? summer(near, standing) : fitResident(near, profile, seed)
    near.updateMorphTargets()
    if (far) far.geometry = beach ? summer(far, far.geometry, near.name) : fitResident(far, profile, seed)
  }
  const uniform = role === 'inspector' ? inspector(near, far, seed, dirt) : undefined
  const resort = profile && beach ? tour(near, dirt, profile, seed, far) : undefined
  let layer = resort ? resort.near : profile ? wear(near, dirt, profile) : undefined
  if (layer && !resort) actor.add(layer)
  const skirt = outfit === 'turist' && (seed % 8 === 0 || seed % 8 === 6) ? layer?.geometry : undefined
  const hem = skirt ? resort?.far?.geometry : undefined
  let courtSoles = beach && layer ? fitSoles(layer.geometry, near.skeleton) : undefined
  let gesture: Gesture | undefined
  const transition = extra || hero ? new GestureBlend() : undefined
  let props = profile && groceries(actor, dirt, profile)
  let parcel: ReturnType<typeof luggage> | undefined
  root.add(actor)
  actor.rotation.y = Math.PI
  if (beach) {
    const height =
      outfit === 'sportiv' ? [1.745, 1.797, 1.752, 1.778][seed % 4] : 1.661 + ((seed * 13) % 9) * 0.014
    const ratio = height / (asset.height + 0.152)
    const width = ratio * (outfit === 'sportiv' ? 1 : 0.943 + (seed % 5) * 0.028)
    actor.scale.set(width, ratio, width)
  } else if (tudor) actor.scale.set(1.043, 0.996, 1.032)
  else if (extra || role === 'inspector') {
    const height = stature(seed)
    const width = role === 'inspector' ? [1.052, 0.992, 0.969, 1.082][seed % 4] : 0.911 + (seed % 7) * 0.034
    actor.scale.set(width, height, width)
  }
  if (guest) actor.scale.set(guest.width ?? 1, guest.height ?? 1, guest.width ?? 1)
  const dresser = guest?.dress?.({ root, actor, near, far, weave: dirt })
  const streetScale = actor.scale.clone()
  const { shadow: footprint, plant } = soleShadow(root, actor, near.skeleton, standing)
  const left = actor.getObjectByName('LeftHand')!
  const palmL = new T.Vector3(),
    palmR = new T.Vector3()
  const poster = hero ? likeness(root, near, dirt) : undefined
  if (mara) actor.getObjectByName('Head')!.add(tiedHair(near, dirt))
  const rack = hero ? waterMeter() : undefined
  if (rack) {
    rack.castShadow = rack.receiveShadow = true
    rack.scale.x = 0.932
    root.add(rack)
  }
  const hand = actor.getObjectByName('RightHand')!
  const cuff = hero ? induction(hand) : undefined
  let spanner: StreetSpanner | undefined
  let launcher: SignalGrip | undefined
  let hunting: HuntingGrip | undefined
  let sidearm: ReturnType<typeof servicePistol> | undefined
  const stance = hero ? pulseStance(actor) : undefined
  let rig: ReturnType<typeof limbRig> | undefined
  let gloves: ReturnType<typeof ringGloves> | undefined
  let kit: ReturnType<typeof boxerKit> | undefined
  let packed: ReturnType<typeof commuterClothes> | undefined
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
  // The retargeted clips share a rhythm. Shorter legs cover less ground
  // per stride, so their owners take slightly more steps to keep pace.
  const legs = extra
    ? actor.getObjectByName('LeftLeg')!.position.y + actor.getObjectByName('LeftFoot')!.position.y
    : 0.886
  const gait = new Footwork(seed, extra ? 0.33 + (0.67 * legs * streetScale.z) / 0.886 : 1)
  function animate(
    time: number,
    speed: number,
    dance: boolean,
    carry: boolean,
    reaction = 0,
    action: PersonAction = noAction
  ) {
    const stride = Math.abs(speed)
    const { jump = 0, punch = 0, aim = 0, fire = 0, down = 0, side = -1 } = action
    const passenger = extra && !!action.audience
    const rail = (hero || extra) && !passenger ? action.rail : undefined
    const audience = (hero || extra) && action.audience
    const show = action.choreography
    const seat = audience ? 1 : (action.seat ?? 0)
    const recharge = action.recharge ?? 0
    const t = time + timer
    const fall = smooth(down, 0, 0.115)
    const sit = smooth(seat, 0, 1)
    const atSea =
      ((hero && action.wardrobe === 'vacanta') || outfit === 'turist') &&
      !action.ring &&
      !sit &&
      !fall &&
      !dance &&
      !action.volley &&
      !show &&
      !action.takeover
    const row = atSea ? action.row : undefined
    const swim = atSea && !row && action.swim && action.swim.immersion > 0 ? action.swim : undefined
    const water = row ?? swim
    const equipped =
      hero &&
      !water &&
      (action.wrench || action.signal || action.hunting) &&
      !action.volley &&
      !action.ring &&
      !fall &&
      !seat &&
      !carry &&
      !dance &&
      !action.task &&
      !action.hardHat &&
      !action.plate &&
      !action.takeover &&
      !action.doorPhase &&
      (action.immersion ?? 0) < 0.4
    const pistol = equipped && action.signal ? (launcher ??= new SignalGrip(hand, left)) : undefined
    if (pistol) pistol.update(time, !!action.signalAim, fire, action.signalReload ?? 0)
    else if (launcher) launcher.gun.root.visible = false
    if (launcher) cuff!.redirect(pistol?.gun.muzzle)
    const bowman = equipped && !pistol ? action.hunting : undefined
    if (bowman) {
      hunting ??= new HuntingGrip(actor, false, left, hand)
      hunting.update(time, bowman, !!action.signalAim, fire, action.nock ?? 0)
    } else hunting?.hide()
    const wrench = equipped && !pistol && !bowman
    if (wrench) {
      spanner ??= new StreetSpanner(hand)
      spanner.update(time, action)
    }
    if (spanner) spanner.tool.visible = !!wrench
    const arena = boxer && !!action.ring && !sit
    const holidayWear = beach || (hero && action.wardrobe === 'vacanta' && !arena)
    const soles = holidayWear ? (courtSoles ??= fitSoles(holiday(near), near.skeleton)) : streetSoles
    if (!arena) kit?.(false)
    if (passenger || (extra && rail)) packed ??= commuterClothes(key, near, far, layer, profile, dirt, open)
    if (packed) {
      packed(
        passenger ? (action.operator ? 'operator' : 'bench') : rail ? (rail.x > 0 ? 'right' : 'left') : undefined
      )
      actor.scale.copy(streetScale)
      if (passenger) {
        actor.scale.x = Math.min(streetScale.x, bench[key].width)
        actor.scale.z = Math.min(streetScale.z, 0.99)
      }
    }
    // Let the glove make contact before the head snaps back. Keep the
    // boxer's feet anchored until the knockdown animation takes over.
    const recoil = action.ring ? smooth(reaction, 0, 0.61) * (1 - smooth(reaction, 0.71, 1)) : 0
    const flinch = action.ring ? 0 : smooth(reaction, 0, 0.9)
    const volley = !sit && !fall && !dance && !action.ring && action.volley
    const towel = outfit === 'turist' && action.towel && !volley && !sit && !fall && !dance
    const disco = dance && holidayWear && !sit && !fall && action.disco
    const waterKit = row ? 'row' : swim && swim.immersion > 0.805 ? 'swim' : undefined
    resort?.change(waterKit)
    if (!waterKit && skirt && layer) layer.geometry = towel ? tucked(skirt, near.skeleton) : skirt
    if (!waterKit && hem && resort?.far) resort.far.geometry = towel ? tucked(hem, near.skeleton) : hem
    const air = hero && !water && !volley && !show ? Math.min(smooth(jump, 0, 0.14), 1 - smooth(jump, 0.8, 1)) : 0
    const strike = Math.min(smooth(punch, 0, 0.21), 1 - smooth(punch, 0.71, 1))
    const point = pistol
      ? T.MathUtils.lerp(pistol.focus, 0.51, pistol.handling)
      : hero && !water && !volley && !wrench && !action.signal && !action.hunting && (aim > 0.001 || fire > 0)
        ? clamp(Math.max(aim, fire * 0.95), 0, 1)
        : 0
    const lateral = action.strafe ?? 0
    const active =
      !water && !volley && !!(action.fighting || punch || action.guard || action.dodge || action.sidearm?.raise)
    const grounded = (1 - air) * (1 - sit) * (1 - fall) * (1 - flinch)
    gait.update(time, stride, root.rotation.y, active, grounded, action)
    const { cycle, move: pace, run } = gait
    const move = swim ? pace * (1 - smooth(swim.immersion, 0.237, 0.842)) : pace
    const fight = water
      ? 0
      : Math.max(strike, gait.stance, action.guard ?? 0, Math.sin(Math.PI * (action.dodge ?? 0)))
    const handsFree = hero && !water && !volley && !action.hardHat && action.task !== 'work'
    const serving = handsFree && !!action.plate
    const boarding = action.doorPhase !== undefined || !!action.takeover
    const cargo =
      action.cargo && handsFree && !equipped && !serving && !action.task && !action.bag && !boarding && !fall
        ? action.cargo
        : undefined
    const shopping = handsFree && !equipped && !serving && !!(action.bag || cargo)
    const free =
      !show &&
      !water &&
      !towel &&
      !volley &&
      !rail &&
      !dance &&
      !carry &&
      !point &&
      fight < 0.001 &&
      !seat &&
      (!air || !!cargo) &&
      !action.ring &&
      (action.immersion ?? 0) < 0.4 &&
      !action.takeover?.phase
    const blend =
      transition?.prepare(actor, time, free && grounded > 0.999 ? action.task : null, action.taskPhase) ?? 0
    const waiting = extra && move < 0.999 && !action.task
    const acting = free && (profile || action.task || serving || shopping || waiting || blend)
    if (acting) {
      gesture ??= new Gesture()
      if (hero && !cargo && (serving || shopping)) props ??= groceries(actor, dirt)
      gesture.update(
        t,
        seed,
        shopping ? 'shopper' : profile?.outfit,
        move,
        cycle,
        action.task,
        action.taskPhase,
        serving,
        profile?.elder,
        action.task === 'queue' && action.gaze ? (action.speaking ? 'speak' : 'listen') : undefined
      )
      if (waiting && !tudor) gesture.wait(t, seed, move, key, profile?.outfit)
    }
    rig?.brake(
      time,
      free && grounded > 0.999 && stride < 0.118 && move > 0.003 && gait.starting > 0.174 && gait.pivot < 0.04
    )
    rig?.restore(t, swim)
    stance?.restore()
    const talk = mara || role === 'alex' || role === 'nicu' ? smooth(Math.sin(t * 0.86), 0.24, 0.91) * 0.55 : 0
    for (const a of actions.values()) a.enabled = false
    let amount = 1
    play('knockdown', down, fall)
    amount *= 1 - fall
    if (audience && hero) {
      play('drive_car:legs', t, amount * sit, true)
      play('idle:body', t, amount * sit, true)
    } else play('drive_car', t, amount * sit, true)
    amount *= 1 - sit
    play('hit', 0.12 + (1 - reaction) * 0.64, amount * flinch)
    amount *= 1 - flinch
    const airborneAim = amount * air * point
    if (point) {
      play('leap:legs', jump, amount * air)
      play('leap:body', jump, amount * air - airborneAim)
    } else play('leap', jump, amount * air)
    amount *= 1 - air
    const boxing = amount * fight
    play('punch', 0, boxing)
    amount *= 1 - fight
    const signalWeight = amount * point + airborneAim
    if (show || volley || disco || row || (swim && swim.immersion >= 1)) {
      // These foot and wrist targets already include the entire step. A
      // running clip underneath would rotate the shoulder out of reach.
      play('idle', t, amount, true)
    } else if (dance && !point) {
      play(seed % 2 ? 'dance_groove' : 'dance_bounce', t, amount, true)
    } else if (hero && carry && !point) {
      play('carry_walk:body', cycle, amount * move)
      play('carry_walk:legs', cycle, amount * move * (1 - run))
      play('run:legs', cycle, amount * move * run)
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
      const angle = gait.cross * 0.32
      const pitch = pistol
        ? (action.pitch ?? 0) * (1 - pistol.handling)
        : (action.pitch ?? 0) + 0.34 * Math.sin(Math.PI * recharge)
      stance.apply(signalWeight, clamp(pitch, -0.97, 0.96), angle * walking, lean, fire)
    }
    // Pivot through the door, then settle onto the seat.
    const turn = Math.sin(sit * Math.PI)
    actor.rotation.set(0, Math.PI + side * turn * 0.55, 0)
    actor.position.set(0, -turn * 0.07, 0)
    const phase = action.doorPhase
    if (show) {
      rig ??= limbRig(actor)
      rig.choreograph(show, t, gait)
    } else if (audience && !fall) {
      rig ??= limbRig(actor)
      if (passenger) rig.commute(t, seed, key, profile, action.operator)
      else rig.watch(t, !!action.clapping)
    } else if (phase !== undefined && phase > 0 && phase < 1 && !fall) {
      rig ??= limbRig(actor)
      rig.apply(phase, side, action.vehicle ?? 0, action.doorAngle, action.passenger)
      if (action.takeover?.phase && action.driver) rig.grasp(action.takeover, action.driver)
    } else if (action.takeover?.phase && !hero) {
      rig ??= limbRig(actor)
      rig.dismount(action.takeover)
    } else if (water) {
      rig ??= limbRig(actor)
      // Solve the last planted steps on sand before floating the hips.
      // Solving the feet after this would pull a kicking leg back to shore.
      if (swim && swim.immersion < 0.486 && soles && (hero || move > 0.001)) {
        const shallow = grounded * (1 - smooth(swim.immersion, 0.24, 0.486))
        rig.plantIdle(gait, shallow, seed)
        rig.balance(gait, stride, shallow, soles)
        if (hero) rig.courier(t, gait, shallow)
      }
      rig.afloat(t, water)
    } else if (disco) {
      rig ??= limbRig(actor)
      rig.disco(t, seed, disco, !!skirt)
    } else if (towel) {
      rig ??= limbRig(actor)
      rig.towel(t, seed, action.towelRise)
    } else if (volley) {
      rig ??= limbRig(actor)
      rig.volley(volley, action.volleyPhase ?? 0, jump, t, gait, action.serving)
    } else if (boxing > 0.001 || (point && grounded * move > 0.001)) {
      rig ??= limbRig(actor)
      rig.fight(
        gait,
        action,
        t,
        boxing,
        point * move * (1 - fight) * grounded,
        recoil,
        soles ?? (fightingSoles ??= fitSoles(standing, near.skeleton)),
        wrench ? spanner : undefined
      )
    } else if (!carry && !point && (action.immersion ?? 0) > 0.4 && amount > 0) {
      rig ??= limbRig(actor)
      rig.wade(amount * smooth(action.immersion!, 0.4, 0.98), cycle, t, move)
    } else if (rail && grounded > 0.999) {
      rig ??= limbRig(actor)
      rig.plantIdle(gait, grounded, seed)
      rig.holdRail(t, rail)
    } else if (acting && gesture && (grounded > 0 || cargo)) {
      rig ??= limbRig(actor)
      rig.plantIdle(gait, grounded, seed)
      if (soles && (move || gait.landing)) rig.balance(gait, stride, grounded, soles)
      rig.perform(gesture, cargo ? 1 : grounded, cargo, air)
      if (blend) {
        transition?.apply(blend)
        gesture.parcel = 0
      }
    } else if (
      soles &&
      (hero || move > 0.001) &&
      !point &&
      !dance &&
      grounded > 0 &&
      (!carry || move > 0.001 || gait.landing > 0.001 || Math.abs(gait.pitch) > 0.001)
    ) {
      rig ??= limbRig(actor)
      if (!carry) rig.plantIdle(gait, grounded, seed)
      rig.balance(gait, stride, grounded, soles)
      if (hero && !carry) rig.courier(t, gait, grounded)
    }
    if (
      holidayWear &&
      !show &&
      !water &&
      !disco &&
      !towel &&
      !volley &&
      !seat &&
      !air &&
      !fall &&
      !fight &&
      !action.takeover &&
      (move < 0.98 || dance)
    ) {
      rig ??= limbRig(actor)
      rig.sand(soles!, dance ? 0 : 1 - smooth(move, 0.015, 0.69), dance, t, seed)
    }
    if (hero && action.beachKick && free && !air && grounded > 0.99) {
      rig ??= limbRig(actor)
      rig.beachKick(action.beachKick, holidayWear)
    }
    if (wrench && spanner) {
      rig ??= limbRig(actor)
      rig.wield(spanner, gait, t, boxing, action.dodge ?? 0)
    }
    if (uniform && action.sidearm && !sit && !fall && !punch && !action.takeover) {
      sidearm ??= servicePistol(hand)
      sidearm.mesh.visible = true
      rig ??= limbRig(actor)
      rig.armed(sidearm, action.sidearm, gait, t)
    } else if (sidearm) sidearm.mesh.visible = false
    if (pistol) {
      rig ??= limbRig(actor)
      rig.signal(pistol, gait, t, action.pitch ?? 0)
    }
    if (bowman && hunting) {
      rig ??= limbRig(actor)
      rig.hunt(hunting, gait, t, action.pitch ?? 0)
    }
    if (hero && !audience && seat > 0.78 && !action.passenger && !fall && (phase ?? 1) > 0.78) {
      rig ??= limbRig(actor)
      rig.drive(t, action, smooth(seat, 0.78, 1) * smooth(phase ?? 1, 0.78, 0.956))
    }
    if (props && gesture) props(gesture, !cargo && !!acting && grounded > 0.42, t, cycle, move)
    if (cargo && acting) parcel ??= luggage(actor, left, dirt)
    parcel?.(acting ? cargo : undefined, t, cycle, move)
    plant(!fall && !sit && !towel && !action.takeover && !action.doorPhase, holidayWear, arena)
    // A tumbling body's root tips over with it. Never tip the ground
    // patch up into a wall, or carry it out across the water.
    const tilted = Math.abs(root.quaternion.x) + Math.abs(root.quaternion.z) > 0.003
    if (water || action.immersion || tilted) footprint.visible = false
    else if (towel) {
      footprint.visible = true
      footprint.position.set(0, 0.011, -0.021)
      footprint.scale.set(0.935, 1, 1.685)
    } else if (audience) {
      footprint.visible = true
      footprint.position.set(0, 0.013, passenger ? -0.431 : -0.558)
      footprint.scale.set(passenger ? 0.623 : 1.057, 1, passenger ? 0.437 : 0.65)
    } else {
      footprint.visible = !air && !(volley && jump > 0.01) && sit < 0.7
      footprint.position.set(0, 0.042, 0)
      footprint.scale.set(1.14 + fall * 0.38, 1, 0.86 + fall * 1.4)
    }
    if (arena) {
      if (!kit) {
        dress?.('courier', standing, sit, t, stride, gait.bank)
        kit = boxerKit(actor, near, dirt)
      }
      if (near.material !== suit) dress?.('courier', standing, sit, t, stride, gait.bank)
      if (down && key === 'vera') {
        rig ??= limbRig(actor)
        rig.rollHead(down)
      }
      kit(true, down)
      // The centre star and surrounding canvas sit 34–40 mm above
      // the plaza. Keep the shadow at ground level on top of the paint.
      actor.position.y += 0.037
      footprint.position.y = 0.042
    } else {
      const working = action.hardHat || serving || shopping || action.task === 'work' || action.task === 'serve'
      if (driver && dress)
        dress(
          action.wardrobe ?? 'courier',
          seat > 0.55 || working ? driver : standing,
          sit,
          t,
          stride,
          gait.bank,
          !!action.hardHat && !sit,
          waterKit,
          carry || boarding,
          cycle
        )
    }
    if (near.morphTargetInfluences) {
      const face = near.morphTargetInfluences
      if (uniform) face[7] = sidearm?.mesh.visible ? 1 : fight
      // At the held half-wave the family can release the shutter on any
      // frame. Keep the eyes open only for this last part of the greeting.
      const posing = tudor && action.gaze && !action.speaking && action.task === 'greet'
      const shutter = posing ? smooth(action.taskPhase ?? 0, 0.34, 0.46) : 0
      const blink = Math.max(recoil, smooth(down, 0.32, 0.58), (1 - shutter) * blinkAt(t, seed))
      // The baked hero starts with his eyelids lowered. Ease them open
      // at rest while preserving the original squash on impact.
      face[0] = hero ? blink - 0.184 * (1 - blink) * (1 - fight) * (1 - point) : blink
      const voice = acting && gesture ? gesture.speak * grounded : talk
      const speaking = action.speaking && acting && grounded > 0.95
      const syllable = speechAt(t, seed)
      face[1] = (speaking ? 0.76 + 0.19 * voice : voice) * syllable * (profile ? 1 : 0.18)
      if (hero) face[1] += grounded * move * run * (0.05 + 0.037 * Math.sin(t * 6.8))
      face[2] = Math.max(
        strike,
        recoil,
        flinch,
        point * 0.45,
        air * 0.66,
        hero ? (0.097 + 0.15 * sit) * (1 - voice) * (1 - move) : 0,
        0.74 * Math.sin((action.takeover?.phase ?? 0) * Math.PI)
      )
      const focus = (1 - move) * (1 - point) * (1 - fall) * (1 - fight)
      const look = acting && gesture ? gesture.look : 0
      const nod = acting && gesture ? gesture.nod : 0
      const welcome = acting && (action.task === 'chat' || action.task === 'greet' || action.task === 'serve')
      const dart = welcome ? 0.16 : 0.32
      face[3] =
        focus *
        clamp(dart * Math.tanh(6 * Math.sin(t * 0.81)) + 0.09 * Math.sin(1.7 * t) + 0.45 * look, -0.48, 0.48)
      face[4] = focus * clamp((welcome ? 0.073 : 0.13) * Math.sin(t * 1.52) - 0.09 - 0.68 * nod, -0.37, 0.37)
      if (audience) {
        face[1] = action.clapping ? 0.083 + 0.072 * syllable : 0
        face[2] = action.clapping ? 0 : 0.084
        face[3] = 0.23 * Math.sin(t * 1.05) + 0.047 * Math.sin(t * 3.9)
        face[4] = 0.12 + 0.107 * Math.sin(t * 1.39)
      } else if (hero && sit) {
        face[3] = T.MathUtils.lerp(face[3], -0.267 * (action.steer ?? 0) + 0.088 * Math.sin(t * 1.14), sit)
        face[4] = T.MathUtils.lerp(face[4], 0.069 + 0.038 * Math.cos(t * 1.55), sit)
      }
      if (profile && face.length === 6) {
        const warm = speaking
          ? (profile.elder ? 0.625 : 0.52) + 0.136 * Math.sin(1.81 * t) + 0.126 * syllable
          : welcome
            ? 0.33 + 0.314 * voice + 0.063 * Math.sin(t * 2.7)
            : 0.046 + (acting && gesture ? 0.193 * gesture.attention : 0)
        face[5] =
          focus *
          (tudor ? (welcome || speaking ? 0.622 + 0.368 * warm : 0.416 + 0.053 * Math.sin(t * 1.36)) : warm)
        if (beach) {
          face[5] = dance ? 0.49 + 0.149 * Math.sin(t * 2.86) : volley ? 0.11 : 0.32 + 0.069 * Math.sin(t * 1.94)
          if (dance) face[1] = 0.098 + 0.075 * Math.sin(6.28 * t)
        }
        if ((speaking || (acting && action.gaze)) && rig) {
          const v = rig.attend(action.gaze, t, syllable)
          const dart = 0.037 * Math.tanh(5.4 * Math.sin(t * 3.93)) + 0.016 * Math.sin(1.91 * t)
          face[3] = clamp((v ? v.x / 0.36 : face[3] * 0.28) + dart, -0.49, 0.49)
          face[4] = clamp((v ? v.y / 0.31 : face[4] * 0.28) - 0.045 + 0.029 * Math.sin(2.53 * t), -0.34, 0.34)
        }
      }
      if (swim) {
        const effort = swimEffort(swim),
          gasp = inhale(swim) * effort
        face[0] = Math.max(face[0], 0.123 * effort - 0.087 * gasp)
        face[1] = 0.055 + 0.368 * gasp
        face[2] = 0.091 + 0.174 * effort
        face[3] = -0.188 * gasp * Number(!!swim.fast) + 0.061 * Math.sin(t * 2.33)
        face[4] = 0.047 + 0.145 * effort
        if (profile) face[5] = 0.283 - 0.203 * effort
      } else if (row) {
        face[1] = 0.051 + 0.108 * row.effort * (0.5 - 0.5 * Math.cos(row.phase * 2 * Math.PI))
        face[2] = 0.083 + 0.207 * row.effort
      } else if (volley) {
        face[4] = volley === 'dig' ? -0.041 : 0.197
        face[3] = 0.06 * Math.sin(t * 2.77)
        face[2] = 0.161 + 0.29 * Math.sin(Math.PI * (action.volleyPhase ?? 0))
      }
      if (face.length > 6 && role !== 'inspector') {
        const beat = cycle * Math.PI * 2
        const motion = move * (0.34 + 0.42 * run)
        face[5] = Math.sin(beat - 0.74) * motion + 0.09 * Math.sin(t * 1.8) + 0.3 * flinch
        face[6] = Math.cos(beat * 2 - 0.45) * motion + 0.38 * air + 0.42 * flinch
      }
      if (hero) face[7] = smooth(down, 0.31, 0.51)
    }
    if (hero && action.hardHat && !layer) {
      layer = wear(near, dirt)
      if (layer) actor.add(layer)
    }
    if (layer) layer.visible = !action.ring && (!sit || passenger) && (!hero || !!action.hardHat)
    if (resort?.far) resort.far.visible = resort.near.visible
    if (rack) {
      rack.visible = carry && !water && !volley && !fall && seat <= 0.55 && !action.ring
      if (rack.visible) {
        const stowed = point > 0 || fight > 0.08 || air > 0.04 || flinch > 0.15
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
    if (action.ring && !gloves) gloves = ringGloves(left, hand, hero, fabric(dirt))
    if (gloves) for (const glove of gloves) glove.visible = !!action.ring && !sit
    poster?.({
      time,
      pace: speed,
      scarf: (action.wardrobe ?? 'courier') === 'courier' && !arena && !water && sit < 0.5,
      pack: near.geometry === standing,
      hat:
        !!action.hardHat || action.wardrobe === 'palton' || (action.wardrobe === 'vacanta' && waterKit !== 'swim'),
      indoors: !!action.indoors,
    })
    cuff?.update(
      action.weapon ?? 'pulse',
      t,
      !fall && !sit && !action.ring && !pistol ? point * (1 - fight) : 0,
      fire,
      recharge
    )
  }
  animate(0, 0, false, false)
  if (!hero) dissolve(root)
  return { root, animate, emitter, gait, uniform }
}

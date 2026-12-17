import {
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { makePerson, makeQueueBag, preloadPeople } from '../../src/models/people.ts'
import { checkQueue, checkExchange, checkClearance, checkTravel } from './contacts.mjs'
import { checkTransit } from './train.mjs'
import { checkPalton, checkWinterQueue } from './palton.mjs'

function check(ok, message) {
  if (!ok) throw new Error(message)
}
const point = (model, bone, y = 0, z = 0) => model.root.getObjectByName(bone).localToWorld(new Vector3(0, y, z))
const body = (model) => model.root.children[0].getObjectByProperty('isSkinnedMesh', true)
const present = (m, name) => m.root.getObjectByName(name)?.visible === true
const pose = (model, time, action, speed = 0, hit = 0) => model.animate(time, speed, false, false, hit, action)

// Render the real, decoded rigs in a tiny independent surface. Read the
// framebuffer to catch shader/link errors and completely missing actors.
export function studio() {
  const renderer = new WebGLRenderer()
  renderer.debug.onShaderError = (gl, program) => {
    throw new Error(gl.getProgramInfoLog(program) || 'shader failure')
  }
  const w = 112,
    h = 160
  renderer.setSize(w, h)
  const scene = new Scene(),
    camera = new PerspectiveCamera(33, w / h, 0.05, 12)
  scene.background = new Color(0)
  camera.position.set(0.66, 1.4, -3.6)
  camera.lookAt(0, 0.97, 0)
  const key = new DirectionalLight(0xffdfbe, 2.1)
  key.position.set(1, 2, -2)
  scene.add(key, new HemisphereLight(0xd8eaff, 0xaba8a6, 1.42))
  const pixels = new Uint8Array(w * h * 4)
  const gl = renderer.getContext()
  return {
    draw(m, label) {
      scene.add(m.root)
      renderer.render(scene, camera)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      check(gl.getError() === gl.NO_ERROR, label + ' WebGL error')
      let lit = 0
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 68) lit++
      check(lit > 860, label + ' missing from frame')
      scene.remove(m.root)
    },
    close() {
      renderer.dispose()
    },
  }
}

export function verifyGeometry(m, seen) {
  m.root.traverse((part) => {
    if (!part.isSkinnedMesh || seen.has(part.geometry)) return
    const g = part.geometry
    seen.add(g)
    const { position, skinWeight, skinIndex } = g.attributes
    const draw = Math.min(g.index.count, g.drawRange.count)
    check(draw > 0 && draw % 3 === 0, part.name + ' incomplete triangles')
    for (let i = 0; i < position.count; i++) {
      check(Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i)), part.name + ' invalid vertex')
      const w = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
      check(Math.abs(w - 1) < 0.01, part.name + ' invalid bone weights')
      for (let j = 0; j < 4; j++)
        check(skinIndex.getComponent(i, j) < part.skeleton.bones.length, part.name + ' invalid bone')
    }
    for (const shape of g.morphAttributes.position ?? []) {
      check(shape.count === position.count, part.name + ' incomplete expression')
      check(shape.array.every(Number.isFinite), part.name + ' invalid expression')
    }
  })
}

function checkCounter(actor, seed) {
  const clearance = checkClearance(actor, seed)
  let frames = 0
  for (let i = 0; i <= 100; i++) {
    pose(actor, 2 + i / 50, { task: 'serve', taskPhase: i / 100 })
    const parcel = actor.root.getObjectByName('Pachet')
    clearance(i, parcel)
    if (!parcel?.visible) continue
    for (const side of ['Left', 'Right']) {
      const p = parcel.worldToLocal(point(actor, side + 'Hand', 0.086))
      const x = side === 'Left' ? 0.092 : -0.092
      check(
        Math.abs(p.x - x) < 0.008 && Math.abs(p.y + 0.02) < 0.003 && Math.abs(p.z + 0.012) < 0.003,
        'Parcel separates from ' + side + ' palm on clerk ' + seed + ' at ' + i + '%'
      )
    }
    frames++
  }
  check(frames > 38 && !present(actor, 'Pachet'), 'Missing handover or stale parcel')
  return frames
}

// Use a non-origin, rotated actor. Both the gaze target and the dialogue
// camera are in world space, while the expression weights are head-local.
function checkPortrait(actor, label) {
  const { root } = actor
  const face = body(actor).morphTargetInfluences
  const head = root.getObjectByName('Head')
  root.position.set(13, 0.029, -4)
  root.rotation.y = 1.77
  let blink = 0,
    open = 0,
    quiet = 1
  for (const side of [-1, 1]) {
    const gaze = root.localToWorld(new Vector3(side * 0.7, 1.71, -2.36))
    for (let i = 0; i < 160; i++) {
      const t = i / 15,
        action = { task: 'chat', speaking: true, gaze }
      pose(actor, t, action)
      const direction = head
        .worldToLocal(gaze.clone())
        .sub(new Vector3(0, 0.034, 0.073))
        .normalize()
      const [lid, jaw, , x, y, smile] = face
      blink = Math.max(blink, lid)
      open = Math.max(open, jaw)
      quiet = Math.min(quiet, jaw)
      const error = Math.hypot(direction.x - 0.36 * x, direction.y - 0.31 * y)
      check(error < 0.091 && direction.z > 0.94, label + ' looks away from listener at ' + t)
      check(smile > 0.3 && smile < 1, label + ' missing expression')
      if (i % 20 === 0) {
        const q = head.quaternion.clone(),
          f = face.slice()
        pose(actor, t, action)
        check(q.equals(head.quaternion) && face.every((v, k) => v === f[k]), label + ' portrait drifts on pause')
      }
    }
  }
  check(blink > 0.85 && open > 0.54 && quiet === 0, label + ' missing speech or blink')
  root.position.set(0, 0, 0)
  root.rotation.y = 0
}

function checkKit(seed, draw) {
  const ilie = seed === -1
  const m = ilie ? makePerson('ilie') : makePerson('citizen', seed)
  const near = body(m),
    old = near.geometry
  const label = near.name,
    colour = ilie ? 'Blue corner' : 'Red corner'
  m.root.position.set(-314, 0.217, 82)
  m.root.rotation.y = 1.79
  const action = { ring: true, fighting: true, wardrobe: 'cojoc', hardHat: true, plate: true, bag: true }
  m.animate(1, 0, false, true, 0, action)
  const layer = m.root.getObjectByName('Club · ' + label)
  check(layer?.visible && layer.skeleton === near.skeleton, label + ' missing fitted kit')
  check(
    near.geometry.index.array.every((i) => near.geometry.attributes.uv1.getX(i) < 0.36),
    label + ' street equipment in ring'
  )
  check(layer.geometry.index.count < 45000, label + ' ring detail budget')
  const head = near.geometry,
    gloves = m.root.getObjectsByProperty('name', colour)
  const samples = [near, layer, ...gloves].map((part) => [part, new Set(part.geometry.index.array)])
  const v = new Vector3()
  let steps = 0
  for (const down of [0, 0.072, 0.191, 0.221, 0.51, 0.547, 0.611, 0.72, 0.879, 1]) {
    pose(m, 1 + down, { ...action, down })
    m.root.updateMatrixWorld(true)
    check(
      layer.visible && near.geometry === head && gloves.length === 2 && gloves.every((g) => g.visible),
      label + ' lost kit during fall'
    )
    check(
      !present(m, 'Distant') && !present(m, 'Ilie · schimbul de lucru') && !present(m, 'Sacoșă · 0'),
      label + ' overlapping equipment'
    )
    check(near.morphTargetInfluences?.every(Number.isFinite), label + ' missing ring expressions')
    let low = Infinity
    for (const [part, indices] of samples)
      for (const i of indices) {
        const y = part.getVertexPosition(i, v).applyMatrix4(part.matrixWorld).y
        low = Math.min(low, y - m.root.position.y - 0.037)
      }
    check(low > -0.004 && low < 0.052, label + ' mat contact at ' + down + ' is ' + low)
    steps++
  }
  m.root.position.set(0, 0, 0)
  m.root.rotation.y = 0
  pose(m, 3, { ring: true, fighting: true, guard: 1 })
  draw(m, label + ' kit')
  pose(m, 4, { ring: true, fighting: true, combo: 3, punch: 0.43 })
  draw(m, label + ' reach')
  pose(m, 5, {})
  check(
    !layer.visible && near.geometry === old && gloves.every((g) => !g.visible),
    label + ' street outfit missing after bout'
  )
  return steps
}

function checkBoxing(seed) {
  const ilie = makePerson('ilie')
  const rival = makePerson('citizen', seed)
  let contacts = 0
  for (const defender of [ilie, rival]) {
    const attacker = defender === ilie ? rival : ilie
    defender.root.rotation.y = Math.PI
    attacker.root.rotation.y = 0
    attacker.root.position.z = 0
    for (const gap of [1, 1.09, 1.28])
      for (const guard of [0, 1])
        for (const combo of [1, 2, 3, 4]) {
          const heavy = combo === 4
          const ringTarget = { seed: defender === ilie ? undefined : seed, gap, guard }
          const t = ++contacts
          defender.root.position.z = -gap
          const swing = {
            ring: true,
            fighting: true,
            punch: heavy ? 0.52 : 0.43,
            combo: heavy ? 1 : combo,
            heavy,
            ringTarget,
          }
          const ready = { ring: true, fighting: true, guard }
          pose(attacker, t, swing)
          pose(defender, t, ready)
          const glove = point(attacker, combo % 2 ? 'LeftHand' : 'RightHand', 0.144)
          const target = guard
            ? point(defender, combo % 2 ? 'RightHand' : 'LeftHand', 0.144)
            : point(defender, 'Head', 0.005, 0.071)
          const d = glove.distanceTo(target)
          const label = 'Ring ' + seed + ' at ' + gap + 'm, contact ' + contacts
          check(
            guard ? d > 0.099 && d < 0.235 : d > 0.068 && d < 0.131,
            label + ' misses the target or goes through it'
          )
          if (!guard) {
            check(Math.abs(glove.y - target.y) < 0.022, label + ' at wrong height')
            pose(defender, t, ready, 0, 1)
            check(
              point(defender, 'Head', 0.005, 0.071).distanceTo(target) < 0.001,
              label + ' reacts before impact'
            )
            pose(defender, t + 0.082, ready, 0, 0.7)
            check(point(defender, 'Head', 0.005, 0.071).z < target.z - 0.12, label + ' missing recoil')
          }
        }
  }
  return contacts
}

function checkFather(draw) {
  const m = makePerson('citizen', 43, 'tata')
  checkPortrait(m, 'Tudor')
  const face = body(m).morphTargetInfluences
  const gaze = new Vector3(-0.7, 1.59, -2.35)
  for (const task of [undefined, 'greet']) {
    pose(m, task ? 2 : 1, { task, taskPhase: 0.5, gaze })
    const eye = point(m, 'Head', 0.04, 0.086)
    const palm = point(m, 'RightHand', 0.086)
    check(eye.y > 1.53 && eye.y < 1.64, 'Tudor photo eye line')
    check(task ? palm.y > 1.4 && palm.x > 0.3 : palm.y < 1.1, 'Tudor wave misses the shoulder')
    const target = m.root
      .getObjectByName('Head')
      .worldToLocal(gaze.clone())
      .sub(new Vector3(0, 0.034, 0.073))
      .normalize()
    check(Math.hypot(target.x - 0.36 * face[3], target.y - 0.31 * face[4]) < 0.091, 'Tudor misses the camera')
    check(face[1] === 0 && face[5] > 0.34, 'Tudor talks through the family photo')
    draw(m, task ? 'Tudor · wave' : 'Tudor · portrait')
  }
  for (let i = 0; i < 180; i++) {
    pose(m, 20 + i / 20, { task: 'greet', taskPhase: 0.5, gaze })
    check(face[0] === 0, 'Tudor blinks during the shutter hold')
  }
}

function checkStation(draw) {
  const m = makePerson('citizen', 6, 'peco')
  const near = body(m)
  const far = m.root.getObjectByName('Distant')
  for (const part of [near, far]) {
    const { skinIndex, uv1 } = part.geometry.attributes
    let yellow = 0
    for (let i = 0; i < uv1.count; i++) {
      if (uv1.getY(i) < 0.9) continue
      const bone = part.skeleton.bones[skinIndex.getX(i)].name
      if (bone.endsWith('Arm')) yellow++
      check(!bone.includes('Leg'), 'PECO shirt dye on denim at ' + part.name)
    }
    check(yellow > 4, 'Missing PECO shirt at ' + part.name)
  }
  const worker = makePerson('citizen', 0, 'factory')
  check(near.geometry.attributes.uv1 !== body(worker).geometry.attributes.uv1, 'Worker shares a shirt mask')
  pose(m, 1, { task: 'work', taskPhase: 0.54 })
  const signal = point(m, 'RightHand', 0.086)
  check(signal.y > 1.27, 'Attendant cannot hail the driver')
  draw(m, 'PECO · guide')
  pose(m, 2, { task: 'serve', taskPhase: 0.54 })
  const palm = point(m, 'RightHand', 0.086)
  check(palm.z < -0.42 && palm.y < signal.y - 0.2 && !present(m, 'Pachet'), 'Invalid PECO handoff')
  draw(m, 'PECO · collect')
}

/** Run from Vite's browser console against the locally served GLBs. */
function checkSpanner(hero, draw) {
  const name = 'Cheie franceză'
  const toolPose = (t, action, speed = 0) => pose(hero, t, { wrench: true, ...action }, speed)
  check(!hero.root.getObjectByName(name), 'Tool built before first draw')
  toolPose(10, { bag: true })
  const item = hero.root.getObjectByName(name)
  check(
    item?.visible && item.parent.name === 'RightHand' && !present(hero, 'Sacoșă · 0'),
    'Unarmed or double grip'
  )
  const head = () => point(hero, name, 0.255)
  const checkGrip = () => {
    for (const finger of ['Index', 'Middle', 'Ring', 'Pinky']) {
      const joint = (i) => item.worldToLocal(point(hero, 'RightHand' + finger + i))
      const root = joint(1),
        middle = joint(2),
        end = joint(3)
      check(
        root.z > 0.015 && middle.x > 0.016 && end.z < -0.01 && Math.abs(end.y) < 0.045,
        finger + ' off the grip'
      )
    }
  }
  checkGrip()
  toolPose(10.24, { forward: 5.6 }, 5.6)
  draw(hero, 'Running carry')
  for (const [combo, heavy] of [
    [1, false],
    [2, false],
    [3, false],
    [1, true],
  ]) {
    let last
    for (let i = 0; i <= 100; i++) {
      toolPose(12 + i * 0.005, { combo, heavy, fighting: true, punch: i / 100 })
      const jaw = head()
      check(jaw.distanceTo(point(hero, 'Head')) > 0.184, 'Swing clipped Ilie’s face')
      check(jaw.distanceTo(point(hero, 'LeftHand')) > 0.154, 'Swing clipped Ilie’s off hand')
      if (last) check(last.distanceTo(jaw) < 0.103, 'Swing popped between samples')
      last = jaw
      if (i !== (heavy ? 52 : 43)) continue
      check(Math.abs(jaw.x) < 0.125 && jaw.y > 1.45 && jaw.y < 1.65 && jaw.z < -1.08, 'Spanner missed its contact')
      for (const side of ['Left', 'Right']) check(point(hero, side + 'Foot').y < 0.127, 'Spanner triggered a kick')
      checkGrip()
      draw(hero, heavy ? 'Sweep' : 'Spanner ' + combo)
    }
  }
  for (const dodgeSide of [-1, 1]) {
    for (const guard of [0, 0.5, 1]) {
      for (let i = 0; i <= 30; i++) {
        toolPose(14 + i * 0.012, { fighting: true, dodgeSide, dodge: i / 30, guard })
        check(head().distanceTo(point(hero, 'Head')) > 0.183, 'Tool inside face while ducking')
        if (i === 15 && guard === 0 && dodgeSide === 1) draw(hero, 'Slip')
      }
    }
  }
  toolPose(15, { fighting: true, guard: 1 })
  draw(hero, 'Spanner guard')
  for (const lock of [
    { seat: 1 },
    { ring: true },
    { doorPhase: 0.46 },
    { task: 'work', hardHat: true },
    { plate: true },
    { task: 'queue', bag: true },
  ]) {
    toolPose(16, lock)
    check(!item.visible, 'Tool visible during ' + JSON.stringify(lock))
  }
  pose(hero, 17, {})
  check(!item.visible && !present(hero, 'Blue corner'), 'Tool remained equipped')
}

export async function checkResidents() {
  await preloadPeople()
  const view = studio(),
    seen = new Set()
  let actors = 0,
    frames = 0,
    grips = 0,
    contacts = 0
  const draw = (m, label) => {
    verifyGeometry(m, seen)
    view.draw(m, label)
    frames++
  }
  try {
    for (const [outfit, count, task] of [
      ['factory', 5, 'work'],
      ['clerk', 4, 'serve'],
      ['shopper', 12, 'queue'],
      ['farmer', 2, 'chat'],
      ['postman', 2, 'greet'],
      ['neighbour', 9, 'cheer'],
      ['office', 2, 'chat'],
    ]) {
      for (let i = 0; i < count; i++) {
        const seed =
          outfit === 'clerk'
            ? [8, 5, 10, 3][i]
            : outfit === 'office'
              ? [14, 0][i]
              : outfit === 'neighbour' && i >= 6
                ? [7, 13, 31][i - 6]
                : i
        const action = outfit === 'neighbour' && i >= 6 ? 'chat' : task
        const m = makePerson('citizen', seed, outfit)
        actors++
        const label = outfit + ' ' + seed
        const face = body(m)
        check(face.geometry.morphAttributes.position?.length === 6, label + ' missing facial targets')
        const far = m.root.getObjectByName('Distant')
        if (far) check(!far.geometry.morphAttributes.position?.length, label + ' distant face budget')
        if (outfit === 'clerk') grips += checkCounter(m, seed)
        if (action === 'chat' || action === 'serve' || outfit === 'factory') checkPortrait(m, label)
        pose(m, 7, { task: action, taskPhase: 0.55 })
        const head = point(m, 'Head')
        const hand = point(m, 'RightHand')
        pose(m, 7, { task: action, taskPhase: 0.55 })
        check(
          head.distanceTo(point(m, 'Head')) < 0.0001 && hand.distanceTo(point(m, 'RightHand')) < 0.0001,
          label + ' drifts on pause'
        )
        check(face.morphTargetInfluences.every(Number.isFinite), label + ' invalid expression')
        if (outfit === 'office') {
          const prop = seed === 14 ? 'Libret CEC' : 'Foaie de parcurs'
          check(present(m, prop) && !present(m, 'Pachet'), label + ' desk prop')
          const book = m.root.getObjectByName(prop)
          const palm = book.worldToLocal(point(m, 'LeftHand', 0.086))
          check(Math.abs(palm.y + 0.018) < 0.003 && Math.abs(palm.x) < 0.047, label + ' book off palm')
          pose(m, 7.2, {}, 2.3)
          check(!present(m, prop), label + ' paperwork left in hand')
          pose(m, 7.34, { task: 'work', taskPhase: 0.5 })
          check(present(m, prop), label + ' missing paperwork')
        }
        if (outfit === 'shopper') {
          check(present(m, 'Cartelă') === (seed % 3 !== 2), label + ' card')
          checkQueue(m, label)
          checkWinterQueue(m, seed, face, far)
          if (seed === 7 || seed === 8) checkExchange(m, seed)
        }
        draw(m, label)
      }
    }
    checkFather(draw)
    actors++
    checkStation(draw)
    actors++
    const hero = makePerson('ilie')
    const normal = body(hero).geometry
    const unladen = () => {
      const g = body(hero).geometry
      return !g.index.array.some((i) => Math.abs(g.attributes.uv1.getY(i) - 0.5) < 0.15)
    }
    for (const wardrobe of ['cojoc', 'salopeta', 'trening', 'tribuna', 'palton', 'courier']) {
      const wear = (time, action, speed = 0) => pose(hero, time, { wardrobe, ...action }, speed)
      wear(1, {}, 5)
      const layer = hero.root.getObjectByName('Unirea · ' + wardrobe)
      if (wardrobe === 'courier') check(body(hero).geometry === normal, 'Courier kit did not return')
      else check(layer?.visible && unladen(), wardrobe + ' missing or obscured by the backpack')
      draw(hero, wardrobe)
      wear(2, { hardHat: true, task: 'work', taskPhase: 0.55, bag: true, plate: true })
      check(
        unladen() &&
          present(hero, 'Ilie · schimbul de lucru') &&
          !present(hero, 'Masa de Ignat') &&
          !present(hero, 'Sacoșă · 0'),
        'Factory gear overlap'
      )
      wear(3, { bag: true, task: 'queue' })
      check(
        unladen() && present(hero, 'Sacoșă · 0') && !present(hero, 'Ilie · schimbul de lucru'),
        'Bag not equipped'
      )
      wear(4, { plate: true, bag: true, task: 'serve', taskPhase: 0.55 })
      check(present(hero, 'Masa de Ignat') && !present(hero, 'Sacoșă · 0'), 'Plate overlap')
      draw(hero, wardrobe + ' feast')
      wear(5, { ring: true, fighting: true, guard: 1, bag: true })
      check(
        unladen() &&
          present(hero, 'Blue corner') &&
          !present(hero, 'Masa de Ignat') &&
          !present(hero, 'Sacoșă · 0'),
        'Ring gear overlap'
      )
      check(!layer?.visible && present(hero, 'Club · Ilie'), 'Street layer overlaps ring kit')
      draw(hero, wardrobe + ' ring')
      wear(6, { seat: 1, bag: true })
      check(unladen() && !present(hero, 'Blue corner') && !present(hero, 'Sacoșă · 0'), 'Driving gear overlap')
      if (layer) check(layer.visible && layer.morphTargetInfluences[0] === 1, 'Coat hem did not settle into seat')
      draw(hero, wardrobe + ' seat')
    }
    const cap = checkPalton(draw)
    checkSpanner(hero, draw)
    checkTravel(hero, draw)
    const bag = makeQueueBag()
    check(Math.abs(new Box3().setFromObject(bag).min.y) < 0.004, 'Bag off pavement')
    let landings = 0
    for (const seed of [-1, 6, 5, 4]) landings += checkKit(seed, draw)
    for (const seed of [6, 5, 4]) contacts += checkBoxing(seed)
    const transit = checkTransit(draw)
    return { actors, frames, geometry: seen.size, grips, contacts, landings, ...transit, ...cap }
  } finally {
    view.close()
  }
}

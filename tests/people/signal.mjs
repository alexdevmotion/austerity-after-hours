import * as T from 'three'
import { makePerson, preloadPeople } from '../../src/models/people.ts'
import { firstPersonHands } from '../../src/models/first-person.ts'
import { signalInfo } from '../../src/combat/signal.ts'

function check(ok, msg) {
  if (!ok) throw Error(msg)
}
const pos = (n) => n.getWorldPosition(new T.Vector3())
const forward = (n) => new T.Vector3(0, 0, -1).applyQuaternion(n.getWorldQuaternion(new T.Quaternion()))
const up = (n) => new T.Vector3(0, 1, 0).applyQuaternion(n.getWorldQuaternion(new T.Quaternion()))

// Sample the animated glove surface, including its skin weights. Measure
// against the moving housing and the cap rather than a static hand bone.
function contacts(hero) {
  const skin = hero.root.children[0].getObjectByProperty('isSkinnedMesh', true)
  const { bones } = skin.skeleton
  const indices = skin.geometry.getAttribute('skinIndex')
  const ids = []
  for (let i = 0; i < indices.count; i++) {
    const name = bones[indices.getX(i)].name
    if (/^(LeftHand|LeftForeArm|Head|Spine|Neck|Hips|RightUpLeg|LeftUpLeg)/.test(name)) ids.push([i, name])
  }
  const v = new T.Vector3(),
    part = new T.Vector3(),
    local = new T.Matrix4(),
    slot = new T.Matrix4()
  return (barrel, cap, p) => {
    local.copy(barrel.matrixWorld).invert().multiply(skin.matrixWorld)
    slot.copy(cap.matrixWorld).invert().multiply(skin.matrixWorld)
    let wrist = 1,
      body = 1,
      index = 1,
      thumb = 1
    for (const [i, name] of ids) {
      skin.getVertexPosition(i, v)
      part.copy(v).applyMatrix4(local)
      const gap = Math.max(part.z + 0.019, -0.204 - part.z, Math.hypot(part.x, part.y - 0.09) - 0.0294)
      if (!name.startsWith('LeftHand') && name !== 'LeftForeArm') {
        body = Math.min(body, gap)
        continue
      }
      wrist = Math.min(wrist, gap)
      if (p < 0.24 || p > 0.5) continue
      part.copy(v).applyMatrix4(slot)
      const distance = Math.max(
        part.z,
        -0.072 - part.z,
        Math.hypot(part.x, part.y) - (part.z > -0.005 ? 0.0196 : 0.0177)
      )
      if (name.startsWith('LeftHandIndex')) index = Math.min(distance, index)
      if (name.startsWith('LeftHandThumb')) thumb = Math.min(distance, thumb)
    }
    if (p >= 0.24 && p <= 0.5)
      check(Math.max(Math.abs(index), Math.abs(thumb)) < 0.004, 'Lost capsule pinch at ' + p)
    return { wrist, body }
  }
}

/** Real GLB and WebGL probe. Run on a fresh page through the Vite server. */
export async function checkSignalRig() {
  await preloadPeople()
  const hero = makePerson('ilie')
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1.6, 0.035, 50)
  const renderer = new T.WebGLRenderer()
  const gl = renderer.getContext()
  const find = (name) => hero.root.getObjectByName(name)
  const draw = (w = 320, h = 200) => {
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    const pixels = new Uint8Array(4 * w * h)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    check(gl.getError() === gl.NO_ERROR, 'Signal rig WebGL error')
    let orange = 0
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i] > 121 && pixels[i] > 1.62 * pixels[i + 1] && pixels[i] > 2.21 * pixels[i + 2]) orange++
    check(orange > 9, 'Missing safety enamel')
    frames++
  }
  let frames = 0,
    wrist = 1,
    body = 1,
    bend = 0
  try {
    const key = new T.DirectionalLight(0xffdfbe, 2.1)
    key.position.set(1, 2, -2)
    scene.add(hero.root, key, new T.HemisphereLight(0xdfedff, 0xd4c0bb, 1.3))
    camera.position.set(2.34, 1.45, -1.69)
    camera.lookAt(0, 1.2, -0.26)
    const scan = contacts(hero)
    const pose = (t, o) => {
      hero.animate(t, 0, false, false, 0, { signal: true, aim: 1, ...o })
      hero.root.updateMatrixWorld(true)
    }
    pose(1, {})
    const muzzle = find('Farul / muzzle'),
      barrel = find('Farul / barrel'),
      cap = find('Farul / capsule')
    const source = hero.emitter
    draw()
    for (const pitch of [-0.9, 0, 0.92]) {
      pose(2, { signalAim: true, pitch, fire: 1 })
      const ray = new T.Vector3(0, -Math.sin(pitch), -Math.cos(pitch))
      check(ray.angleTo(forward(source)) < 0.005, 'Street shot direction')
      check(pos(source).distanceTo(pos(muzzle)) < 1e-6, 'Detached flash')
      draw()
    }
    for (let i = 0; i <= 100; i++) {
      const p = i / 100
      pose(2.2 + p * 1.65, { signalReload: 1 - p })
      for (const side of ['Left', 'Right'])
        bend = Math.max(bend, up(find(side + 'Hand')).angleTo(up(find(side + 'ForeArm'))))
      if (i >= 20 && i <= 80) {
        const result = scan(barrel, cap, p)
        wrist = Math.min(wrist, result.wrist)
        body = Math.min(body, result.body)
      }
      if (!(i % 10)) draw()
    }
    check(bend < 0.83 && wrist >= 0 && body > 0.13, 'Invalid sleeve or body clearance ' + [bend, wrist, body])
    for (const lock of [{ seat: 1 }, { ring: true }, { down: 0.45 }, { task: 'work' }, { immersion: 0.8 }]) {
      pose(4, lock)
      check(
        !find('Farul / signal pistol').visible && source.parent !== muzzle,
        'Signal visible during ' + JSON.stringify(lock)
      )
    }
    // A wall just in front of the camera would obscure the entire rig
    // without the foreground depth transform on the metal and the cuffs.
    hero.root.visible = false
    camera.position.set(0, 0, 0)
    camera.rotation.set(0, 0, 0)
    const wall = new T.Mesh(new T.PlaneGeometry(3, 3), new T.MeshBasicMaterial({ color: 0x235378 }))
    wall.position.z = -0.09
    scene.add(wall)
    const hands = firstPersonHands(scene)
    const action = {
      signal: true,
      info: signalInfo,
      holdAim: true,
      aim: 1,
      ammo: 2,
      recoil: 0,
      reload: 0,
      combo: 1,
      guard: 0,
      punch: 0,
      kick: 0,
      dodge: 0,
      dodgeYaw: 0,
      hop: 0,
    }
    const g = { life: { wardrobe: 'courier' }, night: {}, time: 0, viewYaw: 0, action }
    for (const [w, h] of [
      [320, 180],
      [150, 335],
    ]) {
      camera.aspect = w / h
      camera.fov = w < h ? 61 : 55
      for (const p of [0, 0.16, 0.37, 0.45, 0.58, 0.67, 0.87]) {
        g.time += 0.41
        action.signalReload = p ? 1 - p : 0
        hands.update(g, camera, true, 1 / 60)
        draw(w, h)
        check(
          pos(hands.emitter).distanceTo(pos(hands.root.getObjectByName('Farul / muzzle'))) < 1e-6,
          'Eye shot lost its muzzle'
        )
      }
    }
    return {
      frames,
      wristDegrees: Math.ceil((bend * 180) / Math.PI),
      freeHandMm: Math.round(wrist * 1000),
      bodyMm: Math.round(body * 1000),
    }
  } finally {
    renderer.dispose()
  }
}

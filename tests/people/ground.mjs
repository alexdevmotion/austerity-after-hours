import * as T from 'three'
import { contact } from '../../src/models/forms.ts'
import { makePerson, preloadPeople } from '../../src/models/people.ts'
import { surface } from './contacts.mjs'

function check(ok, message) {
  if (!ok) throw new Error(message)
}

function feet(m) {
  return m.root.getObjectByName('Foot contact')
}

// Use the real skinned street boots, including the flex at the ball of the foot.
function guard(m) {
  const mesh = surface(m)
  let bottom = Infinity,
    top = -Infinity
  for (let i = 0; i < 24; i++) {
    m.animate(3 + i / 24, 0, false, false, 0, { fighting: true, guard: i / 24 })
    mesh.update()
    const heights = mesh.soles()
    bottom = Math.min(bottom, ...heights)
    top = Math.max(top, ...heights)
  }
  check(bottom > -0.009 && top < 0.011, 'Guard contact: ' + [bottom, top])
  return [bottom, top].map((v) => Math.round(v * 1000))
}

// Draw the actual contact quads alone. Two actors at different orientations
// reveal stale shared uniforms even when their shoes would hide the error.
export async function checkGround() {
  await preloadPeople()
  const actors = [makePerson('ilie'), makePerson('citizen', 2, 'turist')]
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1.4, 1.4, 0.875, -0.875, 0.01, 50)
  scene.background = new T.Color(0xffffff)
  const renderer = new T.WebGLRenderer()
  const w = 448,
    h = 280,
    target = new T.WebGLRenderTarget(w, h)
  const flat = contact(new T.Group(), 1.14, 0.86).material
  const pixels = new Uint8Array(w * h * 4)
  function draw(distance = 2) {
    camera.position.set(0, distance, 0.001)
    camera.up.set(0, 0, -1)
    camera.lookAt(0, 0, 0)
    renderer.render(scene, camera)
    renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels)
    const gl = renderer.getContext()
    check(gl.getError() === gl.NO_ERROR, 'WebGL error')
    return pixels
  }
  function shade(vertex) {
    const p = vertex.clone().project(camera)
    const x = Math.floor(w * (0.5 + 0.5 * p.x)),
      y = Math.floor(h * (0.5 + 0.5 * p.y))
    return 255 - pixels[4 * (x + y * w)]
  }
  function heels(m) {
    return ['LeftFoot', 'RightFoot'].map((name) => m.root.getObjectByName(name).getWorldPosition(new T.Vector3()))
  }
  try {
    renderer.setRenderTarget(target)
    for (let i = 0; i < 2; i++) {
      const m = actors[i]
      m.root.position.set(i ? 0.654 : -0.654, 0.053, 0)
      m.root.rotation.y = i ? -0.78 : 1.55
      m.animate(1, 0, true, false, 0, { wardrobe: 'vacanta', disco: { phase: 0.205, direction: i ? 3 : 0 } })
      for (const child of m.root.children) child.visible = child === feet(m)
      scene.add(m.root)
    }
    const mat = feet(actors[0]).material
    check(
      mat === feet(actors[1]).material && mat.depthTest && !mat.depthWrite,
      'Unshared or depth-unsafe material'
    )
    draw()
    const count = renderer.info.render
    check(count.calls === 2 && count.triangles === 4, 'Extra draws or geometry for two shadows')
    const lifted = actors.map((m) => heels(m).map(shade))
    check(
      lifted[0][1] > lifted[0][0] + 60 && lifted[1][0] > lifted[1][1] + 60,
      'Lifted and planted heels: ' + lifted
    )
    for (const m of actors)
      m.animate(1.2, 0, true, false, 0, { wardrobe: 'vacanta', disco: { phase: 0.5, direction: 0 } })
    draw()
    const planted = actors.flatMap((m) => heels(m).map(shade))
    check(Math.min(...planted) > 198, 'Missing contact: ' + planted)
    const still = pixels.slice()
    // A quarter-pixel camera pan should move through the penumbra
    // smoothly, even across adjacent quads with different headings.
    for (const m of actors) m.root.position.x -= (2.8 * 0.25) / w
    draw()
    let edgeDelta = 0
    for (let i = 0; i < pixels.length; i += 4) edgeDelta = Math.max(edgeDelta, Math.abs(pixels[i] - still[i]))
    check(edgeDelta > 0 && edgeDelta < 18, 'Quarter-pixel change: ' + edgeDelta)
    const cover = new T.Mesh(new T.BoxGeometry(1.1, 0.24, 1.1), new T.MeshBasicMaterial())
    cover.position.x = actors[0].root.position.x
    scene.add(cover)
    draw()
    check(
      heels(actors[0]).every((p) => shade(p) === 0),
      'Contact projected through an opaque surface'
    )
    scene.remove(cover)
    cover.geometry.dispose()
    cover.material.dispose()
    const far = draw(25).slice()
    for (const m of actors) feet(m).material = flat
    const old = draw(25)
    check(
      far.every((x, i) => Math.abs(x - old[i]) <= 1),
      'The distant footprint changed'
    )
    const hero = actors[0]
    for (const action of [
      { jump: 0.56 },
      { volley: 'spike', jump: 0.3 },
      { seat: 1 },
      { immersion: 0.06 },
      { swim: { effort: 1, phase: 0.3, immersion: 0.8 } },
      { row: { effort: 1, phase: 0.5 } },
    ]) {
      hero.animate(4, 0, false, false, 0, { wardrobe: 'vacanta', ...action })
      check(!feet(hero).visible, 'Unexpected shadow: ' + JSON.stringify(action))
    }
    hero.animate(6, 0, false, false, 0, { ring: true, fighting: true })
    check(feet(hero).visible && feet(hero).material === mat, 'Ring did not recover contact')
    hero.animate(6.5, 0, false, false, 0, { down: 1 })
    check(feet(hero).material === flat, 'Knockdown leaves two standing footprints')
    hero.root.rotation.set(0, 0.31, 0.5)
    hero.animate(7, 0, false, false, 0, { down: 1 })
    check(!feet(hero).visible, 'The ground patch rolled over with the actor')
    scene.clear()
    const walker = makePerson('ilie')
    const skin = surface(walker)
    for (const child of walker.root.children) child.visible = child === feet(walker)
    scene.add(walker.root)
    // At toe-off the heel can be 14 cm up while the leading edge is
    // still planted. Project that exact skinned vertex into the mask.
    const push = []
    const point = new T.Vector3()
    for (let frame = 0; frame < 60; frame++) {
      walker.animate(10 + frame / 60, 1.54, false, false, 0, { forward: 1.54 })
      skin.update()
      heels(walker).forEach((heel, side) => {
        if (heel.y < 0.19) return
        point.y = Infinity
        for (const i of skin.feet[side]) {
          const v = skin.at(i)
          if (v.y < point.y) point.copy(v)
        }
        if (point.y > 0.006) return
        draw()
        push.push(shade(point))
      })
    }
    check(push.length >= 2 && Math.min(...push) > 170, 'Lost toe-off contact: ' + push)
    const street = guard(makePerson('ilie'))
    const police = guard(makePerson('inspector', 1))
    return { lifted, planted, push, edgeDelta, streetMm: street, officerMm: police }
  } finally {
    target.dispose()
    renderer.dispose()
  }
}

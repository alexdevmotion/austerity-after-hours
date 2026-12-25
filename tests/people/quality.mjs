import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { makePerson, preloadPeople, setCastQuality } from '../../src/models/people.ts'

function check(ok, message) {
  if (!ok) throw new Error(message)
}

const material = (actor) => actor.root.children[0].getObjectByProperty('isSkinnedMesh', true).material

// Hold the camera, poses and lighting still so a return to the same preset
// must restore the exact framebuffer, including hair and the alpha masks.
export async function checkCastQuality() {
  await preloadPeople()
  setCastQuality(1)
  const scene = new Scene()
  const camera = new PerspectiveCamera(26, 1.6, 0.05, 30)
  camera.position.set(0, 1.61, -1.67)
  camera.lookAt(0, 1.38, 0)
  const key = new DirectionalLight(0xffdfb8, 2.1)
  key.position.set(1, 2, -2)
  scene.add(key, new HemisphereLight(0xdfedff, 0xd4c0bb, 1.3))
  const actors = [makePerson('ilie'), makePerson('builder', 28)]
  actors.forEach((actor, index) => {
    actor.root.position.x = index ? -0.3 : 0.3
    actor.animate(1.7, 0, false, false)
    scene.add(actor.root)
  })
  const maps = actors.flatMap((actor) => [material(actor).map, material(actor).normalMap])
  const originals = maps.map((texture) => texture.image)
  // Performance keeps the crowd on the 1024 maps it has always had.
  const crowd = material(makePerson('citizen', 7, 'shopper')).map
  const sharp = crowd.image
  const renderer = new WebGLRenderer()
  renderer.setSize(384, 240)
  const gl = renderer.getContext()
  const handle = (texture) => renderer.properties.get(texture).__webglTexture
  const reduced = new Set()
  let count
  function draw(q) {
    const changed = (q === 0) !== (maps[0].image !== originals[0])
    const old = maps.map(handle)
    setCastQuality(q)
    check(q === 0 ? crowd.image.width === 1024 : crowd.image === sharp, 'wrong crowd atlas')
    for (const [i, map] of maps.entries()) {
      if (old[i]) check(gl.isTexture(old[i]) === !changed, 'wrong GL texture lifetime')
      const size = (i % 2 ? 1536 : 3072) / (q === 0 ? 2 : 1)
      check(map.image.width === size && map.image.height === size, 'wrong atlas size')
      if (q === 0) reduced.add(map.image)
      else check(map.image === originals[i], 'original image lost')
    }
    renderer.render(scene, camera)
    count ??= renderer.info.memory.textures
    check(renderer.info.memory.textures === count, 'GPU texture count changed')
    check(
      maps.every((map) => gl.isTexture(handle(map))),
      'missing portrait texture'
    )
    const pixels = new Uint8Array(384 * 240 * 4)
    gl.readPixels(0, 0, 384, 240, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    check(gl.getError() === gl.NO_ERROR, 'WebGL error')
    return pixels
  }
  try {
    const full = draw(1)
    const half = draw(0)
    const spare = makePerson('ilie')
    spare.animate(1.7, 0, false, false, 0, { wardrobe: 'cojoc' })
    check(material(spare).map === maps[0], 'new coat duplicated the hero texture')
    check(actors[1].root.getObjectByName('Distant').material.map === maps[2], 'Mara LOD lost its atlas')
    const same = (a, b) => a.every((byte, i) => byte === b[i])
    check(!same(full, half), 'render did not sample the new images')
    check(same(half, draw(0)), 'repeated Performance changed the image')
    check(same(full, draw(2)) && same(full, draw(1)), 'original pixels not restored')
    check(same(half, draw(0)) && reduced.size === 4, 'reduced images not reused')
    check(same(full, draw(1)), 'second restore changed the image')
    return { maps: maps.length, reduced: reduced.size, textures: count }
  } finally {
    setCastQuality(1)
    renderer.dispose()
  }
}

import * as T from 'three'
import { makePerson, preloadPeople, setCastQuality, type PersonAction } from '../../src/models/people.ts'
import { goalkeeper, hagi, wallMen } from '../../src/models/legends/hagi-kit.ts'
import { nadiaKit } from '../../src/models/legends/nadia.ts'

/** Look at the cast without the city. Open /scripts/people/studio.html on the
 * dev server and drive it from the console or a capture script:
 *
 *   studio.cast([['ilie', 0, undefined, { wardrobe: 'palton' }]])
 *   studio.view([0.3, 1.66, 1], [0, 1.6, 0], 24, 'dusk')
 *
 * People stand 0.9 m apart along X and face +Z. */
type Entry = [
  role: Parameters<typeof makePerson>[0],
  seed?: number,
  outfit?: Parameters<typeof makePerson>[2],
  action?: PersonAction,
  options?: { speed?: number; time?: number; kit?: 'hagi' | 'goalkeeper' | 'nadia' | 'wall'; turn?: number },
]
type P = [number, number, number]

const canvas = document.getElementById('stage') as HTMLCanvasElement
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(30, 1, 0.05, 60)
const hemi = new T.HemisphereLight()
const sun = new T.DirectionalLight()
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4, near: 0.1, far: 30 })
sun.shadow.bias = -0.0003
sun.shadow.normalBias = 0.02
const floor = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial())
floor.receiveShadow = true
scene.add(hemi, sun, sun.target, floor)

const lights = {
  /** The winter street around noon under thin cloud. */
  day: { sky: 0xdbecff, ground: 0xa7a0a0, fill: 1.66, sun: 0xffe2bd, power: 2.6, from: [4, 6, 5], back: 0x9aa0a6 },
  /** The default hour of the game: low, warm sun through haze. */
  dusk: {
    sky: 0xb9b6cc,
    ground: 0x8a7a74,
    fill: 1.15,
    sun: 0xffb271,
    power: 1.7,
    from: [-6, 2.6, 4],
    back: 0x8d7f7c,
  },
  /** Behind the head, to read ears, hair and the outline of a coat. */
  rim: { sky: 0xb4bccd, ground: 0x7d746c, fill: 0.9, sun: 0xffc795, power: 3, from: [4, 3.4, -6], back: 0x5e5b5e },
  /** One sodium lamp and a dark blue sky. */
  night: {
    sky: 0x3b4766,
    ground: 0x2c2a33,
    fill: 0.55,
    sun: 0xffb066,
    power: 1.5,
    from: [2, 5, 2.4],
    back: 0x14161f,
  },
}
export type Mood = keyof typeof lights

let people: ReturnType<typeof makePerson>[] = []
const studio = {
  T,
  scene,
  makePerson,
  kits: { hagi, goalkeeper, nadia: nadiaKit, wall: wallMen[0] },
  cast(entries: Entry[]) {
    for (const p of people) scene.remove(p.root)
    people = entries.map(([role, seed = 0, outfit, action, options = {}], i) => {
      const p = makePerson(role, seed, outfit, options.kit && studio.kits[options.kit])
      p.root.position.x = (i - (entries.length - 1) / 2) * 0.9
      p.root.rotation.y = Math.PI + (options.turn ?? 0)
      const { speed = 0, time = 2.4 + i * 0.71 } = options
      // Let the gait settle into the pose.
      for (let k = 40; k >= 0; k--) p.animate(time - k / 60, speed, false, false, 0, action ?? {})
      p.root.traverse((o) => (o.frustumCulled = false))
      scene.add(p.root)
      return p
    })
    return people
  },
  /** Ilie's overcoat and the body under it, for scripts/people/coat.mjs. */
  coat() {
    const worn = (wardrobe: 'courier' | 'palton') => {
      const [ilie] = studio.cast([['ilie', 0, undefined, { wardrobe }]])
      const found: T.SkinnedMesh[] = []
      ilie.root.traverse((o) => o instanceof T.SkinnedMesh && o.visible && found.push(o))
      return found
    }
    const body = worn('courier')
      .find((m) => m.name === 'Ilie')!
      .geometry.clone()
    // He takes the rucksack off before he puts the coat on.
    const part = body.attributes.uv1
    body.setIndex(Array.from(body.index!.array).filter((i) => Math.abs(part.getX(i) - 0.95) > 0.02))
    const shell = worn('palton').find((m) => m.geometry.userData.loose)!.geometry
    const list = (a: { count: number; getX(i: number): number }, n = 1) =>
      Array.from({ length: a.count * n }, (_, i) =>
        n === 1 ? a.getX(i) : (a as T.BufferAttribute).getComponent(Math.floor(i / n), i % n)
      )
    const pack = (g: T.BufferGeometry) => ({
      p: list(g.attributes.position as T.BufferAttribute, 3),
      i: list(g.index!),
    })
    return { shell: pack(shell), body: pack(body), loose: shell.userData.loose }
  },
  view(eye: P, at: P, fov = 30, mood: Mood = 'day') {
    const l = lights[mood]
    hemi.color.set(l.sky)
    hemi.groundColor.set(l.ground)
    hemi.intensity = l.fill
    sun.color.set(l.sun)
    sun.intensity = l.power
    sun.position.fromArray(l.from)
    scene.background = new T.Color(l.back)
    floor.material.color.set(l.back).multiplyScalar(0.7)
    renderer.setSize(innerWidth, innerHeight)
    camera.aspect = innerWidth / innerHeight
    camera.fov = fov
    camera.position.fromArray(eye)
    camera.updateProjectionMatrix()
    camera.lookAt(...at)
    renderer.info.reset()
    renderer.render(scene, camera)
    return { triangles: renderer.info.render.triangles, calls: renderer.info.render.calls }
  },
}
declare global {
  interface Window {
    studio: typeof studio
  }
}
preloadPeople().then(() => {
  setCastQuality(Number(new URLSearchParams(location.search).get('q') ?? 2))
  window.studio = studio
})

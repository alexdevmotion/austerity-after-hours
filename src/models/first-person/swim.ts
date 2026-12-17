import * as T from 'three'
import { wetArm, wetSkin } from './bather.ts'
import { swell } from '../../litoral/waters.ts'
import type { Simulation } from '../../simulation.ts'
import { strokeCurve, swimEffort } from '../water-sports.ts'

const tau = Math.PI * 2
const { lerp, clamp, smoothstep: smooth } = T.MathUtils

// Camera-space wrist offset, height over the moving surface and reach.
// The last three columns cup the fingers and lead with the thumb on entry.
// Both strokes share the same phases as the shoulder and breathing rig.
const pull = [
  [0.113, 0.043, 0.422, -0.071, 0.153, -0.304],
  [0.216, 0.039, 0.382, 0.163, 0.107, -0.216],
  [0.422, -0.017, 0.303, 0.318, -0.394, -0.54],
  [0.501, -0.099, 0.171, 0.423, -0.683, -0.92],
  [0.328, -0.173, 0.096, -0.13, -0.916, -1.16],
  [0.169, -0.149, 0.139, -0.143, -0.414, -1.03],
  [0.102, -0.072, 0.214, -0.089, -0.146, -0.781],
  [0.088, 0.003, 0.302, -0.039, 0.111, -0.518],
  [0.086, 0.038, 0.385, -0.055, 0.282, -0.318],
  [0.091, 0.047, 0.417, -0.084, 0.294, -0.378],
]
const reach = [
  [0.208, 0.062, 0.409, -0.134, -0.035, -0.501],
  [0.194, -0.089, 0.452, -0.013, -0.407, -0.21],
  [0.226, -0.229, 0.381, 0.13, -0.921, -0.1],
  [0.281, -0.389, 0.218, 0.221, -1.022, 0.16],
  [0.287, -0.449, 0.061, 0.32, -1.093, 0.501],
  [0.295, -0.461, -0.192, 0.38, -1.071, 0.81],
  [0.31, -0.315, -0.325, 0.246, -1.34, 0.885],
  [0.383, -0.108, -0.282, 0.195, -1.723, 1.12],
  [0.469, 0.052, -0.128, -0.259, -1.797, 0.832],
  [0.484, 0.169, 0.054, -0.394, -1.563, -0.337],
  [0.405, 0.189, 0.251, -0.414, -0.543, -0.791],
  [0.291, 0.159, 0.357, -0.174, -0.154, -0.855],
]

/** The ocean draws over the immersed fingers using the true scene depth.
 * The dry equipment shader compresses depth to clear nearby masonry, so
 * only the skin swatch is shared. These arms read the actual wave. */
export function swimmerHands(swatch: T.Texture) {
  const root = new T.Group()
  root.visible = false
  root.name = 'Înot / strokes'
  const skin = wetSkin(swatch),
    shape = wetArm()
  const arms = [-1, 1].map((side) => {
    const mesh = new T.SkinnedMesh(shape, skin)
    const prefix = side === 1 ? 'Right' : 'Left'
    const palm = new T.Bone(),
      forearm = new T.Bone(),
      curl = new T.Bone()
    mesh.name = prefix + ' / swimmer hand'
    forearm.name = prefix + ' / swimmer arm'
    palm.name = prefix + ' / swimmer wrist'
    mesh.frustumCulled = false
    mesh.add(forearm, palm)
    curl.position.y = 0.091
    palm.add(curl)
    mesh.bind(new T.Skeleton([forearm, palm, curl]))
    root.add(mesh)
    return { side, mesh, palm, forearm, curl }
  })
  // Each emerging hand sheds a short fan of water. Position and gravity
  // are sampled analytically, so pausing or seeking a replay is stable.
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshPhongMaterial({
      color: 0xb8e6f4,
      emissive: 0x375667,
      shininess: 73,
      specular: 0xffffff,
      transparent: true,
      opacity: 0.71,
      depthWrite: false,
    }),
    76
  )
  spray.name = 'Stropi'
  spray.renderOrder = 980
  spray.frustumCulled = false
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(spray)
  const point = new T.Vector3(),
    forward = new T.Vector3(),
    across = new T.Vector3(),
    top = new T.Vector3(),
    basis = new T.Matrix4()
  const speck = new T.Object3D()
  let crawl = 0
  function aim(part: T.Object3D, x: number, y: number, z: number, roll: number) {
    forward.set(x, y, z).normalize()
    across.set(-z, 0, x).normalize()
    top.crossVectors(across, forward)
    part.quaternion.setFromRotationMatrix(basis.makeBasis(across, forward, top))
    part.rotateY(roll)
  }
  function update(g: Simulation, camera: T.PerspectiveCamera, dt: number, reset: boolean) {
    const w = g.life.aquatics
    const phase = w.phase,
      effort = swimEffort({ immersion: w.blend, effort: w.effort, phase })
    const narrow = clamp((1.36 - camera.aspect) / 0.91, 0, 1)
    const fit = 1 - 0.212 * narrow
    const base = swell(camera.position.x, camera.position.z, w.time, w.sea)
    const yaw = g.hero.yaw
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    const bias = 0.19 * (1 - w.dive)
    root.position.set(camera.position.x, base - bias, camera.position.z)
    root.rotation.y = yaw
    const fast = w.fast ? 1 : 0
    crawl = reset ? fast : crawl + clamp(fast - crawl, -dt / 0.235, dt / 0.235)
    const mix = smooth(crawl, 0, 1)
    const beat = phase * tau
    const flutter = Math.cos(beat + 0.244)
    let drops = 0
    for (const { side, mesh, palm, forearm, curl } of arms) {
      const offset = side < 0 ? (phase + 0.5) % 1 : phase
      const pose = (axis: number, rest: number) =>
        lerp(rest, lerp(strokeCurve(pull, phase, axis), strokeCurve(reach, offset, axis), mix), effort)
      const width = 1 - narrow * (0.35 + 0.198 * mix)
      const x = side * width * pose(0, 0.271 + 0.108 * Math.sin(beat))
      const z = -pose(2, 0.207 + 0.126 * flutter)
      const water = swell(
        camera.position.x + x * cos + z * sin,
        camera.position.z - x * sin + z * cos,
        w.time,
        w.sea
      )
      const y = pose(1, 0.012 + 0.023 * Math.sin(2 * beat)) + water - base
      mesh.position.set(x, y, z)
      const roll = pose(5, -0.211 - 0.27 * flutter)
      aim(palm, pose(3, 0.277 * Math.sin(beat)), pose(4, -0.052 - 0.157 * flutter), -1, roll)
      const fingerX = side * forward.x
      mesh.scale.set(side * fit, fit, fit)
      curl.rotation.x = -0.118 - 0.07 * (1 - effort) - 0.176 * mix * smooth(z, -0.422, -0.054)
      const reachHeight = smooth(y, 0.04, 0.18) * mix
      point.set(side * (0.266 + 0.119 * reachHeight) * (1 - 0.372 * narrow), -0.071 + 0.201 * reachHeight, 0.045)
      point.subVectors(mesh.position, point)
      aim(forearm, point.x * side, point.y, Math.min(point.z, -0.069), roll * 0.53)
      mesh.visible = y > -0.21 && z < 0.058
      // Tiny beads at the advancing edge break up the contact line.
      // Keep them at the water height, even when the swimmer looks down.
      const froth = smooth(w.dive, 0.74, 1) * (1 - smooth(Math.abs(y - 0.004), 0.008, 0.064))
      if (mesh.visible && froth > 0.01) {
        for (let i = 0; i < 18; i++) {
          // Foam trails in two broken lines along the edges of the palm.
          const age = (i * 0.382 + w.time * 3 + side * 0.275 + 1) % 1
          const along = ((i * 43) % 23) / 23
          const scatter = ((i * 13) % 19) / 19
          const edge = (i % 2 ? 1 : -1) * (0.027 + 0.022 * along + age * (0.014 + scatter * 0.047))
          const radius = (0.0026 + 0.0044 * scatter) * froth * Math.sin(Math.PI * age)
          speck.position.set(
            x + fit * (edge + fingerX * (0.077 + 0.061 * along)),
            water - base + 0.005 + 0.005 * Math.sin(beat + i),
            z - fit * (0.051 + along * 0.143 - age * 0.116)
          )
          speck.scale.set(radius * 0.97, radius * 0.58, radius * 1.54)
          speck.updateMatrix()
          spray.setMatrixAt(drops++, speck.matrix)
        }
      }
      if (effort < 0.2 || w.dive < 0.7) continue
      const pop = mix > 0.5 ? offset : (phase + 0.243) % 1
      if (pop > 0.297) continue
      for (let i = 0; i < 20; i++) {
        const d = ((i * 411) % 61) / 61
        const age = pop * lerp(1.42, 0.98, mix) - d * 0.056
        if (age < 0) continue
        const speed = (0.766 + 0.82 * (((i * 233) % 37) / 37)) * lerp(0.715, 1, mix)
        const height = age * (speed - 4.9 * age)
        if (height < 0) continue
        const angle = i * 2.399 + side * 0.55
        const r = (0.029 + age * 0.641) * (0.55 + 0.71 * d)
        const radius =
          (0.0018 + 0.0016 * d) *
          effort *
          Math.abs(2 * mix - 1) *
          smooth(age, 0, 0.026) *
          (1 - smooth((age * 9.8) / speed, 0.75, 1))
        speck.position.set(
          side * (lerp(0.126, 0.229, mix) * width + r * Math.cos(angle)),
          height,
          -lerp(0.466, 0.559, mix) + r * Math.sin(angle) + age * Math.min(1.74, g.hero.speed * 0.61)
        )
        speck.scale.set(radius, radius * (1.17 + 0.818 * Math.abs(speed - 9.8 * age)), radius)
        speck.updateMatrix()
        spray.setMatrixAt(drops++, speck.matrix)
      }
    }
    spray.visible = drops > 0
    spray.count = drops
    if (drops) spray.instanceMatrix.needsUpdate = true
  }
  return { root, update }
}

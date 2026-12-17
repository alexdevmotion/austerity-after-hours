import * as T from 'three'
import { waters } from '../../carpati/terrain/shore.ts'

/** Oblique near plane in the reflected camera. Only what rises above
 * the reservoir appears in the water, even looking down from a cable car. */
export function reflectAcross(view: T.PerspectiveCamera, eye: T.PerspectiveCamera, level: number) {
  eye.position.copy(view.position)
  eye.position.y = 2 * level - eye.position.y
  eye.quaternion.copy(view.quaternion)
  eye.quaternion.x *= -1
  eye.quaternion.z *= -1
  eye.updateMatrixWorld()
  const p = eye.projectionMatrix.copy(view.projectionMatrix).elements
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -level + 0.026).applyMatrix4(eye.matrixWorldInverse)
  const { x, y, z } = plane.normal
  const d = plane.constant
  const divisor =
    (x * (Math.sign(x) + p[8])) / p[0] + (y * (Math.sign(y) + p[9])) / p[5] - z + (d * (1 + p[10])) / p[14]
  if (divisor < 0.012) return false
  const q = 2 / divisor
  p[2] = x * q
  p[6] = y * q
  p[10] = z * q + 1
  p[14] = d * q
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  return true
}

const basins = Object.values(waters)
export function alpineMirror(scene: T.Scene) {
  const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: true, stencilBuffer: false })
  target.texture.name = 'Carpați / reflexii pe lac'
  const uniforms = (scene.userData.passMirror = {
    image: { value: target.texture },
    plane: { value: 0 },
    weight: { value: 0 },
    matrix: { value: new T.Matrix4() },
  })
  const lakes: T.Object3D[] = []
  const visible: boolean[] = []
  const eye = new T.PerspectiveCamera()
  const box = new T.Box3()
  const clip = new T.Frustum()
  const pv = new T.Matrix4()
  const last = new T.Vector3(1e6, 0, 0)
  const prev = new T.Quaternion()
  let previous = -1,
    frame = 0
  return (
    renderer: T.WebGLRenderer,
    camera: T.PerspectiveCamera,
    mode: number,
    ground: T.Object3D,
    arms?: T.Object3D
  ) => {
    uniforms.weight.value = 0
    const v = camera.position
    if (!mode || v.x > -625 || v.z > -620 || v.y < 1.2) return
    clip.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    let best = -1,
      score = 0,
      fade = 0
    // A wide shot can include both an alpine lake and the lower reservoir.
    // Spend one additional draw pass on the larger projected patch only.
    for (let i = 0; i < basins.length; i++) {
      const { x, y, z, rx, rz } = basins[i]
      if (v.y < y + 0.08) continue
      const dx = Math.max(0, Math.abs(v.x - x) - rx),
        dz = Math.max(0, Math.abs(v.z - z) - rz)
      const reach = Math.hypot(dx, dz, v.y - y)
      if (reach > 535) continue
      box.min.set(x - rx - 14, y - 0.7, z - rz - 14)
      box.max.set(x + rx + 14, y + 0.7, z + rz + 14)
      if (!clip.intersectsBox(box)) continue
      const weight = (1 - Math.max(0, (reach - 282) / 253)) * Math.min(1, (v.y - y) * 1.6)
      const value = ((weight * rx * rz) / (reach + 20) ** 2) * (i === previous ? 1.32 : 1)
      if (score >= value) continue
      score = value
      best = i
      fade = weight
    }
    if (best < 0) return
    const h = basins[best].y
    if (!lakes.length)
      scene.getObjectByName('Transfăgărășan')?.traverse((o) => {
        if (o.userData.passLake) lakes.push(o)
      })
    if (!lakes.length) return
    const height = mode === 2 ? 466 : 300
    const width = Math.min(1024, Math.round(height * camera.aspect))
    const update =
      best !== previous ||
      width !== target.width ||
      height !== target.height ||
      mode === 2 ||
      frame++ % 2 === 0 ||
      Math.abs(camera.quaternion.dot(prev)) < 0.998 ||
      v.distanceToSquared(last) > 7
    if (update) {
      if (!reflectAcross(camera, eye, h)) return
      target.setSize(width, height)
      eye.zoom = mode === 2 ? 0.55 : 0.35
      const prior = renderer.getRenderTarget()
      const shadows = renderer.shadowMap.needsUpdate
      const showRoad = ground.visible,
        showHands = arms?.visible
      for (let i = 0; i < lakes.length; i++) {
        visible[i] = lakes[i].visible
        lakes[i].visible = false
      }
      if (arms) arms.visible = false
      ground.visible = false
      renderer.shadowMap.needsUpdate = false
      try {
        renderer.setRenderTarget(target)
        renderer.render(scene, eye)
      } finally {
        renderer.setRenderTarget(prior)
        renderer.shadowMap.needsUpdate = shadows
        ground.visible = showRoad
        if (arms) arms.visible = !!showHands
        lakes.forEach((m, i) => (m.visible = visible[i]))
      }
      last.copy(v)
      prev.copy(camera.quaternion)
      previous = best
      uniforms.matrix.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
      uniforms.plane.value = h
    }
    uniforms.weight.value = fade
  }
}

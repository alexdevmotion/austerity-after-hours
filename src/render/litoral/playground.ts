import * as T from 'three'
import { contact } from '../../models/forms.ts'
import type { Simulation } from '../../simulation.ts'
import { balls } from '../../litoral/pitches.ts'
import { distance } from '../../world.ts'

/** One shared skin and one shadow batch for all loose beach balls. Each
 * coloured panel follows the distance the rigid body has rolled. */
export function playground(scene: T.Scene) {
  const shape = new T.SphereGeometry(0.247, 24, 12).toNonIndexed()
  const colors = []
  const tint = new T.Color()
  const uv = shape.getAttribute('uv')
  for (let i = 0; i < uv.count; i += 3) {
    const stripe = Math.floor((uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) * 2)
    tint.set([0xffffe8, 0xee582b, 0xfff6d7, 0x197996, 0xfff5dd, 0xf8b514][stripe])
    for (let j = 0; j < 3; j++) colors.push(tint.r, tint.g, tint.b)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const batch = new T.InstancedMesh(shape, new T.MeshLambertMaterial({ vertexColors: true }), balls.length)
  batch.castShadow = batch.receiveShadow = true
  const pad = contact(new T.Group(), 1, 1)
  const spots = new T.InstancedMesh(pad.geometry, pad.material, balls.length)
  batch.name = 'Mingi de plajă'
  spots.name = 'Mingi de plajă · umbre'
  batch.frustumCulled = spots.frustumCulled = false
  const pose = new T.Object3D()
  const ring = new T.Mesh(
    new T.RingGeometry(0.94, 1, 44).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xffe26b, transparent: true, opacity: 0.83, depthWrite: false })
  )
  ring.name = 'Plajă · alegere'
  scene.add(batch, spots, ring)
  return (g: Simulation, cam: T.Camera) => {
    // On a shared towel the same E prompt can address a person, a radio
    // or a ball. Draw the ring from the actual interaction selection.
    const show =
      g.player.x > 1040 &&
      g.player.x < 1110 &&
      g.player.z > 680 &&
      g.player.z < 1130 &&
      !g.life.busy &&
      !g.hero.down &&
      !g.hero.fall &&
      !g.action.aiming &&
      !g.plan.panel
    const focus = show ? g.life.near?.focus : undefined
    ring.visible = !!focus
    if (focus) {
      const pulse = 1 + 0.037 * Math.sin(g.time * 4.1)
      ring.position.set(focus.x, 0.064, focus.z)
      ring.rotation.y = focus.yaw
      ring.scale.set(Math.max(0.36, focus.w * 0.5 + 0.17) * pulse, 1, Math.max(0.36, focus.d * 0.5 + 0.17) * pulse)
    }
    let n = 0
    for (const ball of g.life.beach.balls) {
      const a = ball.body
      if (!a?.active || distance(cam.position, a) > 61) continue
      pose.position.set(a.x, 0.289 + a.lift - 0.14 * a.immersion, a.z)
      pose.rotation.set(ball.spin, ball.heading, 0, 'YXZ')
      pose.scale.setScalar(1)
      pose.updateMatrix()
      batch.setMatrixAt(n, pose.matrix)
      pose.position.y = 0.042
      pose.rotation.set(0, 0, 0)
      pose.scale.setScalar(0.67 - Math.min(0.37, a.lift * 0.43))
      pose.updateMatrix()
      spots.setMatrixAt(n++, pose.matrix)
    }
    batch.count = spots.count = n
    batch.visible = spots.visible = n > 0
    if (n) batch.instanceMatrix.needsUpdate = spots.instanceMatrix.needsUpdate = true
  }
}

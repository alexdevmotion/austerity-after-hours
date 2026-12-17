import type * as T from 'three'
import { hullDistance } from '../../city/litoral/hulls.ts'
import { swell } from '../../litoral/waters.ts'
import { clamp, forward } from '../../world.ts'
import type { Simulation } from '../../simulation.ts'

export function aquaticCamera(g: Simulation, cam: T.PerspectiveCamera, hero: { root: T.Object3D }) {
  const w = g.life.aquatics
  const a = g.hero,
    sea = w.sea
  const wave = swell(a.x, a.z, w.time, sea)
  const blade = w.effort * (w.boat ? Math.sin(w.phase * 6.28) : Math.cos((w.phase - 0.39) * 6.28))
  cam.near = 0.042
  const look = forward(g.viewYaw, 1)
  if (g.firstPerson) {
    // Bow and water-level views never enter the moving body. The camera
    // tracks the local waterline independently of the horizon.
    const bow = forward(a.yaw, w.boat ? 1.424 : 0.353)
    const x = a.x + bow.x,
      z = a.z + bow.z
    const base = swell(x, z, w.time, sea)
    cam.position.set(x, base + (w.boat ? 0.773 : 0.316 + 0.038 * blade + (1 - w.blend) * 1.01), z)
    cam.rotation.set(-g.pitch, g.viewYaw, w.boat ? hero.root.rotation.z * 0.28 : 0.012 * blade, 'YXZ')
    cam.fov = w.boat ? 72 : 77
    hero.root.visible = w.boat
  } else {
    const narrow = clamp(1.48 / cam.aspect - 1, 0, 1.9)
    const focus = w.boat ? 0.978 : 1.04 - 0.896 * w.blend
    const tilt = clamp(g.pitch, -0.268, 0.969)
    const reach = (w.boat ? 6.88 : 3.626) + narrow * (w.boat ? 2.36 : 1.27) + 0.074 * Math.min(6, a.speed)
    const radius = reach * Math.cos(tilt)
    let back = radius
    // A continuous sweep avoids sending the lens into either side of the
    // wreck when rowing beside the bow. Lock short of the steel plating.
    const level = sea ? 0.23 * wave + 0.257 : 0.008
    const elevation = (w.boat ? 1.381 : 1.006) + reach * Math.sin(tilt) + 0.19 * narrow
    const settle = (d: number) => Math.min(1, d / (w.boat ? 3.4 : 2.27))
    const height = (d: number) => level + focus + 1.31 + settle(d) * (elevation - 1.31)
    for (let d = 0.21; d <= radius + 0.15; d += 0.16) {
      if (hullDistance(a.x - look.x * d, a.z - look.z * d, sea, height(d)) < 0.2) {
        back = Math.max(0.083, d - 0.25)
        break
      }
    }
    const x = a.x - look.x * back,
      z = a.z - look.z * back
    const base = swell(x, z, w.time, sea)
    const gap = settle(back)
    const y = Math.max(base + 0.315, height(back))
    cam.position.set(x, y, z)
    cam.lookAt(a.x + look.x * 1.35, level + focus + 0.16 * gap + 0.017 * blade, a.z + look.z * 1.35)
    cam.fov = (w.boat ? 54 : 58) + clamp(a.speed - 0.95, 0, 5) * 1.046 + narrow * 2.8
    hero.root.visible = back > 0.57 || w.boat
    if (!hero.root.visible) {
      cam.position.set(a.x + look.x * 0.21, wave + 0.347, a.z + look.z * 0.21)
      cam.rotation.set(-tilt, g.viewYaw, 0, 'YXZ')
      cam.fov = 75
    }
  }
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}

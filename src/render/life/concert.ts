import * as T from 'three'
import { beat, concertDuration, countIn, stagePose, type Concert } from '../../life/concert.ts'
import type { Simulation } from '../../simulation.ts'
import { distance } from '../../world.ts'
import type { Block } from './craft.ts'
import { deck, setPieces } from './concert-set.ts'
import { orchestra, soloist, crowd } from './concert-players.ts'

type Hero = { root: T.Group }
const pi = Math.PI
const { x, z, yaw } = stagePose
const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)')

/** Only the stage footprint persists in the simulation. The audience is
 * present for the cutaway and leaves the public footpaths unobstructed. */
export function concertStage(scene: T.Scene, city: Block) {
  const stage = new T.Group()
  stage.name = 'Sala Palatului / Cîntarea României'
  stage.position.set(x, 0, z)
  stage.rotation.y = yaw
  scene.add(stage)
  city.solids.push({ x, z: z + 3.2, w: 14, d: 6.4, height: deck, kind: 'wood' })
  city.overhangs.push(
    new T.Box3(new T.Vector3(x - 7, deck, z + 5.33), new T.Vector3(x + 7, 6.21, z + 6.4)),
    new T.Box3(new T.Vector3(x - 7, 5.32, z + 0.06), new T.Vector3(x + 7, 6.21, z + 0.68))
  )
  let beams: ReturnType<typeof setPieces> | undefined
  let band: ReturnType<typeof orchestra> | undefined
  let spectators: ReturnType<typeof crowd> | undefined
  return (g: Simulation) => {
    const range = distance(g.player, stagePose)
    stage.visible = range < 204
    if (!stage.visible) return
    beams ??= setPieces(stage, city.material)
    const show = g.life.concert
    const t = show?.time ?? g.time + g.life.panelTime
    beams(t, show)
    if (range < 64) band ??= orchestra(stage)
    if (show || g.life.panel === 'concert') spectators ??= crowd(stage)
    band?.(range, t, show)
    spectators?.(show)
  }
}

function frame(cam: T.PerspectiveCamera, eye: number[], target: number[], fov: number) {
  cam.position.set(x - eye[0], eye[1], z - eye[2])
  cam.lookAt(x - target[0], target[1], z - target[2])
  // Widen the shot on a narrow phone. On an ultrawide screen, preserve
  // enough head room above the players for the truss and the playbill.
  cam.fov = (2 * Math.atan(Math.tan((fov * pi) / 360) * Math.max(1, 1.56 / Math.max(0.7, cam.aspect))) * 180) / pi
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}

export function concertLobby(cam: T.PerspectiveCamera, hero: Hero) {
  hero.root.visible = false
  frame(cam, [1.34, 2.82, 10.44], [2.91, 2.77, -2.62], 40)
}

export function concertShot(show: Concert, cam: T.PerspectiveCamera, hero: Hero) {
  const t = show.time
  const pose = hero.root
  pose.position.set(x, deck + 0.019, z + 2.39)
  pose.rotation.set(0, 0, 0)
  pose.visible = true
  soloist(pose, show)
  if (reducedMotion && reducedMotion.matches) {
    frame(cam, [0, 3.54, 10.64], [0, 1.71, -2.25], 36)
    return
  }
  // The shifts in viewpoint happen at phrase boundaries. All four input
  // lanes and the camera's horizon stay fixed through each cut.
  const slow = Math.sin(t * 0.21)
  const phrase = Math.floor((t - countIn) / (16 * beat))
  if (phrase < 1 || phrase >= 4) {
    const u = (phrase < 1 ? t : concertDuration - t) / (countIn + 16 * beat)
    frame(cam, [1.14 * slow, 3.6 - 0.42 * u, 13.91 - u * 4.82], [0, 1.72 - 0.11 * u, -2.25], 36)
  } else if (phrase === 1) {
    frame(cam, [3.57 - t * 0.079, 2.81, 4.23], [0.41, 1.68, -2.39], 29)
  } else if (phrase === 2) {
    frame(cam, [-4.86 + 1.25 * slow, 3.15, 5.88], [-0.65, 1.54, -2.55], 31)
  } else {
    frame(cam, [1.94 * slow, 4.28, 2.73], [0, 1.8, -2.28], 30)
  }
}

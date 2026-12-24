import { groundY } from '../carpati/grade.ts'
import { inside, mountainClerks, villageWindows } from '../../carpati/places.ts'
import { trailStop } from '../../carpati/terrain.ts'
import type * as T from 'three'
import { hagiStations } from '../../legends/hagi/places.ts'
import type { Simulation } from '../../simulation.ts'
import type { Page } from '../../life/counters.ts'
import { place, type Lot } from '../../life/places.ts'
import { recipients } from '../../life/sunday.ts'
import { unireaFloor } from '../../outer-capital.ts'
import { clamp, forward, sites } from '../../world.ts'

type Spot = [x: number, depth: number, height: number]
type Portrait = [lot: Lot, eye: Spot, subject: Spot, fov: number]

// Frame an actual person just to the left of the open ledger. Both the
// employee and the foreground props belong to the same walkable set.
const portraits: Partial<Record<Page, Portrait>> = {
  seaClub: ['resort', [62.28, 101.45, 1.69], [65.2, 102.5, 1.359], 39],
  lakeClub: ['resort', [-58.7, 21.64, 1.68], [-56.02, 20.5, 1.36], 37],
  camp: ['resort', [1.04, 3.8, 1.72], [0, 6.8, 1.38], 37],
  forum: ['resort', [1.93, -114.46, 1.65], [-1, -113.5, 1.33], 37],
  loudspeaker: ['resort', [15.81, 93.51, 1.75], [17, 96.75, 1.36], 36],
  catalin: ['resort', [37.91, 1.8, 1.58], [39, 4.5, 1.32], 38],
  lostKey: ['resort', [55.48, 176.8, 0.43], [56, 177.5, 0.124], 32],
  stove: ['alimentara', [6.26, 24.76, 1.56], [5.19, 27.14, 1.14], 40],
  landing: ['alimentara', [20.47, 14.4, 1.8], [22.989, 16.91, 1.47], 43],
  phone: ['alimentara', [15.302, 23.124, 1.813], [16.637, 24.269, 0.936], 33],
  television: ['alimentara', [11.24, 24.27, 1.531], [12.046, 26.914, 1.24], 38],
  pipes: ['alimentara', [20.87, 24.36, 1.57], [21.37, 27.72, 1.35], 40],
  neighbour: ['alimentara', [20.931, 24.498, 1.526], [20.877, 27.775, 1.356], 36],
  ration: ['alimentara', [-5.21, 15.15, 1.66], [-6.46, 18, 1.42], 33],
  fruit: ['alimentara', [8.38, 9, 1.75], [9.67, 12.13, 1.42], 35],
  returns: ['alimentara', [-19.927, 10.348, 1.385], [-19.86, 12.51, 1.294], 32],
  shelf: ['alimentara', [-14.09, 15.01, 1.66], [-15.31, 18, 1.39], 36],
  basket: ['alimentara', [-1.42, 2.4, 1.61], [0.26, 5.63, 1.24], 36],
  foreman: ['factory', [-1.58, 2.26, 1.74], [0.27, 5.72, 1.28], 36],
  inspection: ['factory', [-7.96, 11.38, 1.96], [-10.19, 16.15, 1.36], 40],
  press: ['factory', [9.85, 9.43, 1.7], [8.02, 15.32, 1.84], 46],
  cafe: ['promenade', [-19.48, 15.33, 1.62], [-20.41, 18.42, 1.43], 35],
  paper: ['promenade', [-2.15, 7.44, 1.69], [-1.6, 10.43, 1.47], 37],
  parts: ['promenade', [18.73, 14.31, 1.71], [19.66, 17.41, 1.41], 37],
  hire: ['promenade', [29.44, 14.43, 1.7], [28.08, 17.37, 1.38], 37],
  bank: ['promenade', [7.14, 11.31, 1.68], [7.77, 14.12, 1.42], 36],
  host: ['village', [-4.4, 10.95, 1.44], [-5.31, 14.58, 1.23], 36],
  pen: ['village', [-8.294, 19.577, 0.946], [-10.867, 20.511, 0.521], 35],
  table: ['village', [1.73, 17.23, 1.96], [4.12, 21.48, 1.21], 39],
}
function compose(cam: T.PerspectiveCamera, shot: Portrait, offset: number, portrait = false) {
  const [lot, eye, target, fov] = shot
  const p = place(lot, eye[0], eye[1]),
    s = place(lot, target[0], target[1])
  cam.position.set(p.x, eye[2], p.z)
  cam.lookAt(s.x, target[2], s.z)
  cam.fov = fov
  const pan = Math.atan(Math.tan((fov * Math.PI) / 360) * clamp(cam.aspect, 1.25, 2.26) * offset)
  cam.rotateY(-pan)
  if (portrait) cam.focus = Math.hypot(s.x - p.x, s.z - p.z, target[2] - eye[2]) * Math.cos(pan)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}

const desks = {
  ...mountainClerks,
  villageBread: villageWindows.bread.clerk,
  villagePost: villageWindows.post.clerk,
  postmark: villageWindows.post.clerk,
  hiker: inside(trailStop, -0.26, -1.23, 0.1),
  hagi: hagiStations.hagi,
  hagiResult: hagiStations.hagi,
}
export function conversation(g: Simulation, cam: T.PerspectiveCamera, hero: T.Group) {
  const { panel, shift, result, atKiosk } = g.life
  if (panel && Object.hasOwn(desks, panel)) {
    const clerk = desks[panel as keyof typeof desks]
    const high = groundY(clerk)
    const p = inside(clerk, panel === 'control' ? -0.78 : 0.78, panel === 'hiker' ? 2.78 : 2.43)
    cam.position.set(p.x, high + 1.64, p.z)
    cam.lookAt(clerk.x, high + 1.37, clerk.z)
    cam.fov = cam.aspect < 1 ? 51 : 37
    if (cam.aspect > 1)
      cam.rotateY(
        -Math.atan(
          Math.tan((Math.PI * cam.fov) / 360) * Math.min(cam.aspect, 2.45) * (cam.aspect < 1.38 ? 0.5 : 0.404)
        )
      )
    else cam.rotateX(-0.265)
    cam.focus = Math.hypot(p.x - clerk.x, p.z - clerk.z)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    hero.visible = false
    return
  }
  const queue = g.life.queue,
    chat = queue?.conversation
  if (queue && chat !== undefined && !panel) {
    // Let the first exchange play in profile. At the threshold reverse
    // the shot into the shop, leaving both aisles free for the customers.
    const narrow = Math.max(0, 1.41 - cam.aspect) * 26
    const outside = chat < 2
    const u = outside ? chat * 0.5 : (chat - 2) / 3
    const a = queue.people[queue.seats - 2].body,
      b = queue.people[queue.seats - 1].body
    const x = (a.x + b.x) * 0.5,
      z = (a.z + b.z) * 0.5
    const eye = outside
      ? place('alimentara', -2.15 - 0.48 * u, 10.24 + 0.52 * u)
      : place('alimentara', -3.52 + 0.22 * u, 14.13 - 0.45 * u)
    cam.position.set(eye.x, outside ? 1.53 : 1.64, eye.z)
    cam.lookAt(x, outside ? 1.416 : 1.393, z)
    cam.focus = Math.hypot(x - eye.x, z - eye.z)
    cam.fov = (outside ? 35 : 38) + narrow
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    hero.visible = true
    return
  }
  if (shift) {
    const press = shift.line === 'press'
    compose(
      cam,
      press
        ? ['factory', [5.83, 10.12, 2.29], [8, 15.21, 1.21], 41]
        : ['factory', [-10.33, 10.52, 2.52], [-7.89, 14.94, 1.15], 39],
      0.085
    )
    hero.visible = true
    return
  }
  if (!panel) return
  const atConsole = panel === 'valves' || (panel === 'aviz' && g.state.upstairs)
  if (panel === 'bill' || panel === 'register' || atConsole) {
    // Look past the contact into the street. The camera has to work from
    // either side of the seal, regardless of how Ilie approached it.
    if (atConsole) {
      // Both handwheels should sit to the left of the paper.
      cam.position.set(sites.desk.x - 5.3, 7.31, sites.desk.z - 0.3)
      cam.lookAt(sites.desk.x + 1.7, 6.86, sites.desk.z)
      cam.focus = 7
      cam.fov = 39
    } else {
      const actor = g.cast[panel === 'bill' ? 0 : 1]
      if (!actor.active || actor.down || actor.fall) return
      const eye = forward(actor.yaw + (panel === 'bill' ? 0.18 : -0.25), 2.64)
      cam.position.set(actor.x + eye.x, 1.54, actor.z + eye.z)
      cam.lookAt(actor.x, 1.29, actor.z)
      cam.focus = 2.64
      cam.fov = 35
    }
    cam.rotateY(
      -Math.atan(Math.tan((Math.PI * cam.fov) / 360) * clamp(cam.aspect, 1.25, 2.26) * (atConsole ? 0.455 : 0.42))
    )
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    hero.visible = false
    return
  }
  if (panel === 'waybill' && g.life.sunday.receipt) {
    const { pos: p, name } = recipients[g.life.sunday.receipt.route]
    const sign = Math.cos(p.yaw)
    const actor = g.life.residents.byName(name)
    if (!actor?.active || actor.fall || actor.down) return
    cam.position.set(actor.x - 0.62 * sign, 1.58, actor.z - 2.85 * sign)
    cam.lookAt(actor.x, 1.23, actor.z)
    cam.fov = 38
    cam.focus = 2.79
    cam.rotateY(-Math.atan(Math.tan((Math.PI * 38) / 360) * clamp(cam.aspect, 1.25, 2.26) * 0.39))
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return
  }
  if (panel === 'peco') {
    cam.position.set(-672.54, 1.58, 349.98)
    cam.lookAt(-673, 1.46, 347)
    cam.fov = 35
    cam.focus = 2.96
    cam.rotateY(-Math.atan(Math.tan((Math.PI * 35) / 360) * clamp(cam.aspect, 1.25, 2.26) * 0.39))
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    hero.visible = false
    return
  }
  if (panel === 'wireless') {
    // At a narrow desk the programme card sits below the receiver. Leave
    // both ends of the wavelength scale in view as the needle travels.
    const vertical = cam.aspect <= 1
    const compact = !vertical && (cam.aspect < 1.39 || window.innerWidth < 912)
    const half = vertical
      ? Math.max(0.705, 0.401 / cam.aspect)
      : Math.max(0.31, (compact ? 0.714 : 0.608) / cam.aspect)
    const fov = (2 * Math.atan(half) * 180) / Math.PI
    compose(
      cam,
      ['alimentara', [10.359, 26.04, 1.668], [10.554, 27.14, 1.437], fov],
      vertical ? 0 : ((compact ? 0.48 : 0.39) * cam.aspect) / clamp(cam.aspect, 1.25, 2.26),
      true
    )
    if (vertical) {
      const tilt = Math.atan(half * 0.65)
      cam.rotateX(-tilt)
      cam.focus *= Math.cos(tilt)
      cam.updateMatrixWorld()
    }
    hero.visible = false
    return
  }
  if (panel === 'broadcast') {
    const horizontal = (2 * Math.atan(0.857 / (1.59 * cam.aspect)) * 180) / Math.PI
    compose(cam, ['alimentara', [11.985, 25.543, 1.218], [12.055, 27.068, 1.128], Math.max(33, horizontal)], 0)
    hero.visible = false
    return
  }
  if (panel === 'clothes') {
    // The try-on uses the in-world fitting room and the actual player rig.
    // Only the visual transform changes. The player retains their place.
    const { x, z } = unireaFloor.fitting
    hero.position.set(x, 0.052, z)
    hero.rotation.set(0, g.life.rotation, 0)
    hero.visible = true
    cam.position.set(x + 0.15, 1.18, z - 3.52)
    cam.lookAt(x, 1.01, z)
    cam.focus = 3.46
    cam.fov = 36
    cam.rotateY(-Math.atan(Math.tan(Math.PI * 0.1) * clamp(cam.aspect, 1.25, 2.26) * 0.39))
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return
  }
  if (panel === 'electro' || panel === 'pots') {
    const z = panel === 'electro' ? 1065 : 1078.64
    cam.position.set(13.13, 1.73, z - 3.74)
    cam.lookAt(11.72, 1.55, z)
    cam.fov = 41
    cam.rotateY(-0.215)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    hero.visible = false
    return
  }
  const key =
    panel === 'confirm'
      ? 'pen'
      : panel === 'draw' || (panel === 'article' && atKiosk)
        ? 'paper'
        : panel === 'cec'
          ? 'bank'
          : panel === 'slip' && result
            ? result.line
            : panel
  const shot = portraits[key === 'reply' ? 'landing' : key]
  if (!shot) return
  compose(
    cam,
    shot,
    key === 'phone' && g.life.family.portrait ? 0.495 : key === 'pen' ? 0.361 : 0.39,
    !['television', 'landing'].includes(key)
  )
  if (key === 'pen') cam.focus -= 0.307
  hero.visible = false
}

/** The chosen handwheel and the console, until the water moves. */
export function valveShot(g: Simulation, cam: T.PerspectiveCamera, hero: T.Group) {
  const { x, z } = sites.desk
  const side = g.state.supply === 'block' ? 1 : -1
  const push = 0.15 * g.valve
  cam.position.set(x - 0.32 + push, 6.87, z + side * 0.98)
  cam.lookAt(x + 1.39, 6.67, z + side * 0.74)
  cam.fov = 38
  cam.focus = 1.76 - push
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  hero.visible = false
}

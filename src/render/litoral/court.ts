import * as T from 'three'
import { Batch, surface } from '../../city/batch.ts'
import { lathe, slab } from '../../city/litoral/shape.ts'
import { coast } from '../../litoral.ts'
import type { Beach } from '../../litoral/beach.ts'
import { team } from '../../litoral/pitches.ts'
import { makePerson } from '../../models/people.ts'
import { ballAt, type Volleyball } from '../../litoral/volleyball.ts'
import { clamp, distance } from '../../world.ts'
import type { Block } from '../life/craft.ts'
import { atlasInk } from '../ink.ts'

const { x, z } = coast.court
type Model = ReturnType<typeof makePerson>

function poles(city: Block, group: T.Group) {
  const g = new Batch(undefined, city.solids, city.overhangs)
  g.frame(x, z)
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    slab(g, 0, 0.027, s * 9, 9.1, 0.084, 0x296886)
    slab(g, s * 4.5, 0.027, 0, 0.083, 18.05, 0x296886)
    slab(g, 0, 0.027, s * 3, 8.94, 0.057, 0x528698)
    for (const a of [-1, 1]) {
      g.box(s * 4.54, 0.038, a * 9.04, 0.177, 0.068, 0.174, 0x356572, true)
    }
    const u = s * 5.22
    lathe(
      g,
      u,
      0,
      [
        [-0.024, 0.071],
        [2.65, 0.071],
        [2.71, 0.034],
        [2.71, 0],
      ],
      0xd7e9e9,
      12
    )
    lathe(
      g,
      u,
      0,
      [
        [0.016, 0.134],
        [0.12, 0.148],
        [1.6, 0.142],
        [1.75, 0.128],
        [1.75, 0.071],
      ],
      0x185b80,
      16
    )
    for (const h of [0.12, 0.21, 1.52, 1.68, 2.4])
      lathe(
        g,
        u,
        0,
        [
          [h, 0.129],
          [h + 0.014, 0.15],
          [h + 0.066, 0.15],
          [h + 0.079, 0.12],
        ],
        0xf8cb42,
        12
      )
    g.solid(u, 0, 0.276, 0.29, 2.7)
    for (let i = 0; i < 8; i++)
      g.box(4.54 * s, 2.43 + i * 0.09, 0, 0.043, 0.09, 0.043, i % 2 ? 0xef4825 : 0xfff6d2)
    for (const h of [1.32, 2.32]) g.strut([4.94 * s, h, 0], [u, h + 0.039, 0], 0.024, 0xf9efdb)
  }
  g.solid(0, 0, 10.22, 0.058, 2.36)
  for (let i = -38; i <= 38; i++) {
    const u = (4.94 * i) / 38,
      y = 0.064 * ((i * i) / (38 * 38))
    g.box(u, 1.78 + y, 0, 0.013, 0.95, 0.012, 0x203649)
  }
  for (let i = 0; i < 12; i++) {
    const u = 4.94 * (i / 6 - 1),
      v = u + 4.94 / 6
    const a = ((i - 6) ** 2 * 0.064) / 36,
      b = ((i - 5) ** 2 * 0.064) / 36
    for (let j = 0; j <= 8; j++) {
      const y = 1.258 + j * 0.127
      g.strut(
        [u, y + a, 0],
        [v, y + b, 0],
        j === 8 ? 0.064 : j === 0 ? 0.033 : 0.013,
        j === 8 ? 0xfff5cd : j === 0 ? 0xd9d8bd : 0x142536
      )
    }
  }
  for (const s of [-1, 1]) g.box(s * 4.94, 1.83, 0, 0.038, 1.056, 0.045, 0xfff2d3)
  g.emit(group, city.material, 'Cupa B.T.T. / fileu')
}

// Six leather panels. Project each face of a cube onto the sphere so
// the seams meet cleanly at the corners, independently of sphere UVs.
function volleyball() {
  const geometry = new T.BoxGeometry(1, 1, 1, 24, 24, 24)
  const pos = geometry.getAttribute('position'),
    uv = geometry.getAttribute('uv')
  const cols = []
  const tan = new T.Color(0xfff9d1),
    blue = new T.Color(0x032f69),
    red = new T.Color(0xed4218)
  const v = new T.Vector3()
  const panelCount = pos.count / 6
  for (let i = 0; i < pos.count; i++) {
    const j = Math.floor(i / panelCount)
    const a = j < 2 ? uv.getX(i) : uv.getY(i),
      b = j < 2 ? uv.getY(i) : uv.getX(i)
    const border = (a * 3) % 1 === 0 || b === 0 || b === 1
    const c = a > 0.333 && a < 0.667 ? (j % 2 ? red : blue) : tan
    const t = border ? 0.52 : 1
    cols.push(c.r * t, c.g * t, c.b * t)
    v.fromBufferAttribute(pos, i)
      .normalize()
      .multiplyScalar(border ? 0.1037 : 0.105)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  geometry.computeVertexNormals()
  geometry.clearGroups()
  const ball = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.64, emissive: 0x342509 })
  )
  ball.castShadow = ball.receiveShadow = true
  const rim = new T.Mesh(
    new T.SphereGeometry(0.122, 20, 14),
    new T.MeshBasicMaterial({ side: T.BackSide, color: 0x072037, toneMapped: false })
  )
  rim.name = 'Contur / volei'
  ball.add(rim)
  return ball
}

/** Reconstruct the visible part of the last throw. Sampling the underlying
 * parabola makes this stable on fast panels, in replays and on slow GPUs.
 * The strip faces the viewer even when the ball is coming straight at us. */
function flightPath(group: T.Group) {
  const samples = 12
  const strip = new T.BufferGeometry()
  const points = new T.Float32BufferAttribute(new Float32Array(samples * 6), 3)
  points.setUsage(T.DynamicDrawUsage)
  const shades: number[] = [],
    triangles: number[] = []
  for (let i = 0; i < samples; i++) {
    const alpha = (1 - i / (samples - 1)) ** 1.8
    shades.push(1, 1, 1, alpha, 1, 1, 1, alpha)
    if (i > 0) triangles.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  }
  strip.setAttribute('position', points)
  strip.setAttribute('color', new T.Float32BufferAttribute(shades, 4))
  strip.setIndex(triangles)
  const ink = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  })
  ink.forceSinglePass = true
  const tail = new T.Mesh(strip, ink)
  tail.name = 'Urmă / volei'
  tail.frustumCulled = false
  group.add(tail)
  const side = new T.Vector3(),
    eye = new T.Vector3()
  return (cam: T.PerspectiveCamera, scale: number, m?: Volleyball) => {
    const f = m?.flight
    tail.visible = !!m && !!f && f.elapsed > 0.025 && !m.waiting
    if (!tail.visible || !f) return
    const span = f.span
    const hard = span < 1
    ink.color.set(hard ? 0xf2621a : 0x084369)
    ink.opacity = hard ? 0.84 : 0.68
    const duration = Math.min(f.elapsed, hard ? 0.154 : 0.183)
    for (let i = 0; i < samples; i++) {
      const r = i / (samples - 1)
      const t = f.elapsed - duration * r
      const p = ballAt(f, t),
        q = ballAt(f, t + 0.003)
      eye.set(cam.position.x - x - p.x, cam.position.y - p.y, cam.position.z - z - p.z)
      side
        .set(q.x - p.x, q.y - p.y, q.z - p.z)
        .cross(eye)
        .normalize()
      side.multiplyScalar(scale * (hard ? 0.087 : 0.068) * (1 - 0.83 * r))
      points.setXYZ(2 * i, p.x - side.x, p.y - side.y, p.z - side.z)
      points.setXYZ(2 * i + 1, p.x + side.x, p.y + side.y, p.z + side.z)
    }
    points.needsUpdate = true
  }
}
function cast() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = atlasInk(c)
  const ink = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
  for (const [offset, alpha] of [
    [0, 0.96],
    [0.41, 0.84],
    [0.81, 0.22],
    [1, 0],
  ])
    ink.addColorStop(offset, 'rgba(40,23,9,' + alpha + ')')
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, 64, 64)
  return new T.Mesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI * 0.5),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })
  )
}
function ellipse(color: number, inner = 0.919) {
  return new T.Mesh(
    new T.RingGeometry(inner, 1, 56).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color, toneMapped: false, transparent: true, depthWrite: false })
  )
}

export function court(scene: T.Scene, city: Block) {
  const group = new T.Group()
  group.name = 'Cupa B.T.T.'
  scene.add(group)
  poles(city, group)
  const players = new T.Group()
  group.add(players)
  players.position.set(x, 0, z)
  const ball = volleyball()
  const trail = flightPath(players)
  const shadow = cast(),
    target = ellipse(0x073f5c, 0.89),
    ring = ellipse(0xffc419, 0.926),
    you = ellipse(0x20e5ef, 0.9)
  const landing = ellipse(0xffd954, 0.65)
  const athletes: Model[] = []
  players.add(ball, shadow, target, ring, you, landing)
  const shoe = shadow.material.clone()
  const shadows = Array.from({ length: 4 }, () => new T.Mesh(shadow.geometry, shoe))
  for (const piece of shadows) players.add(piece)
  const tint = new T.Color()
  return (cam: T.PerspectiveCamera, hero: Model, time: number, beach: Beach, game?: Volleyball) => {
    group.visible = !!game || distance(cam.position, coast.court) < 204
    if (!group.visible) return
    players.visible = !!game || distance(cam.position, coast.court) < 61
    if (!players.visible) return
    if (!athletes.length) {
      for (let i = 0; i < 3; i++) {
        const person = makePerson('citizen', i, 'sportiv')
        person.root.name = ['Dana · I', 'Mircea · I', 'Ana · II'][i]
        players.add(person.root)
        athletes.push(person)
      }
    }
    const p = game?.ball
    const loose = beach.courtBall
    const body = loose.body
    ball.visible = shadow.visible = !!p || !!body?.active
    ball.position.set(p?.x ?? (body?.x ?? x) - x, p?.y ?? 0.111 + (body?.lift ?? 0), p?.z ?? (body?.z ?? z) - z)
    ball.rotation.set(p ? time * 6.11 : loose.spin, 0.63 + (p ? time * 3.161 : loose.heading), 1.29)
    const depth = Math.hypot(
      cam.position.x - x - ball.position.x,
      cam.position.z - z - ball.position.z,
      cam.position.y - ball.position.y
    )
    // Keep a minimum visual angle above the sand. At the hand the ball
    // always returns to its calibrated 21 cm diameter.
    const air =
      game && !game.waiting && game.flight ? clamp(Math.min(game.left * 8, game.flight.elapsed * 8), 0, 1) : 0
    const size = 1 + air * clamp(depth * 0.088 - 1, 0, 1.12)
    ball.scale.setScalar(size)
    ball.children[0].visible = !!game && !game.waiting
    trail(cam, size, game)
    shadow.position.set(ball.position.x, 0.042, ball.position.z)
    shadow.scale.setScalar(0.32 + ball.position.y * 0.051)
    shadow.material.opacity = 0.93 - clamp(ball.position.y * 0.079, 0, 0.46)
    landing.visible = !!p && p.y > 1.3
    landing.position.copy(shadow.position)
    landing.scale.setScalar(0.19)
    for (let i = 0; i < 4; i++) {
      const actor = i ? athletes[i - 1] : hero,
        ghost = shadows[i],
        a = game?.players[i]
      ghost.visible = !!a || !!i
      if (!a && !i) continue
      const guest = game ? undefined : beach.athletes[i - 1]
      if (guest?.hidden) {
        actor.root.visible = ghost.visible = false
        continue
      }
      const body = guest?.body?.active ? guest.body : undefined
      const mark = a ?? body ?? team[i - 1]
      const u = a ? a.x : mark.x - x,
        v = a ? a.z : mark.z - z
      ghost.position.set(u, 0.037, v)
      ghost.scale.set(1 + 0.15 * (a?.jump ?? 0), 1, 0.59)
      actor.root.visible = true
      actor.root.position.set(u + (i ? 0 : x), 0.018 + (a?.jump ?? body?.lift ?? 0), v + (i ? 0 : z))
      actor.root.rotation.set(0, mark.yaw, body?.fall?.roll ?? 0, 'YXZ')
      actor.animate(time + (i ? 0.173 * i : 0), a?.speed ?? body?.speed ?? 0, false, false, body?.reaction ?? 0, {
        wardrobe: !i ? 'vacanta' : undefined,
        down: body?.down,
        volley: guest?.moving ? undefined : (a?.action ?? 'ready'),
        volleyPhase: a?.phase ?? 0,
        jump: a?.jump ?? 0,
        serving: game?.waiting && game.server === i && a?.action === 'ready',
        forward: a?.speed ?? body?.longitudinal ?? 0,
      })
    }
    you.visible = !!game
    target.visible = ring.visible = !!game?.hitting
    if (!game) return
    const a = game.players[0]
    you.position.set(a.x, 0.051, a.z)
    you.scale.setScalar(0.604 + 0.025 * Math.sin(time * 5))
    const f = game.flight
    if (f && game.hitting) {
      const den = clamp(game.left / game.window, 0, 1.8)
      const pos = f.mark
      target.position.set(pos.x, 0.052, pos.z)
      ring.position.set(pos.x, 0.056, pos.z)
      ring.material.color.set(game.canHit ? 0xd2ff2d : 0xff7c26)
      target.scale.setScalar(0.813)
      ring.scale.setScalar(0.86 + 0.54 * den)
    }
    ball.material.emissive.copy(tint.set(game.waiting ? 0x26130a : 0x2d0b03))
  }
}

export function matchShot(cam: T.PerspectiveCamera, m: Volleyball) {
  const near = m.players[0]
  const drift = near.x * 0.29 + m.ball.x * 0.161
  const serve = clamp((near.z - 6.46) * 0.39, 0, 1)
  const aspect = cam.aspect
  const back = clamp(1.48 / aspect - 1, 0, 2.4)
  cam.position.set(x + drift + 1.49, 6.32 + serve * 0.42 + back * 2.7, z + 13.68 + serve * 2.38 + back * 6.05)
  cam.lookAt(x + drift * 0.51, 1.32 + clamp(m.ball.y * 0.087, 0, 0.33), z + 2.55 + serve * 1.72)
  cam.fov = 52.5 + back * 0.85
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}

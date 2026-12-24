import * as T from 'three'
import { hostess, regular } from '../../../models/legends/dracula-inn.ts'
import { fires } from './air.ts'
import { chair, garlic, glassware, picture, rug, television } from './furniture.ts'
import { cookie } from './lights.ts'
import { Mason, type V } from './mason.ts'
import { metres, type Palette } from './materials.ts'
import type { Flame } from '../../../legends/dracula/plan.ts'

const { PI, sin, cos, floor, exp } = Math
const lamp: Flame = { room: 'hall', x: 1.62, y: 1.06, z: 0.62, power: 1, reach: 4, kind: 'lantern' }
const west = -3.1,
  east = 3.1,
  north = -2.6,
  south = 3,
  top = 2.55

/** Red checks, ironed on Sundays. */
function checks() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#d8d0c0'
  g.fillRect(0, 0, 128, 128)
  for (const [x, y, w, h] of [
    [0, 0, 64, 128],
    [0, 0, 128, 64],
  ]) {
    g.fillStyle = 'rgba(150,18,24,.62)'
    g.fillRect(x, y, w, h)
  }
  g.strokeStyle = 'rgba(40,10,10,.13)'
  for (let i = 0; i < 128; i += 4) {
    g.beginPath()
    g.moveTo(i, 0)
    g.lineTo(i, 128)
    g.moveTo(0, i)
    g.lineTo(128, i)
    g.stroke()
  }
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
function certificate() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 360
  const g = c.getContext('2d')!
  g.fillStyle = '#ded5bf'
  g.fillRect(0, 0, 512, 360)
  g.strokeStyle = '#5b4a3a'
  g.lineWidth = 5
  g.strokeRect(16, 16, 480, 328)
  g.fillStyle = '#2b2320'
  g.textAlign = 'center'
  g.font = '700 21px Barlow, sans-serif'
  g.fillText('CRUCEA ROȘIE · FILIALA CASTEL', 256, 60)
  g.font = '800 40px Barlow, sans-serif'
  g.fillText('ADEVERINȚĂ', 256, 118)
  g.font = '500 20px Barlow, sans-serif'
  g.fillText('Tov. Ilie a donat 200 ml sânge,', 256, 168)
  g.fillText('de bunăvoie și nesilit de nimeni.', 256, 196)
  g.fillText('Se eliberează spre a-i servi la un sandvici.', 256, 236)
  g.save()
  g.translate(398, 282)
  g.rotate(-0.24)
  g.strokeStyle = g.fillStyle = 'rgba(140,18,26,.86)'
  g.lineWidth = 4
  g.beginPath()
  g.arc(0, 0, 40, 0, 7)
  g.stroke()
  g.font = '800 34px Barlow, sans-serif'
  g.fillText('+', 0, 12)
  g.restore()
  g.font = 'italic 600 24px Georgia, serif'
  g.fillText('Contele, p. conformitate', 170, 300)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function shell(m: Mason) {
  const w = east - west,
    d = south - north
  m.at((west + east) / 2, 0, (north + south) / 2, 0, () => {
    m.patch('boards', [-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2])
  })
  const wall = (
    a: readonly [number, number],
    b: readonly [number, number],
    holes = [] as Parameters<Mason['wall']>[5]
  ) => m.dyed([0.94, 0.86, 0.74], () => m.wall('plaster', a, b, 0, top, holes))
  // The window over the valley is in the right-hand wall.
  wall([west, north], [east, north])
  wall(
    [east, north],
    [east, south],
    [{ s0: 1.35, s1: 2.75, y0: 0.95, y1: 2.05, depth: 0.34, reveal: 'plaster', pane: 'innpane' }]
  )
  wall([west, south], [west, north])
  m.patch('planks', [west, top, north], [east, top, north], [east, top, south], [west, top, south])
  for (let i = 0; i < 5; i++) {
    const x = west + 0.5 + i * 1.3
    m.beam('planks', [x, top - 0.09, north], [x, top - 0.09, south], 0.17, 0.19, 0.02)
  }
  // Boarding to the height of a chair back, where the coats rub.
  for (let i = 0; i < 26; i++) {
    const s = west + 0.12 + i * 0.24
    if (s < east) m.box('wood', s, 0, north + 0.02, 0.23, 1.02, 0.035, 0.008, { back: true, bottom: true })
  }
  m.box('wood', 0, 1.02, north + 0.04, w, 0.05, 0.08, 0.012)
  // Glazing bars and an embroidered half curtain.
  const z = north + 2.05
  m.beam('wood', [east + 0.2, 0.95, z], [east + 0.2, 2.05, z], 0.05, 0.05, 0.01)
  m.beam('wood', [east + 0.2, 1.62, z - 0.7], [east + 0.2, 1.62, z + 0.7], 0.05, 0.05, 0.01)
  m.box('wood', east - 0.04, 0.9, z, 0.24, 0.05, 1.6, 0.01)
}
function back(m: Mason) {
  // Two shelves of what there is: plum brandy, and jars of what there was.
  m.box('wood', -0.35, 0, north + 0.24, 3.5, 0.92, 0.42, 0.02)
  for (const y of [1.32, 1.72]) {
    m.box('wood', -0.35, y, north + 0.15, 3.3, 0.035, 0.26, 0.008)
    for (const s of [-1.9, -0.35, 1.2]) m.box('wood', s, y - 0.12, north + 0.12, 0.04, 0.12, 0.18, 0.006)
  }
  for (let i = 0; i < 17; i++) {
    const x = -1.86 + i * 0.185 + 0.02 * sin(i * 5.1)
    const tall = i % 5 === 2
    m.dyed(i % 3 ? [1, 1, 1] : [1.7, 1.15, 0.5], () =>
      m.turn(
        'bottle',
        x,
        1.755,
        north + 0.15,
        [
          [0.036, 0],
          [0.037, tall ? 0.2 : 0.17],
          [0.013, tall ? 0.27 : 0.23],
          [0.014, tall ? 0.32 : 0.27],
          [0.002, tall ? 0.322 : 0.272],
        ],
        10,
        true
      )
    )
    m.dyed([1.1, 1.05, 0.9], () => m.box('plaster', x, 1.8, north + 0.184, 0.045, 0.07, 0.006, 0.001))
  }
  for (let i = 0; i < 11; i++) {
    const x = -1.8 + i * 0.29
    const hue: V = i % 4 === 1 ? [2.2, 0.45, 0.25] : i % 4 === 3 ? [1.7, 1.5, 0.4] : [0.7, 1.05, 0.5]
    m.dyed(hue, () =>
      m.turn(
        'bottle',
        x,
        1.357,
        north + 0.15,
        [
          [0.055, 0],
          [0.06, 0.02],
          [0.06, 0.13],
          [0.045, 0.155],
        ],
        12,
        true
      )
    )
    m.dyed([1.2, 1.1, 0.9], () => m.turnFace('cloth', x, 1.52, north + 0.15, 0.058, 0.012, true, 12))
  }
  // The wireless and the bell for the forester's last glass.
  m.box('wood', 0.98, 0.92, north + 0.26, 0.5, 0.32, 0.24, 0.03)
  m.dyed([1.4, 1.15, 0.7], () => m.box('cloth', 0.9, 0.96, north + 0.385, 0.28, 0.23, 0.01, 0.004))
  for (const y of [1.0, 1.12]) m.turnFace('brass', 1.14, y, north + 0.39, 0.025, 0.02, false, 10)
  m.at(-2.35, 1.72, north + 0.05, 0, () => picture(m, 5, 0.46, 0.6, 0.06))
}
function bar(m: Mason) {
  const z = -1.12
  m.box('wood', -0.35, 0, z, 3.7, 1.02, 0.5, 0.02)
  for (let i = 0; i < 6; i++) {
    m.box('wood', -1.9 + i * 0.62, 0.16, z + 0.255, 0.5, 0.7, 0.03, 0.02, { back: true })
    m.box('wood', -1.9 + i * 0.62, 0.25, z + 0.275, 0.34, 0.52, 0.02, 0.012, { back: true })
  }
  m.dyed([0.62, 0.62, 0.62], () => m.box('steel', -0.35, 1.02, z + 0.02, 3.82, 0.045, 0.64, 0.016))
  m.beam('brass', [-2.15, 0.2, z + 0.42], [1.45, 0.2, z + 0.42], 0.035, 0.035, 0.014)
  for (let i = 0; i < 7; i++) glassware(m, -1.72 + (i % 4) * 0.1, 1.066, z - 0.03 + floor(i / 4) * 0.1)
  // Scales, soda siphon, a dish of pretzels under a cloche.
  m.box('enamel', 0.72, 1.066, z, 0.28, 0.1, 0.2, 0.03)
  m.beam('steel', [0.62, 1.16, z], [0.62, 1.32, z], 0.02)
  m.turnFace('steel', 0.62, 1.32, z, 0.12, 0.012, true, 18)
  m.dyed([0.6, 1.1, 1.5], () =>
    m.turn(
      'goblet',
      1.12,
      1.066,
      z - 0.02,
      [
        [0.05, 0],
        [0.056, 0.03],
        [0.056, 0.2],
        [0.03, 0.26],
        [0.02, 0.28],
      ],
      14,
      true
    )
  )
  m.box('steel', 1.12, 1.34, z - 0.01, 0.035, 0.07, 0.06, 0.012)
  m.beam('steel', [1.12, 1.4, z], [1.12, 1.33, z + 0.1], 0.02)
}
/** The tiled stove. It is lit, which in October needs an approval. */
function stove(m: Mason) {
  m.at(west + 0.5, 0, 0.35, 0, () => {
    m.box('soot', 0, 0, 0, 0.92, 0.12, 0.92, 0.02)
    m.dyed([0.52, 0.72, 0.5], () => {
      m.box('tiles', 0, 0.12, 0, 0.86, 0.86, 0.86, 0.03)
      m.box('tiles', 0, 0.98, 0, 0.92, 0.09, 0.92, 0.03)
      m.box('tiles', 0, 1.07, 0, 0.72, 0.92, 0.72, 0.03)
      m.box('tiles', 0, 1.99, 0, 0.8, 0.09, 0.8, 0.03)
    })
    m.box('iron', 0.435, 0.34, 0, 0.03, 0.26, 0.3, 0.01)
    for (let i = 0; i < 4; i++) m.box('ember', 0.452, 0.4 + i * 0.045, 0, 0.008, 0.016, 0.2)
  })
}
function tables(m: Mason) {
  for (const [x, z, w] of [
    [1.55, 0.72, 1.06],
    [-1.35, 0.95, 0.9],
  ]) {
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      m.beam(
        'wood',
        [x + sx * (w / 2 - 0.08), 0, z + sz * 0.32],
        [x + sx * (w / 2 - 0.08), 0.72, z + sz * 0.32],
        0.06
      )
    m.box('wood', x, 0.72, z, w, 0.035, 0.8, 0.01)
  }
  chair(m, -1.35, 1.52, PI)
  chair(m, 0.5, 0.74, PI / 2)
  chair(m, 1.95, 0.04, 0.35)
  // A lamp with a glass chimney, for when it is nineteen hundred hours.
  m.dyed([0.5, 0.8, 1], () =>
    m.turn(
      'polish',
      lamp.x,
      0.765,
      lamp.z,
      [
        [0.07, 0],
        [0.075, 0.02],
        [0.05, 0.08],
        [0.03, 0.13],
        [0.03, 0.16],
      ],
      14,
      true
    )
  )
  m.turn(
    'brass',
    lamp.x,
    0.92,
    lamp.z,
    [
      [0.036, 0],
      [0.036, 0.03],
      [0.014, 0.04],
    ],
    12
  )
}
/** Strings of it from every beam: she knows her neighbours. */
function strings(m: Mason) {
  let i = 0
  for (const x of [-2.6 + 0.0, -1.3, 0, 1.3, 2.6])
    for (const z of [-1.55, -0.55, 0.5]) {
      if (Math.abs(x) < 0.3 && z > -1) continue
      const drop = 0.2 + 0.09 * ((i * 7) % 3)
      m.at(x + 0.07 * sin(i * 3), top - 0.18, z + 0.12 * cos(i * 5), i, () => {
        m.beam('rope', [0, 0, 0], [0, -drop, 0], 0.008)
        m.at(0, -drop, 0, 0, () => garlic(m, 1.25))
      })
      i++
    }
}
/** What a volunteer donor is entitled to. */
function meal(m: Mason) {
  const y = 0.772
  m.dyed([1.2, 1.18, 1.1], () => m.turnFace('polish', 1.28, y, 0.86, 0.13, 0.014, true, 24))
  for (const [x, z, a] of [
    [1.24, 0.84, 0.4],
    [1.32, 0.88, 0.5],
  ])
    m.at(x, y + 0.014, z, a, () => {
      m.dyed([1.05, 0.72, 0.4], () => m.box('plaster', 0, 0, 0, 0.13, 0.022, 0.09, 0.01))
      m.dyed([1.5, 0.5, 0.42], () => m.box('enamel', 0.004, 0.022, 0.003, 0.125, 0.01, 0.094, 0.004))
      m.dyed([1.05, 0.72, 0.4], () => m.box('plaster', 0, 0.032, 0, 0.13, 0.024, 0.09, 0.011))
    })
  glassware(m, 1.5, y, 0.95)
}

/** The taproom of the Golden Crown at Tiha Bârgăului, seen from the table
 * by the stove. Its own small scene, built when somebody first asks. */
export function inn(quality: number, look: Palette) {
  const scene = new T.Scene()
  scene.name = 'Hanul Coroana de Aur'
  scene.fog = new T.Fog(0x191210, 4, 30)
  scene.background = new T.Color(0x0c0908)
  const pane = new T.MeshBasicMaterial({ color: 0x223044 })
  const m = new Mason()
  shell(m)
  back(m)
  bar(m)
  stove(m)
  tables(m)
  strings(m)
  m.at(-2.5, 0, -1.9, 0.5, () => television(m))
  m.at(1.15, 0.006, 1.2, 0.06, () => rug(m, 3.9, 2.6))
  const add = (from: Mason, into: T.Object3D) => {
    for (const [name, geometry] of from.build((mat) => (mat === 'innpane' ? 1 : metres(mat)))) {
      const mesh = new T.Mesh(geometry, name === 'innpane' ? pane : look.get(name))
      mesh.castShadow = name !== 'innpane'
      mesh.receiveShadow = true
      mesh.matrixAutoUpdate = false
      into.add(mesh)
    }
  }
  add(m, scene)
  const cloth = new T.MeshStandardMaterial({ map: checks(), roughness: 0.95, side: T.DoubleSide })
  for (const [x, z, w] of [
    [1.55, 0.72, 1.14],
    [-1.35, 0.95, 0.98],
  ]) {
    const sheet = new T.BoxGeometry(w, 0.22, 0.88)
    const uv = sheet.getAttribute('uv'),
      n = sheet.getAttribute('normal'),
      p = sheet.getAttribute('position')
    for (let i = 0; i < uv.count; i++) {
      const flat = Math.abs(n.getY(i)) > 0.5
      uv.setXY(
        i,
        (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) * 9,
        (flat ? p.getZ(i) : p.getY(i) + (n.getZ(i) + n.getX(i)) * 0.33) * 9
      )
    }
    const mesh = new T.Mesh(sheet, cloth)
    mesh.position.set(x, 0.655, z)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  const treat = new T.Group()
  const plate = new Mason()
  meal(plate)
  add(plate, treat)
  const paper = new T.Mesh(
    new T.PlaneGeometry(0.3, 0.21).rotateX(-PI / 2).rotateY(0.28),
    new T.MeshStandardMaterial({ map: certificate(), roughness: 0.95 })
  )
  paper.position.set(1.62, 0.77, 0.98)
  paper.receiveShadow = true
  treat.add(paper)
  scene.add(treat)

  const flame = fires([lamp])
  scene.add(flame.mesh)
  // The same set of lamps as in the castle, so nothing is compiled twice.
  const soft = new T.HemisphereLight(0x8793a8, 0x4a3424, 0.4)
  const ray = new T.DirectionalLight(0xffffff, 1)
  ray.castShadow = true
  ray.shadow.mapSize.setScalar(quality ? 1024 : 512)
  ray.shadow.bias = -0.0005
  ray.shadow.normalBias = 0.02
  Object.assign(ray.shadow.camera, { left: -4, right: 4, top: 3, bottom: -3, near: 0.5, far: 14 })
  ray.position.set(8, 4.1, 1.2)
  ray.target.position.set(0, 0.6, -0.4)
  const bulb = new T.SpotLight(0xffc27a, 46, 9, 1.02, 0.95, 1.7)
  bulb.castShadow = true
  bulb.shadow.mapSize.setScalar(quality ? 1024 : 512)
  bulb.shadow.bias = -0.001
  bulb.shadow.normalBias = 0.02
  bulb.map = cookie(true)
  bulb.position.set(-0.3, 2.42, -0.6)
  bulb.target.position.set(-0.35, 0, -1.1)
  const points = (
    [
      [0xffab58, 2.6, lamp.x, lamp.y + 0.12, lamp.z, 4.5],
      [0xffb266, 2.2, -0.35, 2.05, -1.5, 5],
      [0xff6a28, 1.1, west + 1.15, 0.5, 0.35, 3],
      [0xffa860, 1.1, -1.3, 1.5, 1.4, 4],
      [0x7f95c0, 0.8, 2.5, 1.5, -0.5, 4],
    ] as const
  )
    .slice(0, quality ? 5 : 3)
    .map(([colour, power, x, y, z, far]) => {
      const light = new T.PointLight(colour, power, far, 1.9)
      light.position.set(x, y, z)
      scene.add(light)
      return { light, power }
    })
  scene.add(soft, ray, ray.target, bulb, bulb.target)

  const host = hostess(),
    guest = regular()
  host.root.position.set(-0.12, 0, -1.72)
  host.root.rotation.y = PI - 0.32
  guest.root.position.set(0.5, 0, 0.74)
  guest.root.rotation.y = -PI / 2
  scene.add(host.root, guest.root)
  scene.onBeforeRender = (renderer) => {
    renderer.shadowMap.needsUpdate = true
  }
  let since = 0
  return {
    scene,
    update(camera: T.PerspectiveCamera, time: number, dt: number, day: boolean, lost: boolean) {
      since += dt
      treat.visible = lost
      pane.color.setHex(day ? 0xf1e2c4 : 0x2b3c5c).multiplyScalar(day ? 1.5 : 0.8)
      soft.intensity = day ? 0.9 : 0.6
      ray.color.setHex(day ? 0xffdfae : 0x6f8ec4)
      ray.intensity = day ? 5.5 : 0.7
      bulb.intensity = day ? 22 : 66
      points.forEach(({ light, power }, i) => {
        const flick = i === 0 || i === 2 ? 0.92 + 0.05 * sin(time * 9.1 + i) + 0.03 * sin(time * 23) : 1
        light.intensity = power * flick * (day && i < 2 ? 0.45 : 1)
      })
      flame.uniforms.time.value = time
      flame.uniforms.lit.value[0] = day ? 0 : 1
      host.animate(time)
      guest.animate(time)
      // A slow push in, as if leaning over the table.
      const near = 1 - exp(-since * 0.35)
      camera.fov = 38
      camera.position.set(1.95 - 0.1 * near, 1.5, 2.55 - 0.22 * near)
      camera.lookAt(1.22, lost ? 1 : 1.12, -1.1)
      camera.focus = 0
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    },
    /** Start the shot again. */
    enter() {
      since = 0
    },
  }
}
export type Inn = ReturnType<typeof inn>

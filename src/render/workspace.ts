import * as T from 'three'
import { Forms, type P } from '../models/forms.ts'
import type { WaterSupply } from '../story.ts'
import { random } from '../city/atlas.ts'
import { tagProp, type Batch } from '../city/batch.ts'

// Veneer and scuffed paint in the office are much finer than the exposed
// concrete on the street. Project the grain in metres, across adjoining slats.
export function joinery() {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 at;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n at=position;')
    shader.fragmentShader =
      'varying vec3 at;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 albedo=diffuseColor.rgb;
      float grain=sin((at.x+at.z)*108.+1.6*sin(at.y*1.5+at.z*3.));
      grain+=sin((at.x-at.z)*234.+1.4*grain+at.y*1.7);
      float wood=smoothstep(.03,.13,albedo.r-albedo.b);
      float edge=min(4.79-at.y,at.y);
      float wall=min(min(at.x-17.,33.-at.x),min(at.z-15.,39.-at.z));
      float ao=.56+.44*smoothstep(-.1,.69,min(edge,wall+.4));
      diffuseColor.rgb*=ao*(1.+wood*grain*.117);
      `
      )
  }
  return mat
}

function panel(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  res: number,
  paint: (p: CanvasRenderingContext2D) => void
) {
  const c = document.createElement('canvas')
  c.width = res
  c.height = Math.round((h * res) / w)
  paint(c.getContext('2d')!)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  mesh.position.set(x, y, z)
  mesh.rotation.y = -Math.PI / 2
  parent.add(mesh)
  return mesh
}

function handwheel(circuit: WaterSupply) {
  const shape = new Forms()
  const color = circuit === 'city' ? 0x37cbb8 : 0xe44527
  const rim = (i: number): P => [0, Math.cos((i * Math.PI) / 12) * 0.235, Math.sin((i * Math.PI) / 12) * 0.235]
  for (let i = 0; i < 24; i++) {
    shape.rod(color, rim(i), rim(i + 1), 0.027, 7, 0.26)
    if (!(i % 6)) shape.rod(color, [0.026, 0, 0], rim(i), 0.022, 6, 0.23)
  }
  shape.rod(0x935729, [0.32, 0, 0], [0.017, 0, 0], 0.048, 12, 0.53)
  shape.rod(color, [0.05, 0, 0], [-0.031, 0, 0], 0.066, 12, 0.24)
  shape.rod(0xe4be75, [-0.03, 0, 0], [-0.056, 0, 0], 0.04, 6, 0.56)
  shape.rod(0xffebbd, rim(0), [-0.069, 0.235, 0], 0.026, 9)
  const wheel = shape.mesh()
  wheel.name = 'Vana · ' + (circuit === 'city' ? 'București' : 'Scara B')
  wheel.position.set(27.39, 1.59, 26 + (circuit === 'city' ? -1.32 : 1.32))
  return wheel
}

/** The dispatch console and its lamps share one state with the network. */
function terminal(office: T.Group, room: Batch) {
  room.box(32.51, 2.78, 26, 0.17, 1.71, 6.83, 0x151d21)
  const title = panel(office, 32.407, 2.78, 26, 6.7, 1.6, 1280, (p) => {
    p.fillStyle = '#0a161c'
    p.fillRect(0, 0, 1280, 308)
    p.lineWidth = 7
    p.strokeStyle = '#e7ae4b'
    p.strokeRect(51, 58, 192, 192)
    p.fillStyle = '#ffc95f'
    p.font = '900 169px "Barlow Condensed"'
    p.fillText('01', 72, 213, 146)
    p.fillStyle = '#ffe9bc'
    p.font = '900 174px "Barlow Condensed"'
    p.fillText('DISPECERAT TERMIC', 294, 183, 930)
    p.font = '800 33px Barlow'
    p.fillStyle = '#98aba8'
    p.fillText(
      'A F I   P A R K   1          /          C O T R O C E N I          /          B U C U R E Ș T I',
      300,
      242,
      896
    )
  })
  // The wall sign stays up when the desk, monitor and trim are knocked over.
  const desk = room.beginProp('cabinet', 'reception')
  room.pool(28, 26, 4.9, 10.8)
  room.box(28, 0.61, 26, 1.55, 1.22, 6, 0x22262b, true)
  room.box(28, 1.24, 26, 1.7, 0.1, 6.16, 0x664630, true)
  room.box(27.2, 0.78, 26, 0.06, 0.12, 6, 0xff3752)
  room.box(27.88, 1.58, 26, 0.22, 0.59, 1, 0x241d35, true)
  room.box(27.731, 1.596, 26, 0.079, 0.52, 0.925, 0x151d21)
  for (let i = 0; i < 5; i++) {
    room.box(27.165, 0.22 + i * 0.18, 26, 0.03, 0.046, 4.69, 0x745066)
    for (const side of [-1, 1]) {
      const z = 26 + side * (2.5 + i * 0.125)
      room.box(27.175, 0.73, z, 0.05, 1.05, 0.14, 0xb87854)
    }
  }
  const wheels = [handwheel('city'), handwheel('block')]
  for (const wheel of wheels) {
    const z = wheel.position.z
    room.box(27.75, 1.52, z, 0.19, 0.46, 0.19, 0x8b5231, true)
    room.box(27.75, 1.32, z, 0.28, 0.065, 0.28, 0xc98d53)
    room.box(27.75, 1.59, z, 0.23, 0.19, 0.26, 0xdb9953)
    office.add(wheel)
    tagProp(wheel, desk, 'hide')
  }
  room.endProp()
  const displays = [false, true].map((live) =>
    panel(office, 27.688, 1.596, 26, 0.853, 0.459, 448, (p) => {
      p.fillStyle = live ? '#061d21' : '#290f0f'
      p.fillRect(0, 0, 448, 242)
      p.fillStyle = live ? '#70efcc' : '#ff6238'
      p.font = '800 27px Barlow'
      p.fillText('M.N.D.   /   01     •     VANE', 30, 50)
      p.fillRect(30, 67, 388, 4)
      p.font = '900 70px "Barlow Condensed"'
      p.fillText(live ? 'DESCHIS' : 'BLOCAT', 30, 146, 388)
      for (let i = 0; i < 18; i++) {
        p.globalAlpha = live || i < 2 ? 0.92 : 0.22
        p.fillRect(30 + i * 21.7, 176, 15, 28)
      }
      p.fillStyle = '#0612194d'
      for (let i = 0; i < 246; i += 3) p.fillRect(0, i, 448, 1)
    })
  )
  const emergency = new T.MeshBasicMaterial({ color: new T.Color(2.4, 0.175, 0.038) })
  const strip = new T.InstancedMesh(new T.BoxGeometry(0.034, 0.051, 1), emergency, 10)
  const matrix = new T.Matrix4()
  for (let i = 0; i < 5; i++) {
    strip.setMatrixAt(i, matrix.makeTranslation(27.135, 0.725, 24 + i))
    strip.setMatrixAt(5 + i, matrix.makeTranslation(27.135, 0.262, 24 + i))
  }
  office.add(strip)
  for (const light of [...displays, strip]) tagProp(light, desk, 'hide')
  let opened = -1
  return (time: number, live: boolean, supply?: WaterSupply) => {
    // The wheel starts first. The rest of the room answers once it is open.
    if (!supply) opened = -1
    else if (opened < 0 || opened > time) opened = time
    const turn = supply ? 1 - (1 - Math.min(1, (time - opened) / 1.15)) ** 3 : 0
    wheels[0].rotation.x = supply === 'city' ? turn * 2.45 * Math.PI : 0
    wheels[1].rotation.x = supply === 'block' ? turn * 2.45 * Math.PI : 0
    title.material.color.setScalar(live ? 1.32 : 0.49)
    displays[+live].visible = true
    displays[+!live].visible = false
    displays[+live].material.color.setScalar(live ? 2 : 1.55)
    if (live) emergency.color.setRGB(0.1, 2.1, 1.4)
    else emergency.color.setRGB(1.1 + 0.44 * Math.sin(time * 5.2), 0.11, 0.021)
  }
}

function lobbyDetails(campus: T.Group, front: Batch) {
  const bronze = 0x9d7953,
    charcoal = 0x181f1f,
    chrome = 0x727674
  for (const z of [20.1, 23.12, 28.88, 31.9]) {
    front.box(22.02, 4.62, z, 9.95, 0.13, 0.32, charcoal)
    front.box(22.02, 4.515, z, 9.72, 0.083, 0.126, 0xffd69b)
  }
  for (const z of [21.54, 30.46]) {
    for (const side of [-1, 1]) front.box(22 + side * 0.322, 2.36, z, 0.042, 4.54, 0.6, bronze)
    front.box(22, 0.12, z, 0.796, 0.22, 0.79, charcoal)
    front.box(22, 4.55, z, 0.796, 0.29, 0.8, charcoal)
    front.box(22, 1.25, z, 0.791, 0.112, 0.73, 0x191714)
  }
  for (let i = 0; i < 28; i++) {
    const x = 17.6 + 0.34 * i
    front.box(x, 4.687, 26, 0.143, 0.115, 5.25, i % 5 ? 0x604635 : 0x735541)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const z = 26 + side * (0.21 + 0.115 * i)
      front.box(27.177, 1.59, z, 0.027, 3.124, 0.016, i % 2 ? 0x8e918c : 0x6a6e6c)
    }
    front.box(27.105, 1.59, 26 + side * 1.44, 0.101, 3.23, 0.024, charcoal)
    front.box(27.094, 1.61, 26 + side * 1.5, 0.092, 3.24, 0.043, chrome)
    front.box(27.18, 0.042, 26 + side * 0.74, 0.38, 0.032, 1.47, chrome)
    for (const z of [26 + side * 2.85, 26 + side * 4.76]) {
      front.box(27.125, 2.13, z, 0.057, 4.22, 0.045, 0xffedb5)
    }
    for (const j of [0, 1, 2]) {
      const x = 21.55 + 1.6 * j
      front.box(x, 0.121, 26 + side * 2.15, 1.18, 0.026, 0.057, bronze)
    }
  }
  // Old weight limit and call panel, seen at arm's length.
  panel(campus, 27.033, 1.514, 24.126, 0.31, 0.565, 152, (p) => {
    p.fillStyle = '#121314'
    p.fillRect(0, 0, 152, 282)
    p.textAlign = 'center'
    p.fillStyle = '#ffa84c'
    p.font = '800 60px Barlow'
    p.fillText('↑ 1', 76, 83)
    p.font = '800 17px Barlow'
    p.fillText('640 KG', 76, 126)
    p.beginPath()
    p.arc(76, 201, 33, 0, Math.PI * 2)
    p.strokeStyle = '#ffb041'
    p.lineWidth = 8
    p.stroke()
  })
  panel(campus, 27.09, 2.17, 29.89, 1.09, 1.55, 384, (p) => {
    p.fillStyle = '#8c251d'
    p.fillRect(0, 0, 384, 556)
    p.fillStyle = '#e4c997'
    p.font = '900 53px "Barlow Condensed"'
    p.fillText('DECRETUL 47', 26, 83, 330)
    p.fillRect(26, 106, 332, 6)
    p.font = '900 71px "Barlow Condensed"'
    p.fillText('ETAJUL  01', 26, 218, 326)
    p.fillText('ÎNCHIS', 26, 301, 318)
    p.font = '800 25px Barlow'
    p.fillText('ACCES INTERZIS', 26, 375)
    p.fillText('PRIN ORDINUL M.N.D.', 26, 413, 329)
    p.fillRect(26, 458, 332, 2)
    p.fillText('SECTOR  06   /   BUCUREȘTI', 26, 505, 332)
    p.globalAlpha = 0.86
    p.fillStyle = '#161c19'
    p.save()
    p.translate(14, 290)
    p.rotate(-0.27)
    p.fillRect(-18, -35, 426, 102)
    p.fillStyle = '#fff3c3'
    p.font = '900 68px "Barlow Condensed"'
    p.fillText('DAȚI DRUMUL!', 11, 39, 346)
    p.restore()
  })
}

function paper(office: T.Group) {
  const count = 218,
    rng = random(512)
  const streamers = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    count
  )
  const dummy = new T.Object3D()
  const pieces = Array.from({ length: count }, (_, i) => {
    streamers.setColorAt(i, new T.Color([0xfacb61, 0xd6442b, 0x429fc3, 0xffe6bc][i % 4]))
    return {
      x: 18.7 + rng() * 12.8,
      z: 20.9 + 10.2 * rng(),
      speed: 0.56 + rng() * 0.69,
      phase: rng() * 6.28,
      turn: 5 + rng() * 8,
    }
  })
  streamers.frustumCulled = false
  office.add(streamers)
  return (time: number, live: boolean) => {
    streamers.visible = live
    if (!live) return
    for (let i = 0; i < count; i++) {
      const { x, z, speed, phase, turn } = pieces[i]
      const u = (time * speed + phase) % 5
      const t = time + phase
      dummy.position.set(x + 0.6 * Math.sin(t * 1.53), 4.66 - u, z + 0.41 * Math.cos(t * 2.64))
      dummy.rotation.set(t * turn, 0.6 * Math.cos(2 * t), t * 4.51)
      const fade = Math.min(1, Math.max(0, 4.22 - u))
      dummy.scale.set(0.026 * fade, 0.072 * fade, 1)
      dummy.updateMatrix()
      streamers.setMatrixAt(i, dummy.matrix)
    }
    streamers.instanceMatrix.needsUpdate = true
  }
}

export function workstation(campus: T.Group, office: T.Group, front: Batch, room: Batch) {
  lobbyDetails(campus, front)
  const status = terminal(office, room)
  const confetti = paper(office)
  return (time: number, live: boolean, upstairs: boolean, supply?: WaterSupply) => {
    office.visible = upstairs
    if (!upstairs) return
    status(time, live, supply)
    confetti(time, live)
  }
}

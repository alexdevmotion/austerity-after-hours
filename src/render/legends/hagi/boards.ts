import * as T from 'three'
import { board } from '../../../legends/hagi/ball.ts'
import { east, goal, northGoal, pitch, scoreboard, west } from './layout.ts'

type Paint = readonly [text: string, ground: string, ink: string, small?: string]
/** Everyone who could afford a tin of paint in 1989. Public institutions
 * and plain nouns only. */
const adverts: readonly Paint[] = [
  ['C.E.C.', '#1c4f86', '#f2ead2', 'ECONOMISIȚI PRIN'],
  ['LOTO · PRONOSPORT', '#c9a227', '#20304a'],
  ['SPORTUL PENTRU TOȚI', '#a5322a', '#f4ecd8'],
  ['COLECTAȚI STICLA', '#2f6b4c', '#f1e9cf', 'NU ARUNCAȚI,'],
  ['LITORAL ’89', '#2a86a3', '#fff3d3', 'BILETE LA B.T.T.'],
  ['PÎINE ȘI PATISERIE', '#e4d9bd', '#7c3b22'],
  ['ASIGURĂRI DE VIAȚĂ', '#efe6cf', '#274b7c'],
  ['FILATELIA', '#6d3355', '#f2dfae', 'ABONAȚI-VĂ LA'],
  ['CEASORNICĂRIE', '#232b33', '#e8c66a', 'REPARAȚII'],
  ['APE MINERALE', '#dfe8e4', '#1d6e8a', 'DIN CARPAȚI'],
]
const cell = { w: 512, h: 100 }
function signs() {
  const canvas = document.createElement('canvas')
  canvas.width = cell.w * 2
  canvas.height = cell.h * (adverts.length / 2)
  const c = canvas.getContext('2d')!
  adverts.forEach(([text, ground, ink, small], i) => {
    const x = (i % 2) * cell.w,
      y = Math.floor(i / 2) * cell.h
    c.save()
    c.beginPath()
    c.rect(x, y, cell.w, cell.h)
    c.clip()
    c.fillStyle = ground
    c.fillRect(x, y, cell.w, cell.h)
    // Brush marks, runs under the letters, rust from the nails.
    for (let k = 0; k < 90; k++) {
      const a = Math.sin(k * 12.9 + i) * 43758.5
      const u = a - Math.floor(a)
      c.fillStyle = k % 3 ? 'rgba(255,255,255,.035)' : 'rgba(10,8,4,.06)'
      c.fillRect(x + u * cell.w, y, 2 + (k % 7), cell.h)
    }
    c.fillStyle = ink
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    const size = small ? 60 : 62
    c.font = `900 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`
    let wide = c.measureText(text).width
    let room = cell.w - 40
    if (small) {
      c.font = '700 26px "Barlow Condensed", "Arial Narrow", sans-serif'
      const s = c.measureText(small).width
      c.textAlign = 'left'
      c.fillText(small, x + 22, y + cell.h / 2 + 2)
      room -= s + 18
      c.font = `900 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`
      const k = Math.min(1, room / wide)
      c.setTransform(k, 0, 0, 1, x + 40 + s + (room - wide * k) / 2, 0)
      c.fillText(text, 0, y + cell.h / 2 + 5)
    } else {
      const k = Math.min(1.25, room / wide)
      c.setTransform(k, 0, 0, 1, x + cell.w / 2, 0)
      c.fillText(text, 0, y + cell.h / 2 + 5)
    }
    c.restore()
    c.fillStyle = 'rgba(40,22,8,.55)'
    for (const u of [0.02, 0.5, 0.98]) c.fillRect(x + u * cell.w - 2, y + 8, 3, 3 + ((i * 7 + u * 10) % 14))
    c.fillStyle = 'rgba(28,20,12,.28)'
    c.fillRect(x, y + cell.h - 12, cell.w, 12)
    wide = 0
  })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

/** Boards behind both goals and along the inside of the track. */
export function boards(root: T.Object3D) {
  const position: number[] = [],
    uv: number[] = [],
    normal: number[] = [],
    shade: number[] = [],
    index: number[] = []
  let n = 0
  const face = (
    a: readonly [number, number],
    b: readonly [number, number],
    y0: number,
    y1: number,
    out: readonly [number, number],
    tile: number,
    light = 1
  ) => {
    const first = position.length / 3
    position.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1])
    for (let i = 0; i < 4; i++) {
      normal.push(out[0], 0, out[1])
      shade.push(light, light, light)
    }
    const u = (tile % 2) / 2,
      rows = adverts.length / 2
    const v = 1 - (Math.floor(tile / 2) + 1) / rows
    if (tile < 0) uv.push(...Array.from({ length: 4 }, () => [0.01, 0.99]).flat())
    else
      uv.push(
        u + 0.002,
        v + 0.003,
        u + 0.498,
        v + 0.003,
        u + 0.498,
        v + 1 / rows - 0.003,
        u + 0.002,
        v + 1 / rows - 0.003
      )
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  const height = board.height,
    long = 5.1
  // Along a line from a, with the painted side facing `out`.
  const run = (x: number, z: number, dx: number, dz: number, count: number, out: readonly [number, number]) => {
    for (let i = 0; i < count; i++) {
      const gap = 0.12
      const a = [x + dx * (i * long + gap), z + dz * (i * long + gap)] as const
      const b = [x + dx * ((i + 1) * long), z + dz * ((i + 1) * long)] as const
      face(a, b, 0.06, height, out, n++ % adverts.length)
      face(
        [b[0] - out[0] * 0.05, b[1] - out[1] * 0.05],
        [a[0] - out[0] * 0.05, a[1] - out[1] * 0.05],
        0.06,
        height,
        [-out[0], -out[1]],
        -1,
        0.3
      )
    }
  }
  run(goal.x + 25.5, goal.z + board.z, -1, 0, 10, [0, -1])
  run(northGoal.x - 25.5, northGoal.z - board.z, 1, 0, 10, [0, 1])
  run(east + 2.45, pitch.z - 43, 0, 1, 17, [-1, 0])
  run(west - 2.45, pitch.z + 43, 0, -1, 6, [1, 0])
  run(west - 2.45, pitch.z - 13, 0, -1, 6, [1, 0])
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: signs(), vertexColors: true, roughness: 0.62 }))
  mesh.name = 'Panouri'
  mesh.castShadow = mesh.receiveShadow = true
  root.add(mesh)
}

/** Number plates hung on nails by a boy with a ladder. */
export function tally(root: T.Object3D) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 320
  const c = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(
    new T.PlaneGeometry(7.7, 3.2),
    new T.MeshStandardMaterial({
      map,
      roughness: 0.75,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: 0.05,
    })
  )
  mesh.name = 'Tabela de marcaj'
  mesh.position.set(scoreboard.x, scoreboard.y, scoreboard.z - 0.13)
  mesh.rotation.y = Math.PI
  root.add(mesh)
  let shown = ''
  const plate = (text: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = 'rgba(0,0,0,.45)'
    c.fillRect(x + 4, y + 5, w, h)
    c.fillStyle = '#ece5cf'
    c.fillRect(x, y, w, h)
    c.fillStyle = 'rgba(90,70,40,.16)'
    c.fillRect(x, y + h - 14, w, 14)
    c.fillStyle = '#15191b'
    c.font = `900 ${h * 0.92}px "Barlow Condensed", "Arial Narrow", sans-serif`
    c.fillText(text, x + w / 2, y + h * 0.54)
    c.fillStyle = '#6d4c33'
    c.fillRect(x + w / 2 - 3, y - 7, 6, 8)
  }
  return (home: string, away: string, a: number, b: number) => {
    const key = home + a + away + b
    if (key === shown) return
    shown = key
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.fillStyle = '#22392f'
    c.fillRect(0, 0, 768, 320)
    for (let i = 0; i < 60; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.09)'
      c.fillRect((i * 137) % 768, 0, 3 + (i % 9), 320)
    }
    c.strokeStyle = '#d8d0b6'
    c.lineWidth = 5
    c.strokeRect(12, 12, 744, 296)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#e8e0c6'
    c.font = '900 74px "Barlow Condensed", "Arial Narrow", sans-serif'
    c.fillText(home, 192, 68)
    c.fillText(away, 576, 68)
    c.fillRect(382, 34, 4, 252)
    const pair = (n: number, x: number) => {
      const s = String(Math.min(99, n)).padStart(2, '0')
      plate(s[0], x - 112, 122, 104, 158)
      plate(s[1], x + 8, 122, 104, 158)
    }
    pair(a, 192)
    pair(b, 576)
    map.needsUpdate = true
  }
}

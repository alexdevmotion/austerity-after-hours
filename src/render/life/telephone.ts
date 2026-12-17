import * as T from 'three'
import { agency, bookNumber } from '../../life/passbook.ts'
import { Batch, type Vec } from '../../city/batch.ts'
import { type Craft, type Update, turn, lathe, tube } from './craft.ts'

const body = 0xb5261d,
  bakelite = 0x291e1a,
  edge = 0x544032,
  brass = 0xb4946d

function instrument(g: Batch) {
  // A sloping injection moulding, with the parting line above the rubber foot.
  const contour = (rx: number, rz: number, h: number, incline: number): Vec[] => {
    const v: Vec[] = []
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= 5; j++) {
        const a = (i * turn) / 2 + (j * turn) / 10
        const x = (i < 2 ? 1 : -1) * (rx - 0.055) + 0.055 * Math.sin(a)
        const z = ([0, 3].includes(i) ? 1 : -1) * (rz - 0.055) + 0.055 * Math.cos(a) - 0.019
        v.push([x, h - incline * z, z])
      }
    return v
  }
  let bottom = contour(0.238, 0.217, 0.015, 0)
  for (const [w, d, y, m, ink] of [
    [0.243, 0.227, 0.029, 0, bakelite],
    [0.257, 0.246, 0.035, 0, 0x60160f],
    [0.26, 0.251, 0.049, 0, body],
    [0.244, 0.236, 0.134, 0.197, body],
    [0.238, 0.228, 0.151, 0.208, 0xc33626],
    [0.221, 0.218, 0.157, 0.21, 0xc43524],
  ]) {
    const upper = contour(w, d, y, m)
    for (let i = 0; i < upper.length; i++) {
      const j = (i + 1) % upper.length
      g.quad(bottom[i], bottom[j], upper[j], upper[i], ink)
    }
    bottom = upper
  }
  for (let i = 0; i < bottom.length; i++)
    g.quad(bottom[i], bottom[(i + 1) % bottom.length], [0, 0.157, 0], [0, 0.157, 0], body)
  for (const s of [-1, 1]) {
    const u = s * 0.247
    for (const z of [-0.224, -0.143])
      lathe(
        g,
        u * 0.69,
        0.185,
        z,
        [
          [0.036, 0],
          [0.021, 0.096],
          [0.016, 0.098],
        ],
        body,
        10
      )
    lathe(
      g,
      u,
      0.203,
      -0.184,
      [
        [0.085, 0],
        [0.1, 0.011],
        [0.104, 0.022],
        [0.104, 0.035],
        [0.099, 0.044],
        [0.093, 0.085],
        [0.069, 0.132],
        [0.032, 0.145],
      ],
      bakelite,
      22
    )
    tube(g, u, 0.238, -0.184, 0.105, 0.004, edge, 22)
  }
  // Rounded crown of the handset.
  const point = (i: number, j: number): Vec => {
    const x = (i - 10) * 0.024,
      u = Math.abs(x / 0.24),
      b = (turn * j) / 7
    return [
      x,
      0.362 - 0.059 * u ** 4 + (0.038 + 0.012 * u) * Math.cos(b),
      -0.185 + (0.049 + 0.023 * u ** 3) * Math.sin(b),
    ]
  }
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 14; j++)
      g.quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), bakelite)
  const cord: Vec[] = [
    [-0.29, 0.226, -0.185],
    [-0.406, 0.173, -0.089],
    [-0.512, 0.073, 0.089],
    [-0.58, 0.039, 0.127],
  ]
  for (let i = 0; i <= 158; i++) {
    const t = i / 158,
      a = t * turn
    const radius = 0.018 * Math.sin(a) ** 0.4
    cord.push([
      -0.59 - 0.119 * Math.sin(a) + radius * Math.cos(t * 141),
      0.04 - 0.609 * Math.sin(a),
      0.128 + 0.187 * t + radius * Math.sin(t * 141),
    ])
  }
  cord.push([-0.536, 0.038, 0.317], [-0.419, 0.042, 0.244], [-0.235, 0.06, 0.086])
  for (let i = 1; i < cord.length; i++) g.strut(cord[i - 1], cord[i], 0.0065, 0x211c1a)
}

function face() {
  const cnv = document.createElement('canvas')
  cnv.width = cnv.height = 512
  const p = cnv.getContext('2d')!
  p.translate(256, 256)
  p.fillStyle = '#eee2c1'
  p.fillRect(-256, -256, 512, 512)
  p.font = 'bold 44px sans-serif'
  p.textAlign = 'center'
  p.textBaseline = 'middle'
  p.fillStyle = '#271f1a'
  for (let i = 0; i < 10; i++) {
    const a = turn * 0.056 + i * 0.533
    p.fillText(String((i + 1) % 10), 196 * Math.cos(a), -196 * Math.sin(a))
  }
  p.strokeStyle = '#ab744b'
  p.lineWidth = 7
  p.beginPath()
  p.arc(0, 0, 110, 0, turn * 2)
  p.stroke()
  p.font = 'bold 31px monospace'
  p.fillStyle = '#4b4c3a'
  p.fillText('SCARA B', 0, -20)
  p.font = 'bold 38px monospace'
  p.fillStyle = '#782c27'
  p.fillText('AP 16', 0, 24)
  const texture = new T.CanvasTexture(cnv)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function savingsBook(cradle: T.Group) {
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 496
  const t = c.getContext('2d')!
  t.fillStyle = '#135450'
  t.fillRect(0, 0, c.width, c.height)
  t.strokeStyle = t.fillStyle = '#f9d689'
  t.lineWidth = 4
  t.strokeRect(17, 17, 350, 462)
  t.lineWidth = 2
  t.strokeRect(24, 24, 336, 448)
  t.textAlign = 'center'
  t.font = 'bold 23px Barlow'
  t.fillText('REPUBLICA SOCIALISTĂ', 192, 69)
  t.fillText('ROMÂNIA', 192, 96)
  t.font = '900 130px "Barlow Condensed"'
  t.fillText('CEC', 192, 236)
  t.font = 'bold 37px "Barlow Condensed"'
  t.fillText('LIBRET DE ECONOMII', 192, 318)
  t.font = 'bold 22px Barlow'
  t.fillText('AGENȚIA ' + agency + ' / NR. ' + bookNumber, 192, 404)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const pages = new T.Mesh(new T.BoxGeometry(0.278, 0.028, 0.358), new T.MeshLambertMaterial({ color: 0xe4c89e }))
  const cover = new T.Mesh(new T.PlaneGeometry(0.285, 0.368), new T.MeshLambertMaterial({ map }))
  cover.rotation.x = -Math.PI * 0.5
  cover.position.y = 0.0144
  pages.add(cover)
  pages.rotation.y = 0.114
  pages.position.set(0.4, 0.13, 0.087)
  cradle.add(pages)
  return pages
}

// Develop a player photograph only on approach to the flat. The canvas
// stays bound to its mesh for retakes. The saved print keeps its own aspect.
function mantelpiece(cradle: T.Group): Update {
  const easel = new T.Group()
  easel.position.set(0.366, 0.185, -0.218)
  easel.rotation.set(-0.263, -0.238, -0.04, 'YXZ')
  cradle.add(easel)
  const frame = new T.Mesh(new T.BoxGeometry(0.484, 0.347, 0.035), new T.MeshLambertMaterial({ color: 0x492a15 }))
  const bevel = new T.Mesh(new T.BoxGeometry(0.461, 0.324, 0.037), new T.MeshLambertMaterial({ color: 0xc79550 }))
  const card = document.createElement('canvas')
  card.width = 572
  card.height = 390
  const print = new T.CanvasTexture(card)
  print.anisotropy = 4
  print.colorSpace = T.SRGBColorSpace
  const plane = new T.Mesh(
    new T.PlaneGeometry(0.452, 0.31),
    new T.MeshBasicMaterial({ map: print, color: 0xe2d6c6 })
  )
  plane.position.z = 0.019
  easel.add(frame, bevel, plane)
  easel.visible = false
  let current: string | undefined
  return (g) => {
    const data = g.pocket.book.passbook === 4 ? g.life.family.portrait : undefined
    if (current === data) return
    current = data
    easel.visible = false
    if (!current) return
    const photograph = new Image()
    photograph.onload = () => {
      if (data !== current || !photograph.width || !photograph.height) return
      const c = card.getContext('2d')!,
        scale = Math.min(532 / photograph.width, 312 / photograph.height)
      const w = photograph.width * scale,
        h = photograph.height * scale
      c.fillStyle = '#efe5cb'
      c.fillRect(0, 0, 572, 390)
      c.drawImage(photograph, (572 - w) / 2, 176 - h / 2, w, h)
      c.font = 'italic 29px Georgia,serif'
      c.fillStyle = '#312b26'
      c.textAlign = 'center'
      c.fillText('Satul Nou   ·   20 XII 1989', 286, 370)
      print.needsUpdate = true
      easel.visible = true
    }
    photograph.src = current
  }
}

export function telephone(g: Craft): Update {
  const cradle = new T.Group()
  cradle.position.set(16.74, 0.778, -24.273)
  cradle.rotation.y = -turn * 0.41
  const phone = new T.Group()
  phone.position.x = -0.138
  cradle.add(phone)
  g.local.add(cradle)
  const material = new T.MeshPhongMaterial({
    shininess: 34,
    vertexColors: true,
    side: T.DoubleSide,
    specular: 0x664238,
  })
  const shell = new Batch()
  instrument(shell)
  shell.emit(phone, material, 'Telefon cu disc')
  const dial = new T.Group()
  dial.position.set(0, 0.154, 0.027)
  dial.rotation.x = 0.205
  phone.add(dial)
  const base = new Batch()
  lathe(
    base,
    0,
    0,
    0,
    [
      [0.19, 0],
      [0.179, 0.015],
      [0.176, 0.021],
    ],
    bakelite,
    40
  )
  tube(base, 0, 0.019, 0, 0.174, 0.008, brass, 40)
  base.box(0.108, 0.047, 0.124, 0.091, 0.012, 0.021, brass)
  base.strut([0.15, 0.048, 0.125], [0.178, 0.006, 0.117], 0.013, brass)
  base.emit(dial, material, 'Opritor')
  const faceplate = new T.Mesh(new T.CircleGeometry(0.17, 64), new T.MeshLambertMaterial({ map: face() }))
  faceplate.rotation.x = -turn / 2
  faceplate.position.y = 0.028
  dial.add(faceplate)
  const disc = new Batch()
  for (let i = 0; i < 10; i++) {
    const a = turn * 0.056 + i * 0.533
    const x = 0.13 * Math.cos(a),
      z = -0.13 * Math.sin(a)
    for (let j = 0; j < 22; j++) {
      const b = (j / 11) * turn,
        B = ((j + 1) / 11) * turn
      const pt = (r: number, h: number, t: number): Vec => [x + r * Math.sin(t), h, z + r * Math.cos(t)]
      disc.quad(pt(0.025, 0.0284, b), pt(0.025, 0.0284, B), pt(0.026, 0.039, B), pt(0.026, 0.039, b), edge)
      disc.quad(pt(0.031, 0.039, b), pt(0.031, 0.039, B), pt(0.026, 0.039, B), pt(0.026, 0.039, b), brass)
    }
  }
  const rotor = disc.emit(dial, material, 'Discul telefonului')
  const book = savingsBook(cradle)
  const portrait = mantelpiece(cradle)
  return (sim) => {
    portrait(sim)
    book.visible = !sim.pocket.book.passbook
    const t = sim.life.panel === 'phone' ? sim.life.panelTime : 2
    const away = Math.min(1, t / 0.153),
      back = Math.min(1, Math.max(0, (t - 0.153) / 0.487))
    rotor.rotation.y = -3.205 * Math.sin((away * turn) / 2) * (1 - back ** 0.882)
  }
}

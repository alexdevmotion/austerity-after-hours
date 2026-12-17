import * as T from 'three'
import { Coach, black, iron, chrome, tau, tube } from './fabrication.ts'
import type { instruments } from './instruments.ts'
import type { P } from '../forms.ts'

const brass = 0xcb9e48
const paper = 0xefe1ba
const signal = 0xe52b18

/** The rally car trades the tuner and fare card for a handwritten route
 * card and a mechanical instrument. Both fit on the existing dial atlas. */
export function rallyInk(g: CanvasRenderingContext2D) {
  g.save()
  g.translate(0, 320)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const pen = (color: string, w: number, ...points: number[]) => {
    g.strokeStyle = color
    g.lineWidth = w
    g.beginPath()
    g.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
    g.stroke()
  }
  const label = (s: string, x: number, y: number, font: string, color: string, width: number) => {
    g.font = font
    g.fillStyle = color
    g.fillText(s, x, y, width)
  }
  const blue = '#163e69',
    red = '#ac3123',
    ink = '#132437'
  const parchment = g.createLinearGradient(0, 0, 257, 192)
  parchment.addColorStop(0, '#c9b991')
  parchment.addColorStop(0.31, '#eedfb2')
  parchment.addColorStop(0.84, '#dbc99a')
  parchment.addColorStop(1, '#c8af85')
  g.fillStyle = parchment
  g.fillRect(0, 0, 354, 192)
  g.save()
  g.scale(1.6, 1)
  g.fillStyle = blue
  g.fillRect(8, 11, 205, 24)
  label('A.C.R.   23', 43, 24, '900 14px sans-serif', '#ffefd7', 60)
  label('TRANSFĂGĂRĂȘAN', 147, 24, '900 13px sans-serif', '#fff5dc', 126)
  for (const x of [60, 103]) pen('#988671', 0.9, x, 36, x, 185)
  for (let i = 0; i < 6; i++) pen('#937a61', 0.8, 8, 36 + i * 29.6, 212, 36 + i * 29.6)
  // Cumulative kilometres from the full-stage start, rounded to 10 m.
  const calls = [
    ['0,96', 'Baraj'],
    ['3,91', 'Tunel'],
    ['4,50', 'Bîlea Lac'],
    ['5,01', 'Ac stg. !'],
    ['9,39', 'Sosire'],
  ]
  for (const [i, [km, name]] of calls.entries()) {
    const color = i === 3 ? red : blue
    const y = 51 + i * 29.6
    label(km, 34, y + 1, 'italic bold 16px monospace', ink, 44)
    g.save()
    g.translate(152, y + 1)
    g.rotate(((i % 3) - 1) * 0.025)
    label(name, 0, 0, 'italic bold 19px serif', color, 96)
    g.restore()
    g.save()
    g.translate(81, y)
    if (i === 0) {
      pen(color, 2.3, 6, 9, 6, 1, 1, -6, -10, -6)
      pen(color, 2.3, -4, -10, -10, -6, -4, -1)
    } else if (i === 1) {
      pen(color, 2.2, -11, 8, -11, -1, -8, -7, 0, -10, 8, -7, 11, -1, 11, 8)
      pen(color, 2, -6, 8, -6, -2, 0, -5, 6, -2, 6, 8)
    } else if (i === 2) {
      pen(color, 2.4, 0, 10, 0, -10)
      pen(color, 2.4, -5, -3, 0, -10, 5, -3)
    } else if (i === 3) {
      pen(color, 2.4, 8, 10, 8, -4, 5, -8, 0, -10, -5, -8, -8, -4, -8, 6)
      pen(color, 2.4, -13, 1, -8, 6, -3, 1)
    } else {
      pen(ink, 1.8, -11, 10, -11, -10)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 5; k++)
          if ((j + k) % 2 === 0) {
            g.fillStyle = ink
            g.fillRect(-10 + 4 * k, -10 + 4 * j, 4.1, 4.1)
          }
    }
    g.restore()
  }
  pen(red, 1.5, 109, 152, 175, 149, 193, 149)
  g.restore()

  g.save()
  g.translate(450, 96)
  g.fillStyle = '#efe2b9'
  g.fillRect(-96, -96, 192, 192)
  for (let i = 0; i < 120; i++) {
    const a = (tau * i) / 120,
      c = Math.sin(a),
      s = -Math.cos(a),
      r = i % 10 === 0 ? 73 : i % 2 === 0 ? 80 : 85
    pen(i % 30 === 0 ? red : ink, i % 10 === 0 ? 3 : i % 2 === 0 ? 1.9 : 1, 90 * c, 90 * s, r * c, r * s)
    if (i % 10 === 0)
      label(String(i ? i / 2 : 60), 60 * c, 60 * s + 1, 'bold 17px sans-serif', i % 30 === 0 ? red : ink, 22)
  }
  label('A.C.R.', 0, -23, 'italic 900 14px serif', ink, 47)
  g.fillStyle = '#e3d3a9'
  g.beginPath()
  g.arc(0, 30, 22, 0, tau)
  g.fill()
  for (let i = 0; i < 30; i++) {
    const a = (tau * i) / 30,
      c = Math.sin(a),
      s = -Math.cos(a),
      r = i % 5 ? 19 : 15
    pen(ink, i % 5 ? 1 : 1.75, 22 * c, 30 + 22 * s, r * c, 30 + r * s)
  }
  label('30', 0, 22, 'bold 10px sans-serif', ink, 16)
  g.restore()
  g.fillStyle = '#171e24'
  g.fillRect(548, 0, 476, 190)
  for (const [i, s] of ['FAR', 'POMPĂ', 'AUX'].entries())
    label(s, 607 + 118 * i, 38, '900 31px sans-serif', '#fbe4b7', 112)
  label('A.C.R.   23', 782, 143, 'italic 1000 68px sans-serif', '#ffefc2', 388)
  for (let i = 0; i < 3; i++) pen(['#3468be', '#f5bd50', '#d13d22'][i], 9, 569 + i * 149, 181, 718 + i * 149, 181)
  g.restore()
}

/** Leather around a three-spoke alloy frame, yellow tape at straight ahead. */
export function rallyWheel(f: Coach) {
  const at = (a: number, r: number, d: number): P => [r * Math.cos(a), r * Math.sin(a), d]
  for (const [start, span, radius, c, n] of [
    [0, tau, 0.0165, 0x1e1f21, 73],
    [Math.PI / 2 - 0.078, 0.156, 0.0173, 0xf5b624, 5],
  ]) {
    f.grid(
      c,
      n,
      10,
      (u, v) => at(start + span * u, 0.163 + radius * Math.cos(tau * v), radius * Math.sin(tau * v)),
      0.065
    )
  }
  for (const a of [-0.08, Math.PI + 0.08, -Math.PI / 2]) {
    const spoke = new Coach()
    spoke.bezel(0x64666a, 0.096, 0, -0.013, 0.126, 0.041, 0.018, 0.009, 0.278)
    for (let i = 0; i < 3; i++) {
      const x = 0.072 + 0.027 * i
      spoke.rod(0x27282b, [x, 0, 0.005], [x, 0, 0.0065], 0.0105 - i * 0.001, 10, 0.113)
      spoke.rod(0x0d0e11, [x, 0, 0.0065], [x, 0, 0.007], 0.009 - i * 0.001, 10, 0.011)
    }
    f.include(spoke, (x, y, z) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z])
  }
  f.rod(black, [0, 0, -0.045], [0, 0, 0.015], 0.047, 32, 0.162)
  for (let i = 0; i < 6; i++)
    f.rod(chrome, at((i * tau) / 6, 0.039, 0.015), at((i * tau) / 6, 0.039, 0.018), 0.0032, 6, 0.31)
  f.rod(brass, [0, 0, 0.014], [0, 0, 0.02], 0.032, 30, 0.211)
  f.rod(0x153768, [0, 0, 0.02], [0, 0, 0.022], 0.029, 30, 0.138)
  tube(
    f,
    paper,
    [
      [-0.017, 0.015, 0.023],
      [0.017, 0.015, 0.023],
      [0.015, -0.004, 0.023],
      [0, -0.02, 0.023],
      [-0.015, -0.004, 0.023],
      [-0.017, 0.015, 0.023],
    ],
    0.0015,
    0.268,
    5
  )
  f.box(paper, 0, 0.007, 0.023, 0.032, 0.003, 0.001, 0.22)
  for (const [i, c] of [0x3991cd, 0xffdb77, 0xeb4535].entries())
    f.box(c, (i - 1) * 0.007, -0.001, 0.023, 0.006, 0.009, 0.001, 0.181)
}

/** The second and minute hands are separate pivots. There are no canvas
 * uploads as the stage advances or when a time penalty is added. */
export function rallyDashboard(
  f: Coach,
  print: ReturnType<typeof instruments>,
  group: T.Group,
  plastic: T.Material,
  shelf: number,
  z: number
) {
  const x = -0.027,
    y = shelf + 0.087,
    d = z + 0.083,
    r = 0.05
  f.bezel(black, x, y - 0.04, z + 0.029, 0.13, 0.203, 0.024, 0.016, 0.079)
  f.rod(black, [x, y, z + 0.046], [x, y, d - 0.008], r + 0.011, 38, 0.071)
  f.rod(chrome, [x, y, d - 0.008], [x, y, d], r + 0.007, 38, 0.349)
  f.rod(iron, [x, y, d], [x, y, d + 0.002], r + 0.002, 38, 0.261)
  f.rod(chrome, [x, y + 0.052, d - 0.007], [x, y + 0.066, d - 0.007], 0.004, 8, 0.375)
  f.rod(brass, [x, y + 0.064, d - 0.007], [x, y + 0.071, d - 0.007], 0.008, 12, 0.276)
  print.decal('watch', x, y, d + 0.003, 2 * r, 2 * r, true)
  const hand = (name: string, cy: number, depth: number, n: number, w: number, c: number) => {
    const needle = new Coach()
    needle.panel(
      c,
      [
        [-w, -n * 0.229, 0],
        [w, -n * 0.229, 0],
        [w * 0.32, n, 0],
        [-w * 0.32, n, 0],
      ],
      0.099
    )
    needle.rod(iron, [0, 0, -0.0002], [0, 0, 0.0013], w * 1.72, 10, 0.18)
    needle.rod(brass, [0, 0, 0.001], [0, 0, 0.0016], w * 0.81, 9, 0.29)
    const mesh = new T.Mesh(needle.finalize(), plastic)
    mesh.position.set(x, cy, depth)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  const seconds = hand('Stopwatch seconds', y, d + 0.006, 0.0455, 0.00172, signal)
  const minutes = hand('Stopwatch minutes', y - (r * 30) / 94, d + 0.004, 0.0107, 0.00102, 0x182439)
  f.bezel(iron, -0.027, shelf - 0.065, z + 0.037, 0.168, 0.075, 0.014, 0.006, 0.147)
  print.decal('relays', -0.027, shelf - 0.049, z + 0.052, 0.146, 0.028)
  for (let i = 0; i < 3; i++) {
    const sx = -0.075 + i * 0.048,
      sy = shelf - 0.078
    f.rod(chrome, [sx, sy, z + 0.049], [sx, sy, z + 0.058], 0.0108, 7, 0.358)
    f.rod(black, [sx, sy, z + 0.057], [sx, sy, z + 0.062], 0.0085, 9, 0.069)
    f.rod(i === 1 ? signal : chrome, [sx, sy, z + 0.06], [sx, sy + 0.011, z + 0.079], 0.0032, 7, 0.244, 0.0049)
  }
  const cx = 0.146,
    cy = shelf + 0.083,
    cz = z + 0.078,
    w = 0.179,
    h = 0.136,
    rake = -0.19
  const page = new Coach()
  page.bezel(0x4c2620, 0, 0, -0.021, w + 0.026, h + 0.022, 0.014, 0.009, 0.086)
  page.bezel(paper, 0, 0, -0.007, w + 0.003, h + 0.002, 0.008, 0.003, 0.042)
  for (const y of [-0.044, 0, 0.044]) page.box(0xad9b77, w * 0.5, y, -0.002, 0.003, 0.018, 0.004, 0.094)
  for (let i = 0; i < 15; i++) {
    const at = -0.08 + 0.0112 * i
    tube(
      page,
      iron,
      Array.from(
        { length: 10 },
        (_, k): P => [
          at + (0.003 * k) / 9,
          h * 0.505 + 0.007 * Math.cos((tau * k) / 9),
          -0.006 + 0.011 * Math.sin((tau * k) / 9),
        ]
      ),
      0.0014,
      0.26,
      4
    )
  }
  for (const a of [-0.043, 0.036]) page.box(0x5d4527, 0.096, a, 0.006, 0.013, 0.008, 0.019, 0.081)
  page.rod(0xdc9921, [0.096, -0.057, 0.008], [0.096, 0.049, 0.008], 0.0047, 6, 0.151)
  page.rod(chrome, [0.096, -0.055, 0.008], [0.096, -0.043, 0.008], 0.0049, 8, 0.317)
  page.rod(0xbd6452, [0.096, -0.063, 0.008], [0.096, -0.055, 0.008], 0.0048, 8, 0.079)
  page.rod(0xdac6a0, [0.096, 0.049, 0.008], [0.096, 0.064, 0.008], 0.0047, 6, 0.071, 0.0009)
  for (const anchor of [cx - 0.064, cx + 0.064])
    f.rod(black, [anchor, shelf - 0.005, z + 0.013], [anchor, shelf + 0.083, cz - 0.016], 0.009, 7, 0.074)
  f.include(page, (a, b, c) => [
    cx + a,
    cy + b * Math.cos(rake) - c * Math.sin(rake),
    cz + b * Math.sin(rake) + c * Math.cos(rake),
  ])
  print.decal('notes', cx, cy, cz + 0.002, w, h, false, rake)
  f.bezel(black, 0.431, shelf - 0.014, z + 0.017, 0.154, 0.038, 0.011, 0.004, 0.083)
  print.decal('club', 0.431, shelf - 0.014, z + 0.029, 0.14, 0.029)
  tube(
    f,
    black,
    [
      [0.329, shelf + 0.027, z - 0.035],
      [0.328, shelf + 0.114, z + 0.007],
      [0.312, shelf + 0.151, z + 0.062],
      [0.281, shelf + 0.163, z + 0.102],
    ],
    0.0048,
    0.081,
    6
  )
  f.rod(iron, [0.281, shelf + 0.163, z + 0.102], [0.259, shelf + 0.145, z + 0.096], 0.0115, 10, 0.083, 0.0163)
  f.rod(0xfde19d, [0.259, shelf + 0.145, z + 0.096], [0.256, shelf + 0.143, z + 0.095], 0.013, 10, 0.075)

  return (stageSeconds: number) => {
    seconds.rotation.z = -tau * ((stageSeconds % 60) / 60)
    minutes.rotation.z = -tau * ((stageSeconds % 1800) / 1800)
  }
}

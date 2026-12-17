import * as T from 'three'
import { random } from '../../city/atlas.ts'
import { Batch } from '../../city/batch.ts'
import { atlasInk } from '../ink.ts'
import { lathe, tube, type Craft, type Update } from './craft.ts'

const body = 0x33231c,
  dark = 0x171719,
  chrome = 0xdbd6c3,
  light = 0xf6e9c7
const w = 0.559

/** A long back-painted glass scale. The drum turns on top of the case,
 * pulling a single thread across all four wavelength scales. */
function front(set: T.Group) {
  function label(name: string, h: number, y: number, paint: (c: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas')
    canvas.width = 1344
    canvas.height = h
    paint(atlasInk(canvas))
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const mat = new T.MeshPhongMaterial({
      map,
      emissiveMap: map,
      emissive: 0x191715,
      shininess: 39,
      specular: 0x43403e,
    })
    const plane = new T.Mesh(new T.PlaneGeometry(w, (w * h) / 1344), mat)
    plane.position.set(0, y, 0.086)
    plane.name = name
    set.add(plane)
    return mat
  }
  const scale = label('Scala de acord', 157, 0.253, (c) => {
    const glass = c.createLinearGradient(0, 0, 0, 157)
    for (const [k, v] of [
      [0, '#26211d'],
      [0.1, '#4d3728'],
      [0.4, '#1c1c18'],
      [1, '#281909'],
    ] as const)
      glass.addColorStop(k, v)
    c.fillStyle = glass
    c.fillRect(0, 0, 1344, 157)
    const numbers = [
      ['UUS', '65', '66', '67', '68', '69', '70', '71', '72', '73', '74'],
      ['US', '6', '6,5', '7', '7,5', '8', '9', '10', '11', '12', '13'],
      ['UM', '520', '580', '640', '700', '800', '900', '1000', '1150', '1350', '1600'],
      ['UL', '150', '160', '170', '180', '190', '210', '225', '245', '265', '285'],
    ]
    numbers.forEach(([band, ...marks], row) => {
      const y = 8 + row * 36
      c.fillStyle = row % 2 ? '#fbb564' : '#ffe9b0'
      c.font = 'bold 22px Arial, sans-serif'
      c.textAlign = 'left'
      c.fillText(band, 18, y + 20)
      c.font = 'bold 19px Arial, sans-serif'
      c.fillText(row >= 2 ? 'kHz' : 'MHz', 1282, y + 20)
      c.textAlign = 'center'
      for (let i = 0; i < marks.length; i++) c.fillText(marks[i], 90 + 128 * i, y + 18)
      c.fillRect(83, y + 30, 1169, 1.8)
      for (let i = 0; i < 91; i++)
        c.fillRect(89 + 12.8 * i, y + 30, i % 5 ? 1.6 : 2.4, i % 5 ? -4 : i % 10 ? -7 : -10)
    })
    c.fillStyle = '#fffae115'
    c.beginPath()
    c.moveTo(132, 157)
    c.lineTo(410, 0)
    c.lineTo(932, 0)
    c.lineTo(721, 157)
    c.fill()
  })
  // The bevels are sub-pixel in a window. Prefilter a row of slats
  // together with its shadow so the grille stays stable at an angle.
  label('Grilă de aluminiu', 345, 0.141, (c) => {
    c.fillStyle = '#28221c'
    c.fillRect(0, 0, 1344, 345)
    const speaker = c.createRadialGradient(508, 174, 86, 508, 174, 217)
    speaker.addColorStop(0, '#0e0d0b')
    speaker.addColorStop(0.9, '#171611')
    speaker.addColorStop(1, '#28221c')
    c.fillStyle = speaker
    c.fillRect(0, 0, 1344, 345)
    const rnd = random(731)
    for (let i = 0; i < 23; i++) {
      const y = i * 15
      const roll = c.createLinearGradient(0, y, 0, y + 11)
      for (const [k, v] of [
        [0, '#75614b'],
        [0.2, '#efe5c8'],
        [0.55, '#c7bca9'],
        [0.8, '#a3947b'],
        [1, '#584838'],
      ] as const)
        roll.addColorStop(k, v)
      c.fillStyle = roll
      c.fillRect(0, y, 1344, 11)
      c.fillStyle = '#fffcde29'
      c.fillRect(1050 * rnd(), y + 2, 294, 1)
    }
    const edge = c.createLinearGradient(0, 0, 1344, 28)
    for (const [k, v] of [
      [0, '#2f1e0f99'],
      [0.02, '#48250500'],
      [0.38, '#fdf6cf11'],
      [0.97, '#48250500'],
      [1, '#110e0b99'],
    ] as const)
      edge.addColorStop(k, v)
    c.fillStyle = edge
    c.fillRect(0, 0, 1344, 345)
  })
  label('Inscripție în relief', 89, 0.045, (c) => {
    const aluminium = c.createLinearGradient(0, 0, 1344, 110)
    for (const [k, v] of [
      [0, '#b8aa94'],
      [0.09, '#f8eaca'],
      [0.48, '#d7c4a4'],
      [0.72, '#eaddbe'],
      [1, '#c6bda8'],
    ] as const)
      aluminium.addColorStop(k, v)
    c.fillStyle = aluminium
    c.fillRect(0, 0, 1344, 89)
    const rnd = random(768)
    for (let i = 0; i < 171; i++) {
      c.fillStyle = i % 2 ? '#27200914' : '#fffeeb1c'
      c.fillRect(1344 * rnd(), rnd() * 89, rnd() * 545, 0.4 + rnd())
    }
    c.fillStyle = '#23211f'
    c.font = 'bold italic 64px Georgia, serif'
    c.fillText('Gloria  3', 1028, 63)
    c.font = 'bold 23px Arial, sans-serif'
    c.fillText('E L E C T R O N I C A', 33, 41)
    c.font = 'bold 16px Arial, sans-serif'
    c.fillText('B  U  C  U  R  E  Ș  T  I', 35, 63)
  })
  return scale
}

/** The aerial is part retracted so the set fits under the next shelf. */
function cabinet(b: Batch) {
  for (const s of [-1, 1]) {
    b.box(s * 0.229, 0.008, 0, 0.056, 0.016, 0.123, dark, true)
    b.box(s * 0.292, 0.16, 0, 0.017, 0.296, 0.161, 0x211d1a, true)
    b.box(s * 0.297, 0.166, 0, 0.012, 0.29, 0.148, body, true)
    b.strut([s * 0.313, 0.232, -0.002], [s * 0.315, 0.361, -0.131], 0.014, dark)
    b.strut([s * 0.304, 0.23, 0], [s * 0.318, 0.23, 0], 0.029, chrome)
    b.box(s * 0.284, 0.158, 0.085, 0.006, 0.283, 0.01, chrome)
  }
  b.box(0, 0.162, 0, 0.576, 0.302, 0.16, body, true)
  b.box(0, 0.308, 0, 0.571, 0.014, 0.156, 0xb4a891, true)
  b.box(0, 0.166, 0.08, 0.572, 0.284, 0.009, dark)
  b.box(0, 0.359, -0.127, 0.641, 0.018, 0.029, dark, true)
  b.box(0, 0.36, -0.127, 0.61, 0.021, 0.029, body, true)
  for (const y of [0.022, 0.067, 0.214, 0.291, 0.302]) b.box(0, y, 0.086, 0.571, 0.005, 0.011, chrome, true)
  for (const [x, r] of [
    [-0.246, 0.019],
    [-0.189, 0.018],
    [-0.132, 0.018],
    [0.2, 0.028],
  ]) {
    tube(b, x, 0.315, 0.02, r * 1.14, 0.005, 0x574533, 19)
    lathe(
      b,
      x,
      0.32,
      0.02,
      [
        [r, 0],
        [r, 0.006],
        [r * 0.87, 0.029],
        [r * 0.8, 0.031],
      ],
      dark,
      22
    )
    tube(b, x, 0.351, 0.02, 0.68 * r, 0.0017, chrome, 20)
    if (x < 0) b.box(x, 0.352, 0.031, 0.002, 0.002, 0.011, light)
  }
  for (let i = 0; i < 6; i++) b.box(-0.066 + i * 0.037, 0.316, 0.02, 0.0357, 0.004, 0.057, dark)
  tube(b, 0.254, 0.314, -0.019, 0.015, 0.017, dark)
  b.strut([0.254, 0.326, -0.019], [0.24, 0.387, -0.038], 0.009, chrome)
  b.strut([0.24, 0.387, -0.038], [0.231, 0.424, -0.05], 0.005, chrome)
  b.strut([0.233, 0.417, -0.047], [0.23, 0.43, -0.052], 0.01, dark)
}

export function gloria(g: Craft): Update {
  const set = new T.Group()
  set.name = 'Radioreceptor portabil • Gloria 3'
  set.position.set(10.556, 1.252, -27.231)
  g.local.add(set)
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 33,
    specular: 0x514537,
  })
  const b = new Batch()
  cabinet(b)
  const shell = b.emit(set, mat, 'Casetă și grilă')
  shell.geometry.computeVertexNormals()
  const scale = front(set)
  const needle = new T.Mesh(new T.BoxGeometry(0.0029, 0.066, 0.0016), new T.MeshBasicMaterial({ color: 0xf94d1f }))
  needle.position.set(0, 0.253, 0.089)
  set.add(needle)
  const drum = new T.Mesh(new T.BoxGeometry(0.0038, 0.0015, 0.018), new T.MeshLambertMaterial({ color: 0x402921 }))
  drum.geometry.translate(0, 0, 0.013)
  drum.position.set(0.2, 0.353, 0.02)
  set.add(drum)
  const key = new Batch()
  key.box(0, 0.009, 0, 0.031, 0.018, 0.051, light, true)
  key.box(0, 0.016, 0, 0.028, 0.007, 0.047, 0xfff0ce)
  key.box(0, 0.02, 0.009, 0.015, 0.001, 0.002, body)
  const button = key.emit(set, mat, 'Claviatură')
  button.geometry.computeVertexNormals()
  const buttons = ['on', 'UL', 'UM', 'US', 'UUS', 'afc'].map((band, i) => {
    const k = i === 0 ? button : button.clone()
    k.position.set(-0.066 + i * 0.037, 0.319, 0.02)
    if (i) set.add(k)
    return { k, band }
  })
  return (sim) => {
    const r = sim.life.home.wireless
    const power = r.channel > 0
    needle.position.x = (r.needle - 0.5) * 0.492
    scale.emissive.setHex(power ? 0xffc478 : 0x282728)
    drum.rotation.y = r.needle * 7.4
    for (const { k, band } of buttons)
      k.position.y = power && (band === 'on' || r.station.band === band) ? 0.306 : 0.319
  }
}

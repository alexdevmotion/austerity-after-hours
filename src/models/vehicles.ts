import * as T from 'three'
import { Forms, contact, glow, type P } from './forms.ts'

type Kind = 'dacia' | 'traffic' | 'van' | 'tram'
const black = 0x100f19,
  rubber = 0x242130,
  chrome = 0xc6c5cc,
  dark = 0x373445,
  glass = 0x101732
const lemon = 0xffba24,
  violet = 0x6a2bb5,
  red = 0xff1624,
  amber = 0xff6e14,
  ivory = 0xfff4ce
const paint = [0x23505f, 0xa8c1be, 0x97263a, 0xffbd16, 0x45495b, 0x283a54, 0x9c94a3, 0x355d56, 0xffd848, 0x75536a]

/** A small generated enamel plaque; lit with the rest of the car in the wet-road pass. */
function sign(
  parent: T.Object3D,
  line: string,
  bg: string,
  fg: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  angle = 0,
  plate = false
) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = Math.round((512 * h) / w)
  const c = canvas.getContext('2d')!
  c.fillStyle = bg
  c.fillRect(0, 0, 512, canvas.height)
  c.font = '900 ' + Math.floor(canvas.height * 0.85) + 'px sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = fg
  c.fillText(line, plate ? 284 : 256, canvas.height * 0.54, plate ? 409 : 489)
  if (plate) {
    c.fillStyle = '#15389b'
    c.fillRect(0, 0, 61, canvas.height)
    c.fillStyle = '#fff'
    c.font = 'bold 31px sans-serif'
    c.fillText('RO', 30, canvas.height * 0.74)
    c.fillStyle = '#ffdc4c'
    for (let i = 0; i < 10; i++) c.fillRect(28 + 15 * Math.cos(i * 0.628), 27 + 15 * Math.sin(i * 0.628), 4, 4)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  p.position.set(x, y, z)
  p.rotation.y = angle
  parent.add(p)
}

function wheel(f: Forms, s: number, offset: number, y: number, z: number, r: number, detail = false) {
  const x = s * offset
  const segments = detail ? 24 : 12
  const disc = (color: number, a: number, b: number, radius: number, shine = 0) => {
    f.rod(color, [x + s * a, y, z], [x + s * b, y, z], r * radius, segments, shine)
  }
  disc(black, -0.108, 0.066, 1)
  disc(rubber, 0.063, 0.089, 0.959)
  disc(black, 0.088, 0.093, 0.805)
  disc(chrome, 0.092, 0.098, 0.68, 0.67)
  disc(dark, 0.098, 0.105, 0.605, 0.21)
  disc(chrome, 0.105, 0.124, 0.38, 0.77)
  if (detail) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 6) * Math.PI,
        dy = Math.cos(a),
        dz = Math.sin(a)
      f.rod(
        chrome,
        [x + s * 0.111, y + dy * 0.108, z + dz * 0.108],
        [x + s * 0.103, y + dy * 0.197, z + dz * 0.197],
        0.019,
        5,
        0.64,
        0.027
      )
      if (i % 3 === 0)
        f.rod(
          rubber,
          [x + s * 0.121, y + dy * 0.074, z + dz * 0.074],
          [x + s * 0.132, y + dy * 0.074, z + dz * 0.074],
          0.012,
          6,
          0.22
        )
    }
    disc(black, 0.124, 0.129, 0.15, 0.13)
    disc(chrome, 0.129, 0.131, 0.102, 0.41)
  }
}

function saloon(f: Forms, hero: boolean, color: number, seed: number) {
  const plum = hero ? violet : color
  const accent = hero ? chrome : dark
  const sport = !hero && seed % 3 === 1
  const taxi = !hero && (seed === 3 || seed === 8)
  const wagon = !hero && (seed === 0 || seed === 5 || seed === 9)
  const roof = sport ? 1.31 : wagon ? 1.53 : 1.415
  const front = sport ? -2.13 : -2.09,
    back = sport ? 2.135 : 2.08
  f.box(black, 0, 0.393, 0, 1.36, 0.282, 3.98)
  // Closely spaced longitudinal stations cut a smooth pair of arches into each fender.
  const stations: [number, number][] = [
    [front, 0.369],
    [-1.85, 0.29],
  ]
  for (const z of [-1.273, 1.245]) {
    for (let i = 0; i <= 10; i++)
      stations.push([z - 0.377 * Math.cos((i * Math.PI) / 10), 0.3 + 0.38 * Math.sin((i * Math.PI) / 10)])
  }
  stations.push([1.846, 0.316], [back, 0.395])
  const widthAt = (z: number) => 0.821 - 0.066 * Math.max(0, Math.abs(z) - 1.75) * 3
  const belt = (z: number) => 0.856 + z * 0.019 - Math.max(0, -z - 1.11) * 0.082 - Math.max(0, z - 1.29) * 0.058
  for (const s of [-1, 1]) {
    for (let i = 1; i < stations.length; i++) {
      const [a, la] = stations[i - 1],
        [b, lb] = stations[i]
      const w = widthAt(a) * s,
        q = widthAt(b) * s
      const panelColor = (s < 0 && a >= 0.865) || (s > 0 && a < -0.894 && hero) ? plum : color
      f.panel(
        panelColor,
        [
          [w * 0.954, la, a],
          [w, 0.706, a],
          [q, 0.706, b],
          [q * 0.954, lb, b],
        ],
        0.185,
        [0.49, 0.95, 0.95, 0.49]
      )
      f.panel(
        panelColor,
        [
          [w, 0.706, a],
          [w * 0.981, belt(a) - 0.021, a],
          [q * 0.981, belt(b) - 0.021, b],
          [q, 0.706, b],
        ],
        0.24
      )
      f.panel(
        panelColor,
        [
          [w * 0.981, belt(a) - 0.021, a],
          [w * 0.93, belt(a), a],
          [q * 0.93, belt(b), b],
          [q * 0.981, belt(b) - 0.021, b],
        ],
        0.39,
        [1, 1.2, 1.2, 1]
      )
      if (hero && la + lb > 0.64) f.rod(dark, [w * 0.959, la, a], [q * 0.959, lb, b], 0.014, 5, 0.13)
    }
    f.path(
      accent,
      [
        [s * 0.768, 0.708, front],
        [s * 0.824, 0.709, -1.75],
        [s * 0.824, 0.709, 1.75],
        [s * 0.765, 0.71, back],
      ],
      0.015,
      0.56
    )
    f.rod(dark, [s * 0.793, 0.304, -0.879], [s * 0.793, 0.304, 0.854], 0.023, 6, 0.13)
    for (const z of [-0.839, 0.144, 0.818]) {
      f.path(
        0x302438,
        [
          [s * 0.807, belt(z), z],
          [s * 0.824, 0.701, z],
          [s * 0.79, 0.331, z],
        ],
        0.005
      )
    }
    for (const z of [-0.018, 0.686]) {
      f.box(black, s * 0.824, 0.768, z, 0.023, 0.04, 0.144)
      f.box(accent, s * 0.838, 0.775, z, 0.021, 0.022, 0.13, 0.69)
    }
    // Side glass has a different rake at each pillar.
    const corners: P[] = [
      [s * 0.747, 0.844, -1.018],
      [s * 0.58, roof - 0.038, -0.452],
      [s * 0.577, roof - 0.035, 0.667],
      [s * 0.734, 0.904, 1.217],
    ]
    f.panel(glass, corners, 0.78, [1.8, 0.7, 0.7, 1.8])
    f.path(accent, [...corners, corners[0]], 0.018, 0.5)
    f.rod(color, corners[0], corners[1], 0.031, 7, 0.35)
    f.rod(black, [s * 0.754, 0.878, 0.123], [s * 0.598, roof - 0.038, 0.12], 0.034, 6, 0.21)
    f.rod(accent, [s * 0.759, 0.871, -0.649], [s * 0.64, roof - 0.226, -0.639], 0.011, 5, 0.39)
    if (wagon) {
      f.panel(
        glass,
        [
          [s * 0.734, 0.904, 1.217],
          [s * 0.577, roof - 0.035, 0.667],
          [s * 0.59, roof - 0.032, 1.734],
          [s * 0.732, 0.846, 2.035],
        ],
        0.72
      )
      f.rod(color, corners[2], corners[3], 0.043, 7, 0.34)
      f.rod(color, [s * 0.596, roof - 0.042, 1.735], [s * 0.732, 0.846, 2.035], 0.051, 7, 0.23)
      f.rod(chrome, [s * 0.734, 0.89, 1.212], [s * 0.732, 0.845, 2.033], 0.014, 5, 0.31)
      f.path(
        black,
        [
          [s * 0.488, roof, -0.168],
          [s * 0.488, roof + 0.083, -0.112],
          [s * 0.488, roof + 0.083, 1.498],
          [s * 0.488, roof, 1.559],
        ],
        0.023
      )
    } else {
      f.panel(
        color,
        [
          [s * 0.743, 0.895, 1.168],
          [s * 0.581, roof - 0.031, 0.623],
          [s * 0.541, roof - 0.031, 0.772],
          [s * 0.678, 0.89, 1.39],
        ],
        0.34
      )
    }
    if (taxi) {
      for (let i = 0; i < 26; i++) {
        const z = -0.819 + i * 0.063
        for (let j = 0; j < 2; j++) {
          const y = 0.553 + j * 0.061,
            x = s * (0.809 + j * 0.006)
          f.panel((j + i) % 2 ? ivory : black, [
            [x, y, z],
            [x + s * 0.006, y + 0.061, z],
            [x + s * 0.006, y + 0.061, z + 0.063],
            [x, y, z + 0.063],
          ])
        }
      }
    }
    if (hero) {
      for (let i = 0; i < 3; i++)
        f.rod(
          black,
          [s * (0.714 - i * 0.01), 0.98 + i * 0.027, 1.125 - i * 0.033],
          [s * (0.681 - i * 0.01), 0.98 + i * 0.027, 1.224 - i * 0.033],
          0.007
        )
      f.panel(
        violet,
        [
          [s * 0.81, 0.464, -0.79],
          [s * 0.827, 0.695, -0.79],
          [s * 0.827, 0.695, -0.38],
          [s * 0.81, 0.464, -0.57],
        ],
        0.25
      )
      f.panel(
        ivory,
        [
          [s * 0.815, 0.519, -0.729],
          [s * 0.829, 0.677, -0.69],
          [s * 0.829, 0.677, -0.559],
        ],
        0.13
      )
      let n = s * 33
      const random = () => {
        n = (n * 16807 + 2147483647) % 2147483647
        return n / 2147483647
      }
      for (let i = 0; i < 37; i++) {
        const z = random() * 1.657 - 0.834,
          y = 0.339 + random() ** 3 * 0.33,
          x = s * (0.794 + 0.096 * (y - 0.291))
        f.panel(i % 2 ? 0x834326 : 0x592734, [
          [x, y, z],
          [x + s * 0.001, y + 0.008 + random() * 0.021, z + 0.009],
          [x, y, z + random() * 0.071],
        ])
      }
    }
    f.rod(black, [s * 0.793, 0.858, -0.786], [s * 0.903, 0.926, -0.768], 0.019)
    f.ball(s > 0 ? plum : dark, s * 0.918, 0.932, -0.769, 0.081, 0.052, 0.054, 8, 0.35)
    f.box(chrome, s * 0.92, 0.937, -0.719, 0.113, 0.063, 0.015, 0.87)
  }
  // Hood, waist, trunk and rolled-over roof.
  f.loft(
    color,
    0,
    [
      [front, 0.711, 0.046, 0.712],
      [-1.873, 0.746, 0.079, 0.692],
      [-1.06, 0.77, 0.09, 0.75],
      [0.56, 0.773, 0.085, 0.782],
      [1.405, 0.767, 0.083, 0.798],
      [1.97, 0.736, 0.058, 0.79],
      [back, 0.714, 0.055, 0.775],
    ],
    16,
    0.29,
    0.26,
    true
  )
  f.loft(
    sport ? black : color,
    0,
    [
      [roof - 0.071, 0.597, 0.618, 0.117, 0.59],
      [roof - 0.029, 0.606, 0.648, 0.117],
      [roof, 0.573, 0.604, 0.117, 1.22],
      [roof + 0.016, 0.467, 0.509, 0.117],
    ],
    16,
    0.34,
    0.36
  )
  if (wagon) {
    f.box(color, 0, roof - 0.035, 1.19, 1.196, 0.094, 1.149, 0.27)
    f.box(color, 0, 0.852, 1.66, 1.475, 0.081, 0.773, 0.21)
  }
  if (taxi) {
    f.box(black, 0, roof + 0.021, 0.01, 0.546, 0.046, 0.263)
    f.box(0xffc820, 0, roof + 0.12, 0.01, 0.471, 0.169, 0.217, 1.95)
    for (const s of [-1, 1]) {
      const z = s * 0.122 + 0.01
      // Stencil on both faces keeps the rooftop lamp in the car's single draw.
      for (const path of [
        [
          [-0.18, 0.16],
          [-0.098, 0.16],
        ],
        [
          [-0.139, 0.16],
          [-0.139, 0.074],
        ],
        [
          [-0.076, 0.074],
          [-0.046, 0.16],
          [-0.016, 0.074],
        ],
        [
          [-0.065, 0.104],
          [-0.028, 0.104],
        ],
        [
          [0.008, 0.16],
          [0.084, 0.074],
        ],
        [
          [0.084, 0.16],
          [0.008, 0.074],
        ],
        [
          [0.139, 0.074],
          [0.139, 0.16],
        ],
      ])
        f.path(
          black,
          path.map(([x, y]) => [s * x, roof + y, z]),
          0.011
        )
    }
  }
  const windshield: P[] = [
    [-0.747, 0.84, -1.039],
    [-0.583, roof - 0.035, -0.472],
    [0.583, roof - 0.035, -0.472],
    [0.747, 0.84, -1.039],
  ]
  const rear: P[] = wagon
    ? [
        [-0.728, 0.858, 2.046],
        [-0.592, roof - 0.03, 1.735],
        [0.592, roof - 0.03, 1.735],
        [0.728, 0.858, 2.046],
      ]
    : [
        [-0.674, 0.881, 1.398],
        [-0.547, roof - 0.038, 0.759],
        [0.547, roof - 0.038, 0.759],
        [0.674, 0.881, 1.398],
      ]
  for (const win of [windshield, rear]) {
    f.panel(glass, win, 0.74, [1.3, 0.65, 0.65, 1.3])
    f.path(black, [...win, win[0]], 0.023, 0.31)
  }
  if (hero) {
    for (let i = 1; i < 8; i++) {
      const t = i * 0.125,
        y = 0.88 + t * (roof - 0.918),
        z = 1.404 - t * 0.639,
        w = 0.663 - t * 0.126
      f.rod(0x725754, [-w, y, z], [w, y, z], 0.0025, 4, 0.32)
    }
    f.rod(black, [0.56, 0.889, 1.394], [0.65, 1.823, 1.65], 0.005)
    f.ball(black, 0.65, 1.823, 1.65, 0.012, 0.014, 0.012)
    for (const s of [-1, 1]) {
      f.rod(black, [s * 0.377, 0.852, -1.055], [s * 0.377 + 0.327, 0.903, -0.994], 0.008)
      f.rod(chrome, [s * 0.613, 0.854, -1.04], [s * 0.545, 0.765, -2.047], 0.009, 6, 0.43)
      f.rod(dark, [s * 0.677, 0.884, 1.401], [s * 0.649, 0.84, 2.067], 0.007)
    }
    f.panel(
      violet,
      [
        [-0.527, 0.887, 1.404],
        [-0.327, 0.887, 1.404],
        [-0.318, 0.84, 2.074],
        [-0.511, 0.84, 2.074],
      ],
      0.24
    )
    f.panel(
      ivory,
      [
        [-0.293, 0.888, 1.404],
        [-0.267, 0.888, 1.404],
        [-0.256, 0.842, 2.074],
        [-0.29, 0.842, 2.074],
      ],
      0.19
    )
  }
  f.box(color, 0, 0.583, back - 0.032, 1.526, 0.423, 0.064, 0.21)
  f.box(color, 0, 0.553, front + 0.029, 1.514, 0.368, 0.058, 0.28)
  f.box(black, 0, 0.589, front - 0.009, 1.448, 0.212, 0.031)
  for (let i = 0; i < 5; i++) f.box(dark, 0, 0.503 + i * 0.041, front - 0.027, 0.886, 0.011, 0.021, 0.37)
  f.box(chrome, 0, 0.584, front - 0.042, 0.093, 0.112, 0.027, 0.75)
  for (const s of [-1, 1]) {
    f.box(accent, s * 0.579, 0.586, front - 0.029, 0.293, 0.19, 0.071, 0.54)
    f.box(ivory, s * 0.576, 0.586, front - 0.069, 0.248, 0.145, 0.026, 2.26)
    f.box(amber, s * 0.727, 0.594, front - 0.027, 0.041, 0.148, 0.085, 1.62)
    f.box(black, s * 0.576, 0.619, back + 0.021, 0.331, 0.164, 0.063)
    f.box(chrome, s * 0.576, 0.619, back + 0.041, 0.316, 0.145, 0.037, 0.45)
    f.box(0xd10a24, s * 0.548, 0.619, back + 0.063, 0.234, 0.126, 0.024, 1.76)
    f.box(amber, s * 0.695, 0.619, back + 0.063, 0.056, 0.127, 0.024, 1.48)
    if (hero)
      for (let i = 0; i < 3; i++)
        f.box(0xff6b58, s * 0.55, 0.581 + i * 0.036, back + 0.076, 0.218, 0.008, 0.003, 1.57)
    for (const z of [back + 0.042, front - 0.041]) {
      if (s > 0) {
        f.box(accent, 0, 0.398, z, 1.642, 0.111, 0.14, 0.62)
        f.box(rubber, 0, 0.395, z + Math.sign(z) * 0.068, 1.617, 0.037, 0.018)
      }
      f.box(black, s * 0.485, 0.401, z + Math.sign(z) * 0.044, 0.074, 0.157, 0.111, 0.13)
    }
  }
  f.box(black, 0, 0.603, back + 0.018, 0.603, 0.181, 0.036)
  f.box(ivory, 0, 0.604, back + 0.039, 0.535, 0.127, 0.015)
  f.rod(black, [-0.48, 0.236, 1.79], [-0.48, 0.236, back + 0.073], 0.043, 9, 0.3)
  f.box(chrome, 0, 0.774, back + 0.004, 1.476, 0.023, 0.02, 0.72)
  if (hero) {
    for (let i = 0; i < 2; i++) f.box(0x797680, -0.715 + i * 0.071, 0.399, back + 0.045, 0.051, 0.121, 0.168, 0.15)
    for (let i = 0; i < 3; i++)
      f.box([0x195dda, 0xffd21c, 0xd61624][i], 0.525 + i * 0.041, 0.734, back + 0.013, 0.042, 0.049, 0.015, 1.2)
    f.box(0xffe6a1, -0.474, 0.737, back + 0.014, 0.119, 0.039, 0.018)
    // An enamel builder badge just above the demister grid.
    const sticker = (c: number, x: number, y: number, w: number, h: number, offset: number) => {
      function pt(a: number, b: number): P {
        return [a, b, 1.408 - (b - 0.881) * 1.288 + offset]
      }
      f.panel(c, [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)], 1.26)
    }
    sticker(violet, -0.582, 0.949, 0.207, 0.079, 0)
    sticker(ivory, -0.56, 0.979, 0.081, 0.017, 0.004)
    sticker(ivory, -0.526, 0.962, 0.015, 0.05, 0.004)
    sticker(lemon, -0.459, 0.966, 0.051, 0.041, 0.004)
    // The thin gutter joins the A posts to the roof.
    for (const s of [-1, 1])
      f.rod(chrome, [s * 0.599, roof - 0.036, -0.465], [s * 0.599, roof - 0.034, 0.669], 0.009, 5, 0.47)
  }
}

function ministry(f: Forms) {
  const navy = 0x1e2845
  f.loft(
    navy,
    0,
    [
      [0.274, 0.877, 2.308, 0, 0.49],
      [0.463, 0.98, 2.43],
      [1.129, 0.993, 2.417],
      [1.298, 0.981, 2.343, 0.068],
      [2.256, 0.932, 2.065, 0.301],
      [2.362, 0.873, 1.998, 0.285],
    ],
    16,
    0.18,
    0.17
  )
  f.box(black, 0, 0.698, -2.39, 1.783, 0.369, 0.126)
  f.box(dark, 0, 0.424, -2.428, 1.932, 0.224, 0.117)
  f.box(dark, 0, 0.421, 2.372, 1.944, 0.237, 0.186)
  f.box(chrome, 0, 2.336, -1.118, 1.394, 0.129, 0.326, 0.43)
  f.box(black, 0, 0.743, -2.459, 0.756, 0.237, 0.046)
  for (let i = 0; i < 5; i++) f.box(pewterColor, 0, 0.663 + i * 0.044, -2.484, 0.714, 0.013, 0.018, 0.29)
  f.box(chrome, 0, 0.742, -2.506, 0.124, 0.147, 0.022, 0.78)
  f.rod(black, [0, 1.267, -2.349], [0, 2.182, -1.855], 0.019)
  f.rod(black, [-0.882, 1.268, -2.353], [0.882, 1.268, -2.353], 0.029)
  f.panel(
    glass,
    [
      [-0.865, 1.27, -2.339],
      [0.865, 1.27, -2.339],
      [0.814, 2.179, -1.844],
      [-0.814, 2.179, -1.844],
    ],
    0.83
  )
  for (const s of [-1, 1]) {
    f.box(ivory, s * 0.643, 0.746, -2.453, 0.375, 0.148, 0.037, 2.22)
    f.box(0xf3dec9, s * 0.977, 1.052, 0.152, 0.057, 0.237, 4.264, 0.12)
    f.box(red, s * 0.982, 0.867, 0.152, 0.053, 0.077, 4.266, 0.32)
    f.panel(
      glass,
      [
        [s * 1.001, 1.285, -2.168],
        [s * 0.961, 2.181, -1.61],
        [s * 0.961, 2.181, -0.675],
        [s * 1.001, 1.285, -0.675],
      ],
      0.77
    )
    f.box(black, s * 0.43, 1.601, 2.398, 0.756, 0.866, 0.067)
    f.box(glass, s * 0.43, 1.609, 2.44, 0.693, 0.787, 0.038, 0.39)
    f.box(red, s * 0.848, 0.972, 2.402, 0.134, 0.491, 0.074, 1.82)
    f.box(ivory, s * 0.417, 0.931, 2.436, 0.732, 0.209, 0.081)
    for (let i = 0; i < 5; i++) f.box(dark, s * (0.184 + i * 0.127), 1.609, 2.479, 0.032, 0.8, 0.034, 0.22)
    f.box(black, s * 1.048, 1.508, -1.948, 0.195, 0.303, 0.1)
    f.box(chrome, s * 1.048, 1.508, -1.896, 0.168, 0.267, 0.011, 0.59)
    f.path(
      black,
      [
        [s * 0.99, 0.716, -0.64],
        [s * 1.015, 1.182, -0.64],
        [s * 0.965, 2.212, -0.64],
      ],
      0.014
    )
    f.box(black, s * 1.016, 1.203, -0.882, 0.051, 0.063, 0.219)
    f.box(chrome, s * 1.038, 1.199, -0.882, 0.018, 0.024, 0.153, 0.63)
    f.box(0xf7a02f, s * 1.005, 0.628, 2.051, 0.042, 0.093, 0.162, 1.63)
    f.box(black, s * 0.047, 1.362, 2.397, 0.017, 1.709, 0.096)
    for (const z of [-1.593, 1.591]) {
      f.rod(black, [s * 0.95, 0.398, z], [s * 1.018, 0.398, z], 0.394, 16)
      wheel(f, s, 0.982, 0.356, z, 0.355)
    }
  }
}

function tramBody(f: Forms) {
  const jade = 0x15a076,
    shell = 0xe6d7bd
  f.loft(
    shell,
    0,
    [
      [0.38, 1.071, 6.569, 0, 0.44],
      [0.685, 1.192, 6.705],
      [1.615, 1.21, 6.73],
      [3.079, 1.185, 6.699],
      [3.232, 1.116, 6.586],
    ],
    24,
    0.143,
    0.12
  )
  f.loft(
    jade,
    0,
    [
      [0.673, 1.211, 6.728],
      [1.191, 1.22, 6.739],
    ],
    24,
    0.141,
    0.15
  )
  f.box(pewterColor, 0, 3.239, 0, 2.06, 0.169, 12.869, 0.32)
  f.box(dark, 0, 3.376, -1.156, 1.51, 0.169, 0.31)
  for (const s of [-1, 1]) {
    f.box(glass, 0, 2.181, s * 6.724, 2.036, 1.538, 0.054, 0.81)
    f.box(black, 0, 2.782, s * 6.752, 1.834, 0.353, 0.054)
    f.box(dark, 0, 0.538, s * 6.689, 2.101, 0.283, 0.13)
    f.box(black, 0, 1.986, s * 6.763, 0.041, 1.142, 0.022)
    f.box(shell, 0, 1.21, s * 6.744, 0.621, 0.177, 0.024)
    f.box(dark, 0, 0.329, s * 4.283, 1.571, 0.316, 2.106)
    f.box(black, 0, 0.313, s * 6.74, 0.243, 0.212, 0.429)
    for (const side of [-1, 1]) {
      f.box(s < 0 ? ivory : red, side * 0.769, 0.928, s * 6.743, 0.315, 0.16, 0.037, 2.08)
      for (let j = 0; j < 2; j++) wheel(f, side, 0.9, 0.338, s * (3.681 + j * 1.335), 0.333)
    }
    for (let i = 0; i < 10; i++) {
      const z = 1.244 * (i - 4.5)
      const door = s === 1 && (i === 0 || i === 4 || i === 9)
      f.box(black, s * 1.213, door ? 1.766 : 2.182, z, 0.059, door ? 2.459 : 1.381, 1.171)
      f.box(glass, s * 1.241, door ? 1.86 : 2.191, z, 0.031, door ? 2.128 : 1.263, 1.069, 0.66)
      f.box(
        door ? jade : dark,
        s * 1.258,
        door ? 1.763 : 2.641,
        z,
        0.046,
        door ? 2.49 : 0.041,
        door ? 0.078 : 1.081
      )
      if (!door) {
        f.box(0xffc653, s * 1.258, 2.756, z, 0.014, 0.061, 1.017, 1.8)
        f.box(black, s * 1.254, 1.682, z, 0.018, 0.099, 1.025)
        f.box(pewterColor, s * 1.255, 2.196, z + 0.356, 0.019, 0.844, 0.027)
      } else {
        f.box(amber, s * 1.257, 1.264, z + 0.408, 0.036, 0.088, 0.084, 1.32)
      }
    }
    f.box(dark, 0, 3.428, s * 3.905, 1.855, 0.29, 3.095)
    for (let i = 0; i < 11; i++) f.box(pewterColor, 0, 3.578, s * (2.605 + i * 0.252), 1.761, 0.056, 0.095)
    f.path(
      dark,
      [
        [s * 0.612, 3.408, -1.156],
        [s * 0.553, 4.345, 1.225],
        [s * 0.533, 5.797, -0.843],
      ],
      0.047,
      0.36
    )
  }
  f.rod(black, [-1.064, 5.797, -0.843], [1.064, 5.797, -0.843], 0.064)
}
const pewterColor = 0x626678

const shells = new Map<string, T.Mesh>()
function shell(kind: Kind, variant: number) {
  const id = kind + '-' + variant
  if (!shells.has(id)) {
    const f = new Forms()
    if (kind === 'van') ministry(f)
    else if (kind === 'tram') tramBody(f)
    else {
      const hero = kind === 'dacia'
      saloon(f, hero, hero ? lemon : paint[variant], variant)
      if (!hero) for (const s of [-1, 1]) for (const z of [-1.273, 1.245]) wheel(f, s, 0.738, 0.305, z, 0.304)
    }
    shells.set(id, f.mesh())
  }
  return shells.get(id)!.clone()
}

export function makeCar(kind: Kind, seed = 0) {
  const root = new T.Group(),
    body = new T.Group()
  const hero = kind === 'dacia',
    van = kind === 'van',
    tram = kind === 'tram'
  root.add(body)
  body.add(shell(kind, kind === 'traffic' ? Math.abs(Math.floor(seed)) % paint.length : 0))
  contact(root, tram ? 4.7 : van ? 3.7 : 3.26, tram ? 21 : van ? 7.95 : 6.625)
  const wheels: T.Mesh[] = [],
    brakes: T.Sprite[] = [],
    flash: T.Sprite[] = []
  if (hero) {
    sign(body, 'B 130 BLD', '#e7e5d6', '#171328', 0.528, 0.121, 0, 0.606, 2.132, 0, true)
    sign(body, 'B 130 BLD', '#e7e5d6', '#171328', 0.51, 0.114, 0, 0.393, -2.22, Math.PI, true)
    sign(body, 'D A C I A   1300', '#201e32', '#e2e0d2', 0.316, 0.047, 0, 0.733, 2.112)
    for (const s of [-1, 1]) {
      const f = new Forms()
      wheel(f, s, 0, 0, 0, 0.305, true)
      for (const z of [-1.273, 1.245]) {
        const mesh = z < 0 ? f.mesh() : wheels[wheels.length - 1].clone()
        mesh.position.set(s * 0.738, 0.306, z)
        mesh.rotation.order = 'YXZ'
        wheels.push(mesh)
        root.add(mesh)
      }
      brakes.push(glow(body, red, s * 0.549, 0.62, 2.177, 1.34, 0.71, 0.37))
      glow(body, 0xffdc98, s * 0.575, 0.592, -2.205, 1.78, 0.811, 0.58)
    }
  }
  if (van) {
    for (const s of [-1, 1]) {
      const c = s === 1 ? 0x1265ff : 0xff1622
      const light = new T.Mesh(new T.BoxGeometry(0.59, 0.157, 0.306), new T.MeshBasicMaterial({ color: c }))
      light.position.set(s * 0.34, 2.47, -1.117)
      body.add(light)
      flash.push(glow(body, c, s * 0.39, 2.57, -1.108, 3.83, 1.818))
      sign(
        body,
        'M I N I S T E R U L',
        '#ecdfcf',
        '#1a2037',
        1.936,
        0.222,
        s * 1.015,
        1.071,
        0.741,
        (s * Math.PI) / 2
      )
    }
  }
  if (tram) sign(body, '41   PIAȚA PRESEI', '#171424', '#ffb43a', 1.759, 0.284, 0, 2.782, -6.79, Math.PI)
  let lastTime = 0,
    suspension = seed * 0.5
  function animate(time: number, speed: number, steer: number, braking: boolean) {
    const dt = Math.max(0, Math.min(0.1, time - lastTime))
    lastTime = time
    if (tram) return
    const damping = 1 - Math.exp(-dt * 9)
    const lean = Math.min(1, Math.abs(speed) * 0.084) * steer * (hero ? 0.069 : 0.022)
    const dive = braking && Math.abs(speed) > 1 ? (hero ? -0.024 : -0.008) : 0
    body.rotation.z += (lean - body.rotation.z) * damping
    body.rotation.x += (dive - body.rotation.x) * damping
    suspension += dt * (11 + Math.abs(speed))
    body.position.y = 0.006 * Math.sin(suspension) + Math.abs(body.rotation.z) * 0.24
    for (const w of wheels) {
      w.rotation.x -= (speed * dt) / 0.305
      if (w.position.z < 0) w.rotation.y += (-steer * 0.48 - w.rotation.y) * damping
    }
    for (const light of brakes) light.material.opacity = braking ? 0.98 : 0.31
    for (let i = 0; i < flash.length; i++)
      flash[i].material.opacity = (Math.floor(time * 8) + i) % 2 ? 0.73 : 0.037
  }
  return { root, animate }
}

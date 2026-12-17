import * as T from 'three'
import { Forms, type P } from './forms.ts'
import { patinaMetal } from './patina.ts'

const oxide = 0x32353a,
  dark = 0x181b1e,
  steel = 0x606a6e,
  edge = 0xa2a39b,
  brass = 0xc8924d,
  orange = 0xff5414,
  amber = 0xf59938,
  ivory = 0xffdeb0,
  ink = 0x133944

// Three shallow planes keep the star and the waves clear of the brass rim.
function crest(f: Forms, at: (x: number, y: number, depth: number) => P, size: number) {
  function disc(c: number, r: number, shine: number, depth: number, n = 20) {
    const verts: P[] = []
    for (let i = 0; i < n; i++) {
      const t = (2 * Math.PI * i) / n
      verts.push(at(size * r * Math.cos(t), size * r * Math.sin(t), depth))
    }
    f.panel(c, verts, shine)
  }
  disc(brass, 1, 0.54, 0)
  disc(ink, 0.867, 0.12, 0.128)
  const point = (a: number, r: number) => at(size * r * Math.sin(a), size * (0.16 + r * Math.cos(a)), 0.26)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    f.panel(
      ivory,
      [point(a - 0.37, 0.22), point(a, i % 2 ? 0.417 : 0.637), point(a + 0.37, 0.22), point(0, 0)],
      0.15
    )
  }
  for (const y of [-0.426, -0.593]) {
    const wave = (x: number, v: number) => at(size * x, size * (y + v + 0.043 * Math.cos((x + 0.07) * 12)), 0.26)
    for (let i = -6; i < 6; i++) {
      const a = i * 0.083,
        b = a + 0.083
      f.panel(ivory, [wave(a, 0), wave(b, 0), wave(b, 0.079), wave(a, 0.079)], 0.1)
    }
  }
}

function frame(f: Forms) {
  // Ribbed oxblood grip, dark backstrap, brass lanyard eye.
  f.loft(
    0x482623,
    0,
    [
      [-70, 12, 16, 6, 0.61],
      [-66, 15, 20, 6],
      [-57, 14, 18, 4, 1.21],
      [-31, 12, 17, 1],
      [9, 12, 17, -1],
      [29, 14, 18, 0],
      [45, 16, 20, 1],
      [51, 17, 22, 0],
    ],
    20,
    0.62,
    0.18
  )
  f.loft(
    oxide,
    0,
    [
      [-73, 13, 17, 6],
      [-71, 16, 21, 6],
      [-67, 16, 21, 6],
      [-65, 15, 20, 6],
    ],
    20,
    0.65,
    0.53
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      const y = -60 + i * 5.7
      const x = s * (12.1 + Math.max(0, -y - 29) * 0.065 + Math.max(0, y - 9) * 0.077)
      const z = Math.max(0, -y) * 0.076
      f.rod(0x75392a, [x, y - 1.6, z - 11], [x, y + 1.6, z + 10], 1, 6, 0.17)
    }
    for (const [y, z, x] of [
      [-56, 6, 14.4],
      [31, 2, 14.7],
    ]) {
      f.rod(brass, [s * x, y, z], [s * (x + 1.3), y, z], 3.54, 10, 0.63)
      f.rod(dark, [s * (x + 1.43), y - 1.1, z - 2.1], [s * (x + 1.43), y + 1.1, z + 2.1], 0.54, 5)
    }
  }
  f.box(steel, 0, -74, 14, 8, 7, 10, 0.5)
  f.path(
    brass,
    Array.from(
      { length: 19 },
      (_, i): P => [8.3 * Math.sin((i * Math.PI) / 9), -83 + 8.8 * Math.cos((i * Math.PI) / 9), 14]
    ),
    1.62,
    0.65
  )

  // The wide, recessed front loop leaves daylight below the forefinger.
  const bow: [number, number][] = [
    [14, -12],
    [10, -28],
    [10, -44],
    [12, -53],
    [16, -60],
    [23, -65],
    [35, -68],
    [57, -68],
  ]
  for (let i = 1; i < bow.length; i++) {
    const [y0, z0] = bow[i - 1],
      [y1, z1] = bow[i]
    const strip = (y: number, z: number, s: number, d: number): P => [s * 6.4, y + d * 2.7, z + d * 2.5]
    for (const s of [-1, 1]) {
      f.panel(steel, [strip(y0, z0, s, -1), strip(y1, z1, s, -1), strip(y1, z1, s, 1), strip(y0, z0, s, 1)], 0.5)
      f.panel(oxide, [strip(y0, z0, -1, s), strip(y1, z1, -1, s), strip(y1, z1, 1, s), strip(y0, z0, 1, s)], 0.41)
    }
  }
  f.path(
    brass,
    [
      [0, 51, -42],
      [0, 41, -35],
      [0, 32, -32],
      [0, 24, -33],
      [0, 20, -38],
    ],
    3.76,
    0.49
  )
  // Blued steel arched over the glove. The white chips and diagonal ribs
  // on the thumb pad catch the light when the wrist rolls into view.
  f.loft(
    oxide,
    0,
    [
      [43, 14, 22, 0, 0.51],
      [46, 17, 40, -15, 0.69],
      [50, 19, 49, -22],
      [55, 20, 50, -23, 1.1],
      [62, 21, 47, -21],
      [66, 20, 47, -21],
    ],
    24,
    0.39,
    0.39
  )
  f.rod(oxide, [0, 90, -18.96], [0, 90, 4], 24.5, 26, 0.42)
  f.rod(edge, [0, 90, -18.98], [0, 90, -18.3], 18.8, 24, 0.53)
  f.loft(
    steel,
    0,
    [
      [56, 20, 20, 7],
      [64, 23, 22, 6],
      [82, 25, 24, 5],
      [95, 24, 23, 5],
      [105, 19, 20, 5],
      [110, 12, 17, 4],
    ],
    24,
    0.75,
    0.49
  )
  f.loft(
    orange,
    0,
    [
      [48, 15, 21, 8],
      [54, 18, 22, 7],
      [70, 21, 21, 9],
      [82, 22, 20, 11],
      [91, 21, 19, 11],
      [98, 18, 17, 11],
    ],
    22,
    0.74,
    -0.86
  )
  for (const s of [-1, 1]) {
    f.box(oxide, 18.9 * s, 58, -30, 3, 7, 46, 0.37)
    f.box(edge, 20.4 * s, 61.7, -31, 1, 1, 45, 0.51)
    for (let k = 0; k < 4; k++) f.box(dark, s * 20.52, 57, -38 + k * 6, 1, 4, 2, 0.34)
    f.rod(oxide, [s * 15, 56, -71], [s * 22, 56, -71], 11, 20, 0.43)
    f.rod(edge, [s * 22, 56, -71], [s * 23, 56, -71], 8.3, 20, 0.69)
    f.rod(dark, [s * 23.19, 53, -76], [s * 23.19, 59, -66], 1.2, 6)
    f.rod(oxide, [s * 15, 80, 7], [s * 24.8, 80, 7], 9, 20, 0.45)
    f.rod(brass, [s * 24.8, 80, 7], [s * 25.8, 80, 7], 6.9, 18, 0.62)
    f.rod(dark, [s * 26, 83, 4], [s * 26, 77, 10], 0.94, 5)
  }
  f.loft(
    oxide,
    0,
    [
      [83, 9, 10, 13],
      [99, 11, 13, 19],
      [109, 9, 14, 20],
      [116, 9, 13, 24],
    ],
    12,
    0.45,
    0.43
  )
  f.box(steel, 0, 116, 29, 25, 6, 21, 0.51)
  for (let i = 0; i < 6; i++) f.box(i === 5 ? edge : oxide, 0, 119, 20 + i * 3.4, 24, 1.9, 1.9, 0.45)
  // Back plate crest, legible from the eye camera.
  f.rod(oxide, [0, 76, 23], [0, 76, 32.2], 12.2, 24, 0.34)
  crest(f, (x, y, d) => [x, 76 + y, 32.33 + d], 10.6)
}

// Ring surface with a real inside wall. Keeping the throat hollow also
// gives the capsule a dark outline when the housing swings open.
function shroud(f: Forms) {
  const centre = 90
  const tube = (c: number, z0: number, z1: number, a: number, b: number, shine: number, n = 32) => {
    for (let i = 0; i < n; i++) {
      const point = (k: number, r: number, z: number): P => [
        r * Math.cos((k * 2 * Math.PI) / n),
        centre + r * Math.sin((k * 2 * Math.PI) / n),
        z,
      ]
      f.panel(c, [point(i, a, z0), point(i + 1, a, z0), point(i + 1, b, z1), point(i, b, z1)], shine)
    }
  }
  tube(0x1a1618, -204, -19, 20, 20, 0.09)
  f.rod(dark, [0, centre, -152], [0, centre, -114], 20.1, 24, 0.01)
  tube(steel, -204, -204, 20, 24, 0.57)
  tube(0xc0b29e, -204, -202, 24, 28, 0.65)
  tube(oxide, -202, -185, 28, 28, 0.48)
  for (const z of [-200, -196, -192, -188]) tube(dark, z, z + 1.28, 28.22, 28.22, 0.23)
  tube(brass, -185, -183, 28, 28, 0.49)
  tube(orange, -183, -172, 27.7, 27.7, -0.85)
  tube(ivory, -172, -165, 27.7, 27.7, -0.86)
  tube(orange, -165, -159, 27.7, 27.7, -0.85)
  tube(ivory, -159, -155, 27.7, 27.7, -0.86)
  tube(orange, -155, -48, 27.7, 29.3, -0.85)
  tube(amber, -48, -44, 29.3, 28.5, -0.81)
  tube(oxide, -44, -41, 28.5, 29.2, 0.52)
  tube(steel, -41, -23, 29.2, 29.2, 0.39)
  for (let i = 0; i < 4; i++) tube(oxide, -39 + i * 4, -37 + i * 4, 29.6, 29.6, 0.24)
  tube(edge, -23, -21, 29.2, 27.8, 0.61)
  tube(oxide, -21, -19, 27.8, 24, 0.46)
  tube(brass, -19, -19, 24, 20, 0.64)
  for (const s of [-1, 1]) {
    f.rod(oxide, [s * 25, centre, -93], [s * 30.12, centre, -93], 17.5, 24, 0.38)
    crest(f, (x, y, d) => [s * (30.29 + d), centre + y, -93 + s * x], 16.2)
    for (const z of [-143, -135, -127]) {
      f.rod(0x88341e, [s * 27.4, centre - 5, z], [s * 27.4, centre + 5, z + 4], 1.87, 6, 0.26)
      f.rod(amber, [s * 27.7, centre - 5, z + 1], [s * 27.7, centre + 5, z + 5], 0.67, 5, 0.31)
    }
    for (const z of [-61, -54]) {
      f.box(0x9e3013, s * 26.4, centre - 1, z, 6, 14, 4, 0.09)
      f.box(orange, s * 27, centre, z + 1.4, 6, 14, 2, -0.25)
    }
  }
  f.box(0x713620, 0, 118, -116, 8, 3, 139, 0.24)
  f.box(amber, 0, 119.7, -116, 5, 1.2, 137, -0.39)
  f.box(oxide, 0, 121, -179, 7, 7.6, 14, 0.34)
  f.box(ivory, 0, 122, -171.8, 2, 4.2, 1.2, 0.26)
  // Raised back-sight ears. The pale dots bracket the front bead.
  for (const s of [-1, 1]) {
    f.box(oxide, s * 10, 119, -33, 10, 12, 10, 0.41)
    f.rod(ivory, [s * 9, 121, -30], [s * 9, 121, -27], 1.76, 8, 0.13)
  }
  f.box(steel, 0, 62, -71, 32, 14, 26, 0.42)
  f.rod(oxide, [-16, 56, -71], [16, 56, -71], 9.3, 16, 0.47)
}

function capsule(f: Forms) {
  f.rod(0x9c261d, [0, 0, -72], [0, 0, -58], 16, 22, 0.26, 17.4)
  f.rod(0xe83e20, [0, 0, -58], [0, 0, -22], 17.4, 22, 0.16)
  for (const z of [-57, -52]) f.rod(ivory, [0, 0, z], [0, 0, z + 3.1], 17.9, 22, 0.15)
  f.rod(brass, [0, 0, -22], [0, 0, -3], 17.9, 22, 0.6)
  f.rod(0xc4995f, [0, 0, -4], [0, 0, 0], 19.6, 22, 0.57)
  f.rod(0x734423, [0, 0, 0], [0, 0, 0.3], 7, 16, 0.32)
  f.rod(edge, [0, 0, 0.3], [0, 0, 1.5], 4, 16, 0.63)
}

function bake(draw: (f: Forms) => void) {
  const f = new Forms()
  draw(f)
  const g = f.geometry().scale(0.001, 0.001, 0.001)
  g.computeBoundingBox()
  return g
}
let cast: T.BufferGeometry[] | undefined

/** Farul. The grip centre is the origin. Local −Z is forward with +Y up.
 * The two rigs share all three surfaces. Only the housing rotates. */
export function makeSignalPistol(firstPerson = false) {
  const root = new T.Group()
  root.name = 'Farul / signal pistol'
  const shapes = (cast ??= [bake(frame), bake(shroud), bake(capsule)])
  const finish = patinaMetal(firstPerson)
  const mesh = (index: number, name: string) => {
    const part = new T.Mesh(shapes[index], finish)
    part.name = 'Farul / ' + name
    part.castShadow = part.receiveShadow = part.frustumCulled = !firstPerson
    if (firstPerson) part.renderOrder = 980
    return part
  }
  const grip = mesh(0, 'grip')
  const barrel = mesh(1, 'barrel')
  const pod = mesh(2, 'capsule')
  const hinge = new T.Group()
  hinge.name = 'Farul / hinge'
  hinge.position.set(0, 0.056, -0.071)
  barrel.position.copy(hinge.position).negate()
  hinge.add(barrel)
  const muzzle = new T.Object3D()
  muzzle.name = 'Farul / muzzle'
  muzzle.position.set(0, 0.09, -0.205)
  barrel.add(muzzle)
  root.add(grip, hinge, pod)
  pod.visible = false
  return { root, hinge, muzzle, pod }
}

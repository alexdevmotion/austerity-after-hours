import * as T from 'three'
import { Batch, surface, type Vec } from '../batch.ts'
import { lathe, slab, sphere, turn } from './shape.ts'

type Piece = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'

const stone = [0xffedc2, 0x1671af]
const inlay = [0xc89155, 0x0b4162]

function knight(g: Batch, side: number) {
  // A cut-out horse profile with the jaw returning under the cheek and
  // a stepped mane. The two sides are closed independently of the rim.
  const contour = [
    [-0.18, 0.32],
    [-0.17, 0.39],
    [-0.06, 0.53],
    [-0.025, 0.6],
    [-0.103, 0.547],
    [-0.157, 0.517],
    [-0.225, 0.542],
    [-0.247, 0.605],
    [-0.15, 0.713],
    [-0.079, 0.766],
    [-0.073, 0.86],
    [-0.004, 0.808],
    [0.044, 0.825],
    [0.115, 0.76],
    [0.19, 0.603],
    [0.2, 0.47],
    [0.16, 0.33],
  ].map(([z, y]) => new T.Vector2(z, y))
  const faces = T.ShapeUtils.triangulateShape(contour, [])
  const p = (i: number, s: number): Vec => [
    s * (contour[i].x < -0.143 ? 0.063 : 0.088),
    contour[i].y,
    contour[i].x,
  ]
  const col = stone[side]
  for (const s of [-1, 1]) {
    for (const [a, b, c] of faces) {
      const A = p(s === 1 ? c : a, s),
        B = p(b, s),
        C = p(s === 1 ? a : c, s)
      g.quad(A, B, C, C, col)
    }
    sphere(g, s * 0.085, 0.713, -0.069, 0.023, 0x211c23, 6)
    g.strut([s * 0.09, 0.627, -0.177], [s * 0.09, 0.709, -0.1], 0.012, inlay[side])
    g.strut([s * 0.088, 0.57, -0.174], [s * 0.088, 0.646, -0.196], 0.01, inlay[side])
  }
  for (let i = 0; i < contour.length; i++) {
    const j = (i + 1) % contour.length
    g.quad(p(i, -1), p(j, -1), p(j, 1), p(i, 1), i >= 12 && i <= 15 ? inlay[side] : col)
  }
}

function piece(material: T.Material, role: Piece, side: number) {
  const g = new Batch()
  const color = stone[side],
    trim = inlay[side]
  const h = { p: 0.322, n: 0.336, b: 0.537, r: 0.508, q: 0.675, k: 0.722 }[role]
  g.surface = surface.canvas
  lathe(
    g,
    0,
    0,
    [
      [0, 0],
      [0, 0.25],
      [0.032, 0.267],
      [0.081, 0.265],
      [0.111, 0.222],
      [0.15, 0.215],
      [0.169, 0.181],
    ],
    color,
    16
  )
  lathe(
    g,
    0,
    0,
    [
      [0.108, 0.225],
      [0.124, 0.225],
      [0.139, 0.215],
    ],
    trim,
    16
  )
  const waist = role === 'r' ? 0.14 : role === 'n' ? 0.124 : 0.087
  lathe(
    g,
    0,
    0,
    [
      [0.169, 0.181],
      [(h + 0.169) / 2, waist + 0.015],
      [h - 0.065, waist],
      [h - 0.038, 0.17],
      [h - 0.01, 0.175],
      [h, 0.124],
      [h, 0],
    ],
    color,
    16
  )
  lathe(
    g,
    0,
    0,
    [
      [h - 0.038, 0.172],
      [h - 0.021, 0.176],
    ],
    trim,
    16
  )
  if (role === 'n') knight(g, side)
  if (role === 'p') sphere(g, 0, h + 0.101, 0, 0.142, color, 14)
  if (role === 'r') {
    lathe(
      g,
      0,
      0,
      [
        [h, 0.152],
        [h + 0.087, 0.188],
        [h + 0.097, 0],
      ],
      color,
      14
    )
    for (let i = 0; i < 6; i++) {
      const a = (i * turn) / 6
      g.frame(0.14 * Math.sin(a), 0.14 * Math.cos(a), a)
      g.box(0, h + 0.129, 0, 0.095, 0.082, 0.084, color)
    }
  }
  if (role === 'b') {
    lathe(
      g,
      0,
      0,
      [
        [h, 0.089],
        [h + 0.088, 0.142],
        [h + 0.164, 0.126],
        [h + 0.29, 0.023],
        [h + 0.29, 0],
      ],
      color,
      14
    )
    sphere(g, 0, h + 0.296, 0, 0.046, color)
    for (const s of [-1, 1]) g.strut([-0.066, h + 0.224, s * 0.045], [0.051, h + 0.117, s * 0.128], 0.013, trim)
  }
  if (role === 'q') {
    lathe(
      g,
      0,
      0,
      [
        [h, 0.117],
        [h + 0.07, 0.11],
        [h + 0.174, 0.189],
        [h + 0.174, 0.121],
        [h + 0.19, 0.064],
        [h + 0.19, 0],
      ],
      color,
      16
    )
    for (let i = 0; i < 8; i++) {
      const a = (i * turn) / 8
      sphere(g, 0.156 * Math.cos(a), h + 0.204, 0.156 * Math.sin(a), 0.044, color, 6)
    }
    sphere(g, 0, h + 0.238, 0, 0.082, trim, 10)
  }
  if (role === 'k') {
    lathe(
      g,
      0,
      0,
      [
        [h, 0.12],
        [h + 0.122, 0.177],
        [h + 0.155, 0.156],
        [h + 0.168, 0.07],
        [h + 0.168, 0],
      ],
      color,
      16
    )
    g.box(0, h + 0.286, 0, 0.071, 0.266, 0.073, color)
    g.box(0, h + 0.316, 0, 0.224, 0.065, 0.069, color, true)
  }
  const mesh = g.emit(new T.Group(), material, 'Șah pe malul lacului / ' + role + side)
  mesh.removeFromParent()
  if (side === 1) mesh.rotation.y = Math.PI
  return mesh
}

/** Unmounted local templates. Callers clone and place the pieces by file and rank. */
export function chessSet(material: T.Material): Record<Piece, T.Object3D[]> {
  const pair = (role: Piece) => [piece(material, role, 0), piece(material, role, 1)]
  return { p: pair('p'), n: pair('n'), b: pair('b'), r: pair('r'), q: pair('q'), k: pair('k') }
}

export function chessBoard(g: Batch, board: { x: number; z: number; square: number; top: number }) {
  const { x, z, square, top } = board
  g.frame(x, z)
  const width = 8 * square
  g.box(0, top * 0.5 - 0.006, 0, width + 0.56, top - 0.012, width + 0.56, 0xcac0a6)
  g.box(0, top - 0.011, 0, width + 0.17, 0.012, width + 0.17, 0x345768)
  for (let rank = 0; rank < 8; rank++)
    for (let file = 0; file < 8; file++)
      slab(
        g,
        (file - 3.5) * square,
        top,
        (rank - 3.5) * square,
        square - 0.013,
        square - 0.013,
        (rank + file) % 2 ? 0x4997a7 : 0xf6e6c6
      )
}

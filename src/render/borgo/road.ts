import * as T from 'three'
import type { Chain } from '../../carpati/terrain/chain.ts'
import type { Knot } from '../../carpati/terrain/line.ts'
import {
  borgoElevation,
  borgoLine,
  borgoRoad,
  bridge,
  castleLine,
  castleRoad,
  lane,
  nearestRoad,
  strait,
} from '../../borgo/terrain.ts'
import { surfaceAt } from '../../borgo/surface.ts'
import { boundingSphere, vertexNormals } from '../mesh-math.ts'
import { coverAt } from './cover.ts'
import type { Palette } from './paint.ts'

/** Offsets across each road. The outer points lie on the ground itself. */
const highway = [-8.6, -7.6, -6.7, -5.7, -4.5, -2, 0, 2, 4.5, 5.7, 6.7, 7.6, 8.6]
const drive = [-5.6, -4.6, -3.8, -1.7, 0, 1.7, 3.8, 4.6, 5.6]
const deck = [-lane.shoulder + 0.4, -4.1, -2, 0, 2, 4.1, lane.shoulder - 0.4]

/** One strip of road between two stations. */
function strip(
  root: T.Group,
  palette: Palette,
  name: string,
  line: Chain,
  road: readonly Knot[],
  a: number,
  b: number,
  cross: readonly number[],
  half: number,
  bare = false
) {
  const rows = [line.at(a), ...road.filter((p) => p.s > a + 0.01 && p.s < b - 0.01), line.at(b)]
  const m = cross.length
  const xyz = new Float32Array(rows.length * m * 3),
    cover = new Float32Array(rows.length * m * 4),
    lanes = new Float32Array(rows.length * m * 4),
    faces: number[] = []
  rows.forEach((p, i) => {
    const tar = half > 3.6 ? surfaceAt(p.s) : 0
    cross.forEach((r, j) => {
      const k = i * m + j
      const x = p.x + r * Math.cos(p.yaw),
        z = p.z - r * Math.sin(p.yaw)
      // A slight camber sheds the rain. Wheels run on the level survey.
      const camber = 0.045 * (1 - Math.min(1, Math.abs(r) / 5.6))
      let y = p.y
      if (!bare && Math.abs(r) > half + 1)
        y = nearestRoad(x, z).distance < Math.abs(r) - 0.6 ? p.y : borgoElevation(x, z)
      const edge = j === 0 || j === m - 1
      xyz.set([x, y + camber + (edge && !bare ? -0.03 : 0.012), z], 3 * k)
      lanes.set([r, p.s, tar, half], 4 * k)
      if (bare) cover.set([0, 0.2, 1, 1], 4 * k)
      else coverAt(x, z, cover, 4 * k)
      if (i && j) faces.push(k - m - 1, k - m, k, k - m - 1, k, k - 1)
    })
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(xyz, 3))
  g.setAttribute('cover', new T.BufferAttribute(cover, 4))
  g.setAttribute('lane', new T.BufferAttribute(lanes, 4))
  g.setIndex(faces)
  vertexNormals(g)
  boundingSphere(g)
  const mesh = new T.Mesh(g, palette.road)
  mesh.name = name
  mesh.receiveShadow = true
  root.add(mesh)
}

export function* roadWorks(root: T.Group, palette: Palette) {
  // The strait and the stone arch carry a bare deck between their parapets.
  const cuts = [
    0,
    strait.start - 400,
    strait.end - 400,
    bridge.s - bridge.half,
    bridge.s + bridge.half,
    borgoLine.length,
  ]
  for (let i = 0; i + 1 < cuts.length; i++) {
    const bare = i === 1 || i === 3
    const n = Math.ceil((cuts[i + 1] - cuts[i]) / 230),
      span = (cuts[i + 1] - cuts[i]) / n
    for (let k = 0; k < n; k++) {
      const a = cuts[i] + k * span
      strip(
        root,
        palette,
        'DN 17 / ' + Math.round(a) + ' m',
        borgoLine,
        borgoRoad,
        a,
        a + span,
        bare ? deck : highway,
        lane.highway,
        bare
      )
      yield
    }
  }
  // The drive starts clear of the highway's own carriageway.
  for (const [a, b] of [
    [3.4, 150],
    [150, castleLine.length - 6],
  ]) {
    strip(
      root,
      palette,
      'Drumul castelului / ' + Math.round(a) + ' m',
      castleLine,
      castleRoad,
      a,
      b,
      drive,
      lane.drive
    )
    yield
  }
}

import * as T from 'three'
import { Pattern } from '../boxing/cut.ts'
import { cutPortrait } from '../boxing/index.ts'
import { arms } from '../boxing/limbs.ts'
import { singlet } from '../boxing/singlet.ts'
import { fabric } from '../wardrobe.ts'
import type { Kit } from './kit.ts'
import { jacket, national, neck, sleeve, slippers, trousers, type Colours } from './nadia-suit.ts'

const sewn = new Map<string, T.BufferGeometry>()
const faces = new WeakMap<T.BufferGeometry, T.BufferGeometry>()

/** The shipped bodies are interleaved; a cut needs attributes of its own. */
function loose(g: T.BufferGeometry) {
  const out = new T.BufferGeometry()
  for (const [name, a] of Object.entries(g.attributes)) {
    let own = a as T.BufferAttribute
    if (
      'isInterleavedBufferAttribute' in a &&
      ['position', 'skinIndex', 'skinWeight', 'uv1', 'color'].includes(name)
    ) {
      const { array } = a as T.InterleavedBufferAttribute
      const Kind = array.constructor as Float32ArrayConstructor
      own = new T.BufferAttribute(new Kind(a.count * a.itemSize), a.itemSize, a.normalized)
      for (let i = 0; i < a.count; i++)
        for (let k = 0; k < a.itemSize; k++) own.setComponent(i, k, a.getComponent(i, k))
    }
    out.setAttribute(name, own)
  }
  out.setIndex(g.index)
  out.morphAttributes = g.morphAttributes
  out.morphTargetsRelative = g.morphTargetsRelative
  return out
}
/** Face and hands from the shipped body, without its street clothes. */
export function portrait(mesh: T.SkinnedMesh, name = mesh.name) {
  let cut = faces.get(mesh.geometry)
  if (!cut) faces.set(mesh.geometry, (cut = cutPortrait(mesh, true, name, loose(mesh.geometry))))
  return cut
}
export function layerOf(mesh: T.SkinnedMesh, geo: T.BufferGeometry, weave: T.Texture, name: string) {
  const layer = new T.SkinnedMesh(geo, fabric(weave))
  layer.bind(mesh.skeleton, mesh.bindMatrix)
  layer.name = name
  layer.boundingSphere = mesh.boundingSphere
  layer.castShadow = layer.receiveShadow = true
  return layer
}

/** Hair from the shipped body, dyed a dark chestnut. */
function brunette(geo: T.BufferGeometry) {
  const { uv1, color } = geo.attributes
  for (let i = 0; i < color.count; i++) {
    if (uv1.getX(i) >= 0.15) continue
    const light = 0.35 * color.getX(i) + 0.45 * color.getY(i) + 0.2 * color.getZ(i)
    color.setXYZ(i, 0.013 + light * 0.36, 0.0085 + light * 0.24, 0.006 + light * 0.17)
  }
  return geo
}

function coachSuit(mesh: T.SkinnedMesh) {
  let geo = sewn.get('nadia')
  if (geo) return geo
  const p = new Pattern(mesh, 'Vera')
  p.colour = { ...p.colour, width: 0.8, body: 0.77, arm: 0.76, leg: 0.83, complexion: 0xd39b78 }
  jacket(p, national)
  neck(p, 0.047)
  for (const side of ['Left', 'Right']) {
    sleeve(p, side, national)
    trousers(p, side, national)
    slippers(p, side, 0.88, 0xf0eadb)
  }
  ribbon(p)
  geo = p.finish()
  sewn.set('nadia', geo)
  return geo
}

/** White satin round the pony tail, tied in a small flat bow. */
function ribbon(p: Pattern) {
  p.use('Head')
  const { f } = p
  const y = 0.066,
    z = -0.106
  f.rod(0xf4efe2, [0, y + 0.004, z + 0.006], [0, y - 0.005, z - 0.012], 0.0165, 14, 0.4)
  for (const s of [-1, 1]) {
    f.patch(
      0xf4efe2,
      8,
      3,
      (i, j) => {
        const a = (i / 8) * Math.PI * 2
        return [
          s * (0.029 - 0.026 * Math.cos(a)),
          y + 0.007 + 0.017 * Math.sin(a),
          z - 0.012 + (j / 3 - 0.5) * 0.02,
        ]
      },
      0.4
    )
    f.patch(
      0xe6dfcd,
      1,
      6,
      (i, j) => {
        const t = j / 6
        return [
          s * (0.004 + 0.016 * t + (i - 0.5) * 0.016),
          y - 0.002 - 0.066 * t,
          z - 0.017 - 0.008 * Math.sin(t * 3),
        ]
      },
      0.4
    )
  }
}

/** Nadia Comăneci, coach, 1989: team tracksuit, dark hair tied back. */
export const nadiaKit: Kit = {
  body: 'vera',
  height: 1.045,
  width: 0.985,
  dress({ actor, near, far, weave }) {
    if (!faces.has(near.geometry)) brunette(portrait(near, 'Vera'))
    near.geometry = portrait(near, 'Vera')
    near.updateMorphTargets()
    const suit = layerOf(near, coachSuit(near), weave, 'Nadia · trening')
    actor.add(suit)
    // The hall is small. She is always drawn with her own face.
    const lod = near.parent as T.LOD
    if (far && lod.isLOD) {
      lod.levels.length = 1
      lod.remove(far)
      far.visible = false
    }
  },
}

/** Ilie's training kit: white cotton vest and old navy bottoms. */
export const training: Colours = {
  jacket: 0x2b3547,
  yoke: 0x2b3547,
  trousers: 0x2b3547,
  collar: 0x232b3a,
  stripes: [0x2b3547, 0xd9d2c0, 0x2b3547],
}
export function trainingKit(mesh: T.SkinnedMesh) {
  let geo = sewn.get('ilie')
  if (geo) return geo
  const p = new Pattern(mesh, 'Ilie')
  p.colour = {
    ...p.colour,
    vest: 0xf0eadb,
    trim: 0xe4dcc8,
    accent: 0xe4dcc8,
    shorts: training.trousers,
    club: '',
    number: '' as unknown as number,
  }
  singlet(p)
  for (const side of ['Left', 'Right']) {
    arms(p, side, 'bare')
    trousers(p, side, training)
    slippers(p, side, 1)
  }
  geo = p.finish()
  sewn.set('ilie', geo)
  return geo
}

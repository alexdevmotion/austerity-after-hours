import * as T from 'three'
import { Forms, type P } from '../forms.ts'

export const cream = 0xffefcb
export const ink = 0x17223a
export const tan = 0xae703b
export const skin = -6

// Measured in local metres before the actor's height and width adjustments.
// The glove pad, eyes, stance width and arm lengths stay on the original rig.
const uniforms = {
  Ilie: {
    vest: 0x154da3,
    shorts: 0x154174,
    boot: 0x17468e,
    trim: cream,
    accent: 0xe84a2a,
    complexion: 0xb97854,
    arm: 1,
    leg: 1,
    width: 1,
    body: 1,
    hem: 0.54,
    club: 'AVA',
    number: 7,
  },
  Doru: {
    vest: 0xa9252d,
    shorts: 0x67202a,
    boot: 0x7d2827,
    trim: 0xffc248,
    accent: cream,
    complexion: 0xad6e4c,
    arm: 1.04,
    leg: 1.035,
    width: 1.017,
    body: 1.08,
    hem: 0.49,
    club: 'ITB',
    number: 3,
  },
  Vera: {
    vest: 0x127779,
    shorts: 0x1b3555,
    boot: 0xe8dfce,
    trim: 0xffe6ba,
    accent: 0xe64b38,
    complexion: 0xbf7b56,
    arm: 0.812,
    leg: 0.87,
    width: 0.855,
    body: 0.798,
    hem: 0.515,
    club: 'VOLȚI',
    number: 5,
  },
  Anton: {
    vest: 0x241e36,
    shorts: 0xb02a2e,
    boot: 0x33262b,
    trim: 0xe7a342,
    accent: cream,
    complexion: 0xca936e,
    arm: 1.174,
    leg: 1.105,
    width: 1.068,
    body: 1.084,
    hem: 0.627,
    club: 'UZINA',
    number: 8,
  },
}
export type Boxer = keyof typeof uniforms
export type Colours = (typeof uniforms)[Boxer]
type Blend = (v: T.Vector3) => number
type Section = { matrix: T.Matrix4; bone: number; other: number; weight?: Blend; next?: T.Matrix4 }

/** Draft in metres around each joint. Convert once to the compressed
 * bind space of this particular fighter and blend the adjoining seams. */
export class Pattern {
  f = new Forms()
  name: Boxer
  colour: Colours
  private skeleton: T.Skeleton
  private sections: Section[] = []
  private panels = new Set<number>()
  private bones: Map<string, number>
  constructor(mesh: T.SkinnedMesh, build: Boxer = mesh.name as Boxer) {
    this.skeleton = mesh.skeleton
    this.bones = new Map(this.skeleton.bones.map((b, i) => [b.name, i]))
    this.name = build
    this.colour = uniforms[this.name]
  }
  private inverse(name: string) {
    return this.skeleton.boneInverses[this.bones.get(name)!]
  }
  frame(joint: string, local: string) {
    return this.inverse(joint).clone().multiply(this.inverse(local).clone().invert())
  }
  at(frame: string, joint: string) {
    return new T.Vector3()
      .setFromMatrixPosition(this.inverse(joint).clone().invert())
      .applyMatrix4(this.inverse(frame))
  }
  use(joint: string, other = joint, weight?: Blend, local?: T.Matrix4) {
    const matrix = this.inverse(joint).clone().invert()
    if (local) matrix.multiply(local)
    this.f.joint = this.sections.length
    this.sections.push({ matrix, bone: this.bones.get(joint)!, other: this.bones.get(other)!, weight })
  }
  /** A continuous strip over a bending joint. The opposing bind
   * frames meet at the pivot before the actor starts to move. */
  bend(joint: string, other: string, length: number, radius: number) {
    this.use(joint, other, (v) => T.MathUtils.smoothstep(v.y, length - radius, length + radius))
    this.sections.at(-1)!.next = this.inverse(other)
      .clone()
      .invert()
      .multiply(new T.Matrix4().makeTranslation(0, -length, 0))
  }
  /** A continuous curved top with a scalloped armhole and neckline.
   * Share the edge normals even where the fabric changes colour. */
  sheet(colour: number, columns: number, rows: number, point: (u: number, v: number) => P, finish: number) {
    this.panels.add(this.f.joint)
    let prev = Array.from({ length: columns + 1 }, (_, x) => point(x / columns, 0))
    for (let i = 1; i <= rows; i++) {
      const next = Array.from({ length: columns + 1 }, (_, x) => point(x / columns, i / rows))
      for (let j = 1; j <= columns; j++) {
        this.f.panel(colour, [prev[j - 1], prev[j], next[j], next[j - 1]], finish)
      }
      prev = next
    }
  }
  finish() {
    const g = this.f.geometry(true)
    const { position, skinWeight, skinIndex } = g.attributes
    const v = new T.Vector3(),
      next = new T.Vector3(),
      seams = new Map<string, number>()
    const merge = new Map<number, number>()
    for (let i = 0; i < position.count; i++) {
      const section = this.sections[skinIndex.getX(i)]
      v.fromBufferAttribute(position, i)
      if (this.panels.has(skinIndex.getX(i))) {
        const key =
          v
            .toArray()
            .map((n) => Math.round(n * 1e5))
            .join('/') +
          '/' +
          g.attributes.finish.getX(i)
        const id = seams.get(key)
        if (id === undefined) seams.set(key, i)
        else merge.set(i, id)
      }
      const w = section.weight?.(v) ?? 0
      skinIndex.setXY(i, section.bone, section.other)
      skinWeight.setXY(i, 1 - w, w)
      if (section.next) next.copy(v).applyMatrix4(section.next)
      v.applyMatrix4(section.matrix)
      if (section.next) v.lerp(next, w)
      position.setXYZ(i, v.x, v.y, v.z)
    }
    const index = g.index!
    for (let i = 0; i < index.count; i++) {
      const j = index.getX(i)
      index.setX(i, merge.get(j) ?? j)
    }
    g.computeVertexNormals()
    return g
  }
}

/** Short geometric lettering is sewn into the panel itself. No additional
 * material, texture or screen-space label is needed for either side. */
const strokes: Record<string, string> = {
  A: '6010011262 3032',
  I: '0002 0161 6062',
  T: '0002 0161',
  B: '60000112223142526160 3031',
  V: '0040614202',
  O: '01105061521201',
  L: '006062',
  Ț: '0002 0161 7180',
  U: '0050615202',
  Z: '00026062',
  N: '60006202',
  3: '0002326260 3032',
  5: '020030326260',
  7: '000261',
  8: '0002626000 3032',
}
export function stitch(
  f: Forms,
  text: string,
  colour: number,
  width: number,
  level: number,
  depth: (x: number, y: number) => number,
  back = false,
  offset = 0
) {
  const cell = width / text.length
  for (let i = 0; i < text.length; i++) {
    const glyph = strokes[text[i]]
    if (!glyph) continue
    for (const line of glyph.split(' ')) {
      for (let j = 2; j < line.length; j += 2) {
        const point = (k: number): [number, number, number] => {
          const x = offset + (i + 0.5 - text.length * 0.5 + (+line[k + 1] - 1) * 0.296) * cell * (back ? -1 : 1)
          const y = level + (3 - Number(line[k])) * cell * 0.161
          return [x, y, depth(x, y)]
        }
        f.rod(colour, point(j - 2), point(j), cell * 0.066, 5)
      }
    }
  }
}

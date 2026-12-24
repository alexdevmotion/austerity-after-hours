import * as T from 'three'
import type { P } from '../../forms.ts'
import { forestLabelAt, forestryPaint } from '../aro-kit.ts'
import type { Surface } from '../fabrication.ts'
import { labelAt, stencil } from '../markings.ts'
import { truckLabelAt, truckStencil } from '../truck-decals.ts'
import type { Patch } from './projector.ts'

/** A printed sheet and the place of each label on it. */
export type Sheet = {
  material: () => T.Material
  at: (label: string, u: number, v: number) => [number, number]
}
const common: Sheet = { material: stencil, at: labelAt },
  lorry: Sheet = { material: truckStencil, at: truckLabelAt },
  forest: Sheet = { material: forestryPaint, at: forestLabelAt }
export const sheetOf = (style: number) => (style === 9 || style === 10 ? lorry : style === 15 ? forest : common)

/** Plates and lettering of one panel, in one draw. */
export class Prints {
  private xyz: number[] = []
  private uv: number[] = []
  private index: number[] = []
  constructor(private readonly sheet: Sheet) {}

  /** A label on a surface of its own, such as a number plate. */
  print(label: string, surface: Surface, nu = 4, nv = 2) {
    const first = this.xyz.length / 3
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        this.xyz.push(...surface(i / nu, j / nv))
        this.uv.push(...this.sheet.at(label, i / nu, j / nv))
        const k = first + j * (nu + 1) + i
        if (i && j) this.index.push(k - nu - 2, k - nu - 1, k, k, k - 1, k - nu - 2)
      }
  }

  /** A label on a piece cut out of the skin. */
  cover(label: string, { position, at, index }: Patch) {
    const first = this.xyz.length / 3
    for (const v of position) this.xyz.push(v)
    for (let i = 0; i < at.length; i += 3) this.uv.push(...this.sheet.at(label, at[i], at[i + 1]))
    for (const i of index) this.index.push(first + i)
  }

  /** Labels of a fitting that was built in code. */
  adopt(g: T.BufferGeometry, pose: (x: number, y: number, z: number) => P) {
    const first = this.xyz.length / 3,
      { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      this.xyz.push(...pose(position.getX(i), position.getY(i), position.getZ(i)))
      this.uv.push(uv.getX(i), uv.getY(i))
    }
    for (const i of g.index!.array) this.index.push(first + i)
  }

  build() {
    if (!this.index.length) return null
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.index)
    g.computeVertexNormals()
    return g
  }
}

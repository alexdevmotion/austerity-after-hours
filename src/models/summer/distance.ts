import { Forms, type Band, type P } from '../forms.ts'

/** At 21 metres the laces, tiny collar stitches and drawstrings are
 * subpixel. Reuse the same tailoring measurements with fewer subdivisions
 * so the striped cotton and headwear stay recognisable at a distance. */
export class DistantCloth extends Forms {
  override rod(c: number, from: P, to: P, r: number, n = 6, shine = 0, endRadius = r) {
    if (r >= 0.0044) super.rod(c, from, to, r, Math.min(n, 4), shine, endRadius)
  }
  override loft(c: number, x: number, bands: Band[], n = 10, power = 1, shine = 0, horizontal = false) {
    const rows = bands.length < 7 ? bands : bands.filter((_, i) => !(i % 2) || i === bands.length - 1)
    super.loft(c, x, rows, Math.max(6, Math.round(n * 0.39)), power, shine, horizontal)
  }
  override patch(
    c: number,
    columns: number,
    rows: number,
    at: (i: number, j: number) => P,
    shine = 0,
    light?: (i: number, j: number) => number
  ) {
    const w = columns >= 16 ? Math.floor(columns * 0.5) : columns
    const h = rows > 3 ? Math.ceil(rows * 0.5) : rows
    super.patch(
      c,
      w,
      h,
      (i, j) => at(Math.round((i * columns) / w), Math.round((j * rows) / h)),
      shine,
      light && ((i, j) => light(Math.round((i * columns) / w), Math.round((j * rows) / h)))
    )
  }
}

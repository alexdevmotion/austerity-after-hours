/** Where each baked card sits on the leaf sheet (2048 × 1024), in cells of
 * 256 pixels: column, row, width and height. `scripts/flora` draws it. */
export const sheet = { columns: 8, rows: 4, cell: 256 }
export const sprites = {
  beech: [
    [0, 0, 1, 1],
    [1, 0, 1, 1],
  ],
  birch: [
    [2, 0, 1, 1],
    [3, 0, 1, 1],
  ],
  maple: [
    [4, 0, 1, 1],
    [5, 0, 1, 1],
  ],
  oak: [
    [6, 0, 1, 1],
    [7, 0, 1, 1],
  ],
  hazel: [
    [0, 1, 1, 1],
    [1, 1, 1, 1],
  ],
  dogwood: [
    [2, 1, 1, 1],
    [3, 1, 1, 1],
  ],
  bramble: [
    [4, 1, 1, 1],
    [5, 1, 1, 1],
  ],
  /** Sixteen fallen leaves, four by four. */
  fallen: [[6, 1, 1, 1]],
  turf: [[7, 1, 1, 1]],
  spruce: [
    [0, 2, 1, 2],
    [1, 2, 1, 2],
  ],
  fir: [
    [2, 2, 1, 2],
    [3, 2, 1, 2],
  ],
  fern: [
    [4, 2, 0.5, 2],
    [4.5, 2, 0.5, 2],
  ],
  meadow: [
    [5, 2, 1, 1],
    [6, 2, 1, 1],
  ],
  straw: [
    [7, 2, 1, 1],
    [5, 3, 1, 1],
  ],
  herb: [
    [6, 3, 1, 1],
    [7, 3, 1, 1],
  ],
} as const
export type Sprite = keyof typeof sprites

/** The distant plants on their sheet (2048 × 2048): a tree fills 256 × 512
 * pixels, a shrub 256 × 256. Each variant is seen from two sides. */
export const stand = {
  size: 2048,
  views: 2,
  /** Column, row, width and height of a kind and view, in pixels. */
  cell(kind: number, view: number, tree: boolean): [number, number, number, number] {
    const n = kind * 2 + view
    if (tree) return [(n % 8) * 256, Math.floor(n / 8) * 512, 256, 512]
    const m = n - 24
    return [(m % 8) * 256, 1536 + Math.floor(m / 8) * 256, 256, 256]
  },
}

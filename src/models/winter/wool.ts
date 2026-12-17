/** A two-over, two-under twill. Reverse the diagonal at each stripe. Both
 * rigs keep this pattern in the unused alpha of their existing cloth map,
 * so the weave softens through the same mip levels as the fibres. */
export function herringbone(x: number, y: number) {
  const phase = ((x & 4 ? -x : x) + y) & 3
  return (phase < 2 ? 26 : 198) + (x & 4 ? 57 : 0)
}
export const tweed = -7
export const graphite = 0x445159
export const flannel = 0x46413f
export const binding = 0x303a40
export const lapel = 0x536069
export const crease = 0x212327

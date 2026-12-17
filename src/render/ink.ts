/** The artist canvases are drawn once, then read back into a WebGL texture
 * or copied to the map. A CPU backing store avoids a GPU context switch and
 * synchronisation for every atlas. Live screens use the default 2D context. */
export function atlasInk(canvas: HTMLCanvasElement) {
  return canvas.getContext('2d', { willReadFrequently: true })!
}

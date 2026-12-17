/** Offline surveys store the byte differences between successive rows.
 * A failed transfer falls back to sampling the same field used for physics. */
export async function decodeRows(response: Response, stride: number, rows: number) {
  if (!response.ok || !response.body) throw new Error('Missing terrain survey')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  if (bytes.length !== stride * rows) throw new Error('Unexpected survey dimensions')
  for (let i = stride; i < bytes.length; i++) bytes[i] += bytes[i - stride]
  return bytes
}

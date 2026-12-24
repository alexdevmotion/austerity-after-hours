import * as T from 'three'

// BufferGeometry has methods for both of these, but they fetch and store
// every coordinate through accessors. The city has several million, and the
// loading screen waited two seconds for them. Same sums, same results.

/** Smooth normals for an indexed geometry. */
export function vertexNormals(geo: T.BufferGeometry) {
  const p = (geo.getAttribute('position') as T.BufferAttribute).array,
    faces = geo.index!.array
  const n = new Float32Array(p.length)
  for (let i = 0; i < faces.length; i += 3) {
    const a = 3 * faces[i],
      b = 3 * faces[i + 1],
      c = 3 * faces[i + 2]
    const cx = p[c] - p[b],
      cy = p[c + 1] - p[b + 1],
      cz = p[c + 2] - p[b + 2]
    const ax = p[a] - p[b],
      ay = p[a + 1] - p[b + 1],
      az = p[a + 2] - p[b + 2]
    const x = cy * az - cz * ay,
      y = cz * ax - cx * az,
      z = cx * ay - cy * ax
    n[a] += x
    n[a + 1] += y
    n[a + 2] += z
    n[b] += x
    n[b + 1] += y
    n[b + 2] += z
    n[c] += x
    n[c + 1] += y
    n[c + 2] += z
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i],
      y = n[i + 1],
      z = n[i + 2]
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] = x * scale
    n[i + 1] = y * scale
    n[i + 2] = z * scale
  }
  geo.setAttribute('normal', new T.BufferAttribute(n, 3))
}

/** Bounding sphere of a geometry without morph targets. */
export function boundingSphere(geo: T.BufferGeometry) {
  const p = (geo.getAttribute('position') as T.BufferAttribute).array
  let x0 = Infinity,
    y0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    z1 = -Infinity
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i],
      y = p[i + 1],
      z = p[i + 2]
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  const center = new T.Vector3()
  if (p.length) center.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5)
  let far = 0
  for (let i = 0; i < p.length; i += 3) {
    const x = center.x - p[i],
      y = center.y - p[i + 1],
      z = center.z - p[i + 2]
    const d = x * x + y * y + z * z
    if (d > far) far = d
  }
  geo.boundingSphere = new T.Sphere(center, Math.sqrt(far))
}

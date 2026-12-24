import * as T from 'three'

/** The frame of an emblem on a panel. The nine numbers are a point on the
 * metal, the way out of it and the way up along it, as a body's sockets give them. */
export function pose(socket: readonly number[], right = 0, up = 0) {
  const [x, y, z, ox, oy, oz, ux, uy, uz] = socket
  const out = new T.Vector3(ox, oy, oz).normalize()
  const across = new T.Vector3(ux, uy, uz).cross(out).normalize()
  const frame = new T.Matrix4().makeBasis(across, out.clone().cross(across), out).setPosition(x, y, z)
  return frame.multiply(new T.Matrix4().makeTranslation(right, up, 0))
}

/** Height of the metal under a point of the emblem: a level, two slopes and
 * three curves, or the level alone. */
export function bend(seat: readonly number[], x: number, y: number) {
  const [level = 0, sx = 0, sy = 0, xx = 0, xy = 0, yy = 0] = seat
  return level + sx * x + sy * y + xx * x * x + xy * x * y + yy * y * y
}

/** Stands an emblem on a panel, bent to the metal below it. */
export function stand(emblem: T.BufferGeometry, socket: readonly number[], right = 0, up = 0, seat?: number[]) {
  const g = emblem.clone()
  if (seat) {
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      [, sx = 0, sy = 0, xx = 0, xy = 0, yy = 0] = seat,
      v = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i)
      p.setZ(i, p.getZ(i) + bend(seat, x, y))
      v.fromBufferAttribute(n, i)
      v.x -= v.z * (sx + 2 * xx * x + xy * y)
      v.y -= v.z * (sy + 2 * yy * y + xy * x)
      v.normalize()
      n.setXYZ(i, v.x, v.y, v.z)
    }
  }
  return g.applyMatrix4(pose(socket, right, up))
}

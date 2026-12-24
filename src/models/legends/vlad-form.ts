import * as T from 'three'

const { abs, atan2, floor, hypot, max, min, PI } = Math

/** Depth of the front of a body part, sampled once on a grid: the largest z
 * above any (x, y) in the frame `into`. Things laid on a face or a chest rest
 * on its triangles, not near its vertices. */
export function relief(
  geometry: T.BufferGeometry,
  position: ArrayLike<number>,
  into: T.Matrix4,
  box: { x: number; y0: number; y1: number; cell: number; z: number },
  use: (i: number) => boolean
) {
  const { x: wide, y0, y1, cell } = box
  const columns = Math.ceil((wide * 2) / cell) + 1,
    rows = Math.ceil((y1 - y0) / cell) + 1
  const map = new Float32Array(columns * rows).fill(-1)
  const index = geometry.index!
  const p = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  for (let i = 0; i < index.count; i += 3) {
    if (!use(index.getX(i))) continue
    for (let k = 0; k < 3; k++) p[k].fromArray(position as number[], index.getX(i + k) * 3).applyMatrix4(into)
    const [a, b, c] = p
    if (max(a.z, b.z, c.z) < box.z) continue
    const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
    if (abs(area) < 1e-12) continue
    const i0 = max(0, floor((min(a.x, b.x, c.x) + wide) / cell)),
      i1 = min(columns - 1, floor((max(a.x, b.x, c.x) + wide) / cell) + 1),
      j0 = max(0, floor((min(a.y, b.y, c.y) - y0) / cell)),
      j1 = min(rows - 1, floor((max(a.y, b.y, c.y) - y0) / cell) + 1)
    for (let j = j0; j <= j1; j++)
      for (let n = i0; n <= i1; n++) {
        const x = n * cell - wide,
          y = j * cell + y0
        const u = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / area,
          w = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / area
        if (u < -0.02 || w < -0.02 || u + w > 1.02) continue
        const z = a.z + u * (b.z - a.z) + w * (c.z - a.z)
        map[j * columns + n] = max(map[j * columns + n], z)
      }
  }
  return (x: number, y: number) => {
    const u = max(0, min(columns - 1.001, (x + wide) / cell)),
      w = max(0, min(rows - 1.001, (y - y0) / cell))
    const n = floor(u),
      j = floor(w)
    let sum = 0,
      share = 0
    for (const [a, b, k] of [
      [0, 0, (1 - u + n) * (1 - w + j)],
      [1, 0, (u - n) * (1 - w + j)],
      [0, 1, (1 - u + n) * (w - j)],
      [1, 1, (u - n) * (w - j)],
    ]) {
      const z = map[(j + b) * columns + n + a]
      if (z < box.z) continue
      sum += z * k
      share += k
    }
    return share ? sum / share : box.z
  }
}

/** Radius of the trunk around the vertical at a height, in the geometry's own
 * metres. The angle is 0 ahead and grows to his left. */
export function girth(geometry: T.BufferGeometry, use: (i: number) => boolean) {
  const { position } = geometry.attributes
  const list: number[] = []
  for (let i = 0; i < position.count; i++)
    if (use(i)) {
      const x = position.getX(i),
        z = position.getZ(i) + 0.05
      list.push(atan2(x, z), position.getY(i), hypot(x, z))
    }
  return (angle: number, y: number) => {
    let r = 0,
      n = 1e-9
    for (let i = 0; i < list.length; i += 3) {
      const dy = list[i + 1] - y
      if (abs(dy) > 0.045) continue
      let da = list[i] - angle
      da -= Math.round(da / (PI * 2)) * PI * 2
      if (abs(da) > 0.32) continue
      const k = (1 - abs(dy) / 0.045) * (1 - abs(da) / 0.32) * list[i + 2] ** 2
      r += list[i + 2] * k
      n += k
    }
    return r / n
  }
}

/** For every vertex the middle of the piece it belongs to, if that piece fits
 * within `reach` of it: a stone, a plate, a loop. */
function pieces(g: T.BufferGeometry, reach: number) {
  const { position } = g.attributes
  const up: number[] = [],
    own: number[] = []
  const known = new Map<string, number>()
  const find = (n: number): number => (up[n] === n ? n : (up[n] = find(up[n])))
  for (let i = 0; i < position.count; i++) {
    const key = [0, 1, 2].map((k) => Math.round(position.getComponent(i, k) * 2e4)).join()
    let n = known.get(key)
    if (n === undefined) known.set(key, (n = up.push(up.length) - 1))
    own.push(n)
  }
  const corners = g.index?.count ?? position.count
  const at = (n: number) => find(own[g.index ? g.index.getX(n) : n])
  for (let n = 0; n < corners; n += 3) up[at(n)] = up[at(n + 1)] = at(n + 2)
  const boxes = new Map<number, T.Box3>()
  const p = new T.Vector3()
  own.forEach((n, i) => {
    const root = find(n)
    let box = boxes.get(root)
    if (!box) boxes.set(root, (box = new T.Box3()))
    box.expandByPoint(p.fromBufferAttribute(position, i))
  })
  const middles = new Map<number, T.Vector3>()
  for (const [root, box] of boxes)
    if (box.getSize(p).length() < reach * 2) middles.set(root, box.getCenter(new T.Vector3()))
  return (i: number) => middles.get(find(own[i]))
}

/** Skin weights for a garment laid on a body: each point follows the nearest
 * vertex underneath it. Small pieces are of metal and stay in shape, and what
 * lies inside the sphere `stiff` hangs together as one. */
export function follow(
  garment: T.BufferGeometry,
  body: T.BufferGeometry,
  use: (i: number) => boolean,
  stiff?: T.Sphere
) {
  const from = body.attributes,
    { position } = garment.attributes
  const near: number[] = []
  for (let i = 0; i < from.position.count; i++) if (use(i)) near.push(i)
  const joints = new Uint16Array(position.count * 4),
    weights = new Float32Array(position.count * 4)
  const p = new T.Vector3()
  const middle = pieces(garment, 0.045)
  for (let i = 0; i < position.count; i++) {
    let best = near[0],
      gap = Infinity
    p.fromBufferAttribute(position, i)
    if (stiff?.containsPoint(p)) p.copy(stiff.center)
    else p.copy(middle(i) ?? p)
    for (const n of near) {
      const d =
        (from.position.getX(n) - p.x) ** 2 +
        (from.position.getY(n) - p.y) ** 2 +
        (from.position.getZ(n) - p.z) ** 2
      if (d < gap) {
        gap = d
        best = n
      }
    }
    for (let k = 0; k < 4; k++) {
      joints[i * 4 + k] = from.skinIndex.getComponent(best, k)
      weights[i * 4 + k] = from.skinWeight.getComponent(best, k)
    }
  }
  garment.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
  garment.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
}

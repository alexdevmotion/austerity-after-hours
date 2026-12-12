import * as T from 'three'
import { clamp, smooth } from './fabrication.ts'

export type VehicleDamage = { front: number; rear: number; left: number; right: number }
export type BodySize = { w: number; d: number; height: number; windshield?: number }
export type Kind = 'dacia' | 'traffic' | 'van' | 'tram'
export const clean: Readonly<VehicleDamage> = { front: 0, rear: 0, left: 0, right: 0 }

/** All panels and attached details use a common spatial field. Points along a
 * joint deform together, even across separate meshes such as a door and sill. */
export function displace(
  out: T.Vector3,
  x: number,
  y: number,
  z: number,
  d: VehicleDamage,
  kind: Kind,
  size?: BodySize
) {
  const bus = kind === 'tram',
    van = kind === 'van'
  const half = size ? size.d * 0.5 : bus ? 6.78 : van ? 2.49 : 2.17
  const shoulder = size ? size.w * 0.48 : bus ? 1.22 : van ? 0.98 : 0.81
  const level = size && van ? (y * 2.46) / size.height : y
  const az = Math.abs(z) / half,
    ax = Math.abs(x) / shoulder
  const fore = z < 0 ? d.front : d.rear,
    side = x < 0 ? d.left : d.right
  const nose = smooth((az - (bus ? 0.75 : 0.45)) / (bus ? 0.24 : 0.545))
  const flank = smooth((ax - 0.38) / 0.58) * (1 - smooth((az - 0.55) / 0.48) * 0.84)
  const belt =
    (0.76 + 0.24 * smooth((y - 0.18) / 0.21)) *
    (1 - smooth((level - (van || bus ? 1.17 : 0.83)) / (van || bus ? 1.27 : 0.59)))
  const n = nose * fore
  // The reinforced passenger cell absorbs less travel than the outer panels.
  // Keep the sill, glass, door hardware and lettering on the same curved skin.
  // Both versions of a street car must carry the same dent across a driver change.
  const cell = van || bus ? 0 : smooth((z + 1.191) / 0.31) * (1 - smooth((z - 0.132) / 0.36))
  const clearance = 0.041 + 0.477 * smooth((0.834 - y) / 0.28)
  const s = flank * side * (1 - cell * (1 - clearance))
  const load = (n + s) * belt,
    sx = Math.sign(x),
    sz = Math.sign(z)
  const fold = Math.sin(6 * x + 2 * z + 4 * y) + 0.35 * Math.sin(13 * x - 6 * z - 12 * y)
  const crease = 0.761 - 0.057 * x * sz
  const buckle = (1 - Math.min(1, Math.abs(az - crease) * 6)) ** 2 * (1 - smooth((ax - 0.64) / 0.36) * 0.85)
  const bumper = 1 - smooth((y - 0.342) / 0.181)
  const lip = smooth((az - 0.834) / 0.14)
  // Crush boxes shorten, the bonnet folds up and a loose bumper sags at one end.
  const shove = (0.265 + 0.086 * (1 - Math.min(1, ax)) + 0.068 * sz * x + 0.029 * fold) * n
  const soft = bus ? 0.55 : van ? 0.84 : 1
  out.x = x + soft * belt * (-sx * s * (0.176 + 0.039 * fold) + 0.023 * n * fold)
  out.y =
    y +
    soft *
      (load * (0.028 * fold - 0.028 * x * sz) +
        fore * buckle * belt * smooth((y - 0.6) / 0.194) * (0.176 + 0.059 * Math.sin(x * 5)) -
        n * lip * bumper * smooth((fore - 0.33) / 0.53) * (0.106 + 0.089 * sz * x))
  out.z = z + soft * belt * (-sz * shove + 0.035 * s * fold)
  const window = van || bus ? 1.1 : 0.84
  const pane =
    smooth((level - window) / 0.16) *
    smooth((Math.abs(z) - (size?.windshield ?? (bus ? 5.5 : van ? 1.3 : 0.36))) / 0.36)
  const sideGlass = smooth((level - window) / 0.22) * smooth((ax - 0.52) / 0.25)
  const cap = bus || van ? 1 : 1 - smooth((y - 1.215) / 0.192)
  return cap * clamp(Math.max(load * 1.16, fore * pane, side * sideGlass, flank * side, n))
}

type Panel = { mesh: T.Mesh; rest: T.BufferGeometry }
/** Traffic starts on shared buffers. Only a vehicle that has been hit needs to
 * allocate a private copy. Repair always returns to the original reference. */
export class DamageRig {
  private panels: Panel[] = []
  private prior = { ...clean }
  constructor(
    readonly kind: Kind,
    readonly size?: BodySize
  ) {}
  register(mesh: T.Mesh) {
    this.panels.push({ mesh, rest: mesh.geometry })
  }
  update(d: VehicleDamage) {
    const p = this.prior
    if (p.front === d.front && p.rear === d.rear && p.left === d.left && p.right === d.right) return
    const v = new T.Vector3()
    for (const { mesh, rest } of this.panels) {
      if (!d.front && !d.rear && !d.left && !d.right) {
        if (mesh.geometry !== rest) mesh.geometry.dispose()
        mesh.geometry = rest
        continue
      }
      if (mesh.geometry === rest) {
        mesh.geometry = rest.clone()
        // The original sphere plus the largest possible buckle bounds every
        // repair state, so impacts do not need a second scan through the mesh.
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
        mesh.geometry.boundingSphere!.radius += 0.75
      }
      const original = rest.getAttribute('position'),
        finish = rest.getAttribute('finish'),
        g = mesh.geometry
      const position = g.getAttribute('position'),
        strike = g.getAttribute('strike')
      let changed = false
      for (let i = 0; i < original.count; i++) {
        const x = original.getX(i),
          z = original.getZ(i)
        if ((z < 0 ? p.front === d.front : p.rear === d.rear) && (x < 0 ? p.left === d.left : p.right === d.right))
          continue
        if (finish && finish.getX(i) < -1.5) continue
        changed = true
        const dimple = displace(v, x, original.getY(i), z, d, this.kind, this.size)
        position.setXYZ(i, v.x, v.y, v.z)
        strike?.setX(i, dimple)
      }
      if (!changed) continue
      position.needsUpdate = true
      if (strike) strike.needsUpdate = true
      if (g.hasAttribute('normal')) g.computeVertexNormals()
    }
    Object.assign(p, d)
  }
}

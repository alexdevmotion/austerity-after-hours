import * as T from 'three'
import { eyeAnchor } from './portrait.ts'

const expressive = new WeakMap<T.BufferGeometry, T.BufferAttribute[]>()
const smooth = T.MathUtils.smoothstep

/** Eyelids close quickly and reopen more slowly. The occasional lighter
 * second blink is phase-locked to the first, so pausing freezes both. */
export function blinkAt(time: number, seed: number) {
  const period = 8.67 + 0.209 * (seed % 7)
  const p = (time + 0.167 * Math.sin(time * 0.894) + 0.083 * seed) % period
  const blink = (start: number) => smooth(p, start, start + 0.063) * (1 - smooth(p, start + 0.081, start + 0.202))
  const first = 2.57 + 0.166 * (seed % 4)
  return blink(first) + 0.69 * blink(first + 0.314) + blink(period - 0.843)
}

/** Uneven groups of syllables, with a pause for breath between clauses.
 * The conversation clock continues while simulation time is stopped. */
export function speechAt(time: number, seed: number) {
  const t = time * (0.94 + 0.031 * (seed % 5))
  const p = t % 5.53
  const breath = 1 - smooth(p, 1.98, 2.13) * (1 - smooth(p, 2.29, 2.41)) - smooth(p, 4.91, 5.08)
  const beat = 0.5 - 0.5 * Math.cos(t * 23.4 + 0.86 * Math.sin(t * 5.87) + 0.28 * Math.cos(t * 12.23))
  const strength = 0.702 + 0.176 * Math.cos(8.35 * t) + 0.104 * Math.sin(3.21 * t)
  return smooth(p, 0, 0.119) * breath * (0.018 + strength * beat)
}

/** Ease the low brow at the bridge of the nose. Open the upper lid in
 * the rest shape before deriving blink targets. The eyeball itself keeps
 * its original radius and stays behind the edge of the socket. */
export function relaxFace(mesh: T.SkinnedMesh) {
  const { position, uv1, color } = mesh.geometry.attributes
  const { bones, boneInverses } = mesh.skeleton
  const head = boneInverses[bones.findIndex((b) => b.name === 'Head')]
  const back = head.clone().invert()
  const eye = eyeAnchor(mesh),
    v = new T.Vector3()
  if (!eye.z) return
  for (let i = 0; i < position.count; i++) {
    const type = uv1.getX(i)
    if (type < 0.07 || type > 0.36) continue
    v.fromBufferAttribute(position, i).applyMatrix4(head)
    const x = Math.abs(v.x),
      u = Math.abs(x - eye.x),
      d = v.y - eye.y
    if (u > 0.031 || d < -0.012 || d > 0.028 || v.z < eye.z - 0.017) continue
    if (type > 0.27) {
      const top = smooth(d, -0.003, -0.00066)
      const lid =
        (1 - smooth(u, 0.006, 0.014)) * (1 - smooth(d, 0.004, 0.014)) * smooth(v.z, eye.z + 0.003, eye.z + 0.013)
      v.y += (eye.y > 0.036 ? 0.0023 : 0.00159) * top * lid
    } else if (d > 0.002 && color.getY(i) > 0.8) {
      const inner = 1 - smooth(x, 0.013, 0.043)
      const angle = eye.y > 0.036 ? 0.0022 : 0.0031
      v.y += 0.0006 + angle * inner
      // The brow sits on a separate strip. Follow the curve of the
      // forehead when lifting it so the two ends stay above the skin.
      v.x += Math.sign(v.x) * 0.0011 * (1 - inner)
      v.z += 0.0023 - 0.0006 * inner
    } else continue
    v.applyMatrix4(back)
    position.setXYZ(i, v.x, v.y, v.z)
  }
}

/** The crowd GLBs have rigid faces. Locate the eyelids from the eye
 * surfaces, then make small relative targets in the head's own frame.
 * All outfits using the same near mesh share the six displacement maps.
 * Distant meshes never sample these targets. */
export function expressions(mesh: T.SkinnedMesh) {
  const geo = mesh.geometry
  const existing = expressive.get(geo)
  if (existing) return existing
  const { position, uv1, color } = geo.attributes
  const { bones, boneInverses } = mesh.skeleton
  const head = boneInverses[bones.findIndex((b) => b.name === 'Head')]
  const back = new T.Matrix3().setFromMatrix4(head.clone().invert())
  const v = new T.Vector3(),
    offset = new T.Vector3()
  const eye = eyeAnchor(mesh)
  if (!eye.z) return []
  const lipLine = mesh.name === 'Ana' ? 0.02973 : mesh.name === 'Ema' ? 0.03115 : 0.03161
  const targets = ['blink', 'speak', 'effort', 'glance', 'look', 'smile'].map((name) => {
    const shape = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
    shape.name = name
    return shape
  })
  const [shut, talk, effort, horizontal, vertical, smile] = targets
  function move(shape: T.BufferAttribute, i: number, x: number, y: number, z: number) {
    offset.set(x, y, z).applyMatrix3(back)
    shape.setXYZ(i, offset.x, offset.y, offset.z)
  }
  for (let i = 0; i < position.count; i++) {
    const material = uv1.getX(i)
    if (material > 0.36) continue
    v.fromBufferAttribute(position, i).applyMatrix4(head)
    const { x, y, z } = v
    if (z < 0.009 || y < -0.118 || y > 0.1) continue
    const a = Math.abs(x)
    const u = a - eye.x,
      d = y - eye.y
    if (material < 0.06) {
      // Rotate the gaze around the eyeball centre, leaving its outline in
      // the socket. Retreat slightly behind the skin on a full blink.
      move(shut, i, 0, -0.96 * d - 0.0014, -0.0046)
      move(horizontal, i, (z - eye.z) * 0.36, 0, -Math.sign(x) * u * 0.36)
      move(vertical, i, 0, (z - eye.z) * 0.31, -d * 0.31)
      continue
    }
    const skin = material > 0.27
    const brow = !skin && color.getY(i) > 0.82 && d > 0.003 && d < 0.033
    if (skin || brow) {
      const eyelid =
        (1 - smooth(Math.abs(u), 0.011, 0.022)) *
        (1 - smooth(Math.abs(d), 0.005, 0.016)) *
        smooth(z, eye.z - 0.017, eye.z + 0.001)
      if (skin && eyelid) move(shut, i, 0, (-d - 0.0014) * eyelid * 1.12, 0.0008 * eyelid)
      const furrow =
        (1 - smooth(Math.abs(u + 0.01), 0.009, 0.034)) *
        smooth(d, 0.003, 0.012) *
        (1 - smooth(d, 0.014, 0.032)) *
        smooth(z, 0.036, 0.067)
      if (furrow) move(effort, i, -Math.sign(x) * furrow * 0.002, -0.004 * furrow, 0.001 * furrow)
      const cheek =
        (1 - smooth(Math.abs(u - 0.008), 0.013, 0.028)) *
        (1 - smooth(Math.abs(d + 0.024), 0.014, 0.028)) *
        smooth(z, 0.022, 0.053)
      move(
        smile,
        i,
        Math.sign(x) * 0.0011 * cheek,
        0.0031 * cheek + (0.0027 + 0.00084 * Math.sign(x)) * furrow,
        0.0018 * cheek
      )
    }
    if (y >= -0.011) continue
    const cheeks = smooth(z, 0.011, 0.078) * (1 - smooth(a, 0.02, 0.061)) * smooth(y, -0.116, -0.076)
    const lip = 1 - smooth(Math.abs(y + 0.03), 0.006, 0.019)
    const jaw = smooth(-y, 0.026, 0.041)
    const centre = 1 - smooth(a, 0.006, 0.02)
    // The parted lip seam arches towards the corners. The inner edge
    // of the bottom lip follows the jaw, keeping the top lip in place.
    const seam = lipLine - 0.00118 * smooth(a, 0, 0.012)
    const chin = cheeks * T.MathUtils.lerp(jaw, smooth(-y, seam - 0.00048, seam + 0.00061), centre)
    const corner = cheeks * smooth(a, 0.005, 0.025) * (1 - smooth(a, 0.025, 0.041)) * lip
    move(
      smile,
      i,
      Math.sign(x) * 0.0039 * corner,
      (0.0062 + 0.00084 * Math.sign(x)) * corner + 0.0013 * lip * cheeks,
      -0.002 * corner
    )
    move(
      talk,
      i,
      -Math.sign(x) * corner * 0.0016,
      -0.0094 * chin + 0.0018 * corner + 0.001 * lip * cheeks,
      -0.0017 * chin + 0.0019 * lip * cheeks
    )
    move(effort, i, Math.sign(x) * corner * 0.002, -0.004 * corner, -0.002 * chin)
  }
  expressive.set(geo, targets)
  return targets
}

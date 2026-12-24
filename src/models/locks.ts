import * as T from 'three'
import { surface, weave } from './surface/index.ts'

const { smoothstep: smooth } = T.MathUtils
const columns = 40,
  rows = 20,
  across = 3
const axis = new T.Vector3(),
  wide = new T.Vector3(),
  up = new T.Vector3()

/** Measure the hair baked into a head, so a lock can start at the scalp and
 * never float above it. Bins without any hair stay empty and mark out the
 * face, the ears and the neck. Anything further back than `back` belongs to
 * a ponytail or a pack. */
export function scalp(body: T.SkinnedMesh, centre: T.Vector3, back = -0.13) {
  const { position, uv1 } = body.geometry.attributes
  const { bones, boneInverses } = body.skeleton
  const skull = boneInverses[bones.findIndex((b) => b.name === 'Head')]
  const depth = new Float32Array(columns * rows)
  const v = new T.Vector3()
  const cell = (d: T.Vector3) => {
    const i = Math.floor((Math.atan2(d.x, d.z) / (2 * Math.PI) + 0.5) * columns) % columns
    const j = Math.min(rows - 1, Math.floor((Math.asin(T.MathUtils.clamp(d.y, -1, 1)) / Math.PI + 0.5) * rows))
    return [i, j]
  }
  for (let i = 0; i < position.count; i++) {
    const part = uv1.getX(i)
    if (part < 0.075 || part >= 0.149) continue
    v.fromBufferAttribute(position, i).applyMatrix4(skull)
    // Brows and a moustache share this swatch.
    if (v.y < -0.045 || v.z < back || (v.z > 0.06 && v.y < 0.085)) continue
    v.sub(centre)
    const r = v.length()
    const [a, b] = cell(v.divideScalar(r))
    depth[b * columns + a] = Math.max(depth[b * columns + a], r)
  }
  /** Mean radius around a direction, or zero over bare skin. */
  return (d: T.Vector3) => {
    const [a, b] = cell(d)
    let sum = 0,
      n = 0
    for (let j = Math.max(0, b - 1); j <= Math.min(rows - 1, b + 1); j++)
      for (let i = -1; i <= 1; i++) {
        const r = depth[j * columns + ((a + i + columns) % columns)]
        if (r) {
          sum += r
          n++
        }
      }
    return n > 1 ? sum / n : 0
  }
}

type Lock = {
  /** From the root to the tip, measured from the centre of the skull. */
  path: T.Vector3[]
  half: number
  /** Share of the full width at a point between the root and the tip. */
  taper: (s: number) => number
  tint: T.Color
  shade: number
  /** Brightness at the root. Hair combed off the skin has no shadow there. */
  root?: number
  /** Which part of the strand print this lock shows. */
  phase: number
}

/** Collects locks of hair into one mesh in the head's own frame. */
export class Locks {
  private xyz: number[] = []
  private rgb: number[] = []
  private lock: number[] = []
  private index: number[] = []
  private centre: T.Vector3
  constructor(centre: T.Vector3) {
    this.centre = centre
  }
  /** How much of the draw range is filled so far. */
  get length() {
    return this.index.length
  }
  add({ path, half, taper, tint, shade, root = 0.36, phase }: Lock) {
    const { xyz, rgb, lock, index, centre } = this
    const along = path.length - 1
    const start = lock.length / 4
    for (let j = 0; j <= along; j++) {
      const s = j / along
      axis.subVectors(path[Math.min(along, j + 1)], path[Math.max(0, j - 1)]).normalize()
      up.copy(path[j]).normalize()
      wide.crossVectors(axis, up).normalize()
      up.crossVectors(wide, axis)
      const w = half * taper(s)
      for (let i = 0; i <= across; i++) {
        const u = (i / across) * 2 - 1
        const p = path[j]
        const arch = 0.4 * w * (1 - 1.5 * u * u)
        xyz.push(
          p.x + centre.x + wide.x * u * w + up.x * arch,
          p.y + centre.y + wide.y * u * w + up.y * arch,
          p.z + centre.z + wide.z * u * w + up.z * arch
        )
        // Dark at the root and in the fold beneath each edge.
        const light = shade * (root + (1.08 - root) * smooth(s, 0, 0.42)) * (1 - 0.34 * u * u)
        rgb.push(tint.r * light, tint.g * light, tint.b * light)
        // The last number is the distance in from the edge of the lock.
        lock.push(u * half, s, phase, (1 - Math.abs(u)) * w)
        if (i && j) {
          const n = start + j * (across + 1) + i
          index.push(n - across - 2, n - across - 1, n, n - across - 2, n, n - 1)
        }
      }
    }
  }
  build(name: string, _weave?: T.Texture) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    geo.setAttribute('lock', new T.Float32BufferAttribute(this.lock, 4))
    geo.setIndex(this.index)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const sway = { value: new T.Vector3() }
    const mesh = new T.Mesh(geo, strands(sway))
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    /** `sway` is the tip offset in the head's frame, in metres. */
    return { mesh, sway: sway.value }
  }
}

function strands(sway: { value: T.Vector3 }) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    surface(shader)
    shader.uniforms.uSway = sway
    shader.vertexShader =
      'attribute vec4 lock; varying vec4 vLock; uniform vec3 uSway;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vLock = lock;
        transformed += uSway * lock.y * lock.y * (.7 + .3 * sin(lock.z * 9.));`
      )
    shader.fragmentShader =
      'varying vec4 vLock;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // Hairs run the length of the lock. Each lock shows its own part of
          // the print and frays into single hairs at the sides and the tip.
          vec2 comb = vec2(vLock.x + vLock.z, vLock.y * .035 + vLock.z);
          Chart chart = Chart(comb, dFdx(comb), dFdy(comb));
          vec3 relief = swatch(chart, ${weave('strands', 0.62)});
          float rim = 1. - smoothstep(0., .0016 + fwidth(vLock.x), vLock.w);
          float frayed = .8 * rim + .95 * smoothstep(.55, 1., vLock.y);
          if (relief.z < frayed) discard;
          diffuseColor.rgb *= .25 + .8 * relief.z;`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          vec3 across, down;
          axes(normal, chart.dx, chart.dy, across, down);
          normal = emboss(normal, relief.xy * vec2(.6, 0.), chart);
          gHair = 1.;
          gStrand = normalize(down + across * relief.x * .02 + vec3(0., 1e-6, 0.));
          gOpen = .45 + .55 * smoothstep(0., .5, vLock.y);`
        )
  }
  mat.customProgramCacheKey = () => 'locks'
  return mat
}

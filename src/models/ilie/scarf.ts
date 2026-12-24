import * as T from 'three'
import { surface, weave } from '../surface/index.ts'

const { smoothstep: smooth, clamp } = T.MathUtils
const nodes = 12,
  rings = 25,
  sides = 12,
  tassels = 9,
  frays = 4

type Tail = {
  /** Bind-space point where the wool leaves the wrap, and the next one. */
  from: T.Vector3
  over: T.Vector3
  length: number
  width: number
  phase: number
  at: T.Vector3[]
  was: T.Vector3[]
  speed: T.Vector3[]
}
const strip = (from: number[], over: number[], length: number, width: number, phase: number): Tail => {
  const line = () => Array.from({ length: nodes + 1 }, () => new T.Vector3())
  return {
    from: new T.Vector3().fromArray(from),
    over: new T.Vector3().fromArray(over),
    length,
    width,
    phase,
    at: line(),
    was: line(),
    speed: line(),
  }
}

/** The long red scarf from the poster. Both tails are cloth: they hang over
 * the pack at rest, stream out behind a sprint and lift in the street wind.
 * The points live in the world, the wool is drawn in the actor's own frame.
 * This is cosmetic and must never feed back into the simulation. */
export function scarf(body: T.SkinnedMesh) {
  const { bones, boneInverses } = body.skeleton
  const spine = bones.findIndex((b) => b.name === 'Spine2')
  const chest = bones[spine],
    rest = boneInverses[spine]
  const tails = [
    strip([0.05, 0.704, -0.112], [0.084, 0.7, -0.186], 0.88, 0.066, 0),
    strip([0.078, 0.676, -0.086], [0.138, 0.68, -0.15], 0.68, 0.06, 2.4),
  ]
  const perTail = rings * sides + tassels * frays * 2
  const position = new T.BufferAttribute(new Float32Array(tails.length * perTail * 3), 3)
  position.setUsage(T.DynamicDrawUsage)
  const knit = new Float32Array(tails.length * perTail * 3)
  const index: number[] = []
  tails.forEach((tail, k) => {
    const base = k * perTail
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < sides; i++) {
        const n = base + j * sides + i
        const a = (i / sides) * Math.PI * 2
        knit.set([Math.cos(a) * tail.width, (j / (rings - 1)) * tail.length, 0], n * 3)
        if (!j) continue
        const next = i === sides - 1 ? n - i : n + 1
        index.push(n - sides, n, next, n - sides, next, next - sides)
      }
    for (let i = 0; i < tassels; i++)
      for (let j = 0; j < frays; j++)
        for (let e = 0; e < 2; e++) {
          const n = base + rings * sides + (i * frays + j) * 2 + e
          knit.set([e * 0.006, tail.length + j * 0.02, 1], n * 3)
          if (j && e) index.push(n - 3, n - 2, n, n - 3, n, n - 1)
        }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', position)
  geo.setAttribute('knit', new T.BufferAttribute(knit, 3))
  geo.setIndex(index)
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1.1, 0), 1.7)
  const mat = new T.MeshStandardMaterial({ color: 0xcf2219, roughness: 0.93, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    surface(shader)
    shader.vertexShader =
      'attribute vec3 knit; varying vec3 vKnit;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKnit = knit;')
    shader.fragmentShader =
      'varying vec3 vKnit;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          ${ribbing('vKnit.xy')}
          Chart chart = Chart(vKnit.xy, dFdx(vKnit.xy), dFdy(vKnit.xy));
          vec3 relief = swatch(chart, ${weave('knit')});
          diffuseColor.rgb *= mix(knitted * mix(1., relief.z, .5), .82, vKnit.z);`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          normal = emboss(normal, relief.xy * .6 * (1. - vKnit.z), chart);
          gNap = 1.;`
        )
  }
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Ilie · scarf'
  mesh.castShadow = mesh.receiveShadow = true

  const frame = new T.Matrix4(),
    local = new T.Matrix4(),
    toBody = new T.Matrix4()
  const a = new T.Vector3(),
    b = new T.Vector3(),
    air = new T.Vector3(),
    normal = new T.Vector3(),
    tangent = new T.Vector3(),
    wide = new T.Vector3(),
    point = new T.Vector3(),
    droop = new T.Vector3(),
    carry = new T.Matrix4(),
    facing = new T.Quaternion(),
    faced = new T.Quaternion()
  let last = NaN,
    loaded = true

  /** Keep the wool outside the pack, the coat, the head and the ground. The
   * pack is drawn up to 0.657 and 0.17 wide. The rest is the wool's own size. */
  function clear(p: T.Vector3, floor: number) {
    a.copy(p).applyMatrix4(toBody)
    let moved = false
    if (loaded && Math.abs(a.x) < 0.23 && a.y > 0.1 && a.y < 0.678 && a.z > -0.478 && a.z < -0.15) {
      const top = 0.678 - a.y,
        rear = a.z + 0.478,
        flank = 0.23 - Math.abs(a.x)
      if (top <= rear && top <= flank) a.y += top
      else if (rear <= flank) a.z -= rear
      else a.x += Math.sign(a.x) * flank
      moved = true
    }
    if (a.y > -0.08 && a.y < 0.64) {
      const waist = 0.222 - 0.05 * smooth(a.y, 0.52, 0.64)
      const q = Math.hypot(a.x / waist, (a.z + 0.045) / 0.158)
      if (q < 1 && q > 0.001) {
        a.x /= q
        a.z = (a.z + 0.045) / q - 0.045
        moved = true
      }
    }
    b.set(a.x, a.y - 0.902, a.z - 0.002)
    const head = b.length()
    if (head < 0.128 && head > 0.001) {
      a.addScaledVector(b, 0.128 / head - 1)
      moved = true
    }
    if (moved) p.copy(a).applyMatrix4(frame)
    if (p.y < floor + 0.02) p.y = floor + 0.02
  }

  function settle() {
    // Lie across the lid of the pack, then hang behind it.
    const lid = loaded ? 0.32 : 0.03
    for (const t of tails) {
      for (let i = 0; i <= nodes; i++) {
        const s = i / nodes
        const reach = t.length * s
        point.copy(t.from).lerp(t.over, Math.min(1, (reach / t.length) * nodes))
        if (i > 1) {
          point.set(t.over.x + 0.05 * s, 0.68, t.over.z - Math.min(reach, lid))
          point.y -= Math.max(0, reach - lid)
        }
        t.at[i].copy(point).applyMatrix4(frame)
        t.speed[i].set(0, 0, 0)
      }
    }
  }

  function step(h: number, k: number, time: number, wind: T.Vector3, floor: number) {
    for (const t of tails) {
      const gap = t.length / nodes
      for (let i = 0; i <= nodes; i++) t.was[i].copy(t.at[i])
      // Carry the two sewn points with the shoulders between frames.
      for (const [i, pin] of [t.from, t.over].entries()) {
        b.copy(pin).applyMatrix4(frame)
        t.at[i].lerp(b, k)
      }
      for (let i = 2; i <= nodes; i++) {
        const v = t.speed[i],
          s = i / nodes
        const ripple = time * 7.3 + t.phase - i * 0.62
        air.copy(wind)
        const breeze = air.length()
        air.x += breeze * 0.42 * Math.sin(ripple)
        air.z += breeze * 0.42 * Math.cos(ripple * 0.83 + 1.1)
        air.y += breeze * (0.17 + 0.3 * Math.sin(ripple * 1.21))
        air.sub(v)
        tangent.subVectors(t.at[i], t.at[i - 1]).normalize()
        // Wool catches the air on its broad side and slips along its length.
        const slide = air.dot(tangent)
        const push = 1.35 + 0.55 * s + 0.09 * air.length()
        v.addScaledVector(air, push * h).addScaledVector(tangent, -0.72 * push * h * slide)
        v.y -= 9.81 * h
        v.clampLength(0, 16)
        t.at[i].addScaledVector(v, h)
      }
      for (let pass = 0; pass < 5; pass++) {
        for (let i = 2; i <= nodes; i++) {
          const p = t.at[i],
            q = t.at[i - 1]
          b.subVectors(p, q)
          const d = b.length() || 1
          const excess = (d - gap) / d
          if (i === 2) p.addScaledVector(b, -excess)
          else {
            p.addScaledVector(b, -excess * 0.5)
            q.addScaledVector(b, excess * 0.5)
          }
          // A knitted scarf resists sharp folds.
          if (i > 2) {
            const r = t.at[i - 2]
            b.subVectors(p, r)
            const reach = b.length() || 1
            const least = gap * 1.5
            if (reach < least) p.addScaledVector(b, (0.35 * (least - reach)) / reach)
          }
        }
        for (let i = 2; i <= nodes; i++) clear(t.at[i], floor)
      }
      for (let i = 0; i <= nodes; i++)
        t.speed[i]
          .subVectors(t.at[i], t.was[i])
          .divideScalar(h)
          .multiplyScalar(1 - 1.4 * h)
    }
  }

  const sample = (t: Tail, s: number, out: T.Vector3) => {
    const f = clamp(s, 0, 1) * nodes
    const i = Math.min(nodes - 1, Math.floor(f)),
      u = f - i
    const p0 = t.at[Math.max(0, i - 1)],
      p1 = t.at[i],
      p2 = t.at[i + 1],
      p3 = t.at[Math.min(nodes, i + 2)]
    const c = (w: 'x' | 'y' | 'z') =>
      0.5 *
      (2 * p1[w] +
        u *
          (p2[w] -
            p0[w] +
            u * (2 * p0[w] - 5 * p1[w] + 4 * p2[w] - p3[w] + u * (3 * (p1[w] - p2[w]) + p3[w] - p0[w]))))
    return out.set(c('x'), c('y'), c('z'))
  }

  /** Loft a flat, slightly folded tube along the points. */
  function draw(root: T.Object3D, time: number, gust: number) {
    local.copy(root.matrixWorld).invert()
    let n = 0
    for (const t of tails) {
      normal.set(0, 1, 0).transformDirection(frame)
      for (let j = 0; j < rings; j++) {
        const s = j / (rings - 1)
        sample(t, s, point)
        sample(t, s + 0.02, a)
        sample(t, s - 0.02, b)
        tangent.subVectors(a, b).normalize()
        normal.addScaledVector(tangent, -normal.dot(tangent)).normalize()
        const twist =
          s * (0.34 * Math.sin(t.phase + 2.1) + (0.12 + 0.34 * gust) * Math.sin(time * 4.1 - s * 4 + t.phase))
        wide.crossVectors(tangent, normal)
        a.copy(wide).multiplyScalar(Math.cos(twist)).addScaledVector(normal, Math.sin(twist))
        b.crossVectors(a, tangent)
        const w = t.width * (0.58 + 0.42 * smooth(s, 0, 0.24))
        for (let i = 0; i < sides; i++, n++) {
          const angle = (i / sides) * Math.PI * 2
          const u = Math.cos(angle)
          const fold = 0.0105 * Math.cos(u * 2.7 + s * 3.4 + t.phase) * (1 - 0.45 * s)
          const x = u * w,
            y = Math.sin(angle) * 0.0085 + fold
          droop.copy(point).addScaledVector(a, x).addScaledVector(b, y).applyMatrix4(local)
          position.setXYZ(n, droop.x, droop.y, droop.z)
        }
      }
      for (let i = 0; i < tassels; i++) {
        const u = (i / (tassels - 1)) * 2 - 1
        for (let j = 0; j < frays; j++) {
          const reach = j * 0.021
          const curl = 0.004 * j * Math.sin(time * 6.2 + i * 1.7 + t.phase)
          for (let e = 0; e < 2; e++, n++) {
            const edge = (e - 0.5) * (0.0095 - 0.0016 * j)
            droop
              .copy(point)
              .addScaledVector(a, u * t.width * 0.93 + edge + curl)
              .addScaledVector(tangent, reach - 0.004)
              .addScaledVector(b, curl + 0.0105 * Math.cos(u * 2.7 + 3.4 + t.phase) * 0.55)
            droop.y -= 0.09 * reach
            droop.applyMatrix4(local)
            position.setXYZ(n, droop.x, droop.y, droop.z)
          }
        }
      }
    }
    position.needsUpdate = true
    geo.computeVertexNormals()
  }

  return {
    mesh,
    /** Call after the skeleton is posed. Wind is in world metres per second. */
    update(time: number, root: T.Object3D, wind: T.Vector3, pack: boolean) {
      chest.updateWorldMatrix(true, false)
      // From where the shoulders were a frame ago to where they are now.
      carry.copy(toBody)
      frame.multiplyMatrices(chest.matrixWorld, rest)
      carry.premultiply(frame)
      toBody.copy(frame).invert()
      facing.setFromRotationMatrix(frame)
      const turn = facing.angleTo(faced)
      faced.copy(facing)
      const dt = time - last
      last = time
      const jump = a.copy(tails[0].from).applyMatrix4(frame).distanceTo(tails[0].at[0])
      // A cut, a load or a door moves Ilie between frames. Drop the cloth
      // into its rest shape and let it settle before it is seen.
      if (!(dt >= 0 && dt < 0.5) || jump > 1.4 || pack !== loaded) {
        loaded = pack
        settle()
        for (let i = 0; i < 24; i++) step(1 / 60, 1, time, wind, root.position.y)
      } else if (dt > 0) {
        // Getting up or into a car can change the pose in a frame or two. The
        // wool goes along, since a tug that hard would throw it over his head.
        if (turn > 0.06 + 6 * dt || jump > 0.05 + 10 * dt)
          for (const t of tails)
            for (let i = 0; i <= nodes; i++) {
              t.at[i].applyMatrix4(carry)
              t.speed[i].setScalar(0)
            }
        const steps = Math.min(5, Math.ceil(dt * 90))
        for (let i = 1; i <= steps; i++)
          step(dt / steps, 1 / (steps - i + 1), time - dt + (dt * i) / steps, wind, root.position.y)
      }
      draw(root, time, Math.min(1, wind.length() / 7))
    },
  }
}

/** Fisherman's rib: raised columns with a V-shaped stitch. Fades to the mean
 * value before the pattern gets finer than the pixels. */
export const ribbing = (at: string) => `
  vec2 yarn = ${at} * vec2(118., 172.);
  float near = 1. - smoothstep(.22, .8, max(fwidth(yarn.x), fwidth(yarn.y)));
  float rib = abs(fract(yarn.x) - .5) * 2.;
  float stitch = abs(fract(yarn.y + .5 * rib) - .5) * 2.;
  float knitted = mix(.86, (1.16 - .74 * rib * rib) * (.74 + .4 * stitch), near);
`

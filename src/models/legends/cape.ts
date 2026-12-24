import * as T from 'three'

const { sin, cos, max, min, exp, hypot, sqrt, PI } = Math
const columns = 24,
  rows = 17,
  wide = columns + 1
const at = (i: number, j: number) => j * wide + i
const v = new T.Vector3(),
  w = new T.Vector3()
const length = 1.56

/** Black wool outside, garnet satin inside, and what the moths left of
 * both since the premiere of 1897. */
function cloth() {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, side: T.DoubleSide })
  m.name = 'Pelerină'
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 vCape;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCape=uv;')
    s.fragmentShader =
      `varying vec2 vCape;
float moth(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec2 grid=vCape*vec2(23.,17.),tile=floor(grid);
 float bite=moth(tile),worn=smoothstep(.1,1.,vCape.y);
 vec2 hole=fract(grid)-.5-.32*(vec2(moth(tile+3.1),moth(tile+7.7))-.5);
 hole*=1.+.6*vec2(moth(tile+1.3),moth(tile+5.9));
 float edge=length(hole)+.03*sin(atan(hole.y,hole.x)*5.+bite*40.);
 float size=bite>.9-.09*worn?.1+.2*moth(tile+9.):0.;
 float hem=.985-.03*moth(vec2(floor(vCape.x*90.),1.))-.02*sin(vCape.x*31.);
 if(edge<size||vCape.y>hem)discard;
 bool satin=!gl_FrontFacing;
 float thread=.82+.3*moth(floor(vCape*vec2(900.,1100.)));
 diffuseColor.rgb=satin?vec3(.235,.012,.017)*(.9+.2*thread):vec3(.013,.012,.015)*thread;
 // A singed, paler rim round every hole.
 diffuseColor.rgb+=(satin?vec3(.02,.006,.004):vec3(.03,.026,.022))*(1.-smoothstep(size,size+.06,edge))*step(.01,size);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor=gl_FrontFacing?.94:.42;'
        )
        .replace(
          '#include <opaque_fragment>',
          `float sheen=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
 outgoingLight+=(gl_FrontFacing?vec3(.022,.024,.032):vec3(.05,.004,.006))*sheen;
 #include <opaque_fragment>`
        )
  }
  return m
}

/** Where the arms want the cloth. Points are in the frame of the root. */
export type Hold = { column: number; row: number; point: T.Vector3; weight: number }
/** A round bone the cloth lies on: from one joint to another. `shift` moves
 * it sideways and `sink` drops it, both in metres. */
export type Bolster = { from: T.Object3D; to: T.Object3D; radius: number; shift?: number; sink?: number }

/** An opera cape: gathered at the neck, spread over the shoulders and moved
 * as cloth in world metres, so a turn on the heel swirls it, a stop lets it
 * fall and a raised arm carries it. */
export function cape(root: T.Object3D, chest: T.Object3D, bolsters: readonly Bolster[]) {
  const count = wide * (rows + 1)
  const now = new Float32Array(count * 3),
    was = new Float32Array(count * 3)
  const pins: T.Vector3[] = []
  const drop = length / rows
  const around = (i: number) => (i / columns - 0.5) * 2 * (PI * 0.73)
  /** Gathered at the collar, a yoke's width over the shoulders, full below. */
  const girth = (j: number) => 0.019 + 0.03 * (1 - exp((-j * drop) / 0.13)) + 0.021 * j * drop
  // The weave, then links two apart that keep folds rounder than paper.
  const weave: number[][] = []
  for (let j = 1; j <= rows; j++)
    for (let i = 0; i <= columns; i++) {
      weave.push([at(i, j - 1), at(i, j), drop, 1])
      if (i) {
        weave.push([at(i - 1, j), at(i, j), girth(j), 0.9])
        weave.push([at(i - 1, j - 1), at(i, j), hypot(drop, girth(j)), 0.12])
      }
      if (j > 1) weave.push([at(i, j - 2), at(i, j), 2 * drop, 0.1])
      if (i > 1) weave.push([at(i - 2, j), at(i, j), girth(j) * 1.9, 0.05])
    }
  const a = Uint16Array.from(weave, (l) => l[0] * 3),
    b = Uint16Array.from(weave, (l) => l[1] * 3),
    rest = Float32Array.from(weave, (l) => l[2]),
    pull = Float32Array.from(weave, (l) => l[3])
  const g = new T.PlaneGeometry(1, 1, columns, rows)
  const uv = g.getAttribute('uv') as T.BufferAttribute
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) uv.setXY(at(i, j), i / columns, j / rows)
  const position = g.getAttribute('position') as T.BufferAttribute
  position.setUsage(T.DynamicDrawUsage)
  const mesh = new T.Mesh(g, cloth())
  mesh.name = 'Pelerină'
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  root.add(mesh)
  const inverse = new T.Matrix4()
  // Two ends, the axis and the squared length and radius of every bolster.
  const bones = new Float32Array(bolsters.length * 8)
  let last = -1
  let fresh = true

  function hang() {
    const c = v.setFromMatrixPosition(root.matrixWorld).clone()
    const turn = Math.atan2(root.matrixWorld.elements[8], root.matrixWorld.elements[10])
    for (let i = 0; i <= columns; i++) {
      v.copy(pins[i]).applyMatrix4(chest.matrixWorld)
      const way = around(i) + turn
      for (let j = 0; j <= rows; j++) {
        const s = j * drop,
          out = min(s, 0.2) + 0.03 * s
        w.set(v.x + sin(way) * out * 0.9, v.y - max(0, s - 0.17) - 0.02 * min(j, 2), v.z + cos(way) * out * 0.62)
        w.y = max(w.y, c.y + 0.02)
        w.toArray(now, at(i, j) * 3)
      }
    }
    was.set(now)
  }
  function flesh() {
    const e = root.matrixWorld.elements
    bolsters.forEach(({ from, to, radius, shift = 0, sink = 0 }, n) => {
      const k = n * 8
      v.setFromMatrixPosition(from.matrixWorld)
      w.setFromMatrixPosition(to.matrixWorld)
      bones[k] = v.x + e[0] * shift
      bones[k + 1] = v.y - sink
      bones[k + 2] = v.z + e[2] * shift
      bones[k + 3] = w.x - v.x
      bones[k + 4] = w.y - v.y
      bones[k + 5] = w.z - v.z
      bones[k + 6] = v.distanceToSquared(w) || 1e-6
      bones[k + 7] = radius
    })
  }
  /** Keep it off his back, on his arms and out of the floor. */
  function clear(floor: number) {
    for (let k = wide * 3; k < count * 3; k += 3) {
      for (let n = 0; n < bones.length; n += 8) {
        const x = now[k] - bones[n],
          y = now[k + 1] - bones[n + 1],
          z = now[k + 2] - bones[n + 2]
        const t = max(0, min(1, (x * bones[n + 3] + y * bones[n + 4] + z * bones[n + 5]) / bones[n + 6]))
        const dx = x - bones[n + 3] * t,
          dy = y - bones[n + 4] * t,
          dz = z - bones[n + 5] * t
        const d2 = dx * dx + dy * dy + dz * dz
        const r = bones[n + 7]
        if (d2 >= r * r || d2 < 1e-8) continue
        const f = r / sqrt(d2) - 1
        now[k] += dx * f
        now[k + 1] += dy * f
        now[k + 2] += dz * f
        // Wool does not slide freely on wool.
        was[k] += (now[k] - was[k]) * 0.25
        was[k + 1] += (now[k + 1] - was[k + 1]) * 0.25
        was[k + 2] += (now[k + 2] - was[k + 2]) * 0.25
      }
      if (now[k + 1] < floor + 0.012) {
        now[k + 1] = floor + 0.012
        was[k] += (now[k] - was[k]) * 0.4
        was[k + 2] += (now[k + 2] - was[k + 2]) * 0.4
      }
    }
  }
  function grip(h: Hold, n: number, share: number, below: number) {
    const k = n * 3,
      q = h.weight * share
    now[k] += (v.x - now[k]) * q
    now[k + 1] += (v.y - below - now[k + 1]) * q
    now[k + 2] += (v.z - now[k + 2]) * q
  }
  function step(dt: number, holds: readonly Hold[], wind: number, time: number, floor: number) {
    const e = root.matrixWorld.elements
    const fall = 9.4 * dt * dt
    for (let n = wide; n < count; n++) {
      const k = n * 3
      const low = Math.floor(n / wide) / rows
      const gust = wind * low * dt * dt * (0.6 + 0.6 * sin(time * 5.1 + n * 0.7 + now[k + 1] * 4))
      const x = now[k],
        y = now[k + 1],
        z = now[k + 2]
      now[k] = x + (x - was[k]) * 0.965 + gust * e[8]
      now[k + 1] = y + (y - was[k + 1]) * 0.965 - fall
      now[k + 2] = z + (z - was[k + 2]) * 0.965 + gust * e[10]
      was[k] = x
      was[k + 1] = y
      was[k + 2] = z
    }
    const pinned = wide * 3
    for (let pass = 0; pass < 6; pass++) {
      for (let l = 0; l < a.length; l++) {
        const p = a[l],
          q = b[l]
        const dx = now[q] - now[p],
          dy = now[q + 1] - now[p + 1],
          dz = now[q + 2] - now[p + 2]
        const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-5
        // Cloth resists a pull and folds under a push.
        const gap = 1 - rest[l] / d
        let k = (gap > 0 ? pull[l] : pull[l] * 0.2) * gap * 0.5
        if (p >= pinned) {
          now[p] += dx * k
          now[p + 1] += dy * k
          now[p + 2] += dz * k
        } else k *= 2
        now[q] -= dx * k
        now[q + 1] -= dy * k
        now[q + 2] -= dz * k
      }
      for (const h of holds) {
        if (h.weight < 0.01) continue
        v.copy(h.point).applyMatrix4(root.matrixWorld)
        grip(h, at(h.column, h.row), 1, 0)
        grip(h, at(h.column, h.row + 1), 0.4, 0.06)
        grip(h, at(h.column, h.row - 1), 0.3, -0.04)
      }
      if (pass & 1) clear(floor)
    }
  }
  return {
    mesh,
    /** Take the neck once, from the figure at rest. The root faces −Z and
     * the cape opens in front. */
    measure(y: number, z: number) {
      pins.length = 0
      root.updateWorldMatrix(true, true)
      const back = new T.Matrix4().copy(chest.matrixWorld).invert().multiply(root.matrixWorld)
      for (let i = 0; i <= columns; i++) {
        const way = around(i)
        pins.push(
          v
            .set(0.118 * sin(way), y - 0.05 * max(0, -cos(way)), z + 0.1 * cos(way))
            .clone()
            .applyMatrix4(back)
        )
      }
    },
    /** Let it hang again after the body has been moved somewhere else. */
    settle() {
      fresh = true
    },
    update(time: number, holds: readonly Hold[], wind: number) {
      if (!pins.length) return
      root.updateWorldMatrix(true, true)
      const floor = root.matrixWorld.elements[13]
      const e = chest.matrixWorld.elements
      const span = time - last
      last = time
      flesh()
      const lost = hypot(now[0] - e[12], now[1] - e[13], now[2] - e[14]) > 1.6
      const jump = fresh || lost || span < 0 || span > 0.8
      if (jump) hang()
      for (let i = 0; i <= columns; i++)
        v.copy(pins[i])
          .applyMatrix4(chest.matrixWorld)
          .toArray(now, i * 3)
      const n = jump ? 60 : min(5, max(span > 0 ? 1 : 0, Math.round(span * 60)))
      for (let i = 0; i < n; i++) step(jump ? 1 / 60 : min(1 / 40, span / n), holds, jump ? 0 : wind, time, floor)
      fresh = false
      inverse.copy(root.matrixWorld).invert()
      for (let k = 0; k < count; k++) {
        v.fromArray(now, k * 3).applyMatrix4(inverse)
        position.setXYZ(k, v.x, v.y, v.z)
      }
      position.needsUpdate = true
      g.computeVertexNormals()
    },
  }
}
export type Cape = ReturnType<typeof cape>
export const capeColumns = columns

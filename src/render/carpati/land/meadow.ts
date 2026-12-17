import * as T from 'three'
import { elevation, nearestPass, trailStop } from '../../../carpati/terrain.ts'
import { hash, noise } from '../../../carpati/terrain/field.ts'
import { highLake } from '../../../carpati/terrain/shore.ts'
import { contact } from './contact.ts'
import type { Palette } from './paint.ts'
import { shard } from './scree.ts'
import type { Point } from '../../../world.ts'

// Short wind-combed tussocks, with a second sparse pass for the taller
// yellow flowers. The blades have separate roots and tips. They bend in the
// gust and under the walker's feet without moving the base of the plant.
function sedge(bloom: boolean) {
  const position: number[] = [],
    color: number[] = [],
    normal: number[] = []
  const tint = new T.Color()
  function vertex(x: number, y: number, z: number, c: number, weight: number, dx: number = 0, dz: number = 0) {
    position.push(x, y, z)
    tint.setHex(c).multiplyScalar(weight)
    color.push(tint.r, tint.g, tint.b)
    normal.push(dx, 0.88, dz)
  }
  const count = bloom ? 6 : 23
  for (let j = 0; j < count; j++) {
    const rad = (0.47 + 0.34 * hash(j, 256)) * Math.sqrt((j + 1) / count)
    const a = j * 2.399963,
      ca = Math.cos(a),
      sa = Math.sin(a)
    const x = rad * ca,
      z = rad * sa
    const stem = bloom ? 0.014 : 0.016 + 0.008 * hash(j, 31)
    const h = (bloom ? 0.76 : 0.5) + 0.19 * hash(337, j) - rad * 0.18
    const lean = (bloom ? 0.057 : 0.19) + 0.047 * hash(34, j)
    const topX = x + ca * lean + 0.032,
      topZ = z + sa * lean
    const green = j % 7 === 1 ? 0xb9a347 : j % 3 === 0 ? 0x889043 : 0x747c37
    vertex(x - sa * stem, -0.13, z + ca * stem, green, 0.23, ca, sa)
    vertex(x + sa * stem, -0.13, z - ca * stem, green, 0.29, ca, sa)
    vertex(topX, h, topZ, green, 1.08 + hash(931, j) * 0.28, ca, sa)
    if (!bloom) continue
    const c = j % 3 === 2 ? 0xf9f4d0 : 0xffba24
    const size = 0.046 + 0.016 * hash(j, 223)
    for (let k = 0; k < 4; k++) {
      const angle = Math.PI * 0.5 * k + a
      const l = size * Math.cos(angle),
        m = size * Math.sin(angle)
      vertex(topX, h - 0.016, topZ, 0xe29d12, 1.36)
      vertex(topX + l - 0.58 * m, h + 0.025, topZ + m + 0.58 * l, c, 1.39)
      vertex(topX + l + 0.58 * m, h + 0.019, topZ + m - 0.58 * l, c, 1.3)
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, data] of Object.entries({ color, normal, position }))
    geo.setAttribute(name, new T.Float32BufferAttribute(data, 3))
  geo.computeBoundingSphere()
  return geo
}
function grassWind(paint: Palette, walker: T.Vector2) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.name = 'Iarbă / poteca Bîlea'
  m.customProgramCacheKey = () => 'DN7C / vînt de vale'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = paint.common.clock
    shader.uniforms.walker = { value: walker }
    shader.vertexShader =
      'uniform float windTime; uniform vec2 walker;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
     vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
     vec2 ground=mvPosition.xz;
     float flex=clamp(position.y*1.72,.0,1.);
     float air=sin(dot(ground,vec2(.51,.42))+.9*windTime)+.48*sin(dot(ground,vec2(1.7,-.94))-1.61*windTime);
     vec2 away=ground-walker;
     float bent=1.-smoothstep(.15,.83,length(away));
     vec2 lean=vec2(.034,-.012)*air+bent*away*.47;
     mvPosition.xz+=flex*flex*lean;
     mvPosition.y-=flex*(bent*.112+.008*abs(air));
     mvPosition=modelViewMatrix*mvPosition;
     gl_Position=projectionMatrix*mvPosition;
   `
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;'
    )
  }
  return m
}

const line = [
  [-1774, -1821],
  [-1778, -1802],
  [-1793, -1786],
  [-1792, -1779],
]
function trailDistance(x: number, z: number) {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1]
    const u = x - a,
      v = z - b,
      r = line[i][0] - a,
      s = line[i][1] - b
    const t = Math.min(1, Math.max(0, (u * r + v * s) / (r * r + s * s)))
    best = Math.min(best, (u - t * r) ** 2 + (v - t * s) ** 2)
  }
  return Math.sqrt(best)
}

export function verge(root: T.Group, paint: Palette) {
  const ao = contact(768, -1849, -1862, 128)
  const tufts: number[] = [],
    flowers: number[] = [],
    scree: number[] = [],
    rocks: number[] = []
  const r = 0.68
  for (let i = -54; i <= 54; i++)
    for (let j = -54; j <= 54; j++) {
      const x = -1785 + (i + 0.49 * hash(i + 55, j)) * r,
        z = -1798 + (j + 0.48 * hash(j + 3, i)) * r
      const path = trailDistance(x, z)
      const site = Math.hypot(x - trailStop.x, z - trailStop.z)
      if (site < 3.51 || path > 26 || highLake(x, z) > -0.38 || (x > -1770 && z < -1817)) continue
      const k = hash(j * 17, i + 51),
        bunch = noise(x * 0.177, z * 0.177)
      const shoulder = path < 1.46 + 0.33 * bunch
      const scatter = hash(j + 27, i + 67)
      if (!shoulder && k < 0.18 - bunch * 0.86 - 0.43 * Math.exp(-path * 0.27)) continue
      const road = nearestPass(x, z)
      if (road.distance < 9.3) continue
      const h = elevation(x, z)
      const size = 0.65 + 0.26 * scatter
      const angle = 3.14 * hash(i + 38, j + 173)
      if (shoulder) {
        if (k < -0.45) continue
        const wide = 0.076 + 0.049 * scatter
        scree.push(x, h - 0.009, z, wide, wide * 0.61, angle)
        ao.mark(x, z, wide * 2, 139)
      } else if (k > 0.87 && bunch < 0.34) {
        const wide = path > 5 && site > 8 ? 0.42 + 0.21 * scatter : 0.16 + 0.1 * scatter
        rocks.push(x, h - 0.047, z, wide, wide * 0.78, angle)
        ao.mark(x, z, wide * 1.8, 182)
      } else {
        const flower = scatter > 0.827 && k > 0.12 && path > 1.75
        const wide = size * (flower ? 0.72 : 1.04)
        const amp = 0.49 + 0.179 * bunch + 0.116 * k
        const bank = flower ? flowers : tufts
        bank.push(x, h - 0.027, z, wide, amp, angle)
        ao.mark(x, z, wide * 0.87, 65 + 48 * k)
      }
    }
  ao.tex.generateMipmaps = true
  ao.tex.minFilter = T.LinearMipmapLinearFilter
  ao.tex.needsUpdate = true
  paint.common.pathShade.value = ao.tex
  const walker = new T.Vector2()
  const wind = grassWind(paint, walker)
  const groups: T.InstancedMesh[] = []
  const pose = new T.Object3D(),
    color = new T.Color()
  function draw(name: string, base: number[], geo: T.BufferGeometry, material: T.Material) {
    const mesh = new T.InstancedMesh(geo, material, base.length / 6)
    mesh.name = name
    for (let i = 0; i < base.length; i += 6) {
      pose.position.fromArray(base, i)
      pose.scale.set(base[i + 3], base[i + 4], base[i + 3] * (1 + 0.25 * hash(i, 411)))
      pose.rotation.set(0, base[i + 5], 0)
      pose.updateMatrix()
      mesh.setMatrixAt(i / 6, pose.matrix)
      const seed = hash(i + 637, i + 7)
      if (material === wind) color.setRGB(1 + 0.36 * seed, 1 + 0.22 * seed, 0.79 + 0.23 * seed)
      else color.setRGB(0.86 + 0.33 * seed, 0.79 + 0.32 * seed, 0.71 + 0.25 * seed)
      mesh.setColorAt(i / 6, color)
    }
    mesh.computeBoundingSphere()
    mesh.receiveShadow = true
    groups.push(mesh)
    root.add(mesh)
  }
  draw('Pajiște alpină / iarbă', tufts, sedge(false), wind)
  draw('Pajiște alpină / flori', flowers, sedge(true), wind)
  const stone = shard(false)
  draw('Potecă / pietriș', scree, stone, paint.mica)
  draw('Potecă / șist', rocks, stone, paint.mica)
  return function update(camera: T.PerspectiveCamera, hero: Point, quality: number) {
    walker.set(hero.x, hero.z)
    const d = (camera.position.x + 1785) ** 2 + (camera.position.z + 1798) ** 2
    for (let i = 0; i < groups.length; i++) {
      const range = (quality === 0 ? 0.73 : 1) * (i === 3 ? 137 : i === 2 ? 67 : 104)
      groups[i].visible = d < range * range
    }
  }
}

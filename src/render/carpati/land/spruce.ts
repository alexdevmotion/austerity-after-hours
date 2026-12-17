import * as T from 'three'
import { hash } from '../../../carpati/terrain/field.ts'

// Two independently drawn fir profiles. The lower limbs droop past the
// trunk, while the small young boughs near the crown point upward.
function branches() {
  if (typeof document === 'undefined') return null
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 512
  const c = sheet.getContext('2d')!
  let seed = 846
  const rand = () => 0.5 + 0.5 * hash(102, seed++)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  function twig(x: number, y: number, u: number, v: number, tint: string, w: number) {
    c.lineWidth = w
    c.strokeStyle = tint
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  for (let species = 0; species < 2; species++) {
    c.save()
    c.beginPath()
    c.rect(256 * species + 2, 1, 252, 510)
    c.clip()
    const x0 = 128 + species * 256,
      h = species ? 386 : 421
    const wood = species ? '#634d36' : '#56432e'
    const young = species
      ? ['#263930', '#364d39', '#536b49', '#819150']
      : ['#1a302b', '#2d443a', '#405f49', '#6c855c']
    c.fillStyle = wood
    c.beginPath()
    c.moveTo(x0 - 5, 512)
    c.lineTo(x0 - 2, 110)
    c.lineTo(x0, 3)
    c.lineTo(x0 + 6, 511)
    c.fill()
    twig(x0 + 4, 506, x0 + 1, 193, '#907252', 2)
    for (let j = 0; j < 20; j++) {
      const y = h + rand() * (487 - h),
        side = rand() > 0.5 ? -1 : 1
      twig(x0, y, x0 + side * (4 + rand() * 11), y - 6 - rand() * 12, wood, 1.3 + 2 * rand())
    }
    for (let j = 0; j < 102; j++) {
      const t = 1 - j / 102
      const w = (0.32 + 0.68 * rand()) * Math.pow(t, 0.77) * 124
      const y0 = 7 + h * t
      const side = j % 2 === 0 ? -1 : 1
      const bend = (species ? 0.54 : 0.32) * w + 7 * t
      const sideTint = rand() > 0.61 ? 1 : 0
      const x1 = x0 + side * w * 0.58,
        y1 = y0 + bend * 0.8,
        x2 = x0 + side * w,
        y2 = y0 + bend * 0.54 - 7
      twig(x0, y0, x1, y1, wood, 1.1 + t * 4.8)
      twig(x1, y1, x2, y2, young[sideTint], 1.6 + t * 3.4)
      for (let f = 0; f <= 22; f++) {
        const k = (f + rand() * 0.45) / 22
        const x = x0 + (x2 - x0) * k,
          y = y0 + (y2 - y0) * k + Math.sin(k * Math.PI) * bend * 0.65
        const l = (0.5 + 0.5 * rand()) * (18 + 22 * t) * (1.13 - 0.76 * k)
        const q = x + side * l * (0.21 + 0.53 * rand()),
          r = y + l * (0.44 + rand() * 0.48)
        const hue = Math.min(2, sideTint + (rand() > 0.8 ? 1 : 0))
        twig(x, y, q, r, young[hue], 1.1 + (1 - k) * 6.8)
        twig(x, y, q + side * 2.7, y - (4 + 12 * rand()) * (0.44 + t), young[hue + 1], 1.7 + rand() * 2.2)
        for (let sprig = 0; sprig < 3; sprig++) {
          const p = 0.22 + rand() * 0.66
          const u = x + (q - x) * p,
            v = y + (r - y) * p
          twig(
            u,
            v,
            u + side * (1 + rand() * 5.13),
            v - 4 + rand() * 12,
            young[Math.min(3, hue + (sprig % 2))],
            0.93 + rand() * 2
          )
        }
      }
    }
    twig(x0, 6, x0, 19, young[2], 2.35)
    c.restore()
  }
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function spruce(near: boolean) {
  const position: number[] = [],
    uv: number[] = [],
    normal: number[] = [],
    faces: number[] = []
  const count = near ? 3 : 2
  for (let j = 0; j < count; j++) {
    const yaw = (j * Math.PI) / count
    const a = Math.sin(yaw),
      b = Math.cos(yaw)
    // Bend the two halves away from one another around the trunk. Shared
    // normals across cards avoid abrupt changes in light between branches.
    const rows = near ? 2 : 1
    const cols = near ? 2 : 1
    for (let k = 0; k <= rows; k++)
      for (let m = 0; m <= cols; m++) {
        const s = m / cols,
          t = k / rows,
          l = s - 0.5
        const u = l * (1 + 0.08 * j),
          v = near ? Math.abs(l) * 0.38 * Math.sin(t * 7.9 + 3.45 * j) : 0
        position.push(u * b + v * a, t, u * a - v * b)
        uv.push(((j % 2) + s * 0.988 + 0.006) * 0.5, t * 0.997 + 0.0015)
        const f = (t - 0.36) * 0.38 + 0.86
        const n = new T.Vector3((u * b + v * a) * f, 0.76 + t * 0.44, (u * a - v * b) * f).normalize()
        normal.push(n.x, n.y, n.z)
        const i = position.length / 3 - 1
        if (k && m) faces.push(i - cols - 2, i - cols - 1, i, i - cols - 2, i, i - 1)
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(faces)
  geo.computeBoundingSphere()
  return geo
}
function saplings() {
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, map: branches(), alphaTest: 0.32 })
  material.name = 'Molid / ace'
  material.onBeforeCompile = (shader) => {
    // Lighting is cylindrical. A fir should not turn inside out on the
    // reverse side of a branch, or appear black while banking around it.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;'
    )
  }
  material.customProgramCacheKey = () => 'DN7C / fir'
  return { material, far: spruce(false), near: spruce(true) }
}
let shared: ReturnType<typeof saplings> | undefined
export function firs() {
  return (shared ??= saplings())
}

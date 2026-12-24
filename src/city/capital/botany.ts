import { atlasInk } from '../../render/ink.ts'
import * as T from 'three'
import { random, type Tile } from '../atlas.ts'

export const branch = (id: number): Tile => [(id % 2) * 2048, Math.floor(id / 2) * 2048, 2048, 2048]
export const bark: Tile = [2048, 2048, 768, 2048]
export const grate: Tile = [2816, 2048, 1280, 1280]
export const leafBed: Tile = [2816, 3328, 1168, 768]

type Brush = CanvasRenderingContext2D

// The first two vertices of a fabric quad are flexible. Branches therefore
// grow down the page, from the fixed stem at y=0 to the moving tips at 511.
function twigs(c: Brush, sparse: boolean) {
  const rand = random(sparse ? 789 : 1019)
  const woods = ['#5a5048', '#463b33', '#655a4d', '#4a443c', '#6b6152']
  const leaves = sparse ? ['#a67d4e', '#875933', '#935628'] : ['#7d5a35', '#6d4c2c', '#876238']
  const pick = (palette: string[]) => palette[Math.floor(rand() * palette.length)]
  function shoot(x: number, y: number, angle: number, h: number, r: number, n: number) {
    const t = angle + (rand() - 0.5) * 0.24
    const u = x + h * Math.sin(t),
      v = y + h * Math.cos(t)
    // Keep each spray inside a rounded crown, with a transparent border
    // wide enough for the smaller mip levels. A hard page edge reads as
    // a straight cut across the top of every tree down a boulevard.
    if (((u - 256) / 217) ** 2 + ((v - 265) / 218) ** 2 > 1) return
    c.beginPath()
    c.strokeStyle = pick(woods)
    c.lineWidth = r
    c.moveTo(x, y)
    c.quadraticCurveTo(x + (u - x) * 0.49 + (rand() - 0.5) * h * 0.15, y + 0.43 * (v - y), u, v)
    c.stroke()
    if (n === 0) {
      // What the frost left on a lime: seed wings and a few curled leaves.
      const size = sparse ? 1.7 : 2.4
      if (rand() < (sparse ? 0.945 : 0.86)) return
      for (let j = 0; j < (sparse ? 4 : 6); j++) {
        const a = rand() * 6.28,
          d = Math.sqrt(rand()) * (13.4 + rand() * 12.6)
        c.fillStyle = pick(leaves)
        c.beginPath()
        c.ellipse(
          u + Math.cos(a) * d,
          v + Math.sin(a) * d * 0.72,
          size * (0.7 + rand()),
          size * (0.32 + 0.41 * rand()),
          a,
          0,
          6.29
        )
        c.fill()
      }
      return
    }
    const sign = rand() > 0.5 ? -1 : 1
    shoot(
      u,
      v,
      0.89 * t + sign * (0.063 + rand() * 0.21),
      h * (0.56 + 0.31 * rand()),
      Math.max(1.37, r * 0.64),
      n - 1
    )
    shoot(
      u,
      v,
      0.76 * t - sign * (0.36 + rand() * 0.61),
      h * (0.47 + 0.31 * rand()),
      Math.max(1.37, r * 0.62),
      n - 1
    )
    if (rand() > 0.51)
      shoot(u, v, 0.92 * t + sign * (0.76 + rand() * 0.62), h * 0.55, Math.max(1.37, r * 0.57), n - 1)
  }
  c.lineCap = 'round'
  let x = 256,
    y = 0
  for (let i = 0; i < 8; i++) {
    const u = x + 17 * (rand() - 0.5),
      v = y + 48 + rand() * 15
    c.lineWidth = 15 - i * 1.54
    c.strokeStyle = pick(woods)
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
    for (const s of [-1, 1]) {
      const angle = (s < 0 ? 0.85 : 0.66) + rand() * 0.48
      shoot(u, v, angle * s, (1 - i * 0.069) * (37 + rand() * 47), 7.7 - i * 0.59, 5)
    }
    x = u
    y = v
  }
  shoot(x, y, 0.19, 26, 2, 4)
}

function needles(c: Brush) {
  const rng = random(5812)
  function branch(x: number, y: number, a: number, l: number, width: number, level: number) {
    const ink = ['#313b26', '#5f6b48', '#3c5a3b', '#53704f', '#799066']
    const u = x + l * Math.sin(a),
      v = y + l * Math.cos(a)
    c.beginPath()
    c.strokeStyle = level > 1 ? '#514739' : ink[Math.floor(5 * rng())]
    c.lineWidth = width
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
    if (!level) return
    const n = level > 2 ? 16 : level * 3 + 4
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n
      const startX = x + (u - x) * t,
        startY = y + (v - y) * t
      const size =
        level === 3 ? l * (0.41 - 0.34 * t) : level === 2 ? l * 0.26 * (1.15 - 0.56 * t) : 12 * (1.28 - 0.7 * t)
      const side = i % 2 === 0 ? 1 : -1
      for (const s of [side, -side]) {
        branch(
          startX,
          startY,
          a + s * (0.84 + rng() * 0.52),
          size * (0.75 + rng() * 0.51),
          Math.max(1.72, width * 0.57),
          level - 1
        )
      }
    }
  }
  branch(256, 0, -0.013, 473, 12.41, 3)
}

function streetBase(c: Brush) {
  const rand = random(1960)
  c.fillStyle = '#66584a'
  c.fillRect(512, 512, 192, 512)
  for (let j = 0; j < 2100; j++) {
    const x = 512 + rand() * 192,
      y = 512 + rand() * 512
    c.fillStyle = ['#342e2699', '#9a8d7e99', '#5a4d3e99', '#dad0b599'][j % 4]
    c.fillRect(x, y, rand() * 3.43 + 1, rand() * 34)
  }
  c.fillStyle = '#262926'
  c.fillRect(704, 512, 320, 320)
  c.save()
  c.translate(864, 672)
  c.strokeStyle = '#756f62'
  c.lineWidth = 9
  c.strokeRect(-152, -152, 304, 304)
  for (let j = 0; j < 5; j++) {
    c.beginPath()
    c.lineWidth = j === 4 ? 8 : 4
    c.arc(0, 0, 63 + j * 18, 0, 6.29)
    c.stroke()
  }
  for (let j = 0; j < 32; j++) {
    c.rotate(Math.PI / 16)
    c.fillStyle = '#9f8c71'
    c.fillRect(61, -2.6, 72, 5.2)
  }
  c.restore()
  for (let j = 0; j < 261; j++) {
    const x = 852 + (rand() - 0.5) * 264,
      y = 927 + (rand() - 0.5) * 161
    c.fillStyle = ['#765431', '#a7733f', '#815435', '#bd8b51', '#604626'][j % 5]
    c.beginPath()
    c.ellipse(x, y, 1 + rand() * 5.4, 1.3 + rand() * 2.49, rand() * 6.28, 0, 6.3)
    c.fill()
  }
  c.fillStyle = 'white'
  c.fillRect(1000, 1000, 24, 24)
}

function atlas() {
  const page = document.createElement('canvas')
  page.width = page.height = 1024
  const c = atlasInk(page)
  for (let i = 0; i < 3; i++) {
    c.save()
    c.translate((i % 2) * 512, Math.floor(i / 2) * 512)
    c.beginPath()
    c.rect(1, 1, 510, 510)
    c.clip()
    if (i === 2) needles(c)
    else twigs(c, i === 0)
    c.restore()
  }
  streetBase(c)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

let sharedAtlas: T.CanvasTexture | undefined

export function vergeMaterial(city: T.MeshLambertMaterial) {
  const mat = city.clone()
  mat.onBeforeCompile = function (shader, renderer) {
    city.onBeforeCompile.call(this, shader, renderer)
    // Keep fine branch centres connected as their leaf cards shrink.
    // Reject the neighbouring pavement and bark texels at the leaf edges.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      #ifdef USE_MAP
        if ((weather.w>5.5 && weather.w<7.5) || (weather.w>13.5 && weather.w<15.5)) {
          vec2 sprig=fract(vMapUv*2.);
          vec2 footprint=fwidth(vMapUv*2.);
          float edge=min(min(sprig.x,1.-sprig.x),sprig.y);
          float pad=clamp(.65*max(footprint.x,footprint.y),.004,.148);
          float axis=1.-smoothstep(.043,.212,abs(sprig.x-.5));
          float stem=mix(1.,1.+.85*axis,smoothstep(.011,.09,footprint.x));
          diffuseColor.a=min(1.,diffuseColor.a*stem)*smoothstep(0.,pad,edge);
        }
      #endif
    `
    )
  }
  mat.map = typeof document === 'undefined' ? null : (sharedAtlas ??= atlas())
  return mat
}

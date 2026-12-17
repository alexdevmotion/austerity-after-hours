import * as T from 'three'
import { atlasInk } from '../../render/ink.ts'
import { random } from '../atlas.ts'

let shared: T.CanvasTexture | undefined

// Both apartment materials must reference the same WebGL texture.
export function roomAtlas() {
  return (shared ??= paintRooms())
}

// Four hand-painted walls. All are sampled behind the glazing, including
// the two returns of the room. Alpha marks the otherwise dark CRT screen.
function paintRooms() {
  const page = document.createElement('canvas')
  page.width = page.height = 256
  const p = atlasInk(page),
    rng = random(1989)
  const box = (x: number, y: number, w: number, h: number, ink: string) => {
    p.fillStyle = ink
    p.fillRect(x, y, w, h)
  }
  const oval = (x: number, y: number, w: number, h: number, ink: string) => {
    p.fillStyle = ink
    p.beginPath()
    p.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    p.fill()
  }
  const walnut = '#864929',
    shadow = '#412e28',
    cream = '#ffefc1'
  function shelf(x: number, y: number, n: number) {
    box(x - 1, y, 4.2 * n + 2, 2.4, '#c38b50')
    for (let i = 0; i < n; i++) {
      const ink = ['#e6b46f', '#93725b', '#923e29', '#578087', '#bdae88'][Math.floor(rng() * 5)]
      box(x + i * 4.2, y, 3.8, -(9 + rng() * 6), ink)
      box(x + i * 4.2, y - 3, 3.8, 0.85, cream)
    }
  }
  function flower(x: number, y: number) {
    for (let i = 0; i < 8; i++) {
      const a = i * 2.35
      oval(x + Math.sin(a) * 5, y - 12 + Math.cos(a) * 4, 3.8, 4, i % 2 ? '#657837' : '#455a33')
    }
    box(x - 5, y - 7, 10, 7, '#b05635')
    box(x - 6, y - 8, 12, 2, '#e69060')
  }
  for (let i = 0; i < 4; i++) {
    p.save()
    p.translate(128 * (i % 2), 128 * (i >> 1))
    box(0, 0, 128, 128, ['#ead5b6', '#eecc9a', '#dbcfad', '#f4e3bf'][i])
    for (let x = 1; x < 128; x += 6) box(x, 3, 1, 118, '#523c2716')
    box(0, 0, 128, 5, '#c09d74')
    box(0, 5, 128, 2, cream)
    box(0, 120, 128, 8, shadow)
    if (i === 0) {
      // Modular wall unit with a glass display case and a television bay.
      box(5, 25, 118, 97, shadow)
      box(4, 23, 120, 4, walnut)
      for (const x of [6, 43, 82]) {
        box(x, 90, 35, 27, walnut)
        box(x + 1, 91, 33, 1, '#c48f68')
        box(x + 26, 95, 5, 2, cream)
      }
      for (const x of [40, 82, 117]) box(x, 27, 3, 63, '#b5794c')
      for (let j = 0; j < 3; j++) shelf(8, 47 + 19 * j, 7)
      for (const x of [92, 106]) {
        for (const y of [41, 71]) {
          oval(x, y, 4.8, 6, cream)
          box(x - 2, y - 7, 4, 6, cream)
        }
        box(x - 7, 49, 15, 2, '#d7ad83')
      }
      box(86, 28, 30, 58, '#86b7cd42')
      box(97, 28, 1.5, 58, '#ecd696')
      shelf(46, 84, 8)
      box(45, 34, 35, 32, '#bc8b5d')
      box(46, 36, 33, 28, '#332823')
      p.clearRect(48, 38, 25, 23)
      box(48, 38, 25, 23, '#33445055')
      for (const y of [42, 49]) oval(76.5, y, 1.75, 2, '#be9c68')
      flower(27, 23)
    } else if (i === 1) {
      // Blue enamel saucepan and a dish rack against the tiled splashback.
      for (let y = 53; y < 91; y += 9)
        for (let x = 2; x < 128; x += 7) box(x, y, 6.5, 8.5, (x + y) % 4 ? '#d8c8a9' : '#8ca5a2')
      box(5, 19, 118, 36, shadow)
      for (let x = 7; x < 120; x += 23) {
        box(x, 20, 21, 32, '#e4b375')
        box(x + 15, 46, 3, 4, walnut)
      }
      box(0, 87, 128, 36, '#a87449')
      box(0, 84, 128, 4, cream)
      box(13, 71, 22, 13, '#29526a')
      box(11, 70, 26, 2, shadow)
      for (let j = 0; j < 6; j++) oval(80 + j * 5.5, 74, 3.8, 10, j % 2 ? '#a69986' : cream)
      box(74, 77, 40, 5, walnut)
      flower(52, 84)
    } else if (i === 2) {
      // A framed landscape, a low wooden sideboard and a houseplant.
      box(18, 19, 68, 43, shadow)
      box(21, 22, 62, 37, '#ecd58b')
      box(24, 25, 56, 31, '#90a9ac')
      oval(63, 34, 5, 6, cream)
      for (let j = 0; j < 56; j++) box(24 + j, 56, 1, -10 - 5 * Math.sin(j * 0.14), '#617460')
      box(28, 85, 90, 37, walnut)
      box(26, 82, 94, 4, shadow)
      flower(97, 82)
      for (const x of [34, 48, 61]) oval(x, 77, 4.7, 5.5, x === 48 ? '#878255' : '#d97741')
      oval(48, 80, 20, 2.5, cream)
    } else {
      // Hall light through the tall glazed panels of a timber door.
      box(61, 14, 54, 109, shadow)
      box(65, 18, 46, 105, walnut)
      for (const x of [68, 89]) box(x, 21, 19, 61, cream)
      box(70, 75, 9, 2, shadow)
      box(8, 36, 41, 4, walnut)
      for (const x of [14, 27, 40]) {
        box(x, 37, 2, 9, shadow)
        oval(x, 55, 6, 10, shadow)
        box(x - 5, 57, 10, 30, x === 27 ? '#68534c' : shadow)
      }
    }
    p.restore()
  }
  const texture = new T.CanvasTexture(page)
  texture.colorSpace = T.SRGBColorSpace
  texture.name = 'Vitrine, Bucătărie, Sufragerie, Hol'
  return texture
}

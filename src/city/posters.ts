import { cast } from '../cast.ts'
import { atlasInk } from '../render/ink.ts'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { random, type Tile } from './atlas.ts'

// Batch UVs are in 4096 units. This second, smaller sheet is only used by
// the street furniture and the resistance's signage, never the skyline.
const tile = (x: number, y: number, w: number, h: number): Tile => [x * 2, y * 2, w * 2, h * 2]
export const prints = {
  stripe: tile(0, 0, 1024, 224),
  roadblock: tile(0, 224, 1024, 288),
  cordon: tile(1024, 0, 1024, 128),
  relief: tile(1024, 128, 1024, 176),
  quarantine: tile(1024, 304, 1024, 208),
  ration: tile(0, 512, 340, 512),
  rationBack: tile(340, 512, 340, 512),
  curfew: tile(680, 512, 340, 512),
  dissent: tile(1020, 512, 340, 512),
  drum: tile(1360, 512, 688, 512),
  weed: tile(0, 1024, 512, 512),
  scorch: tile(512, 1024, 512, 512),
  recorder: tile(1024, 1024, 512, 140),
  lan: tile(1024, 1164, 512, 100),
  terminal: tile(1024, 1264, 512, 272),
  wire: tile(1536, 1024, 512, 512),
  wall: tile(0, 1536, 1024, 512),
  steel: tile(1024, 1536, 512, 512),
  scrap: tile(1536, 1536, 256, 360),
  paper: tile(1792, 1536, 256, 360),
  archive: tile(1536, 1896, 512, 64),
  broadcast: tile(1536, 1960, 424, 88),
}

export function printAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = atlasInk(canvas)
  const rnd = random(6140)
  const red = '#9e251d',
    black = '#201e1a',
    yellow = '#e2a62c',
    paper = '#ddceac'
  function rect(x: number, y: number, w: number, h: number, col: string | CanvasGradient) {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  function pentagram(x: number, y: number, r: number, col: string) {
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        d = i % 2 ? r * 0.41 : r
      c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d)
    }
    c.fillStyle = col
    c.fill()
  }
  function word(
    text: string,
    x: number,
    y: number,
    size: number,
    width: number,
    color: string,
    font = 'Arial, sans-serif'
  ) {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 ' + size + 'px ' + font
    c.fillStyle = color
    c.fillText(text, x, y, width)
  }
  function paint(where: Tile, draw: (w: number, h: number) => void) {
    const [x, y, w, h] = where.map((n) => n / 2)
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    draw(w, h)
    c.restore()
  }
  function wear(w: number, h: number) {
    for (let i = 0; i < 210; i++) {
      const x = rnd() * w
      rect(x, 0, rnd() * 12, rnd() * h, rnd() > 0.3 ? '#1b160d22' : '#f9d99718')
    }
    for (let i = 0; i < w * 3; i++) {
      const x = rnd() * w,
        y = rnd() * h
      rect(x, y, rnd() * 11, rnd() * 4, rnd() > 0.33 ? '#15100c76' : '#fbdaae99')
    }
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = rnd() > 0.55 ? '#08080673' : '#e9b87978'
      c.lineWidth = 0.5 + rnd() * 3
      c.beginPath()
      const x = rnd() * w,
        y = rnd() * h
      c.moveTo(x, y)
      c.lineTo(x + 75 * rnd(), y + 34 * rnd())
      c.stroke()
    }
  }
  function hazard(w: number, h: number) {
    rect(0, 0, w, h, '#252621')
    for (let i = -1; i < 8; i++) {
      c.beginPath()
      c.moveTo(160 * i, 0)
      c.lineTo(160 * i + 84, 0)
      c.lineTo(160 * i - 29, h)
      c.lineTo(160 * i - 113, h)
      c.fillStyle = yellow
      c.fill()
    }
  }
  paint(prints.stripe, (w, h) => {
    hazard(w, h)
    for (const x of [44, w - 44])
      for (const y of [26, h - 26]) {
        c.beginPath()
        c.arc(x, y, 11, 0, 7)
        c.fillStyle = '#817661'
        c.fill()
        c.strokeStyle = '#25221e'
        c.lineWidth = 4
        c.stroke()
        rect(x - 6, y - 2, 12, 4, black)
      }
    wear(w, h)
  })
  paint(prints.roadblock, (w, h) => {
    rect(0, 0, w, h, black)
    hazard(w, 32)
    rect(4, h - 29, w - 8, 20, yellow)
    pentagram(101, h / 2, 80, yellow)
    word('PUNCT DE CONTROL', 514, 118, 92, 638, paper)
    word('COTROCENI   /   MINISTERUL NORMEI DIGITALE', 510, 209, 36, 630, yellow)
    rect(866, 56, 131, 177, red)
    word('06', 932, 152, 134, 116, paper)
    wear(w, h)
  })
  paint(prints.cordon, (w, h) => {
    rect(0, 0, w, h, yellow)
    rect(0, 5, w, 6, black)
    rect(0, h - 11, w, 6, black)
    for (let i = 0; i < 2; i++) {
      pentagram(52 + 512 * i, 64, 43, black)
      word('ACCES INTERZIS', 302 + 512 * i, 70, 64, 384, black)
    }
    wear(w, h)
  })
  paint(prints.relief, (w, h) => {
    rect(0, 0, w, h, '#354949')
    rect(22, 21, 128, 132, paper)
    rect(65, 39, 42, 96, red)
    rect(37, 66, 98, 41, red)
    word('APĂ   •   HRANĂ   •   ADĂPOST', 579, 93, 84, 790, paper)
    wear(w, h)
  })
  paint(prints.quarantine, (w, h) => {
    rect(0, 0, w, h, '#8a241b')
    rect(10, 9, w - 20, 6, paper)
    rect(10, h - 15, w - 20, 6, paper)
    pentagram(101, 107, 82, paper)
    word('CARTIER IZOLAT', 522, 110, 120, 626, paper)
    word('06', 934, 109, 136, 135, paper)
    wear(w, h)
  })
  const fliers = [prints.ration, prints.rationBack, prints.curfew, prints.dissent]
  for (const [i, t] of fliers.entries())
    paint(t, (w, h) => {
      rect(0, 0, w, h, [paper, '#d7c6a0', red, '#d4c7a6'][i])
      const ink = i === 2 ? paper : i === 3 ? '#1c3439' : black
      word(
        ['DIRECȚIA DE APROVIZIONARE', 'SECTORUL 6  /  BUCUREȘTI', 'MINISTERUL NORMEI DIGITALE', 'RADIO LIBER'][i],
        w / 2,
        29,
        18,
        w - 46,
        ink
      )
      rect(17, 54, w - 34, 6, ink)
      pentagram(w / 2, 131, 55, i === 2 ? ink : red)
      word(['RAȚII', 'DISPĂRUT', 'STINGEREA', 'PIRAT'][i], w / 2, 215, 69, w - 24, ink)
      word(['07–09', 'ZIUA 418', '20:00', '87.4'][i], w / 2, 306, 96, w - 28, ink)
      for (let j = 0; j < 10; j++) rect(29, 373 + 7 * j, (w - 54) * (0.67 + rnd() * 0.33), 3, ink)
      word(
        ['NUMAI CU CARTELĂ', 'NU RENUNȚĂM', 'RĂMÂNEȚI ÎN CASE', 'FĂRĂ CENZURĂ'][i],
        w / 2,
        h - 37,
        25,
        w - 48,
        ink
      )
      wear(w, h)
      c.globalCompositeOperation = 'destination-out'
      for (let j = 0; j < 24; j++) {
        const x = rnd() * w
        c.beginPath()
        c.moveTo(x, h)
        c.lineTo(x - 3, h - rnd() * 43)
        c.lineTo(x + 2 + rnd() * 19, h)
        c.fill()
      }
    })
  paint(prints.drum, (w, h) => {
    rect(0, 0, w, h, '#634035')
    rect(0, 101, w, 277, '#957754')
    word('M.N.D.', 344, 219, 128, 562, '#312c27')
    word('REZERVĂ DE STAT', 344, 328, 52, 548, '#282421')
    for (const y of [24, 98, 375, 465]) {
      rect(0, y, w, 14, '#291e16')
      rect(0, y, w, 4, '#c29b6c')
    }
    wear(w, h)
  })
  paint(prints.weed, () => {
    for (let i = 0; i < 420; i++) {
      c.beginPath()
      const x = rnd() * 390 + 64
      const h = (0.13 + 0.86 * rnd() ** 2) * Math.min(480, 600 - Math.abs(x - 256) * 2)
      const dx = (x - 218) * 0.35 + (rnd() - 0.55) * 126
      c.moveTo(x, 511)
      c.quadraticCurveTo(x + dx * 0.33, 505 - h * 0.68, x + dx, 502 - h)
      c.quadraticCurveTo(x + dx * 0.41, 507 - h * 0.63, x + 3 + rnd() * 7, 511)
      c.fillStyle = ['#a69669', '#4c452c', '#827847', '#7c6537', '#564d33', '#ab8256'][i % 6]
      c.fill()
      if (i % 7 === 0) {
        for (let j = 0; j < 4; j++) rect(x + dx - j * dx * 0.04, 502 - h + j * 6, 7, 9, '#b39969')
      }
    }
  })
  paint(prints.scorch, (w, h) => {
    const grad = c.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2)
    grad.addColorStop(0, '#1c1c19fe')
    grad.addColorStop(0.52, '#191a17f9')
    grad.addColorStop(0.85, '#2d2924a3')
    grad.addColorStop(1, '#11100f00')
    rect(0, 0, w, h, grad)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 2600; i++) {
      const angle = rnd() * 6.28,
        dist = 100 + rnd() * 174
      rect(256 + Math.cos(angle) * dist, 256 + Math.sin(angle) * dist, rnd() * 14, rnd() * 12, '#000000ad')
    }
  })
  paint(prints.recorder, (w, h) => {
    rect(0, 0, w, h, '#dedfdb')
    rect(0, 0, 21, h, red)
    word('CONTABILITATE', w * 0.52, h * 0.5, 90, w - 53, black)
  })
  paint(prints.lan, (w, h) => {
    rect(0, 0, w, h, '#152824')
    word(`REPARAȚII TV   /   ${cast.nicu.toUpperCase()}`, w * 0.5, h * 0.54, 45, w - 35, '#83ecce')
  })
  paint(prints.terminal, (w, h) => {
    rect(0, 0, w, h, '#102326')
    for (let i = 0; i < 19; i++) rect(17, 11 + i * 14, 81 + rnd() * 175, 5, i % 6 === 0 ? '#b4d09a' : '#3e795f')
    for (let i = 0; i < 12; i++) rect(310 + i * 14, 244, 9, -(18 + rnd() * 147), '#49867c')
    word('87.4', 390, 55, 49, 156, '#ce9758')
  })
  paint(prints.wire, (w, h) => {
    for (let i = -10; i < 20; i++)
      for (const d of [-1, 1]) {
        c.beginPath()
        c.moveTo(i * 64, 0)
        c.lineTo(i * 64 + d * w, h)
        c.lineWidth = 6
        c.strokeStyle = '#302c25'
        c.stroke()
        c.lineWidth = 2
        c.strokeStyle = '#918572'
        c.stroke()
      }
  })
  paint(prints.wall, (w, h) => {
    const ink = '#efdfb9'
    c.save()
    c.translate(w * 0.5, h * 0.5)
    c.rotate(-0.08)
    word('NU VREM', -68, -110, 201, 742, ink, 'Impact, Arial, sans-serif')
    word('TĂCERE!', 25, 72, 194, 735, ink, 'Impact, Arial, sans-serif')
    for (let i = 0; i < 112; i++) rect(-332 + rnd() * 709, 109 + rnd() * 54, 1 + rnd() * 6, rnd() * 83, ink)
    c.restore()
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 4100; i++) rect(rnd() * w, rnd() * h, rnd() * 9, rnd() * 8, '#000000c7')
  })
  paint(prints.steel, (w, h) => {
    rect(0, 0, w, h, '#6c7776')
    for (let x = 0; x < w; x += 32) {
      rect(x, 0, 13, h, '#333b38')
      rect(x + 15, 0, 5, h, '#95917e')
    }
    wear(w, h)
  })
  for (const [i, t] of [prints.scrap, prints.paper].entries())
    paint(t, (w, h) => {
      rect(0, 0, w, h, i ? '#c9b99a' : '#aeac93')
      word(i ? 'ELIBERAREA' : 'BULETIN', w * 0.5, 33, 33, w - 38, i ? red : black)
      rect(14, 57, w - 28, 3, black)
      rect(14, 70, w * 0.57, 116, i ? '#6a6052' : '#464d49')
      for (let line = 0; line < 42; line++) {
        const y = 76 + line * 6
        const a = line < 20 ? 168 : 14
        rect(a, y, (w - a - 12) * (0.76 + 0.24 * rnd()), 3, black)
      }
      wear(w, h)
    })
  paint(prints.archive, (w, h) => {
    rect(0, 0, w, h, '#343c38')
    rect(3, 3, 118, h - 6, '#a2281d')
    word('TVR', 63, 34, 48, 107, paper)
    word('ARHIVA VIDEO', 318, 34, 41, 349, paper)
    wear(w, h)
  })
  paint(prints.broadcast, (w, h) => {
    rect(0, 0, w, h, '#5c2018')
    rect(4, 4, w - 8, h - 8, '#271b17')
    rect(10, 10, w - 20, h - 20, '#a5311c')
    word('ACCES INTERZIS', w * 0.5, h * 0.51, 44, w - 51, '#f1dab0')
    wear(w, h)
  })
  rect(1960, 1960, 88, 88, '#fff')
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

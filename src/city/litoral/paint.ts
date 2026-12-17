import * as T from 'three'
import { atlasInk } from '../../render/ink.ts'
import { type Tile, random } from '../atlas.ts'
import { drawSprays } from './sprays.ts'

const W = 1536,
  H = 1024
function cut(x: number, y: number, w: number, h: number): Tile {
  return [((x + 1) * 4096) / W, ((y + 1) * 4096) / H, ((w - 2) * 4096) / W, ((h - 2) * 4096) / H]
}
const title = (i: number) => cut((i % 3) * 512, Math.floor(i / 3) * 96, 512, 96)
const card = (i: number) => cut((i % 6) * 256, 192 + Math.floor(i / 6) * 64, 256, 64)

export const art = {
  btt: title(0),
  radio: title(1),
  ring: title(2),
  forum: title(3),
  theatre: title(4),
  coast: title(5),
  tickets: card(0),
  studio: card(1),
  sculptor: card(2),
  evangelia: card(3),
  beach: card(4),
  quiet: card(5),
  camp: card(6),
  kitchen: card(7),
  boat: card(8),
  post: card(9),
  bakery: card(10),
  fruit: card(11),
  chess: card(12),
  drinks: card(13),
  lifeguard: card(14),
  hotel: card(15),
  market: card(16),
  photos: card(17),
  fish: card(18),
  cafe: card(19),
  ice: card(20),
  sports: card(21),
  depou: card(22),
  service: card(23),
  glass: (k: number) => cut(k * 256, 448, 256, 256),
  poster: (i: number) => cut(1024 + 128 * i, 448, 128, 256),
  scale: (i: number) => cut(0, 704 + 99 * i, i ? 223 : 320, 99),
  chalk: cut(223, 803, 97, 99),
  regatta: cut(0, 902, 320, 58),
  excursions: cut(0, 960, 320, 38),
  swimming: cut(0, 998, 160, 26),
  boatId: cut(160, 998, 65, 26),
  carnet: cut(225, 998, 95, 26),
  screen: cut(320, 704, 160, 160),
  rail: cut(320, 864, 160, 160),
  grille: cut(480, 704, 160, 160),
  deck: cut(480, 864, 160, 160),
  towel: (i: number) => cut(640 + (i % 4) * 64, 704 + Math.floor(i / 4) * 152, 64, 152),
  annual: cut(768, 856, 58, 86),
  basket: cut(826, 856, 70, 86),
  transistor: cut(768, 942, 128, 66),
  leaf: cut(896, 704, 320, 320),
  shrub: cut(896, 704, 320, 152),
  flowers: cut(1216, 704, 272, 312),
  stage: cut(1495, 722, 33, 229),
}
const white = '#fff2cf',
  blue = '#11496a',
  sky = '#0099ad',
  red = '#c53527',
  orange = '#ff762b',
  ink = '#232537',
  yellow = '#ffc851'
const signs = [
  ['BILETE • CAZARE', blue, white],
  ['ÎN EMISIE', white, red],
  ['SEMNAL DE TABĂRĂ', white, '#5e4d3e'],
  ['E. EVANGELIA', '#ecd4a6', ''],
  ['PLAJĂ   →', white, blue],
  ['CABINE', white, sky],
  ['TABĂRA ALBASTRĂ', white, blue],
  ['CANTINĂ', blue, white],
  ['B Ă R C I', white, red],
  ['P O Ș T Ă', yellow, blue],
  ['P Î I N E', white, '#a44b2e'],
  ['FRUCTE', white, '#416b33'],
  ['ȘAH • ÎN AER LIBER', white, blue],
  ['RĂCORITOARE', white, sky],
  ['SALVAMAR', red, white],
  ['R E C E P Ț I E', white, blue],
  ['ALIMENTARA', white, red],
  ['FOTO • FILM', yellow, '#2a2a3c'],
  ['PESCĂRIE', white, blue],
  ['TERASA   MAREA', blue, white],
  ['ÎNGHEȚATĂ', white, '#bf4531'],
  ['BAZĂ SPORTIVĂ', blue, white],
  ['GOSPODĂRIE', white, '#386557'],
  ['ATELIER', white, '#953d2d'],
]

function paint() {
  const page = document.createElement('canvas')
  page.width = W
  page.height = H
  const p = atlasInk(page),
    rng = random(19880730)
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    p.fillStyle = color
    p.fillRect(x, y, w, h)
  }
  function circle(x: number, y: number, r: number, tone: string) {
    p.beginPath()
    p.arc(x, y, r, 0, Math.PI * 2)
    p.fillStyle = tone
    p.fill()
  }
  function label(msg: string, x: number, y: number, w: number, h: number, tone: string, slant = false) {
    p.save()
    p.translate(x, y)
    if (slant) p.transform(1, 0, -0.16, 1, 0, 0)
    p.font = '900 ' + h + 'px "Barlow Condensed",sans-serif'
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.fillStyle = tone
    p.fillText(msg, 0, -0.026 * h, w)
    p.restore()
  }
  function tile(t: Tile, fill: string, draw: (w: number, h: number) => void) {
    const x = (t[0] * W) / 4096 - 1,
      y = (t[1] * H) / 4096 - 1,
      w = (t[2] * W) / 4096 + 2,
      h = (t[3] * H) / 4096 + 2
    p.save()
    p.translate(x, y)
    p.beginPath()
    p.rect(0, 0, w, h)
    p.clip()
    if (fill) rect(fill, 0, 0, w, h)
    draw(w, h)
    p.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < (w * h) / 54; i++)
      rect(i % 3 ? '#1e193219' : '#ffeebc24', rng() * w, rng() * h, 1 + rng() * 2, rng() * 1.7)
    p.restore()
  }
  tile(art.btt, white, () => {
    circle(54, 48, 40, blue)
    for (let j = 0; j < 3; j++) rect(white, 15, 37 + 10 * j, 79, 6)
    circle(54, 48, 27, orange)
    circle(54, 48, 22, white)
    label('B.T.T.', 54, 48, 42, 19, blue, true)
    label('B.T.T.', 191, 46, 174, 88, red, true)
    rect(blue, 293, 12, 4, 72)
    label('BIROUL DE TURISM', 397, 31, 183, 34, blue)
    label('PENTRU TINERET', 397, 64, 179, 35, blue)
  })
  tile(art.radio, blue, () => {
    circle(51, 48, 35, yellow)
    circle(51, 48, 28, orange)
    for (let i = 0; i < 4; i++) rect(i % 2 ? white : blue, 11, 45 + i * 9, 82, 8)
    label('Radio Vacanța', 294, 34, 379, 66, white, true)
    label('C O S T I N E Ș T I', 298, 79, 337, 26, yellow)
  })
  tile(art.ring, '#212139', () => {
    for (let i = 0; i < 3; i++) {
      circle(60, 47, 45 - i * 13, [orange, '#e7355f', yellow][i])
      circle(60, 47, 38 - i * 13, '#212139')
    }
    label('DISCO', 175, 46, 118, 53, white, true)
    for (let i = 3; i >= 0; i--)
      label('RING', 361 + i * 3, 40 + i * 3, 224, 98, [white, yellow, red, sky][i], true)
  })
  tile(art.forum, '', () => label('F O R U M', 256, 48, 481, 102, '#ed4d26'))
  tile(art.theatre, '#853b30', () => label('TEATRUL DE VARĂ', 256, 46, 484, 84, white))
  tile(art.coast, '', () => {
    for (let i = 2; i >= 0; i--)
      label('COSTINEȘTI', 252 + i * 2, 43 + i * 2, 493, 91, [white, orange, blue][i], true)
  })
  signs.forEach(([msg, fg, bg], n) =>
    tile(card(n), bg, (w, h) => {
      label(msg, w / 2, h / 2, w - 21, n === 3 ? 41 : 57, fg, n === 13 || n === 16 || n === 20)
      if (bg) for (const x of [6, w - 6]) for (const y of [6, h - 6]) circle(x, y, 1.8, '#2d271f83')
    })
  )
  for (let i = 0; i < 4; i++)
    tile(art.glass(i), '#384245', () => {
      const lit = i === 1,
        frame = i === 3 ? '#76442e' : '#d6ceae'
      const grad = p.createLinearGradient(0, 5, 0, 249)
      ;(lit ? ['#ffefb4', '#ffc57a', '#b4613c'] : ['#335263', '#628583', '#24383f']).forEach((v, n) =>
        grad.addColorStop(n / 2, v)
      )
      p.fillStyle = grad
      p.fillRect(4, 4, 248, 248)
      for (let j = 0; j < 34; j++) {
        const x = rng() * 240,
          y = 132 + rng() * 65
        rect(lit ? '#84463154' : '#121f2863', x, y, 4 + rng() * 26, 139)
      }
      if (i < 2) {
        for (const s of [-1, 1]) {
          for (let j = 0; j < (lit ? 9 : 5); j++) {
            p.fillStyle = j % 2 ? '#fff5d5b9' : '#ba9b79ca'
            p.beginPath()
            const x = (s === 1 ? 242 : 14) - s * 10 * j
            p.moveTo(x, 10)
            p.lineTo(x + s * 10, 10)
            p.quadraticCurveTo(x + s * 24, 150, x + s * 7, 226)
            p.lineTo(x - s * 3, 226)
            p.quadraticCurveTo(x + s * 14, 145, x, 10)
            p.fill()
          }
        }
      }
      if (i === 2) {
        for (let j = 0; j < 7; j++) {
          rect('#12343965', 19 + j * 35, 21, 28, 205)
          rect('#fade8b39', 23 + j * 35, 36, 21, 15)
        }
      }
      for (const x of [4, i === 3 ? 145 : 90, 246]) {
        rect('#1d2c37', x, 3, 11, 251)
        rect(frame, x, 5, 6, 245)
      }
      for (const y of [5, 51, 247]) {
        rect('#221f205e', 4, y, 248, 12)
        rect(frame, 4, y, 248, 6)
      }
      if (i === 3) {
        rect('#153240', 7, 168, 240, 73)
        rect(frame, 8, 168, 241, 7)
        rect('#deb77e', 162, 116, 7, 30)
      }
    })
  for (let i = 0; i < 4; i++)
    tile(art.poster(i), [orange, white, blue, '#ffd262'][i], () => {
      const paper = i === 0 || i === 2 ? white : blue
      if (i === 3) {
        label('AUGUST 1989', 64, 28, 108, 27, red)
        label('PROGRAM', 64, 57, 110, 24, ink)
        for (let j = 0; j < 7; j++) {
          rect(ink, 9, 83 + j * 18, 104 - (j % 3) * 13, 3)
          rect(ink, 9, 90 + j * 18, 73, 2)
        }
        label('B. T. T.', 64, 231, 96, 23, red)
        return
      }
      for (let j = 0; j < 8; j++)
        circle(63, 103, 63 - 7 * j, [i === 0 ? red : sky, yellow, orange, blue][(j + i) % 4])
      for (let j = 0; j < 5; j++) rect(i === 0 ? orange : i === 1 ? white : blue, 0, 113 + j * 11, 128, 6)
      p.fillStyle = white
      p.beginPath()
      p.moveTo(32, 121)
      p.lineTo(63, 62)
      p.lineTo(63, 121)
      p.fill()
      label(['COSTINEȘTI', 'B.T.T.', 'FESTIVAL'][i], 64, 24, 112, 32, paper, true)
      label(['VACANȚĂ', 'LA MARE', 'DANS'][i], 64, 186, 115, 34, paper, true)
      label(['LA MARE', 'COSTINEȘTI', 'MUZICĂ'][i], 64, 218, 108, 27, paper)
      label('1 9 8 9', 64, 240, 95, 16, paper)
    })
  for (let i = 0; i < 2; i++)
    tile(art.scale(i), i ? '#835141' : '#91624e', (w, h) => {
      for (let j = 0; j < 206; j++) {
        const x = rng() * w,
          y = rng() * h
        rect(
          ['#eab79150', '#71351998', '#1f18234a', '#b550278a'][j % 4],
          x,
          y,
          1 + rng() ** 4 * 30,
          2 + rng() * 45
        )
        if (j % 5 === 0) rect('#2819288a', x, 0, 0.7 + rng() * 4, rng() * 93)
      }
      for (let j = 0; j < 3; j++) rect('#28161e47', 0, j * 38, w, 1.73)
      for (let j = 0; j < 3; j++) rect('#dd8e604a', 0, j * 38 + 2, w, 1.52)
    })
  // Scuffed chalk on the landward plate. The panel shares an atlas
  // row with the steel, so keep its background fully transparent.
  tile(art.chalk, '', () => {
    p.lineWidth = 2.72
    p.lineCap = 'round'
    p.lineJoin = 'round'
    p.strokeStyle = '#ffedd2'
    p.beginPath()
    p.moveTo(44, 23)
    p.bezierCurveTo(16, -9, -18, 29, 47, 74)
    p.bezierCurveTo(99, 32, 89, -10, 44, 23)
    p.stroke()
    for (const points of [
      [
        [24, 42],
        [22, 25],
        [31, 34],
        [34, 23],
        [37, 44],
      ],
      [
        [43, 32],
        [56, 32],
      ],
      [
        [49, 26],
        [50, 39],
      ],
      [
        [61, 24],
        [67, 40],
      ],
      [
        [39, 72],
        [36, 78],
      ],
    ]) {
      p.beginPath()
      for (const [x, y] of points) p.lineTo(x, y)
      p.stroke()
    }
    for (const x of [57, 74]) {
      p.beginPath()
      p.moveTo(x, 76)
      p.bezierCurveTo(x - 17, 60, x + 17, 62, x, 76)
      p.bezierCurveTo(x - 19, 94, x + 19, 93, x, 76)
      p.stroke()
    }
    p.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 1230; i++) rect('#21312278', rng() * 94, rng() * 93, rng() * 3, rng() * 2)
  })
  tile(art.regatta, blue, () => {
    circle(31, 27, 22, yellow)
    p.fillStyle = white
    p.beginPath()
    p.moveTo(6, 35)
    p.lineTo(32, 7)
    p.lineTo(29, 35)
    p.fill()
    p.fillStyle = red
    p.beginPath()
    p.moveTo(34, 12)
    p.lineTo(34, 33)
    p.lineTo(50, 33)
    p.fill()
    for (let i = 0; i < 3; i++) rect(i === 0 ? red : sky, 7 + i * 2, 36 + i * 5, 47 - i * 5, 3)
    label('REGATA COSTINEȘTI', 186, 20, 248, 37, white, true)
    label('BUCURIE • TURISM • TINEREȚE', 184, 46, 242, 19, yellow)
  })
  tile(art.excursions, white, () => {
    label('PLIMBĂRI CU BARCA', 160, 18, 291, 35, blue)
    for (const x of [6, 314]) for (const y of [6, 32]) circle(x, y, 1.67, ink)
  })
  tile(art.swimming, red, () => label('CURSURI DE ÎNOT', 80, 13, 150, 22, white))
  tile(art.boatId, blue, () => label('B.T.T.', 32, 13, 56, 22, white, true))
  tile(art.carnet, '#ffe0ab', () => {
    rect(red, 3, 3, 6, 20)
    label('CARNET', 51, 13, 72, 20, blue)
  })
  tile(art.screen, '', (w, h) => {
    for (let i = 0; i <= 6; i++) {
      rect(white, -4 + (i * w) / 6, 0, 9, h)
      rect(white, 0, -4 + (i * h) / 6, w, 9)
    }
  })
  tile(art.rail, '', (w, h) => {
    for (let i = 0; i <= 18; i++) rect('#d9d4c2', (i * w) / 18 - 1.6, 0, 3.2, h)
    for (const y of [0, 143]) rect(white, 0, y, w, 17)
  })
  tile(art.grille, '#1c2430', (w, h) => {
    for (const r of [72, 66, 46, 32, 14]) circle(80, 80, r, r === 66 || r === 32 ? '#0c1015' : '#3e4450')
    for (let i = 0; i < 36; i++) {
      rect('#64687155', 0, i * 4.5, w, 1.2)
      rect('#7b888b38', i * 4.5, 0, 1.3, h)
    }
  })
  tile(art.deck, '#2a2730', () => {
    for (const r of [68, 63, 59, 48, 44, 21, 2])
      circle(80, 80, r, r === 21 ? orange : r === 63 || r === 48 ? '#3e3a42' : '#12131c')
    rect(white, 128, 33, 5, 72)
    circle(131, 27, 12, '#958978')
  })
  // Six woven patterns and the close-up picnic items reuse the
  // original 256 by 304 patch in the coastal atlas.
  for (let i = 0; i < 2; i++)
    tile(art.towel(i), i ? blue : '#b53b34', (w, h) => {
      for (let j = 0; j < 12; j++) rect(j % 2 ? (i ? sky : orange) : white, 0, 6 + j * 11.5, w, 5)
      for (const y of [8, h - 19]) rect(i ? yellow : red, 0, y, w, 13)
    })
  tile(art.towel(2), '#f3bd72', (w, h) => {
    for (let j = 0; j < w; j += 13) rect('#b63a3566', j, 0, 6, h)
    for (let j = 0; j < h; j += 13) rect('#b63a3566', 0, j, w, 6)
    for (const y of [8, h - 12]) rect(white, 0, y, w, 4)
  })
  tile(art.towel(3), '#006c73', (w, h) => {
    for (let j = 0; j < 4; j++) {
      const y = 25 + 34 * j
      circle(w / 2, y, 16, white)
      circle(w / 2, y, 12, j % 2 ? sky : yellow)
      circle(w / 2, y, 5, blue)
    }
    for (const x of [3, w - 7]) rect(white, x, 0, 4, h)
  })
  tile(art.towel(4), '#f6dfb4', (w, h) => {
    for (const x of [4, w - 8]) rect('#996641', x, 0, 4, h)
    for (const y of [7, h - 25])
      for (const x of [13, 32, 51]) {
        p.save()
        p.translate(x, y + 8)
        p.rotate(Math.PI / 4)
        rect(x === 32 ? red : blue, -6, -6, 12, 12)
        rect(white, -2, -2, 4, 4)
        p.restore()
      }
    for (let i = 0; i < 36; i++) rect('#76453244', 0, 4 * i, w, 1)
  })
  tile(art.towel(5), white, (w, h) => {
    for (let j = 0; j < 6; j++) rect(j % 3 === 1 ? orange : red, 0, j * 26, w, j % 3 === 1 ? 17 : 8)
    for (const x of [8, w - 11]) rect(yellow, x, 0, 3, h)
  })
  tile(art.annual, sky, (w, h) => {
    rect(white, 0, 0, w, 24)
    label('ESTIVAL', w / 2, 10, w - 2, 14, red, true)
    label('VACANȚA', w / 2, 20, w - 18, 6, blue)
    circle(33, 52, 21, yellow)
    for (let j = 0; j < 4; j++) rect(j % 2 ? white : blue, 0, 62 + j * 5, w, 3)
  })
  tile(art.basket, '#e1ac68', (w, h) => {
    for (let x = 0; x < w; x += 5) rect('#935524', x, 0, 2, h)
    for (let y = 0; y < h; y += 7) rect('#795134aa', 0, y, w, 3)
    for (const y of [5, h - 13]) rect('#573528', 0, y, w, 7)
  })
  tile(art.transistor, ink, (w, h) => {
    rect('#eab575', 3, 2, w - 6, 16)
    for (let j = 1; j < w / 3 - 2; j++) rect(ink, 3 + j * 3, 5, 1, j % 5 === 0 ? 9 : 5)
    rect(red, 58, 3, 3, 14)
    for (let j = 0; j < 8; j++) rect('#ac946c', 6, 23 + j * 5, 85, 2)
    for (const y of [30, 51]) {
      circle(109, y, 10, white)
      circle(109, y, 7, ink)
      rect(white, 109, y - 7, 1, 7)
    }
  })
  drawSprays(p)
  // Two patches of white share the strip past the flowers. Only the
  // upper one identifies the panels facing the theatre floodlights.
  rect('#ffffff', 1494, 714, 42, 242)
  rect('#ffffff', 1494, 965, 42, 59)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// The darker silver shutters stay unlit. Only occupied, linen-backed panes
// and painted festoons catch the evening glow. A little of the tall, white
// superstructure still reads above the mist out at sea.
export function coastalPaint(base: T.MeshLambertMaterial) {
  const material = base.clone()
  const summer = { value: new T.Vector2() }
  material.map = typeof document === 'undefined' ? null : paint()
  material.onBeforeCompile = function (shader, renderer) {
    base.onBeforeCompile.call(this, shader, renderer)
    shader.uniforms.summer = summer
    shader.fragmentShader =
      'uniform vec2 summer;\n' +
      shader.fragmentShader
        .replace(
          '#include <opaque_fragment>',
          `
        #ifdef USE_MAP
          vec2 pos=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1536.,1024.);
          if(weather.z>.028&&weather.z<.04){
            vec2 tile=weather.xy*vec2(1.09,1.19);
            vec2 cell=abs(fract(tile)-.5);
            float edge=max(cell.x,cell.y);
            float seam=smoothstep(.454,.481,edge)*(1.-smoothstep(.021,.161,fwidth(edge)));
            float shade=dot(floor(tile),vec2(.31,.67));
            outgoingLight*=.92+.08*sin(shade)-.42*seam;
          }
          // Moving pools from the four stage lanterns at the Ring.
          if(weather.z>.041&&weather.z<.065&&weather.x>1009.&&weather.x<1027.&&weather.y>771.&&weather.y<789.){
            vec2 floorPos=weather.xy-vec2(1018.,780.);
            vec2 turn=vec2(sin(summer.x*.78),cos(summer.x*.78));
            vec2 ray=vec2(dot(turn,floorPos),dot(vec2(-turn.y,turn.x),floorPos));
            vec2 pool=abs(ray)-vec2(4.21,2.88);
            float lamp=1.-smoothstep(.2,2.74,length(pool));
            vec3 tint=mix(vec3(.051,.238,.415),vec3(.633,.081,.052),smoothstep(-2.,2.,ray.x*ray.y));
            outgoingLight+=tint*lamp*(.086+.885*summer.y);
          }else if(pos.x<320.&&pos.y>704.&&pos.y<902.&&weather.z<1.6){
            // A band of green-black fouling below a broken salt line.
            // Reuse the plaster flecks and steel bump already sampled.
            float h=weather.z+.16*(pit-.95)+.56*(wash-.68);
            float wet=1.-smoothstep(.59,.96,h);
            float salt=smoothstep(.57,.74,h)*(1.-smoothstep(.79,.94,h));
            outgoingLight=mix(outgoingLight,outgoingLight.zyx*vec3(.69,.94,.33)+vec3(.006,.009,.006)*pit,wet*.773);
            outgoingLight+=salt*(.35+.46*pit)*(outgoingLight*.56+vec3(.027,.024,.021));
          }else if(pos.x>256.&&pos.x<512.&&pos.y>448.&&pos.y<704.) {
            outgoingLight+=sampledDiffuseColor.rgb*vec3(1.,.66,.35)*(.06+summer.y*1.52);
          }else if(pos.y<192.){
            outgoingLight+=sampledDiffuseColor.rgb*(.18+summer.y*.78);
          }else if((pos.y<256.&&pos.x<512.)||(pos.x<320.&&pos.y>902.&&pos.y<998.)||
                   (pos.x>512.&&pos.x<768.&&pos.y>256.&&pos.y<320.)||
                   (pos.y>320.&&pos.y<384.&&pos.x>768.&&pos.x<1024.)){
            // Lower lightboxes at the booking desks and radio studio.
            outgoingLight+=sampledDiffuseColor.rgb*(.052+summer.y*.51);
          }else if(pos.x>1494.&&pos.y>714.&&pos.y<956.){
            vec2 lightPos=vec2((weather.x-900.)*.155,(weather.z-3.42)*.264);
            float pool=1.-smoothstep(.15,1.35,length(lightPos));
            outgoingLight+=diffuseColor.rgb*vec3(.52,.46,.39)*pool*summer.y;
          }else if(weather.z>.049&&weather.z<.051&&weather.x>891.&&weather.x<909.&&weather.y>1029.&&weather.y<1039.){
            vec2 spot=(weather.xy-vec2(900.,1034.))*vec2(.17,.272);
            outgoingLight+=vec3(.127,.068,.035)*(1.-smoothstep(.07,1.16,length(spot)))*summer.y;
          }
        #endif
        #include <opaque_fragment>`
        )
        .replace(
          '#include <fog_fragment>',
          `
        #if defined(USE_FOG) && !defined(FOG_EXP2)
          float depth=mix(vFogDepth,.645*vFogDepth,smoothstep(1.,15.,weather.z));
          float veil=max(smoothstep(fogNear,fogFar,depth),smoothstep(336.,422.,vFogDepth));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,veil);
        #else
          #include <fog_fragment>
        #endif`
        )
  }
  return { material, summer }
}

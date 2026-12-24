import { atlasInk } from '../../render/ink.ts'
import * as T from 'three'
import { random, type Tile } from '../atlas.ts'
import { paintFronts } from './shopfronts.ts'
import { apartmentGlass } from './room-windows.ts'

// A separate half-resolution sheet for dressed stone, carved bands, bronze
// shop doors and individual casements. UVs use the city's 4096-unit grid.
export const detail = (i: number): Tile => [(i % 8) * 512, Math.floor(i / 8) * (4096 / 6), 512, 4096 / 6]
export const ashlar = detail(10),
  marble = detail(11),
  relief = detail(12),
  lattice = detail(13)
export const emblem = detail(14),
  rose = detail(15)
export const bronze = detail(8),
  entrance = detail(9)
export const headline = detail(16),
  handbill = detail(17),
  transit = detail(18)
export const victorie = detail(19),
  vintage = detail(20),
  ironwork = detail(21)
export const season = (i: number) => detail(22 + (i % 3))
export const runoff = detail(44),
  spandrel = detail(45),
  timetable = detail(46)
export const tickets = detail(25),
  typeCase = detail(26),
  rod = detail(27),
  awning = detail(28),
  linen = detail(29),
  hotelGlass = detail(30)

// Slice the distant hotel sign across the same arc as its metal letters.
export const crownStrip = (i: number): Tile => [7 * 512 + i * 64 - 2.5, (5 * 4096) / 6, 69, (64 * 4096) / 1536]

type Brush = CanvasRenderingContext2D
function star(c: Brush, x: number, y: number, r: number) {
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      d = i % 2 ? r * 0.41 : r
    c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d)
  }
  c.fill()
}

function stamps(c: Brush, i: number) {
  const rand = random(1960 + i * 662)
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const text = (s: string, y: number, pixels: number, color: string, w = 238) => {
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 ' + pixels + 'px "Barlow Condensed",sans-serif'
    c.fillText(s, 128, y, w)
  }
  const line = (x: number, y: number, u: number, v: number, tint: string, width: number) => {
    c.beginPath()
    c.strokeStyle = tint
    c.lineWidth = width
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  const disc = (x: number, y: number, r: number, tint: string) => {
    c.fillStyle = tint
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  if (i < 10) {
    const door = i >= 8,
      modern = i >= 4 && i !== 8,
      lit = i === 2 || i === 6 || i === 7 || i === 9
    rect('#191919', 0, 0, 256, 256)
    const frame = modern ? '#80745e' : '#614734'
    rect(frame, 7, 5, 242, 248)
    rect('#292425', 11, 9, 234, 242)
    const sky = c.createLinearGradient(0, 0, 0, 256)
    sky.addColorStop(0, lit ? '#ffcd79' : modern ? '#3b5861' : '#202f34')
    sky.addColorStop(0.54, lit ? '#e4ad64' : modern ? '#2d4047' : '#394649')
    sky.addColorStop(1, lit ? '#906338' : '#141c20')
    c.fillStyle = sky
    c.fillRect(15, 13, 226, 228)
    if (i === 1 || i === 2 || i === 5 || i === 6) {
      for (let j = 0; j < 20; j++) {
        const w = i === 1 || i === 6 ? 11 : 3.26
        for (const s of [-1, 1]) {
          const tint = j % 2 === 0 ? '#eadfc57a' : '#d9c4a43d'
          rect(tint, s === 1 ? 15 + j * w : 241 - (j + 1) * w, 21, w, 205)
          rect('#3325182e', s === 1 ? 15 + j * w : 241 - (j + 1) * w, 21, 1, 205)
        }
      }
    }
    if (lit) {
      rect('#fff6b8', 65, 41, 108, 5)
      rect('#392c2988', 20, 195, 191, 35)
      for (let j = 0; j < 7; j++) rect('#261d1866', 32 + rand() * 152, 163 + rand() * 26, 7 + rand() * 9, 30)
    }
    if (i === 3 || i === 7) {
      const n = i === 7 ? 4 : 11
      for (let j = 0; j < n; j++) {
        rect('#cbb49792', 16, 13 + j * 10, 225, 8)
        rect('#27231f97', 17, 12 + j * 10, 223, 2)
      }
    }
    for (let j = 0; j < 3; j++) {
      const x = 34 + rand() * 117
      line(x, 17, x - 26, 236, '#d7e8d70a', 32)
    }
    if (door) {
      for (const x of [15, 130]) {
        rect(frame, x, 14, 9, 226)
        rect(frame, x, 56, 110, 10)
        rect('#dba058', x, 60, 107, 2)
        rect(frame, x, 195, 110, 37)
        rect('#806947', x + 9, 199, 89, 29)
        rect('#483525', x + 12, 201, 83, 24)
      }
      rect('#45392e', 119, 57, 20, 190)
      for (const x of [109, 147]) {
        rect('#eab86e', x, 122, 4, 43)
        disc(x + 2, 124, 3.8, '#efd68e')
        disc(x + 2, 162, 3.8, '#efd68e')
      }
    } else {
      for (const x of modern ? [126] : [79, 174]) {
        rect('#231d19', x - 3, 10, 8, 232)
        rect(modern ? '#b59868' : '#946e47', x + 2, 14, 2, 226)
      }
      if (!modern)
        for (const y of [63, 155]) {
          rect('#1a1b1b', 10, y, 236, 6)
          rect('#a88e6e', 13, y + 1, 231, 1)
        }
    }
    rect('#c2b190', 9, 241, 239, 5)
    rect('#251c1961', 3, 4, 249, 11)
  } else if (i === 10 || i === 11) {
    rect(i === 11 ? '#ba8b7b' : '#ede7dc', 0, 0, 256, 256)
    const h = i === 11 ? 64 : 31
    for (let j = 0; j <= 8; j++) {
      rect('#362e2f42', 0, j * h, 256, 2)
      rect('#ffffff54', 0, j * h + 2, 256, 1)
      for (const x of j % 2 ? [64, 192] : [1, 128]) rect('#3d312f32', x, j * h, 1, h)
    }
    if (i === 11)
      for (let k = 0; k < 57; k++) {
        const x = rand() * 256,
          y = rand() * 256
        line(x, y, x + 13 + rand() * 40, y + 6 + rand() * 15, '#5433282b', rand() * 2)
      }
  } else if (i === 12 || i === 13 || i === 21) {
    rect(i === 21 ? '#252728' : '#79593d', 0, 0, 256, 256)
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 4; col++) {
        const x = 32 + col * 64,
          y = row * 64 + 32
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4,
            b = a + Math.PI / 4
          const r = i === 13 ? 31 : k % 2 ? 34 : 16
          const outer = i === 13 ? 31 : k % 2 ? 16 : 34
          const u = x + r * Math.sin(a),
            v = y + r * Math.cos(a)
          line(u, v, x + outer * Math.sin(b), y + outer * Math.cos(b), i === 21 ? '#c29762' : '#ead4ad', 4)
          line(u, v, x, y, i === 21 ? '#755637' : '#c09566', 2)
        }
        disc(x, y, 5, '#e1c798')
      }
    for (const y of [2, 249]) rect('#ddc49e', 0, y, 256, 5)
  } else if (i === 14 || i === 15) {
    rect(i === 14 ? '#944130' : '#ad835d', 0, 0, 256, 256)
    for (const [radius, ink] of [
      [120, '#5e3f2a'],
      [116, '#e3bf84'],
      [111, '#ae8057'],
      [103, '#f3d9aa'],
      [99, '#6c4930'],
    ] as const)
      disc(128, 128, radius, ink)
    for (let j = 0; j < 36; j++) {
      const a = (j * Math.PI) / 18
      disc(128 + Math.sin(a) * 87, 128 + Math.cos(a) * 87, 5, '#e9c788')
      line(
        128 + Math.sin(a) * 53,
        128 + Math.cos(a) * 53,
        128 + Math.sin(a) * 77,
        128 + Math.cos(a) * 77,
        '#d7ae69',
        3
      )
    }
    disc(128, 128, 63, '#d8ae6d')
    disc(128, 128, 59, i === 14 ? '#862514' : '#816043')
    if (i === 14) {
      c.fillStyle = '#ffda91'
      star(c, 128, 128, 54)
    } else {
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4
        disc(128 + 31 * Math.sin(a), 128 + 31 * Math.cos(a), 15, '#ebc781')
      }
      disc(128, 128, 19, '#ffdea2')
    }
  } else if (i === 16 || i === 17) {
    rect('#e7dcb9', 0, 0, 256, 256)
    text(i === 16 ? 'SCÎNTEIA' : 'INFORMAȚIA', 33, 46, i === 16 ? '#8f261e' : '#282b36')
    text(i === 16 ? 'PROLETARI DIN TOATE ȚĂRILE, UNIȚI-VĂ!' : 'BUCUREȘTIULUI', 59, 12, '#201e18')
    rect('#3d342d', 8, 69, 240, 3)
    text(i === 16 ? 'UN NOU PLAN' : 'TRAFIC DE IARNĂ', 92, 28, '#221b19')
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 31; k++) rect('#635942', 11 + 59 * j, 113 + k * 4, 35 + rand() * 18, 1.88)
    rect('#9e896e', 10, 113, 111, 55)
    for (let j = 0; j < 11; j++) rect('#594c40', 14 + j * 9, 132, 5, 32)
  } else if (i === 18) {
    rect('#1e4c69', 0, 0, 256, 256)
    rect('#ead6ac', 12, 12, 232, 232)
    rect('#17405a', 19, 19, 218, 218)
    text('I.T.B.', 83, 66, '#ffdc80')
    text('STAȚIE', 162, 62, '#e9decc')
    text('AUTOBUZ', 206, 30, '#d9e3df')
  } else if (i === 19) {
    rect('#ac8966', 0, 0, 256, 256)
    for (let j = 0; j < 47; j++) {
      const t = j / 46
      line(52 + t * 127, 116 + Math.sin(t * 5) * 32, 10 + t * 222, 32 + Math.sin(t * 5) * 20, '#ebcc99', 4)
      line(52 + t * 127, 130 + Math.sin(t * 5) * 32, 31 + t * 182, 234 - Math.sin(t * 3) * 38, '#d5af80', 3)
    }
    disc(137, 61, 21, '#ebcc99')
    line(130, 83, 114, 197, '#e1ba86', 29)
  } else if (i === 20) {
    rect('#202c35', 0, 0, 256, 256)
    for (let j = 0; j < 11; j++)
      for (let k = 0; k < 7; k++) {
        const colors = ['#c37a48', '#788a7b', '#f2d293', '#80322a', '#b79c72', '#acbfc0']
        rect(colors[Math.floor(rand() * colors.length)], 11 + 22 * j, 37 * k + 10, 19, 25)
        rect('#ede4cc', 10 + 22 * j, 37 * k + 16, 20, 4)
      }
    for (let k = 0; k < 7; k++) rect('#8d795e', 0, 37 * k + 34, 256, 4)
    for (let j = 0; j < 3; j++) rect('#a6babb48', 22 + 79 * j, 0, 32, 256)
  } else if (i >= 22 && i <= 24) {
    const paper = ['#dcba7b', '#f2dabe', '#b8beaf'][i - 22],
      ink = ['#291a1b', '#8b2928', '#143841'][i - 22]
    rect(ink, 0, 0, 256, 256)
    rect(paper, 6, 6, 244, 244)
    text('TEATRUL NAȚIONAL', 24, 23, ink, 218)
    text('I. L. CARAGIALE    •    BUCUREȘTI', 42, 11, ink)
    const n = i - 22
    const tit = ['O SCRISOARE', 'D-ALE', 'APUS'][n]
    text(tit, 75, n === 0 ? 36 : 48, ink, 223)
    text(['PIERDUTĂ', 'CARNAVALULUI', 'DE SOARE'][n], 108, n === 0 ? 35 : 30, ink, 212)
    if (i === 22) {
      rect('#8c382a', 39, 138, 178, 81)
      line(37, 139, 128, 194, paper, 4)
      line(128, 194, 217, 139, paper, 4)
      disc(128, 191, 18, ink)
      text('O', 190, 22, paper)
      text('I. L. CARAGIALE', 233, 17, ink)
    } else if (i === 23) {
      for (const x of [65, 181]) {
        disc(x, 173, 46, ink)
        disc(x, 169, 32, paper)
        disc(x - 12, 166, 8, ink)
        disc(x + 14, 166, 8, ink)
        line(x - 9, 189, x + 12, 186, ink, 4)
      }
      text('I. L. CARAGIALE', 233, 17, ink)
    } else {
      disc(137, 166, 39, '#b93822')
      for (let k = 0; k < 8; k++) line(34, 216 - k * 3, 222, 204 - k * 2, ink, 2)
      text('B. ȘT. DELAVRANCEA', 233, 17, ink)
    }
  } else if (i === 25 || i === 26) {
    rect(i === 25 ? '#55241c' : '#d6b668', 0, 0, 256, 256)
    const ink = i === 25 ? '#eed598' : '#321c22'
    text(i === 25 ? 'CASA DE' : 'RECEPȚIE', 51, 44, ink)
    text(i === 25 ? 'BILETE' : 'HOTEL', 116, 51, ink)
    rect(ink, 25, 156, 206, 3)
    text(i === 25 ? '10–19' : '★ ★ ★ ★ ★', 189, 32, ink)
    text(i === 25 ? 'LUNI ÎNCHIS' : 'INTER-CONTINENTAL', 228, 16, ink)
  } else if (i === 27) {
    rect('#774c3e', 0, 0, 256, 256)
    for (let i = 0; i < 8; i++) {
      rect(i % 3 ? '#996349' : '#845341', i * 32, 0, 31, 256)
      rect('#b88064', i * 32, 0, 3, 256)
      rect('#302927', i * 32 + 29, 0, 2, 256)
      for (let j = 0; j < 7; j++) rect('#55302c', i * 32, j * 38 + 6, 32, 2.4)
    }
  } else if (i === 28 || i === 29) {
    rect('#e4d7b8', 0, 0, 256, 256)
    for (let i = 0; i < 8; i++) {
      rect('#ac5140', i * 32, 0, 15, 256)
      rect('#eac283', i * 32, 0, 2, 256)
      rect('#735954', i * 32 + 14, 0, 2, 256)
    }
    if (i === 29)
      for (let k = 0; k < 8; k++) {
        rect('#1f40557a', 0, k * 32, 256, 12)
        rect('#e4cf7a', 0, k * 32 + 18, 256, 2)
      }
  } else if (i === 30) {
    rect('#243c48', 0, 0, 256, 256)
    for (let j = 0; j < 5; j++) {
      rect('#5f8185', j * 52 + 3, 4, 43, 246)
      for (let k = 0; k < 4; k++) rect('#36515a', j * 52 + 4, 18 + k * 55, 41, 48)
      rect('#b4b2a1', j * 52, 0, 3, 256)
    }
    for (let j = 0; j < 5; j++) rect('#6f746a', 0, j * 54, 255, 1.9)
    line(92, 5, 170, 248, '#d7e8d722', 87)
  } else if (i >= 31 && i <= 36) {
    // At street height, the vitrines hold different goods, behind the
    // same uneven bronze frames and a ribbon of reflected winter light.
    rect('#38322d', 0, 0, 256, 256)
    const sky = c.createLinearGradient(0, 0, 0, 256)
    sky.addColorStop(0, ['#543d29', '#604830', '#48584c', '#504149', '#475860', '#332b23'][i - 31])
    sky.addColorStop(0.83, i % 2 ? '#8f6341' : '#9d8760')
    sky.addColorStop(1, '#352b27')
    c.fillStyle = sky
    c.fillRect(4, 4, 248, 248)
    rect('#f1cf8a', 37, 12, 181, 4)
    if (i === 31 || i === 32) {
      for (const x of [68, 182]) {
        c.fillStyle = i === 31 ? (x > 100 ? '#ad5339' : '#8d9058') : x > 100 ? '#463947' : '#335b64'
        c.beginPath()
        for (const [u, v] of [
          [-12, 32],
          [-42, 49],
          [-49, 128],
          [-31, 133],
          [-23, 106],
          [-39, 182],
          [40, 182],
          [23, 106],
          [33, 133],
          [51, 125],
          [39, 49],
          [11, 32],
        ])
          c.lineTo(x + u, v)
        c.fill()
        disc(x, 36, 13, '#c7af8e')
        disc(x, 27, 17, '#ad9278')
        line(x, 57, x, 177, '#453126', 2)
        for (let j = 0; j < 4; j++) disc(x + 5, 73 + j * 13, 1.8, '#ceaf61')
        rect('#c2a887', x - 11, 181, 22, 32)
      }
    } else if (i === 33) {
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 8; k++) {
          const x = 15 + 29 * k,
            y = 58 + j * 54
          rect(k % 3 ? '#d3c9b8' : '#7f7851', x, y, 21, 32)
          rect('#705f44', x, y + 11, 21, 4)
          rect('#351d17', x - 5, y + 32, 29, 6)
        }
      rect('#f7dfb3', 79, 33, 96, 98)
      rect('#892f24', 111, 42, 34, 81)
      rect('#892f24', 89, 65, 78, 34)
    } else if (i === 34) {
      for (let j = 0; j < 3; j++) {
        const x = 16 + j * 78
        rect('#362e2b', x, 73, 71, 63)
        rect('#8fa099', x + 6, 79, 51, 48)
        disc(x + 64, 94, 4, '#ccaf7b')
        for (const u of [-1, 1]) line(x + 37, 73, x + 37 + u * 24, 42, '#51311d', 2)
        rect('#3a251f', x, 153, 67, 36)
        rect('#bc9c69', x + 13, 165, 44, 8)
      }
    } else if (i === 35) {
      const jackets = ['#aa6449', '#504940', '#687465', '#9c9885', '#a0704a', '#94614e', '#394355', '#ddd3b1']
      for (let j = 0; j < 3; j++) {
        const y = 77 + j * 58
        rect('#211d1a', 7, y - 42, 242, 48)
        rect('#775e41', 7, y + 1, 242, 6)
        rect('#dfaf62', 7, y + 1, 242, 1.3)
        let x = 9
        while (x < 238) {
          const h = 21 + rand() * 22,
            w = 4 + rand() * 6
          const color = jackets[Math.floor(rand() * jackets.length)]
          rect(color, x, y - h, w, h)
          rect('#e7c89296', x, y - h + 3, w, 2)
          if (rand() < 0.4) rect('#231a18b0', x + 2, y - h + 9, 1, h - 13)
          x += w + 0.8
        }
      }
      for (const x of [19, 188]) {
        rect('#876043', x, 104, 43, 59)
        rect('#d7c48e', x + 4, 108, 36, 51)
        rect('#423123', x + 9, 114, 26, 2)
        disc(x + 22, 139, 11, x > 30 ? '#465960' : '#98352c')
        rect('#dac8ac', x - 6, 165, 50, 5)
      }
    } else {
      for (const x of [54, 127, 201]) {
        line(x, 12, x, 62, '#312a20', 3)
        disc(x, 66, 21, '#ffd484')
        rect('#c19b6b', x - 26, 130, 52, 67)
        rect('#9c533e', x - 23, 137, 46, 53)
        rect('#ecc18a', x - 37, 167, 74, 7)
      }
    }
    rect('#643d28', 3, 213, 250, 24)
    line(107, 5, 44, 246, '#b1d0d41e', 59)
    for (const x of [4, 125, 249]) rect('#75634a', x, 0, 4, 256)
  } else if (i === 37 || i === 38) {
    const fg = i === 37 ? '#2d4d61' : '#703126'
    rect('#d9c79d', 0, 0, 256, 256)
    rect(fg, 8, 7, 240, 73)
    text(i === 37 ? 'I.T.B.' : 'BILETE', 43, 56, '#e6d9bb')
    for (let k = 0; k < 7; k++) {
      rect(fg, 24, 90 + 22 * k, 3, 18)
      disc(25, 94 + k * 22, 5, fg)
      rect(fg, 38, 92 + k * 22, 39 + rand() * 71, 4)
      rect('#594b39', 143, 92 + k * 22, 31 + rand() * 26, 3)
      rect('#594b39', 209, 92 + k * 22, 29, 3)
    }
  } else if (i === 39 || i === 40 || i === 41) {
    const base = i === 39 ? '#80271e' : i === 40 ? '#963c25' : '#23525c'
    rect(base, 0, 0, 256, 256)
    rect('#ebcf9b', 7, 7, 242, 242)
    rect(base, 11, 11, 234, 234)
    text(i === 39 ? 'MUNCA' : i === 40 ? 'CITITORI' : 'MĂRȚIȘOR', 43, 39, '#ffe091', 211)
    text(i === 39 ? 'E ONOARE' : i === 40 ? 'LA CARTE' : 'FESTIVAL', 81, 31, '#f1dfbf', 197)
    for (let j = 0; j < 12; j++) {
      const x = 25 + j * 17
      rect(j % 2 ? '#c7934b' : '#dfc27e', x, 131 + Math.sin(j * 0.7) * 22, 17, 79 - Math.sin(j * 0.7) * 22)
    }
    if (i !== 41) {
      c.fillStyle = base
      star(c, 128, 169, 41)
    } else disc(128, 168, 34, '#c45438')
    text(i === 39 ? 'BUCUREȘTI' : i === 40 ? 'LIBRĂRIE' : 'SALA PALATULUI', 228, 15, '#feebc1')
  } else if (i === 42 || i === 43) {
    rect(i === 42 ? '#c85827' : '#2e555e', 0, 0, 256, 256)
    disc(128, 123, 111, '#eed5a6')
    disc(128, 123, 88, i === 42 ? '#dd7831' : '#934e35')
    text(i === 42 ? 'CICO' : 'CAFEA', 123, 62, '#fae3b4', 207)
    text(i === 42 ? 'RĂCORITOR' : 'NATURALĂ', 169, 19, '#ffdea3')
  } else if (i === 44 || i === 45) {
    // Weathering collects beneath joints and on exposed drip edges.
    // These are multiplicative textures, shared by many paint colours.
    const film = c.createLinearGradient(0, 0, 0, 256)
    film.addColorStop(0, '#908475')
    film.addColorStop(0.09, '#dbd5c9')
    film.addColorStop(0.52, '#f7f6ec')
    film.addColorStop(0.92, '#e5e3d8')
    film.addColorStop(1, '#bcb8ae')
    c.fillStyle = film
    c.fillRect(0, 0, 256, 256)
    for (let k = 0; k < 13; k++) {
      const x = rand() * 256,
        y = rand() * 33,
        h = 30 + rand() * 186
      const trace = c.createLinearGradient(0, y, 0, y + h)
      trace.addColorStop(0, '#4e402d26')
      trace.addColorStop(0.42, '#6956391e')
      trace.addColorStop(1, '#816c5000')
      c.fillStyle = trace
      for (let j = 0; j < 8; j++)
        c.fillRect(x + rand() * 16, y + rand() * 4, rand() * 4, Math.min(256, h + rand() * 14))
    }
    if (i === 45) {
      for (const x of [1, 128, 255]) {
        rect('#32323067', x, 0, 2, 256)
        rect('#fffde382', x + 2, 0, 2, 256)
      }
      for (const y of [187, 207]) rect('#b0957582', 1, y, 255, 1.4)
    }
    for (let j = 0; j < 67; j++) {
      const x = rand() * 256,
        y = rand() > 0.42 ? rand() * 24 : 250 - rand() * 12
      rect(j % 2 ? '#a493817e' : '#f9f0e483', x, y, 3 + rand() * 5.6, 1 + rand() * 2.2)
    }
  } else if (i === 46) {
    const ink = '#762a1e'
    rect('#d7c49b', 0, 0, 256, 256)
    rect(ink, 6, 6, 244, 244)
    rect('#e3d6b1', 10, 10, 236, 236)
    text('O R A R', 50, 49, ink)
    rect(ink, 28, 82, 202, 3)
    text('LUNI – SÎMBĂTĂ', 109, 23, ink)
    text('8 – 19', 149, 44, ink)
    text('DUMINICĂ ÎNCHIS', 213, 21, ink)
    disc(128, 18, 4, '#63402d')
  } else if (i === 47) {
    c.clearRect(0, 0, 256, 256)
    text('INTERCONTINENTAL', 17, 25, '#ffc471', 241)
    text('BUCUREȘTI', 47, 28, '#ffc471', 171)
    paintFronts(c)
    return
  }
  for (let n = 0; n < 3400; n++) {
    rect(rand() > 0.36 ? '#22121111' : '#ffffef17', rand() * 256, rand() * 256, rand() * 2.2, 1.16)
  }
}

function atlas() {
  const page = document.createElement('canvas')
  page.width = 2048
  page.height = 1536
  const p = atlasInk(page)
  p.fillStyle = '#ffffff'
  p.fillRect(0, 0, page.width, page.height)
  for (let i = 0; i <= 47; i++) {
    p.save()
    p.translate(256 * (i % 8), 256 * Math.floor(i / 8))
    p.beginPath()
    p.rect(0, 0, 256, 256)
    p.clip()
    stamps(p, i)
    p.restore()
  }
  // Untextured geometry also samples the city's blank tile at 4032².
  // Leave enough neutral padding around it for the first mip levels.
  p.fillStyle = 'white'
  p.fillRect(2008, 1506, 40, 30)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Atlas panes share the city's stone and wet-surface shader. The light
// comes from the glass and cloth behind them, leaving frames, mullions
// and silhouettes dark. No bulbs or building-wide overlays are needed.
const windows = `
  #ifdef USE_MAP
    vec2 grid=vec2(vMapUv.x,1.-vMapUv.y)*vec2(8.,6.);
    float tile=floor(grid.x)+floor(grid.y)*8.;
    if(tile<10.||(tile>=30.&&tile<=36.)){
      vec2 uv=fract(grid);
      vec2 jamb=min(uv,1.-uv);
      float openPane=smoothstep(.038,.081,min(jamb.x,jamb.y));
      vec3 paper=sampledDiffuseColor.rgb;
      float behind=smoothstep(.038,.194,paper.g);
      float broad=sin(weather.x*.173+weather.z*.284+evening.y);
      float warmth=.82+.17*broad;
      vec3 lightFilm=vec3(0.);
      if(tile==2.||tile==6.||tile==7.||tile==9.){
        lightFilm=paper*vec3(1.11,.78,.42)*warmth*(.23+1.24*evening.x);
      }else if(tile==1.||tile==5.){
        // A little cool movement behind the drawn curtains during TV hours.
        float screen=(.69+.22*sin(gusts*4.32+broad)+.08*sin(gusts*10.79));
        float lace=evening.z*screen*smoothstep(.04,.73,broad);
        lightFilm=paper*(vec3(.16,.18,.194)*evening.x+vec3(.48,.73,1.04)*lace);
      }else if(tile==30.){
        // Hotel and theatre curtain walls catch the row of room lights.
        vec2 bay=fract(uv*vec2(5.,4.69));
        float edge=min(min(bay.x,1.-bay.x),min(bay.y,1.-bay.y));
        float bank=smoothstep(.12,.67,broad+.29*cos(weather.z*.92));
        lightFilm=vec3(.46,.29,.118)*bank*evening.x*smoothstep(.048,.15,edge);
      }else if(tile>=31.){
        lightFilm=paper*vec3(1.13,.91,.64)*(.16+1.04*evening.x);
      }
      outgoingLight+=lightFilm*openPane*behind;
      // Old panes are never quite flat, so each shows its own piece of sky.
      vec2 sash=floor(uv*vec2(2.,1.));
      vec3 bow=vec3(sin(weather.z*3.1+sash.x*4.),cos(weather.x*2.7+weather.z),sin(weather.x*4.3+sash.x))*.03;
      vec3 toEye=normalize(cameraPosition-vec3(place.x,weather.z,place.y));
      vec3 skin_=normalize(facing+bow);
      float graze=pow(1.-clamp(dot(skin_,toEye),0.,1.),4.);
      outgoingLight+=mirrored(reflect(-toEye,skin_))*(.15+.75*graze)*openPane*airTint.w;
    }
  #endif
`

// The tops of the taller buildings rise through the low autumn haze.
// Keep the road and ground-floor lighting on the same fog as the street.
// The upper layer disappears before the 480 m sky shell.
export const skylineLimit = 458
const skylineFog = `
  #if defined(USE_FOG) && !defined(FOG_EXP2)
    float reach = mix(fogFar, ${skylineLimit}., smoothstep(7., 71., weather.z));
    gl_FragColor.rgb = inAir(gl_FragColor.rgb, vFogRay, 1., reach);
  #else
    #include <fog_fragment>
  #endif
`

export function monumentMaterial(city: T.Material) {
  const mat = city.clone() as T.MeshLambertMaterial
  const evening = new T.Vector4(0, 0, 0, 1)
  mat.onBeforeCompile = function (shader, renderer) {
    city.onBeforeCompile.call(this, shader, renderer)
    shader.uniforms.evening = { value: evening }
    shader.fragmentShader =
      'uniform vec4 evening;\n' +
      shader.fragmentShader
        .replace('#include <opaque_fragment>', windows + '\n#include <opaque_fragment>')
        .replace('#include <fog_fragment>', skylineFog)
  }
  mat.map = typeof document === 'undefined' ? null : atlas()
  return { material: mat, evening, apartments: apartmentGlass(mat.map, evening, skylineFog) }
}

import { art } from './art.ts'
import { type Press, ruby, blue, paper, sea, sky, coal, cream, gold } from './press.ts'

function topography(q: Press) {
  const { p, label, line, circle, poly, rect, tile } = q
  tile(art.route, '#e1d3a3', (w, h) => {
    // Contours wrap around three ridges. Reversing the curves around the
    // river leaves the pale pass readable behind the traced switchbacks.
    rect('#b9be8d', 0, 0, w, h)
    poly('#d5d097', 0, 351, 3, 226, 133, 126, 185, 170, 269, 41, 437, 68, 461, 190, 420, 342, 83, 381)
    for (let j = 0; j < 20; j++) {
      p.beginPath()
      for (let x = -10; x < 539; x += 3) {
        const y =
          26 +
          j * 17 +
          18 * Math.sin(x * 0.021 + j * 0.13) +
          9 * Math.sin(x * 0.054 - j * 0.29) +
          17 * Math.cos(x * 0.041 + j * 0.22)
        p.lineTo(x, y)
      }
      p.lineWidth = j % 5 ? 0.84 : 1.75
      p.strokeStyle = '#8c724c77'
      p.stroke()
    }
    const trail = [
      342, 52, 312, 87, 336, 127, 254, 144, 321, 153, 227, 169, 299, 178, 213, 198, 271, 211, 196, 230, 164, 258,
      123, 246, 79, 280, 123, 302,
    ]
    line(cream, 8, ...trail)
    line('#71342c', 3.3, ...trail)
    line('#458b91', 4, 169, 247, 193, 221, 224, 202, 228, 160, 301, 121, 282, 93, 323, 52)
    line(ruby, 2.1, 183, 231, 275, 133, 303, 88)
    poly(blue, 136, 212, 154, 214, 178, 236, 163, 250, 146, 238)
    p.setLineDash([6, 3])
    line(
      blue,
      3.8,
      56,
      89,
      105,
      117,
      166,
      117,
      175,
      169,
      169,
      231,
      123,
      271,
      176,
      302,
      325,
      293,
      408,
      235,
      458,
      258
    )
    p.setLineDash([])
    for (const [x, y] of [
      [342, 52],
      [303, 88],
      [183, 231],
      [123, 302],
    ]) {
      circle(x, y, 6, cream)
      circle(x, y, 4, ruby)
    }
    for (const [x, y] of [
      [105, 117],
      [166, 117],
      [175, 169],
      [123, 271],
      [176, 302],
      [325, 293],
      [408, 235],
      [458, 258],
    ]) {
      rect(cream, x - 5, y - 5, 10, 10)
      rect(blue, x - 1.6, y - 5, 3.2, 10)
    }
    const labels: [string, number, number, number][] = [
      ['CÎRȚIȘOARA', 401, 57, 100],
      ['BÎLEA CASCADĂ', 392, 94, 142],
      ['BÎLEA LAC', 91, 211, 94],
      ['CABANA CAPRA', 66, 319, 113],
      ['ȘAUA CAPREI', 237, 273, 102],
      ['VÎNĂTOAREA LUI BUTEANU', 380, 252, 174],
    ]
    for (const [msg, x, y, w] of labels) {
      rect('#f7e6bcdd', x - w / 2 - 3, y - 10, w + 6, 20)
      label(msg, x, y, w, 16, coal)
    }
    rect(sea, 0, 0, w, 37)
    label('MUNȚII FĂGĂRAȘ   •   TRASEE TURISTICE', w / 2, 19, w - 35, 24, cream)
    rect(cream, 8, 338, w - 16, 38)
    for (const [i, t] of ['ȘOSEA', 'TELECABINĂ', 'MARCAJ', 'REFUGIU'].entries()) {
      const x = 20 + i * 119
      line([coal, ruby, blue, sea][i], 4, x, 357, x + 25, 357)
      label(t, x + 71, 357, 81, 15, coal)
    }
    line(coal, 2, 47, 63, 47, 106)
    poly(coal, 39, 73, 47, 58, 56, 73)
    label('N', 47, 50, 16, 16, coal)
  })
  tile(art.rescuePlan, cream, (w, h) => {
    rect(ruby, 8, 8, w - 16, 58)
    label('SALVAMONT', 128, 37, 206, 35, cream)
    // A red signal cartridge and the patrol's equipment list.
    circle(129, 125, 39, paper)
    line(ruby, 16, 119, 150, 144, 104)
    line(coal, 9, 108, 159, 130, 171)
    line(ruby, 7, 111, 161, 143, 105)
    for (const j of [-2, -1, 0, 1, 2]) line(ruby, 3, 156, 97, 163 + 5 * j, 83 + j * 3)
    label('ECHIPAMENT', 128, 193, 214, 22, ruby)
    const words = ['Rachete de semnalizare', 'Stație de radio', 'Targă Akia']
    for (const [j, t] of words.entries()) label(t, 128, 222 + j * 28, w - 38, 19, coal, '700')
    rect(ruby, 20, h - 22, w - 40, 4)
  })
}

function meters(q: Press) {
  const { p, label, line, circle, poly, rect, tile, gradient } = q
  function gauge(x: number, y: number, r: number, k: number, unit = k % 2 ? 'kV' : 'MW') {
    circle(x, y, r, coal)
    circle(x, y, r * 0.896, '#958a72')
    circle(x, y, r * 0.836, cream)
    for (let i = 0; i < 17; i++) {
      const a = (i / 16) * 3.67 - 1.832
      const inner = (i % 4 ? 0.668 : 0.554) * r
      line(
        i > 12 ? ruby : coal,
        Math.max(1, r * 0.029),
        x + Math.sin(a) * inner,
        y - Math.cos(a) * inner,
        x + Math.sin(a) * r * 0.77,
        y - Math.cos(a) * r * 0.77
      )
    }
    const a = 1.48 * Math.sin(k * 1.72 - 0.88)
    line(ruby, 0.041 * r, x, y + 0.18 * r, x + 0.677 * r * Math.sin(a), y - 0.689 * r * Math.cos(a))
    circle(x, y + 0.176 * r, 0.086 * r, coal)
    label(unit, x, y + 0.471 * r, r * 0.727, r * 0.24, coal)
  }
  tile(art.hydraulic, coal, () => gauge(40, 40, 39, 2))
  tile(art.pressure, coal, () => gauge(40, 40, 39, 1, 'bar'))
  tile(art.tuning, coal, () => gauge(40, 40, 39, 0, 'MHz'))
  tile(art.dial, coal, () => {
    p.save()
    p.scale(0.5, 0.5)
    circle(80, 80, 74, '#b7b2a1')
    circle(80, 80, 38, coal)
    circle(80, 80, 29, paper)
    for (let i = 0; i < 10; i++) {
      const a = 0.571 * i - 0.98
      circle(80 + Math.cos(a) * 55, 80 + Math.sin(a) * 55, 12.5, coal)
      label(i + '', 80 + Math.cos(a) * 55, 80 + Math.sin(a) * 55, 16, 16, cream)
    }
    label('109', 80, 80, 49, 21, coal)
    p.restore()
  })
  tile(art.circuits, '#778b7a', (w, h) => {
    rect(gradient(0, h, '#8e9b86', '#616e5f'), 0, 0, w, h)
    rect('#ded5b4', 4, 5, w - 8, 43)
    label('VIDRARU     •     SCHEMA SINOPTICĂ', 256, 27, 439, 25, coal)
    for (let j = 0; j < 4; j++) {
      const x = 65 + 127 * j
      line('#4a5b4b', 2, x - 62, 50, x - 62, 381)
      gauge(x - 27, 89, 27, j)
      gauge(x + 28, 89, 27, j + 4)
      line(coal, 4, x, 128, x, 217, x + 28, 217, x + 28, 249)
      line('#bbb99d', 2, x + 10, 128, x + 10, 207, x + 40, 207, x + 40, 249)
      line('#b62d21', 5, x - 69, 128, x + 69, 128)
      for (const y of [148, 195]) {
        rect(coal, x - 6, y - 5, 12, 10)
        line('#f8ebbb', 1.8, x - 3, y, x + 3, y)
      }
      circle(x, 171, 13, coal)
      circle(x, 171, 9, '#99b09b')
      label('G' + (j + 1), x, 171, 17, 11, coal)
      circle(x + 28, 249, 13, coal)
      circle(x + 28, 249, 9, '#e5af53')
      line(coal, 2, x + 28, 275, x + 28, 262, x + 28, 265)
      rect('#26332e', x - 46, 279, 93, 67)
      for (let r = 0; r < 3; r++)
        for (let v = 0; v < 5; v++) {
          circle(x - 34 + v * 17, 291 + r * 20, 6.6, '#7c826e')
          circle(x - 34 + v * 17, 291 + r * 20, 4.7, [ruby, gold, '#547857', '#37433a'][(j + v + r) % 4])
        }
      rect(paper, x - 27, 353, 56, 18)
      label('GR. ' + (j + 1), x, 362, 49, 14, coal)
    }
  })
  tile(art.clock, coal, () => {
    circle(80, 80, 76, cream)
    for (let j = 0; j < 12; j++) {
      const angle = (Math.PI * j) / 6
      label(String(j || 12), 80 + 56 * Math.sin(angle), 80 - 56 * Math.cos(angle), 27, 21, coal)
    }
    circle(80, 80, 5, ruby)
  })
  tile(art.pulse, '#344942', (w, h) => {
    for (let i = 0; i < 15; i++) line('#a1b29d', 1, 12 + i * 16, 17, 12 + i * 16, 143)
    for (let i = 0; i < 7; i++) line('#a1b29d', 1, 12, 20 + i * 20, 244, 20 + i * 20)
    const readout: number[] = []
    for (let j = 0; j < 63; j++)
      readout.push(12 + j * 3.7, 85 + 18 * Math.sin(j / 4 - 0.4) + 7 * Math.cos(j / 1.316))
    line('#f79d58', 3, ...readout)
  })
  // The R.S.R. tricolour before December 1989. Draw at atlas scale from
  // the heraldic description so even the small waving flags have a crest.
  tile(art.ensign, '#faca31', (w, h) => {
    rect('#1f4881', 0, 0, w / 3, h)
    rect('#b22b1e', (w * 2) / 3, 0, w / 3, h)
    circle(128, 81, 30, '#684620')
    circle(128, 81, 29, '#7dbce2')
    for (let i = 0; i < 13; i++) {
      const a = (i * Math.PI) / 12
      line('#fdd249', 1, 128, 78, 128 + 21 * Math.cos(a), 77 - 20 * Math.sin(a))
    }
    circle(128, 77, 11, '#ffd43b')
    poly('#b88a5b', 103, 79, 117, 73, 125, 78, 139, 70, 153, 79, 148, 91, 133, 98, 110, 93)
    poly('#32543d', 103, 87, 117, 79, 132, 88, 152, 77, 151, 92, 139, 100, 116, 100, 106, 94)
    for (let i = 0; i < 13; i++) {
      const x = 111 + 3.1 * i,
        y = 87 + 4.8 * Math.sin(i * 0.74)
      poly('#184337', x - 3, y, x, y - 9, x + 3, y)
    }
    poly('#589099', 109, 94, 119, 89, 145, 98, 132, 104)
    line('#231e1c', 1.8, 108, 93, 113, 65, 119, 93, 111, 77, 116, 77, 109, 87, 118, 87)
    line(coal, 2.4, 110, 66, 116, 66)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 24; j++) {
        const a = 0.27 + j * 0.117
        const x = 128 + s * Math.sin(a) * 26,
          y = 82 + Math.cos(a) * 27
        line('#845322', 4.4, x, y, x + s * 4, y - 5)
        line('#ffcf42', 3, x, y, x + s * 4, y - 5)
      }
    }
    line(blue, 6, 104, 96, 115, 103, 127, 107, 141, 103, 152, 96)
    line('#ffcf42', 5, 104, 94, 115, 101, 127, 105, 141, 101, 152, 94)
    line(ruby, 3, 104, 92, 115, 99, 127, 103, 141, 99, 152, 92)
    label('R.S. ROMÂNIA', 128, 104, 31, 4, coal)
    poly(ruby, 128, 46, 130, 52, 136, 52, 131, 56, 133, 62, 128, 58, 123, 62, 125, 56, 120, 52, 126, 52)
  })
  tile(art.badge, blue, () => {
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const width = 112 - i * 15
        rect(cream, 160 + s * 34, 42 + i * 19, s * width, 11)
      }
    circle(160, 88, 79, cream)
    circle(160, 88, 71, blue)
    circle(160, 88, 65, cream)
    circle(160, 88, 60, blue)
    label('A.C.R.', 160, 83, 111, 48, cream)
    poly(gold, 127, 115, 192, 115, 160, 128)
  })
}

function paperGoods(q: Press) {
  const { p, label, line, circle, rect, tile, rng, poly } = q
  tile(art.calendar, cream, (w, h) => {
    rect(ruby, 0, 0, w, 49)
    label('OCTOMBRIE  1989', w / 2, 25, w - 18, 29, cream)
    for (let i = 0; i < 7; i++) label('LMMJVSD'[i], 18 + 26 * i, 71, 18, 16, i === 6 ? ruby : coal)
    for (let j = 0; j < 31; j++) {
      const t = j + 6
      label(String(j + 1), 18 + (t % 7) * 26, 102 + Math.floor(t / 7) * 25, 21, 15, t % 7 === 6 ? ruby : coal)
    }
  })
  tile(art.paper, paper, (w, h) => {
    rect('#b9a784', 0, 0, w, h)
    for (const side of [0, 1]) {
      const x = side * 128
      rect(cream, x + 3, 4, 122, h - 9)
      label('REGISTRU  DE  TURĂ', x + 64, 24, 106, 13, coal)
      for (let i = 0; i < 12; i++) {
        const y = 45 + i * 11
        line('#7b9b9f', 0.7, x + 9, y, x + 121, y)
        if (i > 8) continue
        for (let l = 0; l < 3; l++) {
          const points: number[] = []
          for (let k = 0; k < 8; k++) points.push(x + 12 + l * 37 + 3 * k, y - rng() * 7)
          line('#354d62', 1, ...points)
        }
      }
      for (const u of [9, 42, 79, 121]) line('#617e8a', 0.84, x + u, 38, x + u, h - 21)
    }
    circle(82, 152, 14, '#98413893')
    circle(82, 152, 10, cream)
    label('A.C.R.', 82, 152, 22, 9, ruby)
  })
  tile(art.wall, '#596555', (w, h) => {
    for (let j = 0; j < 20; j++) for (let i = 0; i < 32; i++) circle(7 + i * 14, 7 + j * 16, 1.56, '#2c352d')
    for (let j = 0; j < 9; j++) {
      const x = j * 44 + 47,
        y = 54,
        k = 1 - j * 0.054
      line('#28342a', 17 * k, x + 3, y + 3, x + 3, y + 138 * k)
      line('#a0a9a0', 13 * k, x, y, x, y + 138 * k)
      line('#5f6b65', 6 * k, x, y + 34 * k, x, y + 106 * k)
      for (const z of [y, y + 138 * k]) {
        circle(x, z, 17 * k, '#acb5a7')
        circle(x, z, 10.5 * k, '#374c40')
      }
      poly('#374c40', x, y - 8 * k, x + 1, y - 22 * k, x + 19 * k, y - 14 * k, x + 7 * k, y)
    }
    for (let j = 0; j < 7; j++) {
      const x = 44 + j * 58
      rect(ironColor(j), x, 239, 17, 53)
      rect('#b2c2bf', x + 7, 200, 4, 40)
      rect('#303f3c', x + 2, 247, 3, 34)
    }
    rect('#322621', 14, 234, w - 28, 14)
    function ironColor(i: number) {
      return [ruby, gold, blue, '#976544'][i % 4]
    }
  })
}
export function instruments(q: Press) {
  topography(q)
  meters(q)
  paperGoods(q)
}

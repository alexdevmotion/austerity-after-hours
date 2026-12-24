import { atlasInk } from '../render/ink.ts'
import * as T from 'three'
import { random, type Tile } from './atlas.ts'
import { Batch } from './batch.ts'

// One enamel sheet for the beltway, depot, airfield and fairground. Keep
// the stripes and pictograms in the texture so lettering is legible even
// on a sign 100 m away, without introducing one material per storefront.
const plates = [
  ['BĂNEASA', '#124056', '#ffecb7', 'AEROGARĂ  •  SOSIRI'],
  ['UZINELE ROȘII', '#732922', '#ffd69a', 'SECTORUL  I   •   1948'],
  ['PORTUL LIBER', '#1e555e', '#e3efe2', 'DANA  09   •   SUD'],
  ['LUNA PARK', '#722039', '#ffdb68', 'PARC  DE  DISTRACȚII'],
  ['ZBORURI INTERNE', '#285161', '#f3e7d2', 'PLECĂRI   /   01'],
  ['AEROTAXI', '#cb581e', '#f9ebcd', 'BIROU DE INFORMAȚII'],
  ['HANGAR   02', '#213747', '#e6d6aa', 'ATELIER  •  REVIZII'],
  ['PUNCT DE CONTROL', '#82422e', '#ffdb95', 'POARTA  4'],
  ['LAMINOR   03', '#292e33', '#fc9c48', 'ACCES  PERSONAL'],
  ['DOUĂ SCHIMBURI', '#7a312b', '#fcf2d5', 'ACELEAȘI  SALARII'],
  ['VAMA', '#1c4641', '#fff1be', 'DECLARAȚII   •   24 H'],
  ['DEPOZIT  14', '#793d34', '#efe4c1', 'MĂRFURI  GENERALE'],
  ['BILETE', '#19616d', '#ffd767', 'UN LEU   •   O TURĂ'],
  ['ROATA MARE', '#82283b', '#ffeb91', 'PANORAMĂ  •  65 M'],
  ['CIRCUL DE STAT', '#773734', '#ffecac', 'ÎN  FIECARE  SEARĂ'],
  ['GOGOȘI', '#983447', '#fff3cd', 'CALDE  •  PROASPETE'],
  ['CENTRU', '#295942', '#efe7d9', 'BUCUREȘTI'],
  ['CENTURA', '#275176', '#fff1c8', 'INELUL   II'],
  ['MOTEL', '#7e3229', '#ffc791', 'BAR  •  RESTAURANT'],
  ['SERVICE AUTO', '#273c45', '#d2edf1', 'VULCANIZARE'],
  ['GARAJ  7', '#206968', '#f4e3bf', 'AUTOBUZE  •  REPARAȚII'],
  ['LIMONADĂ', '#355856', '#fbebaf', 'GHEAȚĂ  NATURALĂ'],
  ['DISCURI', '#542b46', '#ffbe94', 'MUZICĂ  UȘOARĂ'],
  ['MECANICA', '#734035', '#ece7d9', 'ÎNTREPRINDEREA   9'],
  ['TAXI', '#f7be53', '#161f26', 'STAȚIE   •   013'],
  ['RAPID', '#8e392d', '#fff0d6', 'TRANSPORT   AERIAN'],
  ['VÂNTUL', '#214453', '#ffecb7', 'CLUB  DE  NAVIGAȚIE'],
  ['NORD  FM', '#562d39', '#ffdc9b', '98,3   •   STEREO'],
] as const

function paint() {
  const page = document.createElement('canvas')
  page.width = 2048
  page.height = 2048
  const p = atlasInk(page)
  const rng = random(1987)
  p.textBaseline = 'middle'
  p.textAlign = 'center'
  plates.forEach(([title, bg, fg, line], i) => {
    p.save()
    p.translate((i % 2) * 1024, Math.floor(i / 2) * 128)
    p.fillStyle = bg
    p.fillRect(0, 0, 1024, 128)
    p.strokeStyle = fg
    p.lineWidth = 3
    p.strokeRect(7, 7, 1010, 114)
    p.fillStyle = fg
    if (i < 4 || i === 16 || i === 17) {
      p.save()
      p.translate(65, 64)
      p.beginPath()
      for (const [x, y] of [
        [-31, -12],
        [4, -12],
        [4, -24],
        [35, 0],
        [4, 24],
        [4, 12],
        [-31, 12],
      ])
        p.lineTo(y, -x)
      p.closePath()
      p.fill()
      p.restore()
    }
    const start = i < 4 || i === 16 || i === 17 ? 105 : 31
    p.font = '900 89px "Barlow Condensed",sans-serif'
    p.textAlign = 'center'
    p.fillText(title, (start + 687) / 2, 64, 677 - start)
    p.font = '800 31px "Barlow Condensed",sans-serif'
    p.fillText(line, 852, 66, 271)
    p.fillRect(699, 33, 3, 62)
    for (const x of [18, 1006])
      for (const y of [19, 109]) {
        p.fillStyle = '#eceada'
        p.fillRect(x - 3, y - 3, 6, 6)
        p.fillStyle = '#0c1116'
        p.fillRect(x - 3, y - 3, 6, 1)
      }
    p.fillStyle = '#0a0a0977'
    for (let j = 0; j < 1300; j++) p.fillRect(12 + rng() * 995, 12 + 101 * rng(), rng() * 4, 1 + rng())
    p.restore()
  })
  // Two doors, a mosaic of waiting passengers and a mechanical departure board.
  // These fit into the four unused slots in the last two rows.
  for (let i = 0; i < 4; i++) {
    p.save()
    p.translate((i % 2) * 1024, 1792 + 128 * Math.floor(i / 2))
    p.fillStyle = '#132734'
    p.fillRect(0, 0, 1024, 128)
    if (i === 3) {
      p.font = 'bold 22px monospace'
      p.fillStyle = '#95cecb'
      p.fillText('ORA       ZBOR             DESTINAȚIE                  POARTA     OBSERVAȚII', 512, 16)
      const rows = [
        '18.21     RO 025           TIMIȘOARA                      4       ÎMBARCARE',
        '18.45     RO 014           CLUJ-NAPOCA                    2       LA TIMP  ',
        '19.05     RO 071           IAȘI                           1       ANULAT   ',
      ]
      rows.forEach((text, j) => {
        p.fillStyle = j === 2 ? '#f78347' : '#ffce83'
        p.fillText(text, 512, 50 + j * 29)
        p.fillStyle = '#122227b3'
        p.fillRect(0, 49 + j * 29, 1024, 1)
      })
    } else {
      const door = i < 2
      for (let j = 0; j < 6; j++) {
        const x = 171 * j
        p.fillStyle = j % 3 === 0 ? '#39454a' : '#27393a'
        p.fillRect(x + 4, 2, 163, 126)
        p.fillStyle = '#b88a5c'
        p.fillRect(x + 7, 2, 151, 1)
        p.fillStyle = '#b9ccbc'
        p.fillRect(x, 2, 2, 126)
        p.fillStyle = '#91a7a4'
        p.fillRect(x + 7, 44, 154, 2)
        p.fillStyle = '#e7c889'
        p.fillRect(x + 13, 22, 142, 2)
        if (door && (j === 2 || j === 3)) {
          p.fillStyle = '#aabaad'
          p.fillRect(x + 14, 37, 142, 3)
          p.fillRect(x + (j === 2 ? 139 : 20), 68, 7, 23)
        } else {
          for (let k = 0; k < 4; k++) {
            const mid = x + 15 + rng() * 133,
              h = 30 + rng() * 32
            p.fillStyle = ['#19262d', '#15202c', '#28333b', '#293838'][k]
            p.beginPath()
            p.ellipse(mid, 126 - h, 8, 6, 0, 0, Math.PI * 2)
            p.fill()
            p.fillRect(mid - 13, 130 - h, 26, h * 0.57)
            for (const q of [-1, 1]) p.fillRect(mid + q * 7 - 4, 124 - h * 0.4, 8, h * 0.4)
          }
        }
        p.fillStyle = '#afc4db21'
        p.beginPath()
        p.moveTo(x + 10, 38)
        p.lineTo(x + 85, 6)
        p.lineTo(x + 132, 6)
        p.lineTo(x + 10, 52)
        p.fill()
      }
      if (door) {
        p.fillStyle = i ? '#bb643b' : '#226679'
        p.fillRect(345, 5, 334, 28)
        p.font = 'bold 24px sans-serif'
        p.fillStyle = '#f9e3b2'
        p.fillText(i ? 'PLECĂRI    ↗' : 'SOSIRI     ↘', 512, 19)
      }
    }
    p.restore()
  }
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function signs(scene: T.Scene) {
  const labels = new Batch()
  function label(
    g: Batch,
    index: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height = width / 6,
    reverse = false
  ) {
    const [u, , v] = g.point(x, y, z)
    const [sx, , sz] = g.point(x, y, z + (reverse ? -1 : 1))
    const tile: Tile = [(index % 2) * 2048, Math.floor(index / 2) * 256, 2048, 256]
    labels.frame(u, v, Math.atan2(sx - u, sz - v)).panel(0, y, 0, width, height, tile)
  }
  function finish() {
    const mat = new T.MeshBasicMaterial({ map: typeof document === 'undefined' ? null : paint() })
    return labels.emit(scene, mat, 'Centura / firme emailate')
  }
  return { label, finish }
}

export type Lettering = ReturnType<typeof signs>['label']

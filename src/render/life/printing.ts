import { atlasInk } from '../ink.ts'
import * as T from 'three'
import { card, frontPage, newsprint, type Ticket } from './printwork.ts'
import { Batch } from '../../city/batch.ts'
import { random, type Tile } from '../../city/atlas.ts'
import posterUrl from '../../materials/capital/posters.webp?url'
import mosaicUrl from '../../materials/capital/foundry.webp?url'

// The slot outline, screen-printed rules and a second ink for the type
// keep even a small sign legible from the far side of the road.
const rows = [
  ['ALIMENTARA', '#9c2c2d', '#ffe7b0'],
  ['FRUCTE  ȘI  LEGUME', '#17635e', '#fff4ba'],
  ['INTRARE', '#176654', '#fff4d8'],
  ['IEȘIRE', '#a53828', '#fff4d8'],
  ['LACTATE   •   PÎINE', '#315f7d', '#fff8d8'],
  ['MUȘTAR  DE  BÎRLAD', '#ffe69a', '#802b1f'],
  ['CONSERVE', '#2d5a78', '#fff6c1'],
  ['LUNI — SÎMBĂTĂ     6 — 20', '#f0d7a8', '#632c22'],
  ['CARTELA  OBLIGATORIE', '#f6edcc', '#982d24'],
  ['ÎNTREPRINDEREA   23   AUGUST', '#86272b', '#ffefbd'],
  ['CONTROL  TEHNIC', '#21596a', '#f7f1cf'],
  ['PRESA  MECANICĂ', '#eca331', '#262825'],
  ['SCHIMBUL  II', '#235755', '#fff7d1'],
  ['BIROU   MAISTRU', '#f4e3b2', '#253d4d'],
  ['PROTECȚIA  MUNCII', '#d2b752', '#151d1e'],
  ['TRĂIASCĂ   PACEA!', '#a11d27', '#ffd374'],
  ['COFETĂRIA', '#852b48', '#ffdbb1'],
  ['Casa Dulce', '#185a62', '#fff2c6'],
  ['DIFUZAREA  PRESEI', '#17405a', '#ebd3a3'],
  ['ZIARE   •   REVISTE', '#f7cb6b', '#142d38'],
  ['T E H N O M E T A L', '#164f60', '#ffd574'],
  ['PIESE   ȘI   ACCESORII', '#efc45e', '#283843'],
  ['ÎNCHIRIERI  AUTO', '#974b32', '#ffe6a5'],
  ['C E C', '#214c77', '#f8de93'],
  ['DEPUNERI', '#ece7d9', '#245071'],
  ['LOTUL   Nr.   124', '#f4dfb1', '#343634'],
  ['NECHEZOL    2 LEI', '#112e32', '#f3dbb7'],
  ['AMANDINE    6 LEI', '#112e32', '#f3dbb7'],
  ['SUC    3 LEI', '#112e32', '#f3dbb7'],
  ['REBUT', '#a42725', '#fff1d2'],
  ['ADMIS', '#1d645a', '#fff2cd'],
  ['S A T U L     N O U', '#26456a', '#eeeedd'],
] as const

export type Ad = 'milk' | 'cake' | 'fruit' | 'soda' | 'bucuresti' | 'bank' | 'quality' | 'theatre'
const ads: Ad[] = ['milk', 'cake', 'fruit', 'soda', 'bucuresti', 'bank', 'quality', 'theatre']

function load(url: string) {
  const t = new T.TextureLoader().load(url)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// Twenty winters on a board of enamelled sheets, one 1024 x 128 strip: the
// sheets never matched, the sun took the top, the rain found every screw.
function weather(c: CanvasRenderingContext2D, rng: () => number, id: number) {
  const wash = (x: number, y: number, w: number, h: number, from: string, to: string, across = false) => {
    const fade = c.createLinearGradient(x, y, across ? x + w : x, across ? y : y + h)
    fade.addColorStop(0, from)
    fade.addColorStop(1, to)
    c.fillStyle = fade
    c.fillRect(x, y, w, h)
  }
  c.beginPath()
  c.rect(0, 0, 1024, 128)
  c.clip()
  const sheets = 5 + (id % 3)
  const screws: number[] = []
  for (let k = 0; k < sheets; k++) {
    const x = (1024 * k) / sheets,
      w = 1024 / sheets
    c.fillStyle =
      rng() < 0.5 ? `rgba(20,16,12,${0.02 + 0.13 * rng()})` : `rgba(236,226,200,${0.02 + 0.09 * rng()})`
    c.fillRect(x, 0, w, 128)
    if (k) {
      c.fillStyle = '#0d0b0a99'
      c.fillRect(x - 1, 0, 2, 128)
      c.fillStyle = '#fff6dc2e'
      c.fillRect(x + 1, 0, 1, 128)
      wash(x - 9, 0, 18, 128, '#2a190e33', '#2a190e00')
    }
    screws.push(x + 9, x + w - 9)
  }
  wash(0, 0, 1024, 58, '#e9dfc638', '#e9dfc600')
  wash(0, 0, 1024, 9, '#0c0a0988', '#0c0a0900')
  wash(0, 84, 1024, 44, '#17110c00', '#17110c7a')
  // Soot and rain settle in broad, uneven runs.
  for (let k = 0; k < 46; k++) {
    const w = 3 + 26 * rng() ** 2
    wash(1024 * rng(), 0, w, 40 + 88 * rng(), `rgba(22,16,11,${0.05 + 0.17 * rng()})`, '#16100b00')
  }
  for (const x of screws)
    for (const y of [13, 113]) {
      const old = rng()
      if (old < 0.62) wash(x - 1 - 3 * rng(), y, 3 + 5 * rng(), 22 + 74 * rng(), '#5f2a10c0', '#5f2a1000')
      c.fillStyle = old < 0.62 ? '#43200f' : '#1c1a18b0'
      c.beginPath()
      c.arc(x, y, old < 0.62 ? 3.4 : 2.5, 0, 7)
      c.fill()
      c.fillStyle = '#f3e6c866'
      c.fillRect(x - 1, y - 2, 2, 1)
    }
  // Enamel leaves in shells: black steel, a rust halo and a pale rim.
  for (let k = 0; k < 15; k++) {
    const edge = rng() < 0.7
    const x = 1024 * rng(),
      y = edge ? (rng() < 0.5 ? 4 * rng() : 128 - 5 * rng()) : 128 * rng()
    const r = 2 + (edge ? 11 : 5) * rng() ** 2
    for (const [grow, ink] of [
      [1.5, '#6a331899'],
      [1.18, '#d9cbaa8c'],
      [1, '#2a1a13'],
    ] as const) {
      c.fillStyle = ink
      c.beginPath()
      for (let n = 0; n < 9; n++) {
        const a = (n * Math.PI * 2) / 9,
          d = r * grow * (0.72 + 0.5 * Math.abs(Math.sin(k * 3.1 + n * 2.3)))
        c.lineTo(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d)
      }
      c.fill()
    }
    if (rng() < 0.6) wash(x - r * 0.5, y, r, 18 + 40 * rng(), '#5f2a1088', '#5f2a1000')
  }
  for (let k = 0; k < 420; k++) {
    c.fillStyle = k % 3 ? '#1d130c30' : '#fff4d824'
    c.fillRect(1024 * rng(), 128 * rng(), 1 + 2 * rng(), 1 + 2 * rng())
  }
}

function paint() {
  const paper = document.createElement('canvas')
  paper.width = 2048
  paper.height = 2048
  const c = atlasInk(paper),
    rng = random(1963)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  rows.forEach(([text, bg, fg], i) => {
    c.save()
    c.translate((i % 2) * 1024, Math.floor(i / 2) * 128)
    c.fillStyle = bg
    c.fillRect(0, 0, 1024, 128)
    if (i === 17) c.font = 'bold italic 115px Georgia, serif'
    else if (i === 7 || (i >= 26 && i <= 28)) c.font = 'bold 83px monospace'
    else c.font = '900 110px "Barlow Condensed", sans-serif'
    c.lineWidth = 2
    c.strokeStyle = fg
    c.strokeRect(7, 7, 1010, 114)
    c.save()
    c.translate(512, 61)
    if (i === 2 || i === 3 || i === 23 || i === 29 || i === 30) c.scale(756 / c.measureText(text).width, 0.94)
    c.fillStyle = '#061d2445'
    c.fillText(text, 3, 3, 974)
    c.fillStyle = fg
    c.fillText(text, 0, 0, 974)
    c.restore()
    weather(c, rng, i)
    c.restore()
  })
  const texture = new T.CanvasTexture(paper)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export function printStocks() {
  // Lit by the street like the wall behind it, and a little by its own lamp.
  const signs = new T.MeshLambertMaterial({ map: paint(), emissive: 0x5c5650 })
  signs.emissiveMap = signs.map
  return {
    news: newsprint(),
    print: new T.MeshLambertMaterial({ map: load(posterUrl), emissive: 0x221f17 }),
    signs,
    mural: new T.MeshLambertMaterial({ map: load(mosaicUrl), emissiveMap: null, emissive: 0x151215 }),
  }
}

function paper(
  origin: Batch,
  batch: Batch,
  tile: Tile,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  turn: number
) {
  const [u, , v] = origin.point(x, y, z),
    [a, , b] = origin.point(x, y, z + 1)
  batch.frame(u, v, Math.atan2(a - u, b - v) + turn).panel(0, y, 0, w, h, tile)
}

export class Signs {
  private labels = new Batch()
  private posters = new Batch()
  private mosaics = new Batch()
  private news = new Batch()
  ticket(g: Batch, id: Ticket, x: number, y: number, z: number, w: number, h: number, turn = 0) {
    paper(g, this.news, card(id), x, y, z, w, h, turn)
  }
  gazette(g: Batch, id: number, x: number, y: number, z: number, w: number, h: number, turn = 0) {
    paper(g, this.news, frontPage(id), x, y, z, w, h, turn)
  }
  sign(g: Batch, id: number, x: number, y: number, z: number, w: number, h: number, turn = 0) {
    const tile: Tile = [(id % 2) * 2048 + 7, Math.floor(id / 2) * 256 + 8, 2034, 240]
    paper(g, this.labels, tile, x, y, z, w, h, turn)
  }
  ad(g: Batch, id: Ad, x: number, y: number, z: number, w: number, turn = 0) {
    const n = ads.indexOf(id)
    const tile: Tile = [(n % 4) * 1024 + 15, Math.floor(n / 4) * 2048 + 22, 994, 2004]
    paper(g, this.posters, tile, x, y, z, w, w * 1.33333, turn)
  }
  mural(g: Batch, x: number, y: number, z: number, w: number) {
    paper(g, this.mosaics, [0, 0, 4096, 4096], x, y, z, w, w / 2.8, 0)
  }
  finish(scene: T.Object3D, stock: ReturnType<typeof printStocks>) {
    if (this.news.count) this.news.emit(scene, stock.news, 'Ziare și bilete')
    if (this.labels.count) this.labels.emit(scene, stock.signs, 'Litere de firmă')
    if (this.posters.count) this.posters.emit(scene, stock.print, 'Afișe')
    if (this.mosaics.count) this.mosaics.emit(scene, stock.mural, 'Mozaicul uzinei')
  }
}

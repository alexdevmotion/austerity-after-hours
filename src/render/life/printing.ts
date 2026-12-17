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
    // Worn enamel, chips and the two pairs of screw heads.
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = i % 4 ? '#2a170d35' : '#fffad62e'
      c.fillRect(1024 * rng(), 128 * rng(), 6 * rng(), 3 * rng())
    }
    for (const x of [18, 1005])
      for (const y of [16, 110]) {
        c.fillStyle = '#161616a6'
        c.fillRect(x, y, 5, 5)
        c.fillStyle = '#f9edca75'
        c.fillRect(x + 1, y + 1, 3, 2)
      }
    c.restore()
  })
  const texture = new T.CanvasTexture(paper)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export function printStocks() {
  return {
    news: newsprint(),
    print: new T.MeshLambertMaterial({ map: load(posterUrl), emissive: 0x221f17 }),
    signs: new T.MeshBasicMaterial({ map: paint() }),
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

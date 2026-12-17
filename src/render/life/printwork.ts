import { atlasInk } from '../ink.ts'
import * as T from 'three'
import { random, type Tile } from '../../city/atlas.ts'

const publications = [
  ['Scînteia', '#96211e', 'De pe platformele industriale', 'Încă o zi în schimbul doi'],
  ['România liberă', '#233c44', 'Viața Capitalei', 'Mica publicitate'],
  ['SPORTUL', '#114871', 'Etapa de duminică', 'Ultimele rezultate'],
  ['Informația Bucureștiului', '#9a3827', 'În cartierele noastre', 'Noua linie de autobuz'],
  ['CINEMA', '#c43726', 'În sălile de premieră', 'Cinemateca de seară'],
  ['Știință și tehnică', '#164d53', 'Semnal din Cosmos', 'Întîlnire pe orbită'],
  ['România literară', '#281e1a', 'Jurnal de iarnă', 'Traduceri'],
  ['Scînteia tineretului', '#902a34', 'Agenda zilei', 'În practică la uzină'],
] as const
const labels = [
  'PÎINE • 4 LEI',
  'LAPTE • 5 LEI',
  'ULEI • 17 LEI',
  'MAZĂRE • 9 LEI',
  '7 LEI / BUC.',
  'EPUIZAT',
  'ÎNCHIS',
  'S-A TERMINAT',
  'CASA',
  'BILETE I.T.B.',
  'PIESE DE SCHIMB',
  'RECEPȚIE',
  'PROGRAM  8 – 18',
  'AGENȚIA  Nr. 24',
  'SCARA  B',
  'AP.  16',
  'AP.  17',
  'BLOC   32',
  'AVIZIER',
  'TELEVIZIUNEA  ROMÂNĂ',
  '54 LEI',
  'STICLE ȘI BORCANE',
  '2 BUC. • 1 LEU',
  'AMBALAJE',
] as const
export type Ticket = (typeof labels)[number]
const tagHeight = 1024 / Math.ceil(labels.length / 4)

export const frontPage = (i: number): Tile => [(i % 4) * 1024 + 6, Math.floor((i % 8) / 4) * 1024 + 7, 1012, 1010]
export function card(id: Ticket): Tile {
  const i = labels.indexOf(id)
  return [(i % 4) * 1024 + 11, 2048 + Math.floor(i / 4) * 2 * tagHeight + 7.2, 1002, 2 * tagHeight - 14.4]
}

/** Original headlines and linocuts. The sheets in the window use actual
 * period publication names, independently of the four playable clippings. */
export function newsprint() {
  const atlas = document.createElement('canvas')
  atlas.width = atlas.height = 2048
  const c = atlasInk(atlas),
    rng = random(120489)
  function rules(x: number, y: number, n: number, w: number, colour: string) {
    c.fillStyle = colour
    for (let i = 0; i < n; i++) {
      let left = 0
      while (left < w - 11) {
        const word = Math.min(9 + rng() * 32, w - left - 3)
        c.fillRect(x + left, y + i * 5.64, word, 3.54)
        left += word + 1.9 + rng() * 2.2
      }
    }
  }
  publications.forEach(([title, ink, lead, second], i) => {
    c.save()
    c.translate((i % 4) * 512, Math.floor(i / 4) * 512)
    c.fillStyle = i % 3 ? '#ece2c1' : '#ded4b9'
    c.fillRect(0, 0, 512, 512)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 72px Georgia, serif'
    c.fillStyle = ink
    c.fillRect(13, 12, 486, 4)
    c.fillText(title, 256, 51, 478)
    c.fillRect(15, 86, 482, 6)
    c.font = 'bold 11px Georgia, serif'
    c.fillText(
      'BUCUREȘTI      •      DECEMBRIE       •       ANUL  1989       •       EDIȚIA  DE  DIMINEAȚĂ',
      256,
      102,
      479
    )
    if (i === 4 || i === 5) {
      // A film reel and a satellite instead of reproduced magazine covers.
      c.fillStyle = ink
      c.fillRect(16, 115, 480, 379)
      c.save()
      c.translate(239, 302)
      c.rotate(1.11)
      for (let j = 0; j < 21; j++) {
        c.fillStyle = j % 3 ? '#ecd390' : '#fbead0'
        c.fillRect(-8, 29, 9 + (j % 3) * 3, 181 + 49 * Math.cos(j))
        c.rotate((Math.PI * 2) / 21)
      }
      c.fillStyle = '#efe5ba'
      c.beginPath()
      c.arc(0, 0, 142, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = ink
      if (i === 4) {
        for (let j = 0; j < 6; j++) {
          c.beginPath()
          c.arc(0, 87, 35, 0, Math.PI * 2)
          c.fill()
          c.rotate(Math.PI / 3)
        }
        c.fillRect(-14, -14, 28, 28)
      } else {
        for (const v of [-1, 1]) {
          c.fillRect(v === 1 ? 52 : -126, -72, 74, 144)
          c.fillRect(v === 1 ? 45 : -59, -9, 14, 18)
        }
        c.fillRect(-44, -43, 88, 86)
        c.fillRect(-2, -134, 4, 270)
        c.fillRect(-18, 112, 36, 16)
      }
      c.restore()
      c.font = 'bold 33px Georgia, serif'
      c.fillStyle = '#fff5cd'
      c.fillText(lead, 256, 475, 420)
    } else {
      c.font = 'bold 38px Georgia, serif'
      c.fillStyle = '#312926'
      c.fillText(lead, 256, 134, 478)
      for (let j = 0; j < 4; j++) rules(16 + 122 * j, 161, 7, 116, '#6e6656')
      c.fillStyle = '#676863'
      c.fillRect(16, 207, 232, 137)
      c.fillStyle = '#a5a18e'
      c.fillRect(17, 207, 230, 62)
      for (let j = 0; j < 6; j++) {
        const w = 29 + 3 * rng(),
          h = 25 + rng() * 42
        c.fillStyle = j % 2 ? '#4b453a' : '#746855'
        c.fillRect(16 + j * 38, 295 - h, w, h)
        for (let k = 0; k < 4; k++) {
          c.fillStyle = '#ccc4a6'
          c.fillRect(21 + j * 38 + k * 6, 304 - h, 3, 7)
        }
      }
      for (let j = 0; j < 10; j++) {
        c.fillStyle = j % 2 ? '#3a3b2f' : '#a39981'
        c.fillRect(29 + 21 * j, 311 - 16 * rng(), 7, 26)
      }
      for (let j = 2; j < 4; j++) rules(16 + 122 * j, 207, 24, 116, '#57504a')
      c.fillStyle = ink
      c.fillRect(16, 351, 480, 3)
      c.font = 'bold 28px Georgia, serif'
      c.fillText(second, 256, 371, 461)
      for (let j = 0; j < 4; j++) rules(16 + 122 * j, 392, 18, 116, '#574d40')
      c.fillRect(14, 498, 482, 3)
    }
    c.fillStyle = '#5b452126'
    c.fillRect(15, 257, 481, 4)
    c.restore()
  })
  labels.forEach((text, i) => {
    c.save()
    c.translate((i % 4) * 512, 1024 + Math.floor(i / 4) * tagHeight)
    c.scale(1, tagHeight / 256)
    const ink = i >= 5 && i <= 8 ? '#902920' : i >= 9 ? '#164059' : '#252422'
    c.fillStyle = '#f8e9be'
    c.fillRect(0, 0, 512, 256)
    c.strokeStyle = ink
    c.lineWidth = 7
    c.strokeRect(16, 16, 480, 224)
    c.font = '900 134px "Barlow Condensed", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink
    c.fillText(text, 256, 123, 448)
    c.restore()
  })
  for (let i = 0; i < 86000; ++i) {
    c.fillStyle = i % 2 ? '#5e42201f' : '#f7f3c81e'
    c.fillRect(rng() * 2048, rng() * 2048, 1 + rng() * 2, 0.6 + rng() * 2)
  }
  const map = new T.CanvasTexture(atlas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: 0x15120c })
}

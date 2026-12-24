import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Simulation } from '../../../simulation.ts'
import { board, written } from '../../../legends/nadia/marks.ts'
import { figures, gymnast } from './prints.ts'

const sans = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif'
const metals = { silver: 0xb9bdc0, gold: 0xd6a63c }

/** The certificate as the county committee types it: one form for every sport. */
function certificate(c: CanvasRenderingContext2D, best: number) {
  c.fillStyle = '#ece2c6'
  c.fillRect(0, 0, 640, 448)
  c.strokeStyle = '#9b7b36'
  c.lineWidth = 7
  c.strokeRect(20, 20, 600, 408)
  c.lineWidth = 2
  c.strokeRect(31, 31, 578, 386)
  ;['#2b5797', '#d8a92f', '#b23a30'].forEach((s, i) => {
    c.fillStyle = s
    c.fillRect(48 + i * 10, 34, 10, 380)
  })
  gymnast(c, 168, 338, 33, figures.scale, '#7b3a26')
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#2b2a28'
  const say = (text: string, y: number, size: number, weight = 600, width = 330) => {
    c.font = `${weight} ${size}px ${sans}`
    c.fillText(text, 434, y, width)
  }
  say('SALA DE GIMNASTICĂ', 72, 25)
  c.fillStyle = '#a8402a'
  say('DIPLOMĂ', 128, 70, 800)
  c.fillStyle = '#2b2a28'
  say('se acordă tov. Ilie', 188, 27)
  say('pentru nota', 220, 24)
  say(best >= 10000 ? '10' : written(best), 284, 88, 800)
  say(best >= 10000 ? 'la bârnă (pe tabelă: ' + board(best) + ')' : 'la bârnă', 343, 25)
  say('Antrenoare: Nadia Comăneci', 388, 22)
}

/** Over the television at home: the diploma, and from silver up its medal. */
export function keepsake(parent: T.Group) {
  const root = new T.Group()
  root.name = 'Vitrina · diploma de la bârnă'
  root.position.set(12.051, 2.37, -27.66)
  root.visible = false
  parent.add(root)
  let shown = 0
  let page: HTMLCanvasElement | undefined,
    map: T.CanvasTexture | undefined,
    disc: T.MeshLambertMaterial | undefined

  function build() {
    page = document.createElement('canvas')
    page.width = 640
    page.height = 448
    map = new T.CanvasTexture(page)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const sheet = new T.Mesh(new T.PlaneGeometry(0.6, 0.42), new T.MeshLambertMaterial({ map }))
    sheet.position.z = 0.012
    const bar = (w: number, h: number, x: number, y: number) =>
      new T.BoxGeometry(w, h, 0.03).translate(x, y, 0.012)
    const frame = new T.Mesh(
      mergeGeometries([
        bar(0.68, 0.04, 0, 0.23),
        bar(0.68, 0.04, 0, -0.23),
        bar(0.04, 0.42, 0.32, 0),
        bar(0.04, 0.42, -0.32, 0),
      ]),
      new T.MeshLambertMaterial({ color: 0x6b4423 })
    )
    disc = new T.MeshLambertMaterial({ color: metals.gold })
    const medal = new T.Mesh(new T.CylinderGeometry(0.043, 0.043, 0.007, 28).rotateX(Math.PI / 2), disc)
    medal.position.set(0.24, -0.2, 0.05)
    medal.name = 'medalie'
    // The ribbon goes over the corner of the frame.
    const strands = [0x2b5797, 0xd8a92f, 0xb23a30].flatMap((color, i) =>
      [-1, 1].map((s) => {
        const g = new T.PlaneGeometry(0.0095, 0.2)
        g.rotateZ(s * 0.13).translate(s * 0.0125 + (i - 1) * 0.0095, 0.13, 0.002 * s)
        const c = new T.Color(color)
        g.setAttribute('color', new T.Float32BufferAttribute(Array(4).fill([c.r, c.g, c.b]).flat(), 3))
        return g
      })
    )
    medal.add(
      new T.Mesh(mergeGeometries(strands), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    )
    root.add(sheet, frame, medal)
  }
  return (sim: Simulation) => {
    const { beam } = sim.pocket.book
    root.visible = beam >= 7000
    if (!root.visible || beam === shown) return
    if (!page) build()
    shown = beam
    certificate(page!.getContext('2d')!, beam)
    map!.needsUpdate = true
    root.getObjectByName('medalie')!.visible = beam >= 8500
    disc!.color.setHex(beam >= 9500 ? metals.gold : metals.silver)
  }
}

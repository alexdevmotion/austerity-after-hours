import * as T from 'three'
import type { Craft, Update } from '../../life/craft.ts'
import { wonLob, wonRound } from '../../../legends/hagi/index.ts'
import { radius } from '../../../legends/hagi/ball.ts'
import { hide } from './ball.ts'

/** Marker pen on a white panel, a little downhill as these always are. */
function dedication() {
  const page = document.createElement('canvas')
  page.width = 256
  page.height = 128
  const c = page.getContext('2d')!
  c.translate(128, 64)
  c.rotate(0.07)
  c.fillStyle = '#152a6b'
  c.textAlign = 'center'
  c.font = 'italic 600 32px "Segoe Script","Comic Sans MS",cursive'
  c.fillText('Lui Ilie, cu drag', 0, -16)
  c.font = 'italic 700 58px "Segoe Script","Comic Sans MS",cursive'
  c.fillText('Hagi ’89', 6, 38)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
/** What he sends you home with: the ball goes on top of the cabinet and the
 * captain's scarf hangs from its corner, each once it has been won. */
export function keepsakes(g: Craft): Update {
  const top = 2.815
  const ball = new T.Group()
  ball.name = 'Mingea semnată'
  const skin = new T.Mesh(new T.SphereGeometry(radius, 24, 18), hide())
  // A white hexagon faces the room.
  skin.quaternion.setFromUnitVectors(new T.Vector3(1, 1, 1).normalize(), new T.Vector3(0, 0, 1))
  const ink = new T.Mesh(
    new T.SphereGeometry(radius * 1.004, 12, 8, Math.PI / 2 - 0.4, 0.8, Math.PI / 2 - 0.2, 0.4),
    new T.MeshLambertMaterial({ map: dedication(), transparent: true, depthWrite: false })
  )
  const ring = new T.Mesh(
    new T.TorusGeometry(0.07, 0.012, 6, 20).rotateX(Math.PI / 2),
    new T.MeshLambertMaterial({ color: 0xb8863f })
  )
  ring.position.y = -radius + 0.012
  ball.add(skin, ink, ring)
  ball.position.set(9.62, top + radius, -27.3)
  const cloth = new T.PlaneGeometry(0.24, 1.46, 6, 30).toNonIndexed()
  const p = cloth.getAttribute('position')
  const shade = new Float32Array(p.count * 3)
  const dye = [new T.Color(0x23408f), new T.Color(0xd9b13a), new T.Color(0xb52d2a)]
  for (let j = 0; j < p.count; j += 3) {
    const middle = (p.getX(j) + p.getX(j + 1) + p.getX(j + 2)) / 3
    for (let k = j; k < j + 3; k++) dye[Math.floor((middle + 0.12) / 0.08)].toArray(shade, k * 3)
  }
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      run = 0.73 - p.getY(j)
    // Laid across the top, then over the edge and down past the glass.
    const flat = Math.min(run, 0.4),
      drop = Math.max(0, run - 0.4)
    p.setXYZ(
      j,
      x + Math.sin(drop * 5) * 0.012,
      top + 0.012 - drop + Math.sin(x * 40 + run * 3) * 0.004,
      -27.4 + flat + Math.sin(x * 38 + drop * 2.4) * 0.011
    )
  }
  cloth.setAttribute('color', new T.BufferAttribute(shade, 3))
  cloth.translate(14.55, 0, 0)
  cloth.computeVertexNormals()
  const scarf = new T.Mesh(cloth, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  scarf.name = 'Fularul căpitanului'
  for (const m of [skin, ring, scarf]) m.castShadow = m.receiveShadow = true
  g.local.add(ball, scarf)
  return (sim) => {
    const won = sim.pocket.book.hagi
    ball.visible = !!(won & wonRound)
    scarf.visible = !!(won & wonLob)
  }
}

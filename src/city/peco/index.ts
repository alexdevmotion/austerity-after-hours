import * as T from 'three'
import { peco } from '../../peco-site.ts'
import type { Box } from '../../world.ts'
import { Batch } from '../batch.ts'
import { glints } from '../glints.ts'
import { pumps } from './pumps.ts'
import { rollers } from './meter.ts'
import { office } from './office.ts'
import { apron } from './apron.ts'
import { enamelMaterial } from './paint.ts'

export function pecoStation(scene: T.Scene, material: T.Material, contacts: Batch, overhangs: T.Box3[]) {
  // Append these shapes after the city's existing numbered breakable
  // props so previously saved damage stays attached to the same objects.
  const solids: Box[] = []
  const site = {
    shell: new Batch(contacts, solids, overhangs),
    details: new Batch(),
    print: new Batch(),
    bulbs: glints(),
  }
  pumps(site)
  office(site)
  apron(site)
  const counter = rollers(site.print)
  const paint = enamelMaterial()
  const shell = site.shell.emit(scene, material, 'PECO / copertină')
  const fine = site.details.emit(scene, material, 'PECO / pompe și casierie')
  const enamel = site.print.emit(scene, paint, 'PECO / firmă luminoasă')
  const light = site.bulbs.finish(scene, 'PECO / neoane', 3.3)
  function update(camera: T.Camera, outside: boolean, dusk: number) {
    const d2 = (camera.position.x - peco.pump.x) ** 2 + (camera.position.z - peco.pump.z) ** 2
    const radius = scene.fog instanceof T.Fog ? scene.fog.far : 278
    const visible = outside && d2 < (radius + 33) ** 2
    shell.visible = enamel.visible = visible
    fine.visible = visible && d2 < 98 ** 2
    light(dusk, visible && d2 < 188 ** 2)
    if (visible) paint.color.setRGB(1 + 0.076 * dusk, 0.972, 0.903 - 0.071 * dusk)
  }
  return { solids, update, litres: counter(enamel.geometry) }
}

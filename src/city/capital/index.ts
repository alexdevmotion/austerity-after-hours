import * as T from 'three'
import { Batch } from '../batch.ts'
import type { District } from '../beltway.ts'
import type { Box } from '../../world.ts'
import { monumentMaterial, skylineLimit } from './skin.ts'
import type { Architecture } from './masonry.ts'
import { palaceDistrict } from './palat.ts'
import { universityDistrict } from './university.ts'
import { civicDistrict } from './unirea.ts'
import { boulevards } from './boulevards.ts'
import { residences } from './balconies.ts'
import { parks, gardenArt } from './parks.ts'
import { placement } from './placement.ts'
import { village } from './village.ts'
import { displays } from './displays.ts'
import { avenues } from './arbor.ts'
import { vergeMaterial } from './botany.ts'
import { furniture } from './pavement.ts'
import { pavilions } from './pavilions.ts'
import { pressDistrict } from './press.ts'
import { outskirtsSkyline } from './horizon.ts'
import { flatPower } from './rooms.ts'
import { separateGlass } from './room-windows.ts'

/** One detailed and one simplified mesh per monument. Only the detailed
 * build contributes bodies and camera obstacles. Both use the same local
 * frames, atlas, facade breaks and window lighting pattern. */
export function capital(d: District, contacts: Batch, solids: Box[], plots: number[], overhangs?: T.Box3[]) {
  const city = d.material as T.MeshLambertMaterial
  const { material, apartments, evening } = monumentMaterial(city)
  const foliage = vergeMaterial(city)
  const models: {
    main: T.Mesh
    far: T.Mesh
    range: number
    radius: number
    horizon: number
    center: T.Vector3
  }[] = []
  const buildWith =
    (residential: boolean): Architecture =>
    (name, draw, range = 106) => {
      const g = new Batch(contacts, solids, overhangs),
        low = new Batch()
      draw(g, true)
      draw(low, false)
      const main = g.emit(d.scene, material, name)
      const far = low.emit(d.scene, material, name + ' / contur')
      if (residential) {
        separateGlass(main, apartments)
        separateGlass(far, apartments)
      }
      const { radius, center } = main.geometry.boundingSphere!
      far.castShadow = false
      // The monuments start at street level. Twice the centre height
      // provides the roof elevation without traversing all vertices again.
      const height = 2 * center.y
      const horizon = height > 29 ? skylineLimit : height > 16 ? 365 : 296
      models.push({ main, far, range, radius, horizon, center })
    }
  const building = buildWith(false)
  outskirtsSkyline(d)
  pressDistrict(building)
  palaceDistrict(building)
  universityDistrict(building)
  civicDistrict(building)
  pavilions(building)
  residences(building, buildWith(true))
  const room = placement(solids)
  village(d, material, foliage, building, room, plots)
  displays(d, material)
  boulevards(d, material, room)
  gardenArt(d)
  furniture(d, room)
  avenues(d, room, foliage)
  parks(d, room, plots)
  d.update.push((time, camera, dusk, hour, showSeconds) => {
    material.color.copy(city.color)
    apartments.uniforms.seconds.value = time
    foliage.color.copy(city.color)
    evening.set(dusk, (hour * Math.PI) / 12, hour >= 19 && hour < 22 ? 1 : 0, flatPower(hour))
    for (const { main, far, range, radius, horizon, center } of models) {
      const dx = camera.position.x - center.x,
        dz = camera.position.z - center.z
      const sq = dx * dx + dz * dz
      main.visible = showSeconds === undefined && sq < (range + radius) ** 2
      far.visible = showSeconds === undefined && !main.visible && sq < (horizon + radius) ** 2
    }
  })
}

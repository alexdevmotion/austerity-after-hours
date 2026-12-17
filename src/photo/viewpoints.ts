import { entrances, inside, villageBelfry } from '../carpati/places.ts'
import { passAt, terraces } from '../carpati/terrain.ts'
import { coast } from '../litoral.ts'
import type { Point } from '../world.ts'

// The pin is a place to stand. None of the assignments requires landing on
// the wreck, the waterfall or the far side of the Vidraru safety rail.
interface View {
  id: string
  name: string
  where: string
  pin: Point
  centre: Point
  height: number
  span: number
  depth: number
  range: number
}
export const views = [
  {
    id: 'semnal',
    name: 'Semnal de Tabără',
    where: 'Costinești · South of the obelisk',
    pin: { x: 1048, z: 947 },
    centre: coast.obelisk,
    height: 6.1,
    span: 13.5,
    depth: 4,
    range: 95,
  },
  {
    id: 'epava',
    name: 'E. Evangelia',
    where: 'Costinești · North beach',
    pin: { x: 1074, z: 764 },
    centre: coast.wreck,
    height: 8.5,
    span: 71,
    depth: 22,
    range: 236,
  },
  {
    id: 'forum',
    name: 'Hotel Forum',
    where: 'Costinești · South beach',
    pin: { x: 1057, z: 1066 },
    centre: { x: 1014, z: 1052 },
    height: 16.4,
    span: 39.5,
    depth: 16,
    range: 195,
  },
  {
    id: 'radio',
    name: 'Radio Vacanța',
    where: 'Costinești · By the beach studio',
    pin: { x: 1037, z: 854 },
    centre: coast.radio,
    height: 2.85,
    span: 6.8,
    depth: 3.2,
    range: 45,
  },
  {
    id: 'fulger',
    name: 'Purtătorul fulgerului',
    where: 'Vidraru · Above the dam',
    pin: passAt(1344, 7.1),
    centre: { x: -1432, z: -992 },
    height: 75.5,
    span: 15,
    depth: 2,
    range: 120,
  },
  {
    id: 'cabana',
    name: 'Cabana Bîlea Lac',
    where: 'Bîlea Lac · In the forecourt',
    pin: inside(terraces.summit, 0, 0.6),
    centre: inside(entrances.chalet, 0, 7),
    height: 243.6,
    span: 23,
    depth: 14,
    range: 160,
  },
  {
    id: 'cascada',
    name: 'Cascada Bîlea',
    where: 'Below the falls · River bend',
    pin: { x: -1072, z: -2240 },
    centre: { x: -1064, z: -2147 },
    height: 101.5,
    span: 77,
    depth: 5,
    range: 235,
  },
  {
    id: 'streza',
    name: 'Clopotnița din Streza',
    where: 'Cârțișoara · Church square',
    pin: inside(terraces.village, -16.155, 47.375),
    centre: villageBelfry,
    height: 29.5,
    span: 22,
    depth: 5,
    range: 140,
  },
] satisfies View[]

export const viewpoint = (point: Point | null | undefined) =>
  point ? views.find((view) => point === view.pin) : undefined

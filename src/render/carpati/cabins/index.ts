import * as T from 'three'
import type { makePerson } from '../../../models/people.ts'
import type { Simulation } from '../../../simulation.ts'
import { cableway } from './cableway.ts'
import { roadClub } from './roads.ts'
import { vidraru } from './vidraru.ts'
import { chalet } from './chalet.ts'
import { cascade } from './cascade.ts'
import { atelier } from './atelier.ts'
import { village } from './village.ts'
import { farm } from './steading.ts'
import { crops, homestead } from './fields.ts'
import { forecourts } from './forecourts.ts'
import { lift } from './cars.ts'
import { errands } from './cargo.ts'
import { flock } from './flock.ts'
import { kitchen } from './comforts.ts'
import { camp } from './camp.ts'
import { blocks } from './lots.ts'
import { alpinePaint } from './paint.ts'

export function buildCabins(
  scene: T.Scene,
  quality: number,
  city?: T.MeshLambertMaterial,
  people?: typeof makePerson
) {
  const parent = new T.Group()
  parent.name = 'Carpați / Cabane'
  scene.add(parent)
  const paint = alpinePaint(city)
  const { material } = paint
  const { lot, solids, overhangs, cull, finish } = blocks(parent, material)
  cableway(lot)
  const trees = forecourts(lot, parent)
  roadClub(lot)
  vidraru(lot)
  chalet(lot)
  cascade(lot)
  atelier(lot)
  village(lot)
  farm(lot)
  crops(lot)
  const fields = homestead(parent, city)
  const hikers = camp(lot, parent, material)
  finish()
  const cars = lift(parent, material, people)
  const parcels = errands(parent, material),
    sheep = flock(parent)
  const heat = kitchen(parent)

  function update(g: Simulation, camera: T.PerspectiveCamera, currentQuality = quality) {
    const p = camera.position
    cars.update(p, g.life.wardrobe)
    parent.visible = p.x < -344 && p.z < -341
    if (!parent.visible) return
    trees(p)
    fields(p)
    parcels(g, p)
    sheep(g.time, p)
    heat(p, g.time)
    hikers(g, p)
    cull(p, currentQuality, paint.update(p, g.life.hour, g.time))
  }

  return { solids, overhangs, update, ride: cars.ride }
}

import * as T from 'three'
import { Pattern } from '../boxing/cut.ts'
import { arms, legs } from '../boxing/limbs.ts'
import { cutPortrait } from '../boxing/index.ts'
import type { Resident } from '../residents.ts'
import { fabric } from '../wardrobe.ts'
import { shoes, sleeves } from './canvas.ts'
import { head } from './head.ts'
import { shirt } from './shirt.ts'
import { trunks } from './trunks.ts'
import { resort, ilie, type Style, type WaterKit } from './style.ts'
import { skirt, drape } from './skirt.ts'
import { DistantCloth } from './distance.ts'

const faces = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
const clothes = new Map<string, T.BufferGeometry>()

function mix(mesh: T.SkinnedMesh, style: Style, distant: boolean) {
  const p = new Pattern(mesh, style.build)
  if (distant) p.f = new DistantCloth()
  const { cut, top, pants, edge, accent, complexion } = style
  const dress = cut === 'dress'
  const skirting = dress || cut === 'uniform'
  const bottom = dress ? top : pants
  p.colour = {
    ...p.colour,
    vest: top,
    shorts: bottom,
    trim: skirting ? bottom : edge,
    accent: skirting ? bottom : accent,
    complexion,
    arm: p.colour.arm * 0.948,
    hem: cut === 'court' ? 0.449 : cut === 'polo' ? 0.504 : skirting ? 0.483 : 0.562,
  }
  shirt(p, style)
  for (const side of ['Left', 'Right']) {
    arms(p, side, cut === 'court' || dress ? 'bare' : 'short')
    if (style.kit !== 'swim') sleeves(p, side, style)
    legs(p, side, true)
    trunks(p, side, !skirting)
    shoes(p, side, style)
  }
  if (skirting) skirt(p, style)
  head(p, style)
  const geo = p.finish()
  if (skirting) drape(geo, mesh.skeleton)
  return geo
}

/** The expression and hand weights come from the original rig. The shirt,
 * shorts, shoes and headwear share a single draw and skeleton at both
 * distances. Only the first instance of each style is fitted. */
export function summer(mesh: T.SkinnedMesh, base: T.BufferGeometry, name = mesh.name) {
  let cut = faces.get(base)
  if (!cut) {
    cut = cutPortrait(mesh, true, name, base)
    faces.set(base, cut)
  }
  return cut
}

export function holiday(mesh: T.SkinnedMesh, profile?: Resident, seed = 0, distant = false, kit?: WaterKit) {
  const id = profile ? [profile.outfit, profile.key, profile.variant, seed % 8, distant].join('/') : mesh.name
  const key = kit ? id + '/' + kit : id
  let geo = clothes.get(key)
  if (!geo) {
    const base = profile ? resort(profile, seed) : ilie
    const style: Style =
      kit === 'swim'
        ? {
            ...base,
            kit,
            cut: 'court',
            hat: 'none',
            shades: false,
            top: profile ? base.top : 0x09636f,
            edge: 0xffe6c6,
            pants: 0x203965,
          }
        : kit === 'row'
          ? { ...base, kit, cut: 'polo' }
          : base
    geo = mix(mesh, style, distant)
    clothes.set(key, geo)
  }
  return geo
}

export function tour(mesh: T.SkinnedMesh, weave: T.Texture, profile: Resident, seed: number, far?: T.SkinnedMesh) {
  const material = fabric(weave)
  const fit = (parent: T.SkinnedMesh, distant: boolean) => {
    const layer = new T.SkinnedMesh(holiday(mesh, profile, seed, distant), material)
    layer.bind(mesh.skeleton, mesh.bindMatrix)
    layer.name = profile.outfit + ' · ' + profile.key + ' · ' + seed + (distant ? ' · distant' : '')
    layer.castShadow = layer.receiveShadow = true
    layer.boundingSphere = mesh.boundingSphere
    parent.add(layer)
    return layer
  }
  const near = fit(mesh, false),
    low = far && fit(far, true)
  let current: WaterKit | undefined
  return {
    near,
    far: low,
    change(kit?: WaterKit) {
      if (current === kit) return
      near.geometry = holiday(mesh, profile, seed, false, kit)
      if (low) low.geometry = holiday(mesh, profile, seed, true, kit)
      current = kit
    },
  }
}

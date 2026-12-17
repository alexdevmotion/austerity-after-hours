import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MeshLambertMaterial, Scene } from 'three'
import { Batch } from '../src/city/batch.ts'
import { residences } from '../src/city/capital/balconies.ts'
import { flatPower, loggiaGlass, roomFinish } from '../src/city/capital/rooms.ts'
import { separateGlass } from '../src/city/capital/room-windows.ts'
import { Home } from '../src/life/home.ts'

test('Residential glass follows the flat’s evening power cut, including both boundaries', () => {
  const life = { hour: 0 }
  const flat = new Home(life)
  for (let minute = 0; minute < 1440; minute++) {
    life.hour = minute / 60
    assert.equal(flatPower(life.hour), Number(!flat.blackout), 'Minute ' + minute)
  }
  assert.equal(flatPower(20 + 38.99 / 60), 1)
  assert.equal(flatPower(20 + 39 / 60), 0)
  assert.equal(flatPower(20 + 50.99 / 60), 0)
  assert.equal(flatPower(20 + 51 / 60), 1)
})

test('The same flats stay lit at either distance. Storefronts and university windows have no room tags', () => {
  const material = new MeshLambertMaterial()
  let loggias = 0
  let flats = 0
  let lit = 0
  function windows(draw, near) {
    const g = new Batch()
    draw(g, near)
    const geo = g.emit(new Scene(), material, 'Windows').geometry
    const { finish, position, uv } = geo.attributes
    const homes = []
    for (let i = 0; i < finish.count; i += 4) {
      const tag = finish.getX(i)
      if (tag < 32) continue
      assert.ok(position.getY(i) > 4)
      const tile = Math.floor(uv.getX(i) * 8) + 8 * Math.floor((1 - uv.getY(i)) * 6)
      assert.ok(tile >= 4 && tile <= 7)
      for (let corner = 1; corner < 4; corner++) assert.equal(finish.getX(i + corner), tag)
      if (tag >= loggiaGlass) {
        loggias++
        continue
      }
      homes.push([position.getX(i), position.getY(i), position.getZ(i), tag, tile])
      flats++
      if (tile >= 6) lit++
    }
    geo.dispose()
    return homes
  }
  residences((name, draw) => {
    const near = windows(draw, true)
    assert.deepEqual(near, windows(draw, false), name)
    if (name.startsWith('Universitatea')) assert.equal(near.length, 0)
    else assert.ok(near.length > 0, name)
  })
  assert.ok(loggias > 0)
  assert.ok(lit > 0 && lit < flats)
  material.dispose()
})

test('Glass and plaster use disjoint ranges of the original index buffer', () => {
  const shell = new MeshLambertMaterial()
  const glass = new MeshLambertMaterial()
  const b = new Batch()
  for (const tag of [roomFinish(1, 0, 6, 2.57), 0, loggiaGlass, 5]) {
    b.surface = tag
    b.panel(tag, 6, 0, 2.57, 1.78)
  }
  const mesh = b.emit(new Scene(), shell, 'Residence')
  const { index, attributes } = mesh.geometry
  const triangles = () => {
    const list = []
    for (let i = 0; i < index.count; i += 3) list.push(index.array.slice(i, i + 3).join(','))
    return list.sort()
  }
  const original = triangles()
  separateGlass(mesh, glass)
  assert.equal(mesh.geometry.index, index)
  assert.equal(mesh.geometry.attributes, attributes)
  assert.deepEqual(triangles(), original)
  assert.equal(mesh.geometry.groups.length, 2)
  for (const { start, count, materialIndex } of mesh.geometry.groups) {
    assert.equal(count, 12)
    for (let i = start; i < start + count; i++) {
      const tag = attributes.finish.getX(index.getX(i))
      assert.equal(mesh.material[materialIndex], tag >= 32 ? glass : shell)
    }
  }
  mesh.geometry.dispose()
  shell.dispose()
  glass.dispose()
})

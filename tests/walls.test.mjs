import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, statSync, readFileSync } from 'node:fs'
import * as T from 'three'
import { Batch, surface } from '../src/city/batch.ts'
import { random, signs } from '../src/city/atlas.ts'
import { aerial, fittings, posters } from '../src/city/fittings.ts'
import { stones } from '../src/city/fronts.ts'
import { makeWeatheredMaterial } from '../src/city/surfaces.ts'
import { layers } from '../src/city/wall-files.ts'

const folder = new URL('../src/city/textures/walls/', import.meta.url)

test('Every layer of the wall array has its photograph, inside the download budget', () => {
  assert.deepEqual(readdirSync(folder).sort(), layers.map((name) => name + '.webp').sort())
  const bytes = layers.reduce((sum, name) => sum + statSync(new URL(name + '.webp', folder)).size, 0)
  assert.ok(bytes < 7 * 1024 * 1024, bytes + ' bytes')
  const credits = readFileSync(new URL('../public/NOTICES.txt', import.meta.url), 'utf8')
  for (const id of ['painted_plaster_wall', 'concrete_wall_006', 'gravel_embedded_concrete', 'brick_wall_11'])
    assert.ok(credits.includes('https://polyhaven.com/a/' + id), id)
  for (const id of ['Marble012', 'Terrazzo005', 'Leaking001', 'Leaking008'])
    assert.ok(credits.includes('https://ambientcg.com/a/' + id), id)
})

test('The city shader reads only layers that exist and keeps the hooks its dependents patch', () => {
  const material = makeWeatheredMaterial(null)
  const { vertexShader, fragmentShader } = T.ShaderLib.lambert
  const shader = { uniforms: {}, vertexShader, fragmentShader }
  material.onBeforeCompile(shader)
  const used = [...shader.fragmentShader.matchAll(/wall\((-?\d+)\./g)].map((m) => Number(m[1]))
  assert.ok(used.length > 8)
  for (const i of used) assert.ok(i >= 0 && i < layers.length, 'layer ' + i)
  for (const hook of ['opaque_fragment', 'fog_fragment', 'lights_fragment_end'])
    assert.ok(shader.fragmentShader.includes(`#include <${hook}>`), hook)
  assert.equal(stones.length, 12)
  assert.equal(signs.board.length, 16)
  assert.equal(signs.letter.length, 16)
})

test('Fittings follow their façade: nothing to bump into, nothing far from the wall, the same every time', () => {
  const draw = () => {
    const solids = [],
      overhangs = []
    const g = new Batch(new Batch(), solids, overhangs)
    g.frame(0, 0)
    fittings(g, 12, -40, 24, 8, 6, { height: 0.931, width: 0.7 }, 3)
    assert.equal(solids.length + overhangs.length, 0)
    assert.equal(g.surface, surface.render)
    return g
  }
  const g = draw()
  const mesh = g.emit(new T.Group(), new T.MeshBasicMaterial(), 'fittings')
  mesh.geometry.computeBoundingBox()
  const { min, max } = mesh.geometry.boundingBox
  assert.ok(min.x > -12.2 && max.x < 12.2, `${min.x} ${max.x}`)
  assert.ok(min.y >= 0 && max.y < 4 + 8 * 3.2 + 0.2, `${min.y} ${max.y}`)
  assert.ok(min.z > -0.05 && max.z < 0.5, `${min.z} ${max.z}`)
  // A tenth of the worst street view shared by some sixty fronts.
  assert.ok(g.count / 4 < 600, g.count / 4 + ' faces')
  assert.equal(draw().count, g.count)
})

test('Posters stay on their pier and aerials stand clear of the roof', () => {
  const paste = new Batch()
  paste.frame(0, 0)
  posters(paste, random(7), 0, 1.6, 0.23, 0.34)
  const sky = new Batch()
  sky.frame(0, 0)
  aerial(sky, random(7), 0, 20, 0)
  const box = (g) => {
    const mesh = g.emit(new T.Group(), new T.MeshBasicMaterial(), 'probe')
    mesh.geometry.computeBoundingBox()
    return mesh.geometry.boundingBox
  }
  const sheet = box(paste)
  assert.ok(sheet.min.x > -0.2 && sheet.max.x < 0.2 && sheet.min.z > 0.23)
  const mast = box(sky)
  assert.ok(mast.min.y >= 19.99 && mast.max.y > 21.9 && mast.max.y < 24.2)
})

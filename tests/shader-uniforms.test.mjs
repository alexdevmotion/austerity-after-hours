import { materials, openPage } from './render/page.mjs'
import { faults } from './render/uniforms.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'

// A uniform fed the wrong type draws as zero and says nothing: a vec2 behind a
// float once turned every road outside the city black. Uniforms are shared
// between files, so this builds the real materials and compares each shader
// with the values that it is handed.
const src = new URL('../src/', import.meta.url)
globalThis.fetch = async (url) => new Response(readFileSync(new URL(url, src)))
const load = (path) => import(new URL(path, src).href)

await (await load('fringe.ts')).preloadTerrain('city/survey.bin')
await (await load('carpati/sheet.ts')).preloadRelief('carpati/relief.bin')
const city = await load('city.ts')
const borgo = await load('render/borgo/paint.ts')
const pass = await load('render/carpati/land/paint.ts')
const cabins = await load('render/carpati/cabins/index.ts')
const vehicles = await load('models/vehicles.ts')
const { film } = await load('render/film.ts')
const { apartment } = await load('render/pile/apartment.ts')
const { Balcony } = await load('render/pile/balcony.ts')
openPage()

const scene = new T.Scene()
const wrong = (made) => made.flatMap((m) => faults(m).map((fault) => `${m.name || m.type}: ${fault}`))
/** Build something and return what is wrong with the materials it made. */
function check(least, build) {
  const before = new Set(materials)
  build()
  const made = [...materials].filter((m) => !before.has(m))
  const patched = made.filter(
    (m) => m.isShaderMaterial || m.onBeforeCompile !== T.Material.prototype.onBeforeCompile
  )
  assert.ok(patched.length >= least, `only ${patched.length} shaders to compare`)
  assert.deepEqual(wrong(made), [])
}

// The regions read the light, rain and headlamps of the city's own ground, so it is built first.
test('City', () => check(20, () => city.createCity(scene, 1)))
test('Roads and land of Borgo and the Transfăgărășan', () => {
  check(1, () => borgo.palette(scene))
  check(1, () => pass.palette(scene))
})
test('Mountain cabins', () => {
  const person = () => ({ root: new T.Group(), animate() {} })
  check(5, () => cabins.buildCabins(scene, 1, new T.MeshLambertMaterial(), person))
})
test('Cars', () =>
  check(6, () => {
    for (const style of [0, 1, 9, 13, 15, 16, 17, 20]) {
      vehicles.makeCar('dacia', style)
      vehicles.makeCar('traffic', style)
    }
    vehicles.makePatrolVan()
    vehicles.makeCruiser()
  }))
test('Apartment and balcony', () =>
  check(3, () => {
    apartment()
    new Balcony()
  }))
test('Film', () =>
  check(3, () => film({ extensions: { has: () => true }, capabilities: { maxSamples: 4 } }, new T.Texture())))

test('The check sees a wrong type, a wrong length and a missing value', () => {
  const shader = (declaration, value) =>
    faults(
      new T.ShaderMaterial({
        uniforms: value === undefined ? {} : { lampOn: { value } },
        vertexShader: 'void main() { gl_Position = vec4(0.); }',
        fragmentShader: `uniform ${declaration}; void main() { gl_FragColor = vec4(lampOn); }`,
      })
    )
  assert.equal(shader('vec2 lampOn', new T.Vector2()).length, 0)
  assert.equal(shader('float lampOn', new T.Vector2()).length, 1)
  assert.equal(shader('vec2 lampOn', 1).length, 1)
  assert.equal(shader('vec2 lampOn[3]', [new T.Vector2()]).length, 1)
  assert.equal(shader('vec2 lampOn').length, 1)
})

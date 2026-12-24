import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { coats, legacy, masterMaterials, onWheel, spoke, wiper } from '../src/models/vehicles/coats.ts'
import { inside, looks, outside } from '../src/models/vehicles/lacquer.ts'
import { makeEnamel, roadLight, turnSignals } from '../src/models/vehicles/enamel.ts'
import { Skyline, vehicleLight } from '../src/models/vehicles/surroundings.ts'
import { elevation, passAt } from '../src/carpati/terrain.ts'

test('Every material of a master has a coat of its own', () => {
  assert.equal(new Set(masterMaterials).size, masterMaterials.length)
  const seen = new Set()
  for (const name of masterMaterials) {
    const coat = coats[name]
    assert.ok(coat, name)
    assert.ok(coat.roughness >= 0 && coat.roughness <= 1, name)
    // Finishes are stored in steps of 0.005 and still have to tell materials apart.
    const stored = Math.round(coat.finish / 0.005)
    assert.ok(!seen.has(stored), name + ' shares its finish')
    seen.add(stored)
  }
})

test('The shader finds every coat in the row that bears its name', () => {
  const tables = [
    [outside, 5, 8],
    [inside, 1, 25],
  ]
  for (const [table, start, steps] of tables)
    Object.entries(table).forEach(([name, look], i) => {
      for (const v of look.toArray()) assert.ok(v >= 0 && v <= 1, name)
      if (name === 'spare') return
      assert.ok(Math.abs(coats[name].finish - start - i / steps) < 1e-9, name)
      if (name !== 'rim' && coats[name].metal) assert.equal(look.z, 1, name + ' reflects in its own colour')
    })
  assert.ok(looks.includes('outside[' + Object.keys(outside).length + ']'))
  assert.ok(looks.includes('inside[' + Object.keys(inside).length + ']'))
})

test('Wheels, spokes, parked interiors and wipers never read as one another', () => {
  for (const [name, { finish }] of Object.entries(coats)) {
    assert.ok(onWheel(finish) < -1.5, name)
    assert.ok(Math.abs(-onWheel(finish) - 2 - finish) < 1e-9)
    assert.ok(spoke(finish) > 7.5)
    assert.ok(finish < 7.5)
  }
  for (const n of [0, legacy.paint, legacy.trim, coats.wood.finish]) {
    const parked = -0.5 - n / 4
    assert.ok(parked < 0 && parked > -0.95, 'interior ' + n)
  }
  for (const w of Object.values(wiper)) assert.ok(w < -0.95 && w > -1.5)
})

function compile(material) {
  const { vertexShader, fragmentShader } = T.ShaderLib.lambert
  const shader = { uniforms: {}, vertexShader, fragmentShader }
  material.onBeforeCompile(shader)
  return shader
}
const include = (text) =>
  text.replace(/#include <(\w+)>/g, (_, chunk) => {
    assert.ok(T.ShaderChunk[chunk] !== undefined, chunk)
    return include(T.ShaderChunk[chunk])
  })

test('Metal and glass are the only two programs, and each brings what it reads', () => {
  const metal = makeEnamel(0),
    other = makeEnamel(0, true, undefined, false, 0.2),
    glass = makeEnamel(0.44)
  assert.equal(metal.mat.customProgramCacheKey(), other.mat.customProgramCacheKey())
  assert.notEqual(metal.mat.customProgramCacheKey(), glass.mat.customProgramCacheKey())
  for (const { mat } of [metal, glass]) {
    const shader = compile(mat)
    for (const text of [include(shader.vertexShader), include(shader.fragmentShader)]) {
      const code = text.replace(/\/\/.*|\/\*[^]*?\*\//g, '')
      for (const pair of ['{}', '()', '[]'])
        assert.equal(code.split(pair[0]).length, code.split(pair[1]).length, 'unbalanced ' + pair)
      assert.ok(!code.includes('`') && !code.includes('undefined'))
    }
    const own = shader.fragmentShader.slice(0, shader.fragmentShader.indexOf('#define LAMBERT'))
    for (const [, names] of own.matchAll(/^\s*uniform (?:sampler2D|float|vec\d|mat4) ([\w, ]+);/gm))
      for (const name of names.split(',')) assert.ok(name.trim() in shader.uniforms, name)
    // The alpha of an opaque pixel belongs to the wet road.
    if (!mat.transparent) assert.doesNotMatch(shader.fragmentShader, /diffuseColor\.a\s*[*+-]?=/)
    // WebGL 2 promises fifteen varying vectors; fog and the sun's shadow need four.
    const passed = [...own.matchAll(/^varying /gm)].length
    assert.ok(passed <= 7, passed + ' varyings of our own')
  }
})

test('Performance compiles a lighter program and a change of preset swaps it', () => {
  const { terrain } = vehicleLight
  const before = terrain.value.w
  try {
    terrain.value.w = 1
    const { mat } = makeEnamel(0)
    const [key, version] = [mat.customProgramCacheKey(), mat.version]
    assert.doesNotMatch(compile(mat).fragmentShader, /#define PLAIN/)
    mat.onBeforeRender()
    terrain.value.w = 2
    mat.onBeforeRender()
    assert.equal(mat.version, version, 'Balanced and Cinema share a program')
    terrain.value.w = 0
    assert.notEqual(mat.customProgramCacheKey(), key)
    mat.onBeforeRender()
    mat.onBeforeRender()
    assert.equal(mat.version, version + 1, 'one compilation for one change')
    assert.match(compile(mat).fragmentShader, /^#define PLAIN\n/)
  } finally {
    terrain.value.w = before
  }
})

test('Cars share one light but keep their own paint, age and lamps', () => {
  const a = makeEnamel(0, false, undefined, false, 0.9),
    b = makeEnamel(0, false, undefined, false, 0.1)
  const [x, y] = [compile(a.mat).uniforms, compile(b.mat).uniforms]
  for (const key of Object.keys(vehicleLight)) assert.equal(x[key], y[key], key)
  a.paint.setHex(0x8c1d14)
  a.turn.set(1, 0, 0)
  assert.equal(x.paint.value.getHex(), 0x8c1d14)
  assert.equal(y.paint.value.getHex(), 0xffffff)
  assert.deepEqual(y.turn.value.toArray(), [0, 0, 0])
  assert.equal(x.age.value, 0.9)
  b.age.value = 0
  assert.equal(y.age.value, 0)
})

test('The shade under a car leaves the mirror strength of the road alone', () => {
  const root = new T.Group()
  roadLight(root, { x: 0.7, y: 0.3, front: -1.2, rear: 1.2 }, 1.6, 4.3, 0.6)
  const { material } = root.getObjectByName('Contact shade')
  assert.equal(material.blending, T.CustomBlending)
  assert.equal(material.blendSrcAlpha, T.ZeroFactor)
  assert.equal(material.blendDstAlpha, T.OneFactor)
  assert.equal(material.depthWrite, false)
})

test('The skyline rises in the mountains and lies flat in the capital', () => {
  const skyline = new Skyline()
  assert.equal(skyline.texture.type, T.HalfFloatType)
  const slopes = (p, forest) => {
    skyline.update(p, elevation(p.x, p.z), forest)
    const data = [...skyline.data].map(T.DataUtils.fromHalfFloat)
    assert.ok(data.every((n) => Number.isFinite(n) && n >= 0))
    return data.filter((_, i) => i % 4 === 0)
  }
  for (const p of [passAt(624, 1.9), passAt(2500, 1.9), { x: 1010, z: -700 }])
    assert.ok(Math.max(...slopes(p, 1)) > 0.2, 'no mountain beside the road')
  assert.equal(Math.max(...slopes({ x: 1003, z: -190 }, 0)), 0)
})

test('Indicators blink on their own side and a wreck blinks on both', () => {
  const turn = new T.Vector3()
  const peak = (side) => {
    const top = [0, 0]
    let dark = 1
    for (let t = 0; t < 2; t += 0.01) {
      turnSignals(turn, t, side)
      top[0] = Math.max(top[0], turn.x)
      top[1] = Math.max(top[1], turn.y)
      dark = Math.min(dark, turn.x + turn.y)
    }
    assert.equal(dark, 0)
    return top
  }
  assert.deepEqual(peak(-1), [1, 0])
  assert.deepEqual(peak(1), [0, 1])
  assert.deepEqual(peak(2), [1, 1])
  assert.deepEqual(peak(0), [0, 0])
  turnSignals(turn, 0.3, 0, true)
  assert.equal(turn.z, 1)
})

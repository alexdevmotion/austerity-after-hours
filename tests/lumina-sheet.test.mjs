import './render/page.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'

const { material } = await import('../src/render/pile/surfaces.ts')

test('The baked light of No. 16 takes one byte a texel on the card, for its shader reads one channel', () => {
  const m = material('var', true)
  const s = {
    uniforms: {},
    vertexShader: T.ShaderLib.physical.vertexShader,
    fragmentShader: T.ShaderLib.physical.fragmentShader,
  }
  m.onBeforeCompile(s)
  assert.match(s.fragmentShader, /texture2D\(uChart, [^;]*\)\.r;/)
  assert.equal(s.uniforms.uChart.value.format, T.RedFormat)
})

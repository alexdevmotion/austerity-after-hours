import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Texture } from 'three'
import { setPortraitQuality } from '../src/models/portrait-quality.ts'

test('default presets and regular cast maps need no canvas or texture update', () => {
  for (const [width, quality] of [
    [3072, 1],
    [3072, 2],
    [1024, 0],
  ]) {
    const image = { width, height: width }
    const texture = new Texture(image)
    setPortraitQuality(texture, quality)
    assert.equal(texture.image, image)
    assert.equal(texture.version, 0)
  }
  setPortraitQuality(null, 0)
})

test('starting in Performance downsamples once and releases the previous upload on each size change', (t) => {
  const image = { width: 3072, height: 1536 }
  const texture = new Texture(image)
  const disposed = []
  texture.addEventListener('dispose', () => disposed.push(texture.image))
  const draws = []
  const canvas = { getContext: () => ({ drawImage: (...args) => draws.push(args) }) }
  globalThis.document = { createElement: () => canvas }
  t.after(() => {
    delete globalThis.document
  })

  for (const q of [0, 0, 2, 1, 0, 1]) {
    setPortraitQuality(texture, q)
    assert.equal(texture.image, q === 0 ? canvas : image)
  }
  assert.deepEqual(draws, [[image, 0, 0, 1536, 768]])
  assert.deepEqual(disposed, [image, canvas, image, canvas])
  assert.equal(texture.version, 4)
})

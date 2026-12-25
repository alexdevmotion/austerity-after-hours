import { openPage } from './render/page.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

// The module looks for a page when it loads, and asks this one for its pictures.
let task = 0
const reads = []
openPage()
const { createElement } = document
document.createElement = (name) => {
  const node = createElement(name)
  if (name !== 'canvas') return node
  const pen = node.getContext('2d')
  const read = pen.getImageData
  pen.getImageData = (...area) => {
    reads.push(task)
    return read(...area)
  }
  return node
}
globalThis.Image = class {
  width = 2048
  height = 1024
  decode = async () => {}
}
const { wallDetail, walls, papered: none } = await import('../src/city/walls.ts')
const { layers } = await import('../src/city/wall-files.ts')
const settled = async () => (await import('../src/city/walls.ts')).papered

test('the walls are unpacked one sheet at a time, and somebody can wait for them', async () => {
  await none
  wallDetail(1)
  const clock = setInterval(() => task++)
  await settled()
  clearInterval(clock)
  assert.equal(reads.length, 4 * layers.length)
  for (const n of new Set(reads))
    assert.ok(reads.filter((r) => r === n).length <= 8, 'a frame fits between two sheets')
})

test('each preset takes the walls it can show', async () => {
  const bytes = () => walls.value.image.data.length
  assert.equal(bytes(), 768 * 768 * 4 * layers.length)
  wallDetail(0)
  assert.equal(bytes(), 512 * 512 * 4 * layers.length)
  wallDetail(2)
  assert.equal(bytes(), 1024 * 1024 * 4 * layers.length)
  await settled()
})

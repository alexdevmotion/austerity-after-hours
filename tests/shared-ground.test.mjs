import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = (path) => readFileSync(new URL('../src/render/' + path, import.meta.url), 'utf8')
/** Name to GLSL type of every uniform declared in a file. */
const declared = (text) =>
  new Map(
    [...text.matchAll(/uniform (?:highp |mediump )?(\w+) ([^;]+);/g)].flatMap(([, type, names]) =>
      names.split(',').map((name) => [name.trim(), type])
    )
  )

test('Roads outside the city read its light and weather in the type that the city writes', () => {
  // A vec2 behind a float turns the whole road black, without a compile error.
  const city = declared(source('ground.ts'))
  for (const path of ['borgo/paint.ts', 'carpati/land/paint.ts']) {
    const text = source(path),
      own = declared(text)
    const shared = [...text.matchAll(/^    (\w+): u\?\.(\w+) \?\?/gm)]
    assert.ok(shared.length > 8, path)
    for (const [, name, from] of shared)
      if (own.has(name) && city.has(from)) assert.equal(own.get(name), city.get(from), `${path} ${name}`)
  }
})

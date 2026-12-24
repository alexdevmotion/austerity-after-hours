import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { inEnglish } from '../src/audio/english.ts'
import { greetings } from '../src/carpati/desks.ts'
import { editions, postcards } from '../src/life/press.ts'
import { hints } from '../src/litoral/beach.ts'
import { parcels } from '../src/metro/lost.ts'
import { presentFile } from '../src/paperwork.ts'
import { papers, tapes } from '../src/plan/districts.ts'

const root = new URL('../src/', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const missing = (lines) => lines.filter((line) => !inEnglish(line))

test('every recorded line has an English subtitle', () => {
  const alreadyEnglish = ['cneGeorgescu']
  for (const script of [
    'story-lines',
    'voices',
    'bulletins',
    'airwaves',
    'recorder-lines',
    'metro-lines',
    'peco-lines',
  ]) {
    const lines = Object.entries(JSON.parse(read(`audio/${script}.json`)))
      .filter(([id, line]) => typeof line === 'string' && !alreadyEnglish.includes(id))
      .map(([, line]) => line)
    assert.ok(lines.length)
    assert.deepEqual(missing(lines), [], script)
  }
})

test('every line of dialogue in the code has an English subtitle', () => {
  // "Speaker|line" is dialogue. Prompts use the same shape with a key, and signs with a place.
  const other = ['Space', 'PRIMĂRIA']
  const files = readdirSync(root, { recursive: true }).filter(
    (f) => f.endsWith('.ts') && !f.endsWith('english.ts')
  )
  const lines = files.flatMap((file) =>
    [...read(file).matchAll(/(['"`])([A-ZĂÂÎȘȚ][\p{L} .,’-]{2,28})\|((?:(?!\1).){3,})\1/gu)]
      .filter(([, , speaker]) => !other.includes(speaker))
      .map(([, , speaker, line]) => speaker + '|' + line)
  )
  assert.ok(lines.length > 60)
  assert.deepEqual(missing(lines), [])
})

test('papers, tapes and lost property have an English subtitle', () => {
  const receipts = [0, 1].flatMap((desk) => [0, 1, 2, 3].map((progress) => presentFile(desk, progress).paper.copy))
  assert.equal(new Set(receipts).size, 5)
  assert.deepEqual(missing(receipts), [])
  assert.deepEqual(missing(Object.values(papers).flatMap((p) => [p.line, p.scrap])), [])
  assert.deepEqual(missing(tapes.map((t) => t.transcript)), [])
  assert.deepEqual(missing(parcels.map((p) => p.line)), [])
})

test('newspapers, postcards and the people behind a counter have an English subtitle', () => {
  assert.deepEqual(missing(editions.flatMap((e) => [e.headline, e.column, e.note])), [])
  assert.deepEqual(missing(Object.values(postcards).map((p) => p.note)), [])
  assert.deepEqual(missing(greetings.flatMap(([, card, answer]) => [card, answer])), [])
  assert.deepEqual(missing(hints.map(([, , , line]) => line)), [])
  // A page that opens with a Romanian quote and carries on in English.
  const files = readdirSync(root, { recursive: true }).filter((f) => /^(life|litoral|carpati)\/[^/]+\.ts$/.test(f))
  const quotes = files.flatMap((file) => [...read(file).matchAll(/['`]„([^”']+)”/g)].map(([, quote]) => quote))
  assert.ok(quotes.length > 35)
  assert.deepEqual(missing(quotes), [])
  const phone = ['Am și lapte și pâine, dacă veniți acum.', 'La lapte s-a terminat.'].flatMap((milk) =>
    [' Au mai rămas portocale la tarabă.', ' S-au dat și portocalele.'].map(
      (fruit) => milk + fruit + ' Mazăre avem destulă.'
    )
  )
  assert.deepEqual(missing(phone), [])
})

// Draws the plant sheets in src/materials/flora from the specimen sheet that
// cut.py prepared. Needs a running dev server, Playwright and Pillow.
// usage: node scripts/flora/bake.mjs http://localhost:5187 SPECIMENS leaves|trees
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const [url, specimens, stage = 'leaves'] = process.argv.slice(2)
const { chromium } = (await import(process.env.PLAYWRIGHT ?? 'playwright-core')).default
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('page error', e.message))
page.on('console', (m) => m.type() !== 'debug' && console.log(m.text().slice(0, 1200)))
await page.route('**/flora-bake', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' }))
await page.goto(url + '/flora-bake')
const data = async (name) => 'data:image/png;base64,' + (await readFile(join(specimens, name))).toString('base64')
const made = await page.evaluate(
  async ([stage, index, color, relief]) => {
    const kit = await import('/scripts/flora/' + (stage === 'leaves' ? 'bake.ts' : 'stand.ts'))
    return stage === 'leaves' ? kit.leaves(index, color, relief) : kit.trees()
  },
  [
    stage,
    JSON.parse(await readFile(join(specimens, 'specimens.json'))),
    stage === 'leaves' ? await data('specimens.png') : '',
    stage === 'leaves' ? await data('relief.png') : '',
  ]
)
await browser.close()
const save = `
import sys
from PIL import Image
raw, w, h, half, quality, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
im = Image.frombytes('RGBA', (w, h), open(raw, 'rb').read())
if half: im = im.convert('RGB').resize((w // 2, h // 2), Image.BOX)
im.save(out, 'WEBP', quality=quality, method=6, exact=True, alpha_quality=80)
`
const root = new URL('../../src/', import.meta.url).pathname
for (const part of ['color', 'normal']) {
  const raw = join(specimens, `${stage}-${part}.raw`)
  await writeFile(raw, Buffer.from(made[part], 'base64'))
  const file = join(root, 'materials/flora', `${stage}_${part}.webp`)
  execFileSync('python3', ['-I', '-c', save, raw, made.width, made.height, part === 'normal' ? 1 : 0, 82, file])
}
const round = (v) => JSON.stringify(v, (_, n) => (typeof n === 'number' ? Math.round(n * 1000) / 1000 : n))
const outline = join(root, 'models/flora', `${stage}-outline.ts`)
await writeFile(
  outline,
  `// Written by scripts/flora. Left and right rim of each card at eight heights, foot first.\nexport const ${stage}Outline: Record<string, number[][][]> = ${round(made.outlines)}\n` +
    (made.spans
      ? `/** Width and height in metres that each card covers. */\nexport const treesSpan: Record<string, number[]> = ${round(made.spans)}\n`
      : '')
)
console.log(stage, made.width, made.height)
execFileSync('npx', ['prettier', '--write', outline])

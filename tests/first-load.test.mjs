import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
/** Follow static imports only: `import()` and types cost the menu nothing. */
function closure(entry) {
  const from = new Map([[resolve(root, entry), undefined]]),
    packages = new Map()
  for (const file of from.keys())
    for (const [, names, path] of readFileSync(file, 'utf8').matchAll(
      /^(?:import|export)\s+(?!type\b)(?:([^'"]*?)\sfrom\s+)?'([^']+)'/gm
    )) {
      if (names && /^\{(\s*type \w+( as \w+)?,?)+\s*\}$/.test(names)) continue
      if (!path.startsWith('.')) packages.has(path) || packages.set(path, file)
      else if (path.endsWith('.ts') && !from.has(resolve(dirname(file), path)))
        from.set(resolve(dirname(file), path), file)
    }
  const chain = (file) => (file ? relative(root, file) + ' < ' + chain(from.get(file)) : 'page')
  return { files: [...from.keys()], packages, chain }
}

test('The start menu opens without the 3D engine or the city', () => {
  const { packages, chain } = closure('src/main.ts')
  assert.equal(packages.has('three') && chain(packages.get('three')), false)
  assert.equal(packages.has('planck') && chain(packages.get('planck')), false)
})

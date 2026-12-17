// Bake each atlas after changing its height, shore or track functions.
import { writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { terrainFields, terrainSize } from '../../src/fringe.ts'
import { reliefFields, reliefSize } from '../../src/carpati/sheet.ts'

async function bake(file, data, stride) {
  const bytes = data.slice()
  for (let i = bytes.length - 1; i >= stride; i--) bytes[i] -= bytes[i - stride]
  const packed = gzipSync(bytes, { level: 9 })
  await writeFile(new URL('../../src/' + file, import.meta.url), packed)
  console.log(`${file} · ${bytes.length} bytes → ${packed.length} bytes`)
}

await bake('city/survey.bin', terrainFields(), terrainSize * 2)
await bake('carpati/relief.bin', reliefFields(), reliefSize)

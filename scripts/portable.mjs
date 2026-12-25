// Bundle all resources in one file. In particular, module imports and absolute
// font URLs otherwise fail when opening the build directly from Finder.
import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const { output } = await build({
  logLevel: 'error',
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: () => true,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const js = output.filter((x) => x.type === 'chunk')
if (js.length !== 1) throw Error('Portable build requires exactly one JS bundle')
const script = js[0].code.replace(/<\/script/gi, '<\\/script')
const css = output.find((x) => x.fileName.endsWith('.css')).source
const icon = (await readFile('public/star.svg')).toString('base64')
const notices = (
  await Promise.all(
    ['NOTICES.txt', 'audio/NOTICES.txt', 'people/NOTICE.txt'].map((name) => readFile('public/' + name, 'utf8'))
  )
).join('\n\n')
const html = (await readFile('index.html', 'utf8'))
  .replace(
    '</body>',
    () =>
      '<template id="third-party-notices">' +
      notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>'
  )
  .replace(/<!-- Link previews[^]*end of link previews -->/, '')
  .replace('<link rel="preload" href="/src/materials/apometru.webp" as="image">', '')
  .replace('/star.svg', 'data:image/svg+xml;base64,' + icon)
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    '<script type="module" src="/src/main.ts"></script>',
    () => '<script type="module">' + script + '</script>'
  )
if (/(?:src|href)="\//.test(html) || /url\(["']?\//.test(css)) throw Error('External asset in portable build')
await mkdir('play', { recursive: true })
await writeFile('play/Austerity.html', html)
const size = Math.ceil(Buffer.byteLength(html) / 2 ** 20)
console.log(`Portable game saved to play/Austerity.html, ${size} MiB`)
// The zip is a quarter smaller, because it undoes the base64.
if (size > 100) console.warn('GitHub refuses a push with a file over 100 MiB. Commit the zip, not this file.')

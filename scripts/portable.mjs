// Bundle all resources in one file. In particular, module imports and absolute
// font URLs otherwise fail when opening the build directly from Finder.
import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const { output } = await build({
  logLevel: 'error',
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const js = output.filter((x) => x.type === 'chunk')
if (js.length !== 1) throw Error('Portable build requires exactly one JS bundle')
const script = js[0].code.replace(/<\/script/gi, '<\\/script')
const css = output.find((x) => x.fileName.endsWith('.css')).source
const art = (await readFile('public/after-hours.png')).toString('base64')
const icon = (await readFile('public/star.svg')).toString('base64')
const notices = await readFile('public/NOTICES.txt', 'utf8')
const html = (await readFile('index.html', 'utf8'))
  .replace(
    '</body>',
    () =>
      '<template id="third-party-notices">' +
      notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>'
  )
  .replace('<link rel="preload" href="/after-hours.png" as="image">', '')
  .replace('/star.svg', 'data:image/svg+xml;base64,' + icon)
  .replace(
    '</head>',
    () => '<style>' + css.replaceAll('/after-hours.png', 'data:image/png;base64,' + art) + '</style></head>'
  )
  .replace(
    '<script type="module" src="/src/main.ts"></script>',
    () => '<script type="module">' + script + '</script>'
  )
if (/(?:src|href)="\//.test(html) || /url\(["']?\//.test(css.replaceAll('/after-hours.png', '')))
  throw Error('External asset in portable build')
await mkdir('play', { recursive: true })
await writeFile('play/Austerity.html', html)
console.log('Portable game saved to play/Austerity.html')

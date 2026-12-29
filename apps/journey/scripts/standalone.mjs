import { Buffer } from 'node:buffer'
import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// One file for sharing the yearbook and playing the full journey over file://.
// Keep the regular deployment build split, so it can load Xiaoyun on demand.
const { output } = await build({
  build: {
    write: false,
    assetsInlineLimit: () => true,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})

const page = output.find(file => file.fileName === 'index.html')
const script = output.find(file => file.type === 'chunk')
const style = output.find(file => file.fileName.endsWith('.css'))
const icon = output.find(file => file.fileName.endsWith('.svg'))
if (!page || !script || !style || !icon || output.length !== 4)
  throw new Error('Expected one HTML page, one script, one stylesheet and the plane favicon.')

// A local HTML file has no public preview URL. Leave web-only tags out.
const html = page.source
  .replace(/ +<link rel="canonical"[^>]*>\n/g, '')
  .replace(/ +<meta (?:property="og:|name="twitter:)[^>]*>\n/g, '')
  .replace(`./${icon.fileName}`, `data:image/svg+xml;base64,${Buffer.from(icon.source).toString('base64')}`)
  .replace(/<script type="module"[^>]*><\/script>/, () => `<script type="module">${script.code.replaceAll('</script', '<\\/script')}</script>`)
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${style.source}</style>`)
if (html.includes('./assets/'))
  throw new Error('The standalone journey still references external assets.')

await mkdir('dist', { recursive: true })
await writeFile('dist/YunYouJi.html', html)
console.log('Saved dist/YunYouJi.html')

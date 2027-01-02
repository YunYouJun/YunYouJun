import { strict as assert } from 'node:assert'
import { readdir, readFile } from 'node:fs/promises'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'

interface ParsedRule {
  selector: string
  media: string | null
  props: Map<string, string>
  order: number
}

interface ParsedMedia {
  query: string
  order: number
}

function parseCss(source: string) {
  const clean = source.replace(/\/\*[\s\S]*?\*\//g, '')
  const rules: ParsedRule[] = []
  const medias: ParsedMedia[] = []
  let seq = 0

  function parseBlock(block: string, media: string | null) {
    let idx = 0
    while (idx < block.length) {
      while (idx < block.length && /\s/.test(block[idx]))
        idx++
      if (idx >= block.length)
        break
      const brace = block.indexOf('{', idx)
      if (brace === -1)
        break
      const header = block.slice(idx, brace).trim()
      let depth = 1
      let end = brace + 1
      while (end < block.length && depth > 0) {
        if (block[end] === '{')
          depth++
        else if (block[end] === '}')
          depth--
        end++
      }
      const body = block.slice(brace + 1, end - 1)
      if (header.startsWith('@media')) {
        const query = header.replace(/^@media\s*/, '').trim()
        medias.push({ query, order: seq++ })
        parseBlock(body, query)
      }
      else if (!header.startsWith('@keyframes')) {
        const props = new Map<string, string>()
        for (const decl of body.split(';')) {
          const trimmed = decl.trim()
          if (!trimmed)
            continue
          const colon = trimmed.indexOf(':')
          if (colon === -1)
            continue
          props.set(trimmed.slice(0, colon).trim(), trimmed.slice(colon + 1).trim())
        }
        const order = seq++
        for (const sel of header.split(',')) {
          const selector = sel.trim()
          if (selector)
            rules.push({ selector, media, props, order })
        }
      }
      idx = end
    }
  }

  parseBlock(clean, null)
  return { rules, medias }
}

test('no unscoped base rule overrides an earlier @media rule across journey stylesheets', async () => {
  const files: { name: string, css: string }[] = [
    { name: 'src/style.css', css: await readFile(new URL('../src/style.css', import.meta.url), 'utf8') },
  ]
  for (const { name, content } of await listVueFiles(new URL('../src/', import.meta.url))) {
    for (const match of content.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g))
      files.push({ name, css: match[1] })
  }

  for (const { name, css } of files) {
    const { rules } = parseCss(css)
    for (let i = 0; i < rules.length; i++) {
      const mediaRule = rules[i]
      if (!mediaRule.media)
        continue
      for (let j = i + 1; j < rules.length; j++) {
        const laterRule = rules[j]
        if (laterRule.media !== null || laterRule.selector !== mediaRule.selector)
          continue
        for (const prop of mediaRule.props.keys()) {
          assert.equal(
            laterRule.props.has(prop),
            false,
            `${name}: unscoped rule "${laterRule.selector}" overrides "${prop}" from @media (${mediaRule.media})`,
          )
        }
      }
    }
  }
})

test('responsive cascade order keeps banner, home-pill, and short-landscape rules effective', async () => {
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
  const { rules, medias } = parseCss(css)

  const portraitMedia = medias.find(m => m.query === '(max-width: 700px) and (orientation: portrait)')
  const mobileMedia = medias.find(m => m.query === '(max-width: 720px), (pointer: coarse)')
  const shortLandscapeMedia = medias.find(m => m.query === '(max-height: 460px)')
  assert.ok(portraitMedia, 'missing portrait media query')
  const portraitQuery = portraitMedia.query
  assert.ok(mobileMedia, 'missing mobile/coarse media query')
  assert.ok(shortLandscapeMedia, 'missing max-height: 460px media query')
  assert.ok(
    shortLandscapeMedia.order > mobileMedia.order,
    '@media (max-height: 460px) must come after @media (max-width: 720px), (pointer: coarse)',
  )

  for (const selector of ['.city-banner', '.home-pill']) {
    const baseRules = rules.filter(r => r.media === null && r.selector === selector)
    const portraitRules = rules.filter(r => r.media === portraitQuery && r.selector === selector)
    assert.ok(baseRules.length > 0, `missing base rule for ${selector}`)
    assert.ok(portraitRules.length > 0, `missing portrait rule for ${selector}`)
    const lastBase = Math.max(...baseRules.map(r => r.order))
    const firstPortrait = Math.min(...portraitRules.map(r => r.order))
    assert.ok(lastBase < firstPortrait, `base rule for ${selector} must precede portrait media query`)
  }
})

async function listVueFiles(dir: URL, prefix = ''): Promise<{ name: string, content: string }[]> {
  const out: { name: string, content: string }[] = []
  const entries = (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))
  for (const entry of entries) {
    const childUrl = new URL(entry.isDirectory() ? `${entry.name}/` : entry.name, dir)
    const rel = `${prefix}${entry.name}`
    if (entry.isDirectory())
      out.push(...await listVueFiles(childUrl, `${rel}/`))
    else if (entry.name.endsWith('.vue'))
      out.push({ name: `src/${rel}`, content: await readFile(childUrl, 'utf8') })
  }
  return out
}

test('scoped Vue styles never follow :global(...) with another selector that Vue strips', async () => {
  const vueFiles = await listVueFiles(new URL('../src/', import.meta.url))
  assert.ok(vueFiles.length > 0)
  for (const { name, content } of vueFiles) {
    for (const match of content.matchAll(/<style\b[^>]+\bscoped\b[^>]*>([\s\S]*?)<\/style>/g)) {
      const { rules } = parseCss(match[1])
      for (const rule of rules) {
        assert.equal(
          /:global\([^)]+\)\s*\S/.test(rule.selector),
          false,
          `${name}: scoped selector "${rule.selector}" has tokens after :global(...) which Vue compiles to a bare global selector`,
        )
      }
    }
  }
})

test('night-mode speech-cloud overrides form-xiaoyun and form-cloud backgrounds and colors', async () => {
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
  const { rules } = parseCss(css)
  for (const selector of [
    '[data-night=\'1\'] .speech-cloud.form-xiaoyun .speech-cloud__body',
    '[data-night=\'1\'] .speech-cloud.form-cloud .speech-cloud__body',
  ]) {
    const matched = rules.filter(r => r.media === null && r.selector === selector)
    assert.ok(matched.length > 0, `expected rule for ${selector}`)
    assert.ok(matched.some(r => r.props.has('background')), `expected background on ${selector}`)
    assert.ok(matched.some(r => r.props.has('color')), `expected color on ${selector}`)
  }
})

test('intro choice buttons center their content vertically', async () => {
  const source = await readFile(new URL('../src/components/IntroLoading.vue', import.meta.url), 'utf8')
  const styleMatch = source.match(/<style[^>]*>([\s\S]*?)<\/style>/)
  assert.ok(styleMatch, 'expected <style> block in IntroLoading.vue')
  const { rules } = parseCss(styleMatch[1])
  const btnRule = rules.find(r => r.media === null && r.selector === '.intro-choice-btn')
  assert.ok(btnRule, 'expected .intro-choice-btn rule')
  assert.equal(btnRule.props.get('align-items'), 'center')
  assert.equal(btnRule.props.get('line-height'), '1.2')
})

test('global stylesheet scopes .journey.paused and removes hardcoded puppy egg placement hacks', async () => {
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
  const { rules } = parseCss(css)
  assert.equal(
    rules.some(r => r.selector === '.paused'),
    false,
    'use .journey.paused instead of bare .paused so component states never inherit touch-action: auto',
  )
  assert.ok(rules.some(r => r.selector === '.journey.paused'))
  assert.equal(
    /data-egg\s*=\s*['"]puppy['"]/.test(css),
    false,
    'hardcoded data-egg=puppy positioning should be handled by the unified reading slot',
  )
  const toolsRules = rules.filter(r => r.media === null && r.selector === '.tools')
  assert.ok(toolsRules.some(r => r.props.get('pointer-events') === 'none'), '.tools wrapper must let clicks pass through to cards docked beside quick actions')
  assert.ok(rules.some(r => r.media === null && r.selector === '.reading-hud[data-story-dock=\'reading-slot\']:not([data-story-mode=\'hidden\']) > .narrative.ending.hidden'))
})

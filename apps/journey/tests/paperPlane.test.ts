import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared built-in runner for journey tests.
import { test } from 'node:test'
import {
  buildPaperPlaneUrl,
  encodePaperPlaneHash,
  MAX_PLANE_FROM,
  MAX_PLANE_TEXT,
  PAPER_PLANE_PRESETS,
  parsePaperPlaneHash,
  PUBLIC_JOURNEY_URL,
  sanitizePlaneFrom,
  sanitizePlaneText,
} from '../src/game/paperPlane'

test('paper plane helpers sanitize text, strip control chars, and cap lengths', () => {
  assert.equal(sanitizePlaneText('  你好\u0000\n世界   '), '你好 世界')
  assert.equal([...sanitizePlaneText('风'.repeat(100))].length, MAX_PLANE_TEXT)
  assert.equal([...sanitizePlaneFrom('旅'.repeat(30))].length, MAX_PLANE_FROM)
  assert.equal(PAPER_PLANE_PRESETS.length, 3)
})

test('paper plane hash encodes and decodes cleanly and rejects malformed inputs', () => {
  assert.equal(encodePaperPlaneHash({ text: '   ' }), '')
  const hash = encodePaperPlaneHash({ text: '刚才走到一半，想起你了。', from: '阿云' })
  assert.ok(hash.startsWith('#plane='))
  assert.deepEqual(parsePaperPlaneHash(hash), {
    text: '刚才走到一半，想起你了。',
    from: '阿云',
  })

  const anonHash = encodePaperPlaneHash({ text: '希望你今晚早点回家。' })
  assert.deepEqual(parsePaperPlaneHash(anonHash), {
    text: '希望你今晚早点回家。',
  })

  assert.equal(parsePaperPlaneHash(''), null)
  assert.equal(parsePaperPlaneHash('#foo=bar'), null)
  assert.equal(parsePaperPlaneHash('#plane=%20%20'), null)
})

test('buildPaperPlaneUrl strips preview/autoplay/clean params and preserves origin and path', () => {
  const url = buildPaperPlaneUrl(
    'https://journey.yunyoujun.cn/?preview=year&autoplay=1&clean=1&fold=0.5#old',
    { text: '给你也折了一架。', from: '云游君' },
  )
  const parsed = new URL(url)
  assert.equal(parsed.origin, 'https://journey.yunyoujun.cn')
  assert.equal(parsed.pathname, '/')
  assert.equal(parsed.search, '')
  assert.deepEqual(parsePaperPlaneHash(parsed.hash), {
    text: '给你也折了一架。',
    from: '云游君',
  })
})

test('buildPaperPlaneUrl uses public origin for offline file:// builds', () => {
  const url = buildPaperPlaneUrl(
    'file:///Users/alice/Downloads/YunYouJi.html?preview=year#old',
    { text: '给你也折了一架。', from: '阿云' },
  )
  assert.ok(url.startsWith(`${PUBLIC_JOURNEY_URL}#plane=`))
  assert.equal(url.includes('file://'), false)
  assert.equal(url.includes('alice'), false)
  assert.deepEqual(parsePaperPlaneHash(new URL(url).hash), {
    text: '给你也折了一架。',
    from: '阿云',
  })
})

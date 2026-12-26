import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('검색엔진에 올리지 않는다', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8')
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/)
})

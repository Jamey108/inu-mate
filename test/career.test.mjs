import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('모든 준비 항목에 이유와 https 출처가 있다', () => {
  const { roles } = JSON.parse(readFileSync(new URL('../site/data/career.json', import.meta.url), 'utf8'))
  assert.ok(roles.length >= 1)
  const items = roles.flatMap((r) => r.items)
  for (const i of items) {
    assert.ok(i.title && i.why, i.title)
    assert.match(i.source, /^https:\/\//)
  }
  assert.equal(new Set(items.map((i) => i.title)).size, items.length)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('장학 항목에는 조건, 시기, https 출처가 있다', () => {
  const list = JSON.parse(readFileSync(new URL('../site/data/scholarships.json', import.meta.url), 'utf8'))
  assert.ok(list.length >= 3)
  for (const s of list) {
    assert.ok(s.name && s.amount && s.condition && s.when, s.name)
    assert.match(s.url, /^https:\/\//)
  }
})

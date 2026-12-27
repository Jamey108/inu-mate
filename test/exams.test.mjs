import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('시험 일정은 회차마다 날짜가 순서대로이고 출처가 있다', () => {
  const d = JSON.parse(readFileSync(new URL('../site/data/exams.json', import.meta.url), 'utf8'))
  assert.match(d.source, /^https:\/\//)
  assert.ok(d.who.length && d.note)
  assert.equal(d.rounds.length, 3)
  for (const r of d.rounds) {
    const dates = [...r.writtenApply, ...r.written, r.writtenResult, ...r.practicalApply, ...r.practical, ...r.result]
    assert.ok(dates.every((x) => /^2027-\d\d-\d\d$/.test(x)), r.name)
    assert.deepEqual([...dates].sort(), dates, r.name)
  }
})

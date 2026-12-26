import test from 'node:test'
import assert from 'node:assert/strict'
import { summarize, REQUIREMENTS } from '../site/js/grad.js'
import { emptyState } from '../site/js/store.js'

const course = (name, grade, credits = 3, term = '2023-1', category = '전공') => ({ id: name + term, term, name, category, credits, grade })
const state = (patch) => ({ ...emptyState(), ...patch })
const english = (name, score, expires) => summarize(state({ certs: [{ id: '1', name, score, issued: '2026-01-01', expires }] }), new Date('2026-12-26T12:00:00+09:00')).english

test('P는 학점만, 평점에서는 제외', () => {
  const r = summarize(state({ courses: [course('a', 'A+'), course('b', 'B+'), course('c', 'P', 2)] }))
  assert.equal(r.total, 8)
  assert.equal(r.gpa, 4)
})
test('F는 학점 0, 평점에는 0점', () => {
  const r = summarize(state({ courses: [course('a', 'A+'), course('b', 'F')] }))
  assert.equal(r.total, 3)
  assert.equal(r.gpa, 2.25)
})
test('재수강은 마지막 학기만', () => {
  const r = summarize(state({ courses: [course('a', 'A0', 3, '2024-1'), course('a', 'F', 3, '2023-1')] }))
  assert.equal(r.total, 3)
  assert.equal(r.gpa, 4)
})
test('계절학기는 1학기 뒤, 2학기 앞', () => {
  const r = summarize(state({ courses: [course('a', 'F', 3, '2023-2'), course('a', 'A0', 3, '2023-여름')] }))
  assert.equal(r.total, 0)
})
test('전공·교양필수·핵심교양', () => {
  const r = summarize(state({ courses: [course('안전', 'A0'), course('대학수학(1)', 'A0', 3, '2023-1', '교양필수'), course('대학수학(2)', 'A0', 3, '2023-2', '교양필수'), course('Academic English', 'B0', 2, '2023-1', '교양필수'), course('철학', 'A0', 3, '2023-1', '핵심교양')] }))
  assert.equal(r.major, 3)
  assert.equal(r.coreCount, 1)
  assert.equal(r.liberalRequired['대학수학'], true)
  assert.equal(r.liberalRequired['Academic English'], true)
  assert.equal(r.liberalRequired['대학영어회화'], false)
})
test('영어졸업인증 기준', () => {
  for (const [n, s] of [['TOEIC', 700], ['TOEFL iBT', 82], ['TEPS', 313], ['IELTS', 6.5], ['TOEIC Speaking', 130], ['TOEIC Writing', 140], ['OPIc', 'IM2'], ['OPIc', 'IH'], ['OPIc', 'AL']])
    assert.equal(english(n, s), true, `${n} ${s}`)
  assert.equal(english('TOEIC', 699), false)
  assert.equal(english('OPIc', 'IL'), false)
  assert.equal(english('TOEIC', 900, '2026-12-01'), false)
})
test('요건 값', () => {
  assert.equal(REQUIREMENTS.total, 130)
  assert.deepEqual(REQUIREMENTS.major, { single: 72, minor: 60, double: 42 })
  assert.equal(REQUIREMENTS.core, 3)
})
test('기초교양으로 들은 필수 과목도 인정', () => {
  const r = summarize(state({ courses: [course('Academic English', 'B+', 2, '2023-1', '기초교양')] }))
  assert.equal(r.liberalRequired['Academic English'], true)
})

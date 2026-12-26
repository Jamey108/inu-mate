import test from 'node:test'
import assert from 'node:assert/strict'
import { load, save, exportJson, importJson, emptyState, KEY } from '../site/js/store.js'
import { daysLeft, today } from '../site/js/dates.js'

const mem = (init) => { const m = new Map(init ? [[KEY, init]] : []); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } }

test('처음에는 빈 상태이고 기숙사 마감이 들어 있다', () => {
  const { state, error } = load(mem())
  assert.equal(error, null)
  assert.deepEqual(state.deadlines.map((d) => d.date), ['2027-01-11', '2027-01-15', '2027-01-18', '2027-01-04', '2027-01-15'])
})
test('저장한 것을 다시 읽는다', () => {
  const s = mem(); const state = emptyState(); state.routines.push({ id: '1', title: '영어', days: [1] })
  save(s, state)
  assert.equal(load(s).state.routines[0].title, '영어')
})
test('깨진 데이터는 오류를 알리고 원본을 남긴다', () => {
  const s = mem('{oops')
  assert.ok(load(s).error)
  assert.equal(s.getItem(KEY), '{oops')
})
test('잘못된 백업은 거부한다', () => {
  for (const t of ['{"a":1}', 'x', 'null', '{"version":1,"courses":3}']) assert.throws(() => importJson(t), t)
})
test('내보낸 것은 가져올 수 있다', () => assert.deepEqual(importJson(exportJson(emptyState())), emptyState()))
test('D-day는 서울 날짜 기준', () => {
  assert.equal(daysLeft('2027-01-08', new Date('2026-12-26T23:30:00+09:00')), 13)
  assert.equal(today(new Date('2026-12-26T15:30:00Z')), '2026-12-27')
})
test('읽을 수 없는 원본 위에는 저장하지 않는다', () => {
  const s = mem('{oops')
  assert.throws(() => save(s, emptyState()))
  assert.equal(s.getItem(KEY), '{oops')
  save(s, emptyState(), { force: true })
  assert.equal(load(s).error, null)
})
test('항목이 망가진 백업은 거부한다', () => {
  const bad = (patch) => JSON.stringify({ ...emptyState(), ...patch })
  for (const patch of [{ routines: [{}] }, { courses: [{ id: '1', term: '2023-1', credits: 3, grade: 'A0', category: '전공' }] },
    { courses: [{ id: '1', name: 'a', term: 2023, credits: 3, grade: 'A0', category: '전공' }] }, { deadlines: [{ id: '1', title: 'x' }] },
    { certs: [{ id: '1' }] }, { career: null }, { checks: { '2026-01-01': 3 } }])
    assert.throws(() => importJson(bad(patch)), JSON.stringify(patch))
})
test('프로필의 빠진 값은 기본값', () => assert.equal(importJson(JSON.stringify({ ...emptyState(), profile: {} })).profile.majorType, 'single'))
test('가져오기 전 상태를 남긴다', () => {
  const s = mem(); save(s, emptyState())
  const before = s.getItem(KEY)
  save(s, { ...emptyState(), deadlines: [] }, { force: true })
  assert.equal(s.getItem(KEY + '-previous'), before)
})
test('이미 쓰던 폰에도 새 기본 마감이 들어오고, 지운 것은 되살아나지 않는다', () => {
  const old = { ...emptyState(), deadlines: [{ id: 'dorm-pay', title: 'x', date: '2027-01-18' }] }
  delete old.seeded
  const state = load(mem(JSON.stringify(old))).state
  const ids = state.deadlines.map((d) => d.id)
  assert.ok(ids.includes('unipoint-approve'))
  assert.ok(!ids.includes('dorm-apply'))
  state.deadlines = state.deadlines.filter((d) => d.id !== 'unipoint-approve')
  assert.ok(!load(mem(JSON.stringify(state))).state.deadlines.some((d) => d.id === 'unipoint-approve'))
})
test('빼기로 한 기본 마감은 이미 저장된 폰에서도 사라진다', () => {
  const old = { ...emptyState(), deadlines: [{ id: 'kosaf-1st', title: 'x', date: '2027-01-07', source: '기본' }, { id: 'mine', title: 'y', date: '2027-01-07', source: '직접' }] }
  assert.deepEqual(load(mem(JSON.stringify(old))).state.deadlines.map((d) => d.id), ['mine'])
})
import { importGrades } from '../site/js/store.js'
const grades = (courses) => JSON.stringify({ type: 'chaenggim-grades', courses })
const g = { term: '2023-1', name: '물리(1)', category: '기초교양', credits: 3, grade: 'A0' }
test('성적 파일은 과목만 합치고 나머지는 그대로 둔다', () => {
  const state = { ...emptyState(), routines: [{ id: 'r', title: 't', days: [1] }], courses: [{ id: 'a', ...g, grade: 'F' }, { id: 'b', ...g, name: '직접' }] }
  const next = importGrades(state, grades([g]))
  assert.deepEqual(next.courses.map((c) => [c.name, c.grade]), [['직접', 'A0'], ['물리(1)', 'A0']])
  assert.deepEqual(next.routines, state.routines)
  assert.equal(importGrades(next, grades([g])).courses.length, 2)
})
test('성적 파일이 아니거나 값이 이상하면 거절', () => {
  for (const text of ['{}', grades([{ ...g, grade: 'Z' }]), grades([])]) assert.throws(() => importGrades(emptyState(), text))
})

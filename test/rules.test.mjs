import test from 'node:test'
import assert from 'node:assert/strict'
import { isAlert, deadlineFromTitle } from '../site/js/rules.js'

const n = (title, board = '학교') => ({ title, board })

test('장학·기숙사·계절학기는 알림', () => {
  for (const t of ['2027학년도 1학기 기숙사생 선발 안내', '[교외장학] 유한재단 장학생 선발 안내', '동계 계절학기 수강신청 안내', '[안전공학과] 장학생 모집', '[공과대학] 장학금 신청 안내'])
    assert.equal(isAlert(n(t)), true, t)
})
test('남의 것은 알림 제외', () => {
  for (const t of ['[전기공학과] 국가근로장학생 모집 안내', '[공학대학원] 장학금 신청 안내', '[일반대학원] 졸업 안내', '외국인 유학생 장학금 안내', '국가근로장학생 선발 결과 안내', '[국가근로장학금] [사회과학대학] 국가근로장학생 모집', 'GS건설 채용 안내'])
    assert.equal(isAlert(n(t)), false, t)
})
test('다른 학부 행정실 글은 제외', () => {
  assert.equal(isAlert(n('[동북아국제통상물류학부 행정실]교내봉사장학생 추가 모집')), false)
})
test('생활원 게시판은 선발·입사·납부도 알림', () => {
  assert.equal(isAlert(n('2026학년도 동계방학 합격 및 납부 안내', '생활원 선발')), true)
  assert.equal(isAlert(n('연휴 사무실 미운영 안내', '생활원 공지')), false)
})
test('제목의 마감일', () => {
  assert.equal(deadlineFromTitle('모집 안내(~12.30/수 까지)', '2026-12-24'), '2026-12-30')
  assert.equal(deadlineFromTitle('학점교류 안내(~1. 21.(목) 13:00)', '2026-12-23'), '2027-01-21')
  assert.equal(deadlineFromTitle('채용 (~11/9)', '2026-10-28'), '2026-11-09')
  assert.equal(deadlineFromTitle('GS건설 채용 안내', '2026-12-08'), null)
  assert.equal(deadlineFromTitle('안내(~13.45)', '2026-12-08'), null)
})
test('내 학과나 전체 대상 머리말은 통과, 띄어 쓴 수강 신청도 알림', () => {
  for (const t of ['[공과대학 안전공학과] 장학생 모집', '[전체 학과] 장학금 신청', '동계 수강 신청 안내']) assert.equal(isAlert(n(t)), true, t)
})
test('받을 수 없는 종류는 알림에서 뺀다', () => {
  for (const t of ['[국가2] 국가장학금 Ⅱ유형 지급 안내', '동계방학 국가근로장학생 모집', '저소득층 장학생 선발', '기초생활수급자 장학금']) assert.equal(isAlert(n(t)), false, t)
})
import { latestFor } from '../site/js/rules.js'
test('장학금마다 가장 새 공고를 찾는다', () => {
  const list = [{ title: '국가우수장학금(이공계) 선발(~11/24)', date: '2026-11-16' }, { title: '국가우수장학금(이공계) 선발(~5/20)', date: '2027-04-29' }, { title: '국가우수장학금 선발 결과', date: '2027-06-01' }]
  assert.equal(latestFor('국가우수', list).date, '2027-04-29')
  assert.equal(latestFor('유니포인트', list), null)
})

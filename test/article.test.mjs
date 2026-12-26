import test from 'node:test'
import assert from 'node:assert/strict'
import { parseArticle } from '../collector/article.mjs'

const page = `<html><a href="/nav">메뉴</a><div class="view-con"><style>p{}</style>
<p>신청기간: 2027.1.11.&nbsp;~ 1.15.</p><p>학번 202312345 확인</p>
<p><a href="https://forms.gle/abc">신청서 작성</a> <a href="/bbs/x">안내</a> <a href="javascript:void(0)">x</a></p>
<p>문의 https://example.com/q?a=1&amp;b=2</p></div>
<div class="view-file"><a href="/bbs/inu/249/77/download.do">모집요강.hwp</a></div>
<dl><a href="/other">다음글</a></dl></html>`
const d = parseArticle(page, 'https://www.inu.ac.kr/bbs/inu/249/1/artclView')

test('본문 글만 뽑는다', () => {
  assert.match(d.text, /신청기간: 2027\.1\.11\. ~ 1\.15\./)
  assert.doesNotMatch(d.text, /메뉴|p\{\}|다음글/)
})
test('학번처럼 보이는 숫자는 가린다', () => assert.doesNotMatch(d.text, /202312345/))
test('본문 링크와 본문에 적힌 주소를 모은다', () => assert.deepEqual(d.links, [
  { label: '신청서 작성', url: 'https://forms.gle/abc' },
  { label: '안내', url: 'https://www.inu.ac.kr/bbs/x' },
  { label: 'example.com', url: 'https://example.com/q?a=1&b=2' },
]))
test('첨부파일', () => assert.deepEqual(d.files, [{ label: '모집요강.hwp', url: 'https://www.inu.ac.kr/bbs/inu/249/77/download.do' }]))
test('본문이 없으면 null', () => assert.equal(parseArticle('<html></html>', 'https://x/'), null))
test('자격에서 걸리는 공고는 900자 뒤에 적혀 있어도 표시한다', () => {
  const wrap = (s) => parseArticle(`<div class="view-con"><p>${'가'.repeat(1000)}</p><p>${s}</p></div>`, 'https://x/').excluded
  for (const s of ["2027-1학기 학자금 지원구간 '가' 구간 이하(중위소득 70% 이하)", '2026학년도 2학기 학자금 지원구간 5구간 이하 (차상위계층 포함)', '2027 학년도 1 학기 기준 , 2 학년 이하 재학 예정자']) assert.equal(wrap(s), true, s)
  for (const s of ['국가장학금 소득 0~8구간 / 성적향상자는 소득구간 -', '학자금지원구간 통지서 제출', '직전학기 성적 3.5 이상']) assert.equal(wrap(s), false, s)
})

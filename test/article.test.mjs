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

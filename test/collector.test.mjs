import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BOARDS } from '../collector/boards.mjs'
import { parseRss } from '../collector/rss.mjs'
import { merge } from '../collector/merge.mjs'

const fixture = readFileSync(new URL('./fixtures/board.xml', import.meta.url), 'utf8')
const a = { id: '200', title: 'a', url: 'https://x/a', date: '2026-12-20', board: '학과' }
const old = { id: '100', title: 'old', url: 'https://x/o', date: '2026-01-01', board: '학과' }

test('RSS를 파싱한다', () => {
  const n = parseRss(fixture, BOARDS[0])[0]
  assert.equal(n.id, '434931')
  assert.equal(n.date, '2026-12-17')
  assert.match(n.title, /부전공 졸업연기/)
  assert.match(n.url, /^https:\/\/www\.inu\.ac\.kr\/bbs\/safety\/358\/434931\/artclView/)
})
test('빈 응답은 빈 목록', () => assert.deepEqual(parseRss('', BOARDS[0]), []))
test('첫 실행은 새 글이 없다', () => assert.equal(merge(null, [a]).fresh.length, 0))
test('날짜가 오래돼도 처음 본 ID는 새 글', () => assert.deepEqual(merge({ notices: [a] }, [a, old]).fresh, [old]))
test('같은 ID는 한 번만', () => {
  const r = merge({ notices: [], boards: ['학과'] }, [a, { ...a, board: '학교' }])
  assert.equal(r.data.notices.length, 1)
  assert.equal(r.fresh.length, 1)
})
test('응답에서 빠진 글은 유지', () => assert.equal(merge({ notices: [a] }, []).data.notices.length, 1))
test('제목이 바뀌면 제목 갱신, 새 글 아님', () => {
  const r = merge({ notices: [a] }, [{ ...a, title: '[수정] x' }])
  assert.equal(r.data.notices[0].title, '[수정] x')
  assert.equal(r.fresh.length, 0)
})
test('처음 성공한 게시판의 옛 글은 새 글이 아니다', () => {
  const r = merge({ notices: [a] }, [a, { ...old, board: '생활원' }])
  assert.equal(r.fresh.length, 0)
})

test('게시판이 멈춘 동안 새 글이 쌓여도 그 게시판 글은 지키고 복귀 때 알림이 없다', () => {
  const mk = (board, from, n, date) => Array.from({ length: n }, (_, i) => ({ id: String(from + i), title: 't', url: 'u', date, board }))
  const dorm = mk('생활원', 1, 30, '2026-01-01')
  let data = merge(null, [...dorm, ...mk('학교', 1000, 30, '2026-02-01')]).data
  for (let day = 1; day <= 20; day++) data = merge(data, mk('학교', 1000 + day * 30, 30, '2026-03-01')).data
  assert.equal(merge(data, dorm).fresh.length, 0)
})
test('게시판별 마지막 성공 시각을 남긴다', () => {
  const first = merge(null, [a], new Date('2026-12-01T00:00:00Z')).data
  const next = merge(first, [{ ...old, board: '생활원' }], new Date('2026-12-03T00:00:00Z')).data
  assert.equal(next.boardsOk['학과'], '2026-12-01T00:00:00.000Z')
  assert.equal(next.boardsOk['생활원'], '2026-12-03T00:00:00.000Z')
})
test('장학 게시판도 직접 읽는다', () => assert.ok(BOARDS.some((b) => b.path === 'inu/249')))

import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPayload, notify } from '../collector/notify.mjs'

const n = (title) => ({ id: title, title, url: 'https://x/' + title, board: '학교' })

test('알림 대상이 없으면 null', () => assert.equal(buildPayload([n('GS건설 채용 안내')]), null))
test('1건은 제목과 원문 링크', () => {
  const p = buildPayload([n('장학금 신청 안내')])
  assert.equal(p.body, '장학금 신청 안내')
  assert.equal(p.url, 'https://x/장학금 신청 안내')
})
test('여러 건은 첫 제목 외 N건, 앱의 공지 탭으로', () => {
  const p = buildPayload([n('장학금 A'), n('장학금 B'), n('장학금 C')])
  assert.equal(p.body, '장학금 A 외 2건')
  assert.equal(p.url, './#notices')
})
test('구독 만료는 던지지 않는다', async () => {
  const send = async () => { throw Object.assign(new Error('gone'), { statusCode: 410 }) }
  assert.equal(await notify({ title: 't', body: 'b' }, {}, send), 'expired')
})
test('다른 전송 오류도 수집을 막지 않는다', async () => {
  const send = async () => { throw new Error('network') }
  const lines = []
  assert.equal(await notify({ title: 't', body: 'b' }, {}, send, 0, (line) => lines.push(line)), 'failed')
  assert.equal(lines.length, 3)
})
test('일시적인 실패는 세 번까지 다시 보낸다', async () => {
  let calls = 0
  const send = async () => { if (++calls < 3) throw new Error('network') }
  assert.equal(await notify({ title: 't' }, {}, send, 0, () => {}), 'sent')
  assert.equal(calls, 3)
})
import { cleanKey } from '../collector/notify.mjs'
test('붙여넣으며 섞인 공백과 따옴표는 걷어낸다', () => {
  const key = 'A'.repeat(43)
  assert.equal(cleanKey(`  "${key}"\r\n`), key)
})
test('형식이 다르면 값을 드러내지 않고 알려준다', () => {
  assert.throws(() => cleanKey('hello world'), (e) => /VAPID_PRIVATE_KEY/.test(e.message) && !/hello/.test(e.message))
})
import { reachable } from '../collector/notify.mjs'
test('자격에서 걸리는 새 글은 알리지 않는다', () => {
  assert.deepEqual(reachable([{ id: '1' }, { id: '2' }], { 1: { excluded: true } }), [{ id: '2' }])
})

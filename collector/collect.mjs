import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { BOARDS } from './boards.mjs'
import { parseRss } from './rss.mjs'
import { merge } from './merge.mjs'

const DATA = 'site/data/notices.json'

async function fetchBoard(board) {
  const res = await fetch(`https://${board.host}/bbs/${board.path}/rssList.do?row=30`, { signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const notices = parseRss(await res.text(), board)
  if (!notices.length) throw new Error('글이 없는 응답')
  return notices
}

const results = await Promise.allSettled(BOARDS.map(fetchBoard))
results.forEach((r, i) => console.log(`${BOARDS[i].path}: ${r.status === 'fulfilled' ? r.value.length + '건' : '실패 ' + (r.reason.cause?.code ?? r.reason.message)}`))
const fetched = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
if (!fetched.length) {
  console.error('모든 게시판 수집 실패')
  process.exit(1)
}

const prev = await readFile(DATA, 'utf8').then(JSON.parse, (e) => {
  if (e.code === 'ENOENT') return null
  throw e
})
const { data, fresh } = merge(prev, fetched)
await mkdir('site/data', { recursive: true })
await mkdir('private', { recursive: true })
// 수집 시각은 매번 갱신한다 (앱의 24시간 경고용)
await writeFile(DATA, JSON.stringify(data, null, 1))
await writeFile('private/fresh.json', JSON.stringify(fresh))
console.log(`저장 ${data.notices.length}건, 새 글 ${fresh.length}건`)
results.forEach((r, i) => { if (r.status === 'rejected') console.log(`::warning::${BOARDS[i].label} 게시판 수집 실패`) })

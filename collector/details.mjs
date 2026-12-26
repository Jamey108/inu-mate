// 챙길 공지의 원문을 한 번만 읽어 앱에서 바로 보여줄 수 있게 저장한다
import { readFile, writeFile } from 'node:fs/promises'
import { parseArticle } from './article.mjs'
import { isAlert } from '../site/js/rules.js'

const DATA = 'site/data/details.json'
const PER_RUN = 60

const { notices } = JSON.parse(await readFile('site/data/notices.json', 'utf8'))
const old = await readFile(DATA, 'utf8').then(JSON.parse, () => ({}))
const wanted = notices.filter(isAlert)
const details = Object.fromEntries(wanted.filter((n) => old[n.id]).map((n) => [n.id, old[n.id]]))
let failed = 0
for (const n of wanted.filter((n) => !details[n.id]).slice(0, PER_RUN)) {
  try {
    const res = await fetch(n.url, { signal: AbortSignal.timeout(20_000) })
    const parsed = res.ok ? parseArticle(await res.text(), res.url) : null
    if (parsed) details[n.id] = parsed
    else failed++
  } catch {
    failed++
  }
}
await writeFile(DATA, JSON.stringify(details, null, 1))
console.log(`공지 내용 ${Object.keys(details).length}건 저장, 실패 ${failed}건`)

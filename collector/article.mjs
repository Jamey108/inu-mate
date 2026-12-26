// 공지 원문에서 본문, 링크, 첨부파일을 뽑는다
import { outOfReach } from '../site/js/rules.js'

const TEXT_LIMIT = 900
const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', middot: '·', bull: '•', rarr: '→', rArr: '⇒', hellip: '…', times: '×', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', sim: '~' }
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (all, e) => {
  if (e[0] !== '#') return ENTITIES[e] ?? all
  const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))
  return code <= 0x10ffff ? String.fromCodePoint(code) : all
})
const plain = (html) => decode(html.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim()

function anchors(html, base) {
  return [...html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].flatMap(([, href, inner]) => {
    try {
      const url = new URL(decode(href), base)
      return /^https?:$/.test(url.protocol) ? [{ label: plain(inner).slice(0, 60) || url.hostname, url: url.href }] : []
    } catch {
      return []
    }
  })
}

export function parseArticle(html, base) {
  const start = html.indexOf('class="view-con"')
  if (start < 0) return null
  const open = html.indexOf('>', start) + 1
  const file = html.indexOf('class="view-file"', open)
  const end = file < 0 ? html.length : html.lastIndexOf('<', file)
  const body = html.slice(open, end).replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, '')
  const lines = decode(body.replace(/<\/(p|div|tr|li|h\d)>|<br\s*\/?>/gi, '\n').replace(/<\/t[dh]>/gi, ' ').replace(/<[^>]*>/g, ''))
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')
  const links = anchors(body, base)
  for (const [url] of lines.matchAll(/https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/g)) {
    const clean = url.replace(/[.,)\]]+$/, '')
    try { links.push({ label: new URL(clean).hostname, url: new URL(clean).href }) } catch { /* 주소가 아님 */ }
  }
  // 남의 학번이 공개 저장소에 옮겨지지 않게 가린다
  const masked = lines.replace(/(?<!\d)20\d{7}(?!\d)/g, '*********')
  const tail = file < 0 ? '' : html.slice(file, html.indexOf('class="row next"', file) > 0 ? html.indexOf('class="row next"', file) : file + 8000)
  return {
    excluded: outOfReach(lines),
    text: masked.length > TEXT_LIMIT ? masked.slice(0, TEXT_LIMIT) + '…' : masked,
    links: [...new Map(links.map((l) => [l.url, l])).values()].slice(0, 8),
    files: anchors(tail, base).filter((a) => a.url.includes('download.do')).slice(0, 6),
  }
}

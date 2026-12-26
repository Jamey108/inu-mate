import { XMLParser } from 'fast-xml-parser'

const parser = new XMLParser({ parseTagValue: false, isArray: (name) => name === 'item' })
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function parseRss(xml, board) {
  const items = xml.trim() ? parser.parse(xml.trim())?.rss?.channel?.item ?? [] : []
  return items.flatMap((item) => {
    const url = String(item.link ?? '').trim()
    const id = url.match(/\/(\d+)\/artclView/)?.[1]
    const d = String(item.pubDate ?? '').match(/(\d{1,2}) (\w{3}) (\d{4})/)
    if (!id || !d) return []
    const month = String(MONTHS.indexOf(d[2]) + 1).padStart(2, '0')
    return [{ id, title: String(item.title ?? '').trim(), url, date: `${d[3]}-${month}-${d[1].padStart(2, '0')}`, board: board.label }]
  })
}

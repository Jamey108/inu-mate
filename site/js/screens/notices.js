import { h, uid, onSubmit, ddayText } from '../dom.js'
import { daysLeft } from '../dates.js'
import { isAlert, deadlineFromTitle } from '../rules.js'
import { isInstalled, pushSupported, subscribe } from '../push.js'

let data = null
let details = {}
const opened = new Set()
let onlyMine = true
let query = ''
let board = ''
let limit = 30

function pushBox() {
  const out = h('div')
  const enable = async () => {
    try {
      const json = await subscribe()
      out.replaceChildren(h('p', {}, '알림이 켜졌습니다. 아래 내용을 GitHub 저장소의 PUSH_SUBSCRIPTION 비밀값에 붙여넣으세요.'),
        h('textarea', { readOnly: true, value: json }),
        h('button', { onclick: () => navigator.clipboard.writeText(json) }, '복사'))
    } catch (e) {
      out.replaceChildren(h('p', { className: 'alert' }, e.message))
    }
  }
  if (!isInstalled()) out.append(h('p', { className: 'sub' }, '알림을 받으려면 Safari의 공유 버튼 → 홈 화면에 추가 후, 그 아이콘으로 여세요.'))
  else if (!pushSupported()) out.append(h('p', { className: 'sub' }, '이 기기는 알림을 지원하지 않습니다.'))
  else out.append(h('button', { className: 'primary', onclick: enable }, '알림 켜기'))
  return out
}

const outside = (href, text, className) => h('a', { href, className, target: '_blank', rel: 'noopener' }, text)
const safe = (url) => /^https?:\/\//.test(url)

function detailBox(n) {
  const d = details[n.id]
  const due = deadlineFromTitle(n.title, n.date)
  const dorm = /기숙사|생활원/.test(n.title) || n.board.startsWith('생활원')
  return h('div', { className: 'detail' },
    due && h('p', {}, h('strong', {}, `마감 ${due} (${ddayText(daysLeft(due))})`), h('small', {}, '제목에서 읽은 날짜입니다. 원문을 확인하세요.')),
    d?.text ? h('p', { className: 'excerpt' }, d.text) : h('p', { className: 'sub' }, '내용을 아직 가져오지 못했습니다. 원문에서 확인하세요.'),
    d?.links.filter((l) => safe(l.url)).map((l) => h('p', {}, outside(l.url, l.label))),
    d?.files.filter((f) => safe(f.url)).map((f) => h('p', {}, outside(f.url, `첨부: ${f.label}`))),
    h('div', { className: 'row' },
      safe(n.url) && outside(n.url, '원문 보기', 'button'),
      outside('https://portal.inu.ac.kr', '포털 로그인', 'button'),
      dorm && outside('https://dorm.inu.ac.kr', '생활원 홈페이지', 'button')))
}

export default function render(root, state, update) {
  const list = h('ul')
  const status = h('p', { className: 'sub' }, '공지를 불러오는 중입니다.')

  const addForm = (n) => h('form', { onsubmit: onSubmit(({ date }) => update((s) => s.deadlines.push({ id: uid(), title: n.title, date, source: '공지' }))) },
    h('input', { type: 'date', name: 'date', required: true, value: deadlineFromTitle(n.title, n.date) ?? '', 'aria-label': '마감 날짜' }),
    h('button', { className: 'primary' }, '저장'),
    deadlineFromTitle(n.title, n.date) && h('small', {}, '제목에서 읽은 날짜입니다. 원문을 확인하세요.'))

  const boards = h('select', { 'aria-label': '게시판', onchange: (e) => { board = e.target.value; limit = 30; fill() } })
  const more = h('button', { onclick: () => { limit += 30; fill() } }, '더 보기')

  const fill = () => {
    if (!data) return
    boards.replaceChildren(...['', ...data.boards].map((b) => h('option', { value: b, selected: b === board }, b || '모든 게시판')))
    const matched = data.notices.filter((n) => (!onlyMine || (isAlert(n) && !details[n.id]?.excluded)) && (!board || n.board === board) && n.title.toLowerCase().includes(query.toLowerCase()))
    const shown = matched.slice(0, limit)
    more.hidden = matched.length <= limit
    list.replaceChildren(...shown.map((n) => {
      const item = h('li', {}, h('span', { className: 'body' },
        h('button', { className: 'title', 'aria-expanded': String(opened.has(n.id)), onclick: (e) => {
          const li = e.target.closest('li')
          if (opened.delete(n.id)) li.querySelector('.detail').remove()
          else { opened.add(n.id); li.append(detailBox(n)) }
          e.target.setAttribute('aria-expanded', String(opened.has(n.id)))
        } }, n.title),
        h('small', {}, `${n.board}, ${n.date}`)),
      h('button', { className: 'quiet', onclick: (e) => { e.target.replaceWith(h('span')); item.querySelector('.body').append(addForm(n)) } }, '마감 추가'))
      if (opened.has(n.id)) item.append(detailBox(n))
      return item
    }))
    const age = (Date.now() - Date.parse(data.updatedAt)) / 3_600_000
    status.className = age > 24 ? 'alert' : 'sub'
    const stale = Object.entries(data.boardsOk ?? {}).filter(([, t]) => Date.now() - Date.parse(t) > 86_400_000).map(([b]) => b)
    if (stale.length) status.className = 'alert'
    status.textContent = `${stale.length ? `${stale.join(', ')} 게시판은 하루 넘게 읽지 못했습니다. ` : ''}`
    status.textContent += `${new Date(data.updatedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })} 수집${age > 24 ? '. 하루 넘게 갱신되지 않았습니다.' : ''}${shown.length ? '' : ' 해당하는 공지가 없습니다.'}`
  }

  const toggle = (label, value) => h('button', { 'aria-pressed': String(onlyMine === value), onclick: (e) => {
    onlyMine = value
    for (const b of e.target.parentNode.children) b.setAttribute('aria-pressed', String(b === e.target))
    fill()
  } }, label)

  root.append(h('h1', {}, '공지'), pushBox(),
    h('div', { className: 'row' }, toggle('챙길 것', true), toggle('전체', false), boards),
    h('div', { className: 'row' }, h('input', { type: 'search', placeholder: '제목 검색', value: query, 'aria-label': '제목 검색', style: 'flex:1', oninput: (e) => { query = e.target.value; fill() } })),
    status, list, more)

  fill()
  fetch('data/details.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).then((d) => { details = d; fill() }).catch(() => {})
  fetch('data/notices.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((d) => { data = d; fill() })
    .catch(() => { if (!data) { status.className = 'alert'; status.textContent = '공지를 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요.' } })
}

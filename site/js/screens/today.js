import { h, uid, onSubmit, ddayText } from '../dom.js'
import { today, daysLeft, weekday } from '../dates.js'

const DAYS = '일월화수목금토'

export default function render(root, state, update) {
  const date = today()
  const upcoming = state.deadlines.filter((d) => daysLeft(d.date) >= 0).sort((a, b) => a.date.localeCompare(b.date))
  const routines = state.routines.filter((r) => r.days.includes(weekday(date)))
  const done = new Set(state.checks[date] ?? [])
  const next = upcoming[0]
  const left = next && daysLeft(next.date)

  const addRoutine = onSubmit(({ title }) => {
    const days = [...root.querySelectorAll('[name=day]:checked')].map((c) => Number(c.value))
    if (title.trim() && days.length) update((s) => s.routines.push({ id: uid(), title: title.trim(), days }))
  })

  root.append(h('div', {},
    h('h1', {}, new Date(date).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC' })),
    next
      ? h('div', { className: `sign${left <= 14 ? ' near' : ''}${left <= 3 ? ' urgent' : ''}` }, h('div', {}, h('strong', {}, ddayText(left)), h('p', {}, next.title), h('small', {}, next.date)))
      : h('p', { className: 'sub' }, '다가오는 마감이 없습니다.'),

    h('h2', {}, routines.length ? `오늘 할 일 ${routines.filter((r) => done.has(r.id)).length}/${routines.length}` : '오늘 할 일'),
    routines.length === 0 && h('p', { className: 'sub' }, '아래에서 매일 할 일을 추가하세요.'),
    h('ul', {}, routines.map((r) => h('li', { className: done.has(r.id) ? 'done' : '' },
      h('input', { type: 'checkbox', id: r.id, checked: done.has(r.id), onchange: (e) => update((s) => {
        const set = new Set(s.checks[date] ?? [])
        e.target.checked ? set.add(r.id) : set.delete(r.id)
        s.checks[date] = [...set]
      }) }),
      h('label', { className: 'body', htmlFor: r.id }, r.title),
      h('button', { className: 'quiet', onclick: () => confirm(`'${r.title}' 삭제할까요?`) && update((s) => { s.routines = s.routines.filter((x) => x.id !== r.id) }) }, '삭제')))),
    h('form', { onsubmit: addRoutine },
      h('input', { name: 'title', placeholder: '예: 영어 단어 30개', required: true, 'aria-label': '할 일' }),
      h('div', { className: 'row' }, [...DAYS].map((d, i) => h('label', {}, h('input', { type: 'checkbox', name: 'day', value: String(i), checked: true }), d))),
      h('button', { className: 'primary' }, '할 일 추가')),

    h('h2', {}, '마감'),
    h('ul', {}, upcoming.map((d) => h('li', {},
      h('span', { className: `dday${daysLeft(d.date) <= 3 ? ' urgent' : ''}` }, ddayText(daysLeft(d.date))),
      h('span', { className: 'body' }, d.title, h('small', {}, d.date)),
      h('button', { className: 'quiet', onclick: () => confirm(`'${d.title}' 삭제할까요?`) && update((s) => { s.deadlines = s.deadlines.filter((x) => x.id !== d.id) }) }, '삭제')))),
    h('form', { onsubmit: onSubmit(({ title, date }) => update((s) => s.deadlines.push({ id: uid(), title, date, source: '직접' }))) },
      h('input', { name: 'title', placeholder: '마감 이름', required: true, 'aria-label': '마감 이름' }),
      h('input', { name: 'date', type: 'date', required: true, 'aria-label': '마감 날짜' }),
      h('button', {}, '마감 추가')),
  ))
}

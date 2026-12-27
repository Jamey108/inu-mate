import { h, ddayText } from '../dom.js'
import { daysLeft } from '../dates.js'

let data = null
let exams = null

const md = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`
const span = ([from, to]) => `${md(from)}~${md(to)}`

function examSection(state, update) {
  const box = h('div', {}, h('p', { className: 'sub' }, '시험 일정을 불러오는 중입니다.'))
  const add = (round, kind, label, [from, to]) => {
    const id = `exam-2027-${round.name}-${kind}`
    if (daysLeft(to) < 0) return null
    if (state.deadlines.some((d) => d.id === id)) return h('small', {}, `${label} 접수 마감: 오늘 화면에 있음`)
    return h('button', { onclick: () => update((s) => s.deadlines.push({ id, title: `${round.name} ${label} 원서접수 마감 (${md(from)}부터, 18시)`, date: to, source: '시험' })) }, `${label} 접수일 오늘 화면에 추가`)
  }
  const fill = () => box.replaceChildren(
    h('h2', {}, exams.title),
    ...exams.who.map((w) => h('p', {}, w)),
    h('ul', {}, exams.rounds.map((r) => h('li', {}, h('span', { className: 'body' },
      h('strong', {}, `${r.name} ${daysLeft(r.writtenApply[1]) < 0 ? '(필기 접수 마감)' : daysLeft(r.writtenApply[0]) > 0 ? `필기 접수 ${ddayText(daysLeft(r.writtenApply[0]))}` : '필기 접수 중'}`),
      h('small', {}, `필기 접수 ${span(r.writtenApply)}, 시험 ${span(r.written)}, 발표 ${md(r.writtenResult)}`),
      h('small', {}, `실기 접수 ${span(r.practicalApply)}, 시험 ${span(r.practical)}`),
      h('small', {}, `${r.note}. 최종 발표 ${md(r.result[0])} 또는 ${md(r.result[1])}`),
      h('span', { className: 'row' }, add(r, 'w', '필기', r.writtenApply), add(r, 'p', '실기', r.practicalApply)))))),
    h('p', { className: 'sub' }, exams.note, ' ', h('a', { href: exams.source, target: '_blank', rel: 'noopener' }, '큐넷 열기')))
  if (exams) fill()
  else fetch('data/exams.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => { exams = d; fill() })
    .catch(() => box.replaceChildren(h('p', { className: 'alert' }, '시험 일정을 불러오지 못했습니다.')))
  return box
}

export default function render(root, state, update) {
  const box = h('div', {}, h('p', { className: 'sub' }, '불러오는 중입니다.'))
  root.append(h('h1', {}, '취업 준비'), examSection(state, update), box)
  const fill = () => box.replaceChildren(...data.roles.flatMap((role) => [
    h('h2', {}, `${role.name} ${role.items.filter((i) => state.career[i.title]).length}/${role.items.length}`),
    h('ul', {}, role.items.map((i, n) => h('li', {},
      h('input', { type: 'checkbox', id: `${role.name}-${n}`, checked: !!state.career[i.title], onchange: (e) => update((s) => { s.career[i.title] = e.target.checked }) }),
      h('label', { className: 'body', htmlFor: `${role.name}-${n}` }, i.title, h('small', {}, i.why)),
      h('a', { href: i.source, target: '_blank', rel: 'noopener' }, '출처')))),
  ]))
  if (data) fill()
  else fetch('data/career.json').then((r) => r.json()).then((d) => { data = d; fill() })
    .catch(() => box.replaceChildren(h('p', { className: 'alert' }, '준비 목록을 불러오지 못했습니다.')))
}

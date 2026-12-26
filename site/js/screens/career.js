import { h } from '../dom.js'

let data = null

export default function render(root, state, update) {
  const box = h('div', {}, h('p', { className: 'sub' }, '불러오는 중입니다.'))
  root.append(h('h1', {}, '취업 준비'), box)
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

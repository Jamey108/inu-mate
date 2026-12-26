import { h } from './dom.js'
import { load, save, KEY } from './store.js'
import { today as todayDate } from './dates.js'
import today from './screens/today.js'
import notices from './screens/notices.js'
import grad from './screens/grad.js'
import career from './screens/career.js'

const screens = { today, notices, grad, career }
let { state, error } = load(localStorage)
const root = document.getElementById('screen')
const current = () => (location.hash.slice(1) in screens ? location.hash.slice(1) : 'today')

function update(change, options) {
  const next = structuredClone(state)
  change(next)
  try {
    save(localStorage, next, options)
    state = next
    if (options?.force) error = null
  } catch (e) {
    alert(e.message)
  }
  draw()
}

let drawnOn = todayDate()
function draw() {
  drawnOn = todayDate()
  const name = current()
  for (const a of document.querySelectorAll('#tabs a')) a.toggleAttribute('aria-current', a.hash === '#' + name)
  const box = h('div')
  if (error) box.append(h('div', { className: 'alert' }, h('p', {}, error),
    h('div', { className: 'row' },
      h('button', { onclick: () => navigator.clipboard.writeText(localStorage.getItem(KEY)) }, '원본 복사'),
      h('button', { onclick: () => confirm('저장된 내용을 지우고 새로 시작할까요?') && update(() => {}, { force: true }) }, '새로 시작'))))
  const body = h('div')
  box.append(body)
  root.replaceChildren(box)
  screens[name](body, state, update)
}

addEventListener('hashchange', () => { draw(); scrollTo(0, 0) })
// 날짜가 바뀐 뒤 앱을 다시 열 때만 새로 그린다 (다른 앱에 다녀와도 입력 중인 내용은 남는다)
document.addEventListener('visibilitychange', () => { if (!document.hidden && todayDate() !== drawnOn) draw() })
draw()
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js')

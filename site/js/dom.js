// 외부에서 온 글자는 항상 텍스트 노드로만 넣는다
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k in el && k !== 'list') el[k] = v
    else if (v !== false && v != null) el.setAttribute(k, v)
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false))
  return el
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const onSubmit = (fn) => (e) => { e.preventDefault(); fn(Object.fromEntries(new FormData(e.target))) }
export const ddayText = (n) => (n === 0 ? 'D-day' : n > 0 ? `D-${n}` : `D+${-n}`)

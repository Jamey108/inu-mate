import { h, uid, onSubmit, ddayText } from '../dom.js'
import { daysLeft } from '../dates.js'
import { summarize, REQUIREMENTS, ENGLISH, GRADES } from '../grad.js'
import { latestFor, deadlineFromTitle } from '../rules.js'
import { exportJson, importJson, importGrades, KEY } from '../store.js'

let scholarships = null

function latestLine(s, notices) {
  const n = s.match && latestFor(s.match, notices)
  if (!n || !/^https?:\/\//.test(n.url)) return null
  const due = deadlineFromTitle(n.title, n.date)
  return h('small', {}, due ? (daysLeft(due) < 0 ? '지난 공고 ' : `새 공고 ${ddayText(daysLeft(due))} `) : '최근 공고 ', h('a', { href: n.url, target: '_blank', rel: 'noopener' }, n.title))
}

function scholarshipList() {
  const list = h('ul', {}, h('li', {}, '불러오는 중입니다.'))
  let notices = []
  const fill = () => list.replaceChildren(...scholarships.map((s) => h('li', {}, h('span', { className: 'body' },
    h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.name), h('small', {}, s.amount), h('small', {}, s.condition), h('small', {}, s.when), latestLine(s, notices)))))
  if (scholarships) fill()
  else fetch('data/scholarships.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => { scholarships = d; fill() })
    .catch(() => list.replaceChildren(h('li', {}, '장학 목록을 불러오지 못했습니다.')))
  fetch('data/notices.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => { notices = d.notices; if (scholarships) fill() }).catch(() => {})
  return list
}

const CATEGORIES = ['전공', '기초교양', '교양필수', '핵심교양', '심화교양', '일반선택']
const select = (name, options, label) => h('select', { name, 'aria-label': label }, options.map((o) => h('option', {}, o)))
const input = (name, placeholder, more = {}) => h('input', { name, placeholder, 'aria-label': placeholder, ...more })

const bar = (label, value, need) => h('li', {}, h('span', { className: 'body' }, label,
  h('small', { className: value >= need ? 'ok' : '' }, value >= need ? `채움 (${value}/${need})` : `${value}/${need}, ${need - value} 남음`),
  h('progress', { max: need, value: Math.min(value, need) })))
const flag = (label, ok, detail) => h('li', {}, h('span', { className: 'body' }, label, detail && h('small', {}, detail)), h('span', { className: ok ? 'ok' : 'sub' }, ok ? '채움' : '남음'))

async function backup(state) {
  const file = new File([exportJson(state)], 'chaenggim-backup.json', { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {})
  h('a', { href: URL.createObjectURL(file), download: file.name }).click()
}

export default function render(root, state, update) {
  const r = summarize(state)
  const { majorType, scholarshipGpa } = state.profile
  const remove = (key, item) => h('button', { className: 'quiet', onclick: () => confirm(`'${item.name}' 삭제할까요?`) && update((s) => { s[key] = s[key].filter((x) => x.id !== item.id) }) }, '삭제')
  const restore = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const next = importJson(await file.text())
      if (confirm('지금 저장된 내용을 백업 파일로 바꿀까요?')) update((s) => Object.assign(s, next), { force: true })
    } catch (err) {
      alert(`가져오지 못했습니다: ${err.message}`)
    }
  }

  const loadGrades = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const next = importGrades(state, await file.text())
      update((s) => { s.courses = next.courses })
    } catch (err) {
      alert(`가져오지 못했습니다: ${err.message}`)
    }
  }

  root.append(
    h('h1', {}, '졸업·장학'),
    h('p', { className: 'sub' }, '안전공학과 졸업요건 페이지 기준입니다. 최종 확인은 학과에서 하세요.'),
    h('div', { className: 'row' }, h('label', {}, '전공 형태 '), h('select', { onchange: (e) => update((s) => { s.profile.majorType = e.target.value }) },
      [['single', '단일전공'], ['minor', '부전공'], ['double', '복수전공']].map(([v, t]) => h('option', { value: v, selected: v === majorType }, t)))),
    h('ul', {},
      bar('총 학점', r.total, REQUIREMENTS.total),
      bar('전공 학점', r.major, REQUIREMENTS.major[majorType]),
      h('li', {}, h('span', { className: 'body' }, '교양 학점'), h('span', { className: 'sub' }, `${r.total - r.major}학점`)),
      bar('핵심교양 과목', r.coreCount, REQUIREMENTS.core),
      Object.entries(r.liberalRequired).map(([name, ok]) => flag(name, ok, '교양필수')),
      flag('영어졸업인증', r.english, `TOEIC ${ENGLISH.TOEIC}, TOEIC Speaking ${ENGLISH['TOEIC Speaking']}, OPIc IM 이상 등`),
      h('li', {}, h('input', { type: 'checkbox', id: 'thesis', checked: r.thesis, onchange: (e) => update((s) => { s.profile.thesisPassed = e.target.checked }) }), h('label', { className: 'body', htmlFor: 'thesis' }, '졸업논문 통과'))),

    h('h2', {}, `평점 ${r.gpa?.toFixed(2) ?? '없음'}`),
    h('div', { className: 'row' }, h('label', {}, '장학 목표 평점 '), h('input', { type: 'number', step: '0.01', min: '0', max: '4.5', value: scholarshipGpa ?? '', style: 'width:110px', onchange: (e) => update((s) => { s.profile.scholarshipGpa = e.target.value === '' ? null : Number(e.target.value) }) }),
      scholarshipGpa != null && r.gpa != null && h('span', { className: r.gpa >= scholarshipGpa ? 'ok' : '' }, r.gpa >= scholarshipGpa ? '목표 이상' : `${(scholarshipGpa - r.gpa).toFixed(2)} 부족`)),
    h('small', {}, '누적 평점입니다. 장학금마다 직전 학기 기준인 경우가 있습니다.'),

    h('h2', {}, '장학금'),
    scholarshipList(),

    h('h2', {}, `과목 ${state.courses.length}`),
    h('div', { className: 'row' }, h('label', {}, '포털 성적 파일 불러오기 ', h('input', { type: 'file', accept: '.json,application/json', onchange: loadGrades }))),
    h('form', { onsubmit: onSubmit((v) => update((s) => s.courses.push({ id: uid(), ...v, credits: Number(v.credits) }))) },
      input('term', '학기 (예: 2023-1, 2023-여름)', { required: true, pattern: '20\\d\\d-(1|2|여름|겨울)' }),
      input('name', '과목명', { required: true }),
      select('category', CATEGORIES, '이수구분'),
      input('credits', '학점', { type: 'number', min: '0.5', max: '9', step: '0.5', required: true }),
      select('grade', Object.keys(GRADES), '성적'),
      h('button', { className: 'primary' }, '과목 추가')),
    h('ul', {}, [...state.courses].sort((a, b) => b.term.localeCompare(a.term)).map((c) => h('li', {},
      h('span', { className: 'body' }, c.name, h('small', {}, `${c.term}, ${c.category}, ${c.credits}학점`)), h('strong', {}, c.grade), remove('courses', c)))),

    h('h2', {}, '자격증과 어학점수'),
    h('ul', {}, state.certs.map((c) => h('li', {},
      h('span', { className: 'body' }, `${c.name} ${c.score ?? ''}`, h('small', {}, c.expires ? `만료 ${c.expires} (${ddayText(daysLeft(c.expires))})` : `취득 ${c.issued}`)), remove('certs', c)))),
    h('form', { onsubmit: onSubmit((v) => update((s) => s.certs.push({ id: uid(), ...v }))) },
      input('name', '이름 (예: TOEIC)', { required: true, list: 'exams' }),
      h('datalist', { id: 'exams' }, [...Object.keys(ENGLISH), '산업안전기사', '건설안전기사'].map((n) => h('option', { value: n }))),
      input('score', '점수나 등급'),
      h('label', {}, '취득일 ', input('issued', '취득일', { type: 'date', required: true })),
      h('label', {}, '만료일 ', input('expires', '만료일', { type: 'date' })),
      h('button', {}, '자격증 추가')),

    h('h2', {}, '백업'),
    h('p', { className: 'sub' }, '데이터는 이 폰에만 있습니다. 가끔 파일로 저장해 두세요.'),
    h('div', { className: 'row' }, h('button', { onclick: () => backup(state) }, '백업 파일 만들기'), h('label', {}, '백업 가져오기 ', h('input', { type: 'file', accept: '.json,application/json', onchange: restore })),
      localStorage.getItem(KEY + '-previous') && h('button', { onclick: () => {
        try {
          const previous = importJson(localStorage.getItem(KEY + '-previous'))
          if (confirm('가져오기 전 상태로 되돌릴까요?')) update((s) => Object.assign(s, previous), { force: true })
        } catch (err) { alert(err.message) }
      } }, '가져오기 전으로 되돌리기')),
  )
}

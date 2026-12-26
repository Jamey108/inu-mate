// 개인 데이터는 이 폰에만 저장한다
import { GRADES } from './grad.js'

export const KEY = 'inu-mate'
const LISTS = ['routines', 'deadlines', 'courses', 'certs']

// 처음 세 개는 첫 배포 때부터 있던 것
const DEFAULT_DEADLINES = [
  { id: 'dorm-apply', title: '1학기 기숙사 신청 마감 (재학생)', date: '2027-01-11', source: '기본' },
  { id: 'dorm-result', title: '1학기 기숙사 합격 발표 (재학생)', date: '2027-01-15', source: '기본' },
  { id: 'dorm-pay', title: '1학기 기숙사비 납부 마감 (재학생)', date: '2027-01-18', source: '기본' },
  { id: 'unipoint-approve', title: '유니포인트 활동 승인 마감 (17시)', date: '2027-01-04', source: '기본' },
  { id: 'unipoint-apply', title: '유니포인트장학금 신청 마감 (1/11부터, 17시)', date: '2027-01-15', source: '기본' },
]
// 뺀 기본 마감: 저장돼 있던 것도 지운다
const RETIRED = ['kosaf-1st', 'inu-mirae']
const FIRST_SEEDED = DEFAULT_DEADLINES.slice(0, 3).map((d) => d.id)

export const emptyState = () => ({
  version: 1,
  routines: [],
  checks: {},
  deadlines: DEFAULT_DEADLINES.map((d) => ({ ...d })),
  seeded: DEFAULT_DEADLINES.map((d) => d.id),
  courses: [],
  certs: [],
  career: {},
  profile: { majorType: 'single', thesisPassed: false, scholarshipGpa: null },
})

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

const text_ = (v) => typeof v === 'string' && v !== ''
const isDate = (v) => /^\d{4}-\d\d-\d\d$/.test(v)
const optionalDate = (v) => v === undefined || v === '' || isDate(v)
const VALID = {
  routines: (r) => text_(r.id) && text_(r.title) && Array.isArray(r.days) && r.days.every(Number.isInteger),
  deadlines: (d) => text_(d.id) && text_(d.title) && isDate(d.date),
  courses: (c) => text_(c.id) && text_(c.name) && text_(c.category) && typeof c.term === 'string' && Number.isFinite(c.credits) && c.grade in GRADES,
  certs: (c) => text_(c.id) && text_(c.name) && optionalDate(c.issued) && optionalDate(c.expires),
}

export function importJson(text) {
  const data = JSON.parse(text)
  const bad = !isObject(data) || data.version !== 1
    || LISTS.some((k) => !Array.isArray(data[k]) || !data[k].every((v) => isObject(v) && VALID[k](v)))
    || ['checks', 'profile'].some((k) => !isObject(data[k]))
    || !Object.values(data.checks).every(Array.isArray)
    || (data.career !== undefined && !isObject(data.career))
  if (bad) throw new Error('챙김 백업 파일이 아니거나 내용이 손상됐습니다')
  // 앱에 새로 생긴 기본 마감은 한 번만 넣는다 (지우면 다시 생기지 않는다)
  const seeded = Array.isArray(data.seeded) ? data.seeded : FIRST_SEEDED
  const added = DEFAULT_DEADLINES.filter((d) => !seeded.includes(d.id) && !data.deadlines.some((x) => x.id === d.id))
  return { ...emptyState(), ...data, deadlines: [...data.deadlines.filter((d) => !(d.source === '기본' && RETIRED.includes(d.id))), ...added.map((d) => ({ ...d }))], seeded: [...new Set([...seeded, ...DEFAULT_DEADLINES.map((d) => d.id)])], profile: { ...emptyState().profile, ...data.profile } }
}

// 성적 파일은 과목만 바꾼다. 같은 학기의 같은 과목은 새 값이 이긴다
export function importGrades(state, text) {
  const data = JSON.parse(text)
  const courses = data?.type === 'chaenggim-grades' && Array.isArray(data.courses) ? data.courses.map((c, i) => ({ ...c, id: `g-${c?.term}-${i}` })) : []
  if (!courses.length || !courses.every((c) => isObject(c) && VALID.courses(c))) throw new Error('챙김 성적 파일이 아니거나 내용이 손상됐습니다')
  const key = (c) => `${c.term} ${c.name}`
  const incoming = new Set(courses.map(key))
  return { ...state, courses: [...state.courses.filter((c) => !incoming.has(key(c))), ...courses] }
}

export const exportJson = (state) => JSON.stringify(state, null, 1)

export function load(storage) {
  const raw = storage.getItem(KEY)
  if (raw === null) return { state: emptyState(), error: null }
  try {
    return { state: importJson(raw), error: null }
  } catch {
    return { state: emptyState(), error: '저장된 데이터를 읽을 수 없습니다. 원본은 그대로 두었습니다.' }
  }
}

export function save(storage, state, { force = false } = {}) {
  if (!force && load(storage).error) throw new Error('읽을 수 없는 저장 데이터가 있어 덮어쓰지 않습니다')
  // 가져오기·초기화 전 상태는 한 벌 남긴다
  const before = storage.getItem(KEY)
  if (force && before !== null) storage.setItem(KEY + '-previous', before)
  storage.setItem(KEY, JSON.stringify(state))
}

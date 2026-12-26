// 개인 데이터는 이 폰에만 저장한다
export const KEY = 'inu-mate'
const LISTS = ['routines', 'deadlines', 'courses', 'certs']

export const emptyState = () => ({
  version: 1,
  routines: [],
  checks: {},
  deadlines: [
    { id: 'dorm-apply', title: '1학기 기숙사 신청 마감 (재학생)', date: '2027-01-11', source: '기본' },
    { id: 'dorm-result', title: '1학기 기숙사 합격 발표 (재학생)', date: '2027-01-15', source: '기본' },
    { id: 'dorm-pay', title: '1학기 기숙사비 납부 마감 (재학생)', date: '2027-01-18', source: '기본' },
  ],
  courses: [],
  certs: [],
  career: {},
  profile: { majorType: 'single', thesisPassed: false, scholarshipGpa: null },
})

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

export function importJson(text) {
  const data = JSON.parse(text)
  const bad = !isObject(data) || data.version !== 1
    || LISTS.some((k) => !Array.isArray(data[k]) || !data[k].every(isObject))
    || ['checks', 'profile'].some((k) => !isObject(data[k]))
  if (bad) throw new Error('챙김 백업 파일이 아닙니다')
  return { ...emptyState(), ...data }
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
  storage.setItem(KEY, JSON.stringify(state))
}

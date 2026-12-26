// 수집기와 앱이 같이 쓰는 알림 규칙
const KEYWORDS = /장학|기숙사|생활원|계절학기|수강\s?신청|졸업/
const DORM_EXTRA = /선발|입사|납부/
const EXCLUDE = /국가장학|국가근로|저소득|기초생활|차상위|대학원|유학생|결과|합격자/
const MINE = /안전공학과|전체|^공과대학$/

export function isAlert({ title, board }) {
  const keyword = KEYWORDS.test(title) || (board.startsWith('생활원') && DORM_EXTRA.test(title))
  if (!keyword || EXCLUDE.test(title)) return false
  const tags = [...title.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].trim())
  return !tags.some((t) => /(학과|학부|대학)(\s*행정실)?$/.test(t) && !MINE.test(t.replace(/\s*행정실$/, '')))
}

// 본문의 지원 자격에서 걸리는 공고 (소득 상한, 저학년 전용)
const LIMITS = [/(지원\s?구간|소득\s?(구간|분위))[^\n※/]{0,15}이하/, /중위\s?소득\s?\d+\s?%\s?이하/, /[12]\s?학년\s?이하\s?재학/]
export const outOfReach = (text) => LIMITS.some((re) => re.test(text))

// 장학금 하나에 해당하는 가장 새 모집 공고 (결과 발표는 뺀다)
export const latestFor = (keyword, notices) => notices
  .filter((n) => n.title.includes(keyword) && !/결과|합격자|지급/.test(n.title))
  .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null

export function deadlineFromTitle(title, postedDate) {
  const m = title.match(/[~∼〜]\s*(\d{1,2})\s*[./]\s*(\d{1,2})/)
  if (!m) return null
  const [month, day] = [Number(m[1]), Number(m[2])]
  let year = Number(postedDate.slice(0, 4))
  // 게시일보다 여섯 달 넘게 앞선 달이면 이듬해
  if (month < Number(postedDate.slice(5, 7)) - 6) year += 1
  const d = new Date(Date.UTC(year, month - 1, day))
  if (d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null
  return d.toISOString().slice(0, 10)
}

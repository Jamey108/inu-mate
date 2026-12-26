// 안전공학과 졸업요건 (safety.inu.ac.kr 졸업요건, 2026-12-26 확인)
import { today } from './dates.js'

export const REQUIREMENTS = {
  total: 130,
  major: { single: 72, minor: 60, double: 42 },
  core: 3,
  liberalRequired: { '글쓰기이론과실제': 2, 'Academic English': 2, '대학영어회화': 2, '컴퓨팅적사고와SW': 2, '대학수학': 6 },
}
export const ENGLISH = { TOEIC: 700, 'TOEFL iBT': 82, TEPS: 313, IELTS: 6.5, 'TOEIC Speaking': 130, 'TOEIC Writing': 140, OPIc: 'IM' }
export const GRADES = { 'A+': 4.5, A0: 4, 'B+': 3.5, B0: 3, 'C+': 2.5, C0: 2, 'D+': 1.5, D0: 1, F: 0, P: null }

const TERM_ORDER = { 1: 1, 여름: 2, 2: 3, 겨울: 4 }
const termKey = (term) => { const [y, t] = String(term).split('-'); return Number(y) * 10 + (TERM_ORDER[t] ?? 0) }
const squash = (s) => s.replace(/\s/g, '').toLowerCase()

export const passesEnglish = (name, score) =>
  name === 'OPIc' ? /^(IM\d?|IH|AL)$/i.test(String(score).trim()) : name in ENGLISH && Number(score) >= ENGLISH[name]

export function summarize(state, now = new Date()) {
  const latest = new Map()
  for (const c of [...state.courses].sort((a, b) => termKey(a.term) - termKey(b.term))) latest.set(squash(c.name), c)
  const courses = [...latest.values()]
  const earned = courses.filter((c) => c.grade !== 'F')
  const sum = (list) => list.reduce((n, c) => n + Number(c.credits), 0)
  const graded = courses.filter((c) => GRADES[c.grade] != null)
  const gradedCredits = sum(graded)
  const required = earned.filter((c) => c.category === '교양필수' || c.category === '기초교양')
  return {
    total: sum(earned),
    major: sum(earned.filter((c) => c.category === '전공')),
    coreCount: earned.filter((c) => c.category === '핵심교양').length,
    liberalRequired: Object.fromEntries(Object.entries(REQUIREMENTS.liberalRequired).map(([name, need]) => [name, sum(required.filter((c) => squash(c.name).startsWith(squash(name)))) >= need])),
    gpa: gradedCredits ? Math.round((graded.reduce((n, c) => n + GRADES[c.grade] * c.credits, 0) / gradedCredits) * 100) / 100 : null,
    english: state.certs.some((c) => passesEnglish(c.name, c.score) && (!c.expires || c.expires >= today(now))),
    thesis: state.profile.thesisPassed,
  }
}

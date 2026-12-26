// 모든 날짜 계산은 서울 기준
export const today = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' })
export const daysLeft = (date, now = new Date()) => Math.round((Date.parse(date) - Date.parse(today(now))) / 86_400_000)
export const weekday = (date) => new Date(date + 'T00:00:00Z').getUTCDay()

import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import * as webpush from 'web-push'
import { isAlert } from '../site/js/rules.js'
import { VAPID_PUBLIC_KEY } from '../site/js/config.js'

export function buildPayload(fresh) {
  const list = fresh.filter(isAlert)
  if (!list.length) return null
  const [first] = list
  return list.length === 1
    ? { title: '새 공지', body: first.title, url: first.url }
    : { title: `새 공지 ${list.length}건`, body: `${first.title} 외 ${list.length - 1}건`, url: './#notices' }
}

export async function notify(payload, subscription, send = (s, body) => webpush.sendNotification(s, body)) {
  try {
    await send(subscription, JSON.stringify(payload))
    return 'sent'
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) return 'expired'
    console.log(`알림 전송 실패: ${e.statusCode ?? e.message}`)
    return 'failed'
  }
}

async function main() {
  const { VAPID_PRIVATE_KEY, PUSH_SUBSCRIPTION, TEST_PUSH, GITHUB_REPOSITORY } = process.env
  const payload = TEST_PUSH === 'true'
    ? { title: '챙김', body: '알림 시험입니다', url: './' }
    : buildPayload(JSON.parse(await readFile('private/fresh.json', 'utf8')))
  if (!payload) return console.log('알릴 새 공지 없음')
  if (!VAPID_PRIVATE_KEY || !PUSH_SUBSCRIPTION) return console.log('알림 설정(Secrets)이 아직 없음')
  webpush.setVapidDetails(`https://github.com/${GITHUB_REPOSITORY ?? 'owner/inu-mate'}`, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
  const result = await notify(payload, JSON.parse(PUSH_SUBSCRIPTION))
  console.log(result === 'expired' ? '::warning::알림 구독이 만료됐습니다. 앱에서 알림을 다시 켜고 PUSH_SUBSCRIPTION 을 교체하세요' : `알림 ${result}`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()

// 알림용 키 생성. 개인키는 private/ 에만 둔다 (커밋 제외)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import * as webpush from 'web-push'

mkdirSync('private', { recursive: true })
if (!existsSync('private/vapid.json')) writeFileSync('private/vapid.json', JSON.stringify(webpush.generateVAPIDKeys(), null, 1))
const { publicKey } = JSON.parse(readFileSync('private/vapid.json', 'utf8'))
writeFileSync('site/js/config.js', `export const VAPID_PUBLIC_KEY = '${publicKey}'\n`)
console.log('private/vapid.json 의 privateKey 를 GitHub Secrets 의 VAPID_PRIVATE_KEY 에 직접 붙여넣으세요')

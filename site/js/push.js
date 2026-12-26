import { VAPID_PUBLIC_KEY } from './config.js'

export const isInstalled = () => window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const toBytes = (base64url) => Uint8Array.from(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

// 반드시 버튼 탭에서 부른다 (iOS 권한 요청 조건)
export async function subscribe() {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('알림 권한이 거부됐습니다. 아이폰 설정 → 알림에서 켜 주세요')
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(VAPID_PUBLIC_KEY) })
  return JSON.stringify(sub)
}

// 체크 표시 아이콘을 그려 PNG로 저장 (외부 라이브러리 없음)
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data])
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0)
  return Buffer.concat([len, body, crc])
}
const dist = (px, py, [ax, ay], [bx, by]) => {
  const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay))
}
for (const [size, name] of [[180, 'icon-180'], [192, 'icon-192'], [512, 'icon-512']]) {
  const raw = Buffer.alloc((size * 3 + 1) * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size, v = (y + 0.5) / size
    const d = Math.min(dist(u, v, [0.27, 0.53], [0.43, 0.68]), dist(u, v, [0.43, 0.68], [0.74, 0.35]))
    const a = Math.max(0, Math.min(1, (0.065 - d) * size + 0.5))
    const bg = [31, 92, 72], fg = [255, 214, 102]
    bg.forEach((c, i) => { raw[y * (size * 3 + 1) + 1 + x * 3 + i] = Math.round(c + (fg[i] - c) * a) })
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2
  writeFileSync(`site/icons/${name}.png`, Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]))
}

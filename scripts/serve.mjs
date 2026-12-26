import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../site', import.meta.url))
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' }
createServer(async (req, res) => {
  let p = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)))
  if (p !== root && !p.startsWith(root + sep)) return res.writeHead(403).end()
  if (p === root || p.endsWith(sep)) p = join(p, 'index.html')
  try {
    const body = await readFile(p)
    res.writeHead(200, { 'content-type': `${types[extname(p)] ?? 'application/octet-stream'}; charset=utf-8` }).end(body)
  } catch {
    res.writeHead(404).end()
  }
}).listen(8090, '127.0.0.1')

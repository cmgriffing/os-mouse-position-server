// The capture CLI uses this handler on its WebSocket port. Run this file directly
// to preview the standalone overlay without desktop capture or npm dependencies.
import { createServer } from 'node:http'
import { readFile, realpath } from 'node:fs/promises'
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const types = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.woff2': 'font/woff2'
}))

export async function serveOverlay(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  try {
    const path = decodeURIComponent(req.url.split('?')[0])
    const name = path === '/' ? '/index.html' : path
    const type = types.get(extname(name))
    if (!type || !name.startsWith('/') || name.includes('\\') || name.split('/').some(part => part.startsWith('.'))) {
      res.writeHead(404).end()
      return
    }
    const file = await realpath(resolve(root, '.' + name))
    const within = relative(root, file)
    if (isAbsolute(within) || within.startsWith('..' + sep) || within === '..' || basename(file).startsWith('.')) {
      res.writeHead(404).end()
      return
    }
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-cache' })
    res.end(req.method === 'HEAD' ? undefined : body)
  } catch {
    res.writeHead(404).end()
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  createServer(serveOverlay).listen(3000, '127.0.0.1', () => {
    console.log('Trail studio preview: http://127.0.0.1:3000/config.html?ws=ws://127.0.0.1:8765')
  })
}

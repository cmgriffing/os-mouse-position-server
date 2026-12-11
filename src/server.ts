import { createServer, type IncomingMessage } from 'node:http'
import { once } from 'node:events'
import { networkInterfaces } from 'node:os'
import { WebSocketServer } from 'ws'
import { serveOverlay } from '../overlay/serve.mjs'
import type { MouseStream } from './stream.js'

export function overlayPages(port: number, lan: boolean, interfaces = networkInterfaces()) {
  const pages = [{ label: 'Local', host: '127.0.0.1', origin: `http://127.0.0.1:${port}` }]
  if (lan) {
    for (const [name, addresses] of Object.entries(interfaces)) {
      for (const { family, internal, address } of addresses ?? []) {
        if (family === 'IPv4' && !internal && !address.startsWith('127.'))
          pages.push({ label: `LAN (${name})`, host: address, origin: `http://${address}:${port}` })
      }
    }
  }
  return pages
}

export async function bind(stream: MouseStream, port: number, lan: boolean, origins: string[],
  interfaces = networkInterfaces()) {
  const http = createServer(serveOverlay)
  http.listen(port, lan ? '0.0.0.0' : '127.0.0.1')
  await once(http, 'listening')
  const address = http.address()
  if (!address || typeof address === 'string') throw new Error('Could not determine listening port.')
  const pages = overlayPages(address.port, lan, interfaces)
  const allowed = new Set(['http://127.0.0.1:3000', ...origins,
    new URL(`http://localhost:${address.port}`).origin, ...pages.map(page => new URL(page.origin).origin)])
  const sockets = new WebSocketServer({
    server: http,
    maxPayload: 1024,
    verifyClient: ({ req }: { req: IncomingMessage }) => req.headers.origin === undefined || allowed.has(req.headers.origin)
  })
  sockets.on('connection', client => stream.attach(client))
  http.once('close', () => sockets.close())
  return Object.assign(http, { pages, clients: sockets.clients })
}

export function connectionInfo(port: number, lan: boolean, pages = overlayPages(port, lan)) {
  const lines: string[] = []
  for (const { label, host, origin } of pages) {
    const page = new URL(origin)
    const endpoint = `ws://${host}:${port}`
    page.searchParams.set('ws', endpoint)
    const studio = new URL('config.html', page)
    studio.search = page.search
    lines.push(`${label} WebSocket: ${endpoint}`, `${label} OBS Browser Source: ${page.href}`,
      `${label} Trail studio: ${studio.href}`)
  }
  if (lan && pages.length === 1) lines.push('No non-loopback IPv4 address found. Connect the Mac to the LAN and restart.')
  return lines
}

import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import { WebSocket } from 'ws'
import { MouseStream } from '../dist/stream.js'
import { bind, connectionInfo, overlayPages } from '../dist/server.js'

const snapshot = { v: 1, type: 'snapshot', x: -800, y: 100,
  display: { id: '2', x: -1600, y: -350, width: 1600, height: 900 } }
const move = x => ({ v: 1, type: 'move', x, y: 105 })

async function connect(url, origin) {
  const ws = new WebSocket(url, { origin })
  const frames = []
  ws.on('message', (data, binary) => {
    assert.equal(binary, false)
    frames.push(JSON.parse(data))
  })
  await once(ws, 'message')
  return { ws, frames }
}

test('simultaneous listeners get fresh snapshots, ordered transitions and display updates', async t => {
  let position = snapshot
  const stream = new MouseStream(callback => setImmediate(() => callback(position)))
  const server = await bind(stream, 0, false, ['http://localhost:3000'])
  t.after(() => {
    for (const client of server.clients) client.terminate()
    server.close()
  })
  assert.equal(server.address().address, '127.0.0.1')
  const url = 'ws://127.0.0.1:' + server.address().port
  const a = await connect(url, new URL(url.replace('ws:', 'http:')).origin)
  position = { ...position, x: -700 }
  const b = await connect(url)
  assert.deepEqual(a.frames, [snapshot])
  assert.deepEqual(b.frames, [position])
  const atButton = { x: -310, y: 65, v: 1, button: 'secondary' }
  const discrete = ['down', 'up', 'click'].map(type => ({ ...atButton, type }))
  const scroll = { v: 1, type: 'scroll', x: -315, y: 70, deltaX: -7, deltaY: 4 }
  const changed = { ...snapshot, display: { ...snapshot.display, width: 1440 } }
  const expected = [move(-311), ...discrete, scroll, changed, move(-300)]
  stream.publish(move(-312))
  for (const frame of expected) stream.publish(frame)
  for (const client of [a, b]) {
    while (client.frames.length < expected.length + 1)
      await once(client.ws, 'message', { signal: AbortSignal.timeout(2000) })
    assert.deepEqual(client.frames.slice(1), expected)
  }
  const reconnected = await connect(url, 'http://localhost:3000')
  assert.deepEqual(reconnected.frames, [position])
  const closed = once(reconnected.ws, 'close')
  reconnected.ws.send('anything')
  assert.equal((await closed)[0], 1008)
  const denied = new WebSocket(url, { origin: 'https://untrusted.example' })
  assert.match((await once(denied, 'error'))[0].message, /401/)
  await assert.rejects(bind(stream, server.address().port, false, []), { code: 'EADDRINUSE' })
})

class TestSocket extends EventEmitter {
  readyState = WebSocket.OPEN
  bufferedAmount = 0
  frames = []
  send(text) { this.frames.push(JSON.parse(text)) }
  terminate() { this.readyState = WebSocket.CLOSED; this.emit('close') }
}

test('a slow listener is evicted independently and pending motion never crosses a snapshot', async () => {
  const requests = []
  const stream = new MouseStream(receive => requests.push(receive))
  const slow = new TestSocket(), fast = new TestSocket()
  stream.attach(slow)
  requests.shift()(snapshot)
  stream.publish(move(10))
  stream.attach(fast)
  stream.publish(move(20))
  requests.shift()(snapshot)
  slow.bufferedAmount = 65530
  stream.publish(move(30))
  await delay(35)
  assert.equal(slow.readyState, WebSocket.CLOSED)
  assert.deepEqual(slow.frames, [snapshot, move(20)])
  assert.deepEqual(fast.frames, [snapshot, move(30)])
})

test('LAN pages and sockets use the same interface, and each advertised page origin can subscribe', async t => {
  const interfaces = {
    lo: [{ family: 'IPv4', internal: true, address: '127.0.0.1' }],
    wired: [{ family: 'IPv4', internal: false, address: '192.168.1.23' }],
    wifi: [{ family: 'IPv4', internal: false, address: '192.168.2.23' }],
    v6: [{ family: 'IPv6', internal: false, address: '::2' }]
  }
  const server = await bind(new MouseStream(reply => reply(snapshot)), 0, true, [], interfaces)
  t.after(() => {
    for (const client of server.clients) client.terminate()
    server.close()
  })
  const { address, port } = server.address()
  assert.equal(address, '0.0.0.0')
  const lines = connectionInfo(port, true, server.pages)
  const links = lines.filter(line => line.includes('OBS Browser Source: '))
  assert.deepEqual(links.map(line => line.split(' OBS')[0]), ['Local', 'LAN (wired)', 'LAN (wifi)'])
  for (const [index, ip] of ['127.0.0.1', '192.168.1.23', '192.168.2.23'].entries()) {
    const url = new URL(links[index].split(' ').at(-1))
    assert.equal(url.origin, 'http://' + ip + ':' + port)
    const listener = await connect('ws://127.0.0.1:' + port, url.origin)
    assert.deepEqual(listener.frames, [snapshot])
    listener.ws.close()
    assert.equal(url.searchParams.get('ws'), 'ws://' + ip + ':' + port)
  }
  const studios = lines.filter(line => line.includes('Trail studio:'))
  assert.equal(studios.length, links.length)
  for (const [index, line] of studios.entries()) {
    const studio = new URL(line.split(' ').at(-1))
    assert.equal(studio.pathname, '/config.html')
    const source = new URL(links[index].split(' ').at(-1))
    assert.equal(studio.origin, source.origin)
    assert.equal(studio.search, source.search)
  }
  const denied = new WebSocket('ws://127.0.0.1:' + port, { origin: 'http://192.168.1.99:8766' })
  assert.match((await once(denied, 'error'))[0].message, /401/)
  assert.equal(connectionInfo(port, false).length, 3)
  assert.match(connectionInfo(port, true, overlayPages(port, true, {})).at(-1), /No non-loopback IPv4/)
})

test('coalescing preserves a rapid exit and re-entry on the selected display', async () => {
  const stream = new MouseStream(receive => receive(snapshot))
  const client = new TestSocket()
  stream.attach(client)
  for (const x of [-12, -10, 5, -30]) stream.publish(move(x))
  await delay(35)
  assert.deepEqual(client.frames, [snapshot, move(-10), move(5), move(-30)])
})

test('a paused TCP consumer overflows while another listener continues', async t => {
  const stream = new MouseStream(receive => receive(snapshot))
  const server = await bind(stream, 0, false, [])
  const url = 'ws://127.0.0.1:' + server.address().port
  const slow = new WebSocket(url)
  const fast = new WebSocket(url)
  t.after(() => {
    slow.terminate()
    fast.terminate()
    for (const client of server.clients) client.terminate()
    server.close()
  })
  await Promise.all([once(slow, 'message'), once(fast, 'message')])
  slow.pause()
  // Drain the fast connection after each batch while the other receive window fills.
  let received = 0
  fast.on('message', () => { received++ })
  const scroll = { v: 1, type: 'scroll', x: 100, y: 101, deltaX: -2, deltaY: 1 }
  let sent = 0
  while (server.clients.size === 2 && sent < 500000) {
    for (let i = 0; i < 128; i++) stream.publish(scroll)
    sent += 128
    while (received < sent) await once(fast, 'message', { signal: AbortSignal.timeout(2000) })
  }
  assert.equal(server.clients.size, 1)
  const next = once(fast, 'message')
  stream.publish(move(-801))
  assert.deepEqual(JSON.parse((await next)[0]), move(-801))
})

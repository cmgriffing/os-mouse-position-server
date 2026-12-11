import { WebSocket } from 'ws'

export type Point = { x: number, y: number }
export type Display = Point & { id: string, width: number, height: number }
export type Snapshot = Point & { v: 1, type: 'snapshot', display: Display }
export type Frame = Snapshot | (Point & { v: 1 } & (
  { type: 'move' } |
  { type: 'down' | 'up' | 'click', button: string } |
  { type: 'scroll', deltaX: number, deltaY: number }
))

type RequestSnapshot = (receive: (snapshot: Snapshot) => void) => void
const bufferLimit = 64 * 1024

function send(client: WebSocket, text: string) {
  if (client.readyState !== WebSocket.OPEN) return
  if (client.bufferedAmount + Buffer.byteLength(text) + 10 > bufferLimit) {
    client.terminate()
    return
  }
  client.send(text)
}

function isOnDisplay(point: Point, display: Display) {
  return point.x >= display.x && point.x < display.x + display.width
    && point.y >= display.y && point.y < display.y + display.height
}

export class MouseStream {
  private clients = new Set<WebSocket>()
  private display?: Display
  private motion?: Frame
  private timer?: NodeJS.Timeout

  constructor(private readonly requestSnapshot: RequestSnapshot) {}

  attach(client: WebSocket) {
    client.on('error', () => client.terminate())
    client.on('close', () => this.clients.delete(client))
    client.on('message', () => client.close(1008, 'Read-only feed'))
    this.requestSnapshot(snapshot => {
      if (client.readyState !== WebSocket.OPEN) return
      // Deliver older motion only to listeners present when it was captured.
      this.flush()
      this.display = snapshot.display
      send(client, JSON.stringify(snapshot))
      this.clients.add(client)
    })
  }

  publish(frame: Frame) {
    if (!this.clients.size) return
    if (frame.type === 'move') {
      // Keep an exit visible even if the pointer re-enters within this tick.
      if (this.motion && this.display && isOnDisplay(this.motion, this.display) !== isOnDisplay(frame, this.display))
        this.flush()
      this.motion = frame
      this.timer ??= setTimeout(() => this.flush(), 1000 / 60)
      return
    }
    this.flush()
    if (frame.type === 'snapshot') this.display = frame.display
    this.broadcast(frame)
  }

  private flush() {
    clearTimeout(this.timer)
    this.timer = undefined
    if (this.motion) this.broadcast(this.motion)
    this.motion = undefined
  }

  private broadcast(frame: Frame) {
    const text = JSON.stringify(frame)
    for (const client of this.clients) send(client, text)
  }
}

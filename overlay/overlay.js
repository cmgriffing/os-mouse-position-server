import { createEffects } from './effects.js'
import { createRenderer } from './renderer.js'
import { defaultEndpoint, readStyle } from './styles.js'

const params = new URLSearchParams(location.search)
const renderer = createRenderer(document.querySelector('canvas'), readStyle(params))
const effects = createEffects(renderer.add, renderer.endStroke, renderer.locate)
const endpoint = params.get('ws') ?? defaultEndpoint
let delay = 250
function connect() {
  const socket = new WebSocket(endpoint)
  socket.onmessage = ({ data }) => {
    try {
      const frame = JSON.parse(data)
      effects.accept(frame)
      if (frame?.v === 1 && frame.type === 'snapshot') delay = 250
    } catch {
      // Ignore malformed messages from an incompatible endpoint.
    }
  }
  socket.onclose = () => {
    effects.reset()
    setTimeout(connect, delay)
    delay = Math.min(delay * 2, 5000)
  }
}
connect()

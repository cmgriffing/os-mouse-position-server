import { LaserCat } from './cat.js'
import { drawLaserCat } from './cat-art.js'
import { Fireworks } from './fireworks.js'
import { Coaster } from './coaster.js'
import { drawCoaster } from './coaster-art.js'
import { paint, strokeTracker } from './illustrations.js'
import { createRenderer } from './renderer.js'
import { defaultEndpoint, presets, readStyle, sourceURL } from './styles.js'

const byId = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
let settings = readStyle(params)
const renderer = createRenderer(byId('preview'), settings)
const endpoint = byId('endpoint')
endpoint.value = params.get('ws') ?? defaultEndpoint

function thumbnail(canvas, style) {
  const config = { ...presets[style], style, size: 0.8 }
  const ctx = canvas.getContext('2d')
  const { width, height } = canvas.getBoundingClientRect()
  const scale = window.devicePixelRatio || 1
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  if (style === 'cat') {
    const cat = new LaserCat({ ...config, size: Math.min(height / 55, width / 105) })
    cat.laser = { x: 0.82, y: 0.65 }
    cat.x = width * 0.54
    cat.y = height * 0.85
    cat.state = 'crouch'
    drawLaserCat(ctx, cat, width, height, 600)
    return
  }
  if (style === 'fireworks') {
    const sample = new Fireworks({ ...config, size: height / 235, bursts: true })
    sample.add({ type: 'burst', point: { x: 0.34, y: 0.48 } }, width, height, 0)
    sample.add({ type: 'burst', point: { x: 0.68, y: 0.52 } }, width, height, 300)
    sample.draw(ctx, width, height, 820)
    return
  }
  const coaster = style === 'coaster' ? new Coaster(config) : null
  const track = strokeTracker()
  let from
  for (let i = 0; i <= 44; i++) {
    const t = i / 44
    const point = { x: 0.07 + 0.86 * t, y: 0.5 + 0.23 * Math.sin(t * 6.7) }
    if (from) {
      const effect = { type: 'trail', from, point }
      if (coaster) {
        coaster.move({ x: from.x * width, y: from.y * height }, { x: point.x * width, y: point.y * height }, t * 120)
      } else paint(ctx, effect, (1 - t) * 0.83, width, height, config, track(effect, width, height), i === 44)
    }
    from = point
  }
  if (coaster?.runs.length) drawCoaster(ctx, coaster, coaster.runs[0].dispatch + width * 3.5)
}

for (const [style, preset] of Object.entries(presets)) {
  const label = document.createElement('label')
  label.className = 'preset'
  const radio = document.createElement('input')
  radio.type = 'radio'
  radio.name = 'preset'
  radio.value = style
  radio.checked = settings.style === style
  const sample = document.createElement('canvas')
  sample.setAttribute('aria-hidden', 'true')
  const name = document.createElement('span')
  name.className = 'preset-name'
  name.textContent = preset.name
  label.append(radio, sample, name)
  byId('presets').append(label)
  new ResizeObserver(() => thumbnail(sample, style)).observe(sample)
  radio.addEventListener('change', () => {
    settings = { ...settings, style, color: preset.color, fade: preset.fade }
    update()
    syncDemo()
  })
}

function buildURL() {
  try {
    const address = new URL(endpoint.value)
    if (!['ws:', 'wss:'].includes(address.protocol) || address.hash || address.username || address.password) return
    return sourceURL(location.href, address.href, settings)
  } catch { return }
}

function updateLink() {
  const url = buildURL()
  byId('copy').disabled = !url
  endpoint.setAttribute('aria-invalid', String(!url))
  byId('open').setAttribute('aria-disabled', String(!url))
  if (url) byId('open').href = url.href
  else byId('open').removeAttribute('href')
  byId('feedback').textContent = url ? '' : 'Enter a ws:// or wss:// capture address.'
  byId('manual').hidden = true
}

function update() {
  byId('color').value = settings.color
  byId('hex').value = settings.color.toUpperCase()
  byId('fade').value = settings.fade
  byId('fade-value').value = settings.fade + ' ms'
  byId('size').value = settings.size
  byId('size-value').value = settings.size + '×'
  byId('bursts').checked = settings.bursts
  byId('press-label').textContent = ({ coaster: 'Click corkscrews', cat: 'Click treats' })[settings.style] ?? 'Click bursts'
  document.querySelector('label[for="color"]').textContent = settings.style === 'cat' ? 'Laser color' : 'Trail color'
  document.querySelector('label[for="fade"]').textContent = ({ cat: 'Laser pulse time', coaster: 'Fade time (shorter is faster)' })[settings.style] ?? 'Fade time'
  const hint = presets[settings.style].hint ?? 'Move to draw · Click to burst'
  byId('preview-hint').textContent = settings.bursts ? hint : hint.split(' · ')[0]
  renderer.setStyle(settings)
  updateLink()
}
byId('color').oninput = e => { settings.color = e.target.value; update() }
byId('fade').oninput = e => { settings.fade = e.target.valueAsNumber; update() }
byId('size').oninput = e => { settings.size = e.target.valueAsNumber; update() }
byId('bursts').onchange = e => { settings.bursts = e.target.checked; update() }
endpoint.oninput = updateLink
const promptField = byId('agent-prompt')
promptField.oninput = () => {
  byId('copy-prompt').disabled = !promptField.value.trim()
  byId('prompt-feedback').textContent = ''
}
byId('copy-prompt').onclick = async () => {
  try {
    await navigator.clipboard.writeText(promptField.value)
    byId('prompt-feedback').textContent = 'Copied. Paste it into your coding agent.'
  } catch {
    promptField.focus()
    promptField.select()
    byId('prompt-feedback').textContent = 'Prompt selected. Use your usual copy shortcut.'
  }
}
byId('copy').onclick = async () => {
  const url = buildURL()
  if (!url) return
  try {
    await navigator.clipboard.writeText(url.href)
    byId('feedback').textContent = 'Copied. Paste the URL into OBS.'
  } catch {
    const manual = byId('manual')
    manual.hidden = false
    manual.value = url.href
    manual.select()
    byId('feedback').textContent = 'Copy the selected URL and paste it into OBS.'
  }
}
update()

const stage = byId('stage')
const pointer = byId('pointer')
let previous, demoFrame, start
let nextDemoPress = 0
let demoEnabled = !matchMedia('(prefers-reduced-motion: reduce)').matches
let interacting = false
let lastDemoCycle = -1, twisted = false
function move(point) {
  if (previous) renderer.add({ type: 'trail', from: previous, point })
  else renderer.locate(point)
  previous = point
}
function demo(now) {
  start ??= now
  const t = (now - start) / 550
  let point = { x: 0.5 + 0.35 * Math.sin(t), y: 0.5 + 0.24 * Math.sin(2 * t + 0.45) }
  if (settings.style === 'coaster') {
    const durationScale = Math.max(0.35, Math.min(1, stage.clientWidth / 820))
    const seconds = (now - start) / (1000 * durationScale)
    const cycle = Math.floor(seconds / 12), u = seconds % 12
    if (cycle !== lastDemoCycle) {
      lastDemoCycle = cycle
      previous = undefined
      renderer.endStroke()
      twisted = false
    }
    if (u < 1.3) {
      const f = u / 1.3
      point = { x: 0.07 + 0.29*f, y: 0.68 - 0.31*(1+Math.cos(f*Math.PI))/2 }
    } else if (u < 2.9) {
      const f = (u - 1.3) / 1.6, a = f * Math.PI * 2
      const rx = Math.min(0.12, 0.2 * stage.clientHeight / stage.clientWidth)
      point = { x: 0.36 + 0.09*f + rx*Math.sin(a), y: 0.68 + 0.2*(Math.cos(a)-1) }
    } else {
      const f = Math.min(1, (u - 2.9)/1.65)
      point = { x: 0.45+0.46*f, y: 0.68-0.21*Math.sin(f*Math.PI)**2 }
      if (!twisted && f > 0.12) {
        renderer.add({ type: 'burst', point })
        twisted = true
      }
    }
  }
  if (settings.style === 'cat') {
    const seconds = (now - start) / 1000
    const u = seconds % 18
    const lead = Math.min(1, u / 4.5)
    point = { x: 0.22 + 0.54 * lead, y: 0.57 - 0.19 * Math.sin(lead * Math.PI * 2) }
    if (u > 2 && lastDemoCycle !== Math.floor(seconds / 18)) {
      renderer.add({ type: 'burst', point })
      lastDemoCycle = Math.floor(seconds / 18)
    }
  }
  move(point)
  if (settings.style !== 'coaster' && settings.style !== 'cat' && now >= nextDemoPress) {
    renderer.add({ type: 'burst', point })
    nextDemoPress = now + 2600
  }
  pointer.style.left = point.x * 100 + '%'
  pointer.style.top = point.y * 100 + '%'
  demoFrame = requestAnimationFrame(demo)
}
function syncDemo() {
  cancelAnimationFrame(demoFrame)
  previous = start = undefined
  lastDemoCycle = -1
  renderer.endStroke()
  pointer.hidden = !demoEnabled || interacting || settings.style === 'cat'
  byId('demo').textContent = demoEnabled ? 'Pause demo' : 'Play demo'
  if (demoEnabled && !interacting) {
    nextDemoPress = performance.now() + 900
    demoFrame = requestAnimationFrame(demo)
  }
}
byId('demo').onclick = () => { demoEnabled = !demoEnabled; syncDemo() }
function localPoint(e) {
  const rect = stage.getBoundingClientRect()
  return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height }
}
stage.onpointerenter = () => { interacting = true; syncDemo() }
stage.onpointermove = e => move(localPoint(e))
stage.onpointerdown = e => renderer.add({ type: 'burst', point: localPoint(e) })
stage.onpointerleave = stage.onpointercancel = () => { interacting = false; syncDemo() }
syncDemo()

// Top view, nose at +x. Bend the markings and fin roots on the same spine as
// the silhouette so that a tail beat travels through the whole fish.
const tau = 2 * Math.PI
const frameCount = 32
const tileWidth = 68, tileHeight = 54, pivotX = 41, pivotY = 27
const frames = new Map()
let palette

function round(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, tau)
  ctx.fill()
}

// Saddle markings in body coordinates. The three coats recur consistently
// across frames, so a swimming fish keeps its own markings.
const coats = [
  ['M-16 -4 Q-10 -7 -9 -3 T-5 1 Q-4 6 -12 5 Z', 'M-2 -8 Q4 -5 3 -2 T6 4 Q3 8 -2 6 Q1 2 -3 0 T-2 -8Z', 'M9 -5 Q14 -5 15 -1 Q15 2 12 3 Q7 4 8 0Z'],
  ['M-15 0 Q-12 -6 -7 -5 Q-3 -3 -7 1 T-10 5Z', 'M0 -9 Q5 -6 5 -2 T9 2 Q9 6 4 7 Q5 4 0 3 T0 -9Z', 'M11 -5 Q17 -4 16 0 Q13 3 11 1Z'],
  ['M-18 -4 Q-11 -5 -11 -1 T-8 4 L-16 6Z', 'M-5 -6 Q-1 -7 1 -4 T5 -3 Q6 0 2 2 T-3 5 Q-1 1 -5 -1Z', 'M7 -7 Q14 -7 15 -2 T12 2 Q8 4 7 0Z']
]
const patchesByCoat = []

// Render one articulated pose. The front half carries the eyes and gill
// plates steadily while the narrower rear half makes a wider excursion.
function drawPose(ctx, phase, variety, color) {
  function spine(x) {
    const aft = Math.max(0, (12 - x) / 42)
    return 9 * aft * aft * Math.sin(phase - 2.6 * aft)
  }
  const root = spine(-17), tail = spine(-32)
  const flare = 0.8 + 0.2 * Math.cos(phase)
  ctx.strokeStyle = '#705e53'
  ctx.lineWidth = 0.55
  ctx.fillStyle = 'rgba(247,233,196,.84)'
  ctx.beginPath()
  ctx.moveTo(-15, root - 1.5)
  ctx.bezierCurveTo(-22, root - 1.4, -26, tail - 7 * flare, -34, tail - 8 * flare)
  ctx.bezierCurveTo(-33, tail - 5, -29, tail - 1, -26, tail)
  ctx.bezierCurveTo(-30, tail + 2, -32, tail + 5, -33, tail + 8 * flare)
  ctx.bezierCurveTo(-25, tail + 6 * flare, -21, root + 1.5, -15, root + 1.5)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  for (const side of [-1, 1]) {
    ctx.moveTo(-17, root)
    ctx.quadraticCurveTo(-25, tail + side * 2, -31, tail + side * 5)
  }
  ctx.stroke()

  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(4, side * 4)
    ctx.scale(1, side)
    ctx.rotate(0.22 * Math.sin(phase + side * 0.5))
    ctx.beginPath()
    ctx.moveTo(2, 0)
    ctx.bezierCurveTo(4, 3, -1, 9, -6, 10)
    ctx.quadraticCurveTo(-9, 8, -4, 1)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, 1)
    ctx.lineTo(-4.5, 8)
    ctx.stroke()
    ctx.restore()
  }

  const body = new Path2D()
  body.moveTo(18, 0)
  body.bezierCurveTo(18, -4.6, 12, -7, 5, -7)
  body.bezierCurveTo(-3, spine(-3) - 7.2, -11, spine(-11) - 3.1, -18, root - 1.3)
  body.quadraticCurveTo(-20, root, -18, root + 1.3)
  body.bezierCurveTo(-10, spine(-10) + 3.1, -3, spine(-3) + 7.2, 5, 7)
  body.bezierCurveTo(12, 7, 18, 4.6, 18, 0)
  body.closePath()
  ctx.save()
  ctx.clip(body)
  ctx.fillStyle = variety === 2 ? '#f6e1ad' : '#fff3d9'
  ctx.fill(body)
  ctx.fillStyle = color
  const patches = patchesByCoat[variety] ??= coats[variety].map(path => new Path2D(path))
  for (const [index, patch] of patches.entries()) {
    ctx.save()
    ctx.translate(0, index === 0 ? spine(-13) : 0)
    ctx.fill(patch)
    ctx.restore()
  }
  if (variety === 1) {
    round(ctx, -8, spine(-8) + 1, 2.2, 1.7, '#383738')
    round(ctx, 2, -3.4, 2.6, 1.8, '#383738')
    round(ctx, 6.3, 2.7, 1.4, 1.2, '#383738')
  }
  const sheen = ctx.createLinearGradient(0, -7, 0, 7)
  sheen.addColorStop(0, '#47392d61')
  sheen.addColorStop(0.28, '#ffffff35')
  sheen.addColorStop(0.52, '#ffffff07')
  sheen.addColorStop(1, '#4d423954')
  ctx.fillStyle = sheen
  ctx.fill(body)
  ctx.strokeStyle = '#654a383b'
  ctx.lineWidth = 0.46
  ctx.beginPath()
  for (let i = 0; i < 7; i++) {
    const x = -11 + i * 2.6
    for (const row of [-1, 0, 1]) {
      const y = spine(x) + row * 3 + (i % 2) * 1.1
      ctx.moveTo(x, y - 1.4)
      ctx.quadraticCurveTo(x - 1.8, y, x, y + 1.4)
    }
  }
  ctx.stroke()
  ctx.restore()
  ctx.strokeStyle = '#63574b'
  ctx.stroke(body)

  ctx.beginPath()
  ctx.moveTo(-10, spine(-10))
  ctx.quadraticCurveTo(-2, spine(-2) - 2.2, 4.5, -0.8)
  ctx.quadraticCurveTo(1, 1.2, -10, spine(-10))
  ctx.fillStyle = '#fff8e19c'
  ctx.fill()
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#7c6657'
    ctx.beginPath()
    ctx.moveTo(8.6, side * 0.9)
    ctx.quadraticCurveTo(7, side * 3.8, 9, side * 5.7)
    ctx.moveTo(16.5, side * 1.6)
    ctx.quadraticCurveTo(18.6, side * 2.1, 19.2, side * 4)
    ctx.stroke()
    round(ctx, 12.8, side * 4.25, 1.25, 1, '#292c2d')
    round(ctx, 13.2, side * 4.25 - 0.32, 0.34, 0.34, '#fff')
  }
}

// Reuse a small set of oversampled transparent frames across the school.
// Recoloring replaces the cache; it never grows with cursor travel.
function sprite(variety, phase, color) {
  if (palette !== color) {
    frames.clear()
    palette = color
  }
  const frame = Math.round(phase * frameCount / tau) % frameCount
  const key = variety * frameCount + frame
  if (!frames.has(key)) {
    const canvas = document.createElement('canvas')
    const scale = 3
    canvas.width = tileWidth * scale
    canvas.height = tileHeight * scale
    const ctx = canvas.getContext('2d')
    ctx.scale(scale, scale)
    ctx.translate(pivotX, pivotY)
    drawPose(ctx, frame * tau / frameCount, variety, color)
    frames.set(key, canvas)
  }
  return frames.get(key)
}

export function swimKoi(ctx, i, age, color, fade) {
  const seconds = age * fade / 1000
  const seed = i * 2.399963
  const tempo = 1.8 + (i % 5) * 0.19
  const phase = seed + seconds * tau * tempo
  const speed = 44 + (i % 4) * 8
  // The thrust pulse stays positive. The fish turns along the tangent
  // of its own swimming arc, even after the mouse has stopped.
  const dart = seed + seconds * 7
  const turnRate = 3 + (i % 3) * 0.4
  const turn = seed + seconds * turnRate
  const lane = i % 2 ? 1 : -1
  const forward = speed * seconds + 2.8 * (Math.sin(dart) - Math.sin(seed))
  const lateral = lane * (5 + 8 * seconds) + 11 * (Math.sin(turn) - Math.sin(seed))
  const vx = speed + 19.6 * Math.cos(dart)
  const vy = lane * 8 + 11 * turnRate * Math.cos(turn)
  ctx.translate(forward, lateral)
  ctx.rotate(Math.atan2(vy, vx))
  const size = 0.84 + (i % 4) * 0.085
  ctx.scale(size, size)
  ctx.drawImage(sprite(i % coats.length, phase, color), -pivotX, -pivotY, tileWidth, tileHeight)
}

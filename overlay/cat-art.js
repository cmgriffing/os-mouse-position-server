import { glow, line, oval } from './drawing.js'

const ink = '#593629',
  cream = '#fff0ce',
  stripe = '#a1532c'
const shapes = new Map()
function fur(g, d, fill, edge, width = 0.85) {
  if (!shapes.has(d)) shapes.set(d, new Path2D(d))
  const path = shapes.get(d)
  g.fillStyle = fill
  g.fill(path)
  if (edge) {
    g.lineWidth = width
    g.strokeStyle = edge
    g.stroke(path)
  }
}
function coat(g, top, bottom, from, to) {
  const grad = g.createLinearGradient(0, top, 0, bottom)
  grad.addColorStop(0, from)
  grad.addColorStop(1, to)
  return grad
}

function drawTail(g, sit, curl, phase, leap, now) {
  const swish = Math.sin(now / 530 + phase * 0.12)
  // Four control points let the same ringed tail counterbalance a leap and wrap around the paws.
  const p = [
    [-13, -12],
    [-29 + curl * 3, -8 + 12 * sit],
    [-39 + 49 * curl, -32 + 38 * sit - leap * 4],
    [-46 + 58 * curl, -24 + 23 * sit + swish * (6 - 5 * curl)]
  ]
  const sample = (t) => {
    const u = 1 - t
    return [0, 1].map(
      (k) => u ** 3 * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t ** 3 * p[3][k]
    )
  }
  const sections = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const [x, y] = sample(t)
    const [bx, by] = sample(t + 0.001)
    const radius = 3.8 - 1.9 * t * t
    const scale = radius / (Math.hypot(bx - x, by - y) || 1)
    const nx = (by - y) * scale,
      ny = (x - bx) * scale
    sections.push({ left: [x + nx, y + ny], right: [x - nx, y - ny] })
  }
  // Fill the whole silhouette first, then paint each band across the fur.
  const band = (start, end, color, outline = false) => {
    g.beginPath()
    g.moveTo(...sections[start].left)
    for (let i = start + 1; i <= end; i++) g.lineTo(...sections[i].left)
    for (let i = end; i >= start; i--) g.lineTo(...sections[i].right)
    g.closePath()
    g.fillStyle = color
    g.fill()
    if (outline) {
      g.strokeStyle = ink
      g.lineWidth = 0.8
      g.stroke()
    }
  }
  band(0, 24, '#e59852', true)
  for (let i = 4; i <= 22; i += 6) band(i, i + 2, stripe)
  oval(g, ...p[3], 2, 2, 0, stripe)
}

function leg(g, x, y, kneeX, kneeY, footX, footY, far) {
  g.strokeStyle = far ? '#895738' : '#9e643f'
  g.lineWidth = 5.8
  g.beginPath()
  g.moveTo(x, y)
  g.quadraticCurveTo(kneeX, kneeY, footX, footY - 1)
  g.stroke()
  g.lineWidth = 4.1
  g.strokeStyle = far ? '#c08b58' : '#ecb778'
  g.stroke()
  oval(g, footX + 0.8, footY - 1.4, 3.8, 2.1, -0.07, far ? '#d8be97' : cream)
}

function head(g, closed, blink, licking, now) {
  const twitch = Math.max(0, Math.cos(now / 550)) ** 30
  g.save()
  g.translate(-4.5, -6.5)
  g.rotate(-0.1 - 0.16 * twitch)
  fur(g, 'M-5 2 Q-7 -5 -6 -11 Q-3 -12 2 -4 L4 2Z', '#d78b50', ink)
  fur(g, 'M-4.5 -8.6 L0 -2 -3.7 -1Z', '#edaf9a')
  g.restore()
  fur(
    g,
    'M-10 -6 Q-4 -13 5 -10 Q11 -9 12 -3 L14 1 12 2 Q14 5 9 7 Q5 11 -2 9 L-7 10 -6 7 Q-12 6 -13 1 L-11 1Z',
    coat(g, -10, 10, '#df9851', '#f6c58c'),
    ink
  )
  fur(g, 'M2 -8 Q4 -15 9 -18 Q11 -18 10 -8 L9 -5Z', '#e3a05f', ink)
  fur(g, 'M5 -9 Q7 -14 9 -15 L8.5 -8Z', '#e5a497')
  fur(g, 'M-5 -9 L-1 -5 -1.5 -10 1 -10 2 -4 4 -8 4 -10 Q-1 -12 -5 -9Z', stripe)
  fur(g, 'M-11 -2 Q-7 -1 -4 1 L-10 0ZM-10 2 Q-6 3 -4 3 L-9 5Z', stripe)
  const eye = (x, y, k) => {
    g.save()
    g.translate(x, y)
    g.scale(k, 1)
    if (closed || blink > 0.91) {
      fur(g, 'M-2.6 0 Q0 2 2.7 -0.6 Q0 0.8 -2.6 -0.6Z', ink)
    } else {
      fur(g, 'M-2.7 -0.7 Q-0.6 -3.2 2.6 -1 Q3 1.2 0.7 2 Q-1.6 2 -2.7 -0.7Z', '#a5c997', ink, 0.55)
      oval(g, 0.6, -0.1, 0.85, 1.5, 0, '#25372e')
      oval(g, 1, -0.95, 0.52, 0.52, 0, '#fffbed')
    }
    g.restore()
  }
  eye(-1.3, -1.6, 1)
  eye(8.6, -2.6, 0.75)
  oval(g, 4.9, 4.1, 4.5, 3.2, 0.05, cream)
  oval(g, 10, 3.2, 2.8, 2.3, -0.18, '#ffe5bc')
  fur(g, 'M5.9 1 Q8.2 0 10 1 L8.7 3.4 Q7.7 4 5.9 1Z', '#94574e', ink, 0.4)
  if (licking > 0) oval(g, 7.3, 6, 1.7, 1 + licking * 2.3, 0.28, '#efaa99')
  for (let j = 0; j < 3; j++) {
    line(g, 3, 3.6 + j * 0.7, -6 - j, 2 + j * 2.3, '#fff3d2ce', 0.53)
    line(g, 10.5, 3 + j * 0.6, 17 + j, 0.6 + j * 2, '#fff3d2ce', 0.5)
  }
}

function drawCat(g, cat, now) {
  const s = cat.state,
    age = Math.max(0, now - cat.since)
  // Relax into each posture over several frames, including unfolding on waking.
  const pose = (cat.pose ??= { sit: 0, curl: 0, crouch: 0, groom: 0, eat: 0, last: now })
  const ease = 1 - Math.exp(-Math.max(0, now - pose.last) / 135)
  pose.last = now
  for (const [key, target] of Object.entries({
    sit: ['sit', 'groom', 'sleep', 'watch'].includes(s),
    curl: s === 'sleep',
    crouch: s === 'crouch' || s === 'land',
    groom: s === 'groom',
    eat: s === 'eat'
  }))
    pose[key] += (Number(target) - pose[key]) * ease
  const { sit, curl, crouch, groom, eat } = pose
  const run = s === 'run' ? 1 : 0
  const leap = s === 'pounce' ? Math.sin(Math.min(1, age / cat.jump.duration) * Math.PI) : 0
  const phase = cat.stride,
    breath = Math.sin(now / (curl > 0.5 ? 540 : 360))
  const lick = (0.5 + 0.5 * Math.sin(now / 112)) * groom
  g.save()
  g.lineJoin = g.lineCap = 'round'
  oval(g, 0, 0, 19 - leap * 4, 3.3 - leap, 0, '#33261e30')
  g.translate(0, -cat.lift / cat.settings.size)
  const bodyY = 3.8 * crouch + 1.6 * eat - Math.abs(Math.sin(phase)) * 2.7 * run + 0.48 * breath
  g.translate(0, bodyY)
  if (curl < 0.5) drawTail(g, sit, curl, phase, leap, now)
  // Far limbs use a half-cycle offset. The near forepaw reaches forward during flight.
  function limbs(far) {
    const gait = Math.sin(phase + (far ? Math.PI : 0)) * run
    const lift = Math.cos(phase + (far ? Math.PI : 0)) * run
    const rearX = -12 - 8 * gait - 10 * leap + 3 * sit
    const rearY = -bodyY - 5 * Math.max(0, lift) - 3 * leap
    const frontX = 12 + 9 * gait + 12 * leap - 3 * sit
    const frontY = -bodyY - 6 * Math.max(0, -lift) - 5 * leap
    leg(g, -12, -12, -21 + 5 * sit, -5, rearX, rearY, far)
    if (!far && groom > 0.01)
      leg(g, 9, -13, 6, -3, frontX + 4 * groom, frontY - (15 + 3 * lick) * groom, false)
    else leg(g, 9, -13, 12 - gait * 2, -8, frontX, frontY, far)
  }
  if (curl < 0.82) limbs(true)
  g.save()
  g.translate(-2 * sit, -12)
  g.scale(
    1 - 0.26 * sit + 0.3 * curl + 0.16 * leap,
    1 + 0.28 * sit - 0.19 * crouch - 0.11 * leap - 0.15 * curl
  )
  fur(
    g,
    'M-19 0 Q-20 -11 -10 -13 Q-2 -14 6 -9 Q11 -8 15 -13 Q21 -5 16 3 Q12 9 5 10 Q-2 9 -6 9 Q-17 12 -19 4Z',
    coat(g, -13, 11, '#c57b3c', '#f5c285'),
    ink
  )
  fur(g, 'M7 -8 Q13 -8 16 -12 Q20 -4 15 3 L13 8 11 6 8 9 8 6 5 8 Q11 -1 7 -8Z', cream)
  fur(
    g,
    'M-15 -11 Q-12 -10 -12 -3 Q-10 -6 -10 -12ZM-8 -12 Q-5 -9 -6 -2 Q-2 -7 -4 -12ZM-1 -11 Q2 -9 1 -4 Q4 -6 3 -9Z',
    stripe
  )
  fur(g, 'M-18 -4 Q-15 -6 -11 -4 Q-12 -8 -16 -7ZM-18 0 Q-15 -2 -12 -1 Q-14 -4 -18 -2Z', '#b06a3a')
  g.restore()
  if (curl < 0.82) limbs(false)
  g.save()
  const nod = eat * (2 + 2 * Math.sin(now / 130)) + lick * 1.8
  g.translate(13 - 7 * sit - 11 * curl + 2 * leap, -22 - 4 * sit + 13 * curl + 4 * crouch + 10 * eat + nod)
  g.rotate(-0.06 + 0.17 * crouch + 0.52 * eat + 0.36 * groom + 0.73 * curl + 0.07 * Math.sin(phase) * run)
  head(g, curl > 0.55 || lick > 0.55, Math.cos(now / 581), lick + eat * 0.35, now)
  g.restore()
  if (curl >= 0.5) drawTail(g, sit, curl, phase, leap, now)
  g.restore()
}

function drawLaserTrail(g, cat, w, h, now) {
  if (!cat.trail.length) return
  const { size, color } = cat.settings
  const reach = 38 * size
  let remaining = reach
  g.save()
  for (let i = cat.trail.length - 1; i >= 0 && remaining > 0; i--) {
    const segment = cat.trail[i]
    const x = segment.point.x * w, y = segment.point.y * h
    const dx = segment.from.x * w - x, dy = segment.from.y * h - y
    const length = Math.hypot(dx, dy)
    if (!length) continue
    const used = Math.min(length, remaining)
    const tailX = x + dx * used / length, tailY = y + dy * used / length
    const light = g.createLinearGradient(x, y, tailX, tailY)
    const alpha = cat.trailOpacity(segment, now)
    const tint = distance => color + Math.round(200 * alpha * distance / reach).toString(16).padStart(2, '0')
    light.addColorStop(0, tint(remaining))
    remaining -= used
    light.addColorStop(1, tint(remaining))
    g.globalAlpha = 0.18
    line(g, x, y, tailX, tailY, light, 4.2 * size)
    g.globalAlpha = 0.85
    line(g, x, y, tailX, tailY, light, 1.35 * size)
  }
  g.restore()
}

export function drawLaserCat(g, cat, w, h, now) {
  if (!cat.laser) return
  const { size, color, fade } = cat.settings
  drawLaserTrail(g, cat, w, h, now)
  g.save()
  g.translate(cat.laser.x * w, cat.laser.y * h)
  g.scale(size, size)
  glow(g, 0, 0, 8.8 + 1.1 * Math.sin((now / fade) * 5), color)
  oval(g, 0, 0, 2.5, 2.35, 0, color)
  oval(g, 0, 0, 1, 0.9, 0, '#fff4ed')
  g.restore()
  for (const [i, treat] of cat.treats.entries()) {
    g.save()
    g.translate(treat.x * w, treat.y * h)
    const left = i === 0 && cat.state === 'eat' ? Math.max(0.16, 1 - (now - cat.since) / 1900) : 1
    g.scale(size * left, size * left)
    fur(g, 'M-6 0 L-9 -3.5 -9 3.5 -5 1 Q0 7 6 0 Q1 -6 -6 0Z', '#e2a459', '#77432a', 0.9)
    oval(g, 3, -0.5, 0.75, 0.75, 0, '#75432b')
    line(g, -2, -1.1, -0.6, 1.4, '#ffe4aa', 0.85)
    g.restore()
  }
  g.save()
  g.translate(cat.x, cat.y)
  g.scale(size * cat.facing, size)
  drawCat(g, cat, now)
  g.restore()
}

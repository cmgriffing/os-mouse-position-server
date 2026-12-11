import { glow, line, tau } from './drawing.js'

const shellLimit = 6
const sparkLimit = 80
const gold = '#ffbb65',
  pearl = '#fff3d4'

// Fix each star's trajectory at ignition. Sampling by elapsed time keeps the
// head, curved wake and trailing grains together across different frame rates.
function star(tier, angle, radius, depth, i, phase) {
  return {
    tier,
    vx: Math.cos(angle) * radius,
    vy: Math.sin(angle) * radius,
    depth,
    seed: phase + i * 2.39996,
    delay: (i % 5) * 0.006,
    burn: 0.7 + 0.29 * (0.5 + 0.5 * Math.sin(i * 57.3 + phase))
  }
}

function shellStars(pattern, phase) {
  const stars = []
  if (pattern === 2) {
    // Two tilted rings crossing in perspective, including near/far bead sizes.
    for (let ring = 0; ring < 2; ring++) {
      const tilt = (ring ? -0.66 : 0.53) + 0.13 * Math.sin(phase)
      for (let i = 0; i < 48; i++) {
        const a = (tau * i) / 48 + phase,
          x = 108 * Math.cos(a),
          y = (ring ? 39 : 49) * Math.sin(a)
        const p = star(ring, a, 1, 0.76 + 0.24 * Math.sin(a), i, phase)
        p.vx = x * Math.cos(tilt) - y * Math.sin(tilt)
        p.vy = x * Math.sin(tilt) + y * Math.cos(tilt)
        stars.push(p)
      }
    }
  } else {
    const count = pattern === 1 ? 76 : 96
    for (let i = 0; i < count; i++) {
      // Project an evenly populated sphere. The willow's slower stars hang
      // lower as their long golden wakes peel away from the crown.
      const z = 1 - (2 * (i + 0.5)) / count
      const angle = phase + i * 2.39996
      const radius = (pattern === 1 ? 115 : 100) * Math.sqrt(1 - z * z) * (1 + 0.055 * Math.sin(i * 19.7))
      const tier = pattern === 1 ? (i % 6 ? 2 : 0) : i % 8 < 6 ? 0 : 1
      const p = star(tier, angle, radius, 0.76 + 0.24 * z, i, phase)
      if (pattern === 1) p.vy -= 25
      stars.push(p)
    }
  }
  for (let i = 0; i < 26; i++) {
    const p = star(pattern === 1 ? 0 : 2, phase + i * 2.39996, 22 + (i % 7) * 3.2, 0.8, i, phase)
    p.delay += 0.13
    p.burn *= 0.75
    stars.push(p)
  }
  return stars
}

function position(p, t, pattern) {
  const drag = 1 - Math.exp(-4.2 * t)
  return {
    x: p.vx * drag + 6 * t * t,
    y: p.vy * drag + (pattern === 1 ? 114 : 47) * t * t
  }
}

function stitch(path, a, b) {
  path.moveTo(a.x, a.y)
  path.lineTo(b.x, b.y)
}

function stroke(ctx, path, width, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(path)
}

function paintShell(ctx, shell, age, color) {
  const { pattern, stars } = shell
  const fade = Math.min(1, (1 - age) * 5)
  const colors = [color, '#87ccff', gold]
  const layers = colors.map(() => ({ wake: new Path2D(), hot: new Path2D(), dust: new Path2D() }))
  const points = new Path2D(),
    glints = new Path2D()

  // A thin cloud catches the shell color, expands and drifts as it cools.
  ctx.globalAlpha = 0.13 * Math.sin(Math.PI * age) * (1 - age)
  for (let i = 0; i < 5; i++) {
    const drift = shell.stars[i * 13]
    glow(
      ctx,
      drift.vx * age * 0.42 + 12 * age,
      drift.vy * age * 0.35 - 8 * age,
      15 + age * 32,
      i % 2 ? color : '#a4afc9'
    )
  }
  for (const p of stars) {
    const t = age - p.delay
    if (t < 0 || t >= p.burn) continue
    const remaining = Math.min(1, (p.burn - t) * 7)
    const trail = pattern === 1 ? 0.24 : 0.12
    const a = position(p, Math.max(0, t - trail), pattern)
    const b = position(p, Math.max(0, t - trail * 0.5), pattern)
    const c = position(p, Math.max(0, t - 0.026), pattern)
    const h = position(p, t, pattern)
    if (p.depth > 0.72) {
      const heat = (0.8 + 0.2 * Math.sin(p.seed + t * 16)) * remaining
      ctx.globalAlpha = heat * fade * 0.72
      glow(ctx, h.x, h.y, 3.5 + p.depth * 4.2, colors[p.tier])
    }
    const layer = layers[p.tier]
    layer.wake.moveTo(a.x, a.y)
    layer.wake.quadraticCurveTo(b.x, b.y, h.x, h.y)
    stitch(layer.hot, c, h)
    const radius = (0.55 + p.depth * 0.85) * remaining
    points.moveTo(h.x + radius, h.y)
    points.arc(h.x, h.y, radius, 0, tau)
    for (let j = 1; j <= 4; j++) {
      const u = j / 5
      const old = position(p, Math.max(0, t - u * trail * 1.55), pattern)
      const flutter = Math.sin(p.seed + j * 39)
      const x = old.x + flutter * u * (1.8 + t * 2)
      const y = old.y + u * u * (2.5 + 6 * t)
      layer.dust.moveTo(x, y)
      layer.dust.lineTo(x + 0.2, y + (1.4 - u) * remaining)
    }
    // Only a few grains catch the light together.
    if (p.depth > 0.73 && Math.sin(p.seed + t * 17) > 0.963) {
      const r = 2.5 * remaining
      glints.moveTo(h.x - r, h.y)
      glints.lineTo(h.x + r, h.y)
      glints.moveTo(h.x, h.y - r)
      glints.lineTo(h.x, h.y + r)
    }
  }
  ctx.globalAlpha = fade
  for (const [i, layer] of layers.entries()) {
    stroke(ctx, layer.wake, 2.6, '#33233c38')
    stroke(ctx, layer.wake, 1.15, colors[i] + (pattern === 1 ? 'bd' : '85'))
    stroke(ctx, layer.hot, 4.2, colors[i] + '24')
    stroke(ctx, layer.hot, 1.65, colors[i])
    stroke(ctx, layer.dust, 0.9, i === 0 ? color : '#f6c085')
  }
  ctx.fillStyle = pearl
  ctx.fill(points)
  stroke(ctx, glints, 0.75, '#fff5dc')
  if (age < 0.19) {
    ctx.globalAlpha = (1 - age / 0.19) ** 2
    glow(ctx, 0, 0, 18 + 35 * age, color)
    glow(ctx, 0, 0, 7, pearl)
  }

  // Small delayed breaks bloom around the spent main shell.
  for (let i = 0; i < 5; i++) {
    const t = (age - 0.43 - i * 0.048) / 0.28
    if (t < 0 || t >= 1) continue
    const parent = stars[i * 11]
    const at = position(parent, 0.43 + i * 0.048 - parent.delay, pattern)
    ctx.globalAlpha = (1 - t) ** 1.4
    const spokes = new Path2D()
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10 + parent.seed,
        r = (8 + (j % 3) * 2) * Math.sin((t * Math.PI) / 2)
      const dx = Math.cos(a) * r,
        dy = Math.sin(a) * r
      spokes.moveTo(at.x + dx * 0.6, at.y + dy * 0.6 + 5 * t * t)
      spokes.lineTo(at.x + dx, at.y + dy + 5 * t * t)
    }
    stroke(ctx, spokes, 1.2, pearl)
    glow(ctx, at.x, at.y, 5 * (1 - t) + 1, gold)
  }
}

// Each grain leaves the moving tip on its own trajectory and cools as it falls.
function paintGrains(ctx, id, age, color) {
  for (let j = 0; j < 5; j++) {
    const seed = id * 5 + j
    const angle = seed * 2.39996 + 0.4 * Math.sin(seed * 13)
    const t = age * (1 + 0.65 * (0.5 + 0.5 * Math.sin(seed * 7.17)))
    if (t >= 1) continue
    const reach = 10 + 24 * (0.5 + 0.5 * Math.sin(seed * 5.13))
    const vx = Math.cos(angle) * reach,
      vy = Math.sin(angle) * reach - 5
    const travel = 1 - (1 - t) ** 2
    const tail = Math.max(0, t - 0.12)
    const x = vx * travel,
      y = vy * travel + 21 * t * t
    ctx.globalAlpha = (1 - t) * (0.78 + 0.22 * Math.sin(seed + t * 23))
    line(
      ctx,
      vx * (1 - (1 - tail) ** 2),
      vy * (1 - (1 - tail) ** 2) + 21 * tail * tail,
      x,
      y,
      j === 0 ? color : gold,
      1.1
    )
    ctx.fillStyle = t < 0.55 ? pearl : gold
    ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2)
  }
}

function paintTip(ctx, now, alpha, color) {
  ctx.globalAlpha = alpha
  glow(ctx, 0, 0, 13, color)
  // Crossfade short, irregular spokes so the hot tip crackles even on slow strokes.
  const tick = now / 48
  for (let frame = Math.floor(tick); frame <= Math.ceil(tick); frame++) {
    ctx.globalAlpha = alpha * (1 - Math.abs(tick - frame))
    for (let j = 0; j < 11; j++) {
      const seed = frame * 11 + j
      const angle = seed * 2.39996
      const reach = 3 + 11 * (0.5 + 0.5 * Math.sin(seed * 5.7)) ** 2
      line(ctx, 0, 0, Math.cos(angle) * reach, Math.sin(angle) * reach, j % 3 ? gold : pearl, 0.95)
    }
  }
  ctx.globalAlpha = alpha
  glow(ctx, 0, 0, 4, pearl)
  ctx.fillStyle = '#fffdf5'
  ctx.beginPath()
  ctx.arc(0, 0, 1.55, 0, tau)
  ctx.fill()
}

export class Fireworks {
  sparks = []
  shells = []
  sequence = 0
  sparkCount = 0
  tipBorn = -Infinity
  previous = null
  nextDistance = 0

  constructor(settings) {
    this.settings = settings
  }

  endStroke() {
    this.previous = null
    this.nextDistance = 0
  }

  add(effect, width, height, now) {
    if (effect.type === 'burst') {
      if (!this.settings.bursts) return
      const i = this.sequence++,
        pattern = i % 3
      this.shells.push({
        point: effect.point,
        born: now,
        life: 1100 + this.settings.fade,
        pattern,
        stars: shellStars(pattern, i * 0.72)
      })
      if (this.shells.length > shellLimit) this.shells.shift()
      return
    }
    const { from, point } = effect
    if (from.x !== this.previous?.x || from.y !== this.previous?.y) this.endStroke()
    const dx = point.x - from.x,
      dy = point.y - from.y
    const length = Math.hypot(dx * width, dy * height)
    if (!length) return
    const spacing = 10 * this.settings.size
    const count = Math.max(0, Math.ceil((length - this.nextDistance) / spacing))
    // Keep the end of a very large jump and carry spacing into the next move.
    for (let j = Math.max(0, count - 24); j < count; j++) {
      const t = (this.nextDistance + j * spacing) / length
      this.sparks.push({
        point: { x: from.x + t * dx, y: from.y + t * dy },
        born: now,
        id: this.sparkCount++
      })
    }
    this.nextDistance += count * spacing - length
    this.tipBorn = now
    this.previous = point
    if (this.sparks.length > sparkLimit) this.sparks.splice(0, this.sparks.length - sparkLimit)
  }

  draw(ctx, width, height, now) {
    const { size, color, fade } = this.settings
    const grainLife = fade * 0.7
    this.sparks = this.sparks.filter((c) => now - c.born < grainLife)
    this.shells = this.shells.filter((s) => now - s.born < s.life)
    for (const c of this.sparks) {
      ctx.save()
      ctx.translate(c.point.x * width, c.point.y * height)
      ctx.scale(size, size)
      ctx.lineCap = 'round'
      paintGrains(ctx, c.id, Math.max(0, (now - c.born) / grainLife), color)
      ctx.restore()
    }
    const tipAlpha = Math.min(1, 1 - (now - this.tipBorn) / Math.min(160, grainLife))
    if (this.previous && tipAlpha > 0) {
      ctx.save()
      ctx.translate(this.previous.x * width, this.previous.y * height)
      ctx.scale(size, size)
      ctx.lineCap = 'round'
      paintTip(ctx, now, tipAlpha, color)
      ctx.restore()
    }
    for (const s of this.shells) {
      ctx.save()
      ctx.translate(s.point.x * width, s.point.y * height)
      ctx.scale(size, size)
      ctx.lineCap = 'round'
      paintShell(ctx, s, Math.max(0, (now - s.born) / s.life), color)
      ctx.restore()
    }
    return this.shells.length > 0 || this.sparks.length > 0 || (this.previous !== null && tipAlpha > 0)
  }
}

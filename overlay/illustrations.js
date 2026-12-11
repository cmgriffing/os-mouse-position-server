import { tau } from './drawing.js'
import { swimKoi } from './koi.js'
import { blockfall } from './blockfall.js'
import { wildflower } from './botanical.js'
import { classic, comet } from './optics.js'

const koi = {
  spacing: 57,
  stamp: swimKoi,
  burst(ctx, age, color) {
    ctx.strokeStyle = color
    for (const lag of [0, 0.18, 0.36]) {
      if (age < lag) continue
      const radius = 4 + (age - lag) * 54
      ctx.lineWidth = 1.8 - age
      ctx.beginPath()
      ctx.ellipse(0, 0, radius, radius * 0.55, -0.15, 0, tau)
      ctx.stroke()
    }
  }
}

const motifs = { classic, comet, koi, wildflower, blockfall }

// Distance along the stroke keeps ties, flowers, fish and blocks evenly
// spaced at different event rates. Restart the pattern on a disconnected path.
export function strokeTracker() {
  let distance = 0, previous
  return (effect, width, height) => {
    if (effect.type !== 'trail') return 0
    const { from, point } = effect
    if (!previous || previous.x !== from.x || previous.y !== from.y) distance = 0
    const start = distance
    distance += Math.hypot((point.x - from.x) * width, (point.y - from.y) * height)
    previous = point
    return start
  }
}

export function paint(ctx, effect, age, width, height, settings, distance, head) {
  const motif = motifs[settings.style]
  const { size, color } = settings
  ctx.save()
  ctx.lineCap = 'round'
  ctx.globalAlpha = (1 - age) ** 0.85
  if (effect.type === 'burst') {
    ctx.translate(effect.point.x * width, effect.point.y * height)
    ctx.scale(size, size)
    motif.burst(ctx, age, color)
  } else {
    const dx = (effect.point.x - effect.from.x) * width, dy = (effect.point.y - effect.from.y) * height
    const length = Math.hypot(dx, dy)
    const angle = Math.atan2(dy, dx)
    ctx.translate(effect.from.x * width, effect.from.y * height)
    ctx.rotate(angle)
    ctx.scale(size, size)
    motif.track?.(ctx, length / size, age, color, distance / size, settings.fade)
    if (motif.stamp) {
      const spacing = motif.spacing * size
      // Thin out unusually long jumps on large displays to bound drawing work.
      const stride = Math.max(1, Math.ceil(length / (spacing * 48)))
      for (let i = Math.ceil(distance / spacing); i * spacing < distance + length; i += stride) {
        ctx.save()
        ctx.translate((i * spacing - distance) / size, 0)
        if (motif.upright) ctx.rotate(-angle)
        motif.stamp(ctx, i, age, color, settings.fade)
        ctx.restore()
      }
    }
    if (head && motif.head) {
      ctx.translate(length / size, 0)
      if (dx < 0) ctx.scale(1, -1)
      motif.head(ctx, age, color, (distance + length) / size)
    }
  }
  ctx.restore()
}

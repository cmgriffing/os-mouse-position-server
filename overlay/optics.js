import { arc, glow, line, oval, polygon, tau } from './drawing.js'

// A glass filament with a bright inner reflection and pulses running along it.
export const classic = {
  spacing: 27,
  track(ctx, length, age, color) {
    const width = 1.1 + 3.4 * (1 - age)
    line(ctx, 0, 0, length, 0, color + '25', width + 5)
    line(ctx, 0, 0, length, 0, color, width)
    line(ctx, 0, -width * 0.16, length, -width * 0.16, '#faffffcb', width * 0.28)
  },
  stamp(ctx, i, age, color) {
    const x = 10 * age
    glow(ctx, x, 0, 4.5, color)
    oval(ctx, x, 0, 1.5, 0.85, 0, '#faffff')
  },
  burst(ctx, age, color) {
    const expansion = 1 - (1 - age) ** 2
    const r = 3 + 23 * expansion
    arc(ctx, 0, 0, r, 0, tau, color + 'aa', 1)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      const reach = i % 3 === 0 ? 7.5 : 3
      line(
        ctx,
        (r + 2) * Math.cos(a),
        (r + 2) * Math.sin(a),
        (r + reach) * Math.cos(a),
        (r + reach) * Math.sin(a),
        '#ffd895',
        1.6
      )
    }
    glow(ctx, 0, 0, 9 * (1 - age) + 1, color)
  }
}

function meteor(ctx, radius, color) {
  polygon(
    ctx,
    [
      [-radius, -1],
      [-0.6 * radius, -0.72 * radius],
      [0.28 * radius, -radius],
      [radius, -0.16 * radius],
      [0.68 * radius, 0.67 * radius],
      [-0.16 * radius, radius]
    ],
    '#853d37'
  )
  polygon(
    ctx,
    [
      [-radius, -1],
      [-0.6 * radius, -0.72 * radius],
      [0.28 * radius, -radius],
      [0, 0]
    ],
    color
  )
  polygon(
    ctx,
    [
      [0, 0],
      [0.28 * radius, -radius],
      [radius, -0.16 * radius],
      [0.68 * radius, 0.67 * radius]
    ],
    '#fff1bd'
  )
  line(ctx, 0, 0, -radius * 0.16, radius * 0.8, '#ffd48c', 0.8)
}

export const comet = {
  spacing: 11,
  track(ctx, length, age, color) {
    const width = 2 + (1 - age) ** 2 * 6
    line(ctx, 0, 0, length, 0, color + '25', width * 2.5)
    line(ctx, 0, 0, length, 0, color, width)
    line(ctx, 0, 0, length, 0, '#ffe9ba', width * 0.35)
  },
  stamp(ctx, i, age, color, fade) {
    const side = i % 2 ? 1 : -1
    const t = (age * fade) / 1000
    const y = side * (3 + t * (12 + (i % 5) * 6)) + Math.sin(t * 8 + i) * 1.8
    const x = -t * (6 + (i % 4) * 7)
    line(ctx, x - 3, y + side, x, y, i % 3 ? color : '#ffdfa8', 1.5)
  },
  head(ctx, age, color) {
    glow(ctx, 0, 0, 15, color)
    meteor(ctx, 6.5, color)
  },
  burst(ctx, age, color) {
    glow(ctx, 0, 0, 22 * (1 - age) + 2, color)
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.39996
      const d = (8 + (i % 4) * 7) * (1 - (1 - age) ** 2) + 3
      const x = Math.cos(angle) * d,
        y = Math.sin(angle) * d + 12 * age ** 2
      line(ctx, x * 0.72, y * 0.72, x, y, color + 'aa', 1.5)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle + age * 3)
      meteor(ctx, 2 + (i % 3), color)
      ctx.restore()
    }
  }
}

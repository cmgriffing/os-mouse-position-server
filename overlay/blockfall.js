import { polygon } from './drawing.js'

const pieces = [
  [
    [-1, 0],
    [0, 0],
    [1, 0],
    [0, -1]
  ],
  [
    [-1, -1],
    [-1, 0],
    [0, 0],
    [1, 0]
  ],
  [
    [-1, 0],
    [0, 0],
    [0, -1],
    [1, -1]
  ],
  [
    [-1, -1],
    [0, -1],
    [-1, 0],
    [0, 0]
  ],
  [
    [-2, 0],
    [-1, 0],
    [0, 0],
    [1, 0]
  ],
  [
    [-1, 0],
    [0, 0],
    [1, 0],
    [1, -1]
  ],
  [
    [-1, -1],
    [0, -1],
    [0, 0],
    [1, 0]
  ]
]

// Rotate the occupied cells first so every bevel keeps the same light source.
function piece(ctx, cells, unit, turn, color) {
  const cos = [1, 0, -1, 0][turn % 4],
    sin = [0, 1, 0, -1][turn % 4]
  for (const [col, row] of cells) {
    const x = (col * cos - row * sin) * unit,
      y = (col * sin + row * cos) * unit
    const edge = unit - 0.55,
      bevel = 1.1
    ctx.fillStyle = color
    ctx.fillRect(x, y, edge, edge)
    polygon(
      ctx,
      [
        [x, y],
        [x + edge, y],
        [x + edge - bevel, y + bevel],
        [x + bevel, y + bevel],
        [x + bevel, y + edge - bevel],
        [x, y + edge]
      ],
      '#ffffffad'
    )
    polygon(
      ctx,
      [
        [x + edge, y],
        [x + edge, y + edge],
        [x, y + edge],
        [x + bevel, y + edge - bevel],
        [x + edge - bevel, y + edge - bevel],
        [x + edge - bevel, y + bevel]
      ],
      '#15263885'
    )
    ctx.fillStyle = '#ffffff38'
    ctx.fillRect(x + bevel + 0.4, y + bevel + 0.4, unit * 0.3, unit * 0.22)
  }
}

export const blockfall = {
  spacing: 31,
  upright: true,
  stamp(ctx, i, age, color) {
    const unit = 5.5,
      cells = pieces[i % pieces.length]
    const drop = Math.min(6, Math.floor(age ** 2 * 10))
    const turn = i + Math.floor(age * 3)
    if (drop > 0 && drop < 6) {
      ctx.save()
      ctx.globalAlpha *= 0.18
      ctx.translate(0, (drop - 1) * unit)
      piece(ctx, cells, unit, turn, color)
      ctx.restore()
    }
    ctx.translate(0, drop * unit)
    piece(ctx, cells, unit, turn, color)
    if (drop === 6) {
      const spread = (age - Math.sqrt(0.6)) * 48
      ctx.fillStyle = '#fff3c5'
      for (const side of [-1, 1]) ctx.fillRect(side * (8 + spread), unit - spread * 0.25, 2, 1.3)
    }
  },
  burst(ctx, age, color) {
    for (let i = 0; i < 5; i++) {
      ctx.save()
      const x = Math.round(((i - 2) * 17 * age) / 2) * 2
      const y = Math.round((58 * age ** 2 - (44 + (i % 3) * 11) * age) / 2) * 2
      ctx.translate(x, y)
      piece(ctx, pieces[(i * 3) % 7], 4.6, i + Math.floor(age * 4), color)
      ctx.restore()
    }
  }
}

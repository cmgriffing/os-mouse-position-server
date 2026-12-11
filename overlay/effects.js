// Store viewport fractions so resizing the Browser Source preserves alignment.
export function createEffects(emit, endStroke, locate) {
  let display
  let previous
  function reset() {
    endStroke?.()
    display = previous = undefined
  }
  function accept(event) {
    if (!event || event.v !== 1) return
    if (event.type === 'snapshot') {
      reset()
      const d = event.display
      if (d && [d.x, d.y, d.width, d.height].every(Number.isFinite) && d.width > 0 && d.height > 0)
        display = d
    }
    if (!display || !Number.isFinite(event.x) || !Number.isFinite(event.y)) return
    const point = { x: (event.x - display.x) / display.width, y: (event.y - display.y) / display.height }
    if (point.x < 0 || point.y < 0 || point.x >= 1 || point.y >= 1) {
      if (previous) endStroke?.()
      previous = undefined
      return
    }
    if (!previous) locate?.(point)
    if (event.type === 'move' && previous) emit({ type: 'trail', from: previous, point })
    if (event.type === 'down') emit({ type: 'burst', point })
    previous = point
  }
  return { accept, reset }
}

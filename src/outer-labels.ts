export type Rect = { x: number; y: number; w: number; h: number }
export type PinLabel = Rect & { text: string; ink: string; tint: string; key?: string; selected?: boolean }
export const overlaps = (a: Rect, b: Rect, gap = 0) =>
  Math.abs(a.x - b.x) < a.w + b.w + gap && Math.abs(a.y - b.y) < a.h + b.h + gap

/** Rects use half extents. Solve against every visible symbol first, then
 * place the stop with the fewest options. This lets two nearby landmarks
 * share a boulevard without putting one name under the other marker. */
export function labelPositions(labels: PinLabel[], obstacles: Rect[], size: number, unit: number) {
  const gap = 6 * unit,
    margin = 11 * unit
  function positions(label: PinLabel) {
    const { w, h, x, y } = label
    const candidates: Rect[] = []
    function tryAt(a: number, b: number) {
      const px = Math.max(w + margin, Math.min(size - w - margin, a))
      const q = { x: px, y: b, w, h }
      if (b < h + margin || b > size - h - margin || obstacles.some((p) => overlaps(q, p, gap))) return
      candidates.push(q)
    }
    const sign = x > size / 2 ? -1 : 1
    const lateral = w + 42 * unit,
      height = h + 42 * unit
    for (const dir of [sign, -sign]) tryAt(x + dir * lateral, y)
    const preferred = y > size * 0.76 ? -1 : 1
    for (const dy of [preferred, -preferred]) {
      for (const dx of [0, 0.45, -0.45, 0.82, -0.82]) tryAt(x + dx * w, y + dy * height)
    }
    for (const dy of [preferred, -preferred])
      for (const dx of [sign, -sign]) {
        tryAt(x + dx * lateral, y + dy * (h + 9 * unit))
        tryAt(x + dx * lateral, y + dy * height)
      }
    // A dense cluster near the map border sometimes needs a second
    // row beyond the next icon. The renderer connects these with a leader.
    for (const dy of [preferred, -preferred])
      for (const dx of [0, sign, -sign]) {
        tryAt(x + dx * w, y + dy * (height + 2 * h + 9 * unit))
        tryAt(x + dx * lateral, y + dy * (height + 2 * h + 9 * unit))
      }
    return candidates
  }
  const slots = labels.map((label) => ({ label, choices: positions(label) }))
  const placed: { label: PinLabel; box: Rect }[] = []
  while (slots.length) {
    slots.sort(
      (a, b) =>
        Number(!!b.label.selected) - Number(!!a.label.selected) ||
        Number(!!b.label.key) - Number(!!a.label.key) ||
        a.choices.length - b.choices.length
    )
    const { label, choices } = slots.shift()!
    if (!choices.length) continue
    // Keep an open slot for the next stop when two easy choices compete.
    const score = (r: Rect, n: number) =>
      n +
      28 *
        slots.reduce((k, s) => k + Number(s.choices.length > 0 && s.choices.every((p) => overlaps(r, p, gap))), 0)
    let best = 0,
      cost = score(choices[0], 0)
    for (let i = 1; i < choices.length && i < cost; i++) {
      const next = score(choices[i], i)
      if (next < cost) {
        best = i
        cost = next
      }
    }
    const box = choices[best]
    placed.push({ label, box })
    for (const s of slots) s.choices = s.choices.filter((q) => !overlaps(q, box, gap))
  }
  return placed
}

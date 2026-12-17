import { random } from '../atlas.ts'

// The small atlas corners hold one leafy bough and a rose bed. Both
// fade to full transparency before the gutter even as the mip grows.
export function drawSprays(p: CanvasRenderingContext2D) {
  const rand = random(196606)
  function leaf(x: number, y: number, w: number, h: number, a: number, ink: string) {
    p.fillStyle = ink
    p.beginPath()
    p.ellipse(x, y, w, h, a, 0, Math.PI * 2)
    p.fill()
  }
  // Let the branches turn inward as they approach the irregular edge.
  // A hard clip here reads as a straight diagonal in the full-size crown.
  function envelope(x: number, y: number) {
    const a = Math.atan2(y - 133, x - 160)
    return ((x - 160) / 132) ** 2 + ((y - 133) / 111) ** 2 < 1 + 0.072 * Math.sin(a * 7) + 0.062 * Math.cos(a * 11)
  }
  const palette = ['#385127', '#597439', '#445c27', '#779842', '#819e4e', '#9bad5e', '#b9ce7a']
  function limb(x: number, y: number, a: number, len: number, depth: number) {
    let u = x + len * Math.sin(a),
      v = y - len * Math.cos(a)
    if (depth <= 2 && !envelope(u, v)) {
      // End the twig in a loose tuft a little short of the boundary.
      const r = 0.64 + 0.18 * rand()
      u = 160 + (u - 160) * r
      v = 133 + (v - 133) * r
      if (!envelope(u, v)) return
    }
    p.strokeStyle = depth > 2 ? '#66492b' : '#545f36'
    p.lineWidth = 0.85 + depth * 1.36
    p.beginPath()
    p.moveTo(x, y)
    p.quadraticCurveTo(x + (u - x) * 0.43 + Math.sin(4 * a) * 4, y + (v - y) * 0.57, u, v)
    p.stroke()
    if (depth <= 1) {
      for (let j = 0; j < 52; j++) {
        const scale = rand(),
          r = 3 + rand() * 5.13
        const px = u + (x - u) * scale + (rand() - 0.5) * 53,
          py = v + (y - v) * scale + (rand() - 0.5) * 56
        if (!envelope(px, py)) continue
        const color = palette[(j + (py < 120 ? 2 : 0)) % 7]
        leaf(px, py, r, r * 0.584, rand() * 3.14, color)
      }
    }
    if (!depth) return
    for (const s of [-1, 0, 1])
      limb(
        u,
        v,
        a + s * (0.393 + rand() * 0.633) + (rand() - 0.5) * 0.352,
        len * (0.606 + 0.233 * rand()),
        depth - 1
      )
  }
  p.save()
  p.translate(896, 704)
  limb(160, 311, -0.047, 94, 4)
  p.restore()
  p.save()
  p.translate(1216, 704)
  p.beginPath()
  p.rect(4, 4, 264, 304)
  p.clip()
  for (let i = 0; i < 74; i++) {
    const x = 17 + rand() * 234,
      y = 26 + rand() * 199
    p.strokeStyle = '#567c46'
    p.lineWidth = 4
    p.beginPath()
    p.moveTo(x + (rand() - 0.5) * 21, 299)
    p.lineTo(x, y)
    p.stroke()
    for (let j = 0; j < 5; j++) {
      leaf(
        x + (rand() - 0.5) * 21,
        y + rand() * (282 - y),
        9 + rand() * 8,
        8,
        rand() * Math.PI,
        ['#457047', '#40804a', '#86974a', '#69a24a'][j % 4]
      )
    }
    if (rand() > 0.36) {
      for (let j = 0; j < 7; j++)
        leaf(x + Math.sin(j) * 6, y + Math.cos(j) * 6, 6.83, 6.794, 0, ['#f74b2c', '#c82b16', '#fe8f41'][j % 3])
      leaf(x, y, 5.64, 4.2, 0, '#ffb645')
    }
  }
  p.restore()
}

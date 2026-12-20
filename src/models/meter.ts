import { Forms } from './forms.ts'

/** Enamel casing, two brass unions, numbered counter wheels and a lead seal.
 * The same unit comes off the plinth and sits between Ilie's palms. */
export function waterMeter() {
  const shape = new Forms()
  const red = 0xb92820,
    brass = 0xdd9849,
    ink = 0x191d1b,
    paper = 0xffefd0
  for (const side of [-1, 1]) {
    shape.rod(brass, [0, 0, 0], [side * 0.262, 0, 0], 0.045, 16, 0.64)
    shape.rod(brass, [side * 0.151, 0, 0], [side * 0.202, 0, 0], 0.066, 6, 0.6)
    for (let i = 0; i < 5; i++) {
      const x = side * (0.214 + i * 0.01)
      shape.rod(0x885735, [x, 0, 0], [x + 0.004 * side, 0, 0], 0.047, 14, 0.42)
    }
    shape.rod(ink, [side * 0.262, 0, 0], [side * 0.264, 0, 0], 0.034, 12)
  }
  shape.rod(red, [0, 0, 0.105], [0, 0, -0.084], 0.138, 28, 0.26, 0.152)
  shape.rod(0x791b16, [0, 0, -0.084], [0, 0, -0.112], 0.159, 28, 0.3)
  shape.rod(brass, [0, 0, -0.112], [0, 0, -0.119], 0.132, 28, 0.44)
  shape.rod(paper, [0, 0, -0.119], [0, 0, -0.121], 0.121, 28)
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const x = Math.cos(a),
      y = Math.sin(a)
    if (!(i % 3))
      shape.rod(0xb6aca1, [x * 0.146, y * 0.146, -0.112], [x * 0.146, y * 0.146, -0.118], 0.006, 6, 0.5)
    shape.rod(ink, [x * 0.096, y * 0.096, -0.122], [x * 0.109, y * 0.109, -0.122], 0.0015, 4)
  }
  for (let i = 0; i < 6; i++) {
    const x = 0.068 - i * 0.027
    shape.box(i === 5 ? red : ink, x, 0.025, -0.123, 0.025, 0.034, 0.003)
    shape.box(paper, x, 0.025, -0.126, 0.011, 0.02, 0.002)
    shape.box(ink, x, 0.025 + 0.004 * Math.sin(i), -0.128, 0.006, 0.009, 0.001)
  }
  shape.rod(red, [0.003, -0.04, -0.124], [-0.048, -0.073, -0.124], 0.005, 5, 0, 0.001)
  shape.rod(ink, [0.003, -0.04, -0.124], [0.003, -0.04, -0.13], 0.009)
  shape.rod(brass, [-0.17, 0, 0], [-0.19, -0.107, -0.02], 0.003)
  shape.box(red, -0.19, -0.133, -0.02, 0.04, 0.065, 0.009)
  const meter = shape.mesh()
  meter.name = 'Apometru · Scara B'
  return meter
}

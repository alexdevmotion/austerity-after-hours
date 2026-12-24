import { inset, mirror, move, path, rect, type Loop, type V } from './outline.ts'
import { chrome, enamel, jet, silver, type Relief, type Skin } from './relief.ts'
import { letter } from './letters.ts'

/** Uzina de Autoturisme Pitești, 1968 to 1990: an eagle on the peaks of the
 * Carpathians under the letters U.A.P. The 1300 has black letters on a bright
 * band, the 1310 bright letters on black. 52 × 70 mm. */
const k = 52 / 603
const at = (x: number, y: number): V => [(x - 473) * k, (490 - y) * k]
const trace = (d: string, n: number) => path(d, n).map((p) => move(p, at))

const shield = 'M172 85 H775 V480 C775 640 660 800 473 895 C286 800 172 640 172 480 Z'
const wingLeft =
  'M408 332 C360 312 322 334 300 390 C270 460 246 540 243 600 C243 630 256 640 272 624 C310 590 350 560 384 512 C410 476 420 440 414 402 Z'
const wingRight =
  'M526 330 C560 308 606 326 636 380 C668 444 700 540 699 596 C698 632 684 640 668 618 C640 574 604 520 566 482 C540 456 522 440 520 402 Z'
const bird =
  'M403 351 C416 334 440 326 464 329 C486 333 492 356 496 384 C504 420 524 452 532 494 C540 538 552 566 570 606 C574 634 556 644 538 636 C522 626 512 604 501 592 L498 672 L464 672 L462 594 C448 560 424 520 414 476 C408 446 424 424 440 404 C446 390 442 378 434 372 L416 368 Z'
const peaks =
  'M284 716 L322 690 L352 676 L392 694 L424 730 L436 676 L466 648 L506 662 L540 706 L580 676 L620 682 L662 716 C614 790 540 846 473 878 C406 846 330 790 284 716 Z'
const feathers: [string, number][] = [
  ['M392 352 C340 366 300 460 258 612', 15],
  ['M400 372 C360 390 322 470 284 596', 15],
  ['M404 396 C378 416 346 486 316 562', 14],
  ['M406 424 C392 446 372 492 348 534', 13],
  ['M544 350 C600 366 640 460 684 608', 15],
  ['M538 372 C582 396 624 480 656 582', 15],
  ['M534 396 C566 420 594 474 624 546', 14],
  ['M530 422 C548 442 566 466 592 506', 13],
]
const coverts = ['M322 400 L392 420', 'M306 446 L384 466', 'M548 420 L624 398', 'M556 464 L642 444']

function uap(r: Relief, ink: Skin, z: number) {
  const bars: [Loop, number][] = [
    [[at(270, 146), at(270, 184), at(284, 198), at(324, 198), at(338, 184), at(338, 146)], 21],
    [[at(246, 146), at(292, 146)], 15],
    [[at(316, 146), at(361, 146)], 15],
    [[at(508, 140), at(508, 204)], 27],
    [[at(398, 146), at(544, 146)], 15],
    [[at(498, 150), at(402, 202)], 17],
    [[at(436, 178), at(508, 178)], 13],
    [[at(374, 203), at(446, 203)], 13],
    [[at(474, 203), at(544, 203)], 13],
    [[at(606, 140), at(606, 204)], 27],
    [[at(574, 146), at(664, 146), at(686, 156), at(686, 170), at(664, 181), at(610, 181)], 15],
    [[at(574, 203), at(642, 203)], 13],
  ]
  for (const [line, width] of bars) r.line(line, width * k, z, 0.5, ink, { sides: r.fine ? 3 : 2 })
}

export function uapShield(r: Relief, brightBand = true) {
  const n = r.fine ? 5 : 3
  const [outer] = trace(shield, n)
  const face = inset([...outer].reverse(), 1.75)
  const split = at(0, 250)[1]
  const field = clip(face, split - 0.5),
    band = clip(face, split + 0.5, true)
  if (!r.fine) {
    // In traffic: rim, black field, bright eagle and band.
    r.slab(outer, 0, 2.4, chrome, 0.8)
    r.face(field, 2.7, jet)
    r.face(band, 2.7, brightBand ? silver : jet)
    for (const d of [wingLeft, wingRight, bird]) r.face(trace(d, 1)[0], 3.2, chrome)
    r.face(trace(peaks, 1)[0], 3.2, silver)
    const ink = brightBand ? jet : chrome
    for (const x of [304, 460, 630]) r.line([at(x - 52, 172), at(x + 52, 172)], 56 * k * 0.55, 2.8, 0.4, ink)
    return
  }
  // Back plate, then a raised rim around the two enamel cells.
  r.face(face, 1.5, chrome)
  r.slab(outer, 0, 3.1, chrome, 0.55, [face])
  r.slab([[face[0][0] + 0, split - 0.55], ...bar(face, split)], 1.5, 2.9, chrome, 0.3)
  r.face(field, 1.9, jet)
  r.dome(band, 1.9, 2.15, brightBand ? silver : jet, 2)
  uap(r, brightBand ? jet : chrome, 2.05)
  r.swell(trace(peaks, 2)[0], 1.9, 3.3, silver, 1.3)
  for (const d of [
    'M424 730 L452 700 L473 742',
    'M352 678 L366 724 L402 762',
    'M540 708 L520 744 L548 792',
    'M610 686 L588 730 L604 760',
  ])
    r.line(trace(d, 1)[0], 0.9, 3.15, 0.45, silver)
  r.swell(trace(wingLeft, 3)[0], 1.9, 3.5, chrome, 1.15)
  r.swell(trace(wingRight, 3)[0], 1.9, 3.5, chrome, 1.15)
  for (const [d, w] of feathers)
    r.line(
      trace(d, 3)[0],
      (t) => w * k * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.7))),
      3.3,
      0.62,
      chrome
    )
  for (const d of coverts) r.line(trace(d, 1)[0], 0.8, 3.6, 0.42, chrome)
  r.swell(trace(bird, 3)[0], 1.9, 4.3, chrome, 1.6)
  r.line(trace('M452 420 C462 480 484 540 532 612', 4)[0], (t) => 2.4 - t, 4.0, 0.7, chrome, { sides: 3 })
  for (const d of ['M432 452 L478 470', 'M438 492 L494 508', 'M452 532 L508 542', 'M466 566 L522 578'])
    r.line(trace(d, 1)[0], 0.75, 4.2, 0.45, chrome)
}

/** Part of a convex loop below (or above) a height. */
function clip(p: Loop, y: number, above = false): Loop {
  const out: V[] = []
  const inside = (q: V) => (above ? q[1] >= y : q[1] <= y)
  p.forEach((b, i) => {
    const a = p[(i + p.length - 1) % p.length]
    if (inside(a) !== inside(b)) out.push([a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y])
    if (inside(b)) out.push(b)
  })
  return out
}
function bar(p: Loop, y: number): Loop {
  const x = Math.max(...clip(p, y).map((q) => q[0]))
  return [
    [x, y - 0.55],
    [x, y + 0.55],
    [-x, y + 0.55],
  ]
}

/** The word on the shields of the nineties: narrow, waisted capitals. */
function narrowDacia(r: Relief, y: number, h: number, w: number, z: number, skin: Skin) {
  letter(r, 'DACIA', { h, weight: h * 0.15, gap: 0.16, serif: 0.16, fit: w, y, z, depth: 0.6, skin })
}
const plainShield = (w: number, h: number, sag: number, n: number): Loop => {
  const [half] = path(`M0 ${-h / 2} C${w * 0.24} ${-h * 0.36} ${w * 0.5} ${-h * 0.12} ${w / 2} ${h * 0.3}`, n)
  const right: Loop = [...half, [w * 0.485, h / 2 - sag]]
  return [...right, ...mirror(right).slice(0, -1)]
}
/** 1990 to 2003. Black first, blue from 1997. */
export function daciaShield(r: Relief, blue: boolean) {
  const outer = plainShield(46, 58, 0, r.fine ? 8 : 4),
    face = inset(outer, blue ? 1.3 : 2)
  const ground = enamel(blue ? 0x123f9d : 0x0b0c0f)
  if (r.fine) {
    r.slab(outer, 0, 2.6, chrome, 0.6, [face])
    r.dome(face, 1.9, 2.7, ground)
  } else {
    r.slab(outer, 0, 2, chrome, 0.8)
    r.face(face, 2.4, ground)
  }
  narrowDacia(r, 11, 15.5, 31, 2.3, silver)
}

/** The Logan of 2004: blue field with rising triangles, on grille and boot. */
export function loganShield(r: Relief) {
  const n = r.fine ? 9 : 4
  const outer = plainShield(74, 92, 0, n),
    face = inset(outer, 3.2)
  const deep = enamel(0x1238a8),
    bright = enamel(0x2f7fe0)
  if (r.fine) r.slab(outer, 0, 4.6, chrome, 1.3, [face])
  else r.slab(outer, 0, 3, chrome, 1.4)
  r.face(face, 3.3, deep)
  const size = r.fine ? 8 : 16
  for (let y = 12 - size; y > -46; y -= size)
    for (let x = -40; x < 40; x += size) {
      const cell = within(
        [
          [x, y],
          [x + size, y],
          [x + size, y + size],
        ],
        face
      )
      if (cell.length > 2) r.face(cell, 3.4, bright)
    }
  letter(r, 'DACIA', {
    h: 10,
    weight: 2.2,
    gap: 0.16,
    serif: 0.14,
    fit: 56,
    y: 26,
    z: 3.3,
    depth: 0.7,
    skin: silver,
  })
}
/** The part of a face inside a convex counter-clockwise loop. */
function within(p: Loop, frame: Loop): Loop {
  frame.forEach((b, i) => {
    const a = frame[(i + frame.length - 1) % frame.length]
    const side = (q: V) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])
    const out: V[] = []
    p.forEach((q, j) => {
      const o = p[(j + p.length - 1) % p.length],
        s = side(o),
        t = side(q)
      if (s > 0 !== t > 0) out.push([o[0] + ((q[0] - o[0]) * s) / (s - t), o[1] + ((q[1] - o[1]) * s) / (s - t)])
      if (t > 0) out.push(q)
    })
    p = out
  })
  return p
}

/** Bright letters on a black plaque, as on the boots of the 1300 and the 1310. */
export type Plaque = {
  ground?: Skin
  ink?: Skin
  lean?: number
  weight?: number
  cap?: number
  rim?: boolean
  serif?: number
}
export function plaque(
  r: Relief,
  text: string,
  w: number,
  h: number,
  { ground = jet, ink = chrome, lean = 0, weight = 0.2, cap = 0.54, rim = true, serif = 0 }: Plaque = {}
) {
  const n = r.fine ? 3 : 1,
    z = rim ? 1.75 : 1.4
  if (rim) {
    r.slab(rect(0, 0, w, h, r.fine ? h * 0.08 : 0, n), 0, 1.6, chrome, 0.4)
    r.face(rect(0, 0, w - 2.4, h - 2.4, r.fine ? h * 0.05 : 0, n), z, ground)
  } else r.slab(rect(0, 0, w, h, r.fine ? h * 0.06 : 0, n), 0, z, ground, 0.4)
  letter(r, text, {
    h: h * cap,
    weight: h * cap * weight,
    gap: 0.2,
    lean,
    fit: w * 0.87,
    serif,
    z,
    depth: 0.7,
    skin: ink,
  })
}
/** Separate letters pinned to the panel. */
export function pinned(
  r: Relief,
  text: string,
  w: number,
  h: number,
  { ink = chrome, lean = 0, weight = 0.19 }: Pick<Plaque, 'ink' | 'lean' | 'weight'> = {}
) {
  letter(r, text, { h, weight: h * weight, gap: 0.2, fit: w, lean, z: 0, depth: 1.2 + h * 0.03, skin: ink })
}

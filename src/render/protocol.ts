/** The three hard-wired camera feeds on Nicu's mixer. The last one is
 * rebroadcast on the street signs and stays on the monitor during the siege.
 * Coordinates are in the 512 × 288 raster, independent of HUD scale. */
type Screen = CanvasRenderingContext2D
const ink = '#142635',
  paper = '#fff2c9',
  red = '#d03030',
  gold = '#ffbd45'

function box(c: Screen, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function oval(c: Screen, color: string, x: number, y: number, w: number, h: number, angle = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
  c.fill()
}
function label(c: Screen, color: string, words: string, x: number, y: number, size: number) {
  c.fillStyle = color
  c.font = '900 ' + size + 'px "Barlow Condensed",sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(words, x, y)
}

function conference(c: Screen, time: number) {
  // Everyone left the meeting. Even the microphone is dripping.
  box(c, '#842234', 0, 0, 512, 288)
  for (let x = -12; x < 520; x += 38) {
    box(c, '#701d2e', x, 0, 14, 240)
    box(c, '#ac3230', x + 24, 0, 9, 240)
  }
  box(c, '#491722', 102, 29, 312, 72)
  box(c, red, 99, 24, 312, 72)
  label(c, paper, 'ȘEDINȚĂ ÎN CURS', 254, 56, 41)
  for (let x = 56; x < 520; x += 100) {
    box(c, ink, x - 38, 133, 76, 80)
    box(c, '#455555', x - 33, 138, 66, 65)
    box(c, '#345154', x - 32, 144, 60, 53)
  }
  box(c, '#d89e61', 0, 188, 512, 100)
  for (let x = 56; x < 520; x += 100) {
    box(c, '#845342', x - 38, 197, 78, 20)
    box(c, paper, x - 38, 195, 76, 19)
    label(c, ink, 'PREZENT', x, 204, 15)
  }
  oval(c, '#995238', 263, 247, 46, 10)
  oval(c, ink, 253, 242, 34, 9)
  c.strokeStyle = ink
  c.lineWidth = 6
  c.beginPath()
  c.moveTo(251, 243)
  c.quadraticCurveTo(264, 208, 236, 153)
  c.stroke()
  oval(c, ink, 231, 141, 13, 22, -0.5)
  oval(c, red, 240, 151, 9, 3, -0.5)
  oval(c, '#82f7ed', 224, 157 + ((time * 78) % 93), 3, 5)
}

function lockers(c: Screen) {
  box(c, '#f4c783', 0, 0, 512, 288)
  for (let i = 0; i < 6; i++) {
    const x = i * 86
    box(c, ink, x, 0, 86, 230)
    box(c, i === 3 ? '#32474b' : '#438186', x + 3, 0, 80, 227)
    for (let y = 52; y < 74; y += 7) box(c, '#253646', x + 18, y, 52, 4)
    if (i !== 3) {
      box(c, paper, x + 26, 89, 36, 24)
      label(c, ink, '0' + (i + 1), x + 44, 101, 19)
      box(c, '#b8ede4', x + 11, 115, 7, 33)
    }
  }
  box(c, '#e2c9a6', 266, 96, 51, 106)
  box(c, '#fef5d5', 288, 96, 38, 120)
  box(c, red, 288, 190, 38, 8)
  for (const x of [44, 396]) box(c, ink, x, 221, 12, 57)
  box(c, '#ac672d', 23, 209, 409, 23)
  box(c, '#f6c882', 23, 207, 409, 7)
  const hat = (x: number) => {
    oval(c, ink, x, 205, 48, 9)
    box(c, '#422722', x - 35, 182, 70, 19)
    oval(c, '#273c45', x, 178, 52, 16)
    box(c, red, x - 34, 184, 68, 6)
    label(c, gold, '★', x, 180, 28)
  }
  hat(101)
  hat(220)
  for (const x of [329, 361]) {
    oval(c, red, x, 258, 12, 23, 0.39)
    oval(c, paper, x + 3, 251, 13, 8, 0.39)
  }
}

function director(c: Screen, time: number) {
  const sway = Math.sin(time * 1.65)
  c.save()
  c.translate(264 + sway * 5, 151 + Math.cos(time * 2.4) * 3)
  c.rotate(sway * 0.035)
  // Inner tube and its reflection.
  oval(c, '#137386', 7, 56, 99, 42)
  oval(c, '#b32c29', 0, 42, 96, 46)
  oval(c, '#eb513f', 0, 37, 96, 42)
  oval(c, '#8e241c', 0, 32, 63, 24)
  oval(c, '#dd8953', 0, 20, 52, 33)
  oval(c, '#f8ae6f', 0, 13, 50, 29)
  oval(c, '#ae5a3f', -8, 14, 23, 13)
  oval(c, '#f79855', -8, -14, 40, 35)
  oval(c, '#ffc287', -12, -18, 35, 31)
  oval(c, '#ffc287', 31, -12, 9, 10)
  // A severe parting, gold-rimmed shades and the official moustache.
  oval(c, ink, 23, -38, 13, 24, -0.64)
  oval(c, ink, -15, -47, 41, 12, -0.17)
  oval(c, '#586064', -13, -52, 29, 3, -0.18)
  box(c, ink, -50, -27, 82, 6)
  for (const x of [-34, -3]) {
    oval(c, gold, x, -20, 17, 14)
    oval(c, ink, x, -21, 15, 11)
    oval(c, '#7dbdb8', x - 5, -24, 6, 2, -0.55)
  }
  oval(c, ink, -17, 0, 22, 6)
  oval(c, '#e6894d', -20, -8, 8, 7)
  oval(c, paper, -18, 8, 10, 2)
  for (const sign of [-1, 1]) {
    oval(c, '#f9b779', sign * 61, 21, 38, 12, sign * 0.26)
    oval(c, '#ffbe82', sign * 87, 30, 12, 13)
  }
  // The waterproof copy of the Party newspaper folds as he reads it.
  c.save()
  c.translate(0, 39)
  c.rotate(-0.09 + Math.sin(time * 2.7) * 0.025)
  box(c, '#e6d7ab', -63, -15, 126, 54)
  box(c, paper, -63, -15, 62, 54)
  label(c, '#a32326', 'SCÂNTEIA', 0, -3, 21)
  for (const x of [-56, 7]) for (let y = 10; y < 33; y += 6) box(c, '#756550', x, y, 48, 2)
  c.restore()
  c.restore()
}

function pool(c: Screen, t: number) {
  box(c, '#20869c', 0, 0, 512, 288)
  for (let i = 0; i < 15; i++) {
    const y = 48 + i * 16
    for (let j = 0; j < 11; j++) {
      const w = Math.sin(j * 14 + i * 17 + 2.3 * t)
      box(c, i % 2 ? '#3dabb7' : '#64c7cb', j * 48 + w * 15, y + w * 4, 24 + w * 17, 2)
    }
  }
  box(c, '#efdfb1', 0, 0, 512, 38)
  for (let i = 0; i < 512; i += 28) box(c, '#c0946c', i, 0, 1, 38)
  box(c, '#183d4e', 0, 38, 512, 8)
  box(c, paper, 0, 46, 512, 3)
  for (const y of [64, 250]) {
    for (let i = 0; i < 31; i++) {
      box(c, i % 4 < 2 ? '#d83c28' : paper, i * 17, y + 3 * Math.sin(i * 0.6 + t * 2), 16, 8)
    }
  }
  for (const x of [396, 438]) {
    box(c, ink, x, 23, 9, 81)
    box(c, paper, x, 23, 5, 79)
  }
  for (const y of [77, 95]) box(c, '#91cdc9', 397, y, 44, 6)
  director(c, t)
  const x = 92 + Math.sin(t * 0.9) * 18,
    y = 173 - Math.sin(t * 2.5) * 4
  oval(c, '#106779', x, y + 11, 30, 8)
  oval(c, gold, x, y, 22, 12)
  oval(c, gold, x + 12, y - 14, 11, 12)
  oval(c, red, x + 22, y - 10, 7, 3)
  oval(c, ink, x + 14, y - 17, 2, 2)
}

export function evidencePhoto(c: Screen) {
  c.save()
  c.beginPath()
  c.rect(43, 61, 310, 383)
  c.clip()
  c.translate(-202, 25)
  c.scale(1.51, 1.51)
  pool(c, 0)
  c.restore()
}

// The TV signal runs at 12 fps. Keep the 3D renderer and the timing needle
// at their own refresh rate, and stop painting as soon as the broadcast ends.
export function monitor() {
  const screen = document.createElement('canvas')
  screen.width = 512
  screen.height = 288
  screen.setAttribute('aria-hidden', 'true')
  screen.className = 'pool-feed'
  let previous = -1
  let channel = -1
  const p = screen.getContext('2d')!
  return (parent: HTMLElement | null, feed: number, seconds: number, noise: number) => {
    if (!parent) {
      if (screen.parentElement) screen.remove()
      return
    }
    if (parent !== screen.parentElement) parent.appendChild(screen)
    const frame = Math.floor(seconds * 12)
    if (previous === frame && channel === feed) return
    channel = feed
    previous = frame
    if (feed === 0) conference(p, seconds)
    else if (feed === 1) lockers(p)
    else pool(p, seconds)
    p.globalAlpha = Math.min(0.7, noise * 1.1)
    for (let i = 0; i < 28; i++) {
      const y = (frame * (11 + i) + 71 * i) % 288
      box(p, i % 3 ? '#081627' : '#ffffff', 0, y, 512, 1 + (i % 3))
    }
    p.globalAlpha = 1
    box(p, '#0f1a22e8', 9, 9, 91, 29)
    label(p, paper, 'CAM 0' + (feed + 1), 55, 22, 21)
    box(p, red, 338, 9, 164, 29)
    label(p, paper, feed === 2 ? 'BAZIN   •   38 °C' : 'C.C.   /   PROTOCOL', 420, 22, 20)
    if (feed === 2) {
      box(p, '#10252ff1', 104, 247, 304, 31)
      label(p, paper, 'PLĂTEȘTE   /   SCARA B   •   AP. 16', 256, 261, 20)
    }
    for (let y = 0; y < 288; y += 4) box(p, '#030c172c', 0, y, 512, 1)
  }
}

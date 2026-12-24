import { elevation } from '../carpati/terrain.ts'
import { atSea } from '../litoral.ts'
import { inPass } from '../carpati.ts'
import { inBorgo } from '../borgo.ts'
import type { Group, PerspectiveCamera } from 'three'
import type { Simulation } from '../simulation.ts'
import { clamp, distance } from '../world.ts'
import { sights } from '../life/places.ts'
import { filePrint, printAt, reelSlot, rollSize, smallPrint, onSheet, onRoll } from './album.ts'
import { inView, nearby, shotPose, subjectAt, type Subject } from './subjects.ts'
import './finder.css'

type Capture = 'album' | 'download'
const stocks = ['Color', 'Alb-negru', 'Diapozitiv']
const serial = (n: number) => String(n).padStart(2, '0')
const label = (i: number) => subjectAt(i)?.name ?? 'Clișee libere · ' + serial(i - 7)
const earned = (g: Simulation, travel: boolean) => (travel ? g.pocket.book.travelPrints : g.pocket.book.prints)
const count = (g: Simulation, travel: boolean) => sights.filter((_, i) => earned(g, travel) & (1 << i)).length
const series = (travel: boolean) => (travel ? 'Munte și mare' : 'București')

function finder() {
  const ui = document.createElement('section')
  ui.id = 'finder'
  ui.hidden = true
  ui.innerHTML = `
    <div class="negative">
      <header><span>Fotoclub &nbsp; / &nbsp; București</span><strong></strong><span> <b></b> <kbd>I</kbd> Album &nbsp; <kbd>P</kbd> Exit</span></header>
      <div class="matte"><div></div><i></i><div></div></div>
      <div class="caption"></div>
      <footer>
        <span><kbd>Space</kbd> Shutter</span><span><kbd>Enter</kbd> Save PNG</span>
        <span><kbd>C</kbd> View</span><span><kbd>F</kbd> Film</span><span><kbd>A</kbd> Focus</span>
        <span><kbd>−</kbd> <kbd>+</kbd> Light</span><span>Wheel · Lens</span><span><kbd>H</kbd> Hide</span>
      </footer>
    </div>
    <div class="printTray" hidden>
      <div class="proof"><img alt=""><p></p><b></b></div>
      <aside><h2></h2><p></p>
        <div class="sheet"></div>
        <footer><span><kbd>←</kbd> <kbd>→</kbd> Browse</span><button type="button" class="changeFilm" tabindex="-1"><kbd>Tab</kbd> Film</button><span class="pinShot"><kbd>G</kbd> GPS</span><span><kbd>I</kbd> Back</span></footer>
      </aside>
    </div>
    <output role="status" hidden></output>`
  document.body.appendChild(ui)
  return ui
}

/** Runs in the same frame as the rendered shot. Copies the game canvas
 * before WebGL discards its buffer, so gameplay needs no preserved context. */
export class PhotoMode {
  private ui = finder()
  private caption = this.ui.querySelector<HTMLElement>('.caption')!
  private dial = this.ui.querySelector('strong')!
  private counter = this.ui.querySelector('header b')!
  private output = this.ui.querySelector('output')!
  private tray = this.ui.querySelector<HTMLElement>('.printTray')!
  private pending?: Capture
  private scene?: Subject
  private frame = -1
  private eye = false
  private clean = false
  private focus = 0
  private stops = 0
  private until = 0
  private fov = 56
  private selected = 0
  private recent = 0
  private travel = false
  private stock = 0
  private elevation = 0
  private clock = 0
  private memory = ''
  get settings() {
    return { exposure: 2 ** (this.stops / 3), stock: this.stock, aperture: this.focus === 1 ? 22 : 14 }
  }
  get album() {
    return !this.tray.hidden
  }
  open(g: Simulation) {
    this.eye = false
    this.stops = this.elevation = this.focus = this.stock = this.recent = 0
    this.scene = g.life.metro ? undefined : nearby(g)
    this.travel = this.scene ? this.scene.i >= rollSize : atSea(g.player) || inPass(g.player) || inBorgo(g.player)
    this.recent = this.scene?.i ?? onRoll(0, this.travel)
    this.frame = -1
    this.clock = this.until = 0
    this.fov = 56
    this.memory = ''
    this.clean = this.ui.hidden = false
    this.output.hidden = this.tray.hidden = true
    this.ui.className = ''
    this.indicators(g)
  }
  close() {
    this.ui.hidden = true
    this.tray.hidden = true
    this.tray.querySelector('.sheet')!.replaceChildren()
    this.memory = ''
    this.pending = undefined
  }
  private indicators(g: Simulation) {
    const travel = this.frame === -1 ? this.travel : this.frame >= rollSize
    this.ui.querySelector('header span')!.textContent = 'Fotoclub  /  ' + series(travel)
    this.counter.textContent = serial(count(g, travel)) + ' / 08'
    this.dial.textContent =
      stocks[this.stock] +
      '   ·   ' +
      Math.round(12 / Math.tan((this.fov * Math.PI) / 360)) +
      ' mm    ' +
      (this.stops >= 0 ? '+' : '') +
      (this.stops / 3).toFixed(1) +
      ' EV  ·  ' +
      ['Deep', 'Centre', 'Portrait'][this.focus]
  }
  private roll(g: Simulation) {
    this.output.hidden = true
    const tray = this.tray
    this.ui.classList.add('albumOpen')
    tray.hidden = false
    const sheet = tray.querySelector('.sheet')!
    sheet.replaceChildren()
    tray.querySelector('h2')!.textContent = this.travel ? 'Munte și mare' : 'Vederi din București'
    tray.querySelector<HTMLButtonElement>('.changeFilm')!.onclick = () => this.key('Tab', g)
    for (let j = 0; j < rollSize; j++) {
      const i = onRoll(j, this.travel)
      const box = document.createElement('button')
      box.type = 'button'
      box.tabIndex = -1
      box.title = label(i)
      box.setAttribute('aria-label', label(i))
      box.onclick = () => this.select(j)
      const data = printAt(i)
      if (data) {
        const img = new Image()
        img.alt = label(i)
        img.src = data
        box.append(img)
      }
      const code = document.createElement('b')
      code.textContent = serial(i + 1)
      box.append(code)
      sheet.append(box)
    }
    const total = count(g, this.travel)
    tray.querySelector('aside p')!.textContent =
      total === 8
        ? 'Series complete. The last four frames are yours.'
        : total + ' / 8 views. Earn 10 lei per first print and 45 for the set. Four personal frames follow.'
    this.select(onSheet(this.recent))
  }
  private select(i: number) {
    this.selected = (i + rollSize) % rollSize
    const slot = onRoll(this.selected, this.travel)
    this.recent = slot
    const tray = this.tray
    const data = printAt(slot)
    const preview = tray.querySelector('img')!
    tray.querySelectorAll('.sheet button').forEach((el, j) => el.classList.toggle('picked', j === this.selected))
    preview.hidden = !data
    if (data) preview.src = data
    const caption = label(slot)
    const subject = subjectAt(slot)
    tray.querySelector<HTMLElement>('.pinShot')!.hidden = !subject
    preview.alt = caption
    tray.querySelector('.proof b')!.textContent = serial(slot + 1) + '   /   ' + caption
    tray.querySelector('.proof p')!.textContent = data
      ? ''
      : subject
        ? ('where' in subject ? subject.where : 'Take the bus to ' + caption) + '. Frame with R and press Space.'
        : 'Press Space anywhere to make a print.'
  }
  wheel(delta: number, g: Simulation) {
    if (this.album) return
    this.fov = clamp(this.fov * Math.exp(clamp(delta / 660, -0.27, 0.27)), 13, 84)
    this.indicators(g)
  }
  key(code: string, g: Simulation) {
    if (this.album) {
      if (code === 'KeyI' || code === 'Escape' || code === 'KeyX') {
        this.tray.hidden = true
        this.ui.classList.remove('albumOpen')
      }
      if (code === 'Tab') {
        this.travel = !this.travel
        this.roll(g)
      }
      if (code === 'KeyG') {
        const subject = subjectAt(this.recent)
        if (!subject) return
        const destination = this.travel
          ? 'view-' + subject.id
          : subject.id === 'village'
            ? 'ignat'
            : 'see-' + subject.id
        if (g.life.pin(destination)) {
          g.notice('Fotoclub   /   ' + subject.name + '    ·    GPS')
          g.cue('ping')
          return 'pinned'
        }
        this.tray.querySelector('aside p')!.textContent = 'Finish your current activity to set a new route.'
      }
      if (code === 'ArrowLeft') this.select(this.selected - 1)
      if (code === 'ArrowRight') this.select(this.selected + 1)
      if (code === 'ArrowUp') this.select(this.selected - 4)
      if (code === 'ArrowDown') this.select(this.selected + 4)
      return
    }
    if (code === 'KeyI') return this.roll(g)
    if (code === 'KeyC') this.eye = !this.eye
    if (code === 'KeyA') this.focus = (this.focus + 1) % 3
    if (code === 'KeyF') this.stock = (this.stock + 1) % stocks.length
    if (code === 'KeyH') {
      this.clean = !this.clean
      this.ui.classList.toggle('clean', this.clean)
    }
    if (code === 'Equal' || code === 'NumpadAdd') this.stops = Math.min(6, this.stops + 1)
    if (code === 'Minus' || code === 'NumpadSubtract') this.stops = Math.max(-6, this.stops - 1)
    if (code === 'BracketLeft') this.wheel(92, g)
    if (code === 'BracketRight') this.wheel(-92, g)
    if (code === 'KeyR' && this.scene) {
      const pose = shotPose({ x: g.player.x, y: this.eyeHeight(g), z: g.player.z }, this.scene)
      g.viewYaw = pose.yaw
      g.pitch = clamp(pose.pitch, -1.23, 1.3)
      this.eye = true
      this.focus = 0
      this.fov = clamp(
        (360 / Math.PI) * Math.atan((0.74 * this.scene.span) / Math.max(1, distance(g.player, this.scene.point))),
        37,
        82
      )
    }
    if (code === 'Space') this.pending = 'album'
    if (code === 'Enter' || code === 'NumpadEnter') this.pending = 'download'
    this.indicators(g)
  }
  move(g: Simulation, keys: Set<string>, dt: number) {
    this.clock += Math.min(0.11, dt)
    if (this.clock >= this.until) this.output.hidden = true
    if (this.album) return
    const delta = (pos: string, neg: string) => +keys.has(pos) - +keys.has(neg)
    const travel = (dt * this.fov) / 48
    g.viewYaw += travel * delta('ArrowLeft', 'ArrowRight')
    g.pitch = clamp(g.pitch + travel * 0.71 * delta('ArrowDown', 'ArrowUp'), -1.23, 1.3)
    this.elevation = clamp(this.elevation + dt * 1.63 * delta('KeyW', 'KeyS'), -0.86, g.life.indoors ? 0.55 : 1.75)
  }
  get lift() {
    return this.elevation
  }
  private eyeHeight(g: Simulation) {
    const ground = g.state.upstairs ? 5.1 : elevation(g.player.x, g.player.z)
    return (
      ground +
      (g.state.driving
        ? g.car.height + g.car.lift + 0.28 + Math.max(0, this.elevation)
        : 1.57 + g.hero.lift + this.elevation)
    )
  }
  compose(g: Simulation, cam: PerspectiveCamera, hero: Group) {
    const train = g.life.metro
    if (train) {
      cam.position.y = clamp(
        cam.position.y + this.elevation + (this.eye ? -0.35 : 0),
        0.57,
        train.aboard ? 1.86 : 2.25
      )
    } else if (this.eye) {
      const a = g.player,
        y = this.eyeHeight(g)
      cam.position.set(a.x, y, a.z)
      hero.visible = false
    }
    cam.rotation.set(-g.pitch, g.viewYaw, 0, 'YXZ')
    cam.fov = this.fov
    cam.focus =
      this.focus === 0 ? 0 : this.focus === 1 ? -1 : train ? 1.55 : Math.max(0.5, distance(g.player, cam.position))
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const target = train ? undefined : inView(g, cam, this.scene),
      subject = target ?? this.scene
    const frame = target?.i ?? -1
    if (this.frame !== frame) {
      this.frame = frame
      this.indicators(g)
    }
    const ready = this.frame !== -1
    const caption = subject
      ? ready
        ? '◉   ' +
          subject.name +
          '   ·   ' +
          (earned(g, subject.i >= rollSize) & (1 << onSheet(subject.i))
            ? 'New print'
            : count(g, subject.i >= rollSize) === 7
              ? '+55 lei'
              : '+10 lei')
        : 'R    Frame ' + subject.name
      : '↑ ↓ ← →   Look    ·    W S   Elevation    ·    ' +
        (train ? 'Metrou · ' + train.stop.name : this.eye ? 'Eye level' : 'Orbit')
    if (caption !== this.memory) {
      this.memory = caption
      this.caption.textContent = caption
      this.caption.classList.toggle('ready', ready)
    }
  }
  capture(g: Simulation, canvas: HTMLCanvasElement) {
    if (!this.pending) return
    const save = this.pending
    this.pending = undefined
    const index = this.frame
    let report = ''
    try {
      if (save === 'download') {
        const link = document.createElement('a')
        link.download =
          'Bucuresti-' + (this.scene?.id ?? 'oras') + '-' + g.life.clockText.replace(':', '') + '.png'
        link.href = canvas.toDataURL('image/png')
        link.click()
        report = 'PNG   /   ' + canvas.width + ' × ' + canvas.height
      } else {
        const slot = index >= 0 ? index : reelSlot()
        const image = smallPrint(canvas)
        const ok = filePrint(slot, image)
        const lei = ok || printAt(slot) === image ? g.pocket.photograph(index) : 0
        this.recent = slot
        if (index >= 0) this.travel = slot >= rollSize
        this.memory = ''
        report =
          (ok ? 'Print ' + serial(slot + 1) : 'Session only') +
          '   /   ' +
          label(slot) +
          (lei ? '    +' + lei + ' lei' : '')
      }
      g.cue('shutter')
      this.indicators(g)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        this.ui.animate([{ backgroundColor: '#100e0cd9' }, { backgroundColor: 'transparent' }], { duration: 225 })
    } catch {
      report = 'No print   /   Use a screenshot instead'
    }
    this.until = this.clock + 2.16
    this.output.textContent = report
    this.output.hidden = false
  }
}

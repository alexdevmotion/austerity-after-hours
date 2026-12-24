import './garage.css'
import { controlCode } from './controls.ts'
import { Depot } from './render/depot.ts'
import {
  Dacia1100,
  DaciaCabrio,
  drives,
  garageName,
  garageOrder as order,
  vehicles,
  type DriveMode,
} from './fleet.ts'
import { clamp } from './world.ts'
import { bestEscape } from './storage.ts'
import { papers, type Job } from './plan/districts.ts'

const body = [
  'Scara B • Intervenții termice',
  'Family estate',
  'Three-door hatchback',
  'Five-door liftback',
  'București taxi',
  'Five-door hatchback',
  'Work pickup',
  'City hatchback',
  'Four-door saloon',
  'Three-axle tipper',
  'Freight lorry',
  'Mașina poporului',
  'Two-stroke saloon',
  'Primăria • Ghișeul mobil',
  'Serviciul de protocol',
  'Ocolul silvic • 4×4',
  'U.A.P. • Cupa constructorilor',
  'Raliul Prieteniei • Grupa B',
  'Import pe valută • Motor central',
  'Protocol • Cabinetul doi',
  'Tranziția S.R.L. • Omologare',
  'C.A.P. Cotroceni • 930',
  'Colibași • Prima serie',
  'P.T.T.R. • Duba poștală',
  'Câmpulung • 4×4',
  'Bielsko-Biała • Maluch',
  'Eisenach • În concediu',
  'Moscova • Pentru export',
  'Mladá Boleslav • Motor spate',
  'Colibași • Spre Costinești',
  'A.C.R. • Echipajul nr. 23',
  'Ministerul de Interne',
  'Toliatti • Uzina VAZ',
  'Toliatti • Cu grilă cromată',
  'Toliatti • 4×4',
  'Varșovia • Licență Fiat',
  'Gorki • Cu cerb pe capotă',
  'Protocol • Mașina de paradă',
  'Billancourt • Schimbător în bord',
  'Levallois • Doi cilindri',
  'Milano • Decapotabilă',
  'Stuttgart • Corp diplomatic',
  'Bochum • Venit în concediu',
  'Köln • Coupé',
  'Ulianovsk • 4×4 cu prelată',
  'München • Transport internațional',
  'Muscel • 4×4 cu prelată',
  'Brașov • Serie mică',
  'Zwickau • Lăsat la vatră',
]
const notes = [
  'Cheia e la Mara. A doua e o șurubelniță.',
  'Șapte locuri. Nouă cu neamuri.',
  'Are piese de Citroën. Lipsesc amândouă.',
  'Primul proprietar așteaptă încă garanția.',
  'Nu merg în direcția aia, șefu’.',
  'Libertate de mișcare. În limita benzinei.',
  'Marfă cât încape. Factură cât doriți.',
  'Locul de parcare se ia acasă.',
  'Se vinde cu locul la coadă la benzină.',
  'Mută munții. Avizele vin după.',
  'Pâine pentru toți. Până la ora șase.',
  'Pe talon scrie gri. La umbră e gri.',
  'Livrare în 12 ani. Plata în avans.',
  'Vine până la tine să te trimită la ghișeu.',
  'Toți suntem egali. Unii avem șofer.',
  'La plecare era pădure. La întoarcere era drum.',
  'Cincinalul în patru trepte. A cincea e la export.',
  'La Raliul Prieteniei se fac înscrieri pentru locul doi.',
  'Motorul e în spate. În față, două kile de cafea.',
  'De la partid a rămas doar șoferul. Și mașina.',
  'Capital social, două sute de lei. Jantele, mărci.',
  'În acte figurează ca utilaj de treierat.',
  'Prima mașină. Prima coadă la benzină.',
  'Avizul a sosit. Coletul vine cu altă dubă.',
  'Are reductor. Îi lipsește doar muntele.',
  'Încape în lift. Vecinii au făcut sesizare.',
  'Trei săptămâni la mare. Și covorul vine cu noi.',
  'Pornește din prima. A doua zi.',
  'Bagajele în față. Borcanele bine învelite.',
  'Mai e mult până la mare, tată?',
  'După pod, stânga. După ce pod?',
  'Nu se dă la civili.',
  'Trusa de scule e jumătate din preț.',
  'Grila e de Mercedes. Restul e de tractor.',
  'Urcă oriunde. Acolo și rămâne.',
  'Numele e italian. Accentul e polonez.',
  'Cerbul e pe capotă. Vânătorii, în spate.',
  'Șefii stau în picioare. Ca noi, la coadă.',
  'Rudă cu Dacia. Ea a primit pașaport.',
  'Doi cai pe talon. Unul e în concediu.',
  'A venit la mare o săptămână. Așteaptă piesa din ’86.',
  'Are imunitate. Gropile n-au aflat.',
  'E a unchiului din Germania. Ca și săpunul.',
  'Capota ajunge acasă cu o zi înainte.',
  'Încălzirea e opțională. Iarna nu.',
  'ROMAN are aceeași licență. Și alt salariu.',
  'Ușile se dau jos. Muntele nu.',
  'Plafonul a fost predat la fier vechi. Cu bon.',
  'Caroseria e din bumbac. Acoperișul, din prelată.',
]
// Each shortcut runs up to the first car of the next one.
const groups = [
  { id: 'fastFleet', key: 'F', label: 'Fast cars', first: order.findIndex((style) => vehicles[style].tune) },
  { id: 'classicFleet', key: 'C', label: 'Classics', first: order.indexOf(Dacia1100) },
  { id: 'openFleet', key: 'O', label: 'Open cars', first: order.indexOf(DaciaCabrio) },
].map((group, i, all) => ({ ...group, end: all[i + 1]?.first ?? order.length }))
type Group = (typeof groups)[number]
const digits = (n: number) => String(n).padStart(2, '0')
const $ = (id: string) => document.getElementById(id)!
export class Garage {
  private stage: Depot
  private choices: HTMLButtonElement[]
  private modes: HTMLButtonElement[]
  private mode = 0
  private job?: Job
  private index = 0
  private drag?: { x: number; y: number; id: number }
  constructor(
    private root: HTMLElement,
    private back: () => void,
    private start: (style: number, mode: DriveMode) => void
  ) {
    root.innerHTML = `
      <canvas id="turntable" aria-label="Vehicle inspection. Drag to rotate and scroll to zoom."></canvas>
      <div id="bay"></div>
      <section id="inventory">
        <div class="depot-line"><i></i>Cotroceni &nbsp; / &nbsp; Atelier 06</div>
        <h2>Garage</h2>
        ${groups.map(({ id, key }) => '<button id="' + id + '" class="fleet-jump" aria-controls="lineup" aria-keyshortcuts="' + key + '"><kbd>' + key + '</kbd><strong></strong><span></span></button>').join('')}
        <div id="lineup" role="group" aria-label="Choose a vehicle">
        ${order.map((style, i) => '<button><span>' + digits(i + 1) + '</span>' + garageName(style) + '</button>').join('')}
        </div>
        <button id="leaveDepot"><kbd>Esc</kbd> Back</button>
      </section>
      <div id="inspection">
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v5"/></svg>Drag to rotate</span>
        <button id="openDoors"><kbd>D</kbd> Door</button>
        <button id="inspectDamage"><kbd>X</kbd> Damage</button>
      </div>
      <section id="spec" aria-live="polite">
        <div id="bodywork" class="depot-line"></div>
        <h2 id="badge"></h2>
        <div id="specs"><span>Top speed <b id="maximum"></b></span><span>Weight <b id="weight"></b></span><span>Length <b id="length"></b></span></div>
        <p id="logbook" lang="ro"></p>
      </section>
      <div id="driveChoice">
        <div id="conditions" role="group" aria-label="Test drive. Press Tab to choose your start.">
          ${drives.map((label, i) => '<button aria-pressed="' + (i === 0) + '">' + label + '</button>').join('')}
        </div>
        <button id="driveNow">Test drive <b>↵</b></button>
        <p id="driveNote">Story progress stays untouched.</p></div>`
    const canvas = $('turntable') as HTMLCanvasElement
    this.stage = new Depot(canvas)
    this.choices = Array.from(root.querySelectorAll('#lineup button'))
    this.modes = Array.from(root.querySelectorAll('#conditions button'))
    this.modes.forEach(
      (b, i) =>
        (b.onclick = () => {
          this.mode = i
          this.modes.forEach((option, n) => option.setAttribute('aria-pressed', String(n === i)))
          $('driveNow').innerHTML = (drives[i] === 'Pursuit' ? '5-star chase' : 'Test drive') + ' <b>↵</b>'
          this.driveNote()
          $('driveNow').focus({ preventScroll: true })
        })
    )
    this.choices.forEach((b, i) => (b.onclick = () => this.select(i)))
    for (const group of groups) $(group.id).onclick = () => this.jump(group)
    $('leaveDepot').onclick = () => this.close()
    $('driveNow').onclick = () => this.drive()
    $('openDoors').onclick = () => this.openDoor()
    $('inspectDamage').onclick = () => this.damage()
    window.addEventListener('keydown', (e) => this.keyboard(e))
    window.addEventListener('resize', () => {
      if (!this.root.hidden) this.choices[this.index].scrollIntoView({ block: 'nearest' })
    })
    canvas.onpointerdown = (e) => {
      if (e.button !== 0 || this.drag) return
      this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove = (e) => {
      if (this.drag?.id !== e.pointerId) return
      this.stage.angle += (e.clientX - this.drag.x) * 0.008
      this.stage.elevation = clamp(this.stage.elevation + (e.clientY - this.drag.y) * 0.004, 0.012, 0.59)
      this.stage.request()
      this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
    }
    canvas.onlostpointercapture = () => {
      this.drag = undefined
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      this.stage.zoom = clamp(this.stage.zoom + e.deltaY * 0.00084, 0.57, 1.31)
      this.stage.request()
    }
  }
  open(style?: number, job?: Job) {
    this.job = job
    $('conditions').hidden = !!job
    $('driveNow').innerHTML =
      (job ? 'Start job' : drives[this.mode] === 'Pursuit' ? '5-star chase' : 'Test drive') + ' <b>↵</b>'
    this.root.hidden = false
    this.stage.active = true
    this.stage.resize()
    this.select(style === undefined ? this.index : Math.max(0, order.indexOf(style)))
  }
  private close() {
    this.hide()
    this.back()
  }
  private hide() {
    this.root.hidden = true
    this.stage.suspend()
    this.drag = undefined
  }
  private drive() {
    this.hide()
    this.start(this.stage.model, drives[this.mode])
  }
  private driveNote() {
    if (this.job) {
      $('driveNote').textContent = papers[this.job].name
      return
    }
    const time = drives[this.mode] === 'Pursuit' ? bestEscape(order[this.index]) : 0
    $('driveNote').textContent = time
      ? 'Best escape   /   ' + time.toFixed(2) + ' s'
      : 'Story progress stays untouched.'
  }
  private openDoor() {
    this.stage.door = !this.stage.door
    $('openDoors').setAttribute('aria-pressed', String(this.stage.door))
    this.stage.request()
  }
  private damage() {
    this.stage.dent = !this.stage.dent
    $('inspectDamage').setAttribute('aria-pressed', String(this.stage.dent))
    this.stage.request()
  }
  private jump({ first, end }: Group) {
    this.select(this.index >= first && this.index < end ? 0 : first)
    $('lineup').scrollTop = this.choices[this.index].offsetTop - this.choices[0].offsetTop
  }
  private select(index: number) {
    this.index = (index + order.length) % order.length
    const style = order[this.index],
      model = vehicles[style]
    this.stage.select(style)
    this.driveNote()
    this.choices.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(this.index === i))
      b.tabIndex = this.index === i ? 0 : -1
    })
    this.choices[this.index].focus({ preventScroll: true })
    this.choices[this.index].scrollIntoView({ block: 'nearest' })
    $('openDoors').setAttribute('aria-pressed', 'false')
    $('inspectDamage').setAttribute('aria-pressed', 'false')
    $('bodywork').textContent = body[style]
    $('logbook').textContent = notes[style]
    $('badge').textContent = model.name
    $('badge').classList.toggle('long-name', model.name.length > 17)
    for (const { id, label, first, end } of groups) {
      const active = this.index >= first && this.index < end
      $(id).querySelector('strong')!.textContent = active ? 'Back to top' : label
      $(id).querySelector('span')!.textContent = active
        ? '01 ↑'
        : digits(first + 1) + '–' + digits(end) + (first > this.index ? ' ↓' : ' ↑')
    }
    $('maximum').textContent = Math.round(model.top * 3.6) + ' km/h'
    $('weight').textContent = model.mass.toLocaleString('en-GB') + ' kg'
    $('length').textContent = model.d.toFixed(2) + ' m'
  }
  private keyboard(e: KeyboardEvent) {
    if (this.root.hidden || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
    const group = groups.find(({ key }) => controlCode(e) === 'Key' + key)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') this.select(this.index + (e.key === 'ArrowDown' ? 1 : -1))
    else if (e.key === 'Home' || e.key === 'End') this.select(e.key === 'Home' ? 0 : order.length - 1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      this.stage.angle += e.key === 'ArrowRight' ? 0.14 : -0.14
      this.stage.request()
    } else if (e.repeat) return
    else if (e.key === 'Escape') this.close()
    else if (group) this.jump(group)
    else if (controlCode(e) === 'KeyD') this.openDoor()
    else if (controlCode(e) === 'KeyX') this.damage()
    else if (
      e.key === 'Enter' &&
      (this.choices.includes(document.activeElement as HTMLButtonElement) ||
        document.activeElement === document.body)
    )
      this.drive()
    else return
    e.preventDefault()
  }
}

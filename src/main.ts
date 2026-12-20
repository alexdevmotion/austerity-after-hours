import { preloadRoads } from './trails.ts'
import { vibrations } from './controller/haptics.ts'
import { roadBlur } from './render/comfort.ts'
import { watchController } from './controller/watch.ts'
import { storage } from './storage.ts'
import './base.css'
import './home.css'
import './achievements/menu.css'
import { Sound } from './audio.ts'
import { arrival, painted } from './arrival.ts'
import { lockMouse, mouseActivation, needsCursor } from './mouse.ts'
import { preloadTerrain } from './fringe.ts'
import { preloadRelief } from './carpati/sheet.ts'
import relief from './carpati/relief.bin?url'
import survey from './city/survey.bin?url'
import { achievements } from './achievements/index.ts'
import type { DriveMode } from './fleet.ts'
import { openCity } from './life/menu.ts'
import type { Bookmark } from './life/outing.ts'
import { Pocket } from './life/pocket.ts'
import { routes, type Outing } from './life/places.ts'
import { Archive, archiveKey } from './plan/archive.ts'
import type { Job } from './plan/districts.ts'
import { afterDark } from './night/menu.ts'
import { venues, type Challenge } from './night/venues.ts'
import type { Assignment } from './plan/briefing.ts'
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const menu = $('menu'),
  front = $('front'),
  panel = $('panel'),
  loading = $('loading'),
  start = $<HTMLButtonElement>('start'),
  fresh = $('new'),
  december = $('lifeMenu'),
  choices = menu.querySelector('nav')!
const sound = new Sound()
const world = $<HTMLCanvasElement>('world')
// Every menu can launch a session. Only a physical mouse click should
// capture it, never a keyboard, touch or gamepad button activation.
let mouseClick = false
let pressedWith = ''
window.addEventListener('pointerdown', (e) => (pressedWith = e.pointerType), true)
window.addEventListener('click', (e) => (mouseClick = mouseActivation(e, pressedWith)), true)
window.addEventListener('click', () => (mouseClick = false))
const soundPrompt = $<HTMLButtonElement>('soundPrompt')
sound.onGestureNeeded = (blocked) => {
  soundPrompt.hidden = !blocked
}
const unlockAudio = (event: Event) => {
  if (!soundPrompt.hidden && event.isTrusted) sound.enable()
}
window.addEventListener('keydown', unlockAudio, true)
window.addEventListener('pointerdown', unlockAudio, true)
soundPrompt.addEventListener('click', unlockAudio)
const saveKey = 'after-hours:story:v1'
achievements.restore(saveKey)
let game: import('./game.ts').Game | undefined
let garage: import('./garage.ts').Garage | undefined
let jobs: import('./plan/briefing.ts').Briefing | undefined
let booking: Assignment | undefined
let campaignStarted = false
const preset = Number(storage.getItem('quality') ?? 1)
let quality = [0, 1, 2].includes(preset) ? preset : 1
let muted = storage.getItem('muted') === 'true'
let sensitivity = Number(storage.getItem('sensitivity') || 1)
const labels = ['Performance', 'Balanced', 'Cinema']

for (let i = 0; i < 24; i++) {
  const spark = document.createElement('i')
  spark.style.left = 35 + 65 * Math.random() + '%'
  spark.style.animationDuration = 7 + 10 * Math.random() + 's'
  spark.style.animationDelay = -20 * Math.random() + 's'
  $('embers').appendChild(spark)
}
const headlines: Record<string, string> = {
  start: 'Apa caldă a revenit. Deocamdată, doar în aplicație.',
  new: 'Istoria se rescrie. Datoriile la întreținere rămân.',
  lifeMenu: 'Au sosit portocalele. Coada era deja aici.',
  nightMenu: 'Circulația se interzice la ora 22. Cursele încep la 22 și un minut.',
  garage: 'Noua Dacie pornește la sfert. De oră.',
  streetJobs: 'Planul pe următorii cinci ani se predă vineri.',
  endDrive: 'Se încheie programul. Mulțumim pentru orele suplimentare.',
  achievements: 'Depășirea planului se premiază cu un plan mai mare.',
  controls: 'Mișcarea e liberă. Direcția se aprobă.',
  settings: 'Volumul se poate reduce. La facturi încă se lucrează.',
}
function poster(button: HTMLElement) {
  const winter = button === december || !!game?.sim.life.quick
  menu.classList.toggle('decembrie', winter)
  const date = $<HTMLTimeElement>('dateline')
  date.dateTime = winter ? '1989' : '2039-12-20'
  date.textContent = winter ? 'România 1989' : '20 decembrie 2039'
  $('chapter').textContent = headlines[button.id] ?? headlines.start
}
choices.addEventListener('focusin', (event) => {
  if (event.target instanceof HTMLButtonElement) poster(event.target)
})
function home(focus?: HTMLElement) {
  const driving = game?.sim.testDrive ?? false
  const event = game?.sim.night.quick
  const outing = game?.sim.life.quick
  $('endLabel').textContent = outing ? 'End outing' : event ? 'End event' : 'End test drive'
  menu.hidden = false
  menu.classList.toggle('paused', campaignStarted || driving)
  front.hidden = false
  panel.hidden = loading.hidden = true
  $('startLabel').textContent = driving
    ? outing
      ? 'Resume outing'
      : event
        ? 'Resume event'
        : 'Resume drive'
    : campaignStarted
      ? 'Resume'
      : storage.getItem(saveKey)
        ? 'Continue'
        : 'New story'
  fresh.hidden = driving || (!campaignStarted && !storage.getItem(saveKey))
  $('endDrive').hidden = !driving
  const first = focus ?? start
  poster(first)
  first.focus()
}
function pause() {
  home()
}
choices.onpointermove = (event) => {
  const choice = event.target
  if (event.pointerType === 'mouse' && choice instanceof HTMLButtonElement && choice !== document.activeElement)
    choice.focus({ preventScroll: true })
}
let previous: HTMLElement
function show(title: string, html: string) {
  previous = !front.hidden && document.activeElement instanceof HTMLButtonElement ? document.activeElement : start
  loading.hidden = true
  front.hidden = true
  panel.hidden = false
  panel.classList.toggle('controls', title === 'Controls')
  panel.querySelector('h2')!.textContent = title
  panel.querySelector('section')!.innerHTML = html
  panel.querySelector('button')!.focus({ preventScroll: true })
  panel.scrollTop = 0
}
async function play(
  reset = false,
  style?: number,
  mode?: DriveMode,
  job?: Job | Challenge | Outing,
  bookmark?: Bookmark
) {
  if (!loading.hidden) return
  sound.mute(muted)
  sound.start()
  if (!game) {
    // The canvas already exists. Activation may expire while the city loads.
    if (mouseClick) lockMouse(world)
    front.hidden = panel.hidden = true
    loading.hidden = false
    const card = arrival(style, mode, job, bookmark)
    try {
      const [{ Game }, { preloadPeople }] = await Promise.all([
        import('./game.ts'),
        import('./models/people.ts'),
        preloadTerrain(survey),
        preloadRelief(relief),
      ])
      card.stage(1)
      await preloadPeople()
      preloadRoads()
      card.stage(2)
      await painted()
      const saved = reset || style !== undefined ? null : storage.getItem(saveKey)
      const city = new Game(sound, pause, saveKey, quality, saved, style, mode, job, bookmark)
      card.stage(3)
      await painted()
      city.begin()
      await painted()
      game = city
      // The new story is already running. Clear the old checkpoint only
      // after a successful launch, without constructing a second simulation.
      if (reset) {
        storage.removeItem(saveKey)
        reset = false
      }
    } catch (e) {
      if (document.pointerLockElement === world) document.exitPointerLock()
      console.error(e)
      show(
        'City offline',
        '<p>The city could not start. Check your connection and WebGL 2 support, then try again.</p>'
      )
      return
    } finally {
      card.close()
      loading.hidden = true
    }
  } else {
    if (style !== undefined) game.testDrive(style, mode, campaignStarted, job, bookmark)
    if (mouseClick && (reset || !needsCursor(game))) lockMouse(world)
  }
  if (!game.sim.testDrive) campaignStarted = true
  game.resume(reset)
  menu.hidden = true
  if (import.meta.env.DEV) Object.assign(window, { game })
}
function prepareCrew() {
  // The launch itself handles errors and can retry a failed prefetch.
  if (game) return
  void preloadTerrain(survey)
  void preloadRelief(relief)
  void import('./models/people.ts').then(({ preloadPeople }) => preloadPeople()).catch(() => {})
}
start.onclick = () => play()
$('achievements').onclick = () => openAchievements(false)
function openAchievements(resume: boolean) {
  if (resume) game!.pause()
  menu.hidden = true
  achievements.open(() => (resume ? void play() : home($('achievements'))))
}
$('garage').onclick = () => depot()
$('streetJobs').onclick = () => openJobs()
$('lifeMenu').onclick = () => {
  prepareCrew()
  menu.hidden = true
  openCity(
    game?.pocket ?? Pocket.open(),
    () => home($('lifeMenu')),
    (id, bookmark) => {
      menu.hidden = false
      void play(false, routes[id].style, 'Sunset', id, bookmark)
    },
    game?.sim.life.quick ? { sim: game.sim, resume: () => void play() } : undefined
  )
}
$('nightMenu').onclick = () => {
  prepareCrew()
  menu.hidden = true
  afterDark(
    () => home($('nightMenu')),
    (id) => {
      menu.hidden = false
      void play(false, venues[id].style, id === 'fight' || id === 'gallery' ? 'Night' : 'Sunset', id)
    },
    game?.sim.night.quick
  )
}
async function openJobs() {
  if (!loading.hidden) return
  menu.hidden = false
  front.hidden = true
  loading.hidden = false
  loading.querySelector('p')!.textContent = 'Opening the archives'
  try {
    const { Briefing } = await import('./plan/briefing.ts')
    jobs ??= new Briefing(
      $('jobs'),
      () => home($('streetJobs')),
      (at, change) => {
        menu.hidden = false
        if (change) void depot(at)
        else void play(false, at.style, at.mode, at.job)
      }
    )
    jobs.open(game?.archive ?? new Archive(storage.getItem(archiveKey)))
    menu.hidden = true
  } catch (error) {
    console.error(error)
    $('jobs').hidden = true
    show('Archive offline', '<p>Check your connection and try again.</p>')
  } finally {
    loading.hidden = true
  }
}
async function depot(at?: Assignment) {
  if (!loading.hidden) return
  booking = at
  front.hidden = true
  loading.hidden = false
  loading.querySelector('p')!.textContent = 'Opening the depot'
  try {
    const { Garage } = await import('./garage.ts')
    garage ??= new Garage(
      $('showroom'),
      () => (booking ? void openJobs() : home($('garage'))),
      (style, mode) => {
        menu.hidden = false
        void play(false, style, booking?.mode ?? mode, booking?.job)
      }
    )
    garage.open(at?.style ?? (game?.sim.testDrive ? game.sim.state.style : undefined), at?.job)
    menu.hidden = true
  } catch (error) {
    console.error(error)
    $('showroom').hidden = true
    show('Garage offline', '<p>Check your connection and WebGL 2 support, then try again.</p>')
  } finally {
    loading.hidden = true
  }
}
$('endDrive').onclick = () => {
  game?.endDrive()
  home()
}
fresh.onclick = () => {
  show(
    'Start over?',
    '<p>This replaces your saved story and circuit record on this device.</p><button id="confirm">Start new game</button>'
  )
  $('confirm').onclick = () => play(true)
  $('back').focus()
}
$('back').onclick = () => home(previous)
$('controls').onclick = () => {
  const keys = {
    'On foot': [
      ['B / I', 'Bus stops / bag and wallet'],
      ['H / Shift H', 'Unirea radio / next song'],
      ['W A S D', 'Move'],
      ['L / C', 'Walk or jog / first-person view'],
      ['Shift / Space', 'Sprint / jump'],
      ['Click + mouse', 'Lock and look around'],
      ['↑ ← ↓ →', 'Turn and tilt the camera'],
      ['E', 'Interact or tune'],
      ['F', 'Take a car or police van'],
      ['K', 'Achievements'],
      ['Esc', 'Pause or go back'],
    ],
    Combat: [
      ['Click / J', 'Strike or fire · hold to chain'],
      ['V', 'Heavy strike · break a guard'],
      ['G', 'Hold to guard · time it to parry'],
      ['Tab / Middle click', 'Face inspector · look or sprint to release'],
      ['Z / Ctrl', 'Dodge in the direction of travel'],
      ['1 2 3 4', 'Fists / Pulse / Scatter / Arc'],
      ['5', 'Spanner · Tehnometal or a perfect shift'],
      ['6', 'Signal pistol · Take a patrol car or buy a kit'],
      ['Wheel', 'Cycle weapons'],
      ['Right mouse', 'Hold to aim'],
      ['Q / R', 'Draw or holster / recharge'],
    ],
    Vehicles: [
      ['↑ ← ↓ →', 'Drive, brake and reverse'],
      ['Space', 'Handbrake'],
      ['F', 'Exit or cancel an approach'],
      ['← or → + F', 'Choose exit side'],
      ['C / Hold B', 'Switch view / look back'],
      ['H / R', 'Horn / radio'],
      ['Shift H', 'Siren in a patrol vehicle'],
      ['Shift R', 'Next song on Radio Plan'],
      ['T', 'Call car · hold to repair'],
      ['Enter', 'Retry from event results'],
    ],
    'Map & extras': [
      ['M / N on map', 'Open map / After Dark'],
      ['Click / right click', 'Set or clear GPS'],
      ['L / V / O', 'Jobs / tapes / city'],
      ['G / 0', 'Dosar cu șină / earned fleet'],
      ['I on map', 'Cinema after finding a tape'],
      ['P / Wheel', 'Photo mode · zoom the lens'],
      ['Space / Enter', 'Photo · print / save PNG'],
      ['I / R', 'Photo · album / frame landmark'],
      ['C / W S', 'Photo · view / elevation'],
      ['U / Y', 'Portable radio / VHS when earned'],
      ['X', 'Cancel event, job or GPS'],
    ],
  }
  show(
    'Controls',
    Object.entries(keys)
      .map(
        ([group, entries]) =>
          '<article><h3>' +
          group +
          '</h3>' +
          entries.map(([key, label]) => '<div><kbd>' + key + '</kbd><span>' + label + '</span></div>').join('') +
          '</article>'
      )
      .join('')
  )
  panel.querySelector('section')!.scrollTop = 0
}
panel.onkeydown = (event) => {
  if (!panel.classList.contains('controls')) return
  const body = panel.querySelector('section')!
  const k = event.key
  if (k === 'ArrowDown' || k === 'ArrowUp') body.scrollTop += k === 'ArrowDown' ? 60 : -60
  else if (k === 'PageDown' || k === 'PageUp')
    body.scrollTop += (k === 'PageDown' ? 0.9 : -0.9) * body.clientHeight
  else if (k === 'Home' || k === 'End') body.scrollTop = k === 'End' ? body.scrollHeight : 0
  else return
  event.preventDefault()
  event.stopPropagation()
}
$('settings').onclick = () => {
  show(
    'Settings',
    '<button id="quality"></button><button id="motion"></button><button id="sensitivity"></button><button id="audio"></button><button id="rumble"></button><button id="full">Toggle fullscreen</button><p id="preset"></p>'
  )
  function update() {
    $('quality').textContent = 'Graphics  /  ' + labels[quality]
    $('motion').textContent = 'Driving blur  /  ' + (quality && roadBlur.enabled ? 'Subtle' : 'Off')
    $<HTMLButtonElement>('motion').hidden = !quality
    $('sensitivity').textContent = 'Look speed  /  ' + Math.round(sensitivity * 100) + '%'
    $('rumble').textContent = 'Controller vibration  /  ' + (vibrations.on ? 'On' : 'Off')
    $('audio').textContent = 'Sound  /  ' + (muted ? 'Off' : 'On')
    $('preset').textContent = [
      'Lower resolution with simplified reflections.',
      'Reflections every other frame. Up to 1.9 MP.',
      'Full-rate reflections. Up to 3.6 MP.',
    ][quality]
  }
  $('quality').onclick = () => {
    quality = (quality + 1) % 3
    storage.setItem('quality', String(quality))
    game?.quality(quality)
    update()
  }
  $('sensitivity').onclick = () => {
    sensitivity = sensitivity >= 2 ? 0.5 : sensitivity + 0.25
    storage.setItem('sensitivity', String(sensitivity))
    if (game) game.sensitivity = sensitivity
    update()
  }
  $('motion').onclick = () => {
    roadBlur.toggle()
    update()
  }
  $('rumble').onclick = () => {
    vibrations.toggle()
    update()
  }
  $('audio').onclick = () => {
    muted = !muted
    sound.mute(muted)
    if (!muted) sound.enable()
    storage.setItem('muted', String(muted))
    update()
  }
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      $('full').textContent = 'Fullscreen unavailable'
    }
  }
  update()
}
window.addEventListener('keydown', (e) => {
  if (
    (e.code === 'KeyK' || e.key.toLowerCase() === 'k') &&
    !e.repeat &&
    !e.defaultPrevented &&
    !e.altKey &&
    !e.metaKey &&
    !e.ctrlKey &&
    loading.hidden
  ) {
    const active =
      game &&
      !game.paused &&
      !game.photo &&
      !game.hud.map &&
      game.establishing <= 0 &&
      !game.sim.plan.panel &&
      !game.sim.life.active &&
      !game.sim.plan.cinema.watching &&
      game.sim.tuning < 0 &&
      !game.transmission
    if (active || (!menu.hidden && !front.hidden)) {
      e.preventDefault()
      openAchievements(!!active)
      return
    }
  }
  if (menu.hidden || e.repeat || !loading.hidden) return
  if (e.key === 'Escape') {
    e.preventDefault()
    if (!panel.hidden) home(previous)
    else if (campaignStarted || game?.sim.testDrive) play()
  }
  const across = e.key === 'ArrowLeft' || e.key === 'ArrowRight'
  const row = across ? document.activeElement?.closest('#front .options') : menu
  if (row && (across || e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault()
    const buttons = Array.from(row.querySelectorAll('button')).filter((b) => b.offsetWidth > 0)
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1
    buttons[(i + step + buttons.length) % buttons.length]?.focus()
  }
})
home()

watchController(() => game)

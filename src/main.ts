import { storage } from './storage.ts'
import './base.css'
import { Sound } from './audio.ts'
import type { DriveMode } from './fleet.ts'
import type { Job } from './plan/districts.ts'
import type { Assignment } from './plan/briefing.ts'
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const menu = $('menu'),
  front = $('front'),
  panel = $('panel'),
  loading = $('loading'),
  start = $<HTMLButtonElement>('start'),
  fresh = $('new')
const sound = new Sound()
const saveKey = 'after-hours:story:v1'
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

for (let i = 0; i < 32; i++) {
  const spark = document.createElement('i')
  spark.style.left = 35 + 65 * Math.random() + '%'
  spark.style.animationDuration = 7 + 10 * Math.random() + 's'
  spark.style.animationDelay = -20 * Math.random() + 's'
  $('embers').appendChild(spark)
}
function home(focus = start as HTMLElement) {
  const driving = game?.sim.testDrive ?? false
  menu.hidden = false
  menu.classList.toggle('paused', campaignStarted || driving)
  front.hidden = false
  panel.hidden = loading.hidden = true
  start.textContent = driving
    ? 'Resume drive'
    : campaignStarted
      ? 'Resume'
      : storage.getItem(saveKey)
        ? 'Continue'
        : 'New game'
  fresh.hidden = driving || (!campaignStarted && !storage.getItem(saveKey))
  $('endDrive').hidden = !driving
  focus.focus()
}
function pause() {
  home()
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
async function play(reset = false, style?: number, mode?: DriveMode, job?: Job) {
  if (!loading.hidden) return
  sound.start()
  sound.mute(muted)
  if (!game) {
    front.hidden = panel.hidden = true
    loading.hidden = false
    const status = loading.querySelector('p')!
    status.textContent = 'Tuning in to Cotroceni'
    try {
      const [{ Game }, { preloadPeople }] = await Promise.all([import('./game.ts'), import('./models/people.ts')])
      status.textContent = 'Finding the crew'
      await preloadPeople()
      status.textContent = 'Opening the district'
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      game = new Game(sound, pause, saveKey, quality, style, mode, job)
    } catch (e) {
      console.error(e)
      show(
        'City offline',
        '<p>The city could not start. Check your connection and WebGL 2 support, then try again.</p>'
      )
      return
    } finally {
      loading.hidden = true
    }
  } else if (style !== undefined) game.testDrive(style, mode, campaignStarted, job)
  if (!game.sim.testDrive) campaignStarted = true
  game.resume(reset)
  menu.hidden = true
}
start.onclick = () => play()
$('garage').onclick = () => depot()
$('streetJobs').onclick = () => openJobs()
async function openJobs() {
  if (!loading.hidden) return
  menu.hidden = false
  front.hidden = true
  loading.hidden = false
  loading.querySelector('p')!.textContent = 'Opening the archives'
  try {
    const [{ Briefing }, { Archive, archiveKey }] = await Promise.all([
      import('./plan/briefing.ts'),
      import('./plan/archive.ts'),
    ])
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
  const keys = [
    ['W A S D', 'Move'],
    ['Click + mouse', 'Lock & look'],
    ['Shift', 'Sprint'],
    ['Right mouse', 'Aim pulse'],
    ['Space', 'Jump'],
    ['Left mouse / J', 'Punch or shoot'],
    ['E', 'Interact / tune'],
    ['Q / V', 'Toggle pulse / punch'],
    ['F', 'Enter / exit / take car'],
    ['R', 'Recharge pulse'],
    ['↑ ← ↓ →', 'Drive / look on foot'],
    ['C / Hold B', 'Driver view / look back'],
    ['← or → + F', 'Choose exit side'],
    ['H / R', 'Horn / radio'],
    ['Space', 'Handbrake'],
    ['T', 'Call car / hold to repair'],
    ['M', 'Map & street jobs'],
    ['P', 'Photo mode'],
    ['Esc', 'Pause / back'],
    ['Scroll', 'Photo zoom'],
    ['G on map', 'Track Dosar cu șină'],
    ['L / V on map', 'Jobs / tape archive'],
    ['O / 0 on map', 'City / earned fleet'],
    ['I on map', 'Cinema after a tape'],
    ['X', 'Cancel job or GPS'],
    ['U', 'Portable radio when earned'],
    ['Y', 'VHS camera when earned'],
  ]
  show('Controls', keys.map(([key, label]) => '<div><kbd>' + key + '</kbd>' + label + '</div>').join(''))
}
$('settings').onclick = () => {
  show(
    'Settings',
    '<button id="quality"></button><button id="sensitivity"></button><button id="audio"></button><button id="full">Toggle fullscreen</button><p id="preset"></p>'
  )
  function update() {
    $('quality').textContent = 'Graphics  /  ' + labels[quality]
    $('sensitivity').textContent = 'Mouse speed  /  ' + Math.round(sensitivity * 100) + '%'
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
  $('audio').onclick = () => {
    muted = !muted
    sound.mute(muted)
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
  if (menu.hidden || e.repeat || !loading.hidden) return
  if (e.key === 'Escape') {
    e.preventDefault()
    if (!panel.hidden) home(previous)
    else if (campaignStarted || game?.sim.testDrive) play()
  }
  const buttons = Array.from(menu.querySelectorAll('button')).filter((b) => b.offsetWidth > 0)
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault()
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    buttons[(i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus()
  }
})
home()

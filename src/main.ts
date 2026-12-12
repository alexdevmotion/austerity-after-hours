import { storage } from './storage.ts'
import './base.css'
import { Sound } from './audio.ts'
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const menu = $('menu'),
  front = $('front'),
  panel = $('panel'),
  start = $<HTMLButtonElement>('start'),
  fresh = $('new')
const sound = new Sound()
const saveKey = 'after-hours:story:v1'
let game: import('./game.ts').Game | undefined
let quality = Number(storage.getItem('quality') ?? 1),
  muted = storage.getItem('muted') === 'true'
const labels = ['Performance', 'Balanced', 'Cinema']
function home() {
  front.hidden = false
  panel.hidden = true
  start.textContent = game ? 'Resume' : storage.getItem(saveKey) ? 'Continue' : 'New game'
  fresh.hidden = !game && !storage.getItem(saveKey)
  start.focus()
}
function pause() {
  menu.hidden = false
  menu.classList.add('paused')
  home()
}
function show(title: string, html: string) {
  front.hidden = true
  panel.hidden = false
  panel.querySelector('h2')!.textContent = title
  panel.querySelector('section')!.innerHTML = html
  panel.querySelector('button')!.focus()
}
async function play(reset = false) {
  sound.start()
  sound.mute(muted)
  if (!game) {
    start.disabled = true
    start.textContent = 'Loading city…'
    try {
      const { Game } = await import('./game.ts')
      game = new Game(sound, pause, saveKey, quality)
    } catch (e) {
      console.error(e)
      show('City offline', '<p>Could not start the renderer. Enable WebGL 2 and reload the page.</p>')
      return
    } finally {
      start.disabled = false
    }
  }
  game.resume(reset)
  menu.hidden = true
}
start.onclick = () => play()
fresh.onclick = () => {
  show(
    'Start over?',
    '<p>This replaces your saved story and circuit record on this device.</p><button id="confirm">Start new game</button>'
  )
  $('confirm').onclick = () => play(true)
  $('back').focus()
}
$('back').onclick = home
$('controls').onclick = () => {
  const keys = [
    ['W A S D', 'Move / drive'],
    ['Shift', 'Sprint'],
    ['Mouse drag / ← →', 'Look around'],
    ['E', 'Interact / tune'],
    ['F', 'Enter / leave car'],
    ['Space', 'Handbrake'],
    ['H / R', 'Horn / radio'],
    ['T', 'Call the Dacia'],
    ['M', 'City map / GPS'],
    ['P', 'Photo mode'],
    ['Esc', 'Pause / back'],
  ]
  show('Controls', keys.map(([key, label]) => '<div><kbd>' + key + '</kbd>' + label + '</div>').join(''))
}
$('settings').onclick = () => {
  show(
    'Settings',
    '<button id="quality"></button><button id="audio"></button><button id="full">Toggle fullscreen</button><p id="preset"></p>'
  )
  function update() {
    $('quality').textContent = 'Graphics  /  ' + labels[quality]
    $('audio').textContent = 'Sound  /  ' + (muted ? 'Off' : 'On')
    $('preset').textContent = [
      'Lower resolution with simplified reflections.',
      'Recommended for Apple silicon. Half-rate reflections, up to 1.9 MP.',
      'Full-rate reflections, up to 3.6 MP.',
    ][quality]
  }
  $('quality').onclick = () => {
    quality = (quality + 1) % 3
    storage.setItem('quality', String(quality))
    game?.quality(quality)
    update()
  }
  $('audio').onclick = () => {
    muted = !muted
    sound.mute(muted)
    storage.setItem('muted', String(muted))
    update()
  }
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  update()
}
window.addEventListener('keydown', (e) => {
  if (menu.hidden || e.repeat) return
  if (e.key === 'Escape') {
    e.preventDefault()
    if (!panel.hidden) home()
    else if (game) play()
  }
  const buttons = Array.from(menu.querySelectorAll('button')).filter((b) => b.offsetWidth > 0)
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault()
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    buttons[(i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus()
  }
})
home()

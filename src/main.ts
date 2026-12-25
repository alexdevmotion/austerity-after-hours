import { preloadRoads } from './trails.ts'
import { watchController } from './controller/watch.ts'
import { preferences } from './preferences.ts'
import { settingsPage } from './settings.ts'
import { creditsPage } from './credits.ts'
import { landing, touchOnly } from './touch.ts'
import { storage } from './storage.ts'
import './base.css'
import './home.css'
import './achievements/menu.css'
import { Sound } from './audio.ts'
import { menuSounds } from './audio/menu.ts'
import { arrival, painted } from './arrival.ts'
import { counted, preloadStreets, watchDownloads } from './downloads.ts'
import { lockMouse, mouseActivation, needsCursor } from './mouse.ts'
import { preloadTerrain } from './fringe.ts'
import { preloadRelief } from './carpati/sheet.ts'
import relief from './carpati/relief.bin?url'
import survey from './city/survey.bin?url'
import { achievements } from './achievements/index.ts'
import { readStory, stages, storyBeat, type Stage, type WaterSupply } from './story.ts'
import type { DriveMode } from './fleet.ts'
import { openCity } from './life/menu.ts'
import type { Bookmark } from './life/outing.ts'
import { Pocket } from './life/pocket.ts'
import { dishes } from './pile/goods.ts'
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
sound.mute(!preferences.levels.master)
if (!touchOnly()) menuSounds(sound)
const saveKey = 'after-hours:story:v1'
achievements.restore(saveKey)
let game: import('./game.ts').Game | undefined
let garage: import('./garage.ts').Garage | undefined
let jobs: import('./plan/briefing.ts').Briefing | undefined
let booking: Assignment | undefined
let campaignStarted = false
let hasControls = false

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
/** What the evening news makes of the story so far. */
const bulletins: Partial<Record<Stage, string>> = {
  meter: 'Ministerul anunță că toate sigiliile rezistă. Mai ales cele de pe apa caldă.',
  load: 'Un apometru a fost văzut plecând din Minister. Nu avea programare.',
  escape: 'Un apometru a fost văzut plecând din Minister. Nu avea programare.',
  alex: 'Registrul de consum nu există. Se consultă la contabil.',
  nicu: 'Nu există niciun bazin în Primăverii. Programul de înot e afișat la intrare.',
  evade: 'Miliția are o pistă. Pista a depășit viteza legală.',
  petition: 'Toți locatarii sunt de acord. Urmează să fie întrebați.',
  tower: 'Telejurnalul de diseară e în direct. Ministerul vă roagă să nu-l credeți.',
  hold: 'Telejurnalul de diseară e în direct. Ministerul vă roagă să nu-l credeți.',
  gate: 'Ministerul nu e înconjurat. E vizitat de cetățeni.',
  lift: 'Apa se repartizează manual. Se caută o mână.',
  desk: 'Apa se repartizează manual. Se caută o mână.',
}
function bulletin() {
  const saved = progress()
  if (saved?.stage !== 'free') return saved && bulletins[saved.stage]
  return saved.supply === 'block'
    ? 'Scara B are apă caldă. Scara A are prosoape.'
    : 'S-a dat apă la toată lumea. Se caută vinovatul.'
}
/** Once there is something on the table at No. 16, the news has heard. */
function newYear() {
  const n = (game?.pocket ?? Pocket.open()).book.pile.table.length
  return n ? `Masa de Revelion: ${n} din ${dishes.length}. Restul se dă prin cunoștințe.` : undefined
}
function poster(button: HTMLElement) {
  const winter = button === december || !!game?.sim.life.quick
  menu.classList.toggle('decembrie', winter)
  const date = $<HTMLTimeElement>('dateline')
  date.dateTime = winter ? '1989' : '2039-12-20'
  date.textContent = winter ? 'România 1989' : '20 decembrie 2039'
  $('chapter').textContent =
    (button === start && bulletin()) ||
    (button === december && newYear()) ||
    (headlines[button.id] ?? headlines.start)
}
choices.addEventListener('focusin', (event) => {
  if (event.target instanceof HTMLButtonElement) poster(event.target)
})
/** The story behind Continue or Resume, if there is one. */
function progress(): { stage: Stage; supply?: WaterSupply } | undefined {
  if (game?.sim.testDrive) return
  try {
    const saved = campaignStarted && game ? game.sim.state : readStory(storage.getItem(saveKey))
    return stages.includes(saved?.stage) ? saved : undefined
  } catch {
    // There is a save, but it can't be read.
  }
}
function errand() {
  const saved = progress()
  return saved ? (saved.stage === 'free' ? 'Free roam' : storyBeat(saved.stage, saved.supply).title) : ''
}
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
  $('startNote').textContent = errand()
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
let leave = () => home()
function show(title: string, content: string | ((page: HTMLElement) => unknown), back?: () => void) {
  const from =
    !front.hidden && document.activeElement instanceof HTMLButtonElement ? document.activeElement : start
  leave = back ?? (() => home(from))
  loading.hidden = true
  front.hidden = true
  panel.hidden = false
  panel.className = /^\w+$/.test(title) ? title.toLowerCase() : ''
  panel.querySelector('h2')!.textContent = title
  const page = panel.querySelector('section')!
  if (typeof content === 'string') page.innerHTML = content
  else content(page)
  panel.querySelector('button')!.focus({ preventScroll: true })
  panel.scrollTop = 0
}
/** The browser remembers a failed download for as long as the page is open,
 * so trying again from the menu would fail without asking the network. */
function reload(title: string, reason: string) {
  show(title, '<p>' + reason + '</p><button id="reload">Reload</button>')
  $('reload').onclick = () => location.reload()
  $('reload').focus()
}
const offline = (title: string) =>
  reload(
    title,
    document.createElement('canvas').getContext('webgl2')
      ? 'Part of the game didn’t load. Check your connection, then reload the page. Your story is saved.'
      : 'This browser can’t draw the city. It needs WebGL 2 and hardware acceleration.'
  )
const stopped = () => reload('Graphics stopped', 'The browser took the graphics card away. Your story is saved.')
// Three rebuilds the city if the browser hands the graphics context back.
world.addEventListener('webglcontextlost', () => {
  if (!game) return
  game.pause()
  stopped()
})
world.addEventListener('webglcontextrestored', () => {
  if (!game) return
  game.repaint = true
  if (!panel.hidden && document.getElementById('reload')) leave()
})
async function play(
  reset = false,
  style?: number,
  mode?: DriveMode,
  job?: Job | Challenge | Outing,
  bookmark?: Bookmark
) {
  if (!loading.hidden) return
  if (game && world.getContext('webgl2')?.isContextLost()) return stopped()
  if (!game && !hasControls && touchOnly())
    return show('Bring a keyboard', (page) =>
      landing(page, () => {
        hasControls = true
        void play(reset, style, mode, job, bookmark)
      })
    )
  sound.mute(!preferences.levels.master)
  // Still inside the click, so the browser lets the sound begin.
  sound.start(game ? undefined : prepareCity().catch(() => {}))
  if (!game) {
    // The canvas already exists. Activation may expire while the city loads.
    if (mouseClick) lockMouse(world)
    front.hidden = panel.hidden = true
    loading.hidden = false
    const card = arrival(style, mode, job, bookmark)
    try {
      watchDownloads(card.downloaded)
      const { Game } = await prepareCity()
      preloadRoads()
      card.stage(1)
      await painted()
      const saved = reset || style !== undefined ? null : storage.getItem(saveKey)
      const city = new Game(sound, pause, saveKey, preferences.quality, saved, style, mode, job, bookmark)
      card.stage(2)
      await painted()
      if (city.establishing) await sound.opening()
      await city.settled()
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
      offline('City offline')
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
let files: Promise<typeof import('./game.ts')> | undefined
/** Download everything the city is built from. The menu starts this early and
 * the launch waits for the same request. One that failed can be made again. */
function prepareCity() {
  return (files ??= Promise.all([
    counted(import('./game.ts')),
    counted(import('./models/people.ts').then(({ preloadPeople }) => preloadPeople())),
    preloadStreets(),
    preloadTerrain(survey),
    preloadRelief(relief),
  ])
    .then(([city]) => city)
    .catch((error) => {
      files = undefined
      throw error
    }))
}
function prepareCrew() {
  // The launch itself reports a download that fails here.
  if (!game) void prepareCity().catch(() => {})
}
// Fetch the city while the player reads the menu. That is 18 MB, so leave out
// tabs nobody has looked at yet, phones and connections set to save data.
const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
if (!touchOnly() && !connection?.saveData) {
  const early = () => {
    if (document.hidden) return
    document.removeEventListener('visibilitychange', early)
    setTimeout(prepareCrew, 1200)
  }
  document.addEventListener('visibilitychange', early)
  window.addEventListener('load', early)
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
      void play(false, venues[id].style, 'Night', id)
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
    offline('Archive offline')
  } finally {
    loading.hidden = true
  }
}
async function depot(at?: Assignment) {
  if (!loading.hidden) return
  booking = at
  front.hidden = true
  loading.hidden = false
  loading.querySelector('p')!.textContent = 'Opening the garage'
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
    offline('Garage offline')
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
    '<p>This replaces your saved story and circuit record on this device.</p><button id="confirm">Start new story</button>'
  )
  $('confirm').onclick = () => play(true)
  $('back').focus()
}
$('back').onclick = () => leave()
$('controls').onclick = () => {
  const keys = {
    'On foot': [
      ['W A S D', 'Move'],
      ['Click + mouse', 'Lock and look around'],
      ['E', 'Interact or tune'],
      ['F', 'Take any car or van'],
      ['Shift / Space', 'Sprint / jump'],
      ['L / C', 'Walk or jog / first-person view'],
      ['↑ ← ↓ →', 'Turn and tilt the camera'],
      ['B / I', 'Bus stops / bag and wallet'],
      ['H / Shift H', 'Portable radio / next song'],
      ['K', 'Achievements'],
      ['Esc', 'Pause or go back'],
    ],
    Combat: [
      ['Click / J', 'Strike or fire · hold to chain'],
      ['V', 'Heavy strike · break a guard'],
      ['G', 'Hold to guard · time it to parry'],
      ['Tab / Middle click', 'Face inspector · look or sprint to release'],
      ['Z', 'Dodge in the direction of travel'],
      ['1 2 3 4', 'Fists / Pulse / Scatter / Arc'],
      ['5', 'Spanner · Tehnometal or a perfect shift'],
      ['6', 'Signal pistol · Take a patrol car or buy a kit'],
      ['Wheel', 'Cycle weapons'],
      ['Right mouse', 'Hold to aim'],
      ['Q / R', 'Draw or stow / recharge'],
    ],
    Vehicles: [
      ['WASD / ↑ ← ↓ →', 'Drive, brake and reverse'],
      ['Space', 'Handbrake'],
      ['F', 'Exit or cancel an approach'],
      ['A or D + F', 'Choose exit side'],
      ['C / Hold B', 'Switch view / look back'],
      ['H / R', 'Horn / radio'],
      ['Shift H', 'Siren in a patrol car or van'],
      ['Shift R', 'Next song on Radio Plan'],
      ['T', 'Call car · hold to repair'],
      ['Enter', 'Retry from event results'],
    ],
    'Map & extras': [
      ['M / N on map', 'Open map / After dark'],
      ['Click / right click', 'Set or clear GPS'],
      ['L / V / O', 'Jobs / tapes / city'],
      ['G / 0', 'Dosar cu șină / Ministry fleet'],
      ['I on map', 'Cinema after finding a tape'],
      ['P / Wheel', 'Photo mode · zoom the lens'],
      ['Space / Enter', 'Photo · print / save PNG'],
      ['I / R', 'Photo · album / frame landmark'],
      ['C / W S', 'Photo · view / elevation'],
      ['U / Y', 'Radio 89,9 / VHS when earned'],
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
  if (!panel.matches('.controls, .credits')) return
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
function openSettings(focus?: string) {
  const back = () => home($('settings'))
  show('Settings', (page) => settingsPage(page, sound, () => game, openCredits), back)
  if (focus) $(focus).focus()
}
const openCredits = () => show('Credits', creditsPage, () => openSettings('credits'))
$('settings').onclick = () => openSettings()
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
    if (!panel.hidden) leave()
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
// From here on the page reports its own failures. See the script in index.html.
loading.dataset.started = ''
home()

watchController(() => game)

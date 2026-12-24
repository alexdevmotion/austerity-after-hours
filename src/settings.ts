import type { Sound } from './audio.ts'
import type { Game } from './game.ts'
import { vibrations } from './controller/haptics.ts'
import { brightnessRange, lookRange, preferences, type Channel } from './preferences.ts'
import { roadBlur } from './render/comfort.ts'
import './settings.css'

type Row = { label: string; hint: () => string; shown?: () => boolean } & (
  | { options: string[]; get: () => number; set: (index: number) => void }
  | { range: readonly [min: number, max: number]; step: number; get: () => number; set: (value: number) => void }
)
const percent = (value: number) => Math.round(value * 100) + '%'
const toggle = (get: () => boolean, set: (on: boolean) => void) => ({
  options: ['Off', 'On'],
  get: () => Number(get()),
  set: (index: number) => set(!!index),
})

/** Every row is a button, so the arrow keys and a gamepad move between them
 * like in any other menu. Left and right change the value. */
export function settingsPage(page: HTMLElement, sound: Sound, game: () => Game | undefined, credits: () => void) {
  const volume = (label: string, channel: Channel, hint: string): Row => ({
    label,
    hint: () => hint,
    range: [0, 1],
    step: 0.05,
    get: () => preferences.levels[channel],
    set(value) {
      preferences.levels[channel] = value
      preferences.save()
      sound.adjust(channel)
    },
  })
  const groups: Record<string, Row[]> = {
    Picture: [
      {
        label: 'Graphics',
        options: ['Performance', 'Balanced', 'Cinema'],
        hint: () =>
          [
            'A softer picture without reflections, for computers with no graphics card.',
            'Puddles reflect the street. The picture softens by itself if the game slows down.',
            'The sharpest picture at all times. Needs a strong graphics card.',
          ][preferences.quality],
        get: () => preferences.quality,
        set(index) {
          preferences.quality = index
          preferences.save()
          game()?.quality(index)
        },
      },
      {
        label: 'Brightness',
        hint: () => 'Raise it if the streets are hard to read at night.',
        range: brightnessRange,
        step: 0.05,
        get: () => preferences.brightness,
        set(value) {
          preferences.brightness = value
          preferences.save()
          const city = game()
          if (city) city.repaint = true
        },
      },
      {
        label: 'Driving blur',
        hint: () => 'Softens the edges of the picture at speed.',
        shown: () => preferences.quality > 0,
        ...toggle(
          () => roadBlur.enabled,
          () => roadBlur.toggle()
        ),
      },
      {
        label: 'Fullscreen',
        hint: () => 'Esc leaves fullscreen as well.',
        shown: () => !!document.fullscreenEnabled,
        ...toggle(
          () => !!document.fullscreenElement,
          (on) =>
            void (on ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => {})
        ),
      },
    ],
    Controls: [
      {
        label: 'Look speed',
        hint: () => 'For the mouse and the right stick.',
        range: lookRange,
        step: 0.1,
        get: () => preferences.lookSpeed,
        set(value) {
          preferences.lookSpeed = value
          preferences.save()
        },
      },
      {
        label: 'Invert look',
        hint: () => 'Pull the mouse or stick back to look up.',
        ...toggle(
          () => preferences.invertLook,
          (on) => {
            preferences.invertLook = on
            preferences.save()
          }
        ),
      },
      {
        label: 'Vibration',
        hint: () => 'Hits, blocks and crashes on a controller.',
        ...toggle(
          () => vibrations.on,
          () => vibrations.toggle()
        ),
      },
    ],
    Sound: [
      volume('Volume', 'master', 'Everything together.'),
      volume('Music', 'music', 'Radio stations, bands and the score.'),
      volume('Voices', 'voices', 'Neighbours, news and announcements.'),
      volume('Effects', 'effects', 'Traffic, tools, weather and the odd explosion.'),
    ],
    Subtitles: [
      {
        label: 'English',
        hint: () => 'The city speaks Romanian. This adds English underneath.',
        ...toggle(
          () => preferences.english,
          (on) => {
            preferences.english = on
            preferences.save()
          }
        ),
      },
    ],
  }
  const sheet = document.createElement('div')
  sheet.className = 'sheet'
  const foot = document.createElement('div')
  foot.className = 'foot'
  foot.innerHTML = '<p class="hint"></p><button id="credits" type="button">Credits</button>'
  const hint = foot.querySelector('p')!
  foot.querySelector('button')!.onclick = credits
  const rows = new Map<HTMLButtonElement, Row>()
  for (const [title, list] of Object.entries(groups)) {
    const group = document.createElement('article')
    group.innerHTML = '<h3>' + title + '</h3>'
    for (const row of list) {
      const button = document.createElement('button')
      button.type = 'button'
      button.innerHTML = '<span>' + row.label + '</span>' + ('range' in row ? '<i><u></u></i>' : '') + '<b></b>'
      if ('range' in row) {
        button.setAttribute('role', 'slider')
        button.setAttribute('aria-label', row.label)
        button.setAttribute('aria-valuemin', String(row.range[0]))
        button.setAttribute('aria-valuemax', String(row.range[1]))
      }
      rows.set(button, row)
      group.append(button)
    }
    sheet.append(group)
  }

  function refresh() {
    for (const [button, row] of rows) {
      button.hidden = row.shown?.() === false
      const value = row.get()
      const text = 'range' in row ? percent(value) : row.options[value]
      button.querySelector('b')!.textContent = text
      if (!('range' in row)) continue
      const [min, max] = row.range
      button.style.setProperty('--level', percent((value - min) / (max - min)))
      button.setAttribute('aria-valuenow', String(value))
      button.setAttribute('aria-valuetext', text)
    }
    hint.textContent = rows.get(document.activeElement as HTMLButtonElement)?.hint() ?? ''
  }
  function change(row: Row, value: number) {
    if (value === row.get()) return
    row.set(value)
    refresh()
  }
  function slide(row: Row, value: number) {
    if (!('range' in row)) return
    const [min, max] = row.range
    change(row, Math.max(min, Math.min(max, Math.round((Math.round(value / row.step) * row.step) * 100) / 100))) // prettier-ignore
  }
  function step(row: Row, by: number) {
    if ('range' in row) slide(row, row.get() + by * row.step)
    else change(row, (row.get() + by + row.options.length) % row.options.length)
  }
  const target = (event: Event) => {
    const button = (event.target as Element).closest('button')
    const row = button && rows.get(button)
    return row ? { button, row } : undefined
  }

  sheet.addEventListener('focusin', refresh)
  foot.addEventListener('focusin', refresh)
  sheet.addEventListener('pointerover', (event) => {
    const over = target(event)
    if (over && (event as PointerEvent).pointerType === 'mouse' && !dragging)
      over.button.focus({ preventScroll: true })
  })
  sheet.addEventListener('click', (event) => {
    const hit = target(event)
    if (hit && !('range' in hit.row)) step(hit.row, 1)
  })
  sheet.addEventListener('keydown', (event) => {
    const hit = target(event)
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!hit || !by) return
    event.preventDefault()
    event.stopPropagation()
    step(hit.row, by)
  })
  let dragging: Row | undefined
  const drag = (event: PointerEvent) => {
    const hit = target(event)
    const track = hit?.button.querySelector('i')
    if (!hit || !track || !dragging || !('range' in dragging)) return
    const { left, width } = track.getBoundingClientRect()
    const [min, max] = dragging.range
    slide(dragging, min + ((event.clientX - left) / width) * (max - min))
  }
  sheet.addEventListener('pointerdown', (event) => {
    const hit = target(event)
    if (event.button !== 0 || !hit || !('range' in hit.row)) return
    // The name and the number stand past the ends of the track. A press there
    // would jump to the lowest or the highest value.
    const { left, right } = hit.button.querySelector('i')!.getBoundingClientRect()
    if (event.clientX < left - 10 || event.clientX > right + 10) return
    dragging = hit.row
    hit.button.setPointerCapture(event.pointerId)
    drag(event)
  })
  sheet.addEventListener('pointermove', drag)
  sheet.addEventListener('lostpointercapture', () => (dragging = undefined))
  // Esc and the browser's own button leave fullscreen without asking this page.
  document.onfullscreenchange = () => {
    if (sheet.isConnected) refresh()
  }

  page.replaceChildren(sheet, foot)
  refresh()
}

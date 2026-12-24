import { groundY } from '../render/carpati/grade.ts'
import * as T from 'three'
import { angle, clamp, distance } from '../world.ts'
import { bearing, reachable } from './footwork.ts'
import type { Simulation } from '../simulation.ts'
import { clockText } from '../night/venues.ts'
import { devices, weapons } from './arsenal.ts'
import { signalInfo } from './signal.ts'
import { bowInfo, sprayInfo } from './hunting.ts'
import { hostile } from '../physics.ts'
import './hud.css'

const emblems = [
  '<path d="M7 22v-4l-3-5V7h3V4h4V3h4v1h4v7h2v4l-4 4v3H7Zm0-5h11M7 7v4m4-6v6m4-6v6m4 0h-6l-1 2 4 2"/>',
  '<circle cx="7" cy="12" r="4"/><path d="M11 12h12M6 4a8 8 0 0 1 6 2m0 12a8 8 0 0 1-6 2m9-14 3-2m-3 14 3 2"/>',
  '<path d="M3 9h4v6H3zM10 7l9-4m-9 9h12m-12 5 9 4m-7-8v-2m3-3v8m4-9v10"/>',
  '<path d="m13 2-9 12h7l-1 8 10-13h-7zM3 5l3 2m12 10 3 2"/>',
  '<path d="M15 3a5 5 0 0 0-5.8 6.4L2.8 16a3.3 3.3 0 0 0 4.7 4.7l6.6-6.6A5.5 5.5 0 0 0 21 7.3l-3.6 3.5-4-4L17 3.2zM5.2 18.4h.1M9.6 8.3l5.5 5.5"/>',
  '<path d="M3 8h13v6H9l-2 7H3l2-8H3ZM7 8v6m4 0v3H8M18 7l2-2m-2 6h4m-4 4 2 2"/>',
  '<path d="M5 3c9 1 15 7 16 16M5 3l16 16M3 21 16 8m-4-.5 4.5 0V12M3 21v-4m0 4h4"/>',
  '<path d="M5 10h8v11H5zM6 10V7h6v3M8 7V4h3l3 1M5 14h8m4-8 4-2m-4 4h5m-5 2 4 2"/>',
]
const inks = [
  '#faeacc',
  ...weapons.map((id) => '#' + devices[id].color.toString(16)),
  '#ff9067',
  '#' + signalInfo.color.toString(16),
  '#' + bowInfo.color.toString(16),
  '#' + sprayInfo.color.toString(16),
]
const labels = ['Fists', ...weapons.map((id) => devices[id].name), 'Spanner', 'Signal', 'Bow', 'Spray']
export const kitView = `
  <div id="belt" hidden>${emblems
    .map(
      (path, i) =>
        `<span style="--ink:${inks[i]}"><b>${i + 1}</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85">${path}</svg><small>${labels[i]}</small></span>`
    )
    .join('')}</div>`
export const contactView = `
  <div id="corners" hidden>
    <div><strong>Ilie</strong><small>Blue corner</small><span><b></b></span></div>
    <center><strong></strong><small></small></center>
    <div><strong></strong><small></small><span><b></b></span></div>
  </div>
  <div id="threat" hidden><span><b></b></span><i></i></div>
  <div id="flank" hidden><i></i><div><b></b><small></small></div></div>
  <div id="contact" hidden></div>
`

function write(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text
}

export function combatReadout() {
  const get = (id: string) => document.getElementById(id)!
  const belt = get('belt'),
    corners = get('corners'),
    cue = get('ringCue'),
    contact = get('contact'),
    flank = get('flank'),
    threat = get('threat')
  const [ours, round, theirs] = Array.from(corners.children)
  const frame = new T.Vector3()
  let selected = -1
  let last: Simulation['action']['feedback']
  return (g: Simulation, camera: T.PerspectiveCamera) => {
    const a = g.action,
      b = g.night.bout,
      t = g.time
    const available = !g.state.driving && !g.transfer && !g.state.upstairs && !g.hero.down && g.tuning < 0
    const loadout =
      available &&
      !g.life.active &&
      !b &&
      !g.night.heist &&
      !g.night.result &&
      !a.fighting &&
      (t < a.showBeltUntil ||
        a.aiming ||
        (!g.plan.tracking && !g.night.near && !g.life.quick && !g.life.currentLot && t < 12))
    belt.hidden = !loadout
    const spanner = belt.children[4] as HTMLElement
    const signal = belt.children[5] as HTMLElement
    signal.hidden = !g.pocket.book.signal || !!g.night.gallery
    spanner.hidden = !g.pocket.hasSpanner || !!g.night.gallery
    for (const i of [6, 7]) (belt.children[i] as HTMLElement).hidden = !a.huntingKit || !!g.night.gallery
    if (a.slot !== selected) {
      selected = a.slot
      get('hud').style.setProperty('--beam', inks[selected])
      Array.from(belt.children).forEach((el, i) => el.classList.toggle('armed', i === selected))
    }
    corners.hidden = !b
    get('hud').classList.toggle('inRing', !!b)
    get('hud').classList.toggle('wrist', g.firstPerson && available && a.aiming && !g.night.result)
    get('hud').classList.toggle('inGallery', !!g.night.gallery)
    if (b) {
      write(round.children[0], 'Round 0' + (b.round + 1))
      write(round.children[1], clockText(g.night.elapsed))
      write(theirs.children[0], b.rival.name)
      write(theirs.children[1], b.rival.nickname)
      ours.querySelector('b')!.style.transform = 'scaleX(' + g.hero.hp / 100 + ')'
      theirs.querySelector('b')!.style.transform = 'scaleX(' + b.opponent.hp / b.rival.hp + ')'
    }
    const street = available && !b && !g.life.active && !g.night.gallery && !g.night.result
    const incoming =
      street &&
      g.threats.find(
        (p) => p.person && p.punch && p.punch < 0.46 && reachable(g, p, p.kind === 'bear' ? 2.6 : 2.33)
      )
    const gun = !incoming && (street || (g.state.driving && !g.transfer)) && g.traffic?.sidearms.aim
    let hint = b?.hint || ''
    if (incoming) hint = 'Guard now'
    else if (gun) {
      if (g.state.driving) hint = 'Pistol   /   Keep moving'
      else hint = gun.committed ? 'Z   /   Dodge shot' : 'Pistol   /   Take cover'
    } else if (!hint && a.riposte && available) hint = 'Counter now'
    cue.hidden = !hint
    if (hint) {
      cue.classList.toggle('alarm', !!gun || hint === 'Guard now')
      cue.classList.toggle('sighted', !!gun)
      cue.style.setProperty('--closing', String(gun ? gun.elapsed / gun.duration : (b?.warning ?? 0)))
      write(
        cue,
        hint === 'Guard now'
          ? 'G   /   Guard'
          : hint === 'Counter now'
            ? (a.primaryFires ? 'V' : 'J') + '   /   Counter'
            : hint
      )
    }
    const marked = a.sight.marked
    const foe =
      (gun && gun.officer) ||
      (street &&
        (incoming ||
          marked ||
          (a.locked && hostile(a.locked) && a.locked) ||
          g.threats.find((p) => hostile(p) && reachable(g, p, p.kind === 'bear' ? 14 : 6.45))))
    threat.hidden = true
    flank.hidden = true
    if (!b && (available || gun) && foe && foe.active && foe.hp > 0 && hostile(foe) && !foe.down && !foe.fallen) {
      frame.set(foe.x, 1.19 + groundY(foe) + foe.lift, foe.z).project(camera)
      if (Math.abs(frame.x) < 1.02 && frame.z < 1 && frame.z >= -1) {
        frame.set(foe.x, (foe.kind === 'bear' ? 1.72 : 2.04) + groundY(foe) + foe.lift, foe.z).project(camera)
        threat.hidden = false
        threat.style.left = clamp(50 + 50 * frame.x, 7, 93) + '%'
        threat.style.top = clamp(50 - 50 * frame.y, 6, 76) + '%'
        threat.classList.toggle('winding', !!incoming || !!gun)
        threat.classList.toggle('marked', foe === marked)
        threat.querySelector('b')!.style.transform = 'scaleX(' + Math.min(1, foe.hp / 100) + ')'
      } else if (gun || foe === marked || reachable(g, foe, 6.45)) {
        camera.getWorldDirection(frame)
        const theta = angle(bearing(g.state.driving ? g.car : g.hero, foe) - Math.atan2(-frame.x, -frame.z))
        flank.hidden = false
        flank.classList.toggle('left', theta > 0)
        flank.classList.toggle('marked', foe === marked)
        flank.classList.toggle('attack', !!incoming || !!gun)
        const rear = Math.abs(theta) > 2.28
        write(flank.querySelector('b')!, rear ? 'Behind' : theta > 0 ? 'Left' : 'Right')
        write(
          flank.querySelector('small')!,
          gun
            ? 'Pistol'
            : foe === marked
              ? 'Locked'
              : (document.documentElement.hasAttribute('data-pad') ? 'View + ←' : 'Tab') + ' · Face'
        )
      }
    }
    contact.hidden = !a.feedback || !available
    if (a.feedback && a.feedback !== last) {
      last = a.feedback
      contact.classList.toggle('defence', ['Parry', 'Block', 'Dodge', 'Counter'].includes(last.result))
      const label =
        last.result === 'Hit' ? 'Hit  × ' + a.combo : last.result === 'Finish' ? 'Finish  × 3' : last.result
      write(contact, label)
      contact.getAnimations().forEach((x) => (x.currentTime = 0))
    }
  }
}

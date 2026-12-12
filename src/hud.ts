import './hud.css'
import * as T from 'three'
import { drawMap } from './cartography.ts'
import { act, acts, beats } from './story.ts'
import { clamp, distance, district, pathLength, race, route, sites, type Point } from './world.ts'
import { holdDuration, type Simulation } from './simulation.ts'

const $ = (id: string) => document.getElementById(id)!
const canvas = (id: string) => $(id) as HTMLCanvasElement
function put(id: string, text: string) {
  if ($(id).textContent !== text) $(id).textContent = text
}
function show(id: string, visible: boolean) {
  $(id).hidden = !visible
}
export class Hud {
  map = false
  constructor() {
    $('hud').innerHTML = `
    <div id="mission"><div class="caps" id="act"></div><h2 id="objective"></h2><p id="hint"></p></div>
    <div id="crisis"><div id="stars"></div><div class="caps" id="heat"></div><div id="alert"><b></b></div></div>
    <div id="nav"><div id="district"></div><canvas id="radar" width="420" height="420"></canvas><div class="caps"><kbd>M</kbd> Map &nbsp; <span id="range"></span></div></div>
    <div id="dash"><div id="vehicle"><div id="speed"><span></span><small>KM/H</small></div><div id="carHealth"><b></b></div><div id="station" class="caps"></div></div><div id="help"></div></div>
    <div id="marker"><span></span><i></i></div><div id="toast"></div><div id="prompt"><kbd></kbd> <span></span></div>
    <div id="dialogue"><span class="caps" id="speaker"></span><span id="line"></span></div>
    <div id="victory"><small>Builders House</small>Casa e a noastră!</div>
    <div id="tuner"><h2>Hijack state TV</h2><div class="caps" id="bandLabel"></div><div id="band"><i></i><b></b></div>Press <kbd>E</kbd> in the green zone to lock the signal</div>
    <div id="map"><aside><div class="caps">Sector network &nbsp; / &nbsp; 01–06</div><h2>București</h2><div id="mapTask"></div><hr>
    <p><strong>◆ &nbsp; Story</strong><br>B &nbsp; Builders House · AFI Park 1<br>A &nbsp; Alex Need-Aid<br>N &nbsp; Nicușor LAN<br>⚑ &nbsp; Midnight circuit<br><em id="relays"></em></p><p id="record"></p><hr>
    <p>Click a street to set GPS.<br>Right-click to clear it.</p><kbd>M</kbd> Back to city</aside><canvas width="1440" height="1440" id="cityMap"></canvas></div>`
  }
  update(g: Simulation, camera: T.PerspectiveCamera, pursuers: Point[], station: string) {
    const s = g.state,
      stage = s.stage,
      p = g.player,
      goal = g.goal
    const path = goal ? (distance(p, goal) < 32 ? [p, goal] : route(p, goal, g.viewYaw)) : []
    const b = beats[stage],
      a = act(stage),
      racing = g.raceIndex >= 0
    const data = {
      player: p,
      car: s.car,
      yaw: g.viewYaw,
      driving: s.driving,
      route: path,
      goal: racing ? goal : g.target,
      pursuers,
      solids: g.blocks,
      hacked: s.hacked,
      raceIndex: g.raceIndex,
      waypoint: g.waypoint,
    }
    show('map', this.map)
    if (this.map) {
      put('mapTask', b.title + '  /  ' + b.hint)
      put('relays', 'Radio relays   ' + s.hacked.length + ' / 6')
      put('record', s.best ? 'Circuit record   ' + s.best.toFixed(2) + ' s' : 'Start the circuit in the Dacia.')
      drawMap(canvas('cityMap'), data, true)
      return
    }
    drawMap(canvas('radar'), data, false)
    put(
      'act',
      racing
        ? 'Midnight circuit  /  ' + g.raceIndex + ' of ' + (race.length - 1)
        : a === 4
          ? 'Free roam'
          : 'Act 0' + (a + 1) + '   /   ' + acts[a]
    )
    put('objective', racing ? (g.time - g.raceStart).toFixed(2) + ' s' : b.title)
    let hint = b.hint
    if (stage === 'escape')
      hint = s.driving
        ? Math.max(0, Math.ceil(180 - distance(p, sites.brief))) + ' m to clear the cordon.'
        : 'Get back in the Dacia to escape.'
    if (stage === 'hold')
      hint =
        Math.floor(s.signal) +
        ' / ' +
        holdDuration +
        ' s   ·   ' +
        (g.distance > 55 ? 'Return to the tower!' : 'Stay within 55 m of the tower.')
    put('hint', racing ? 'Drive through the next gate. Exit the car to cancel.' : hint)
    put('district', s.upstairs ? 'Builders House' : district(p))
    put('range', goal ? Math.round(distance(p, goal) < 24 ? distance(p, goal) : pathLength(path)) + ' m' : '')
    const stars = '<b>' + '★'.repeat(s.stars) + '</b>' + '★'.repeat(5 - s.stars)
    if ($('stars').innerHTML !== stars) $('stars').innerHTML = stars
    put('heat', g.pressure > 0.05 ? 'Detention imminent' : s.stars ? 'Ministry alert' : '')
    show('alert', s.stars > 0)
    $('alert').firstElementChild!.setAttribute(
      'style',
      'transform:scaleX(' + (g.pressure || 1 - g.escape / 5) + ')'
    )
    show('vehicle', s.driving)
    if (s.driving) {
      $('speed').firstElementChild!.textContent = String(Math.round(Math.abs(g.speed) * 3.6))
      $('carHealth').firstElementChild!.setAttribute('style', 'transform:scaleX(' + s.integrity / 100 + ')')
      put('station', 'R   /   ' + station)
    }
    const help = s.driving
      ? ''
      : s.upstairs
        ? '<kbd>WASD</kbd> Move   <kbd>←</kbd><kbd>→</kbd> Look'
        : stage === 'brief' || stage === 'server'
          ? '<kbd>WASD</kbd> Move   <kbd>Shift</kbd> Sprint<br>Drag to look   <kbd>Esc</kbd> Pause'
          : '<kbd>T</kbd> Call Dacia'
    if ($('help').innerHTML !== help) $('help').innerHTML = help
    const [speaker, line] = g.dialogue.split('|')
    put('speaker', speaker)
    put('line', line || '')
    show('dialogue', g.lineEnd > g.time && g.winEnd <= g.time && g.tuning < 0)
    const [key, verb] = g.prompt().split('|')
    show('prompt', !!key)
    if (key) {
      $('prompt').firstElementChild!.textContent = key
      $('prompt').lastElementChild!.textContent = verb
    }
    show('toast', g.time < g.toastEnd)
    put('toast', g.toast)
    show('victory', g.time < g.winEnd)
    $('hud').classList.toggle('celebrate', g.time < g.winEnd)
    show('tuner', g.tuning >= 0)
    if (g.tuning >= 0) {
      put('bandLabel', 'Frequency 0' + (g.tuning + 1) + ' / 03')
      $('band').firstElementChild!.setAttribute('style', 'left:' + g.frequency[g.tuning] * 100 + '%')
      $('band').lastElementChild!.setAttribute('style', 'left:' + g.dial * 100 + '%')
    }
    this.mark(goal, g, camera)
  }
  mark(goal: Point | null, g: Simulation, camera: T.PerspectiveCamera) {
    const m = $('marker')
    m.hidden = g.state.upstairs || !goal || g.tuning >= 0 || distance(g.player, goal) < 2.4
    if (m.hidden || !goal) return
    const d = distance(g.player, goal)
    const v = new T.Vector3(
      goal.x,
      (g.state.upstairs ? 5.1 : 0) + 2.5 + Math.sin(g.time * 3) * 0.1,
      goal.z
    ).project(camera)
    const x = v.z > 1 ? (v.x > 0 ? 4 : 96) : clamp(50 + v.x * 50, 4, 96)
    m.style.left = x + '%'
    m.style.top = (v.z > 1 ? 55 : clamp(50 - v.y * 50, 21, 76)) + '%'
    m.style.color = g.waypoint ? 'var(--cyan)' : 'var(--gold)'
    m.firstElementChild!.textContent = Math.round(d) + ' m'
  }
}

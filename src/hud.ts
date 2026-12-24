import { Silhouette } from './silhouette.ts'
import { speakerName } from './cast.ts'
import { monitor } from './render/protocol.ts'
import { passAt } from './carpati/terrain.ts'
import { groundY } from './render/carpati/grade.ts'
import { bilingual, subtitle } from './subtitles.ts'
import './hud.css'
import * as T from 'three'
import { drawMap, floorPlan, frameMap } from './cartography.ts'
import { act, acts, storyBeat } from './story.ts'
import { clamp, distance, district, pathLength, race, sites, type Point } from './world.ts'
import { navigation, stageRoute } from './trails.ts'
import { holdDuration, type Simulation } from './simulation.ts'
import { combatReadout, contactView, kitView } from './combat/hud.ts'
import type { Damage } from './physics.ts'
import { doorPoint } from './motor.ts'
import { fileSteps } from './paperwork.ts'
import { mapStops } from './life/places.ts'
import { lifeHud, lifeView } from './life/hud.ts'
import { stationHud, stationView } from './metro/hud.ts'
import { recorderStation } from './audio/recorder.ts'
import { FieldBook, mapView } from './plan/book.ts'
import { Workbench } from './plan/workbench.ts'
import { papers } from './plan/districts.ts'
import type { Source } from './audio.ts'

const $ = (id: string) => document.getElementById(id)!
const canvas = (id: string) => $(id) as HTMLCanvasElement
function put(id: string, text: string) {
  const node = $(id)
  if (node.textContent !== text) node.textContent = text
}
function show(id: string, visible: boolean) {
  const node = $(id)
  if (node.hidden === visible) node.hidden = !visible
}
function fill(id: string, ratio: number) {
  const value = 'scaleX(' + clamp(ratio, 0, 1).toFixed(3) + ')'
  const node = $(id).firstElementChild as HTMLElement
  if (node.style.transform !== value) node.style.transform = value
}
const zones = ['front', 'right', 'rear', 'left'] as const
const lookAround = '<kbd>Click</kbd> Look around'
const damageColor = (loss: number) => (loss >= 0.58 ? 'var(--red)' : loss > 0.08 ? 'var(--gold)' : '#cfe6dc')

export class Hud {
  map = false
  readonly book = new FieldBook()
  readonly workbench: Workbench
  private readonly silhouette = new Silhouette()
  private announcement?: { run: Simulation; until: number }
  private ticket?: Simulation['receipt']
  private framed: 'streets' | 'network' | undefined
  /** True until a new story asks for more than walking over to Mara. */
  opening = false
  /** When each run brought in the rest of the HUD. It never goes away again. */
  private readonly settled = new WeakMap<Simulation, number>()
  private placed = ''
  bulletin(text: string, seconds: number, g: Simulation, source: Source = 'Canal 0') {
    if (g.life.metro) {
      g.life.metro.announcement = text
      return
    }
    this.announcement = text ? { run: g, until: g.time + seconds } : undefined
    // Both close-ups hide the entire street HUD, including the radio strip.
    const quote = source === recorderStation && !!text
    for (const [id, open] of [
      ['tvQuote', g.life.panel === 'broadcast'],
      ['shiftQuote', !!g.life.shift],
    ] as const)
      bilingual($(id), quote && open ? text : '', quote && open ? source + '   /   ' : '')
    bilingual($('newsLine'), text)
    $('news').dataset.source = source
    $('newsFlag').innerHTML = source === 'Canal 0' ? 'CANAL <b>0</b>' : source.toUpperCase()
  }
  private lastHelp = ''
  private wanted = -1
  private readonly updateFeed = monitor()
  private readonly combat
  private readonly daily
  private readonly subway
  constructor() {
    $('hud').innerHTML = `
      <div id="mission"><div class="caps" id="act"></div><h2 id="objective"></h2><p id="hint"></p></div>
      <div id="crisis"><div id="stars"></div><div class="caps" id="heat"></div><div id="alert" class="gauge"><b></b></div></div>
      <div id="nav">
        <div id="district"></div>
        <canvas id="radar" width="420" height="420"></canvas>
        <div id="vitals"><i></i><div id="health" class="gauge"><b></b></div></div>
        <div class="caps"><kbd>M</kbd> Map · Jobs &nbsp; <span id="range"></span></div>
      </div>
      <div id="dash">
        <div id="vehicle">
          <div class="caps" id="siren" hidden><span>Shift H</span> <span>View + RB</span> <b id="sirenState">Siren</b></div>
          <div class="caps" id="model"></div>
          <div class="instruments">
            <svg id="chassis" viewBox="0 0 42 79" fill="none" stroke="#112327" stroke-width="1.5" aria-label="Damage by body panel">
              <path id="frontPanel" d="M5 26V9Q5 3 12 3H30Q37 3 37 9V26L30 21H12Z"/>
              <path id="leftPanel" d="M5 26L12 21L11 56L5 63ZM1 29L5 27V33H1Z"/>
              <path id="rightPanel" d="M37 26L30 21L31 56L37 63ZM41 29L37 27V33H41Z"/>
              <path id="rearPanel" d="M5 63L11 56H31L37 63V73Q37 76 32 76H10Q5 76 5 73Z"/>
              <path fill="#132127" d="M12 21H30L31 56H11Z"/><path fill="#8da19b" d="M13 32H29L30 51H12Z"/><g id="dents"></g>
            </svg>
            <div id="speed"><span id="kmh"></span><small>KM/H</small></div>
          </div>
          <div id="carHealth" class="gauge"><b></b></div>
          <div id="station" class="caps"></div>
        </div>
        ${kitView}
        <div id="cell"><div class="caps" id="tool"></div><b id="ammo"></b><small id="capacity"></small><div class="gauge" id="power"><b></b></div></div>
        <div id="help"></div>
      </div>
      ${contactView}
      <div id="crosshair"><i></i></div><div id="wound"></div>
      <div id="verdict" hidden><div id="caseFile" class="caps"></div><strong id="outcome" lang="ro"></strong><small id="caseTime" class="caps"></small></div>
      <div id="marker"><span></span><i></i></div><div id="toast"></div>
      <div id="oranges" hidden><b>Fructe</b> <span></span></div>
      <div id="streetCalls">
        <div id="ringCue" hidden></div>
        <div id="prompt"><kbd></kbd> <span></span></div>
        <div id="repair"><span class="caps" id="work"></span><div class="gauge" id="tools"><b></b></div></div>
        <div id="dialogue"><span class="caps" id="speaker"></span><span id="line"></span><small id="translation" class="english" lang="en"></small></div>
        <div id="news" hidden lang="ro"><div id="newsFlag">CANAL <b>0</b></div><span id="newsLine"></span></div>
      </div>
      <aside id="receipt" lang="ro" hidden>
        <div id="issuer"></div><strong id="ticket"></strong>
        <b id="form"></b><p id="fineprint"></p><span id="stamp"></span>
        <div class="barcode"></div>
        <div lang="en" id="fileStep"></div>
      </aside>
      <div id="victory" lang="ro"><small id="supply"></small>S-a dat apă!<small lang="en">The water’s on!</small></div>
      <div id="tuner"><h2>Hijack state TV</h2><div id="previewFeed"></div>
        <div class="caps" id="bandLabel"></div><div id="band"><i></i><b></b></div>
        <kbd>E</kbd> Lock in the green zone &nbsp; <kbd>Esc</kbd> Leave</div>
      <div id="barricade" hidden><span></span><b></b></div>
      <div id="rec" hidden>REC &nbsp; SP &nbsp; 21.12.89</div>
      <div id="annex" hidden><span class="caps"></span><strong></strong><small></small></div>
      <section id="cinema" hidden>
        <div class="reel-title caps"><span>II</span> Cinema Popular &nbsp; / &nbsp; <b id="reel-title"></b></div>
        <div id="alignment"><div id="dial-film"><i></i><b></b></div>
          <div class="caps"><kbd>←</kbd><kbd>→</kbd> Tap to centre the signal &nbsp; <kbd>X</kbd> Leave</div>
        </div>
        <div id="testimony"><span id="witnessName" class="caps"></span><p id="witness"></p>
          <div class="caps"><kbd>E</kbd> Change reel &nbsp; <kbd>X</kbd> Leave</div>
        </div>
      </section>
      <div id="workbench" hidden></div>
      ${lifeView}
      ${stationView}
      ${mapView}`
    this.workbench = new Workbench()
    this.combat = combatReadout()
    this.daily = lifeHud()
    this.subway = stationHud()
  }
  /** Reading the bill ends the opening. So does anything that needs the other
   * instruments: a car, a weapon, a wound, the map or a walk out of the square. */
  private settle(g: Simulation) {
    const s = g.state,
      a = g.action
    this.opening =
      !this.settled.has(g) &&
      s.stage === 'brief' &&
      !g.testDrive &&
      !this.map &&
      !s.driving &&
      !s.stars &&
      !a.slot &&
      !a.fighting &&
      !g.pin &&
      g.hero.hp === 100 &&
      distance(g.player, sites.brief) < 45
    if (!this.opening && !this.settled.has(g)) this.settled.set(g, g.time)
    $('hud').classList.toggle('opening', this.opening)
  }
  update(g: Simulation, camera: T.PerspectiveCamera, pursuers: Point[], station: string) {
    this.subway(g.life.metro)
    if (g.life.metro) return
    this.settle(g)
    this.daily(g, this.map)
    if (
      g.life.holiday.active ||
      g.life.legends.active ||
      g.life.panel ||
      g.life.moving ||
      g.life.shift ||
      g.life.concert ||
      g.life.audience !== undefined
    ) {
      show('map', false)
      return
    }
    this.workbench.update(g.plan)
    $('hud').classList.toggle('restoring', !!g.plan.reveal && !this.map)
    const showFilm = g.plan.cinema,
      reel = showFilm.active
    const screening = showFilm.watching && !this.map
    $('hud').classList.toggle('screening', screening)
    show('cinema', screening)
    if (screening && reel) {
      put('reel-title', reel.n === 9 ? reel.label : '0' + reel.n + '   ' + reel.label)
      show('alignment', showFilm.tuning)
      show('testimony', !showFilm.tuning)
      if (showFilm.tuning) {
        $('dial-film').style.setProperty('--pos', String(50 + showFilm.offset * 7.5) + '%')
        $('dial-film').classList.toggle('synced', showFilm.offset === 0)
      } else {
        put('witnessName', reel.voice)
        bilingual($('witness'), reel.transcript)
      }
      return
    }
    if (g.plan.panel) return
    const s = g.state,
      stage = s.stage,
      p = g.player,
      pickup = this.map ? null : g.pickup,
      goal = g.life.aquatics.active ? (g.life.aquatics.mark ?? null) : (pickup ?? g.goal),
      action = g.action
    const runPass = g.life.mountain.rally
    const onFoot = g.life.walkRoute(goal)
    const path = runPass
      ? stageRoute(p, runPass.s, runPass.end, this.map)
      : g.life.aquatics.active
        ? goal
          ? [p, goal]
          : []
        : (onFoot ?? (goal ? navigation(p, goal, g.viewYaw) : []))
    const pursuit = g.driveMode === 'Pursuit',
      result = g.chaseResult
    const displayResult = result && g.canRetry
    const driveHint = displayResult
      ? 'Enter to retry. Esc to change vehicles.'
      : g.transfer
        ? g.transfer.approaching
          ? 'Approaching the door'
          : g.transfer.entering
            ? 'Taking the wheel'
            : 'Getting out'
        : !s.driving
          ? 'F to get in. Esc to change vehicles.'
          : 'C to change view. Esc to change vehicles.'
    const b = g.testDrive
      ? {
          title: g.vehicleName(g.doorCar),
          hint: g.onGrid
            ? 'Accelerate to start. Hold B to check behind you.'
            : pursuit && !result
              ? 'Break sight or pull away from the patrols to lose stars.'
              : driveHint,
        }
      : storyBeat(stage, s.supply)
    const run =
      pursuit && !result
        ? 'Five-star pursuit  /  ' + g.pursuitTime.toFixed(1) + ' s'
        : displayResult
          ? (result.escaped ? 'Escaped' : 'Detained') + '  /  ' + result.seconds.toFixed(1) + ' s'
          : g.driveMode === 'Sunset'
            ? 'Test drive'
            : 'Night drive'
    const a = act(stage),
      racing = g.raceIndex >= 0
    const data = {
      player: p,
      capital: mapStops,
      leads: this.map ? g.life.pile.pins : undefined,
      car: s.car,
      yaw: g.viewYaw,
      driving: s.driving,
      route: path,
      goal: runPass
        ? passAt(runPass.end)
        : g.plan.ride || g.night.active || g.night.tracked
          ? null
          : racing
            ? goal
            : g.target,
      plan: g.plan,
      block: g.roadblock,
      pursuers,
      bears: g.bears.awake,
      solids: g.blocks,
      broken: g.space.scenery.broken,
      hacked: s.hacked,
      raceIndex: g.raceIndex,
      waypoint: g.life.aquatics.active ? (g.life.aquatics.mark ?? null) : (pickup ?? g.pin),
      file: s.file,
      search: g.searching ? g.traffic?.dispatch.last : undefined,
    }
    show('map', this.map)
    if (this.map) {
      this.book.update(g, b.title + '  /  ' + b.hint)
      // The bus network fills the whole sheet. Every other page is about
      // the streets nearby.
      const framing = this.book.page === 'capital' ? 'network' : 'streets'
      if (this.framed !== framing) {
        this.framed = framing
        if (framing === 'network') frameMap(canvas('cityMap'))
        else frameMap(canvas('cityMap'), data.player, data.waypoint ?? data.goal)
      }
      drawMap(
        canvas('cityMap'),
        { ...data, layer: this.book.page === 'capital' && this.book.subway ? 'metro' : this.book.page },
        true
      )
      return
    }
    this.framed = undefined
    if (s.upstairs) floorPlan(canvas('radar'), data, stage === 'desk')
    else drawMap(canvas('radar'), data, false)
    const aiming = action.aiming
    this.combat(g, camera)
    show('mission', (!aiming || !!g.night.gallery || !!g.night.near) && !g.night.result)
    put(
      'act',
      racing
        ? 'Midnight circuit  /  ' + g.raceIndex + ' of ' + (race.length - 1)
        : g.testDrive
          ? run
          : a === 4
            ? 'Free roam'
            : 'Act 0' + (a + 1) + '   /   ' + acts[a]
    )
    put('objective', racing ? (g.time - g.raceStart).toFixed(2) + ' s' : b.title)
    let hint = stage === 'free' && s.upstairs ? 'Take the lift back to the street.' : b.hint
    if (stage === 'escape')
      hint = s.driving
        ? Math.max(0, Math.ceil(180 - distance(p, sites.brief))) + ' m to clear the cordon. Head for Victoriei.'
        : 'Get back in a car to clear the cordon.'
    if (stage === 'hold')
      hint =
        Math.floor(s.signal) +
        ' / ' +
        holdDuration +
        ' s   ·   ' +
        (g.distance > 55 ? 'Return to the tower!' : 'Stay within 55 m. Dodge shots or use cover.')
    if (g.trackFile && !s.upstairs) {
      put('act', 'Side job   /   ' + s.file + ' of 3')
      put('objective', 'Dosar cu șină')
      hint = fileSteps[s.file]
    }
    const atBlock = (stage === 'petition' || stage === 'tower') && !g.pin && g.life.currentLot === 'line'
    const job = g.life.sunday.status ?? g.night.status ?? g.plan.status ?? (atBlock ? undefined : g.life.status)
    if (stage === 'petition' && s.driving)
      hint = atBlock
        ? 'Park outside Alimentara. F to get out, then follow the path to Scara B.'
        : 'Drive to Alimentara. Or park, get out with F and press B for the bus.'
    else if (atBlock && stage === 'petition') hint = 'Go in at Scara B, past the fruit stand. Press E at No. 17.'
    if (atBlock && stage === 'tower')
      hint = s.driving
        ? 'Follow the GPS to the TV tower. Park outside the fence.'
        : 'Press B for the bus to AFI Park 1, by the Ministry. Or call your car outside with T.'
    if (job && !s.upstairs) {
      put('act', job.label)
      put('objective', job.title)
      hint = job.hint
    }
    $('mission').classList.toggle('tracked', !!job)
    show('rec', g.plan.vhs)
    const barrier = g.roadblock
    show('barricade', !!barrier)
    if (barrier) {
      $('barricade').firstElementChild!.textContent =
        'Filtru  /  ' + Math.round(distance(barrier, g.player)) + ' m'
      $('barricade').lastElementChild!.textContent = barrier.side < 0 ? '←  Left lane open' : 'Right lane open  →'
    }
    const end = g.plan.result
    const celebrating = !!end && g.time < end.until && !g.plan.reveal
    show('annex', celebrating)
    if (celebrating) {
      const badge = $('annex')
      const medal = end.id === 'rally' && g.plan.archive.medal
      badge.classList.toggle('medal', medal)
      badge.firstElementChild!.textContent = medal
        ? '★   Erou al volanului   ★'
        : 'Planul cincinal  /  ' + g.plan.archive.count + ' of 5'
      badge.children[1].textContent = papers[end.id].name
      badge.lastElementChild!.textContent = end.reward
        ? 'Ministry fleet unlocked   /   M then 0'
        : (end.best ? 'New best   ·   ' : '') + end.score + '   /   M to read the file'
    }
    put('hint', racing ? 'Drive through the next gate. Exit the car to cancel.' : hint)
    put(
      'district',
      s.upstairs
        ? 'Dispecerat termic'
        : g.life.home.flat
          ? 'Scara B'
          : g.life.currentLot === 'line'
            ? 'Alimentara'
            : district(p)
    )
    put(
      'range',
      s.upstairs
        ? '01'
        : goal
          ? Math.round(!onFoot && distance(p, goal) < 24 ? distance(p, goal) : pathLength(path)) + ' m'
          : ''
    )
    show('crisis', s.stars > 0 && !s.upstairs)
    if (this.wanted !== s.stars) {
      this.wanted = s.stars
      $('stars').innerHTML = '<b>' + '★'.repeat(s.stars) + '</b>' + '★'.repeat(5 - s.stars)
    }
    const urgent = g.pressure > 0.05
    const mandatory = stage === 'gate' || stage === 'hold'
    put(
      'heat',
      urgent
        ? 'Being detained'
        : g.onGrid
          ? 'Pursuit ready'
          : !mandatory && g.searching
            ? 'Searching area'
            : !mandatory && g.outpacing
              ? 'Losing them'
              : s.stars < 3
                ? 'Miliția'
                : 'Ministry pursuit'
    )
    $('crisis').classList.toggle('searching', !urgent && !mandatory && (g.searching || g.outpacing))
    fill('alert', g.pressure || 1 - g.escape / 5)
    fill('health', g.hero.hp / 100)
    $('health').classList.toggle('critical', g.hero.hp <= 33)
    const hurt = Math.max(0, action.hitTime - g.time)
    $('wound').style.opacity = String(Math.min(1, hurt * 1.1 + (g.hero.down > 0 ? g.hero.down * 0.77 : 0)))
    show('vehicle', s.driving)
    if (s.driving) {
      show('siren', g.policeCar && g.car.hp > 0)
      $('siren').classList.toggle('on', !!g.siren)
      put('sirenState', g.siren ? 'Siren on' : 'Siren')
      show('model', !g.testDrive || racing || !!g.night.active || !!g.plan.ride)
      put('model', g.vehicleName(g.car))
      put('kmh', String(Math.round(Math.abs(g.speed) * 3.6)))
      this.damage(s.damage, s.integrity)
      const dents = this.silhouette.draw(g.car)
      if (dents !== undefined) $('dents').innerHTML = dents
      put('station', 'R   /   ' + station)
    }
    show('crosshair', aiming && !g.night.result)
    $('crosshair').classList.toggle('confirmed', action.hitConfirm > 0)
    $('crosshair').classList.toggle('charged', action.reload === 0 && action.ammo > 0)
    $('crosshair').style.setProperty('--spread', 0.57 + action.recoil * 0.84 + 'em')
    show('cell', !s.driving && !g.transfer && aiming && !g.night.result)
    if (!$('cell').hidden) {
      put(
        'tool',
        action.info.name +
          (action.reload
            ? action.sidearm === 'bow'
              ? '   /   Next arrow'
              : action.sidearm === 'spray'
                ? '   /   Shaking the can'
                : action.signal
                  ? '   /   Loading'
                  : '   /   Recharging'
            : action.signal && !action.ammo
              ? '   /   Empty'
              : '')
      )
      put('capacity', ' / ' + action.info.cells)
      $('power').style.setProperty('--cells', String(action.info.cells))
      put('ammo', String(action.ammo).padStart(2, '0'))
      fill('power', action.reload ? 1 - action.reload / action.info.recharge : action.ammo / action.info.cells)
    }
    show('repair', g.repair > 0)
    if (g.repair > 0) {
      put(
        'work',
        (g.pocket.hasSpanner ? 'Cheie franceză   /   ' : 'Repairing ') +
          g.carName +
          '   /   ' +
          Math.floor(g.repair * 100) +
          '%'
      )
      fill('tools', g.repair)
    }
    this.controls(g)
    const [speaker, line] = g.dialogue.split('|')
    put('speaker', speakerName(speaker))
    put('line', line || '')
    put('translation', subtitle(g.dialogue))
    show('dialogue', g.lineEnd > g.time && g.winEnd <= g.time && g.tuning < 0)
    const news = this.announcement
    show(
      'news',
      !!news &&
        news.run === g &&
        news.until > g.time &&
        !aiming &&
        g.lineEnd <= g.time &&
        g.tuning < 0 &&
        !g.repair
    )
    const receipt = g.receipt
    const reading =
      !!receipt &&
      g.time < receipt.until &&
      !aiming &&
      !g.hero.fall &&
      (receipt.loose || (!s.driving && !g.transfer && g.window >= 0))
    show('receipt', reading)
    if (reading) $('receipt').classList.toggle('alert', s.stars > 0)
    if (reading && this.ticket !== receipt) {
      this.ticket = receipt
      const { office, id, name, copy, stamp } = receipt.paper
      put('issuer', office)
      put('ticket', id)
      put('form', name)
      bilingual($('fineprint'), copy)
      put('stamp', stamp)
      $('stamp').classList.toggle('approved', ['APROBAT', 'CONFORM', 'CITEȚ'].includes(stamp))
      $('receipt')
        .getAnimations({ subtree: true })
        .forEach((a) => (a.currentTime = 0))
    }
    if (reading)
      put(
        'fileStep',
        receipt.loose
          ? ''
          : g.trackFile
            ? 'Follow the blue route on your map.'
            : fileSteps[s.file] + (s.file === 3 ? '' : '  [M] Map  /  [G] GPS')
      )
    const [key, verb] = g.prompt().split('|')
    // Taking a car remains available with a weapon drawn or the guard up.
    // Dropping this hint left players guessing when the door was in reach.
    const door = key === 'F' || key === 'T'
    const nearDoor = door && (aiming || g.action.fighting || !$('ringCue').hidden || !$('flank').hidden)
    $('prompt').classList.toggle('at-door', nearDoor)
    // F takes any car in reach from the first frame. The opening only mentions one beside Ilie.
    const car = this.opening && key === 'F' ? g.availableCar : null
    const early = !!car && Math.min(...[-1, 1].map((side) => distance(g.hero, doorPoint(car, side)))) > 1.8
    show(
      'prompt',
      (!reading || !!receipt.loose) &&
        !!key &&
        !early &&
        !g.repair &&
        !g.night.result &&
        g.life.queue?.conversation === undefined &&
        (door || (!g.action.fighting && (!aiming || key === 'E')))
    )
    if (key) {
      $('prompt').firstElementChild!.textContent = key
      $('prompt').lastElementChild!.textContent = verb
    }
    const verdict = displayResult && g.pursuitTime < result.seconds + 4.1 && !aiming
    const event = g.night.result
    show('verdict', !!verdict || !!event)
    if (event) {
      $('verdict').classList.toggle('caught', !event.won)
      put('caseFile', event.won ? 'After dark   /   Complete' : 'After dark   /   Try again')
      put('outcome', event.name)
      put('caseTime', event.detail + (g.night.canRetry ? '   /   Enter to replay' : ''))
    } else if (verdict) {
      $('verdict').classList.toggle('caught', !result.escaped)
      put('caseFile', result.escaped ? 'Escaped   /   Miliția' : 'Detained   /   Miliția')
      put('outcome', result.escaped ? 'Dosar clasat' : 'Reținut')
      put('caseTime', (result.record ? 'Personal best   /   ' : '') + result.seconds.toFixed(2) + ' s')
    }
    show('toast', g.time < g.toastEnd && !g.repair && !verdict && !event && !celebrating)
    put('toast', g.toast)
    if (g.time < g.winEnd) put('supply', s.supply === 'block' ? 'Scara B   /   60 °C' : 'București   /   38 °C')
    show('victory', g.flowing && g.time < g.winEnd)
    $('hud').classList.toggle('celebrate', g.time < g.winEnd)
    const tuning = g.tuning >= 0
    const hold = stage === 'hold' && !aiming && !g.hero.down
    const error = tuning ? Math.abs(g.frequency[g.tuning] - g.dial) : g.distance > 55 ? 1 : 0
    this.updateFeed(tuning ? $('previewFeed') : hold ? $('mission') : null, tuning ? g.tuning : 2, g.time, error)
    show('tuner', tuning)
    if (g.tuning >= 0) {
      $('band').classList.toggle('locked', g.inBand)
      put(
        'bandLabel',
        ['01 / 03    ·    Ședința de partid', '02 / 03    ·    Vestiar', '03 / 03    ·    Bazinul de protocol'][
          g.tuning
        ]
      )
      $('band').firstElementChild!.setAttribute('style', 'left:' + g.frequency[g.tuning] * 100 + '%')
      $('band').lastElementChild!.setAttribute('style', 'left:' + g.dial * 100 + '%')
    }
    this.mark(goal, g, camera, onFoot)
    this.clearObjective()
  }
  /** On a small screen a long message drops below the objective instead of running into it. */
  private clearObjective() {
    const toast = $('toast')
    if (toast.hidden) return
    const words = [toast, $('objective'), $('hint')].map((n) => n.dataset.padCopy ?? n.textContent)
    const key = [innerWidth, innerHeight, 'pad' in document.documentElement.dataset, ...words].join('|')
    if (this.placed === key) return
    this.placed = key
    toast.style.top = ''
    const box = $('mission').getBoundingClientRect(),
      at = toast.getBoundingClientRect(),
      gap = at.height / 4
    if (at.left < box.right + gap && at.top < box.bottom + gap) toast.style.top = box.bottom + gap + 'px'
  }
  damage(damage: Damage, integrity: number) {
    fill('carHealth', integrity / 100)
    $('carHealth').classList.toggle('critical', integrity <= 30)
    for (const k of zones) $(k + 'Panel').setAttribute('fill', damageColor(damage[k]))
  }
  controls(g: Simulation) {
    const s = g.state,
      locked = !!document.pointerLockElement,
      pad = 'pad' in document.documentElement.dataset,
      idle = g.transfer || g.tuning >= 0 || g.repair || g.hero.down
    let help = ''
    if (idle) help = ''
    else if (g.life.aquatics.active) {
      const w = g.life.aquatics
      help = '<kbd>C</kbd> View &nbsp; <kbd>X</kbd> Return'
      if (w.trial)
        help += '<br><kbd>R</kbd> Retry &nbsp; <kbd>E</kbd> ' + (w.auto ? 'Steer by hand' : 'Follow buoys')
      else help += ' &nbsp; <kbd>P</kbd> Photo'
    } else if (g.life.mountain.rally) help = '<kbd>T</kbd> Recover +5 s &nbsp; <kbd>X</kbd> End stage'
    else if (g.life.sunday.phase)
      help =
        (g.life.sunday.waiting ? '<kbd>C</kbd> View' : '<kbd>M</kbd> Map') + ' &nbsp; <kbd>X</kbd> End delivery'
    else if (g.life.queue) {
      const q = g.life.queue
      help =
        '<kbd>E</kbd> ' +
        (q.ready ? 'Collect parcel' : q.id === 'ration' ? 'Leave bottles' : 'Leave a bag') +
        ' &nbsp; <kbd>X</kbd> Give up place'
    } else if (g.life.holding?.returning) help = '<kbd>WASD</kbd> Take over'
    else if (g.life.holding)
      help = g.waypoint ? '<kbd>X</kbd> Clear GPS' : '<kbd>E</kbd> Join a queue &nbsp; <kbd>X</kbd> Give up place'
    else if (g.life.plate >= 0) help = '<kbd>E</kbd> Serve &nbsp; <kbd>X</kbd> Set plate down'
    else if (g.night.result) help = g.night.canRetry ? '<kbd>Enter</kbd> Replay &nbsp; <kbd>Esc</kbd> Menu' : ''
    else if (g.plan.retry) help = '<kbd>Enter</kbd> Try again &nbsp; <kbd>Esc</kbd> Menu'
    else if (g.action.signal)
      help = g.action.ammo
        ? '<kbd>' + (locked ? 'LMB' : 'J') + '</kbd> Flare &nbsp; <kbd>RMB</kbd> Aim &nbsp; <kbd>Q</kbd> Stow'
        : 'Flares at Tehnometal &nbsp; <kbd>Q</kbd> Stow'
    else if (g.action.sidearm)
      help =
        '<kbd>' +
        (locked ? 'LMB' : 'J') +
        '</kbd> ' +
        (g.action.sidearm === 'bow'
          ? 'Loose &nbsp; <kbd>RMB</kbd> Full draw'
          : 'Spray &nbsp; <kbd>R</kbd> Shake') +
        ' &nbsp; <kbd>Q</kbd> Stow'
    else if (g.action.wrench)
      help = '<kbd>J</kbd> Swing &nbsp; <kbd>V</kbd> Sweep &nbsp; <kbd>G</kbd> Guard &nbsp; <kbd>1</kbd> Stow'
    else if (g.night.bout || g.action.fighting || (g.night.near === 'fight' && !s.driving && !g.action.aiming)) {
      help =
        '<kbd>J</kbd> Combo &nbsp; <kbd>V</kbd> Heavy' +
        (g.night.bout ? ' &nbsp; ' : '<br>') +
        '<kbd>G</kbd> Guard &nbsp; <kbd>Z</kbd> Dodge'
      if (g.night.bout) help += ' &nbsp; <kbd>X</kbd> Leave'
    } else if (!s.driving && !$('ringCue').hidden) {
      help = '<kbd>Tab</kbd> Face &nbsp; <kbd>J</kbd> Strike<br><kbd>G</kbd> Guard &nbsp; <kbd>Z</kbd> Dodge'
    } else if (g.night.heist && !s.driving)
      help = '<kbd>WASD</kbd> Move &nbsp; <kbd>F</kbd> Take van &nbsp; <kbd>X</kbd> Cancel'
    else if (g.night.circuit || g.night.heist)
      help = '<kbd>W S</kbd> Drive &nbsp; <kbd>A D</kbd> Steer &nbsp; <kbd>X</kbd> Cancel'
    else if (g.plan.ride) help = '<kbd>X</kbd> Abandon run'
    else if (g.plan.tracking && !s.upstairs && !g.action.aiming) help = '<kbd>X</kbd> Clear GPS'
    else if (s.driving) {
      if (s.integrity < 94 && g.car.speed < 1.6) help = '<kbd>T</kbd> Hold to repair'
      else if (Math.abs(g.speed) < 1.8 && !g.onTask)
        help = '<kbd>WASD</kbd> Drive &nbsp; <kbd>F</kbd> Exit &nbsp; <kbd>A D</kbd> + <kbd>F</kbd> Choose side'
      else if (g.testDrive && g.time < 12) help = '<kbd>Space</kbd> Handbrake'
    } else if (g.action.aiming) {
      help = '<kbd>' + (locked ? 'LMB' : 'J') + '</kbd> Shoot &nbsp; <kbd>R</kbd> Recharge'
      if (g.night.gallery) help += '<br>' + (locked ? 'Mouse' : 'Arrows') + ' to aim &nbsp; <kbd>X</kbd> Leave'
      else if (g.action.tool) help += '<br><kbd>Q</kbd> Stow'
    } else if (g.nearCar && s.integrity < 100) help = '<kbd>T</kbd> Hold to repair'
    else if (g.life.currentLot || g.life.quick)
      help =
        '<kbd>WASD</kbd> Move &nbsp; <kbd>C</kbd> View &nbsp; <kbd>I</kbd> Bag &nbsp; <kbd>B</kbd> Bus &nbsp; <kbd>M</kbd> Map'
    else if (this.opening)
      help =
        '<kbd>WASD</kbd> Move' +
        (locked ? ' &nbsp; <kbd>Mouse</kbd> Look' : g.dragMode ? ' &nbsp; Drag to look' : '')
    else if (s.stage === 'brief' || g.time - (this.settled.get(g) ?? 0) < 20) {
      help = '<kbd>WASD</kbd> Move &nbsp; <kbd>Shift</kbd> Sprint<br><kbd>Space</kbd> Jump &nbsp; '
      help += locked ? '<kbd>LMB</kbd> Strike &nbsp; <kbd>RMB</kbd> Aim' : g.dragMode ? 'Drag to look' : lookAround
      help += '<br><kbd>C</kbd> View &nbsp; <kbd>L</kbd> ' + (g.strolling ? 'Jog' : 'Walk')
      if (!locked) help += ' &nbsp; <kbd>Q</kbd> Draw'
    } else if (!s.upstairs && !g.nearCar && distance(g.player, s.car) > 22)
      help = '<kbd>T</kbd> Call ' + (g.testDrive || s.hired || s.prize ? 'vehicle' : 'Dacia')
    // The mouse is still free after resuming from the keyboard, or when the browser refused to capture it.
    if (!locked && !g.dragMode && !s.driving && !pad && !idle && !help.includes(lookAround))
      help = lookAround + (help && '<br>' + help)
    if (help !== this.lastHelp) {
      this.lastHelp = help
      $('help').innerHTML = help
    }
  }
  mark(goal: Point | null, g: Simulation, camera: T.PerspectiveCamera, path?: Point[]) {
    const fruit = $('oranges')
    const stand = g.life.fruitLead
    fruit.hidden = !stand || distance(g.player, stand) < 3.65 || g.action.aiming
    if (!fruit.hidden && stand) {
      const v = new T.Vector3(stand.x, 2.38, stand.z).project(camera)
      const side = v.z > 1 ? (v.x > 0 ? -1 : 1) : v.x
      const edge = Math.abs(side) > 0.84 || (Math.abs(side) > 0.64 && camera.aspect < 1)
      fruit.style.left = edge ? '' : 50 + side * 50 + '%'
      fruit.style.top = edge ? '40%' : clamp(50 - v.y * 50, 36, 55) + '%'
      fruit.classList.toggle('left', edge && side < 0)
      fruit.classList.toggle('right', edge && side > 0)
      fruit.lastElementChild!.textContent = Math.round(distance(g.player, stand)) + ' m'
    }
    const m = $('marker')
    const turn = path && path.length > 2
    m.hidden =
      g.state.upstairs || !goal || g.tuning >= 0 || (!turn && distance(g.player, goal) < 2.4) || g.action.aiming
    if (m.hidden || !goal) return
    const d = path ? pathLength(path) : distance(g.player, goal)
    const next = turn ? path[1] : goal
    const y = groundY(next) + (turn ? 1.12 : 2.48)
    const v = new T.Vector3(next.x, y + Math.sin(g.time * 3) * 0.075, next.z).project(camera)
    const x = v.z > 1 ? (v.x > 0 ? 4 : 96) : clamp(50 + v.x * 50, 4, 96)
    const pickup = goal === g.pickup
    m.style.left = x + '%'
    m.style.top = (v.z > 1 ? 55 : clamp(50 - v.y * 50, 24, 70)) + '%'
    m.classList.toggle('left', x === 4)
    m.classList.toggle('right', x === 96)
    m.style.color = g.pin || pickup ? 'var(--cyan)' : 'var(--gold)'
    m.firstElementChild!.textContent = (pickup ? 'F · ' : '') + Math.round(d) + ' m'
  }
}

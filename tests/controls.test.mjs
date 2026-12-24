import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { bindControls, typed } from '../src/controls.ts'
import { mouseActivation } from '../src/mouse.ts'
import { cellSize } from '../src/action.ts'
import { rendezvous } from '../src/plan/districts.ts'

test('The typewriter follows the letter, or the position where the layout has no such letter', () => {
  for (const [key, code, types] of [
    ['a', 'KeyQ', 'KeyA'],
    ['Z', 'KeyY', 'KeyZ'],
    ['ș', 'Semicolon', 'KeyS'],
    ['Ă', 'BracketLeft', 'KeyA'],
    ['ф', 'KeyA', 'KeyA'],
    ['й', 'KeyQ', 'KeyQ'],
    ['α', 'KeyA', 'KeyA'],
    ['Enter', 'Enter', 'Enter'],
    ['Dead', 'Quote', 'Quote'],
    [' ', 'Space', 'Space'],
  ])
    assert.equal(typed({ key }, code), types, key)
})

const send = (to, type, detail = {}) =>
  to.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), detail))
function session(t, support = 'capture') {
  const world = new EventTarget(),
    map = new EventTarget()
  const doc = new EventTarget(),
    win = new EventTarget()
  Object.assign(globalThis, { document: doc, window: win })
  t.after(() => {
    delete globalThis.document
    delete globalThis.window
  })
  doc.querySelector = () => map
  if (support === 'capture' || support === 'launch')
    world.requestPointerLock = () => {
      doc.pointerLockElement = world
      send(doc, 'pointerlockchange')
    }
  if (support === 'reject')
    world.requestPointerLock = () => {
      throw Error('Lock requires permission')
    }
  doc.exitPointerLock = () => {
    doc.pointerLockElement = null
    send(doc, 'pointerlockchange')
  }
  const sounds = [],
    saves = []
  const g = new Simulation(
    [],
    () => {},
    (s) => saves.push(s)
  )
  g.load(null)
  const game = {
    view: { renderer: { domElement: world } },
    keys: new Set(),
    sim: g,
    hud: { map: false },
    establishing: 0,
    photo: false,
    club: { album: false },
    paused: false,
    driverView: false,
    pause: () => {
      game.paused = true
      game.release()
    },
    endIntro: () => (game.establishing = 0),
    drawHud: () => {},
    changeView: () => (game.driverView = !game.driverView),
    togglePhoto: () => {
      game.photo = !game.photo
    },
    audio: { cue: (...args) => sounds.push(args), update: () => {} },
  }
  if (support === 'launch') world.requestPointerLock()
  game.release = bindControls(game)
  const button = (b) => send(world, 'mousedown', { button: b })
  const up = (b) => send(win, 'mouseup', { button: b })
  const move = (movementX = 20, movementY = 15) => send(doc, 'mousemove', { movementX, movementY })
  const down = (code, repeat = false) => send(win, 'keydown', { code, repeat })
  const release = (code) => send(win, 'keyup', { code })
  const step = (n) => {
    for (let i = 0; i < n; i++) g.step(game.keys, 1 / 60)
  }
  return { world, doc, win, game, g, saves, sounds, button, up, move, down, release, step }
}

test('A hidden map cannot replace a GPS point while a tape is playing', (t) => {
  const { doc, game, g } = session(t)
  const map = doc.querySelector('#cityMap')
  game.hud.map = true
  const pin = { x: 23, z: 89 }
  g.waypoint = pin
  for (const [width, height] of [
    [0, 0],
    [0, 400],
    [600, 0],
  ]) {
    map.getBoundingClientRect = () => ({ left: 0, top: 0, width, height })
    map.onclick({ clientX: 0, clientY: 0 })
    assert.equal(g.waypoint, pin)
  }
})

test('F exits on the requested side with arrows or WASD, falling back when that door is blocked', (t) => {
  const { g, down, release, step } = session(t)
  for (const [key, side] of [
    ['ArrowRight', 1],
    ['KeyD', 1],
    ['ArrowLeft', -1],
    ['KeyA', -1],
  ]) {
    g.driveFromGarage(7)
    down(key)
    down('KeyF')
    release('KeyF')
    release(key)
    assert.equal(g.transfer?.side, side)
    step(74)
    assert.ok(!g.state.driving && (g.hero.x - g.car.x) * side > 1)
    down('KeyF')
    release('KeyF')
    assert.equal(g.transfer?.side, side)
    step(80)
    assert.ok(g.state.driving)
  }
  g.space.wall({ x: g.car.x + 1.3, z: g.car.z, w: 0.3, d: 0.4 })
  down('ArrowRight')
  down('KeyF')
  assert.equal(g.transfer?.side, -1)
})

test('Capture click never attacks, raw motion pans after release, and Escape drops all held keys', (t) => {
  const { world, doc, game, g, button, up, move, down, step } = session(t)
  const before = g.viewYaw,
    initial = g.pitch
  move()
  assert.equal(g.viewYaw, before)
  button(0)
  assert.equal(doc.pointerLockElement, world)
  up(0)
  move(90, -10)
  assert.ok(g.viewYaw < before && g.pitch < initial)
  assert.ok(!g.action.firing && !g.action.punch)
  button(2)
  button(0)
  step(1)
  assert.equal(g.action.ammo, cellSize - 1)
  assert.ok(g.events.some((event) => event.type === 'beam'))
  up(2)
  step(16)
  assert.equal(g.action.punch, 0)
  assert.equal(g.action.ammo, cellSize - 1)
  down('KeyW')
  doc.exitPointerLock()
  assert.ok(game.paused && !game.keys.size && !g.action.firing)
})

test('Menu capture recognises plain mouse clicks without taking the cursor for touch, keys or gamepads', () => {
  const click = { isTrusted: true, detail: 1 }
  assert.ok(mouseActivation(click, 'mouse'))
  assert.ok(mouseActivation({ ...click, pointerType: 'mouse' }, ''))
  for (const kind of ['touch', 'pen']) {
    assert.ok(!mouseActivation(click, kind))
    assert.ok(!mouseActivation({ ...click, pointerType: kind }, 'mouse'))
  }
  assert.ok(!mouseActivation({ ...click, detail: 0 }, 'mouse'))
  assert.ok(!mouseActivation({ ...click, isTrusted: false }, 'mouse'))
})

test('A mouse launch keeps its lock through loading, consumes the intro click and pauses on browser Escape', (t) => {
  const { world, doc, game, g, button, up, move, down, step } = session(t, 'launch')
  game.establishing = 4
  const yaw = g.viewYaw
  button(0)
  step(1)
  assert.equal(game.establishing, 0)
  assert.ok(!g.action.firing && !g.action.punch)
  up(0)
  move()
  assert.notEqual(g.viewYaw, yaw)
  assert.equal(doc.pointerLockElement, world)
  down('KeyW')
  doc.exitPointerLock()
  assert.ok(game.paused && !game.keys.size)
})

test('Map and bag restore a captured camera on foot and in a car, without capturing keyboard-only play', (t) => {
  const { world, doc, game, g, button, up, move, down } = session(t)
  down('KeyM')
  down('KeyM')
  assert.ok(!doc.pointerLockElement)
  button(0)
  up(0)
  for (const [open, close] of [
    ['KeyI', 'Escape'],
    ['KeyM', 'Escape'],
    ['KeyM', 'KeyM'],
  ]) {
    if (close === 'KeyM') g.driveFromGarage(7)
    down(open)
    assert.ok(game.hud.map || g.life.panel)
    assert.equal(doc.pointerLockElement, null)
    const yaw = g.viewYaw
    move()
    assert.equal(g.viewYaw, yaw)
    down(close)
    assert.ok(!game.hud.map && !g.life.panel && !game.paused)
    assert.equal(doc.pointerLockElement, world)
    move()
    assert.notEqual(g.viewYaw, yaw)
    assert.ok(!g.action.firing && !g.action.punch)
  }
})

test('Leaving the atlas for a bus ride keeps the mouse captured but the camera still until arrival', (t) => {
  const { world, doc, game, g, move, down, step } = session(t, 'launch')
  game.hud.book = {
    key: () => g.life.travel('line'),
    close() {},
  }
  down('KeyM')
  down('Enter')
  assert.ok(!game.hud.map && g.life.moving)
  assert.equal(doc.pointerLockElement, world)
  const yaw = g.viewYaw
  move()
  assert.equal(g.viewYaw, yaw)
  step(190)
  assert.ok(!g.life.moving)
  const arrival = g.viewYaw
  move()
  assert.notEqual(g.viewYaw, arrival)
})

test('The photo album lends the cursor to its controls until returning to the viewfinder', (t) => {
  const { world, doc, game, g, button, up, move, down } = session(t, 'launch')
  game.club.key = (k) => (game.club.album = k === 'KeyI')
  down('KeyP')
  down('KeyI')
  assert.ok(game.photo && game.club.album)
  const yaw = g.viewYaw
  button(0)
  up(0)
  move()
  assert.equal(doc.pointerLockElement, null)
  assert.equal(g.viewYaw, yaw)
  down('Escape')
  assert.ok(game.photo && !game.club.album)
  assert.equal(doc.pointerLockElement, world)
  move()
  assert.notEqual(g.viewYaw, yaw)
})

test('A rejected browser request can be retried by the next click without attacking', async (t) => {
  const { world, doc, game, g, button, up, move, step } = session(t)
  const capture = world.requestPointerLock
  world.requestPointerLock = () => Promise.reject(new Error('Temporarily denied'))
  button(0)
  up(0)
  await Promise.resolve()
  assert.ok(g.dragMode && !game.paused)
  assert.ok(g.toastEnd > g.time)
  world.requestPointerLock = capture
  button(0)
  up(0)
  const yaw = g.viewYaw
  move()
  step(1)
  assert.equal(doc.pointerLockElement, world)
  assert.notEqual(g.viewYaw, yaw)
  assert.ok(g.toastEnd <= g.time)
  assert.ok(!g.dragMode && !g.action.firing && !g.action.punch)
})

test('Touch compatibility clicks never lock the cursor or attack, and the next mouse click still works', (t) => {
  const { world, doc, g, button, up, step } = session(t)
  for (const pointerType of ['touch', 'pen', 'mouse']) {
    send(world, 'pointerdown', { button: 0, pointerType })
    button(0)
    up(0)
    step(1)
    assert.equal(doc.pointerLockElement === world, pointerType === 'mouse')
    assert.ok(!g.action.firing && !g.action.punch)
  }
})

test('Enter can retry the original chase for twelve seconds without replacing the story or the pointer', (t) => {
  const { game, g, button, world, doc, down, saves } = session(t)
  const calls = []
  game.testDrive = (...args) => calls.push(args)
  game.resume = (reset) => assert.equal(reset, false)
  down('Enter')
  button(0)
  g.driveFromGarage(15, 'Pursuit')
  down('ArrowUp')
  g.step(game.keys, 1 / 60)
  down('Enter')
  assert.deepEqual(calls, [])
  g.time += 14.62
  g.chaseResult = { escaped: false, seconds: g.pursuitTime }
  g.state.style = 3
  down('Enter', true)
  down('KeyM')
  down('Enter')
  assert.deepEqual(calls, [])
  down('KeyM')
  button(0)
  down('ArrowLeft')
  down('Enter')
  assert.deepEqual(calls, [[15, 'Pursuit', false]])
  assert.equal(game.keys.size, 0)
  assert.equal(doc.pointerLockElement, world)
  g.time += 12.01
  down('Enter')
  assert.equal(calls.length, 1)
  assert.equal(saves.length, 0)
})

test('Map, photo, blur and lost visibility reset held input without accidentally resuming', (t) => {
  const { doc, win, game, g, button, up, down } = session(t)
  button(0)
  up(0)
  down('KeyW')
  down('KeyM')
  assert.ok(game.hud.map && !game.keys.size && !game.paused)
  assert.equal(doc.pointerLockElement, null)
  down('KeyF')
  down('Space')
  assert.ok(!g.action.airborne && !g.transfer)
  down('Escape')
  assert.ok(!game.hud.map && !game.paused)
  down('KeyP')
  button(0)
  up(0)
  assert.ok(game.photo)
  doc.exitPointerLock()
  assert.ok(!game.paused && !game.photo)
  down('KeyW')
  down('KeyJ')
  send(win, 'blur')
  assert.ok(!game.keys.size && !g.action.firing)
  doc.hidden = true
  send(doc, 'visibilitychange')
  assert.ok(game.paused)
})

test('A pending camera request cannot steal the cursor from a puzzle that just opened', (t) => {
  const { world, doc, game, g, button, down } = session(t)
  const start = rendezvous('power')
  Object.assign(g.state.hero, start.hero)
  g.hero.place(g.state.hero)
  const capture = world.requestPointerLock
  world.requestPointerLock = () => {}
  button(0)
  down('KeyE')
  assert.equal(g.plan.panel?.kind, 'power')
  capture()
  assert.equal(doc.pointerLockElement, null)
  assert.equal(game.paused, false)
  down('ArrowRight')
  down('Space')
  assert.equal(g.plan.panel.board.moves, 1)
  assert.equal(g.plan.panel.board.selected, 5)
  assert(!game.keys.size)
})

test('A silent pointer lock supports the first drag and can recapture after pause', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { world, doc, g, game, button, up, move } = session(t)
  const capture = world.requestPointerLock
  let attempts = 0
  world.requestPointerLock = () => {
    attempts++
  }
  const initial = g.viewYaw
  button(0)
  move()
  up(0)
  assert.notEqual(g.viewYaw, initial)
  t.mock.timers.tick(1001)
  assert.ok(g.dragMode && !g.action.firing && !g.action.punch)
  button(2)
  assert.ok(g.action.holdAim)
  up(2)
  assert.equal(attempts, 1)
  game.pause()
  game.paused = false
  world.requestPointerLock = capture
  button(0)
  up(0)
  assert.equal(doc.pointerLockElement, world)
  assert.equal(g.dragMode, false)
})

for (const policy of ['unsupported', 'reject'])
  test('Locked pointer ' + policy + ' permits drag and keyboard actions', (t) => {
    const { g, button, up, move, down, step } = session(t, policy)
    if (policy === 'reject') {
      button(0)
      up(0)
    }
    assert.equal(g.dragMode, true)
    const yaw = g.viewYaw
    button(0)
    move()
    up(0)
    assert.notEqual(g.viewYaw, yaw)
    const held = g.viewYaw
    move()
    assert.equal(g.viewYaw, held)
    down('KeyQ')
    down('KeyJ')
    step(1)
    assert.equal(g.action.ammo, cellSize - 1)
  })

test('Skipping the closing broadcast consumes the key or mouse press before returning control', (t) => {
  const { g, game, down, release, step, button, up, doc, world } = session(t)
  let skips = 0
  game.skipCredits = () => {
    game.transmission = undefined
    skips++
  }
  for (const key of ['Space', 'KeyJ', 'KeyM', 'Escape', 'Tab']) {
    game.transmission = { ending: true }
    assert.equal(down(key), false)
    step(1)
    release(key)
    assert.ok(!game.paused && !game.hud.map && !g.action.airborne && !g.action.firing && !g.hero.punch)
  }
  assert.equal(skips, 5)
  button(0)
  up(0)
  assert.equal(doc.pointerLockElement, world)
  game.transmission = { ending: true }
  button(0)
  step(1)
  up(0)
  assert.equal(skips, 6)
  assert.ok(!g.action.firing && !g.hero.punch)
  down('Space')
  step(2)
  assert.ok(g.action.airborne)
})

test('Jump, held movement after skipping, arrow driving and the truck horn use live bindings', (t) => {
  const { g, game, down, release, step, sounds } = session(t)
  game.establishing = 4.8
  const start = g.player.z
  down('KeyW')
  step(22)
  release('KeyW')
  assert.equal(game.establishing, 0)
  assert.ok(g.hero.z < start - 1)
  assert.equal(down('Space'), false)
  step(12)
  assert.ok(g.hero.lift > 0.55)
  release('Space')
  step(55)
  g.driveFromGarage(9)
  down('KeyC')
  down('KeyC', true)
  assert.equal(game.driverView, true)
  down('KeyH')
  assert.deepEqual(sounds.at(-1), ['horn', 9])
  assert.equal(down('ArrowUp'), false)
  step(370)
  release('ArrowUp')
  assert.ok(g.speed > 5.9)
  down('KeyF')
  assert.equal(g.transfer, null)
  down('Space')
  step(200)
  assert.ok(g.speed < 0.5 && !g.action.airborne)
})

test('Only active campaign pages may create a checkpoint on pagehide', (t) => {
  const { g, game, win, saves } = session(t)
  game.paused = true
  send(win, 'pagehide')
  assert.equal(saves.length, 0)
  game.paused = false
  send(win, 'pagehide')
  assert.equal(saves.length, 1)
  g.driveFromGarage(10)
  send(win, 'pagehide')
  assert.equal(saves.length, 1)
})
test('A held key without a physical code drives and releases cleanly', (t) => {
  const { g, game, win, step } = session(t)
  const down = (key) => send(win, 'keydown', { code: '', key })
  const up = (key) => send(win, 'keyup', { code: '', key })
  down('Shift')
  down('W')
  assert.deepEqual([...game.keys], ['ShiftLeft', 'KeyW'])
  up('Shift')
  up('w')
  down('q')
  up('q')
  assert.ok(g.action.tool)
  down('J')
  step(1)
  assert.ok(g.action.firing)
  up('j')
  assert.ok(!g.action.firing)
  g.driveFromGarage(10)
  assert.equal(down('ArrowUp'), false)
  step(330)
  up('ArrowUp')
  assert.ok(g.speed > 5)
  assert.equal(game.keys.size, 0)
})

test('Projector controls do not move the player or trigger combat and release on a walk input', (t) => {
  const { g, down, button, move, release, step } = session(t)
  const c = g.plan.cinema
  g.plan.archive.discover('vhs-1')
  c.pin(1)
  const at = { ...g.goal, yaw: 0 }
  g.hero.place(at)
  Object.assign(g.state.hero, at)
  down('KeyE')
  assert(c.tuning)
  const before = g.viewYaw
  button(0)
  move(80, 40)
  down('KeyJ')
  down('Space')
  for (let i = 0; i < 4; i++) down('ArrowRight')
  step(121)
  assert(c.watching && !c.tuning)
  assert.equal(g.viewYaw, before)
  assert.equal(g.hero.x, at.x)
  assert(!g.action.airborne && !g.action.punch && !g.action.firing)
  down('KeyW')
  step(12)
  release('KeyW')
  assert(!c.watching)
  assert(g.hero.z < at.z)
})

test('Tab-focused map buttons keep native activation while unfocused Enter runs the current map action', (t) => {
  const { game, doc, down } = session(t)
  game.hud.map = true
  let orders = 0
  game.hud.book = {
    key() {
      orders++
      return false
    },
  }
  doc.activeElement = {
    matches: (selector) => selector === '#hud button',
    blur() {
      doc.activeElement = undefined
    },
  }
  for (const key of ['Enter', 'NumpadEnter', 'Space']) assert.ok(down(key))
  assert.equal(orders, 0)
  assert.ok(!down('Enter', true))
  assert.equal(orders, 0)
  down('KeyE')
  assert.equal(orders, 1)
  down('ArrowRight')
  assert.equal(doc.activeElement, undefined)
  down('Enter')
  assert.equal(orders, 3)
})

test('E cannot accidentally start a police car takeover from the opening street', (t) => {
  const { g, step, down, release } = session(t)
  step(240)
  assert.match(g.prompt(), /^F\|Take Miliția cruiser/)
  down('KeyE')
  step(6)
  release('KeyE')
  assert.ok(!g.transfer && !g.state.stars)
  down('KeyF')
  step(192)
  assert.ok(g.policeCar && g.state.driving)
})

test('Digit 5 and Numpad 5 equip an earned spanner, Q stows it, and an empty slot gives directions', (t) => {
  const { g, down, release } = session(t)
  down('Digit5')
  release('Digit5')
  assert.match(g.toast, /Tehnometal/)
  assert.equal(g.action.slot, 0)
  assert.ok(g.pocket.work('Press', 98, true))
  for (const key of ['Digit5', 'Numpad5']) {
    down(key)
    release(key)
    assert.ok(g.action.wrench)
    down('KeyQ')
    release('KeyQ')
    assert.equal(g.action.slot, 0)
  }
})

test('L changes walking pace on foot and never conflicts with the L map tab or driving', (t) => {
  const { g, game, down, release, step } = session(t)
  down('KeyL')
  down('KeyL', true)
  assert.ok(g.strolling)
  assert.ok(!game.keys.has('KeyL'))
  release('KeyL')
  game.hud.map = true
  down('KeyL')
  assert.ok(g.strolling)
  game.hud.map = false
  g.state.driving = true
  down('KeyL')
  assert.ok(g.strolling)
  release('KeyL')
  g.state.driving = false
  down('KeyL')
  assert.ok(!g.strolling)
  step(3)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { bindControls } from '../src/controls.ts'
import { cellSize } from '../src/action.ts'
import { rendezvous } from '../src/plan/districts.ts'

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
  if (support === 'capture')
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
    sensitivity: 1,
    hud: { map: false },
    establishing: 0,
    photo: false,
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
  step(80)
  release('ArrowUp')
  assert.ok(g.speed > 5.9)
  down('KeyF')
  assert.equal(g.transfer, null)
  down('Space')
  step(58)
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
  step(75)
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

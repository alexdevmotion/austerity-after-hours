import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera } from 'three'
import { houseWalls } from '../../src/obstacles.ts'
import { Footwork } from '../../src/models/footwork.ts'
import { PedestrianCamera, atEyeLevel } from '../../src/render/on-foot.ts'
import { Simulation } from '../../src/simulation.ts'
import { venues } from '../../src/night/venues.ts'
import { distance } from '../../src/world.ts'

const [file, ...flags] = process.argv.slice(2)
assert(file, 'Pass exported city.solids as described in docs/city.md')
const city = JSON.parse(readFileSync(file, 'utf8'))
assert(Array.isArray(city) && city.length)
const solids = [...city, ...houseWalls]
const idle = new Set()
function start(name, firstPerson) {
  const events = [],
    earned = new Set()
  const g = new Simulation(
    solids,
    (event) => events.push(event),
    () => {},
    true
  )
  g.onFeat = (id) => earned.add(id)
  g.driveFromGarage(venues[name].style, 'Night', name)
  g.firstPerson = firstPerson
  const eyes = new PedestrianCamera()
  const gait = new Footwork()
  const camera = new PerspectiveCamera(56, 16 / 9, 0.065, 550)
  function tick() {
    g.step(idle, 1 / 60)
    if (firstPerson && g.night.active) {
      assert.ok(atEyeLevel(g))
      gait.update(g.time, g.hero.speed, g.hero.yaw, g.action.fighting, 1)
      eyes.update(camera, g, gait)
      assert.ok(camera.matrixWorldInverse.elements.every(Number.isFinite))
      assert.equal(camera.position.y, g.action.camera.y)
    }
    g.events.length = 0
  }
  for (let i = 0; i < 6; i++) tick()
  assert.match(g.prompt(), /^E\|/)
  g.interact()
  assert.equal(g.night.active, name)
  return { g, tick, events, earned }
}

function boxing(plan, firstPerson) {
  const { g, tick, earned } = start('fight', firstPerson),
    b = g.night.bout,
    a = g.action
  const rounds = [],
    moves = {},
    hero = g.hero
  let guard = false,
    prev,
    health = 100,
    taken = 0
  const trace = (...args) => {
    if (flags.includes('--trace')) console.log(g.time.toFixed(2), ...args)
  }
  if (plan === 'held') a.press()
  for (let i = 0; i < 60 * 90 && g.night.bout; i++) {
    const r = b.round,
      opp = b.opponent,
      hand = opp.punch
    if (!rounds[r]) rounds.push([b.rival.name, g.time.toFixed(1), hero.hp])
    if (b.live) {
      const windup = hand * b.swingTime
      if (plan === 'heavy' && !a.punch && g.time >= a.nextSwing) a.attack(true)
      if (plan === 'box') {
        if (a.riposte) {
          a.block(false)
          guard = false
          a.attack(true)
        } else if (!guard && hand && windup > (b.heavy ? 0.3 : 0.145) && !a.punch) {
          a.block(true)
          guard = true
        } else if (guard && !hand) {
          a.block(false)
          guard = false
        } else if (!guard && !a.punch && g.time >= a.nextSwing) {
          const range = distance(hero, opp)
          if (r === 0 && range < 2.1) a.attack()
          else if (!hand && b.guard > 0.6 && range < 2.2) a.attack(!b.brace)
        }
      }
    }
    tick()
    if (health > hero.hp) {
      taken += health - hero.hp
      trace('hurt', hero.hp)
    }
    health = hero.hp
    if (a.feedback && a.feedback !== prev) {
      prev = a.feedback
      moves[prev.result] = 1 + (moves[prev.result] || 0)
      trace(rounds[r][0], prev.result, opp.hp, distance(hero, opp).toFixed(2))
    }
    assert.equal(g.state.stars, 0)
  }
  const won = g.night.result?.won
  console.log({
    plan,
    firstPerson,
    rounds,
    moves,
    taken,
    won,
    seconds: g.time.toFixed(2),
    lei: g.pocket.lei,
    earned: [...earned],
  })
  if (flags.includes('--probe')) return
  assert.ok(g.night.result, 'The bout must reach a decision')
  assert.equal(won, plan === 'box')
  assert.equal(g.hero.hp, 100, 'health restored')
  assert.equal(g.pocket.lei, 75 + (won ? 125 : 0))
  assert.equal(g.night.canRetry, true)
  assert.equal(b.opponent.active, false)
  if (won) {
    assert.ok(earned.has('contender') && earned.has('parry'))
    assert.ok(moves['Guard break'])
  }
}

function gallery(firstPerson) {
  const { g, tick, earned } = start('gallery', firstPerson),
    wall = g.night.gallery
  const shots = [0, 0, 0]
  let timer = 0,
    track = -1
  for (let i = 0; i < 60 * 60 && g.night.gallery; i++) {
    const next = wall.targets.find((t) => !t.lit)
    if (track !== wall.wave) {
      track = wall.wave
      g.action.equip(track + 1)
      timer = 12
    }
    if (next) {
      const eye = g.action.camera ?? { x: g.hero.x, y: g.hero.lift + 1.43, z: g.hero.z }
      g.viewYaw = Math.atan2(eye.x - next.x, eye.z - next.z)
      g.pitch = Math.atan2(eye.y - next.y, distance(eye, next))
      if (--timer <= 0 && g.time >= g.action.nextShot && !g.action.reload) {
        g.action.press()
        g.action.firing = false
        shots[track]++
        timer = 19
      }
    }
    tick()
    assert.equal(g.state.stars, 0)
  }
  console.log({
    name: 'gallery',
    firstPerson,
    shots,
    lamps: wall.count,
    seconds: g.time.toFixed(2),
    lei: g.pocket.lei,
    earned: [...earned],
  })
  assert.equal(wall.count, 15)
  assert.equal(g.pocket.lei, 147)
  assert.ok(g.night.result?.won && g.night.canRetry)
  assert.equal(shots[0], 3)
  assert.ok(shots[1] < 5 && shots[2] < 7)
  for (const id of ['pulse', 'scatter', 'arc']) assert.ok(earned.has(id))
}

for (const plan of ['idle', 'held', 'heavy', 'box', 'gallery']) {
  if (flags.some((f) => !f.startsWith('--')) && !flags.includes(plan)) continue
  const views = plan === 'gallery' || plan === 'box' ? [false, true] : [false]
  for (const firstPerson of views) {
    if (plan === 'gallery') gallery(firstPerson)
    else boxing(plan, firstPerson)
  }
}

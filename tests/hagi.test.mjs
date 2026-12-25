import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { Dacia1310 } from '../src/fleet.ts'
import { advance, Ball, board, gravity, half, height, mass, radius, tube } from '../src/legends/hagi/ball.ts'
import { Attempt } from '../src/legends/hagi/attempt.ts'
import { Keeper, span, stretch } from '../src/legends/hagi/keeper.ts'
import { Kickabout, toStreet } from '../src/legends/hagi/kickabout.ts'
import { lines, Voice } from '../src/legends/hagi/lines.ts'
import { goal, hagiStart, hagiStations, northGoal, pitch } from '../src/legends/hagi/places.ts'
import { lobBalls, lobSpot, pathMax, Round, spots, worth } from '../src/legends/hagi/round.ts'
import { crossing, meter, meterTime, release, solve, solveLob, strike, sweet } from '../src/legends/hagi/strike.ts'
import { distance } from '../src/world.ts'
import { inEnglish } from '../src/audio/english.ts'
import { Buttons } from '../src/controller/pad.ts'

const dt = 1 / 60
const none = new Set()
const rest = { x: 0, y: 0, bend: 0, loft: 0 }
const straight = { bend: 0, loft: 0 }
const shot = (x, z, l, shape = straight, seam = 0) => {
  const b = new Ball()
  b.place(x, z)
  strike(b, l, shape, seam)
  return b
}
const at = { x: 0, y: 0, z: 0, t: 0 }

test('A struck ball bends towards the side it is asked to and the mirror kick mirrors it', () => {
  const l = { yaw: 0, pitch: 0.3, speed: 25 }
  const drift = (shape) => crossing(shot(0, -24, l), l, shape, at).x
  // The kicker looks along +Z, so his right is −X.
  assert.ok(drift({ bend: 1, loft: 0 }) < -1.6)
  assert.ok(drift({ bend: 1, loft: 0 }) > -4.5)
  assert.equal(Math.abs(drift(straight)) < 1e-9, true)
  assert.ok(Math.abs(drift({ bend: 1, loft: 0 }) + drift({ bend: -1, loft: 0 })) < 1e-9)
  const rise = (loft) => crossing(shot(0, -24, l), l, { bend: 0, loft }, at).y
  assert.ok(rise(1) < rise(0) - 0.8, 'topspin dips')
  assert.ok(rise(-1) > rise(0), 'a driven ball holds its line')
})

test('A ball in the air never gains energy and slows like a football', () => {
  for (const shape of [straight, { bend: 1, loft: 0 }, { bend: -0.8, loft: 1 }, { bend: 0.4, loft: -1 }]) {
    const b = shot(3, -30, { yaw: -0.1, pitch: 0.3, speed: 34 }, shape, 2.3)
    b.frame = false
    let before = b.energy
    for (let i = 0; i < 600; i++) {
      advance(b, dt)
      assert.ok(b.energy <= before + 1e-7, `energy at ${i}`)
      before = b.energy
    }
    assert.ok(b.speed < 6 && b.y >= radius - 1e-9)
  }
  // Rough figures from the wind tunnel: 25 m/s loses a fifth over 20 m.
  const b = shot(0, -40, { yaw: 0, pitch: 0.24, speed: 25 })
  while (b.z < -20) advance(b, dt)
  assert.ok(b.speed > 19 && b.speed < 22, String(b.speed))
  assert.ok(Math.abs(b.energy - mass * (0.5 * b.speed ** 2 + gravity * b.y)) < 25)
})

test('Woodwork, net and board stop a ball at any speed the boot can give it', () => {
  const near = 0.12
  for (const speed of [18, 30, 44])
    for (let i = 0; i < 90; i++) {
      // Fan across the post, the bar and the angle between them.
      const upright = i % 3 !== 0
      const off = ((i / 90) * 2 - 1) * 0.13
      const x = upright ? half + tube + off : ((i % 7) - 3) * 0.9,
        y = upright ? 0.3 + (i % 9) * 0.22 : height + tube + off
      const b = new Ball()
      b.place(x, -near * 6, y)
      b.vz = speed
      for (let n = 0; n < 60 && b.z > -8; n++) advance(b, dt)
      const hit = b.hits.some((h) => h.kind === (upright ? 'post' : 'bar'))
      assert.ok(hit, `${speed} m/s at ${off.toFixed(3)} from the ${upright ? 'post' : 'bar'}`)
    }
  for (const speed of [15, 28, 44])
    for (const x of [-3.4, -1, 0, 2.2, 3.5])
      for (const y of [0.2, 1.1, 2.25]) {
        const b = new Ball()
        b.place(x, -1, y)
        b.vz = speed
        b.vx = x * 0.4
        let deep = 0
        for (let n = 0; n < 150; n++) {
          advance(b, dt)
          deep = Math.max(deep, b.z)
        }
        assert.ok(b.scored, `${speed} ${x} ${y}`)
        assert.ok(deep < 3.6, `net gave ${deep}`)
        assert.ok(Math.abs(b.x) < half + 1 && b.z > 0, 'it stays in the net')
      }
  const wide = new Ball()
  wide.place(half + 2, -1, 0.4)
  wide.vz = 44
  for (let n = 0; n < 60; n++) {
    advance(wide, dt)
    assert.ok(wide.z < board.z)
  }
  assert.equal(wide.scored, false)
})

test('The side netting is not a goal', () => {
  const b = new Ball()
  b.place(half + 1.6, 0.2, 0.7)
  b.vx = -14
  b.vz = 6
  for (let n = 0; n < 120; n++) advance(b, dt)
  assert.equal(b.scored, false)
  assert.ok(b.x > half - 0.4)
})

test('The solver finds the mark, and the meter decides what comes of it', () => {
  for (const s of spots)
    for (const x of [-3.3, 0, 3.3])
      for (const shape of [straight, { bend: 1, loft: 0 }, { bend: -0.6, loft: 0.5 }]) {
        const b = new Ball()
        b.place(s.x, s.z)
        const l = solve(b, { x, y: 1.9 }, shape, undefined, 14)
        crossing(b, l, shape, at)
        assert.ok(Math.hypot(at.x - x, at.y - 1.9) < 0.12, `${s.x} ${x} ${JSON.stringify(at)}`)
      }
  assert.equal(meter(0), 0)
  assert.ok(Math.abs(meter(meterTime) - 1) < 1e-9 && meter(meterTime * 1.5) < 0.51)
  const plan = { yaw: 0, pitch: 0.2, speed: 25 }
  assert.deepEqual(release(plan, sweet, 0.08, 0.9), { launch: plan, clean: true })
  assert.ok(release(plan, 0.3, 0.08, 0.5).launch.speed < 21)
  assert.ok(release(plan, 1, 0.08, 0.5).launch.pitch > 0.27)
})

/** One kick at a spot, straight through the class the round uses. */
function kick(spot, target, shape, extra = {}) {
  const a = new Attempt()
  const cover = spot.x < 0 ? -half : half
  a.ready(spot, spot.men, cover, -Math.sign(cover) * 0.5)
  a.start({
    kicker: 'ilie',
    spot,
    men: spot.men,
    cover,
    nerve: spot.nerve,
    keeperX: -Math.sign(cover) * 0.5,
    keeperZ: -0.55,
    launch: solve(a.ball, target, shape, undefined, 14),
    shape,
    seam: 0,
    dice: 0.5,
    jumps: true,
    lob: false,
    ...extra,
  })
  const trace = []
  for (let i = 0; i < 400 && !a.verdict; i++) {
    a.play(dt)
    trace.push([a.ball.x, a.ball.y, a.ball.z])
  }
  return { a, trace }
}

test('The keeper is human: corners beat him, the middle does not, and he never leaves his reach', () => {
  for (const s of spots) {
    const side = Math.sign(s.x)
    assert.equal(
      kick(s, { x: side * 3.35, y: 2.05 }, { bend: 0, loft: 0.9 }).a.verdict.outcome,
      'goal',
      'over the wall'
    )
    assert.notEqual(kick(s, { x: -side * 0.4, y: 1.2 }, straight).a.verdict.outcome, 'goal', 'down the middle')
    assert.equal(
      kick(s, { x: side * 2.6, y: 0.9 }, straight).a.verdict.outcome,
      'wall',
      'the wall covers its post'
    )
  }
  const k = new Keeper()
  k.nerve = { react: 0.2, dive: 6, eye: 1 }
  for (const x of [-3.6, -2, 0.3, 1.8, 3.6])
    for (const y of [0.2, 1.2, 2.4]) {
      k.set(0)
      const b = new Ball()
      b.place(0, -24)
      strike(b, solve(b, { x, y }, straight, undefined, 14), straight)
      k.watch()
      for (let i = 0; i < 140; i++) {
        advance(b, dt)
        const { x: px } = k.hand
        k.tick(b, 0.2, dt)
        assert.ok(Math.abs(k.hand.x) <= span + 1.4, 'thrown too far')
        assert.ok(Math.hypot(k.hand.x - k.foot.x, k.hand.y - k.foot.y, k.hand.z - k.foot.z) < stretch + 0.35)
        assert.ok(Math.abs(k.hand.x - px) < 0.13, 'no teleporting gloves')
        assert.ok(k.hand.y >= 0.1 && k.foot.y >= 0)
      }
    }
})

test('A kick under a jumping wall can go in, and a replay is the same kick', () => {
  const s = spots[0]
  const { a, trace } = kick(s, { x: 3.1, y: 0.25 }, { bend: 0, loft: -1 })
  assert.equal(a.verdict.outcome, 'goal')
  assert.equal(a.verdict.under, true)
  assert.equal(worth(a.verdict), 15)
  const film = []
  a.start(a.plan)
  for (let i = 0; i < 4000 && !a.verdict; i++) {
    const t = a.t
    a.play(dt, 0.3)
    if (a.t !== t) film.push([a.ball.x, a.ball.y, a.ball.z])
  }
  assert.deepEqual(film, trace)
})

/** Plays a whole round. `plan` gives the mark, the shape and the slip. */
function duel(round, plan) {
  let target
  for (let t = 0; !round.over && t < 60 * 500; t++) {
    let down = false
    if (round.phase === 'aim') {
      target ??= plan(round)
      Object.assign(round.aim, { x: target.x, y: target.y })
      if (round.clock > 0.6) {
        Object.assign(round.shape, target.shape)
        down = round.held < (sweet + (target.slip ?? 0)) * meterTime
      }
    } else {
      target = undefined
      down = round.skippable && t % 2 === 0
    }
    round.tick(none, rest, down, dt)
  }
  assert.equal(round.over, true)
  return round
}
const sharp = (r) => ({ x: Math.sign(r.cover) * 3.3, y: 2, shape: { bend: 0, loft: 0.85 } })
const blunt = () => ({ x: 0, y: 1, shape: straight, slip: -0.5 })

test('A good evening beats Hagi and a bad one does not', () => {
  for (const seed of [3, 77, 4021]) {
    const won = duel(new Round('round', new Voice(), seed), sharp)
    assert.equal(won.won, true)
    assert.ok(won.total.ilie >= 40 && won.ilie.length === 5)
    const lost = duel(new Round('round', new Voice(), seed, true), blunt)
    assert.equal(lost.won, false)
    assert.equal(lost.total.ilie, 0)
    assert.ok(lost.hagi.length >= 5 && lost.total.hagi > 0)
  }
})

test('Watching Hagi or skipping him gives the same score', () => {
  const patient = new Round('round', new Voice(), 12),
    hasty = new Round('round', new Voice(), 12)
  for (const r of [patient, hasty])
    for (let t = 0; r.hagi.length < 2 && t < 60 * 90; t++) {
      const aim = r.phase === 'aim'
      const down = aim ? r.clock > 0.5 && r.held < 0.2 : r === hasty && r.skippable && t % 2 === 0
      r.tick(none, rest, down, dt)
    }
  assert.deepEqual(patient.hagi, hasty.hagi)
})

test('The lob beats a keeper off his line at the far post and nowhere cheap', () => {
  const lob = (x, y, slip = 0) => {
    const r = new Round('lob', new Voice(), 5, true)
    for (let t = 0; !r.last && t < 900; t++) {
      Object.assign(r.aim, { x, y })
      r.tick(none, rest, r.phase === 'aim' && r.clock > 0.5 && r.held < (sweet + slip) * meterTime, dt)
    }
    return r.last.verdict.outcome
  }
  assert.ok(Math.hypot(lobSpot.x, lobSpot.z) > 39 && Math.hypot(lobSpot.x, lobSpot.z) < 42)
  assert.equal(lob(-2.9, 2.05), 'goal')
  assert.equal(lob(0.6, 1.4), 'save')
  assert.notEqual(lob(-2.9, 2.05, 0.2), 'goal')
  assert.notEqual(lob(-2.9, 2.05, -0.3), 'goal')
  const b = new Ball()
  b.place(lobSpot.x, lobSpot.z)
  solveLob(b, { x: -2.9, y: 2 }, straight)
  const short = duel(new Round('lob', new Voice(), 5, true), () => ({ x: 0, y: 1, shape: straight, slip: -0.4 }))
  assert.equal(short.won, false)
  assert.equal(short.ilie.length, lobBalls)
})

test('Keys, mouse and stick all aim, charge and shape the kick', () => {
  const r = () => new Round('round', new Voice(), 1, true)
  const hold = (round, keys, sticks = rest, n = 30, down = false) => {
    for (let i = 0; i < n; i++) round.tick(new Set(keys), sticks, down, dt)
    return round
  }
  assert.ok(hold(r(), ['KeyA']).aim.x > 0.8, 'left of the screen is +X')
  assert.ok(hold(r(), ['ArrowRight']).aim.x < -0.8)
  assert.ok(hold(r(), ['KeyW']).aim.y > 2)
  assert.ok(hold(r(), [], { ...rest, x: 1, y: -1 }).aim.x < -0.8)
  const m = r()
  m.look(-0.1, 0)
  assert.ok(m.aim.x < 0, 'mouse to the right')
  assert.ok(hold(r(), ['KeyE']).shape.bend > 0.7)
  assert.ok(hold(r(), ['KeyQ']).shape.bend < -0.7)
  const c = hold(r(), [], rest, 5)
  hold(c, [], rest, 4, true)
  assert.equal(c.charging, true)
  const { x } = c.aim
  hold(c, ['KeyD', 'KeyW'], rest, 24, true)
  assert.equal(c.aim.x, x, 'the mark holds still once he winds up')
  assert.ok(c.shape.bend > 0.5 && c.shape.loft > 0.5)
  c.look(0.2, 0)
  assert.ok(c.shape.bend < 0.5)
  assert.ok(c.pathCount > 4 && c.pathCount <= pathMax)
  hold(c, [])
  assert.equal(c.phase, 'run')
  // The key that chose the page must not start the meter.
  const early = r()
  hold(early, [], rest, 20, true)
  assert.equal(early.charging, false)
})

function visit(pocket = new Pocket()) {
  const feats = []
  const g = new Simulation(
    [],
    () => {},
    () => assert.fail('Outing saved over the story'),
    true,
    undefined,
    pocket
  )
  g.driveFromGarage(Dacia1310, 'Sunset', 'hagi')
  g.onFeat = (f) => feats.push(f)
  g.step(none, dt)
  g.hero.place(hagiStations.hagi)
  g.step(none, dt)
  return { g, l: g.life, h: g.life.legends.hagi, p: pocket, feats }
}

test('A pause or a pad put down in the run-up keeps the kick for later', () => {
  const { h } = visit()
  h.start('round', true)
  const hold = new Set(['Space'])
  const run = (n, keys = none, poll) => {
    for (let i = 0; i < n; i++) {
      poll?.()
      h.tick(keys, dt)
    }
  }
  for (let i = 0; i < 3000 && h.round.phase !== 'aim'; i++) h.tick(none, dt)
  run(5)
  run(12, hold)
  assert.ok(h.round.charging)
  // The game clears held keys when it pauses, then carries on without them.
  h.steady()
  run(40)
  assert.equal(h.round.phase, 'aim')
  assert.ok(!h.round.charging)
  // The same with a pad that stops being polled, stick and trigger still down.
  const pad = new Buttons()
  pad.supply = 1
  pad.movement = { x: 0.6, y: 0 }
  run(12, none, () => h.pad(pad))
  assert.ok(h.round.charging)
  run(40)
  assert.equal(h.round.phase, 'aim')
  const { x } = h.round.aim
  run(40)
  assert.equal(h.round.aim.x, x, 'the mark stays where it was left')
  run(12, hold)
  assert.ok(h.round.charging)
  run(1)
  assert.equal(h.round.phase, 'run')
})

test('Beating Hagi pays once, keeps the record and opens the lob', () => {
  const { l, h, p, feats } = visit()
  l.show('hagi')
  assert.equal(l.panel, 'hagi')
  l.select(1)
  assert.equal(h.active, false, 'the lob waits for a win')
  l.select(0)
  assert.equal(h.active, true)
  assert.equal(l.panel, undefined)
  assert.ok(l.hour > 19, 'the lamps are on')
  const cash = p.lei
  const play = (plan) => {
    duel(h.round, plan)
    for (let i = 0; h.active && i < 400; i++) l.g.step(none, dt)
    assert.equal(l.panel, 'hagiResult')
  }
  play(sharp)
  assert.equal(p.lei, cash + 45)
  assert.deepEqual([p.book.hagi, p.book.freeKicks >= 50], [1, true])
  assert.deepEqual(feats, ['freeKick'])
  const best = p.book.freeKicks
  l.select(1)
  play(blunt)
  assert.deepEqual([p.lei, p.book.freeKicks, p.book.hagi], [cash + 45, best, 1])
  l.close()
  l.show('hagi')
  l.select(1)
  assert.equal(h.round.mode, 'lob')
  play(() => ({ x: -2.9, y: 2.05, shape: straight }))
  assert.deepEqual([p.lei, p.book.hagi], [cash + 105, 3])
  assert.deepEqual(feats, ['freeKick', 'longLob'])
})

test('X and Escape leave at once, R starts again, and nothing is paid', () => {
  const { g, l, h, p } = visit()
  const cash = p.lei
  for (const code of ['KeyX', 'Escape']) {
    l.show('hagi')
    l.select(0)
    for (let i = 0; i < 50; i++) g.step(none, dt)
    const before = h.round
    l.key('KeyR')
    assert.notEqual(h.round, before)
    assert.equal(h.round.phase, 'aim')
    l.key(code)
    assert.equal(h.active, false)
    assert.equal(l.legends.active, undefined)
  }
  assert.equal(p.lei, cash)
  assert.ok(distance(g.player, hagiStations.hagi) < 1)
})

test('The kids keep their ball on the pitch and give a passer-by a go', () => {
  const k = new Kickabout()
  const away = { x: 0, z: 0, yaw: 0, speed: 0 }
  let goals = 0
  k.onGoal = () => goals++
  for (let i = 0; i < 60 * 240; i++) {
    k.tick(away, dt)
    const { x, z } = toStreet(k.ball.x, k.ball.z)
    assert.ok(Math.abs(x - pitch.x) < 60 && z > northGoal.z - 12 && z < goal.z + 6, `${x} ${z}`)
    for (const kid of k.kids) assert.ok(Math.hypot(kid.x, kid.z) < 60)
  }
  assert.ok(goals > 0 && goals < 60, String(goals))
  // Ilie runs onto the ball ten metres out and it flies at the net.
  k.ball.place(0, -11)
  for (const kid of k.kids) kid.kicked = 0
  const hero = { ...toStreet(0, -13), yaw: 0, speed: 6 }
  for (let i = 0; i < 40; i++) {
    hero.z -= 6 * dt
    k.tick(hero, dt)
  }
  assert.ok(k.since < 1)
  assert.ok(k.ball.z > -6 || k.ball.scored)
})

test('Hagi has plenty to say and never leaves out a diacritic or a translation', () => {
  const all = Object.values(lines).flat()
  assert.ok(all.length >= 45)
  assert.equal(new Set(all.map(([ro]) => ro)).size, all.length)
  for (const [ro, en] of all) {
    assert.ok(ro.length > 2 && en.length > 2)
    assert.doesNotMatch(ro, /[şţŞŢ]/, 'cedilla for a comma')
  }
  const v = new Voice()
  const said = lines.save.map(() => {
    v.say('save')
    return v.text
  })
  assert.equal(new Set(said).size, lines.save.length)
})

test('What Hagi says on a page and what the kids shout has English under it', () => {
  const { h, p } = visit()
  const texts = [h.page('hagi').text]
  p.post('', 0, {}, { hagi: 1 })
  texts.push(h.page('hagi').text)
  for (const mode of ['round', 'lob'])
    for (const won of [true, false])
      texts.push(h.receipt({ mode, won, verdicts: [], total: { ilie: 0, hagi: 0 } }, 0, 0, '').text)
  assert.equal(new Set(texts).size, 6)
  for (const text of texts) {
    const said = /^„([^”]+)”/.exec(text)
    assert.ok(said && inEnglish(said[1]), text)
  }
  for (const [ro, en] of lines.kids) assert.equal(inEnglish('Puștii|' + ro), en)
})

test('The ground lies clear of the streets and Ilie starts on the grass beside Hagi', () => {
  assert.ok(goal.z + 16 < 393 && northGoal.z - 8 > 206.5)
  assert.ok(pitch.x - pitch.w / 2 - 40 > 990 && pitch.x + pitch.w / 2 + 24 < 1185)
  assert.ok(distance(hagiStart.hero, hagiStations.hagi) < 5.2)
  assert.ok(goal.z - hagiStart.hero.z > 20)
})

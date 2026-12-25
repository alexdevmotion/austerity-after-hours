import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { routes } from '../src/life/places.ts'
import { Balance, tipping } from '../src/legends/nadia/balance.ts'
import { arrange, elements, levelIds, levels, showpiece } from '../src/legends/nadia/elements.ts'
import { asides, lines, nadiaEnglish, tips } from '../src/legends/nadia/lines.ts'
import { board, faults, landingFaults, protocol, written } from '../src/legends/nadia/marks.ts'
import { beam } from '../src/legends/nadia/places.ts'
import { Routine } from '../src/legends/nadia/routine.ts'
import { barCount, notes } from '../src/legends/nadia/waltz.ts'
import { inEnglish } from '../src/audio/english.ts'
import { Buttons, RT } from '../src/controller/pad.ts'
import { Acrobat } from '../src/models/legends/nadia-acrobat.ts'
import { plans } from '../src/models/legends/nadia-moves.ts'
import { ch, channels, compile, sample } from '../src/models/legends/nadia-pose.ts'

const dt = 1 / 60
/** Plays by the card alone. `late` shifts every press, `steady` keeps him upright. */
function play(level, { late = 0, steady = true, press = true, seed = 1, limit = 60 * 240 } = {}) {
  const r = new Routine(level, seed)
  r.start()
  const heard = []
  let i = 0
  while (r.phase !== 'done' && i++ < limit) {
    const next = r.next
    if (press && next && next.left <= dt / 2 - late)
      next.kind === 'release' ? r.release(next.key) : r.press(next.key)
    r.update(dt, steady ? r.steady() : 0)
    heard.push(...r.events.map((e) => e.type))
  }
  return { r, heard, seconds: i * dt }
}

test('A pendulum on ten centimetres falls the same way from either side, and a steady hand holds it', () => {
  for (const { tip, tremble } of Object.values(levels)) {
    const [a, b] = [new Balance(), new Balance()]
    a.reset(1)
    b.reset(-1)
    a.shove(0.3)
    b.shove(-0.3)
    for (let i = 0; i < 600; i++) {
      const push = Math.sin(i * 0.03) * 0.4
      a.step(dt, push, tip, tremble, 0.4)
      b.step(dt, -push, tip, tremble, 0.4)
      assert.ok(Math.abs(a.lean + b.lean) < 1e-9)
    }
    const loose = new Balance()
    loose.shove(0.05)
    for (let i = 0; i < 1800 && !loose.lost; i++) loose.step(dt, 0, tip, 0, 0)
    assert.ok(loose.lost, 'nobody stands on a beam by accident')
    for (const sign of [1, -1]) {
      const held = new Balance()
      held.reset(sign)
      held.shove(0.5 * sign)
      let most = 0
      for (let i = 0; i < 60 * 40; i++) {
        held.step(dt, Math.max(-1, Math.min(1, -held.lean * 9 - held.spin * 3.4)), tip, tremble, 0)
        if (i > 180) most = Math.max(most, Math.abs(held.lean))
      }
      assert.ok(most < 0.145, `sways ${most}`)
    }
  }
})

test('Each routine stays on the beam, lands past its end and counts in bars', () => {
  for (const id of [...levelIds, 'show']) {
    const { steps, beat } = id === 'show' ? arrange('antrenament', showpiece) : arrange(id)
    let to = 0
    steps.forEach((s, i) => {
      assert.ok(s.to > s.from && s.to > to, id + ' ' + s.id)
      to = s.to
      if (i) assert.equal(s.s0, steps[i - 1].s1)
      if (i) assert.equal(s.d0, steps[i - 1].d1)
      const bars = s.cues[0].at / beat
      if (!elements[steps[i - 1]?.id]?.linked)
        assert.ok(Math.abs(bars / 3 - Math.round(bars / 3)) < 1e-6, s.id + ' off the bar')
      if (i < steps.length - 1 && !elements[s.id].linked)
        assert.ok(Math.abs(s.s1) <= beam.half - 0.12, `${id}: ${s.id} ends at ${s.s1}`)
    })
    assert.ok(steps.at(-1).s1 > beam.half + 0.5)
  }
  for (const [id, sum] of [
    ['antrenament', 3000],
    ['concurs', 3600],
    ['finala', 4000],
  ])
    assert.equal(
      levels[id].routine.reduce((n, [, v]) => n + v, 0),
      sum
    )
  assert.equal(
    showpiece.reduce((n, [, v]) => n + v, 0),
    4000
  )
})

test('Every dismount is one throw: she rises, falls at 9.81 and never hangs over the beam', () => {
  for (const id of ['drept', 'rondat', 'salto', 'saltoAlone']) {
    const track = compile(plans[id], 60 / 104, 1)
    const from = track.times[plans[id].keys.findLastIndex((k) => k.fly)],
      to = track.times.at(-1)
    const body = new Float32Array(channels),
      h = 0.02
    const at = (t) => (sample(track, t, body), [body[ch.f], body[ch.y]])
    const [, start] = at(from)
    let top = start
    for (let t = from + h; t <= to - h; t += h) {
      const [a, b, c] = [at(t - h), at(t), at(t + h)]
      assert.ok(Math.abs((a[1] - 2 * b[1] + c[1]) / (h * h) + 9.81) < 0.2, `${id} at ${t.toFixed(2)}`)
      assert.ok(Math.abs(c[0] - 2 * b[0] + a[0]) < 1e-4, `${id} drifts unevenly`)
      top = Math.max(top, b[1])
    }
    assert.ok(top > start + 0.2 && top < start + 0.6, `${id} rises ${top - start}`)
  }
})

test('In the air the hips of the real body stay on the arc, however far the feet reach for the mat', async () => {
  const file = await readFile(new URL('../src/models/people/alex.glb', import.meta.url))
  // Only the bones: node has no pictures.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.register(() => ({ name: 'bones-only', loadMaterial: async () => new T.MeshStandardMaterial() }))
  const { scene: actor } = await loader.parseAsync(new Uint8Array(file).buffer, '')
  const bone = (name) => actor.getObjectByName(name)
  const limbs = ['Left', 'Right'].map((s) => ({
    arm: ['Arm', 'ForeArm', 'Hand'].map((n) => bone(s + n)),
    leg: ['UpLeg', 'Leg', 'Foot'].map((n) => bone(s + n)),
  }))
  const beat = 60 / 104,
    h = 1 / 120
  for (const [id, linked] of [
    ['saritura', false],
    ['drept', false],
    ['rondat', false],
    ['salto', true],
    ['salto', false],
  ]) {
    const { times, flights } = compile(plans[id === 'salto' && !linked ? 'saltoAlone' : id], beat, 1)
    const acrobat = new Acrobat(1),
      { rig } = acrobat,
      root = new T.Group()
    const flight = flights.at(-1)
    let before
    for (let t = times[0]; t < flight[1]; t += h) {
      const motion = { move: id, t, s0: 0, s1: 0, d0: 1, d1: 1, linked, slack: 0, beat, side: 1 }
      acrobat.update(root, { motion, lean: 0, spin: 0, sat: false, next: 0, steps: 0 }, new T.Vector3(), h)
      rig.choreography({ actor, limbs, bone, time: t })
      const { y } = rig.centre
      if (t > flight[0]) {
        assert.ok(Math.abs(y - rig.pose[ch.y]) < 0.02, `${id} is ${y - rig.pose[ch.y]} off at ${t}`)
        assert.ok(Math.abs(y - before) / h < 7.5, `${id} moves at ${(y - before) / h} m/s at ${t}`)
      }
      before = y
    }
  }
})

test('A player who never misses a beat gets exactly ten in the final, and the board says 1.00', () => {
  for (const seed of [1, 2, 3, 7, 19]) {
    const { r, heard } = play('finala', { seed })
    assert.equal(r.result.total, 10000)
    assert.deepEqual(r.result.execution, [5000, 5000, 5000])
    assert.equal(r.result.landing, 1000)
    assert.ok(heard.includes('stuck'))
    assert.ok(!heard.includes('fall'))
  }
  assert.equal(play('antrenament').r.result.total, 9000)
  assert.equal(play('concurs').r.result.total, 9600)
  assert.equal(board(10000), '1.00')
  assert.equal(board(9999), '9.99')
  assert.equal(board(9600), '9.60')
  assert.equal(board(0), '0.00')
  assert.equal(written(9875), '9,875')
})

test('Somebody who only watches the ring go by lands on the mat and still gets off the beam', () => {
  for (const level of levelIds)
    for (const seed of [1, 4, 9]) {
      const { r, heard, seconds } = play(level, { steady: false, press: false, seed })
      assert.equal(r.phase, 'done', level)
      assert.ok(heard.filter((e) => e === 'fall').length >= 1, level)
      assert.ok(seconds < 200, `${level} took ${seconds}`)
      assert.ok(r.result.total < 5000)
    }
})

test('Half a beat late costs marks, and the training window forgives more', () => {
  const totals = levelIds.map((level) => play(level, { late: 0.12 }).r.result)
  assert.ok(totals[0].total === 9000, 'training: ' + totals[0].total)
  assert.ok(totals[1].total < 9600 && totals[1].total > 8500, 'meet: ' + totals[1].total)
  assert.ok(totals[2].total < 10000 && totals[2].total > 8000, 'final: ' + totals[2].total)
})

test('Every tenth on the sheet can be added up by hand', () => {
  for (const level of levelIds)
    for (const options of [{}, { late: 0.17 }, { late: 0.24 }, { steady: false }, { press: false }]) {
      const { r } = play(level, options)
      const p = r.result
      assert.equal(
        p.difficulty,
        p.rows.reduce((n, row) => n + row.earned, 0)
      )
      for (const j of [0, 1, 2])
        assert.equal(p.execution[j], Math.max(0, 5000 - p.rows.reduce((n, row) => n + row.judges[j], 0)))
      assert.equal(
        p.rows[0].judges[0],
        p.rows[0].faults.reduce((n, f) => n + f.marks, 0)
      )
      assert.equal(p.landing, Math.max(0, 1000 - p.landingFaults.reduce((n, f) => n + f.marks, 0)))
      const sum = p.difficulty + (p.execution[0] + p.execution[1] + p.execution[2]) / 3 + p.landing - p.falls * 500
      assert.equal(p.total, Math.max(0, Math.round(sum)))
      assert.ok(p.total <= 10000)
    }
  const mark = { id: 'roata', value: 500, quality: 'curat', sway: 0, fell: 0 }
  assert.deepEqual(faults(mark), [])
  assert.equal(
    faults({ ...mark, quality: 'tarziu' }).reduce((n, f) => n + f.marks, 0),
    250
  )
  assert.equal(faults({ ...mark, sway: 0.33 })[0].marks, 300)
  // A fall is charged once, on the bottom line, and the element is not paid.
  const fallen = protocol('finala', [{ ...mark, sway: tipping, fell: 1 }], {
    quality: 'curat',
    steps: 0,
    lunges: 0,
    sat: false,
  })
  assert.equal(fallen.total, 5000 + 1000 - 500)
  assert.equal(
    landingFaults({ quality: 'curat', steps: 2, lunges: 1, sat: false }).reduce((n, f) => n + f.marks, 0),
    500
  )
})

test('Nadia shows a short routine that is worth ten, without any help', () => {
  const r = new Routine('antrenament', 1, true)
  let i = 0
  while (r.phase !== 'done' && i++ < 60 * 120) r.update(dt)
  assert.equal(r.result.total, 10000)
  assert.equal(r.result.rows.length, showpiece.length)
  assert.ok(i * dt < 45, `${i * dt} s`)
})

test('The waltz fills its bars and stays on a seven-octave upright', () => {
  for (let bar = 0; bar < barCount * 2; bar++) {
    const list = notes(bar)
    assert.ok(list.length >= 7)
    for (const n of list) {
      assert.ok(n.at >= bar * 3 && n.at < bar * 3 + 3, 'bar ' + bar)
      assert.ok(n.key >= 28 && n.key <= 96)
    }
    const tune = list.filter((n) => n.key >= 67 && (n.at % 1 || n.touch > 0.5))
    if (bar > 1) assert.ok(tune.length > 0, 'bar ' + bar)
  }
})

function visit(pocket = new Pocket()) {
  const g = new Simulation(
    [],
    () => {},
    () => {},
    true,
    undefined,
    pocket
  )
  const id = 'nadia'
  g.driveFromGarage(routes[id].style, 'Sunset', id)
  return { g, n: g.life.legends.nadia, l: g.life }
}
const none = new Set()

test('Nadia hands out the page, the piece freezes the street and cancel gives it back', () => {
  const { g, n, l } = visit()
  l.show('nadia')
  assert.equal(l.form.speaker, 'Nadia Comăneci')
  // Her own five rows come first. The notebook may add the coffee she has kept.
  const extra = l.form.choices.slice(5)
  assert.ok(l.form.choices.slice(0, 5).every((c) => !c.pile))
  assert.deepEqual(
    extra.map((c) => [c.pile, c.title]),
    [['ask', 'Cafea']]
  )
  l.form.choices[2].select()
  assert.equal(n.active, true)
  assert.equal(l.panel, undefined)
  for (let i = 0; i < 90; i++) g.step(none, dt)
  assert.ok(n.time > 1.4)
  n.press('Space')
  assert.equal(n.run.phase, 'perform')
  n.cancel()
  assert.equal(n.active, false)
  assert.equal(n.run, undefined)
  for (let i = 0; i < 30; i++) g.step(none, dt)
  assert.ok(Math.hypot(g.player.x - 1094.2, g.player.z + 299.2) < 4)
})

test('A ten is kept, paid once and reported once. A worse go changes nothing', () => {
  const { g, n, l } = visit()
  const feats = []
  g.onFeat = (f) => feats.push(f)
  const purse = g.pocket.lei
  const go = (perfect) => {
    n.start('finala')
    n.press('Space')
    for (let i = 0; i < 60 * 240 && n.active; i++) {
      const { run } = n
      const next = run.next
      if (perfect && next && next.left <= dt / 2) next.kind === 'release' ? n.release(next.key) : n.press(next.key)
      n.hand = perfect ? -run.steady() : 0
      n.tick(none, dt)
    }
    assert.equal(n.active, false)
    assert.equal(l.panel, 'nadiaResult')
    const { form } = l
    l.close()
    return form
  }
  const form = go(true)
  assert.equal(g.pocket.book.beam, 10000)
  assert.equal(form.stamp, 'NOTA 10')
  assert.deepEqual(feats, ['perfectTen'])
  const paid = g.pocket.lei - purse
  assert.equal(paid, 15 + 30 + 55 + 120)
  assert.equal(n.board, '1.00')
  go(false)
  assert.equal(g.pocket.book.beam, 10000)
  assert.equal(g.pocket.lei - purse, paid)
  assert.equal(feats.length, 1)
})

test('Every key, the mouse, the screen buttons and the pad reach the same routine', () => {
  const { n } = visit()
  n.start('antrenament')
  assert.ok(n.holds('KeyA') && n.holds('ArrowRight') && !n.holds('Space'))
  n.trigger(true)
  assert.equal(n.run.phase, 'perform')
  const lean = (act) => {
    n.lean = 0
    n.hand = 0
    act()
    n.tick(new Set(), dt)
    return Math.sign(n.lean)
  }
  assert.equal(
    lean(() => (n.hand = 1)),
    1
  )
  assert.equal(
    lean(() => n.look(0.2)),
    -1
  )
  for (let i = 0; i < 200; i++) n.tick(none, dt)
  n.lean = 0
  n.tick(new Set(['KeyD']), dt)
  assert.ok(n.lean > 0)
  const buttons = { movement: { x: -0.8, y: 0 }, look: { x: 0, y: 0 }, hit: () => false, down: () => false }
  const keys = Object.assign(new Set(), { x: 0 })
  n.pad(buttons, keys)
  assert.equal(keys.x, -0.8)
})

test('The right trigger plays a whole routine, holds included', () => {
  const { n } = visit()
  n.start('concurs')
  const pad = new Buttons()
  const poll = (down) => {
    pad.read(
      {
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, (_, i) => ({
          pressed: down && i === RT,
          value: Number(down && i === RT),
        })),
        mapping: 'standard',
        connected: true,
        index: 0,
      },
      n.time * 1000
    )
    n.pad(pad, Object.assign(new Set(), { x: 0 }))
  }
  const { run } = n
  poll(false)
  poll(true)
  const missed = []
  let since = 0,
    holds = 0
  for (let i = 0; i < 60 * 90 && run.phase === 'perform'; i++) {
    const { next } = run
    run.balance.lean = 0
    if (next && next.left <= dt / 2 && next.kind !== 'release') {
      poll(true)
      since = 0
    } else if (++since > 4 && next?.kind !== 'release') poll(false)
    else if (next?.kind === 'release' && next.left <= dt / 2) {
      poll(false)
      holds++
    } else poll(pad.down(RT))
    n.tick(none, dt)
    missed.push(...run.events.filter((e) => e.quality === 'ratat'))
  }
  assert.ok(holds > 0, 'something had to be held')
  assert.deepEqual(missed, [])
})

test('Nadia never runs out of things to say, and each has a subtitle', () => {
  const all = [...Object.values(lines).flat(), ...Object.values(tips), ...asides]
  assert.ok(all.length >= 40, String(all.length))
  assert.equal(new Set(all.map(([ro]) => ro)).size, all.length)
  for (const [ro, en] of all) {
    assert.equal(nadiaEnglish(ro), en)
    assert.equal(inEnglish('Nadia Comăneci|' + ro), en)
    assert.doesNotMatch(ro, /[şţŞŢ]/, 'cedilla: ' + ro)
  }
  const { l } = visit()
  l.show('nadia')
  assert.ok(inEnglish(l.form.text))
})

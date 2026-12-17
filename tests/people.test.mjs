import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BufferGeometry, Float32BufferAttribute, Texture } from 'three'
import { Gesture } from '../src/models/gestures.ts'
import { blinkAt, speechAt } from '../src/models/expressions.ts'
import { resident } from '../src/models/residents.ts'
import { queueBag } from '../src/models/shopping.ts'
import { panelRoots } from '../src/models/wardrobe.ts'
import { resort, ilie } from '../src/models/summer/style.ts'

const outfits = ['factory', 'clerk', 'farmer', 'postman', 'shopper', 'neighbour', 'office']
const tasks = ['queue', 'work', 'serve', 'greet', 'chat', 'cheer']

test('residents keep their wardrobe across visits and nearby seats have distinct silhouettes', () => {
  for (const outfit of outfits) {
    const row = Array.from({ length: 12 }, (_, seed) => resident(outfit, seed))
    for (const seed of [11, 3, 7, 0, 2]) assert.deepEqual(row[seed], resident(outfit, seed))
    assert.ok(new Set(row.map((p) => p.accent)).size >= 2, outfit + ' palette')
    if (outfit !== 'farmer') assert.ok(new Set(row.map((p) => p.key)).size >= 2, outfit + ' body')
  }
  assert.equal(new Set(Array.from({ length: 8 }, (_, seed) => resident('shopper', seed).key)).size, 5)
})

test('the Costinești teams keep their colours and the eight holiday silhouettes recur with different dyes', () => {
  const teams = [0, 1, 2].map((seed) => resident('sportiv', seed))
  assert.deepEqual(
    teams.map((s) => s.key),
    ['vera', 'doru', 'ana']
  )
  const [dana, mircea, ana] = teams.map((s, seed) => resort(s, seed))
  assert.equal(dana.pants, ilie.pants)
  assert.equal(mircea.pants, ana.pants)
  assert.notEqual(dana.pants, ana.pants)
  assert.notEqual(mircea.number, ana.number)
  const tourist = (seed) => resort(resident('turist', seed), seed)
  const looks = new Set()
  for (let i = 0; i < 8; i++) {
    const first = tourist(i),
      next = tourist(i + 8)
    assert.deepEqual(first, tourist(i))
    assert.equal(first.cut, next.cut)
    assert.notEqual(first.top, next.top)
    looks.add([first.cut, first.hat, first.build, first.shades].join('/'))
  }
  assert.equal(looks.size, 8)
})

test('December shoppers keep their own coats, conversation partners and commuter variants', () => {
  const shopper = (seed) => resident('shopper', seed)
  assert.equal(shopper(7).key, 'anton')
  assert.equal(shopper(8).key, 'ana')
  assert.notEqual(shopper(7).coat, shopper(9).coat)
  assert.deepEqual(
    [3, 5, 11].map((seed) => shopper(seed).winter),
    ['navy', 'padded', 'shearling']
  )
  for (const seed of [58, 66, 124, 158]) assert.equal(shopper(seed).winter, undefined)
  for (const outfit of ['neighbour', 'factory', 'office']) assert.equal(resident(outfit, 5).winter, undefined)
})

test('Tudor keeps his wave clear of both faces and lowers his palm for a conversation', () => {
  const father = resident('tata', 43)
  assert.equal(father.key, 'anton')
  assert.notEqual(father.coat, resident('farmer', 43).coat)
  const pose = new Gesture()
  const run = (task, phase) => pose.update(2, 43, 'tata', 0, 0, task, phase)
  run('greet', 0.5)
  const right = pose.hands[1]
  assert.ok(right.weight > 0.99 && right.y > 1.4 && right.x < -0.29 && pose.wave > 0)
  assert.equal(pose.speak, 0)
  run('greet', 1)
  assert.equal(right.weight, 0)
  run('chat', 0.5)
  assert.ok(pose.inviting && pose.wave === 0 && right.y < 1.3 && pose.speak > 0.6)
  run(undefined)
  assert.ok(!pose.inviting && !pose.wave && right.y < 1 && pose.tucked < 0 && !pose.speak)
})

test('Dumitru guides an incoming car, then accepts a fuel coupon without a grocery parcel', () => {
  const p = resident('peco', 6)
  assert.equal(p.key, 'worker')
  assert.notEqual(p.accent, resident('peco', 0).accent)
  assert.deepEqual(p, resident('peco', 6))
  const pose = new Gesture()
  const run = (task, phase) => pose.update(2, 6, 'peco', 0, 0, task, phase)
  run('work', 0.18)
  assert.ok(pose.look < -0.25)
  run('work', 0.54)
  assert.ok(pose.inviting && pose.hands[1].y > 1.3 && pose.look > 0.22)
  run('serve', 0.54)
  assert.ok(pose.presenting && !pose.inviting && pose.hands[1].z > 0.42 && pose.speak > 0.4)
  assert.equal(pose.parcel, 0)
  run('serve', 1)
  assert.equal(pose.hands[1].weight, 0)
  run(undefined, 0)
  assert.ok(!pose.presenting && !pose.inviting && pose.tucked < 0)
})

test('public gestures follow the clock and stay in reach across a whole cycle', () => {
  const pose = new Gesture()
  for (const task of tasks)
    for (const seed of [0, 1, 2, 13]) {
      for (let i = 0; i <= 120; i++) {
        pose.update(i / 15, seed, 'neighbour', 0, 0, task)
        assert.ok(pose.phase >= 0 && pose.phase < 1)
        for (const value of [pose.pitch, pose.roll, pose.twist, pose.nod, pose.look, pose.speak]) {
          assert.ok(Number.isFinite(value) && Math.abs(value) < 1)
        }
        for (const h of pose.hands) {
          assert.ok(h.weight >= 0 && h.weight <= 1)
          if (h.weight) assert.ok(Math.abs(h.x) < 0.65 && h.y > 0.75 && h.y < 2.1 && h.z < 0.75)
        }
      }
    }
  pose.update(1, 1, 'clerk', 0, 0, 'serve')
  const first = pose.phase
  pose.update(1, 2, 'clerk', 0, 0, 'serve')
  assert.notEqual(pose.phase, first)
})

test('manual work and service meet the counter at phase .55 and return to idle', () => {
  const g = new Gesture()
  for (const task of ['work', 'serve']) {
    const action = (phase) => g.update(1, 10, task === 'work' ? 'factory' : 'clerk', 0, 0, task, phase)
    action(-1)
    assert.equal(g.phase, 0)
    assert.equal(g.hands[1].weight, 0)
    action(0.27)
    const raised = g.hands[1].y
    action(0.55)
    for (const hand of g.hands) {
      assert.ok(hand.y >= 1 && hand.y < 1.14)
      assert.ok(hand.z > 0.5)
      assert.equal(hand.weight, 1)
    }
    if (task === 'work') assert.ok(raised > g.hands[1].y + 0.2)
    assert.equal(g.parcel, task === 'serve' ? 1 : 0)
    action(1.3)
    assert.equal(g.phase, 1)
    assert.equal(g.hands[1].weight, 0)
    assert.equal(g.parcel, 0)
  }
})

test('the queue keeps one hand loaded, inspects a ration card and frees both arms for work', () => {
  const g = new Gesture()
  g.update(1, 0, 'shopper', 0, 0, 'queue', 0.04)
  assert.ok(g.bag && g.ticket)
  const low = g.hands[1].y
  g.update(1, 0, 'shopper', 0, 0, 'queue', 0.56)
  assert.ok(g.hands[1].y > low + 0.36 && g.nod > 0.28)
  g.update(1, 2, 'shopper', 1, 0.25)
  assert.ok(g.bag && !g.ticket)
  assert.ok(g.hands[0].x > 0.3)
  assert.equal(g.hands[1].weight, 0)
  g.update(1, 2, 'shopper', 0, 0, 'work', 0.55)
  assert.ok(!g.bag && !g.ticket && !g.parcel && !g.plate)
  g.update(1, 2, 'shopper', 0, 0, 'serve', 0.55, true)
  assert.ok(g.plate && g.presenting && !g.bag && !g.ticket && !g.parcel)
  g.update(1, 2, 'neighbour', 0, 0)
  assert.ok(!g.plate && !g.presenting)
  assert.deepEqual(
    g.hands.map((h) => h.weight),
    [0, 0]
  )
})

test('the two shoppers yield the floor without snapping their hands or dropping the bag', () => {
  for (const seed of [7, 8]) {
    const g = new Gesture()
    const sample = (t, role) => {
      g.update(t, seed, 'shopper', 0, 0, 'queue', undefined, false, undefined, role)
      const { x, y, z } = g.hands[1]
      assert.equal(g.bag, true)
      assert.equal(g.ticket, seed === 7)
      assert.equal(g.hands[0].grip, 0.9)
      return [x, y, z]
    }
    let last = sample(0, 'listen')
    let high = 0
    for (let i = 1; i < 300; i++) {
      const role = i < 54 || i > 209 ? 'listen' : 'speak'
      const at = sample(i / 60, role)
      assert.deepEqual(sample(i / 60, role), at)
      assert.ok(Math.hypot(...at.map((v, k) => v - last[k])) < 0.048, 'sudden movement on a turn')
      if (role === 'speak') high = Math.max(at[1], high)
      last = at
    }
    assert.ok(high > last[1] + 0.12)
    sample(5.1)
    assert.ok(g.attention > 0 && g.attention < 0.7)
    g.update(5.2, seed, 'shopper', 1, 0)
    assert.equal(g.attention, 0)
    assert.equal(g.wrist, 0)
  }
})

test('applause meets at the centre, greeting uses an open upright hand', () => {
  const g = new Gesture()
  const separation = () => g.hands[0].x - g.hands[1].x
  g.update(1, 3, 'neighbour', 0, 0, 'cheer', 0.5)
  assert.ok(separation() < 0.09)
  g.update(1, 3, 'neighbour', 0, 0, 'cheer', 0.5 + 1 / 12)
  assert.ok(separation() > 0.5)
  g.update(1, 3, 'neighbour', 0, 0, 'greet', 0.4)
  assert.ok(g.hands[1].y > 1.5 && g.hands[1].lift > 0.5)
  assert.equal(g.hands[1].grip, 0)
})

test('place markers rest on the pavement and share patterned fabric without sharing transforms', () => {
  const cloth = new Texture()
  for (const seed of [0, 1, 2, 4, 5]) {
    const bag = queueBag(cloth, seed)
    const twin = queueBag(cloth, seed)
    const { min, max } = new Box3().setFromObject(bag)
    assert.ok(min.y >= -0.001 && min.y < 0.004)
    assert.ok(max.y > 0.415 && max.y < 0.48)
    assert.ok(max.x - min.x > 0.32 && max.z - min.z < 0.21)
    assert.ok(bag.isMesh && bag.children.length === 0)
    assert.ok(bag !== twin && bag.geometry === twin.geometry && bag.material === twin.material)
    bag.position.x += 2
    assert.equal(twin.position.x, 0)
  }
})

test('the dye mask follows connected pieces without bleeding across duplicated garment seams', () => {
  const g = new BufferGeometry()
  g.setAttribute('uv1', new Float32BufferAttribute(new Float32Array(9 * 2), 2))
  g.setIndex([0, 1, 2, 3, 4, 5, 0, 3, 5, 6, 7, 8])
  const roots = panelRoots(g)
  assert.equal(new Set(roots.slice(0, 6)).size, 1)
  assert.equal(new Set(roots.slice(6)).size, 1)
  assert.notEqual(roots[0], roots[8])
})

test('desk staff read, offer the paperwork, then put it away without a parcel pose', () => {
  const pose = new Gesture()
  const bank = resident('office', 14),
    hire = resident('office', 0)
  assert.notEqual(bank.key, hire.key)
  assert.notEqual(bank.coat, hire.coat)
  for (const seed of [14, 0]) {
    pose.update(2, seed, 'office', 0, 0, 'work', 0.55)
    assert.ok(pose.ledger && !pose.presenting && !pose.parcel)
    const [page, reading] = pose.hands
    assert.ok(Math.abs(page.x - reading.x) < 0.11 && reading.y > page.y + 0.062)
    for (const task of ['serve', 'chat']) {
      pose.update(2, seed, 'office', 0, 0, task, 0.55)
      assert.ok(pose.ledger && pose.presenting && !pose.parcel && pose.speak > 0.3)
      assert.ok(pose.hands[0].x - pose.hands[1].x > 0.24)
    }
    pose.update(2, seed, 'office', 1, 0.67)
    assert.ok(!pose.ledger && !pose.parcel && !pose.presenting)
  }
})

test('Nadia keeps her face and guides the guest through the B.T.T. ticket', () => {
  const receptionist = resident('btt', 10)
  assert.equal(receptionist.key, resident('clerk', 10).key)
  const uniform = resort(receptionist, 10)
  assert.equal(uniform.cut, 'uniform')
  assert.equal(uniform.hat, 'none')
  const pose = new Gesture()
  for (const task of ['serve', 'chat']) {
    pose.update(2, 10, 'btt', 0, 0, task, 0.55)
    assert.ok(pose.ledger && !pose.presenting && !pose.parcel && pose.speak > 0.3)
    const [page, hand] = pose.hands
    assert.ok(page.x - hand.x < 0.11 && hand.y > page.y + 0.062)
  }
  pose.update(3, 10, 'btt', 0, 0)
  assert.ok(!pose.ledger && !pose.parcel)
})

test('the older neighbours keep distinct gestures through a conversation', () => {
  const pose = new Gesture()
  for (const [seed, style, support] of [
    [7, 'village', 0],
    [13, 'town', 1],
    [31, 'apartment', 0],
  ]) {
    const elder = resident('neighbour', seed)
    assert.equal(elder.elder, style)
    pose.update(2, seed, 'neighbour', 0, 0, 'chat', 0.4, false, elder.elder)
    assert.equal(pose.tucked, support)
    assert.ok(pose.speak > 0.45 && pose.pitch > 0.085)
    assert.ok(!pose.presenting && !pose.parcel && !pose.bag)
    pose.update(2, seed, 'neighbour', 1, 0.53)
    assert.equal(pose.tucked, -1)
    assert.ok(!pose.hands.some((h) => h.weight))
  }
})

test('Anica can open the door mid-gesture without resetting either hand', () => {
  const pose = new Gesture()
  for (let i = 0; i < 66; i++) {
    const hands = (task) => {
      pose.update(i / 15, 31, 'neighbour', 0, 0, task, undefined, false, 'apartment')
      return pose.hands.map((h) => [h.x, h.y, h.z, h.weight, h.lift])
    }
    assert.deepEqual(hands('greet'), hands('chat'))
  }
})

test('conversation has speech, rests and independent natural blinks', () => {
  const first = new Set()
  for (const seed of [0, 6, 7, 10, 13, 14, 31]) {
    const samples = Array.from({ length: 1200 }, (_, i) => i / 60)
    const eyes = samples.map((t) => blinkAt(t, seed))
    const lips = samples.map((t) => speechAt(t, seed))
    assert.ok(eyes.every((x) => x >= 0 && x <= 1))
    assert.ok(lips.every((x) => x >= 0 && x <= 1))
    assert.ok(eyes.filter((x) => x >= 0.95).length >= 4)
    assert.ok(eyes.filter((x) => x > 0).length < 120)
    assert.ok(lips.some((x) => x > 0.93))
    assert.ok(lips.filter((x) => x === 0).length > 70)
    first.add(eyes.findIndex((x) => x > 0.9))
  }
  assert.ok(first.size >= 5)
})

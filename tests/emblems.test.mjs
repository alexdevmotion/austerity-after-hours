import { test } from 'node:test'
import assert from 'node:assert/strict'
import { civilians, vanStyle, vehicles } from '../src/fleet.ts'
import { registration } from '../src/plates.ts'
import { makeCar } from '../src/models/vehicles.ts'
import { Coach } from '../src/models/vehicles/fabrication.ts'
import { Markings } from '../src/models/vehicles/markings.ts'
import { coats } from '../src/models/vehicles/coats.ts'
import { parts } from '../src/models/vehicles/parts.ts'
import { issue } from '../src/models/vehicles/period-plates.ts'
import { drawEmblem, emblems, emblemsFor } from '../src/models/vehicles/emblems/index.ts'
import { styles, wornBy } from '../src/models/vehicles/emblems/roster.ts'
import { bend, stand } from '../src/models/vehicles/emblems/stand.ts'

/** Who made it, as the badge and the lettering must agree. */
const marques = {
  dacia: /^(uap|dacia|DACIA)/,
  oltcit: /oltcit/i,
  daewoo: /daewoo/i,
  dac: /^dac$/,
  roman: /^roman$/,
  lastun: /^(lastun|DACIA 500)$/,
  trabant: /^(sachsenring|trabant)/,
  gaz: /^(gaz|stag|volga)$/,
  aro: /^aro$/,
  lada: /^lada/i,
  renault: /^renault/i,
  mercedes: /^star/,
  bmw: /^bmw$/,
  porsche: /^porsche$/i,
  fiat: /^polski fiat$/,
  wartburg: /^wartburg/,
  moskvich: /^moskvich/,
  skoda: /^(skoda|ŠKODA)$/,
  ministry: /^tv$/,
  citroen: /^(citroen|CITROËN)$/,
  alfa: /^alfa/i,
  opel: /^opel$/i,
  ford: /^ford$/,
  uaz: /^УАЗ/,
  man: /^man$/,
}
const makers =
  'dacia dacia oltcit dacia daewoo dacia dacia daewoo dacia dac roman lastun trabant dacia gaz aro dacia lada renault mercedes bmw porsche dacia dacia aro fiat wartburg moskvich skoda dacia dacia ministry lada lada lada fiat gaz gaz renault citroen alfa mercedes opel ford uaz man aro dacia trabant'.split(
    ' '
  )

test('Every vehicle wears its own maker’s badge at the front and at the rear', () => {
  assert.equal(makers.length, vehicles.length)
  assert.deepEqual(
    styles,
    vehicles.map((_, i) => i)
  )
  for (const style of styles) {
    const worn = Object.fromEntries(wornBy(style).map(({ key, name }) => [key, name]))
    for (const mount of ['badge_front', 'badge_rear'])
      assert.match(worn[mount] ?? '', marques[makers[style]], `${vehicles[style].name} ${mount}`)
  }
  // The eagle of the U.A.P. ended with the regime. Its band turned from silver to black with the 1310.
  assert.deepEqual(
    [0, 8, 29, 30, 5, 13].map((s) => wornBy(s)[0].name),
    ['uap 1300', 'uap 1300', 'uap 1310', 'uap 1310', 'dacia 1990', 'dacia 2004']
  )
})

const solid = new Set(Object.values(coats).map((c) => Math.fround(c.finish)))
function inspect(name, geometry, limit) {
  const count = geometry.index.count / 3
  assert.ok(count >= 8 && count <= limit, `${name} has ${count} triangles`)
  const { position, normal, color, finish, part } = geometry.attributes
  for (const a of [normal, color, finish, part]) assert.equal(a.count, position.count, name)
  assert.ok(
    part.array.every((p) => p === parts.badge),
    name
  )
  assert.ok(
    finish.array.every((f) => solid.has(f)),
    name + ' uses a coat of the fleet'
  )
  assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite), name)
  let outward = 0,
    area = 0
  const { array: i } = geometry.index,
    p = position.array
  for (let t = 0; t < i.length; t += 3) {
    const [a, b, c] = [i[t] * 3, i[t + 1] * 3, i[t + 2] * 3]
    const z = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])
    area += Math.abs(z)
    outward += z
  }
  assert.ok(outward > area * 0.6, name + ' faces out of the panel')
}

test('Emblems sit on their panel within the budgets of the near and the passing car', () => {
  for (const name of Object.keys(emblems)) {
    const near = drawEmblem(name, true),
      far = drawEmblem(name, false)
    inspect(name, near, 1000)
    inspect(name + ' in traffic', far, 130)
    for (const g of [near, far]) {
      g.computeBoundingBox()
      const { min, max } = g.boundingBox
      const mascot = name === 'star mascot' || name === 'stag'
      assert.ok(mascot || min.z > -0.0005, name + ' starts on the metal')
      if (!mascot) assert.ok(max.z < 0.03, `${name} rises ${max.z}`)
      assert.ok(max.x - min.x > 0.03 && max.x - min.x < 0.8, name)
      assert.ok(Math.abs(max.x + min.x) < 0.02, name + ' is centred')
    }
  }
  for (const style of styles) {
    const sum = (detail) => emblemsFor(style, detail).reduce((n, e) => n + e.geometry.index.count / 3, 0)
    assert.ok(sum('near') < 3200, `${vehicles[style].name} ${sum('near')}`)
    assert.ok(sum('traffic') < 420, `${vehicles[style].name} ${sum('traffic')}`)
  }
})

test('A socket turns the emblem to face out of any panel without mirroring it', () => {
  const badge = drawEmblem('uap 1300', false)
  const nose = stand(badge, [0, 0.7, -2, 0, 0, -1, 0, 1, 0])
  const flank = stand(badge, [0.9, 0.8, 0, 1, 0, 0, 0, 1, 0], 0.1, 0.02)
  nose.computeBoundingBox()
  flank.computeBoundingBox()
  assert.ok(Math.abs(nose.boundingBox.max.z + 2) < 1e-3 && nose.boundingBox.min.z < -2.002)
  assert.ok(Math.abs(flank.boundingBox.min.x - 0.9) < 1e-3 && flank.boundingBox.max.x > 0.902)
  // Seen from the right, the nose of the car is on the right hand.
  assert.ok(Math.abs((flank.boundingBox.min.z + flank.boundingBox.max.z) / 2 + 0.1) < 2e-3)
  const volume = ({ attributes: { position: q }, index }) => {
    let v = 0
    for (let t = 0; t < index.count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => q.getComponent(index.getX(t + k), j)))
      v +=
        a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])
    }
    return v
  }
  const shape = badge.clone().translate(0, 0, 1)
  assert.ok(volume(shape) * volume(stand(badge, [0, 0, -1, 0, 0, -1, 0, 1, 0])) > 0)
})

const badgeOnly = new Set([coats.enamel, coats.aluminium].map((c) => Math.fround(c.finish)))
test('Lettering that was metal leaves the painted sheet and joins the steel', () => {
  const marks = new Markings(),
    steel = new Coach(true)
  marks.flat('DACIA   1300', [-0.44, 0.77, 2.07], 0.32, 0.046)
  marks.flat('TAXI', [0, 1.4, 0], 0.3, 0.1)
  assert.equal(marks.build().getAttribute('position').count, 15)
  marks.fix(steel)
  const g = steel.finalize()
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  assert.equal(g.index.count, drawEmblem('DACIA 1300', true).index.count)
  assert.ok(Math.abs(min.z - 2.07) < 1e-4 && max.z < 2.08 && Math.abs((min.x + max.x) / 2 + 0.44) < 0.003)
})

test('Bodies built in code carry relief badges in the steel draw, front and rear', () => {
  for (const style of [0, 1, 2, 3, 4, 5, 8, 11, 12, 13, 14, 16, 17, 22, 25, 26, 27, 28, 29]) {
    const { root } = makeCar('dacia', style)
    const found = { front: 0, rear: 0 }
    root.updateMatrixWorld(true)
    root.traverse((m) => {
      const finish = m.geometry?.getAttribute?.('finish')
      if (!finish || !/steel/.test(m.name)) return
      const p = m.geometry.getAttribute('position')
      for (let i = 0; i < p.count; i++)
        // Only badges use the coats beyond the old dialect on these bodies.
        if (badgeOnly.has(finish.getX(i))) found[p.getZ(i) < 0 ? 'front' : 'rear']++
    })
    for (const { mount, name } of wornBy(style).slice(0, 2)) {
      const coated = drawEmblem(name, true).attributes.finish.array.some((f) => badgeOnly.has(f))
      if (coated) assert.ok(found[mount.slice(6)], `${vehicles[style].name} ${mount} ${name}`)
    }
  }
})

test('A number tells who issued its plate', () => {
  const country = (n) => issue(n).country
  assert.deepEqual(
    [
      '1-B-54577',
      'B 130 APA',
      'MAI 0719',
      'HH-KE 602',
      'S 80.743',
      'KRB 1255',
      'я 2107 ОД',
      'IBM 6-01',
      'AHC 04-38',
      'ZD-49-79',
    ].map(country),
    ['RO', 'RO', 'RO', 'D', 'A', 'PL', 'SU', 'DDR', 'CS', 'H']
  )
  // The tricolour band belongs to the plates introduced in 1992.
  assert.ok(issue('B 130 APA').band && !issue('1-B-54577').band && !issue('MAI 0719').band)
  for (const style of [...civilians, vanStyle])
    for (const outing of [false, true]) {
      const number = registration(style, style === vanStyle && 'van', outing)
      if (number) assert.ok(issue(number).items.length, number)
    }
  assert.deepEqual(
    [38, 39, 42, 43, 48].map((s) => country(registration(s))),
    ['CS', 'D', 'H', 'A', 'DDR']
  )
})

test('Badges on baked bodies follow the metal that the bake left under them', async () => {
  const { gaps, measure } = await import('../scripts/vehicles/seats.mjs')
  const { seats } = await import('../src/models/vehicles/emblems/seats.ts')
  const again = 'run scripts/vehicles/seats.mjs after a bake'
  for (const { style, key, name, near, street } of measure()) {
    const seat = seats[style]?.[key],
      label = `${name} on style ${style}: `
    assert.ok(seat, `${label}not measured, ${again}`)
    const fine = gaps(near.points, near.heights, seat.near)
    assert.ok(fine.air < 0.5, `${label}hangs beside the panel`)
    assert.ok(fine.under < 0.004, `${label}${(fine.under * 1000).toFixed(1)} mm deep in the panel, ${again}`)
    const least = near.points.flatMap(([x, y], i) =>
      near.heights[i] === undefined ? [] : [bend(seat.near, x, y) - near.heights[i]]
    )
    assert.ok(Math.min(...least) < 0.004, `${label}clear of the metal, ${again}`)
    if (street.heights.some((h) => h !== undefined))
      assert.ok(
        gaps(street.points, street.heights, [seat.street]).under < 0.012,
        `${label}sunk in the far body, ${again}`
      )
  }
})

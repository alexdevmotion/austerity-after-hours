import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { activity, directions, platform } from '../src/controller/wording.ts'

// Each phrase must still be in the file that prints it. A reworded message
// would otherwise go back to naming keyboard keys without anyone noticing.
const printed = (cases, adapt) => {
  for (const [file, phrase, pad] of cases) {
    const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
    assert.ok(source.includes(phrase), file + ' no longer prints: ' + phrase)
    assert.equal(adapt(phrase), pad)
  }
}

test('Street messages and objectives name the buttons of a gamepad', () => {
  printed(
    [
      ['action.ts', 'Fists only   /   X to leave the ring', 'Fists only   /   View + B to leave the ring'],
      ['action.ts', 'Sound check   /   2 · 3 · 4   Use the emitters', 'Sound check   /   ← →   Use the emitters'],
      ['controls.ts', 'Walking   /   L to jog   ·   Shift to sprint', 'Walking   /   Press LS to sprint'],
      ['controls.ts', 'Jogging   /   L to walk', 'Jogging'],
      [
        'life/life.ts',
        'You need a one-leu coin   /   B   Free bus to work',
        'You need a one-leu coin   /   View + A   Free bus to work',
      ],
      ['life/life.ts', 'E at the marker   ·   I for your ticket', 'A at the marker   ·   ↑ for your ticket'],
      ['life/queue.ts', 'E by your bag to return', 'A by your bag to return'],
      ['litoral/aquatics.ts', 'W to start   ·   Hold Shift for speed', 'LS to start   ·   Hold RT for speed'],
      [
        'litoral/aquatics.ts',
        'W row   ·   A D steer   ·   Shift power   ·   X return',
        'LS row and steer   ·   RT power   ·   B return',
      ],
      [
        'litoral/aquatics.ts',
        'WASD swim   ·   Shift crawl   ·   X return',
        'LS swim   ·   RT crawl   ·   B return',
      ],
      [
        'litoral/aquatics.ts',
        'WASD   /   Swim   ·   Shift   /   Crawl   ·   X   /   Shore',
        'LS   /   Swim   ·   RT   /   Crawl   ·   B   /   Shore',
      ],
      ['litoral/aquatics.ts', 'W   /   Follow the line of buoys', 'LS   /   Follow the line of buoys'],
      ['litoral/aquatics.ts', 'A D   /   Manual steering', 'LS   /   Manual steering'],
      [
        'plan/activity.ts',
        'Radio 89,9 unlocked  /  R in cars · U on foot',
        'Radio 89,9 unlocked  /  LB in cars · View + ↑ on foot',
      ],
      ['plan/activity.ts', ' / 8 tapes  ·  M then V for clues', ' / 8 tapes  ·  View, then Casete for clues'],
      ['plan/activity.ts', '  /  M to reroute', '  /  View to reroute'],
      ['plan/activity.ts', '  /  Enter to try again', '  /  A to try again'],
      ['plan/activity.ts', '   /   Y to toggle VHS camera', '   /   View + ↓ to toggle VHS camera'],
      [
        'plan/cinema.ts',
        'Find a lost VHS first  /  M then V for clues',
        'Find a lost VHS first  /  View, then Casete for clues',
      ],
      ['simulation.ts', 'X   /   End the PECO run first', 'View + B   /   End the PECO run first'],
      ['simulation.ts', ' m   ·   F by the door', ' m   ·   Y by the door'],
      ['simulation.ts', 'T  /  Call the ', '↓  /  Call the '],
      [
        'simulation.ts',
        'Doors obstructed  /  T to recover your vehicle',
        'Doors obstructed  /  ↓ to recover your vehicle',
      ],
      [
        'simulation.ts',
        '   /   WASD to drive   /   Space for handbrake',
        '   /   RT to drive   /   X for handbrake',
      ],
      [
        'simulation.ts',
        'X   /   Leave the event to recover a vehicle',
        'View + B   /   Leave the event to recover a vehicle',
      ],
      ['simulation.ts', '   /   P · Camera   R · Frame', '   /   View + X · Camera   X · Frame'],
      ['hud.ts', 'Ministry fleet unlocked   /   M then 0', 'Ministry fleet unlocked   /   View, then Protocol'],
      ['hud.ts', '   /   M to read the file', '   /   View to read the file'],
      ['story.ts', 'Press E to read the bill.', 'Press A to read the bill.'],
    ],
    directions
  )
})
test('Paper panels at the lake and on the beach name the buttons of a gamepad', () => {
  printed(
    [
      ['litoral/aquatics.ts', 'W to row, A and D to turn', 'LS to row and turn'],
      ['litoral/holiday.ts', 'on the beat with WASD or the cursor keys.', 'on the beat with the D-pad.'],
      ['litoral/holiday.ts', 'H gives a hint.', 'X gives a hint.'],
      [
        'litoral/holiday.ts',
        'Move with WASD or let Ilie chase the ball. Tap J to play it, then V for a spike',
        'Move with LS or let Ilie chase the ball. Tap A to play it, then X for a spike',
      ],
    ],
    activity
  )
  assert.equal(platform('Radio Plan   /   Shift H   Next song'), 'Radio Plan   /   View + →   Next song')
})
test('Names, addresses and the look-back button survive the rewrite', () => {
  for (const text of [
    'Follow the gold marker through Scara B to No. 17.',
    'Accelerate to start. Hold B to check behind you.',
    'Follow a blue M to the stairs and board a train.',
    'Scara B   /   Two oranges from Anica',
    'Minimum 5 L   /   40 L recommended',
  ])
    assert.equal(directions(text), text)
})

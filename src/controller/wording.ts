/** Where the keyboard's street keys sit on a pad. */
export const streetKeys: Record<string, string> = {
  E: 'A',
  F: 'Y',
  T: '↓',
  B: 'View + A',
  H: 'RB',
  Space: 'X',
  '↓': 'LT',
  J: 'RT',
  V: 'RB',
  G: 'LB',
  Z: 'B',
  M: 'View',
  R: 'View + RB',
  I: '↑',
  C: 'RS',
  X: 'View + B',
  Enter: 'A',
  P: 'View + X',
  Esc: 'B',
  WASD: 'LS',
  'A D': 'LS',
  'W S': 'RT / LT',
  '2 3 4': '← →',
}

// Match action phrases only. A single letter might be part of a name,
// an address such as Scara B, a station sign or a vehicle model.
export function directions(text: string) {
  return text
    .replace(/Click(?: the street)? to look around/g, 'Use RS to look around')
    .replace('Drag to look  /  Click to retry mouse lock  /  J to attack', 'RS to look  /  RT to attack')
    .replace('M → City', 'View → City')
    .replace('M then V for clues', 'View, then Casete for clues')
    .replace('M then 0', 'View, then Protocol')
    .replace(/\bM (?=to read|to reroute|opens )/, 'View ')
    .replace(/ {3}\/ {3}L to walk/, '')
    .replace('L to jog   ·   Shift to sprint', 'Press LS to sprint')
    .replace('W to start   ·   Hold Shift for speed', 'LS to start   ·   Hold RT for speed')
    .replace(
      'W row   ·   A D steer   ·   Shift power   ·   X return',
      'LS row and steer   ·   RT power   ·   B return'
    )
    .replace('WASD swim   ·   Shift crawl   ·   X return', 'LS swim   ·   RT crawl   ·   B return')
    .replace(
      'WASD   /   Swim   ·   Shift   /   Crawl   ·   X   /   Shore',
      'LS   /   Swim   ·   RT   /   Crawl   ·   B   /   Shore'
    )
    .replace(/^(?:W|A D) {3}\/ {3}(?=Follow the line|Manual steering)/, 'LS   /   ')
    .replace(/WASD to drive {3}\/ {3}Space (for handbrake|to brake)/, 'RT to drive   /   X $1')
    .replace('P · Camera   R · Frame', 'View + X · Camera   X · Frame')
    .replace('R in cars · U on foot', 'LB in cars · View + ↑ on foot')
    .replace('Y to toggle', 'View + ↓ to toggle')
    .replace('2 · 3 · 4   Use', '← →   Use')
    .replace(
      /\b(Press|press|Hold|hold|with|Time) (E|F|J|M|G|V|P|T)\b/g,
      (_, verb, k) => verb + ' ' + streetKeys[k]
    )
    .replace(
      /(?<!Hold |Scara )\b(E|F|C|I|P|B|T|Enter|Esc) (?=to |for |by |leaves |joins |puts |at (?:the marker|any desk))/g,
      (_, k) => (k === 'Esc' ? 'Menu' : streetKeys[k]) + ' '
    )
    .replace(/^X {3}\/ {3}/, 'View + B   /   ')
    .replace(/^T {2}\/ {2}/, '↓  /  ')
    .replace(/^I {3}\/ {3}/, '↑   /   ')
    .replace('X to clear GPS', 'View + B to clear GPS')
    .replace('X to leave the ring', 'View + B to leave the ring')
    .replace('X to cancel', 'B to cancel')
    .replace('  [M] Map  /  [G] GPS', '  [View] Map')
    .replace('Space replays', 'A replays')
    .replace('Try 3 to sweep', 'Try Scatter to sweep')
    .replace('Try 4 to link', 'Try Arc to link')
    .replace('View + X, R, then Space', 'View + X, then X and A')
    .replace(/I {3}(Bag|Wardrobe|Open bag)/, '↑   $1')
    .replace('B   Free bus', 'View + A   Free bus')
    .replace('B   Bus   ·   F   Car', 'View + A   Bus   ·   Y   Car')
    .replace('H   On or off', 'View + Y   On or off')
    .replace('Shift H   Next song', 'View + →   Next song')
    .replace('6 on foot   ·   W Drive', 'D-pad on foot   ·   RT Drive')
    .replace('V   Sweep   /   T   Faster repairs', 'RB   Sweep   /   ↓   Faster repairs')
}

/** Paper panels, where the pad works the activity instead of the street. */
export function activity(text: string) {
  return directions(text)
    .replace('A, S, D or Space', 'LT, LB, RB or RT')
    .replace('A pass · D return', '← pass · → return')
    .replace('Space to stamp', 'A to stamp')
    .replace('T calls your rental', '↓ calls your rental')
    .replace('Press 5 to equip', 'Use ← → to equip')
    .replace('H plays Radio Plan', 'View + Y plays Radio Plan')
    .replace('Shift + H skips', 'View + → skips')
    .replace('on foot with H.', 'on foot with View + Y.')
    .replace('W to row, A and D to turn', 'LS to row and turn')
    .replace('with WASD or the cursor keys', 'with the D-pad')
    .replace('H gives a hint', 'X gives a hint')
    .replace('Move with WASD', 'Move with LS')
    .replace('Tap J to play it, then V for a spike', 'Tap A to play it, then X for a spike')
    .replace('Try V when', 'Try X when')
    .replace('C changes the view', 'A changes the view')
    .replace(
      /Click a row or press 1–\d+ for a free fitting\. Drag Ilie or use ← → to turn\./,
      'Use ↑ ↓ for a free fitting and ← → to turn. Press A to buy or wear.'
    )
}

/** On the metro E, C and Space have buttons of their own. */
export const platform = (text: string) =>
  text
    .replace('Space to wait', 'X to wait')
    .replace(/^E {3}/, 'A   ')
    .replace(/^C {3}/, 'Y   ')
    .replace('L to jog   ·   Shift to sprint', 'Press LS to sprint')
    .replace(/ {3}\/ {3}L to walk/, '')
    .replace('Shift H   Next song', 'View + →   Next song')

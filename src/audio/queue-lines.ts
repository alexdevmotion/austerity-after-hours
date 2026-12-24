import voices from './voices.json' with { type: 'json' }

/** The Romanian lines double as the recording script. Keep each reply
 * short enough to hear before the next customer steps up. */
export const queueScript = {
  milkCold: ['Nae|Eu, tanti! Am tălpile bocnă.', 'Me, ma’am! My feet are frozen solid.'],
  milkPaper: ['Viorica|Pune Scînteia sub picioare.', 'Stand on a copy of Scînteia.'],
  milkOranges: ['Nae|Au băgat portocale?', 'Did the oranges come in?'],
  milkPlace: ['Viorica|Alături, țin eu rândul.', 'Next door. I’ll hold your place.'],
  milkBottles: ['Nae|Las sticlele aici. Mulțumesc!', 'I’ll leave my bottles here. Thanks!'],
  milkLucky: ['Nae|Ai prins portocale?', 'Did you get any oranges?'],
  milkTree: ['Viorica|Două. Una o pun în brad.', 'Two. One is for the Christmas tree.'],
  milkPeel: ['Nae|Iar coaja, pe calorifer!', 'And the peel goes on the radiator!'],
  milkDark: ['Nae|Eu. Iar ne-au luat lumina!', 'Me. They cut the power again!'],
  milkFilm: ['Viorica|Fix când începea filmul!', 'Just as the film was starting!'],
  milkStairs: ['Nae|Stați tot la scara B?', 'Still at entrance B?'],
  milkCorner: ['Viorica|Da, treci de fructe pe dreapta.', 'Yes. Past the fruit stall, on the right.'],
  milkCarry: ['Nae|Vă duc eu sticlele sus.', 'I’ll carry your bottles upstairs.'],
} as const

const q = queueScript
const cold = [q.milkCold, q.milkPaper, q.milkOranges, q.milkPlace, q.milkBottles]
const fruit = [q.milkCold, q.milkPaper, q.milkLucky, q.milkTree, q.milkPeel]
const power = [q.milkDark, q.milkFilm, q.milkStairs, q.milkCorner, q.milkCarry]

/** Choose an exchange once per fresh queue. A held place keeps the same
 * neighbours. Slots 8, 2 and 1 belong to the greeting and the till. */
export function queueReply(ahead: number, exchange: number, gotFruit: boolean): string | undefined {
  const turn = exchange % 3
  if (turn === 2) return
  const lines = turn === 1 ? power : gotFruit ? fruit : cold
  return lines[7 - ahead]?.[0]
}

const gloss = new Map<string, string>([
  ...Object.values(queueScript),
  [voices.line0, 'Who’s last in line for milk?'],
  [voices.line1, 'They didn’t say what’s coming in.'],
  [voices.line2, 'Leave your bag. I’ll watch it!'],
  [voices.line3, 'I even brought my little stool.'],
  [voices.line4, 'See if the gas cylinders came in.'],
  [voices.line5, 'I’m back. You’re still here?'],
  [voices.line6, 'Ration cards ready, please!'],
  [voices.line7, 'They’ve got oil! Got a bottle?'],
  [voices.line8, 'Two each. One for the kids, one for the tree.'],
  [voices.line9, 'Come on, you haven’t lost your place!'],
])

export const queueEnglish = (dialogue: string) => gloss.get(dialogue)

import type { Card } from './card.ts'
import { manifest } from './manifest.ts'

/** Which baked body a style wears, and the colour it leaves the works in.
 * `more` are the other colours of its year, for the second car of a kind. */
export type Look = { master: string; paint: number; paint2?: number; flake?: number; more?: number[] }

const alb = 0xe9e4d4,
  rosu = 0xa32218,
  albastru = 0x2f5f8a,
  bej = 0xc9b58c,
  verde = 0x5d7f5e,
  galben = 0xd9a12c,
  portocaliu = 0xd2602a,
  bleu = 0x7fa9b8,
  maro = 0x5a3627
const dacia = [alb, rosu, albastru, bej, verde, galben, portocaliu]

const looks: Record<number, Look> = {
  0: { master: 'dacia1300', paint: 0xe9af37 },
  1: { master: 'dacia1300break', paint: 0x326474, more: dacia },
  2: { master: 'oltcit', paint: 0xd8602a, more: [alb, rosu, bej, 0x2f4f7a] },
  3: { master: 'dacianova', paint: 0x6f2b33, flake: 0.6, more: [alb, 0x39506b] },
  4: { master: 'cielo', paint: 0xd8b23a, more: [0xb9bdc0, 0x36506e] },
  5: { master: 'dacialiberta', paint: 0x8a9aa5, flake: 0.5, more: [alb, rosu] },
  6: { master: 'daciapapuc', paint: 0xc9c2ae, more: [alb, albastru, verde] },
  7: { master: 'tico', paint: 0xb03029, more: [alb, 0x3f6d5a] },
  8: { master: 'dacia1300', paint: 0x7bb5ab, more: dacia },
  9: { master: 'dac26280', paint: 0xc8742c },
  10: { master: 'roman8135', paint: 0x4d6f86 },
  11: { master: 'lastun', paint: 0xc8412e, more: [alb, galben, bleu] },
  12: { master: 'trabant601', paint: 0x9dbbb0, more: [0xd8cfae, 0x7d8f9a, alb] },
  13: { master: 'dacialogan', paint: 0x8d9aa8, flake: 0.8, more: [alb, 0x5f6f45] },
  14: { master: 'gaz24', paint: 0x15171a, more: [alb, 0x6d7f79, bej] },
  15: { master: 'aro244', paint: 0x5a6a45, more: [bej, 0x9d4a2b, 0x4b6577] },
  16: { master: 'dacia1410sport', paint: 0xc22a1f, more: [alb, albastru] },
  17: { master: 'ladavfts', paint: 0xede9dc },
  18: { master: 'renault5turbo', paint: 0xb51f1b, flake: 0.2 },
  19: { master: 'mercedes500e', paint: 0x23262b, flake: 0.6 },
  20: { master: 'bmwm3', paint: 0xb3201c },
  21: { master: 'porsche930', paint: 0x8e1417 },
  22: { master: 'dacia1100', paint: 0xb9c4b0, more: [alb, bleu, 0x9a2f27] },
  23: { master: 'daciad6', paint: 0xd99a22 },
  24: { master: 'aro10', paint: 0xb5452b, more: [alb, verde, bej] },
  25: { master: 'fiat126p', paint: 0xd9b534, more: [alb, rosu, 0x4f7f8f] },
  26: { master: 'wartburg353', paint: 0xb9c1a2, more: [bej, 0x8fa9b5, alb] },
  27: { master: 'moskvich412', paint: 0x9c3b28, more: [alb, 0x7e9aa5, bej] },
  28: { master: 'skoda120', paint: 0x5f8f6a, more: [rosu, alb, bleu] },
  29: { master: 'dacia1310', paint: 0x8dbfdd, more: dacia },
  30: { master: 'dacia1310', paint: 0xf1eddd },
  32: { master: 'lada2101', paint: 0xb8c7c0, more: [alb, rosu, 0xc9a24a, maro] },
  33: { master: 'lada2107', paint: 0x7c1f1c, more: [alb, 0x274a63, bej] },
  34: { master: 'niva', paint: 0xb8432a, more: [alb, 0x6d7a45, bej] },
  35: { master: 'fiat125p', paint: 0xd8d2bd, more: [rosu, 0x4d7288, galben] },
  36: { master: 'gaz21', paint: 0x87a39a, paint2: 0xe9e4d4, more: [0x2a2c30, 0x9fb3bd] },
  37: { master: 'gaz24cabrio', paint: 0x9aa3a6 },
  38: { master: 'renault4', paint: 0x5b87a8, more: [alb, 0xa33d29, bej] },
  39: { master: 'cv2', paint: 0x9fb4a0, more: [0x8f2a23, 0xd4c39a] },
  40: { master: 'spider', paint: 0xb3171a, more: [0xe8e4da] },
  41: { master: 'sl107', paint: 0xb8bcbd, flake: 0.8, more: [0x7a1c1f] },
  42: { master: 'kadett', paint: 0xc7a13a, more: [alb, 0x3f6d8f] },
  43: { master: 'capri', paint: 0xb9862c, more: [0x8e1f1c, alb] },
  44: { master: 'uaz469', paint: 0x4f5a3a },
  45: { master: 'man19280', paint: 0xa8542a, more: [0x36597a] },
  46: { master: 'aro240', paint: 0x6b7350, more: [0xb5a274] },
  47: { master: 'dacia1410cabrio', paint: 0xb3231b, more: [alb] },
  48: { master: 'trabanttramp', paint: 0x5c6b4a, more: [0xcfc39d] },
}
export const lookOf = (style: number): Look | undefined => looks[style]
/** The measured body of a style, once somebody has baked it. */
export function cardOf(style: number): (Card & { master: string }) | undefined {
  const master = looks[style]?.master
  const card = master ? manifest[master] : undefined
  return card && { ...card, master }
}

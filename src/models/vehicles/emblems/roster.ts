import type { EmblemName } from './index.ts'

/** Where a body offers a badge: +Z out of the panel, +Y up along it.
 * Left is the driver's side of a car seen from behind. */
export type Mount =
  | 'badge_front'
  | 'badge_rear'
  | 'script_rear_l'
  | 'script_rear_r'
  | 'script_side_l'
  | 'script_side_r'
  | 'hub_badge'
/** `key` tells apart two badges on one mount. */
export type Worn = { mount: Mount; key: string; name: EmblemName; shift?: [number, number] }

type Set = {
  front: EmblemName
  rear: EmblemName
  left?: EmblemName
  right?: EmblemName
  /** On both flanks. */
  side?: EmblemName
  hub?: EmblemName
  /** More badges on the nose, this far above the first one. */
  nose?: [EmblemName, number][]
  /** More lettering on the boot, this far right of the rear badge's socket. */
  boot?: [EmblemName, number][]
  /** Metres along the panel from a socket that sits in the middle, right and up. */
  shift?: Partial<Record<Mount, [number, number]>>
}

/** What each style wore in its year. Lettering that names the model goes to
 * the script sockets and is left out on a body that has none. */
const sets: Record<number, Set> = {
  0: { front: 'uap 1300', rear: 'DACIA 1300', shift: { badge_rear: [-0.46, 0] } },
  1: { front: 'uap 1300', rear: 'DACIA 1300', right: 'BREAK' },
  2: { front: 'oltcit', rear: 'OLTCIT', right: 'Club 11 R' },
  3: { front: 'dacia 1990', rear: 'dacia 1990', left: 'NOVA', right: 'GTi' },
  4: { front: 'daewoo', rear: 'daewoo', left: 'DAEWOO', right: 'Cielo' },
  5: { front: 'dacia 1990', rear: 'DACIA 1325', right: 'LIBERTA' },
  6: { front: 'uap 1310', rear: 'DACIA tailgate', right: 'no 1304' },
  7: { front: 'daewoo', rear: 'DAEWOO', left: 'Tico' },
  8: { front: 'uap 1300', rear: 'DACIA 1300', shift: { badge_rear: [-0.46, 0] } },
  9: { front: 'dac', rear: 'dac' },
  10: { front: 'roman', rear: 'roman', nose: [['DIESEL', -0.14]] },
  11: { front: 'lastun', rear: 'DACIA 500', right: 'LĂSTUN' },
  12: { front: 'sachsenring', rear: 'trabant script', right: '601 S' },
  13: { front: 'dacia 2004', rear: 'dacia 2004', left: 'DACIA', right: 'LOGAN' },
  14: { front: 'gaz', rear: 'volga', side: 'ГАЗ-24', shift: { badge_rear: [0.41, -0.128] } },
  // The spare wheel hides the door, so the crest sits on the corner beside it.
  15: { front: 'aro', rear: 'aro', side: 'no 244', shift: { badge_rear: [0.35, 0] } },
  16: { front: 'uap 1310', rear: 'DACIA 1410', boot: [['SPORT', 0.45]], shift: { badge_rear: [-0.46, 0] } },
  17: { front: 'lada black', rear: 'LADA', right: 'VFTS' },
  18: { front: 'renault', rear: 'RENAULT 5', right: 'turbo' },
  19: { front: 'star mascot', rear: 'star', right: '500 E' },
  20: { front: 'bmw', rear: 'bmw', right: 'm3' },
  21: { front: 'porsche', rear: 'PORSCHE', right: 'turbo 930' },
  22: { front: 'uap 1300', rear: 'DACIA 1100' },
  23: { front: 'uap 1300', rear: 'DACIA D6' },
  // The spare wheel and its arm cover the right of the door, and the side doors swing.
  24: { front: 'aro', rear: 'aro', side: '4×4', shift: { script_side_l: [-0.2, 0], script_side_r: [0.2, 0] } },
  25: { front: 'polski fiat', rear: 'polski fiat', right: '126p', shift: { script_rear_r: [-0.73, 0] } },
  26: {
    front: 'wartburg',
    rear: 'wartburg script',
    left: 'TOURIST',
    right: '353 W',
    shift: { badge_rear: [-0.62, 0] },
  },
  27: { front: 'moskvich', rear: 'moskvich script', right: 'no 412', shift: { badge_rear: [-0.3, 0.065] } },
  28: { front: 'skoda', rear: 'ŠKODA', right: '120 L', shift: { badge_rear: [-0.8, 0] } },
  29: { front: 'uap 1310', rear: 'DACIA 1310', right: 'TX', shift: { badge_rear: [-0.47, 0] } },
  30: { front: 'uap 1310', rear: 'DACIA 1310', shift: { badge_rear: [-0.47, 0] } },
  31: { front: 'tv', rear: 'tv' },
  32: { front: 'lada', rear: 'LADA 1200' },
  33: { front: 'lada black', rear: 'LADA 2107', shift: { badge_rear: [0.42, 0] } },
  34: { front: 'lada black', rear: 'LADA', right: 'NIVA' },
  35: { front: 'polski fiat', rear: 'polski fiat', right: '125p', shift: { badge_rear: [-0.42, -0.008] } },
  36: { front: 'stag', rear: 'volga' },
  37: { front: 'gaz', rear: 'volga', side: 'ГАЗ-24', shift: { badge_rear: [0.41, -0.128] } },
  38: { front: 'renault early', rear: 'RENAULT', right: '4 GTL' },
  39: { front: 'citroen', rear: 'CITROËN', right: '2CV 6' },
  40: { front: 'alfa', rear: 'ALFA ROMEO', right: 'Spider' },
  41: { front: 'star 190', rear: 'star', right: '280 SL', shift: { badge_front: [0, -0.008] } },
  42: { front: 'opel', rear: 'OPEL', right: 'KADETT', shift: { badge_rear: [-0.41, -0.015] } },
  43: { front: 'ford', rear: 'ford', right: 'Capri' },
  44: { front: 'УАЗ', rear: 'УАЗ-469' },
  45: {
    front: 'man',
    rear: 'man',
    nose: [
      ['19.280', -0.115],
      ['lion', -0.235],
    ],
  },
  46: { front: 'aro', rear: 'aro', right: 'ARO 240', side: 'no 240', shift: { script_rear_r: [-0.05, 0] } },
  47: { front: 'uap 1310', rear: 'DACIA 1410', shift: { badge_rear: [-0.46, 0] } },
  48: { front: 'sachsenring', rear: 'trabant script', right: 'Tramp' },
}

export const styles = Object.keys(sets).map(Number)
export function wornBy(style: number): Worn[] {
  const set = sets[style]
  if (!set) return []
  const at = (mount: Mount, name?: EmblemName) =>
    name ? [{ mount, key: mount, name, shift: set.shift?.[mount] }] : []
  return [
    ...at('badge_front', set.front),
    ...at('badge_rear', set.rear),
    ...at('script_rear_l', set.left),
    ...at('script_rear_r', set.right),
    ...at('script_side_l', set.side),
    ...at('script_side_r', set.side),
    ...at('hub_badge', set.hub),
    ...(set.nose ?? []).map(([name, up], i): Worn => ({
      mount: 'badge_front',
      key: `nose${i + 1}`,
      name,
      shift: [0, up],
    })),
    ...(set.boot ?? []).map(([name, right], i): Worn => ({
      mount: 'badge_rear',
      key: `boot${i + 1}`,
      name,
      shift: [right, 0],
    })),
  ]
}

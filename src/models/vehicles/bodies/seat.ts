import { bodyOf, vehicles } from '../../../fleet.ts'
import type { P } from '../../forms.ts'
import { cardOf } from './roster.ts'

/** Whose seat the driver takes: the model's own once its body is measured,
 * and that of the borrowed body until then. */
export const seated = (style: number) => (cardOf(style) ? style : bodyOf(style))

/** How far a cabin that was built for the borrowed body has to move. */
export function cabShift(style: number): P {
  const own = vehicles[seated(style)],
    lent = vehicles[bodyOf(style)]
  if (!own || own === lent) return [0, 0, 0]
  return [lent.seatX - own.seatX, own.seatY - lent.seatY, own.seatZ - lent.seatZ]
}

/** Names on the radio panel of the cars that borrow a dashboard. */
export const plaques: Record<number, string> = {
  32: 'LADA   1200',
  33: 'LADA   2107',
  34: 'LADA   NIVA',
  35: 'POLSKI FIAT   125p',
  36: 'ВОЛГА   21',
  37: 'ВОЛГА   24',
  38: 'RENAULT   4',
  39: '2 CV',
  40: 'SPIDER',
  41: '280   SL',
  42: 'KADETT',
  43: 'CAPRI',
  44: 'УАЗ   469',
  45: 'MAN    19.280',
  46: 'ARO   240',
  47: 'DACIA   1410',
  48: 'TRABANT   TRAMP',
}

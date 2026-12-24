import { Dacia1100, DaciaCabrio, Maluch, Estafette, Aro10 } from '../fleet.ts'

export const rentals = [
  { id: Dacia1100, price: 38, detail: 'The classic' },
  { id: Maluch, price: 22, detail: 'City runabout' },
  { id: Estafette, price: 55, detail: 'Delivery van' },
  { id: Aro10, price: 66, detail: 'Country roads' },
  { id: DaciaCabrio, price: 74, detail: 'Folding roof' },
] as const

export function rentalFee(style: number, savings: number) {
  const car = rentals.find((c) => c.id === style)
  if (car) return savings >= 200 ? 0 : car.price
}

import type { DishId } from '../goods.ts'

/** One drawing per dish on a 24-unit square, in the pen line of the notebook. */
const marks: Record<DishId, string> = {
  paine: 'M3 16q-1-7 9-7t9 7v2H3ZM8 9l-2 4M12.500 9l-2 4M17 9.500l-2 3.500',
  oua: 'M4 15q0-6 3.500-6t3.500 6-3.500 4-3.500-4ZM13 15q0-6 3.500-6t3.500 6-3.500 4-3.500-4ZM8.500 9q.5-5 3.500-5t3.500 5',
  sarmale: 'M4 10h16v6q0 4-4 4H8q-4 0-4-4ZM2 12h2m16 0h2M3 10h18M10 7h4M8 4q1-1 0-2m4 2q1-1 0-2m4 2q1-1 0-2',
  boeuf: 'M3 11h18q0 8-7 9h-4q-7-1-7-9ZM6 11q0-4 3-3 1-4 4-1 4-2 5 4M10 14h.1M14 15h.1',
  vin: 'M9.500 2h5v5q3 2 3 5v10h-11V12q0-3 3-5ZM6.500 14h11M6.500 18h11',
  portocale: 'M9 21a6 6 0 1 1 .1 0ZM16 19a5.500 5.500 0 1 0-3-9M9 9q0-4 4-5M9 9q-1-2-3-2',
  cafea: 'M6 7h12l-1 14H7ZM6 7l2-4h8l2 4M9.500 14q2.500-4 5 0-2.500 4-5 0Zm.8 1.500 3.400-3',
  cozonac: 'M3 19v-6q0-6 5-6 1-2 4-2t4 2q5 0 5 6v6ZM8 7q-1 5 3 6m5-6q1 5-3 6M3 19h18',
  brad: 'm12 2 5 7h-3l4 5h-3l4 5H5l4-5H6l4-5H7ZM12 19v3',
  lumina:
    'M2 5q5 5 10 3t10-3M6 8v3m0 0q-2 2 0 4 2-2 0-4Zm6-2.500V12m0 0q-2 2 0 4 2-2 0-4Zm6-5v3m0 0q-2 2 0 4 2-2 0-4Z',
  muzica:
    'M3 7h4v12H3ZM17 7h4v12h-4ZM7 8l2 1.500L11 8l2 1.500L15 8l2 1.500M7 18l2-1.500L11 18l2-1.500L15 18l2-1.500M9 9.500v7m4-7v7M4.500 10h1m-1 3h1m-1 3h1',
}
export const mark = (id: DishId) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${marks[id]}"/></svg>`
